import type { ExhibitionRoomConfig, WallConfig } from '../../scenes/exhibition/types.ts'
import type { PortalConfig } from '../../scenes/portals/types.ts'
import { GALLERY_WALL_HEIGHT, GALLERY_WALL_THICKNESS } from '../shared/partStyles.ts'
import type { FloorMarkSpot } from '../../scenes/exhibition/floorMarks.ts'
import type { BenchConfig } from '../../scenes/exhibition/benches/RoomBenches.ts'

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
 * 복도 벽(가로): 동쪽 벽에 붙어 서쪽으로 (x 13 → -5.77), z = 6.
 * 남쪽 면(front) = 남쪽 복도, 북쪽 면(back) = 광장
 * 12-17: 서쪽 통로(「밀어걷기」 글)를 넓히려고 21.14 → 18.77m로 줄임
 */
export const CORRIDOR_WALL_SOUTH: WallConfig = { id: 'room4-corridor-wall-south', position: { x: 3.615, z: 6 }, length: 18.77, rotationY: 0, artworkSides: ['front', 'back'] }
/**
 * 복도 벽(세로): x = -5.63, z 6 → -5. 북쪽 끝 6m가 광장으로 열리는 길.
 * 서쪽 면(back) = 서쪽 복도, 동쪽 면(front) = 광장
 * 12-17: x -8 → -5.63으로 옮겨 서쪽 통로 5m → 7.37m (3관 통로 6m보다 넓게, 휴대폰에서도 글을 읽기 쉽게)
 */
export const CORRIDOR_WALL_WEST: WallConfig = { id: 'room4-corridor-wall-west', position: { x: -5.63, z: 0.5 }, length: 11, rotationY: Math.PI / 2, artworkSides: ['front', 'back'] }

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
  { id: 'to-room-3', wallId: WALL_SOUTH.id, offsetX: 10, label: '3관 · 곁의 사람들', action: 'go-to-room', targetRoomId: 'room-3', sign: 'BACK' },
  { id: 'to-guestbook', wallId: WALL_EAST.id, offsetX: -3.2, label: '방명록 남기기', action: 'enter-guestbook', sign: 'NEXT' },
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

/**
 * 광장 가운데 벤치 2개 (12-17): 긴 글을 앉아서 천천히 읽도록.
 * 하나는 4-가벽1 북쪽면(「샤넬의 일기」, 남쪽)을, 하나는 4-북벽(「비서재와 함께해 주신 분들께」)을 바라본다.
 * 앉으면 캐릭터와 카메라가 그 벽 쪽을 본다. 전시실은 혼자 보는 곳이라 벤치마다 한 자리(가운데)만.
 */
export const ROOM_4_BENCHES: readonly BenchConfig[] = [
  // 광장 가운데에 등을 맞대고 두 개. 남쪽 벤치는 「샤넬의 일기」(4-가벽1 북쪽면)를 본다
  { id: 'room4-bench-south', x: 4.0, z: -0.9, lookAt: { x: 4.0, z: 6 } },
  // 북쪽 벤치는 「함께해 주신 분들께」 편지(4-북벽)를 본다
  { id: 'room4-bench-north', x: 4.6, z: -4.3, lookAt: { x: 4.6, z: -11 } },
]
