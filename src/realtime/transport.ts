import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config/supabase.ts'

/**
 * 방 하나의 실시간 연결. Supabase 연결과 (개발용) 같은 브라우저 창끼리 연결을 같은 모양으로 쓴다.
 * presence = 지금 방에 누가 있는지 (들어오고 나갈 때만 바뀜), broadcast = 움직임 · 감정 같은 짧은 메시지.
 */
export interface RoomTransportHandlers {
  /** 방에 있는 사람 목록이 바뀜 (key = 방문자 번호, value = 그 사람이 올린 소개) */
  onMembers(members: ReadonlyMap<string, unknown>): void
  onMessage(payload: unknown): void
  /** 연결이 끊김 (다시 이어지면 onMembers 가 다시 온다) */
  onInterrupted(): void
}

export interface RoomTransport {
  /** 연결되면 true. 실패 · 시간 초과면 false (에러를 던지지 않는다) */
  connect(handlers: RoomTransportHandlers): Promise<boolean>
  track(profile: Record<string, unknown>): void
  send(payload: Record<string, unknown>): void
  close(): void
}

const CONNECT_TIMEOUT_MS = 8000

/** Supabase Realtime (공개 키만 사용). 라이브러리는 방명록 · 영상관에 들어갈 때 처음 받는다 */
export class SupabaseRoomTransport implements RoomTransport {
  private client: import('@supabase/realtime-js').RealtimeClient | undefined
  private channel: import('@supabase/realtime-js').RealtimeChannel | undefined
  private closed = false
  private readonly topic: string
  private readonly memberKey: string

  constructor(topic: string, memberKey: string) {
    this.topic = topic
    this.memberKey = memberKey
  }

  async connect(handlers: RoomTransportHandlers): Promise<boolean> {
    let module: typeof import('@supabase/realtime-js')
    try {
      module = await import('@supabase/realtime-js')
    } catch {
      return false
    }
    if (this.closed) return false
    const client = new module.RealtimeClient(`${SUPABASE_URL}/realtime/v1`, {
      params: { apikey: SUPABASE_PUBLISHABLE_KEY },
      // 연결 문제는 조용히 혼자 보기로 돌아가므로 콘솔을 어지럽히지 않는다
      logger: () => undefined,
    })
    const channel = client.channel(this.topic, {
      config: { broadcast: { self: false, ack: false }, presence: { key: this.memberKey } },
    })
    this.client = client
    this.channel = channel
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState() as Record<string, unknown[]>
      const members = new Map<string, unknown>()
      for (const [key, list] of Object.entries(state)) members.set(key, Array.isArray(list) ? list[0] : undefined)
      handlers.onMembers(members)
    })
    channel.on('broadcast', { event: 'm' }, (message: { payload?: unknown }) => handlers.onMessage(message.payload))

    return new Promise<boolean>((resolve) => {
      let settled = false
      const timer = window.setTimeout(() => {
        if (settled) return
        settled = true
        resolve(false)
      }, CONNECT_TIMEOUT_MS)
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          if (!settled) {
            settled = true
            window.clearTimeout(timer)
            resolve(true)
          }
          return
        }
        if (!settled) {
          settled = true
          window.clearTimeout(timer)
          resolve(false)
        } else if (!this.closed) {
          handlers.onInterrupted()
        }
      })
    })
  }

  track(profile: Record<string, unknown>): void {
    void this.channel?.track(profile).catch(() => undefined)
  }

  send(payload: Record<string, unknown>): void {
    const channel = this.channel
    // 연결이 안 된 동안에는 보내지 않는다 (라이브러리가 다른 길로 보내려는 것을 막음)
    if (!channel || channel.state !== 'joined') return
    void channel.send({ type: 'broadcast', event: 'm', payload }).catch(() => undefined)
  }

  close(): void {
    this.closed = true
    const { client, channel } = this
    this.client = undefined
    this.channel = undefined
    if (channel) void channel.unsubscribe().catch(() => undefined)
    if (client) {
      void client.removeAllChannels().catch(() => undefined)
      client.disconnect()
    }
  }
}

/**
 * 개발용: 서버 없이 같은 브라우저의 창(탭)끼리만 연결한다. Supabase 메시지를 쓰지 않는다.
 * npm run dev 주소 끝에 ?realtime=local 을 붙였을 때만 쓴다.
 */
export class LocalTabsTransport implements RoomTransport {
  private readonly channel: BroadcastChannel
  private readonly members = new Map<string, { profile: unknown; seenAt: number }>()
  private handlers: RoomTransportHandlers | undefined
  private profile: unknown
  private timer: number | undefined
  private readonly memberKey: string

  constructor(topic: string, memberKey: string) {
    this.memberKey = memberKey
    this.channel = new BroadcastChannel(`bzt-local-${topic}`)
  }

  async connect(handlers: RoomTransportHandlers): Promise<boolean> {
    this.handlers = handlers
    this.channel.onmessage = (event: MessageEvent) => {
      const data = event.data as { kind: string; key: string; profile?: unknown; payload?: unknown }
      if (data.kind === 'hello' || data.kind === 'here') {
        const isNew = !this.members.has(data.key)
        this.members.set(data.key, { profile: data.profile, seenAt: Date.now() })
        if (data.kind === 'hello' && this.profile !== undefined) this.post({ kind: 'here', key: this.memberKey, profile: this.profile })
        if (isNew || data.kind === 'hello') this.emitMembers()
      } else if (data.kind === 'bye') {
        if (this.members.delete(data.key)) this.emitMembers()
      } else if (data.kind === 'm') {
        handlers.onMessage(data.payload)
      }
    }
    // 창이 갑자기 닫혀도 사라지게: 3초마다 "여기 있음", 8초 동안 소식 없으면 나간 것으로 본다
    this.timer = window.setInterval(() => {
      if (this.profile !== undefined) this.post({ kind: 'here', key: this.memberKey, profile: this.profile })
      const now = Date.now()
      let changed = false
      for (const [key, member] of this.members) {
        if (key !== this.memberKey && now - member.seenAt > 8000) {
          this.members.delete(key)
          changed = true
        }
      }
      if (changed) this.emitMembers()
    }, 3000)
    window.addEventListener('pagehide', this.onPageHide)
    return true
  }

  track(profile: Record<string, unknown>): void {
    this.profile = profile
    this.members.set(this.memberKey, { profile, seenAt: Date.now() })
    this.post({ kind: 'hello', key: this.memberKey, profile })
    this.emitMembers()
  }

  send(payload: Record<string, unknown>): void {
    this.post({ kind: 'm', payload })
  }

  close(): void {
    this.post({ kind: 'bye', key: this.memberKey })
    if (this.timer !== undefined) window.clearInterval(this.timer)
    window.removeEventListener('pagehide', this.onPageHide)
    this.channel.close()
    this.handlers = undefined
  }

  private readonly onPageHide = (): void => this.post({ kind: 'bye', key: this.memberKey })

  private post(data: unknown): void {
    try { this.channel.postMessage(data) } catch { /* 닫힌 뒤 */ }
  }

  private emitMembers(): void {
    const map = new Map<string, unknown>()
    for (const [key, member] of this.members) map.set(key, member.profile)
    this.handlers?.onMembers(map)
  }
}
