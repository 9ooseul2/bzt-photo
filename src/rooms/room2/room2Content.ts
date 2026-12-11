import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoMosaic, photoRow, zonePhotos } from '../shared/photoLayout.ts'
import { PARTITION_A, PARTITION_B, WALL_NORTH, WALL_SOUTH } from './room2Config.ts'

/** 모자이크 사진 사이 간격(m) */
const GAP = 0.06

/** 2관 사진 59장. 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m) */
export const ROOM_2_ARTWORKS: readonly ArtworkConfig[] = [
  // 2-1 자유독서 (6): 첫 통로 북쪽 벽 (서쪽 끝 남는 자리는 ②단계 글 벽면)
  ...photoRow(zonePhotos('2-1', 1, 6), WALL_NORTH, 'front', [-5.6, -3.7, -1.8, 0.1, 2.0, 3.9]),
  // 2-2 필사 (22): 위 가벽 남쪽 면, 모자이크 (캡처 검정 테두리만 잘라 냄)
  ...photoMosaic(zonePhotos('2-2', 1, 22), PARTITION_A, 'front', { center: -2.7, centerHeight: 2.65, width: 7.2, height: 2.6, gap: GAP }),
  // 2-3 통제 (26): "연구 보드" 모자이크 2벽 — 마지막 통로에서 먼저 보이는 남쪽 벽 14장 → 아래 가벽 남쪽 면 12장
  ...photoMosaic(zonePhotos('2-3', 1, 14), WALL_SOUTH, 'back', { center: -6.75, centerHeight: 2.65, width: 6.4, height: 2.6, gap: GAP }),
  ...photoMosaic(zonePhotos('2-3', 15, 26), PARTITION_B, 'front', { center: 0.35, centerHeight: 2.65, width: 6.2, height: 2.6, gap: GAP }),
  // 2-4 AI와 사랑 (5): 출구 바로 앞 — 아래 가벽 동쪽 3장 + 남쪽 벽 2장
  ...photoRow(zonePhotos('2-4', 1, 3), PARTITION_B, 'front', [5.6, 7.3, 9.0]),
  ...photoRow(zonePhotos('2-4', 4, 5), WALL_SOUTH, 'back', [7.0, 8.8]),
]
