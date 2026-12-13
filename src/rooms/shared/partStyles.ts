import type { RoomAppearanceConfig, RoomLightingConfig } from '../types.ts'

/**
 * 4관 공통 설정. 같은 파트(1·2관 / 3·4관)는 바닥·조명을 함께 쓴다.
 * 색을 바꾸고 싶으면 이 파일의 숫자만 고치면 4개 관에 한꺼번에 반영된다.
 */

/** 모든 관의 벽·천장 높이 (휴대폰에서 카메라가 똑같이 움직이도록 전 관 동일) */
export const GALLERY_WALL_HEIGHT = 6.4
export const GALLERY_WALL_THICKNESS = 0.28

/** 벽 아이보리 · 천장 미색 (전 관 공통) */
const WALL_COLOR = '#f4f1ea'
const CEILING_COLOR = '#fbf9f4'

/** 파트1 (1관 나 · 2관 한 사람): 빨간 루프 카펫, 따뜻한 서재 톤 조명 */
export const PART_1_APPEARANCE: RoomAppearanceConfig = {
  wallColor: WALL_COLOR,
  ceilingColor: CEILING_COLOR,
  floorColor: '#ee312f',
  floorRoughness: 1,
  floorTexture: 'loop',
}

export const PART_1_LIGHTING: RoomLightingConfig = {
  background: '#3a2c24',
  hemisphere: { sky: '#fff4e4', ground: '#c9a48f', intensity: 2.7 },
  // 창문 없는 실내라 한쪽에서 비치는 빛은 약하게 (바닥에 햇빛 자국처럼 보이지 않게)
  keyLight: { color: '#ffeccf', intensity: 1.5, castShadow: true },
}

/** 파트2 (3관 곁의 사람들 · 4관 세계): 노란 루프 카펫, 밝고 트인 흰빛 조명 */
export const PART_2_APPEARANCE: RoomAppearanceConfig = {
  wallColor: WALL_COLOR,
  ceilingColor: CEILING_COLOR,
  floorColor: '#fed402',
  floorRoughness: 1,
  floorTexture: 'loop',
}

export const PART_2_LIGHTING: RoomLightingConfig = {
  background: '#d9dcd6',
  hemisphere: { sky: '#ffffff', ground: '#ddd6b8', intensity: 2.5 },
  keyLight: { color: '#ffffff', intensity: 1.6, castShadow: true },
}
