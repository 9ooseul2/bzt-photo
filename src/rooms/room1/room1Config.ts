import type { ExhibitionRoomConfig, WallConfig } from '../../scenes/exhibition/types.ts'
import type { PortalConfig } from '../../scenes/portals/types.ts'
import { GALLERY_WALL_HEIGHT, GALLERY_WALL_THICKNESS } from '../shared/partStyles.ts'

/**
 * 1관 · 나 (14 × 10m, 사진 13장) — 파트1
 * 남쪽 입구로 들어와 가운데 가벽을 끼고 한 바퀴 도는 U자 동선.
 * 좌표: x = 동(+)·서(-), z = 남(+)·북(-). 방 가운데가 (0, 0).
 *
 *   1-1 선언문 (3장)   서쪽 벽
 *   1-2 마술쇼 (2장)   북쪽 벽 서쪽 (③단계에서 "동굴" 코너로 바뀜)
 *   1-3 초고클럽 (8장) 북쪽 벽 동쪽 3 · 동쪽 벽 3 · 가벽 동쪽 면 2
 */
const width = 14
const depth = 10
const entranceX = -4.2
const entranceWidth = 3
const southZ = depth / 2

export const WALL_NORTH: WallConfig = { id: 'room1-wall-north', position: { x: 0, z: -depth / 2 }, length: width, rotationY: 0, artworkSides: ['front'] }
export const WALL_WEST: WallConfig = { id: 'room1-wall-west', position: { x: -width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['front'] }
export const WALL_EAST: WallConfig = { id: 'room1-wall-east', position: { x: width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2, artworkSides: ['back'] }
const southWestEnd = entranceX - entranceWidth / 2
const southEastStart = entranceX + entranceWidth / 2
const WALL_SOUTH_WEST: WallConfig = {
  id: 'room1-wall-south-west',
  position: { x: (-width / 2 + southWestEnd) / 2, z: southZ },
  length: southWestEnd + width / 2,
  rotationY: 0,
}
const WALL_SOUTH_EAST: WallConfig = {
  id: 'room1-wall-south-east',
  position: { x: (southEastStart + width / 2) / 2, z: southZ },
  length: width / 2 - southEastStart,
  rotationY: 0,
}
/** 가운데 가벽: 남쪽 벽에서 북쪽으로 6.9m (z 5 → -1.9) */
export const PARTITION: WallConfig = { id: 'room1-partition', position: { x: 0, z: 1.55 }, length: 6.9, rotationY: Math.PI / 2, artworkSides: ['front', 'back'] }

export const ROOM_1_CONFIG: ExhibitionRoomConfig = {
  id: 'room-1',
  displayName: '1관 · 나',
  dimensions: { width, depth, wallHeight: GALLERY_WALL_HEIGHT },
  wallThickness: GALLERY_WALL_THICKNESS,
  floor: { id: 'room1-floor', color: '#ee312f' },
  ceiling: { id: 'room1-ceiling', height: GALLERY_WALL_HEIGHT, thickness: 0.28, color: '#fbf9f4' },
  // 입구 바로 안쪽, 북쪽(선언문 벽 방향)을 보고 시작
  spawnPoint: { x: entranceX, z: 3.4 },
  exteriorWalls: [WALL_NORTH, WALL_WEST, WALL_EAST, WALL_SOUTH_WEST, WALL_SOUTH_EAST],
  partitions: [PARTITION],
  entrance: {
    id: 'room1-entrance',
    position: { x: entranceX, z: southZ },
    width: entranceWidth,
    height: 3.8,
    rotationY: 0,
  },
}

export const ROOM_1_PORTALS: readonly PortalConfig[] = [
  // 동쪽 벽 남쪽 (z ≈ 2.6). 세로 벽은 offsetX가 +일수록 북쪽이라 -2.6
  { id: 'to-room-2', wallId: WALL_EAST.id, offsetX: -2.6, label: '2관 · 한 사람', action: 'go-to-room', targetRoomId: 'room-2' },
]

