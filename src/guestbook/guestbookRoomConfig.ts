import type { ExhibitionRoomConfig } from '../scenes/exhibition/types.ts'
import type { RoomAppearanceConfig } from '../rooms/types.ts'
import { GUESTBOOK_ROOM_DIMENSIONS } from './GuestbookPlacement.ts'

const { depth, wallHeight, width } = GUESTBOOK_ROOM_DIMENSIONS

/** Independent room plan for the personal guestbook viewing experience. */
export const GUESTBOOK_ROOM_CONFIG: ExhibitionRoomConfig = {
  id: 'guestbook-gallery',
  dimensions: { width, depth, wallHeight },
  wallThickness: 0.28,
  floor: { id: 'guestbook-floor', color: '#3a3a3d' },
  ceiling: { id: 'guestbook-ceiling', height: wallHeight, thickness: 0.28, color: '#f4f3ef' },
  spawnPoint: { x: 0, z: depth / 2 - 2.7 },
  exteriorWalls: [
    { id: 'guestbook-wall-north', position: { x: 0, z: -depth / 2 }, length: width, rotationY: 0 },
    { id: 'guestbook-wall-west', position: { x: -width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2 },
    { id: 'guestbook-wall-east', position: { x: width / 2, z: 0 }, length: depth, rotationY: Math.PI / 2 },
    { id: 'guestbook-wall-south', position: { x: 0, z: depth / 2 }, length: width, rotationY: 0 },
  ],
  partitions: [],
  entrance: {
    id: 'guestbook-entrance',
    // Navigation is handled by UI for now, so the structural doorway stays visually minimal.
    position: { x: 0, z: depth / 2 },
    width: 0.1,
    height: 0.1,
    rotationY: 0,
  },
}

/**
 * 12-15: 실제 비서재처럼 흰 벽 · 흰 천장 · 짙은 회색 카펫.
 * 전시실 루프 카펫(floorTexture: 'loop')은 들어갈 때마다 큰 그림을 새로 그려 로딩이 0.3초쯤 늘어서 쓰지 않고,
 * 작은 조각을 되풀이하는 가벼운 카펫을 GuestbookScene에서 깐다 (GuestbookFurniture.createCarpet, 12-16)
 */
export const GUESTBOOK_ROOM_APPEARANCE: RoomAppearanceConfig = {
  wallColor: '#f4f3ef',
  ceilingColor: '#f4f3ef',
  floorColor: '#3a3a3d',
  floorRoughness: 0.95,
}
