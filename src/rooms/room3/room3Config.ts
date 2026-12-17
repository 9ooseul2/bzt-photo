import type { ExhibitionRoomConfig, WallConfig } from '../../scenes/exhibition/types.ts'
import type { PortalConfig } from '../../scenes/portals/types.ts'
import { GALLERY_WALL_HEIGHT, GALLERY_WALL_THICKNESS } from '../shared/partStyles.ts'
import type { FloorMarkSpot } from '../../scenes/exhibition/floorMarks.ts'

/**
 * 3관 · 곁의 사람들 (18 × 16m, 사진 23장) — 파트2
 * 가벽 두 개가 서로를 마주 보는("곁") S자 통로 3줄. 입구에서 출구가 보이지 않게 한다.
 * 남쪽 벽 서쪽 문(2관에서) → 서쪽 통로 북으로 → 가운데 통로 남으로 → 동쪽 통로 북으로 → 북쪽 벽 동쪽 문(4관으로).
 * 좌표: x = 동(+)·서(-), z = 남(+)·북(-). 방 가운데가 (0, 0).
 */
const width = 18
const depth = 16

export const WALL_NORTH: WallConfig = { id: 'room3-wall-north', position: { x: 0, z: -depth / 2 }, length: width, rotationY: 0, artworkSides: ['front'] }
export const WALL_SOUTH: WallConfig = { id: 'room3-wall-south', position: { x: 0, z: depth / 2 }, length: width, rotationY: 0, artworkSides: ['back'] }
export const WALL_WEST: WallConfig = { id: 'room3-wall-west', position: { x: -width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['front'] }
export const WALL_EAST: WallConfig = { id: 'room3-wall-east', position: { x: width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['back'] }
/** 서쪽 가벽: 남쪽 벽에 붙어 북쪽으로 11.5m (z 8 → -3.5). 북쪽 끝 4.5m가 다음 통로로 꺾는 길 */
export const ISLAND_WEST: WallConfig = { id: 'room3-island-west', position: { x: -3, z: 2.25 }, length: 11.5, rotationY: Math.PI / 2, artworkSides: ['front', 'back'] }
/** 동쪽 가벽: 북쪽 벽에 붙어 남쪽으로 11.5m (z -8 → 3.5). 남쪽 끝 4.5m가 마지막 통로로 꺾는 길 */
export const ISLAND_EAST: WallConfig = { id: 'room3-island-east', position: { x: 3, z: -2.25 }, length: 11.5, rotationY: Math.PI / 2, artworkSides: ['front', 'back'] }

export const ROOM_3_CONFIG: ExhibitionRoomConfig = {
  id: 'room-3',
  displayName: '3관 · 곁의 사람들',
  dimensions: { width, depth, wallHeight: GALLERY_WALL_HEIGHT },
  wallThickness: GALLERY_WALL_THICKNESS,
  floor: { id: 'room3-floor', color: '#fed402' },
  ceiling: { id: 'room3-ceiling', height: GALLERY_WALL_HEIGHT, thickness: 0.28, color: '#fbf9f4' },
  // 2관에서 들어오는 남쪽 벽 서쪽 문 앞
  spawnPoint: { x: -6, z: 6.2 },
  exteriorWalls: [WALL_NORTH, WALL_SOUTH, WALL_WEST, WALL_EAST],
  partitions: [ISLAND_WEST, ISLAND_EAST],
  entrance: {
    id: 'room3-formal-entrance',
    // 방 이동은 문(포털)으로 하므로 형식상의 입구
    position: { x: 0, z: depth / 2 },
    width: 0.1,
    height: 0.1,
    rotationY: 0,
  },
}

export const ROOM_3_PORTALS: readonly PortalConfig[] = [
  // 남쪽 벽 서쪽 통로 x = -6(2관에서), 북쪽 벽 동쪽 통로 x = 6(4관으로)
  { id: 'to-room-2', wallId: WALL_SOUTH.id, offsetX: -6, label: '2관 · 한 사람', action: 'go-to-room', targetRoomId: 'room-2', sign: 'BACK' },
  { id: 'to-room-4', wallId: WALL_NORTH.id, offsetX: 6, label: '4관 · 세계', action: 'go-to-room', targetRoomId: 'room-4', sign: 'NEXT' },
]

/** 바닥 '>' 안내 표시: 길이 꺾여서 헷갈리는 곳에만 (toward = 가리키는 쪽) */
export const ROOM_3_FLOOR_MARKS: readonly FloorMarkSpot[] = [
  // 서쪽 통로 위쪽 끝: 가운데 통로로
  { x: -6, z: -4.2, toward: { x: -1.5, z: -6.2 } },
  // 가운데 통로 아래쪽 끝: 동쪽 통로로
  { x: 0, z: 4.2, toward: { x: 4.5, z: 6.2 } },
]
