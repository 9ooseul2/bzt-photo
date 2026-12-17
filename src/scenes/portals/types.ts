export type PortalAction = 'enter-guestbook' | 'return-to-gallery' | 'open-gift-shop' | 'go-to-room'

/** Data-only portal placement so changing destinations never touches scene code. */
export interface PortalConfig {
  id: string
  wallId: string
  /** Horizontal offset from the wall centre, measured along the wall's local X axis. */
  offsetX: number
  label: string
  action: PortalAction
  /** Required by room-to-room portals and intentionally optional for local actions. */
  targetRoomId?: string
  /**
   * 전시실 벽이 아닌 곳(예: 마술쇼 동굴 안벽)에 문을 놓을 때: 문 바닥 가운데 위치(평면도 좌표)와 문이 바라보는 쪽.
   * 있으면 wallId · offsetX 대신 이것으로 놓는다.
   */
  placement?: { x: number; z: number; facing: { x: number; z: number } }
  /** 문 위에 빛나는 글자 (예: 'NEXT'). 방명록 굿즈샵 문 위 EXIT 글자와 같은 모양 */
  sign?: string
}
