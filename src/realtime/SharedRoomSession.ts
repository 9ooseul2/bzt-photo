import type { NavigationPoint } from '../characters/pathfinding/GridPathfinder.ts'
import type { FrogCustomization } from '../characters/customization/types.ts'
import type { EmotionStateStore, EmotionType } from '../user/EmotionState.ts'
import type { RemoteVisitors } from './RemoteVisitors.ts'
import {
  encodeMessage, encodeProfile, isValidId, parseMessage, parseProfile,
  type RealtimeMessage, type RoomBounds,
} from './protocol.ts'
import { isRealtimeEnabled } from './realtimeSwitch.ts'
import { LocalTabsTransport, SupabaseRoomTransport, type RoomTransport } from './transport.ts'

/** 한 방에 이보다 많으면 새로 온 사람은 혼자 보기 (메시지 수는 인원의 제곱으로 늘어나서) */
export const ROOM_CAPACITY = 50
/**
 * 한 방이 1초에 쓰는 메시지 목표 (보낸 것 + 받은 사람 수만큼). 무료 한도는 프로젝트 전체 1초에 100개.
 * 방명록 · 영상관 두 방이 동시에 꽉 차도 70개라 여유를 둔다.
 */
const ROOM_MESSAGE_BUDGET_PER_SECOND = 35
/** 조이스틱 이동은 아무리 한산해도 1초에 2번까지 */
const MIN_MOVE_INTERVAL_MS = 500
/** 서 있을 때 점프는 1초에 1번까지 */
const MIN_JUMP_INTERVAL_MS = 1000
/** 내 상태를 살펴보는 간격 */
const TICK_MS = 100
/** 한 사람에게서 1초에 이보다 많이 오면 넘치는 것은 버린다 (고장 · 장난 대비) */
const RECEIVE_RATE_PER_SECOND = 8
/** 이동 메시지를 받은 뒤 이 시간 동안은 "움직이는 사람"으로 센다 */
const MOVING_WINDOW_MS = 1500

/** 장면(방명록 · 영상관)이 알려 주는 내 개구리 상태 */
export interface LocalVisitorSnapshot {
  x: number
  z: number
  heading: number
  /** 클릭 이동 중이면 목적지 */
  destination: NavigationPoint | null
  /** 키보드 · 조이스틱으로 움직이는 중 */
  directMoving: boolean
  /** 지금 공중에 떠 있음 (점프 시작을 알아내는 데 씀) */
  jumping: boolean
  /** 앉은 소파 번호와 앉은 시각 */
  seatId: string | null
  seatAt: number
}

/** 장면이 실시간 기능에 내주는 것 */
export interface SharedRoomHost {
  readonly remoteVisitors: RemoteVisitors
  getLocalSnapshot(): LocalVisitorSnapshot
  /** 같은 소파 · 의자를 다른 사람이 먼저 골랐을 때: 내가 일어난다 (영상관 · 방명록) */
  yieldSeat?(): void
}

export interface SharedRoomOptions {
  roomKey: 'guestbook' | 'video-room'
  bounds: RoomBounds
  seatIds?: ReadonlySet<string>
  host: SharedRoomHost
  nickname: string
  look: FrogCustomization
  emotionState: EmotionStateStore
  /** 다른 사람이 방명록을 쓰거나 지웠다는 소식 (받는 쪽이 서버에서 직접 확인) */
  onGuestbookAdded?: (entryId: string) => void
  onGuestbookRemoved?: (entryId: string) => void
}

function newVisitorId(): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
  return random.replace(/[^\w-]/g, '').slice(0, 36)
}

/**
 * 방명록 · 영상관의 "실시간 함께 있기" 한 번 (방에 들어와서 나갈 때까지).
 * 연결 실패 · 끄기 스위치 · 정원 초과면 아무 일도 하지 않는다 = 지금처럼 혼자 보기. 에러를 밖으로 던지지 않는다.
 */
