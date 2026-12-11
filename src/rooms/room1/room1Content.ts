import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow, zonePhotos } from '../shared/photoLayout.ts'
import { PARTITION, WALL_EAST, WALL_NORTH, WALL_WEST } from './room1Config.ts'

/** 1관 사진 13장. 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m) */
export const ROOM_1_ARTWORKS: readonly ArtworkConfig[] = [
  // 1-1 선언문: 입구 바로 앞 서쪽 벽 (아래쪽 남는 자리는 ②단계 글 벽면)
  ...photoRow(zonePhotos('1-1', 1, 3), WALL_WEST, 'front', [-3.4, -1.6, 0.2]),
  // 1-2 마술쇼: 북쪽 벽 서쪽
  ...photoRow(zonePhotos('1-2', 1, 2), WALL_NORTH, 'front', [-2.6, -0.7]),
  // 1-3 초고클럽: 북쪽 벽 동쪽 → 동쪽 벽 → 가벽 동쪽 면 (걷는 순서)
  ...photoRow(zonePhotos('1-3', 1, 3), WALL_NORTH, 'front', [1.6, 3.4, 5.2]),
  ...photoRow(zonePhotos('1-3', 4, 6), WALL_EAST, 'back', [-3.4, -1.6, 0.2]),
  ...photoRow(zonePhotos('1-3', 7, 8), PARTITION, 'front', [1.7, 3.4]),
]
