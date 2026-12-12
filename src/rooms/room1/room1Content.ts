import type { WallTextConfig } from '../../scenes/exhibition/wallTexts.ts'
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

/** 1관 벽 글 (B안: 관 색 하늘 #60cae6으로 칠하고 검정 글씨). 위치는 시트 「벽 이름표 · 글 배치」 */
export const ROOM_1_WALL_TEXTS: WallTextConfig[] = [
  // 1-1 선언문: 서쪽 벽 0–3.3m (첫 사진과 약 80cm 띄움)
  {
    id: 'room1-1-1',
    face: '1-서벽',
    from: 0,
    to: 3.3,
    paint: '#60cae6',
    textColor: '#111111',
    zone: '1-1 선언문',
    title: '비서재 2026 선언',
    paragraphs: [
      '제1조 (예술) 언젠가 모두 예술가가 되어야 하는 시대가 왔다. 예술은 음악이나 미술에 국한되지 않는다.',
      '제2조 (본체) 나를 일평생 알아가려는 노력, 인간의 본질을 놓치지 않는 행동, 지구 안에서 이루어지는 유기적 관계성에 대한 인식, 이것이 예술의 본체다.',
      '제3조 (허락) 우리는 순수성을 허락한다. 물질적 가치로 환원되지 않아 존재한 적도 없던 것처럼 치부되던 순간을 회복한다.',
      '제4조 (태도) 스스로에게 진지할 것. 아무 쓸모 없이 스스로를 죽이고 배반하지 말 것.',
    ],
  },
]