export class SharedRoomSession {
  private readonly id = newVisitorId()
  private readonly options: SharedRoomOptions
  private transport: RoomTransport | undefined
  private active = false
  private disposed = false
  private tickTimer: number | undefined
  private memberCount = 1
  private readonly knownMembers = new Set<string>()
  private readonly remoteMovingAt = new Map<string, number>()
  private readonly receiveBuckets = new Map<string, { tokens: number; at: number }>()
  private readonly pendingReplies = new Set<number>()

  // 마지막으로 보낸 내 상태
  private lastDestination: NavigationPoint | null = null
  private lastSeatId: string | null = null
  private wasDirectMoving = false
  private wasJumping = false
  private lastMoveSentAt = 0
  private lastJumpSentAt = 0
  private lastEmotionExpiresAt: number | null = null

  constructor(options: SharedRoomOptions) {
    this.options = options
    void this.start()
  }

  /** 지금 이 방 인원 (나 포함). 연결 안 됐으면 null */
  get count(): number | null {
    return this.active ? this.memberCount : null
  }

  /** 꾸미기를 바꿨을 때 (영상관에서만 가능) */
  updateLook(look: FrogCustomization): void {
    this.options.look = look
    if (this.active) this.transport?.track(encodeProfile({ nickname: this.options.nickname, look }))
  }

  announceGuestbookAdded(entryId: string): void {
    if (isValidId(entryId)) this.send({ t: 'gb+', g: entryId })
  }

  announceGuestbookRemoved(entryId: string): void {
    if (isValidId(entryId)) this.send({ t: 'gb-', g: entryId })
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.active = false
    if (this.tickTimer !== undefined) window.clearInterval(this.tickTimer)
    for (const timer of this.pendingReplies) window.clearTimeout(timer)
    this.pendingReplies.clear()
    this.transport?.close()
    this.transport = undefined
    this.options.host.remoteVisitors.dispose()
  }

  private async start(): Promise<void> {
    const useLocalTabs = import.meta.env.DEV && new URLSearchParams(window.location.search).get('realtime') === 'local'
    if (!useLocalTabs && !(await isRealtimeEnabled())) return
    if (this.disposed) return
    const topic = `bzt-2026:${this.options.roomKey}`
    const transport: RoomTransport = useLocalTabs
      ? new LocalTabsTransport(topic, this.id)
      : new SupabaseRoomTransport(topic, this.id)
    this.transport = transport
    const connected = await transport.connect({
      onMembers: (members) => this.handleMembers(members),
      onMessage: (payload) => this.handleMessage(payload),
      onInterrupted: () => this.handleInterrupted(),
    })
    if (this.disposed) {
      transport.close()
      return
    }
    if (!connected) {
      transport.close()
      this.transport = undefined
      return
    }
    this.active = true
    transport.track(encodeProfile({ nickname: this.options.nickname, look: this.options.look }))
    // 들어온 뒤 잠깐 있다가 내 지금 상태를 한 번 알린다 (문으로 들어와서 처음 자리가 방마다 다르므로)
    this.scheduleStateReply(500)
    this.tickTimer = window.setInterval(() => this.tick(), TICK_MS)
  }

  private handleMembers(members: ReadonlyMap<string, unknown>): void {
    if (!this.active || this.disposed) return
    const remote = this.options.host.remoteVisitors
    // 정원 초과: 내가 새로 온 사람이면 조용히 혼자 보기로
    if (members.size > ROOM_CAPACITY && this.knownMembers.size === 0) {
      this.leaveQuietly()
      return
    }
    this.memberCount = Math.max(1, members.size)
    let someoneNew = false
    for (const [key, value] of members) {
      if (key === this.id || !isValidId(key)) continue
      const profile = parseProfile(value)
      if (!profile) continue
      if (!this.knownMembers.has(key)) someoneNew = true
      this.knownMembers.add(key)
      remote.upsert(key, profile)
    }
    for (const key of [...this.knownMembers]) {
      if (members.has(key)) continue
      this.knownMembers.delete(key)
      this.remoteMovingAt.delete(key)
      this.receiveBuckets.delete(key)
      remote.remove(key)
    }
    // 새로 온 사람에게 내 지금 자리 · 소파를 알려 준다 (여러 명이 한꺼번에 보내지 않게 조금씩 늦춰서)
    if (someoneNew) this.scheduleStateReply(300 + Math.random() * 700)
  }

