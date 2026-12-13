import type { ExhibitionRoomConfig, WallConfig } from '../../scenes/exhibition/types.ts'
import type { PortalConfig } from '../../scenes/portals/types.ts'
import { GALLERY_WALL_HEIGHT, GALLERY_WALL_THICKNESS } from '../shared/partStyles.ts'
import type { FloorMarkSpot } from '../../scenes/exhibition/floorMarks.ts'

/**
 * 4관 · 세계 (26 × 22m, 사진 70장) — 파트2, 가장 넓은 방
 * B안: 긴 ㄱ자 복도 → 탁 트인 광장.
 * 남쪽 벽 동쪽 문(3관에서) → 남쪽 복도를 서쪽으로(포틀럭) → 서쪽 복도를 북쪽으로(북토크)
 * → 복도 끝에서 21 × 17m 광장이 열림 (복도 벽 광장 쪽 면 봉사활동 · 동쪽 벽 피크닉 콜라주) → 그 옆 방명록 문.
 * 광장과 방명록 문은 ㄱ자 벽에 가려 복도를 다 지나기 전에는 보이지 않는다.
 * 영상관은 문 대신 구역별 영상 버튼과 '이동' 메뉴로 들어간다.
 * 좌표: x = 동(+)·서(-), z = 남(+)·북(-). 방 가운데가 (0, 0).
 */
const width = 26
const depth = 22

export const WALL_NORTH: WallConfig = { id: 'room4-wall-north', position: { x: 0, z: -depth / 2 }, length: width, rotationY: 0, artworkSides: ['front'] }
export const WALL_SOUTH: WallConfig = { id: 'room4-wall-south', position: { x: 0, z: depth / 2 }, length: width, rotationY: 0, artworkSides: ['back'] }
export const WALL_WEST: WallConfig = { id: 'room4-wall-west', position: { x: -width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['front'] }
export const WALL_EAST: WallConfig = { id: 'room4-wall-east', position: { x: width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['back'] }
/**
 * 복도 벽(가로): 동쪽 벽에 붙어 서쪽으로 (x 13 → -8.14), z = 6.
 * 남쪽 면(front) = 남쪽 복도, 북쪽 면(back) = 광장
 */
export const CORRIDOR_WALL_SOUTH: WallConfig = { id: 'room4-corridor-wall-south', position: { x: 2.43, z: 6 }, length: 21.14, rotationY: 0, artworkSides: ['front', 'back'] }
/**
 * 복도 벽(세로): x = -8, z 6 → -5. 북쪽 끝 6m가 광장으로 열리는 길.
 * 서쪽 면(back) = 서쪽 복도, 동쪽 면(front) = 광장
 */
export const CORRIDOR_WALL_WEST: WallConfig = { id: 'room4-corridor-wall-west', position: { x: -8, z: 0.5 }, length: 11, rotationY: Math.PI / 2, artworkSides: ['front', 'back'] }

export const ROOM_4_CONFIG: ExhibitionRoomConfig = {
  id: 'room-4',
  displayName: '4관 · 세계',
  dimensions: { width, depth, wallHeight: GALLERY_WALL_HEIGHT },
  wallThickness: GALLERY_WALL_THICKNESS,
  floor: { id: 'room4-floor', color: '#fed402' },
  ceiling: { id: 'room4-ceiling', height: GALLERY_WALL_HEIGHT, thickness: 0.28, color: '#fbf9f4' },
  // 3관에서 들어오는 남쪽 벽 동쪽 문 앞
  spawnPoint: { x: 10, z: 8.8 },
  exteriorWalls: [WALL_NORTH, WALL_SOUTH, WALL_WEST, WALL_EAST],
  partitions: [CORRIDOR_WALL_SOUTH, CORRIDOR_WALL_WEST],
  entrance: {
    id: 'room4-formal-entrance',
    // 방 이동은 문(포털)으로 하므로 형식상의 입구
    position: { x: 0, z: depth / 2 },
    width: 0.1,
    height: 0.1,
    rotationY: 0,
  },
}

export const ROOM_4_PORTALS: readonly PortalConfig[] = [
  // 남쪽 벽 동쪽 x = 10 (3관에서). 광장 동쪽 벽, 콜라주 옆 z = 3.2: 방명록 (세로 벽은 offsetX가 +일수록 북쪽)
  { id: 'to-room-3', wallId: WALL_SOUTH.id, offsetX: 10, label: '3관 · 곁의 사람들', action: 'go-to-room', targetRoomId: 'room-3' },
  { id: 'to-guestbook', wallId: WALL_EAST.id, offsetX: -3.2, label: '방명록 남기기', action: 'enter-guestbook' },
]

/** 바닥 '>' 안내 표시: 길이 꺾여서 헷갈리는 곳에만 (toward = 가리키는 쪽) */
export const ROOM_4_FLOOR_MARKS: readonly FloorMarkSpot[] = [
  // 입구 바로 앞: 왼쪽 긴 복도로 (오른쪽은 막다른 길)
  { x: 7.8, z: 8.5, toward: { x: 4, z: 8.5 } },
  // 남쪽 복도 서쪽 끝: 위쪽 복도로
  { x: -9.2, z: 8.5, toward: { x: -10.8, z: 5 } },
  // 서쪽 복도 끝: 광장으로
  { x: -10.5, z: -6.5, toward: { x: -6, z: -8.4 } },
]
