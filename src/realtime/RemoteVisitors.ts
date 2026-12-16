import { Group, Vector3 } from 'three'
import { VisitorCharacter } from '../characters/VisitorCharacter.ts'
import { VisitorOverheadDisplay } from '../characters/VisitorOverheadDisplay.ts'
import { createFrogVisitorModel, FROG_VISITOR_CONFIG, KKEBOOK_SEAT_BOTTOM, type FrogVisitorVisual } from '../characters/models/FrogVisitorModel.ts'
import type { GridPathfinder, NavigationPoint } from '../characters/pathfinding/GridPathfinder.ts'
import type { FrogCustomization } from '../characters/customization/types.ts'
import { EmotionStateStore, type EmotionType } from '../user/EmotionState.ts'

/** 화면에 그리는 다른 방문자 개구리 최대 수 (가까운 순). 나머지는 숨긴다 (휴대폰 부담) */
export const MAX_VISIBLE_REMOTE_VISITORS = 16
/** 받은 위치가 지금 그려진 위치와 이만큼(m) 넘게 떨어져 있으면 걸어가지 않고 바로 옮긴다 */
const TELEPORT_DISTANCE = 4
/** 조이스틱으로 움직이는 개구리: 받은 위치에서 이 시간(초)만큼 같은 방향으로 더 간다고 보고 걷게 한다 (끊김 없이) */
const STEER_LOOKAHEAD_SECONDS = 0.55
const WALK_SPEED = 3.2

export interface RemoteVisitorProfile {
  nickname: string
  look: FrogCustomization
}

/** 소파 · 의자 정보 (영상관 · 방명록). 받은 자리 번호로 찾는다 */
export interface RemoteSeat {
  id: string
  position: NavigationPoint
  approachPoint: NavigationPoint
  seatTop: number
  /** 앉아서 바라보는 한 점 (방명록 의자처럼 자리마다 다를 때). 없으면 방 전체 seatFacing */
  facing?: NavigationPoint
}

class RemoteVisitor {
  readonly character: VisitorCharacter
  readonly visual: FrogVisitorVisual
  readonly overhead: VisitorOverheadDisplay
  readonly emotion = new EmotionStateStore()
  nickname: string
  seatId: string | null = null
  /** 앉은 시각 (같은 소파를 동시에 골랐을 때 먼저 앉은 사람을 가리는 데 씀) */
  seatAt = 0
  distance = 0

  constructor(profile: RemoteVisitorProfile, spawn: NavigationPoint) {
    this.nickname = profile.nickname
    this.visual = createFrogVisitorModel(profile.look)
    this.character = new VisitorCharacter(this.visual, spawn, FROG_VISITOR_CONFIG)
    this.overhead = new VisitorOverheadDisplay(profile.nickname, {
      nicknameHeight: FROG_VISITOR_CONFIG.nicknameHeight,
      emoteHeight: FROG_VISITOR_CONFIG.emoteHeight,
    })
    this.character.body.add(this.overhead.group)
  }

  dispose(): void {
    this.character.body.remove(this.overhead.group)
    this.overhead.dispose()
    this.visual.dispose()
  }
}

/**
 * 같은 방(방명록 · 영상관)에 있는 다른 방문자의 개구리들.
 * 받은 내용(목적지 · 위치 · 앉기 · 감정)을 그대로 따라 그리기만 한다. 서버 연결은 모른다.
 */
export class RemoteVisitors {
  readonly group = new Group()
  private readonly visitors = new Map<string, RemoteVisitor>()
  private readonly scratch = new Vector3()

  private readonly pathfinder: GridPathfinder
  private readonly spawnPoint: NavigationPoint
  private readonly seats: readonly RemoteSeat[]
  /** 소파에 앉을 때 바라볼 곳 (영상관 스크린 가운데) */
  private readonly seatFacing: NavigationPoint | undefined

  constructor(pathfinder: GridPathfinder, spawnPoint: NavigationPoint, seats: readonly RemoteSeat[] = [], seatFacing?: NavigationPoint) {
    this.pathfinder = pathfinder
    this.spawnPoint = spawnPoint
    this.seats = seats
    this.seatFacing = seatFacing
    this.group.name = 'remote-visitors'
  }

  /** 이 방의 소파 번호들 (받은 소파 번호 검사용) */
  get seatIds(): ReadonlySet<string> {
    return new Set(this.seats.map((seat) => seat.id))
  }

  get size(): number {
    return this.visitors.size
  }

  has(id: string): boolean {
    return this.visitors.has(id)
  }

  /** 이 소파에 다른 방문자가 앉아 있는지 */
  isSeatTaken(seatId: string): boolean {
    return this.seatHolder(seatId) !== undefined
  }

  /** 이 소파에 앉은 다른 방문자 (가장 먼저 앉은 사람) */
  seatHolder(seatId: string): { id: string; at: number } | undefined {
    let holder: { id: string; at: number } | undefined
    for (const [id, visitor] of this.visitors) {
      if (visitor.seatId !== seatId) continue
      if (!holder || visitor.seatAt < holder.at || (visitor.seatAt === holder.at && id < holder.id)) holder = { id, at: visitor.seatAt }
    }
    return holder
  }

  /** 받은 위치로 바로 옮긴다 (새로 들어왔을 때 지금 상태를 받은 경우) */
  place(id: string, position: NavigationPoint, heading: number): void {
    const visitor = this.visitors.get(id)
    if (!visitor || !this.pathfinder.canStandAt(position)) return
    this.standIfSeated(visitor)
    visitor.character.clearPath()
    visitor.character.root.position.set(position.x, 0, position.z)
    visitor.character.root.rotation.y = heading
  }