  private handleInterrupted(): void {
    // 잠깐 끊김: 다시 이어지면 사람 목록이 새로 온다. 그동안 다른 개구리는 치워 둔다
    for (const key of this.knownMembers) this.options.host.remoteVisitors.remove(key)
    this.knownMembers.clear()
    this.remoteMovingAt.clear()
    this.memberCount = 1
  }

  private leaveQuietly(): void {
    this.active = false
    if (this.tickTimer !== undefined) window.clearInterval(this.tickTimer)
    this.tickTimer = undefined
    this.transport?.close()
    this.transport = undefined
    this.options.host.remoteVisitors.dispose()
    this.knownMembers.clear()
  }

  private handleMessage(payload: unknown): void {
    if (!this.active || this.disposed) return
    const received = parseMessage(payload, this.options.bounds, this.options.seatIds ?? new Set())
    if (!received || received.from === this.id || !this.knownMembers.has(received.from)) return
    if (!this.allowFrom(received.from)) return
    const { from, message } = received
    const remote = this.options.host.remoteVisitors
    switch (message.t) {
      case 'go':
        this.remoteMovingAt.set(from, Date.now())
        remote.steer(from, { x: message.x, z: message.z }, 0, false)
        remote.walkTo(from, message.d)
        break
      case 'mv':
        if (message.m) this.remoteMovingAt.set(from, Date.now())
        else this.remoteMovingAt.delete(from)
        remote.steer(from, { x: message.x, z: message.z }, message.h, message.m)
        if (message.j) remote.jump(from)
        break
      case 'jp':
        remote.jump(from)
        break
      case 'sit':
        remote.sit(from, message.s, message.a)
        this.resolveSeatConflict(message.s)
        break
      case 'up':
        remote.stand(from)
        break
      case 'emo':
        remote.emote(from, message.e)
        break
      case 'st':
        remote.place(from, { x: message.x, z: message.z }, message.h)
        if (message.s) {
          remote.sit(from, message.s, message.a)
          this.resolveSeatConflict(message.s)
        } else if (message.d) {
          remote.walkTo(from, message.d)
        }
        break
      case 'gb+':
        this.options.onGuestbookAdded?.(message.g)
        break
      case 'gb-':
        this.options.onGuestbookRemoved?.(message.g)
        break
    }
  }

  /** 내가 앉은 소파를 다른 사람도 앉았다면, 먼저 앉은 사람만 남는다 */
  private resolveSeatConflict(seatId: string): void {
    const local = this.options.host.getLocalSnapshot()
    if (local.seatId !== seatId) return
    const holder = this.options.host.remoteVisitors.seatHolder(seatId)
    if (!holder) return
    const remoteFirst = holder.at < local.seatAt || (holder.at === local.seatAt && holder.id < this.id)
    if (remoteFirst) this.options.host.yieldSeat?.()
  }

  /** 한 사람에게서 너무 자주 오는 메시지는 버린다 */
  private allowFrom(from: string): boolean {
    const now = Date.now()
    const bucket = this.receiveBuckets.get(from) ?? { tokens: RECEIVE_RATE_PER_SECOND, at: now }
    bucket.tokens = Math.min(RECEIVE_RATE_PER_SECOND, bucket.tokens + ((now - bucket.at) / 1000) * RECEIVE_RATE_PER_SECOND)
    bucket.at = now
    this.receiveBuckets.set(from, bucket)
    if (bucket.tokens < 1) return false
    bucket.tokens -= 1
    return true
  }

