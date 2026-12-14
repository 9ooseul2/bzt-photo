import { normalizeCustomization, type FrogCustomization } from '../characters/customization/types.ts'
import { isEmotionType, type EmotionType } from '../user/EmotionState.ts'
import type { NavigationPoint } from '../characters/pathfinding/GridPathfinder.ts'

/**
 * 실시간 함께 있기에서 주고받는 메시지 모양.
 * 글자 수를 아끼려고 이름을 짧게 쓴다. 받은 값은 parseMessage 로 검사한 것만 쓴다.
 *
 * go  클릭 이동: 지금 위치(x,z)에서 목적지(d)로 걸어감 (받는 쪽이 길찾기)
 * mv  조이스틱 이동: 지금 위치 · 바라보는 방향(h) · 걷는 중(m=1)/멈춤(m=0), 점프했으면 j=1
 * jp  제자리 점프
 * sit 소파에 앉음 (s = 소파 번호, a = 앉은 시각: 같은 소파를 동시에 고르면 먼저 앉은 사람이 남음)
 * up  소파에서 일어남
 * emo 감정 표시
 * st  지금 상태 한 번에 (새로 들어온 사람에게 알려 줄 때)
 * gb+ 방명록 새 글 번호, gb- 지운 글 번호 (받는 쪽이 서버에서 직접 확인)
 */
export type RealtimeMessage =
  | { t: 'go'; x: number; z: number; d: NavigationPoint }
  | { t: 'mv'; x: number; z: number; h: number; m: boolean; j: boolean }
  | { t: 'jp' }
  | { t: 'sit'; s: string; a: number }
  | { t: 'up'; x: number; z: number }
  | { t: 'emo'; e: EmotionType }
  | { t: 'st'; x: number; z: number; h: number; s: string | null; a: number; d: NavigationPoint | null }
  | { t: 'gb+'; g: string }
  | { t: 'gb-'; g: string }

export interface ReceivedMessage {
  from: string
  message: RealtimeMessage
}

/** presence 에 올리는 내 소개 (들어올 때 · 꾸미기를 바꿀 때만) */
export interface PresenceProfile {
  nickname: string
  look: FrogCustomization
}

/** 방 크기: 이 범위를 벗어난 좌표는 버린다 */
export interface RoomBounds {
  halfWidth: number
  halfDepth: number
}

const MAX_ID_LENGTH = 64
const NICKNAME_MAX = 12

export function isValidId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_ID_LENGTH && /^[\w-]+$/.test(value)
}

/** 좌표는 소수 둘째 자리까지만 보낸다 (1cm, 글자 수 절약) */
export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function parseProfile(value: unknown): PresenceProfile | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (typeof record.n !== 'string') return null
  const nickname = Array.from(record.n.trim()).slice(0, NICKNAME_MAX).join('')
  if (!nickname) return null
  return { nickname, look: normalizeCustomization(record.l as Partial<FrogCustomization> | undefined) }
}

export function encodeProfile(profile: PresenceProfile): Record<string, unknown> {
  return { n: profile.nickname, l: { color: profile.look.color, accessories: profile.look.accessories } }
}

/** 받은 메시지 검사: 모양이 맞고 방 안 좌표 · 아는 소파 · 아는 감정일 때만 돌려준다 */
export function parseMessage(value: unknown, bounds: RoomBounds, seatIds: ReadonlySet<string>): ReceivedMessage | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  if (!isValidId(raw.i)) return null
  const from = raw.i
  const point = (x: unknown, z: unknown): NavigationPoint | null => {
    if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return null
    if (Math.abs(x) > bounds.halfWidth || Math.abs(z) > bounds.halfDepth) return null
    return { x, z }
  }
  const heading = (h: unknown): number | null => (typeof h === 'number' && Number.isFinite(h) && Math.abs(h) < 100 ? h : null)
  const seat = (s: unknown): string | null => (typeof s === 'string' && seatIds.has(s) ? s : null)
  const time = (a: unknown): number => (typeof a === 'number' && Number.isFinite(a) ? a : Number.MAX_SAFE_INTEGER)
  const pair = (d: unknown): NavigationPoint | null => (Array.isArray(d) && d.length === 2 ? point(d[0], d[1]) : null)

  switch (raw.t) {
    case 'go': {
      const at = point(raw.x, raw.z)
      const destination = pair(raw.d)
      return at && destination ? { from, message: { t: 'go', ...at, d: destination } } : null
    }
    case 'mv': {
      const at = point(raw.x, raw.z)
      const h = heading(raw.h)
      return at && h !== null ? { from, message: { t: 'mv', ...at, h, m: raw.m === 1, j: raw.j === 1 } } : null
    }
    case 'jp':
      return { from, message: { t: 'jp' } }
    case 'sit': {
      const s = seat(raw.s)
      return s ? { from, message: { t: 'sit', s, a: time(raw.a) } } : null
    }
    case 'up': {
      const at = point(raw.x, raw.z)
      return at ? { from, message: { t: 'up', ...at } } : null
    }
    case 'emo':
      return typeof raw.e === 'string' && isEmotionType(raw.e) ? { from, message: { t: 'emo', e: raw.e } } : null
    case 'st': {
      const at = point(raw.x, raw.z)
      const h = heading(raw.h)
      if (!at || h === null) return null
      return { from, message: { t: 'st', ...at, h, s: seat(raw.s), a: time(raw.a), d: pair(raw.d) } }
    }
    case 'gb+':
    case 'gb-':
      return isValidId(raw.g) ? { from, message: { t: raw.t, g: raw.g } } : null
    default:
      return null
  }
}

/** 보낼 때: 글자 수를 줄인 모양으로 바꾼다 */
export function encodeMessage(from: string, message: RealtimeMessage): Record<string, unknown> {
  switch (message.t) {
    case 'go':
      return { i: from, t: 'go', x: round2(message.x), z: round2(message.z), d: [round2(message.d.x), round2(message.d.z)] }
    case 'mv': {
      const out: Record<string, unknown> = { i: from, t: 'mv', x: round2(message.x), z: round2(message.z), h: round2(message.h), m: message.m ? 1 : 0 }
      if (message.j) out.j = 1
      return out
    }
    case 'up':
      return { i: from, t: 'up', x: round2(message.x), z: round2(message.z) }
    case 'st':
      return {
        i: from, t: 'st', x: round2(message.x), z: round2(message.z), h: round2(message.h),
        s: message.s, a: message.a, d: message.d ? [round2(message.d.x), round2(message.d.z)] : null,
      }
    default:
      return { i: from, ...message }
  }
}
