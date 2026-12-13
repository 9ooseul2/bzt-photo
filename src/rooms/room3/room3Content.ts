import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow, zonePhotos } from '../shared/photoLayout.ts'
import { ISLAND_EAST, ISLAND_WEST, WALL_EAST, WALL_NORTH, WALL_WEST } from './room3Config.ts'

/** 3관 사진 23장. 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m) */
export const ROOM_3_ARTWORKS: readonly ArtworkConfig[] = [
  // 3-1 첫사랑 (11): 서쪽 통로 — 서쪽 벽 4 · 서쪽 가벽 서쪽 면 3 → 가운데 통로 — 서쪽 가벽 동쪽 면 4
  //                  (서쪽 벽 남쪽 끝 남는 자리는 ②단계 글 벽면)
  ...photoRow(zonePhotos('3-1', 1, 4), WALL_WEST, 'front', [-2.0, -0.2, 1.6, 3.4]),
  ...photoRow(zonePhotos('3-1', 5, 7), ISLAND_WEST, 'back', [-1.2, 0.6, 2.4]),
  ...photoRow(zonePhotos('3-1', 8, 11), ISLAND_WEST, 'front', [-1.8, 0, 1.8, 3.6]),
  // 3-2 망한사랑 (2): 첫 번째 꺾는 곳 북쪽 벽 (양옆 글은 ②단계)
  ...photoRow(zonePhotos('3-2', 1, 2), WALL_NORTH, 'front', [-2.0, 0.2]),
  // 3-3 북데이트 (8): 동쪽 가벽 양면 4장씩 — 가운데 통로(서쪽 면) → 동쪽 통로(동쪽 면)
  ...photoRow(zonePhotos('3-3', 1, 4), ISLAND_EAST, 'back', [-3.6, -1.8, 0, 1.8]),
  ...photoRow(zonePhotos('3-3', 5, 8), ISLAND_EAST, 'front', [-3.6, -1.8, 0, 1.8]),
  // 3-4 모자무싸 (2): 출구 앞 동쪽 벽 (남쪽 글은 ②단계)
  ...photoRow(zonePhotos('3-4', 1, 2), WALL_EAST, 'back', [-2.1, 0.3]),
]
