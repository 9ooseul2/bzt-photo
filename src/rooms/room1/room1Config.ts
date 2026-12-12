import type { ExhibitionRoomConfig, WallConfig } from '../../scenes/exhibition/types.ts'
import type { PortalConfig } from '../../scenes/portals/types.ts'
import type { CaveConfig } from '../../scenes/exhibition/cave/CaveCorner.ts'
import { GALLERY_WALL_HEIGHT, GALLERY_WALL_THICKNESS } from '../shared/partStyles.ts'
import type { FloorMarkSpot } from '../../scenes/exhibition/floorMarks.ts'

/**
 * 1관 · 나 (16 × 12m, 사진 13장) — 파트1
 * 남쪽 입구로 들어와 가운데 가벽을 끼고 한 바퀴 도는 U자 동선.
 * 좌표: x = 동(+)·서(-), z = 남(+)·북(-). 방 가운데가 (0, 0).
 * 걷는 순서: 1-1 → 1-3 → 1-2 마술쇼 동굴 → 2관 (동굴이 1관의 마지막 코너)
 *
 *   1-1 선언문 (3장)   서쪽 벽
 *   1-3 초고클럽 (8장) 북쪽 벽 6 · 동쪽 벽 북쪽 2
 *   1-2 마술쇼 (2장)   2관 문 맞은편 구석(가벽 · 남쪽 벽)의 "동굴" 안 (낮은 천장, 입구 하나)
 */
const width = 16
const depth = 12
const entranceX = -4.8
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
/** 가운데 가벽: 남쪽 벽에서 북쪽으로 8.4m (z 6 → -2.4) */
export const PARTITION: WallConfig = { id: 'room1-partition', position: { x: 0, z: 1.8 }, length: 8.4, rotationY: Math.PI / 2, artworkSides: ['front', 'back'] }

export const ROOM_1_CONFIG: ExhibitionRoomConfig = {
  id: 'room-1',
  displayName: '1관 · 나',
  dimensions: { width, depth, wallHeight: GALLERY_WALL_HEIGHT },
  wallThickness: GALLERY_WALL_THICKNESS,
  floor: { id: 'room1-floor', color: '#ee312f' },
  ceiling: { id: 'room1-ceiling', height: GALLERY_WALL_HEIGHT, thickness: 0.28, color: '#fbf9f4' },
  // 입구 바로 안쪽, 북쪽(선언문 벽 방향)을 보고 시작
  spawnPoint: { x: entranceX, z: 4.4 },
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
  // 동쪽 벽 남쪽 (z ≈ 3.4, 동굴 옆 길 끝). 세로 벽은 offsetX가 +일수록 북쪽이라 -3.4
  { id: 'to-room-2', wallId: WALL_EAST.id, offsetX: -3.4, label: '2관 · 한 사람', action: 'go-to-room', targetRoomId: 'room-2' },
]


/**
 * 1-2 마술쇼 동굴: 2관 문 맞은편 구석에 붙인 작은 방 (안쪽 약 5.3 × 4.9m, 천장 3.6m).
 * 뒷벽 = 남쪽 벽, 사진 벽 = 가벽 동쪽 면, 새로 세우는 벽 = 북쪽 앞벽(입구) · 동쪽 옆벽.
 * 동굴을 180° 돌려 놓았다: 동굴 안에서 뒷벽(남쪽)을 보면 왼쪽이 동쪽.
 * 동쪽 옆벽(x 5.5)과 동쪽 벽 사이 약 2.2m가 2관 문으로 가는 길.
 */
const CAVE_EAST = 5.4
export const ROOM_1_CAVE: CaveConfig = {
  id: 'room1-cave',
  origin: { x: CAVE_EAST, z: depth / 2 - GALLERY_WALL_THICKNESS / 2 },
  rotationY: Math.PI,
  width: CAVE_EAST - GALLERY_WALL_THICKNESS / 2,
  depth: 4.86,
  height: 3.6,
  newSide: 'left',
  door: { center: 2.6, width: 1.8, height: 2.6 },
  sign: '1-2  마술쇼',
  ambient: 0.2,
  wallText: {
    zone: '1-2  마술쇼',
    titleLines: ['일요일 낮', '비서재 관람 수칙'],
    intro: '이 안내문을 읽고 계신다면 당신은 이미 동굴 안에 있습니다. 당황하지 마세요. 아래 수칙만 지키면 안전합니다.',
    rules: [
      '1. 일요일 낮, 비서재는 잠시 플라톤의 동굴이 됩니다. 평소와 같은 문으로 들어왔더라도 그렇습니다.',
      '2. 벽에 비치는 것은 그림자입니다. 놀라지 마세요. 인간이 처음 마주하는 세계는 언제나 그림자였습니다.',
      '3. 무대 위에서 본 것은 전부 가짜입니다. 가짜임에도 믿어도 됩니다. 이곳은 믿어도 안전한 세계입니다.',
      '4. "어떻게 한 거지?"라는 생각이 든다면 정상입니다. 당신은 가짜를 통해 진짜를 상상하는 중입니다.',
      '5. 무대 위에서 기적을 찾지 마세요. 우리가 바라는 기적은 늘 무대 밖에서 이루어집니다.',
      '6. 나가는 길에 무언가를 되찾은 기분이 든다면 그것은 당신의 순수성입니다. 원래 당신 것이니 가져가셔도 됩니다.',
      '7. 재미는 반드시 보장됩니다. 이 수칙만은 의심하지 마세요.',
    ],
  },
}

/** 바닥 '>' 안내 표시: 길이 꺾여서 헷갈리는 곳에만 (toward = 가리키는 쪽) */
export const ROOM_1_FLOOR_MARKS: readonly FloorMarkSpot[] = [
  // 북쪽 끝: 가벽 너머 오른쪽(초고클럽)으로
  { x: -3.4, z: -3.9, toward: { x: 1, z: -4.2 } },
  // 동쪽 칸: 아래쪽 마술쇼 동굴 입구로
  { x: 2.8, z: -1.9, toward: { x: 2.8, z: 1.5 } },
]