  /** 들어온 방문자를 만든다 (이미 있으면 닉네임 · 꾸미기만 바꾼다) */
  upsert(id: string, profile: RemoteVisitorProfile, at?: NavigationPoint): void {
    const existing = this.visitors.get(id)
    if (existing) {
      existing.visual.applyCustomization(profile.look)
      if (existing.nickname !== profile.nickname) {
        // 닉네임이 바뀌면 이름표만 새로 만든다
        const { character } = existing
        const position = { x: character.root.position.x, z: character.root.position.z }
        const { seatId, seatAt } = existing
        this.remove(id)
        this.upsert(id, profile, position)
        if (seatId) this.sit(id, seatId, seatAt)
      }
      return
    }
    const start = at && this.pathfinder.canStandAt(at) ? at : this.spawnPoint
    const visitor = new RemoteVisitor(profile, start)
    // 다른 개구리는 벽 · 소품만 피한다 (내 개구리와는 겹쳐도 됨, 길이 막히지 않게)
    visitor.character.setCollisionCheck((point) => this.pathfinder.canStandAt(point))
    this.visitors.set(id, visitor)
    this.group.add(visitor.character.root)
  }

  remove(id: string): void {
    const visitor = this.visitors.get(id)
    if (!visitor) return
    this.group.remove(visitor.character.root)
    visitor.dispose()
    this.visitors.delete(id)
  }

  /** 클릭 이동: 목적지만 받아서 내 화면의 길찾기로 걸어가게 한다 */
  walkTo(id: string, destination: NavigationPoint): void {
    const visitor = this.visitors.get(id)
    if (!visitor) return
    this.standIfSeated(visitor)
    if (!this.pathfinder.isWalkableDestination(destination)) return
    const path = this.pathfinder.findPath(visitor.character.root.position, destination)
    if (!visitor.character.setPath(path)) visitor.character.clearPath()
  }

  /**
   * 조이스틱 이동: 띄엄띄엄(1초에 2번 이하) 받은 위치 · 방향으로 이어 걷게 한다.
   * moving = false 이면 그 자리에 멈춘다.
   */
  steer(id: string, position: NavigationPoint, heading: number, moving: boolean): void {
    const visitor = this.visitors.get(id)
    if (!visitor) return
    this.standIfSeated(visitor)
    const { root } = visitor.character
    const gap = Math.hypot(root.position.x - position.x, root.position.z - position.z)
    if (gap > TELEPORT_DISTANCE && this.pathfinder.canStandAt(position)) {
      root.position.set(position.x, 0, position.z)
      root.rotation.y = heading
    }
    let target = position
    if (moving) {
      const ahead = {
        x: position.x + Math.sin(heading) * WALK_SPEED * STEER_LOOKAHEAD_SECONDS,
        z: position.z + Math.cos(heading) * WALK_SPEED * STEER_LOOKAHEAD_SECONDS,
      }
      if (this.pathfinder.canStandAt(ahead)) target = ahead
    }
    if (!visitor.character.setPath([target])) visitor.character.clearPath()
    if (!moving) visitor.character.faceToward({ x: position.x + Math.sin(heading), z: position.z + Math.cos(heading) })
  }

  /** 영상관 소파에 앉힌다 */
  sit(id: string, seatId: string, at = Date.now()): void {
    const visitor = this.visitors.get(id)
    const seat = this.seats.find((item) => item.id === seatId)
    if (!visitor || !seat) return
    const facing = seat.facing ?? this.seatFacing ?? { x: seat.position.x, z: seat.position.z - 1 }
    visitor.character.sitAt(seat.position, facing, seat.seatTop - KKEBOOK_SEAT_BOTTOM)
    visitor.seatId = seatId
    visitor.seatAt = at
  }

  stand(id: string): void {
    const visitor = this.visitors.get(id)
    if (visitor) this.standIfSeated(visitor)
  }

  emote(id: string, type: EmotionType): void {
    this.visitors.get(id)?.emotion.select(type)
  }

  jump(id: string): void {
    this.visitors.get(id)?.character.jump()
  }

  /** 지금 그려진 위치 (확인용) */
  positionOf(id: string): NavigationPoint | undefined {
    const root = this.visitors.get(id)?.character.root
    return root ? { x: root.position.x, z: root.position.z } : undefined
  }

  /** 매 화면마다: 걷기 · 감정 표시 · 가까운 개구리만 보이기 */
  update(deltaSeconds: number, now: number, viewer: Vector3): void {
    const list: RemoteVisitor[] = []
    for (const visitor of this.visitors.values()) {
      visitor.character.update(deltaSeconds)
      visitor.overhead.updateEmotion(visitor.emotion.state, now)
      visitor.emotion.clearExpired(now)
      this.scratch.copy(visitor.character.root.position)
      visitor.distance = this.scratch.distanceToSquared(viewer)
      list.push(visitor)
    }
    if (list.length <= MAX_VISIBLE_REMOTE_VISITORS) {
      for (const visitor of list) visitor.character.root.visible = true
      return
    }
    list.sort((a, b) => a.distance - b.distance)
    list.forEach((visitor, index) => {
      visitor.character.root.visible = index < MAX_VISIBLE_REMOTE_VISITORS
    })
  }

  dispose(): void {
    for (const id of [...this.visitors.keys()]) this.remove(id)
  }

  private standIfSeated(visitor: RemoteVisitor): void {
    if (!visitor.seatId) return
    const seat = this.seats.find((item) => item.id === visitor.seatId)
    visitor.seatId = null
    visitor.character.standAt(seat?.approachPoint ?? { x: visitor.character.root.position.x, z: visitor.character.root.position.z })
  }
}
