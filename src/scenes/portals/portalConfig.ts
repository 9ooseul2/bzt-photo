import type { PortalConfig } from './types.ts'

/** 12-15: 마술쇼 동굴 입구와 같은 크기의 직사각형 문 (가로 1.8m × 세로 2.6m) */
export const PORTAL_WIDTH = 1.8
export const PORTAL_HEIGHT = 2.6
/** Gives the simple wood arch enough presence without protruding far from its wall. */
export const PORTAL_FRAME_WIDTH = 0.18
export const PORTAL_FRAME_THICKNESS = 0.14
/** Prevents z-fighting while keeping the back of the frame visually close to its wall. */
export const PORTAL_WALL_GAP = 0.028
/** Floating labels sit clear of the arch crown and remain readable over the wall. */
export const PORTAL_LABEL_HEIGHT = 3.58
/** Visitors stop at this comfortable viewing distance before turning toward a portal. */
export const APPROACH_DISTANCE = 1.55
export const PORTAL_ALREADY_NEAR_DISTANCE = 0.62
/** Extra clearance checks handle an unusual door location near an obstacle. */
export const APPROACH_RETRY_INCREMENT = 0.35
export const APPROACH_RETRY_COUNT = 3
/** Slow, narrow changes preserve the gallery's calm lighting language. */
export const PORTAL_PULSE_PERIOD = 5.2
export const PORTAL_BASE_OPACITY = 0.78
export const PORTAL_PULSE_AMPLITUDE = 0.045
export const PORTAL_LABEL_FLOAT_AMPLITUDE = 0.05
export const PORTAL_LABEL_FLOAT_PERIOD = 3.2

export const GUESTBOOK_PORTALS: PortalConfig[] = [
  // From inside while facing south, positive wall-local X appears on the viewer's left.
  { id: 'to-gallery', wallId: 'guestbook-wall-south', offsetX: 6, label: '전시실로 돌아가기', action: 'return-to-gallery', sign: 'BACK' },
  // 12-15: 굿즈샵 문은 처음 들어왔을 때 보이는 맞은편(북쪽) 벽의 왼쪽으로 (북쪽 벽은 x가 그대로 왼쪽→오른쪽)
  { id: 'gift-shop', wallId: 'guestbook-wall-north', offsetX: -6, label: '비서재가 더\n궁금하신가요?', action: 'open-gift-shop' },
]