  /** 조이스틱 이동을 보낼 간격: 방 인원과 움직이는 사람이 많을수록 길게 */
  private moveInterval(): number {
    const now = Date.now()
    let moving = 1
    for (const at of this.remoteMovingAt.values()) if (now - at < MOVING_WINDOW_MS) moving += 1
    const perSecond = ROOM_MESSAGE_BUDGET_PER_SECOND / (moving * Math.max(1, this.memberCount))
    return Math.max(MIN_MOVE_INTERVAL_MS, 1000 / perSecond)
  }

  private tick(): void {
    if (!this.active) return
    // 혼자 있으면 보낼 필요가 없다 (누가 들어오면 지금 상태를 한 번 알려 준다)
    const alone = this.knownMembers.size === 0
    const local = this.options.host.getLocalSnapshot()
    const now = Date.now()
    const jumpedNow = local.jumping && !this.wasJumping
    this.wasJumping = local.jumping

    // 감정 표시
    const emotion = this.options.emotionState.state
    if (emotion.type && emotion.expiresAt !== this.lastEmotionExpiresAt) {
      this.lastEmotionExpiresAt = emotion.expiresAt
      if (!alone) this.send({ t: 'emo', e: emotion.type as EmotionType })
    }

    // 소파에 앉기 · 일어나기
    if (local.seatId !== this.lastSeatId) {
      this.lastSeatId = local.seatId
      this.lastDestination = null
      if (!alone) this.send(local.seatId ? { t: 'sit', s: local.seatId, a: local.seatAt } : { t: 'up', x: local.x, z: local.z })
      if (local.seatId) return
    }
    if (local.seatId) return

    // 키보드 · 조이스틱 이동: 띄엄띄엄 보내고 멈추면 한 번
    if (local.directMoving) {
      this.lastDestination = null
      const due = now - this.lastMoveSentAt >= this.moveInterval()
      // 걷다가 점프하면 다음 이동 메시지를 조금 일찍 보내면서 점프를 함께 싣는다 (따로 보내지 않음)
      if (due || !this.wasDirectMoving || jumpedNow) {
        this.lastMoveSentAt = now
        if (!alone) this.send({ t: 'mv', x: local.x, z: local.z, h: local.heading, m: true, j: jumpedNow })
      }
      this.wasDirectMoving = true
      return
    }
    if (this.wasDirectMoving) {
      this.wasDirectMoving = false
      this.lastMoveSentAt = now
      if (!alone) this.send({ t: 'mv', x: local.x, z: local.z, h: local.heading, m: false, j: false })
    }

    // 클릭 이동: 목적지가 바뀌었을 때 한 번만
    const destination = local.destination
    const changed = destination
      ? !this.lastDestination || Math.hypot(destination.x - this.lastDestination.x, destination.z - this.lastDestination.z) > 0.05
      : false
    if (destination && changed) {
      this.lastDestination = { x: destination.x, z: destination.z }
      if (!alone) this.send({ t: 'go', x: local.x, z: local.z, d: this.lastDestination })
    } else if (!destination) {
      this.lastDestination = null
    }

    // 서 있거나 클릭으로 걷는 중의 점프: 1초에 1번까지
    if (jumpedNow && now - this.lastJumpSentAt >= MIN_JUMP_INTERVAL_MS) {
      this.lastJumpSentAt = now
      if (!alone) this.send({ t: 'jp' })
    }
  }

  private scheduleStateReply(delayMs: number): void {
    const timer = window.setTimeout(() => {
      this.pendingReplies.delete(timer)
      if (!this.active || this.knownMembers.size === 0) return
      const local = this.options.host.getLocalSnapshot()
      this.send({
        t: 'st', x: local.x, z: local.z, h: local.heading,
        s: local.seatId, a: local.seatAt, d: local.seatId ? null : local.destination,
      })
    }, delayMs)
    this.pendingReplies.add(timer)
  }

  private send(message: RealtimeMessage): void {
    if (!this.active) return
    this.transport?.send(encodeMessage(this.id, message))
  }
}
