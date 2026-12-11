import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow, zonePhotos } from '../shared/photoLayout.ts'
import { PARTITION, ROOM_1_CAVE, WALL_EAST, WALL_NORTH, WALL_WEST } from './room1Config.ts'

/** 1관 사진 13장. 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m) */
export const ROOM_1_ARTWORKS: readonly ArtworkConfig[] = [
  // 1-1 선언문: 서쪽 벽 (들어와서 왼쪽)
  ...photoRow(zonePhotos('1-1', 1, 3), WALL_WEST, 'front', [1.4, -0.4, -2.2]),
  // 1-3 초고클럽: 북쪽 벽 서→동 6장 → 동쪽 벽 북쪽 2장 (걷는 순서)
  ...photoRow(zonePhotos('1-3', 1, 6), WALL_NORTH, 'front', [-5.4, -3.4, -1.4, 1.4, 3.4, 5.4]),
  ...photoRow(zonePhotos('1-3', 7, 8), WALL_EAST, 'back', [-3.8, -1.9]),
  // 1-2 마술쇼: 동굴 안 가벽 동쪽 면 (가로 사진은 크게). 동굴 천장이 3.6m라 사진 가운데를 눈높이(1.6m)에
  // 동굴 안이라 사진도 동굴 밝기(ROOM_1_CAVE.ambient)에 맞춰 어둡게, 조명이 닿는 곳만 밝게
  ...[
    ...photoRow(zonePhotos('1-2', 1, 1), PARTITION, 'front', [2.4], { centerHeight: 1.6, box: { width: 1.9, height: 1.3 } }),
    ...photoRow(zonePhotos('1-2', 2, 2), PARTITION, 'front', [4.5], { centerHeight: 1.6 }),
  ].map((photo) => ({ ...photo, ambientLight: ROOM_1_CAVE.ambient })),
]
