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
/**
 * 가운데 가벽: 남쪽 벽에서 마술쇼 동굴 앞벽 바깥면까지 5.2m (z 6 → 0.8).
 * 12-13 8.4m → 5.2m로 줄임: 북쪽 벽 초고클럽 글을 읽을 자리를 넓히려고 (동굴 길이만큼만 남김)
 */
export const PARTITION: WallConfig = { id: 'room1-partition', position: { x: 0, z: 3.4 }, length: 5.2, rotationY: Math.PI / 2, artworkSides: ['front', 'back'] }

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

/** 마술쇼 동굴 크기 (아래 ROOM_1_CAVE · 2관 문 위치에서 같이 씀) */
const CAVE_EAST = 5.4
const CAVE_DEPTH = 4.86
/** 동굴 앞벽 바깥면의 z (동굴 벽 두께 0.2m) */
const CAVE_FRONT_Z = depth / 2 - GALLERY_WALL_THICKNESS / 2 - CAVE_DEPTH - 0.2

export const ROOM_1_PORTALS: readonly PortalConfig[] = [
  // 12-13: 2관 문을 동굴 흰 껍질 앞면(북쪽을 바라봄)의 늘어난 부분으로 옮김 — 동굴 입구 동쪽 옆 (x 6.2, 앞면 z 0.8)
  {
    id: 'to-room-2',
    wallId: 'room1-cave',
    offsetX: 0,
    label: '2관 · 한 사람',
    action: 'go-to-room',
    targetRoomId: 'room-2',
    placement: { x: 6.2, z: CAVE_FRONT_Z, facing: { x: 0, z: -1 } },
    sign: 'NEXT',
  },

]


/**
 * 1-2 마술쇼 동굴: 2관 문 맞은편 구석에 붙인 작은 방 (안쪽 약 5.3 × 4.9m, 천장 3.6m).
 * 뒷벽 = 남쪽 벽, 사진 벽 = 가벽 동쪽 면, 새로 세우는 벽 = 북쪽 앞벽(입구) · 동쪽 옆벽.
 * 동굴을 180° 돌려 놓았다: 동굴 안에서 뒷벽(남쪽)을 보면 왼쪽이 동쪽.
 * 12-13: 바깥 흰 껍질을 동쪽 벽까지 늘려 옆길을 막고, 2관 문을 늘어난 껍질 앞면(동굴 입구 동쪽 옆)으로 옮김.
 */
export const ROOM_1_CAVE: CaveConfig = {
  id: 'room1-cave',
  origin: { x: CAVE_EAST, z: depth / 2 - GALLERY_WALL_THICKNESS / 2 },
  rotationY: Math.PI,
  width: CAVE_EAST - GALLERY_WALL_THICKNESS / 2,
  depth: CAVE_DEPTH,
  height: 3.6,
  newSide: 'left',
  door: { center: 2.6, width: 1.8, height: 2.6 },
  sign: '1-2  마술쇼',
  ambient: 0.2,
  // 동굴 옆벽(동쪽)에 마술쇼 영상을 소리 없이 계속 비춤 (플라톤의 동굴 — 벽에 비친 그림자)
  loopVideo: { src: '/videos/1-2-v03.mp4', height: 2.95, centerY: 1.6 },
  // 바깥 흰 껍질을 동쪽 벽(안쪽 면 x 7.86)까지 늘려 동굴 옆길을 막음. 안쪽 방은 그대로
  outerTo: width / 2 - GALLERY_WALL_THICKNESS / 2 - CAVE_EAST,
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
