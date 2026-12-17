import type { ExhibitionRoomConfig, WallConfig } from '../../scenes/exhibition/types.ts'
import type { PortalConfig } from '../../scenes/portals/types.ts'
import { GALLERY_WALL_HEIGHT, GALLERY_WALL_THICKNESS } from '../shared/partStyles.ts'
import type { FloorMarkSpot } from '../../scenes/exhibition/floorMarks.ts'

/**
 * 2관 · 한 사람 (22 × 16m, 사진 59장) — 파트1
 * ㄹ자 통로 3줄. 서쪽 벽 북쪽 문(1관에서) → 북쪽 통로 → 가운데 통로 → 남쪽 통로 → 동쪽 벽 남쪽 문(3관으로).
 * 좌표: x = 동(+)·서(-), z = 남(+)·북(-). 방 가운데가 (0, 0).
 * 가벽 끝은 바깥 벽 중심선에 닿게 해서 틈으로 빠져나가지 않게 한다.
 */
const width = 22
const depth = 16

export const WALL_NORTH: WallConfig = { id: 'room2-wall-north', position: { x: 0, z: -depth / 2 }, length: width, rotationY: 0, artworkSides: ['front'] }
export const WALL_SOUTH: WallConfig = { id: 'room2-wall-south', position: { x: 0, z: depth / 2 }, length: width, rotationY: 0, artworkSides: ['back'] }
export const WALL_WEST: WallConfig = { id: 'room2-wall-west', position: { x: -width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['front'] }
export const WALL_EAST: WallConfig = { id: 'room2-wall-east', position: { x: width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['back'] }
/** 위 가벽: 서쪽 벽에서 동쪽으로 15.6m (x -11 → 4.6) */
export const PARTITION_A: WallConfig = { id: 'room2-partition-a', position: { x: -3.2, z: -2.6 }, length: 15.6, rotationY: 0, artworkSides: ['front', 'back'] }
/** 아래 가벽: 동쪽 벽에서 서쪽으로 15.6m (x 11 → -4.6) */
export const PARTITION_B: WallConfig = { id: 'room2-partition-b', position: { x: 3.2, z: 2.6 }, length: 15.6, rotationY: 0, artworkSides: ['front', 'back'] }

export const ROOM_2_CONFIG: ExhibitionRoomConfig = {
  id: 'room-2',
  displayName: '2관 · 한 사람',
  dimensions: { width, depth, wallHeight: GALLERY_WALL_HEIGHT },
  wallThickness: GALLERY_WALL_THICKNESS,
  floor: { id: 'room2-floor', color: '#ee312f' },
  ceiling: { id: 'room2-ceiling', height: GALLERY_WALL_HEIGHT, thickness: 0.28, color: '#fbf9f4' },
  // 1관에서 들어오는 문 앞
  spawnPoint: { x: -9.4, z: -5.5 },
  exteriorWalls: [WALL_NORTH, WALL_SOUTH, WALL_WEST, WALL_EAST],
  partitions: [PARTITION_A, PARTITION_B],
  entrance: {
    id: 'room2-formal-entrance',
    // 방 이동은 문(포털)으로 하므로 형식상의 입구
    position: { x: 0, z: depth / 2 },
    width: 0.1,
    height: 0.1,
    rotationY: 0,
  },
}

export const ROOM_2_PORTALS: readonly PortalConfig[] = [
  // 서쪽 벽 북쪽 (z ≈ -5.5), 동쪽 벽 남쪽 (z ≈ 5.6). 세로 벽은 offsetX가 +일수록 북쪽
  { id: 'to-room-1', wallId: WALL_WEST.id, offsetX: 5.5, label: '1관 · 나', action: 'go-to-room', targetRoomId: 'room-1', sign: 'BACK' },
  { id: 'to-room-3', wallId: WALL_EAST.id, offsetX: -5.6, label: '3관 · 곁의 사람들', action: 'go-to-room', targetRoomId: 'room-3', sign: 'NEXT' },
]

/** 바닥 '>' 안내 표시: 길이 꺾여서 헷갈리는 곳에만 (toward = 가리키는 쪽) */
export const ROOM_2_FLOOR_MARKS: readonly FloorMarkSpot[] = [
  // 첫째 통로 동쪽 끝: 아래 통로로
  { x: 6.2, z: -5.3, toward: { x: 8.5, z: -1.5 } },
  // 둘째 통로 서쪽 끝: 마지막 통로로
  { x: -6.2, z: 0, toward: { x: -8.5, z: 4 } },
]
