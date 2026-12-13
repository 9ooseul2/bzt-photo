import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoMosaic, photoRow, zonePhotos } from '../shared/photoLayout.ts'
import { CORRIDOR_WALL_SOUTH, CORRIDOR_WALL_WEST, WALL_EAST, WALL_SOUTH, WALL_WEST } from './room4Config.ts'

/** 포틀럭 낱장 사진은 크게 */
const LARGE_BOX = { width: 1.9, height: 1.8 }

/**
 * 4관 사진 70장 (중복 1장 제외). 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m)
 * 좁은 복도: 포틀럭 · 북토크 → 넓은 광장: 봉사활동 · 피크닉으로 가득.
 * 광장 글(편지 · 마무리 시 등) + 벤치 자리는 ②-2에서 정한다.
 */
export const ROOM_4_ARTWORKS: readonly ArtworkConfig[] = [
  // 4-1 포틀럭 (6): 남쪽 복도 — 복도 벽 3 · 남쪽 벽 3 (크게, 서쪽 끝 남는 자리는 ②단계 글)
  ...photoRow(zonePhotos('4-1', 1, 3), CORRIDOR_WALL_SOUTH, 'front', [3.0, 7.0, 11.0], { box: LARGE_BOX }),
  ...photoRow(zonePhotos('4-1', 4, 6), WALL_SOUTH, 'back', [-3.0, 1.0, 5.0], { box: LARGE_BOX }),
  // 4-2 북토크 (13): 서쪽 복도 — 서쪽 벽 8 · 복도 벽 5
  ...photoRow(zonePhotos('4-2', 1, 8), WALL_WEST, 'front', [-3.6, -1.8, 0, 1.8, 3.6, 5.4, 7.2, 9.0]),
  ...photoRow(zonePhotos('4-2', 9, 13), CORRIDOR_WALL_WEST, 'back', [-3.1, -1.3, 0.5, 2.3, 4.1]),
  // 4-3 봉사활동 (17): 광장 남쪽, 복도 벽의 광장 쪽 면을 가득 채우는 모자이크 (폭 19m × 높이 4.2m)
  ...photoMosaic(zonePhotos('4-3', 1, 17), CORRIDOR_WALL_SOUTH, 'back', { center: 2.3, centerHeight: 3.0, width: 19, height: 4.2, gap: 0.08 }),
  // 4-4 피크닉 (34): 광장 정면 동쪽 벽을 가득 채우는 모자이크 (폭 11.6m × 높이 4.4m), 그 옆 방명록 문
  // 4-4-14.jpg는 4-4-13.jpg와 똑같은 사진이라 하나만 쓴다
  ...photoMosaic(zonePhotos('4-4', 1, 35).filter((name) => name !== '4-4-14'), WALL_EAST, 'back', {
    center: -4.4, centerHeight: 3.1, width: 11.6, height: 4.4, gap: 0.08,
  }),
]
