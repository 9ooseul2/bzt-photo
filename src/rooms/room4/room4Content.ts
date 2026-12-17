import type { TypeStyle, WallTextConfig } from '../../scenes/exhibition/wallTexts.ts'
import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow } from '../shared/photoLayout.ts'
import { CORRIDOR_WALL_SOUTH, CORRIDOR_WALL_WEST, WALL_EAST, WALL_NORTH, WALL_SOUTH, WALL_WEST } from './room4Config.ts'

/**
 * 4관 사진 69장 (12-16 팀원 최종 슬라이드 「20261213_전시관배치_F」 5쪽 그대로: 사진마다 자리 · 가운데 높이 · 크기).
 * 12-17 사용자 요청: 4관 서쪽 통로를 넓히려고 가벽1(4-가벽1)을 18.77m로 줄임 → 남쪽면 포틀럭 3장은 벽에 고르게 다시 놓고,
 * 북쪽면 봉사활동 17장은 1.09m → 0.95m, 가운데 사진(4-3-05 · 4-3-13) 쪽으로 모아 가로 · 세로 간격 모두 0.2m (슬라이드와 순서 · 줄은 같음).
 * 4-북벽 북토크 6장은 2.33 × 1.75m로 줄이고 가로 · 세로 간격 0.2m. 서쪽 통로 남쪽 끝에서 정면으로 볼 때 보이는 북벽(0.14–8.6m) 가운데(4.37m)에 오게.
 * 12-17 사용자 요청: 4-동벽 가벽 너머 피크닉 7장(4-4-07 · 12 · 15 · 16 · 17 · 33 · 34)은 4-가벽1 북쪽면 왼쪽(사용자 그림 배치를 0.3–3.6m에 맞춤),
 * 봉사활동 17장은 4-가벽2 동쪽면으로 (임시: 6칸 × 3줄, 간격 0.2m, 벽 가운데).
 * 4-2-05는 슬라이드에서 4-서벽 초록 칠 뒤에 완전히 가려져 있어 걸지 않음 (확인 필요).
 * 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m), 끝의 주석은 ?walls 이름과 벽 왼쪽 끝부터 m.
 * 사진을 크게 볼 때 넘기는 순서 = 구역별 사진 번호 순서.
 */
export const ROOM_4_ARTWORKS: readonly ArtworkConfig[] = [
  // 4-1 포틀럭 (6)
  ...photoRow(['4-1-01'], WALL_SOUTH, 'back', [1.955], { centerHeight: 4.790, box: { width: 6.110, height: 2.820 } }), // 4-남벽 7.99–14.10m
  ...photoRow(['4-1-02'], CORRIDOR_WALL_SOUTH, 'front', [9.368], { centerHeight: 3.250, box: { width: 4.243, height: 5.695 } }), // 4-가벽1 남쪽면 13.02–17.26m
  ...photoRow(['4-1-03'], CORRIDOR_WALL_SOUTH, 'front', [3.615], { centerHeight: 3.250, box: { width: 4.243, height: 5.695 } }), // 4-가벽1 남쪽면 7.26–11.51m
  ...photoRow(['4-1-04'], WALL_SOUTH, 'back', [-6.696], { centerHeight: 3.250, box: { width: 7.593, height: 5.695 } }), // 4-남벽 15.90–23.49m
  ...photoRow(['4-1-05'], WALL_SOUTH, 'back', [4.000], { centerHeight: 1.530, box: { width: 6.110, height: 2.820 } }), // 4-남벽 5.94–12.06m
  ...photoRow(['4-1-06'], CORRIDOR_WALL_SOUTH, 'front', [-2.138], { centerHeight: 3.250, box: { width: 4.243, height: 5.695 } }), // 4-가벽1 남쪽면 1.51–5.75m
  // 4-2 북토크 (12)
  ...photoRow(['4-2-01'], WALL_WEST, 'front', [6.700], { centerHeight: 3.196, box: { width: 8.528, height: 6.374 } }), // 4-서벽 0.04–8.56m
  ...photoRow(['4-2-02'], WALL_NORTH, 'front', [-7.364], { centerHeight: 1.250, box: { width: 2.333, height: 1.750 } }), // 4-북벽 4.47–6.80m
  ...photoRow(['4-2-03'], WALL_NORTH, 'front', [-9.896], { centerHeight: 1.250, box: { width: 2.333, height: 1.750 } }), // 4-북벽 1.94–4.27m
  ...photoRow(['4-2-04'], CORRIDOR_WALL_WEST, 'back', [3.577], { centerHeight: 1.666, box: { width: 1.822, height: 2.424 } }), // 4-가벽2 서쪽면 7.67–9.49m
  ...photoRow(['4-2-06'], WALL_NORTH, 'front', [-7.364], { centerHeight: 5.150, box: { width: 2.333, height: 1.750 } }), // 4-북벽 4.47–6.80m
  ...photoRow(['4-2-07'], CORRIDOR_WALL_WEST, 'back', [3.893], { centerHeight: 4.772, box: { width: 1.822, height: 2.424 } }), // 4-가벽2 서쪽면 7.98–9.80m
  ...photoRow(['4-2-08'], CORRIDOR_WALL_WEST, 'back', [0.337], { centerHeight: 3.339, box: { width: 3.046, height: 2.278 } }), // 4-가벽2 서쪽면 3.81–6.86m
  ...photoRow(['4-2-09'], WALL_NORTH, 'front', [-9.896], { centerHeight: 5.150, box: { width: 2.333, height: 1.750 } }), // 4-북벽 1.94–4.27m
  ...photoRow(['4-2-10'], WALL_NORTH, 'front', [-9.896], { centerHeight: 3.200, box: { width: 2.333, height: 1.750 } }), // 4-북벽 1.94–4.27m
  ...photoRow(['4-2-11'], CORRIDOR_WALL_WEST, 'back', [-2.809], { centerHeight: 4.782, box: { width: 1.822, height: 2.442 } }), // 4-가벽2 서쪽면 1.28–3.10m
  ...photoRow(['4-2-12'], WALL_NORTH, 'front', [-7.364], { centerHeight: 3.200, box: { width: 2.333, height: 1.750 } }), // 4-북벽 4.47–6.80m
  ...photoRow(['4-2-13'], CORRIDOR_WALL_WEST, 'back', [-3.040], { centerHeight: 1.662, box: { width: 1.822, height: 2.424 } }), // 4-가벽2 서쪽면 1.05–2.87m
  // 4-3 봉사활동 (17)
  ...photoRow(['4-3-01'], CORRIDOR_WALL_WEST, 'front', [3.375], { centerHeight: 4.667, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 2.15–3.10m
  ...photoRow(['4-3-02'], CORRIDOR_WALL_WEST, 'front', [2.225], { centerHeight: 4.667, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 3.30–4.25m
  ...photoRow(['4-3-03'], CORRIDOR_WALL_WEST, 'front', [1.075], { centerHeight: 4.667, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 4.45–5.40m
  ...photoRow(['4-3-04'], CORRIDOR_WALL_WEST, 'front', [-0.075], { centerHeight: 4.667, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 5.60–6.55m
  ...photoRow(['4-3-05'], CORRIDOR_WALL_WEST, 'front', [-1.225], { centerHeight: 4.667, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 6.75–7.70m
  ...photoRow(['4-3-06'], CORRIDOR_WALL_WEST, 'front', [-2.375], { centerHeight: 4.667, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 7.90–8.85m
  ...photoRow(['4-3-07'], CORRIDOR_WALL_WEST, 'front', [3.375], { centerHeight: 3.200, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 2.15–3.10m
  ...photoRow(['4-3-08'], CORRIDOR_WALL_WEST, 'front', [2.225], { centerHeight: 3.200, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 3.30–4.25m
  ...photoRow(['4-3-09'], CORRIDOR_WALL_WEST, 'front', [1.075], { centerHeight: 3.200, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 4.45–5.40m
  ...photoRow(['4-3-10'], CORRIDOR_WALL_WEST, 'front', [-0.075], { centerHeight: 3.200, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 5.60–6.55m
  ...photoRow(['4-3-11'], CORRIDOR_WALL_WEST, 'front', [-1.225], { centerHeight: 3.200, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 6.75–7.70m
  ...photoRow(['4-3-12'], CORRIDOR_WALL_WEST, 'front', [-2.375], { centerHeight: 3.200, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 7.90–8.85m
  ...photoRow(['4-3-13'], CORRIDOR_WALL_WEST, 'front', [3.375], { centerHeight: 1.733, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 2.15–3.10m
  ...photoRow(['4-3-14'], CORRIDOR_WALL_WEST, 'front', [2.225], { centerHeight: 1.733, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 3.30–4.25m
  ...photoRow(['4-3-15'], CORRIDOR_WALL_WEST, 'front', [1.075], { centerHeight: 1.733, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 4.45–5.40m
  ...photoRow(['4-3-16'], CORRIDOR_WALL_WEST, 'front', [-0.075], { centerHeight: 1.733, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 5.60–6.55m
  ...photoRow(['4-3-17'], CORRIDOR_WALL_WEST, 'front', [-1.225], { centerHeight: 1.733, box: { width: 0.950, height: 1.267 } }), // 4-가벽2 동쪽면 6.75–7.70m
  // 4-4 피크닉 (34)
  // 4-4 피크닉 (4-동벽, 12-17 사용자 요청): 슬라이드 자리(4줄 · 4-4-13만 크게)를 그대로 두고 사진을 키워 가로 · 세로 간격 0.1m로. 벽 가장자리 여백 왼쪽 0.5 · 위 0.5m (가벽 앞, 방명록 문 피해서)
  ...photoRow(['4-4-01'], WALL_EAST, 'back', [-9.550], { centerHeight: 5.270, box: { width: 1.900, height: 1.260 } }), // 4-동벽 0.50–2.40m
  ...photoRow(['4-4-02'], WALL_EAST, 'back', [-7.550], { centerHeight: 5.270, box: { width: 1.900, height: 1.260 } }), // 4-동벽 2.50–4.40m
  ...photoRow(['4-4-03'], WALL_EAST, 'back', [-5.550], { centerHeight: 5.270, box: { width: 1.900, height: 1.260 } }), // 4-동벽 4.50–6.40m
  ...photoRow(['4-4-04'], WALL_EAST, 'back', [-3.550], { centerHeight: 5.270, box: { width: 1.900, height: 1.260 } }), // 4-동벽 6.50–8.40m
  ...photoRow(['4-4-05'], WALL_EAST, 'back', [-1.560], { centerHeight: 5.270, box: { width: 1.880, height: 1.260 } }), // 4-동벽 8.50–10.38m
  ...photoRow(['4-4-06'], WALL_EAST, 'back', [0.430], { centerHeight: 5.270, box: { width: 1.900, height: 1.260 } }), // 4-동벽 10.48–12.38m
  ...photoRow(['4-4-08'], WALL_EAST, 'back', [-2.133], { centerHeight: 2.355, box: { width: 1.044, height: 1.390 } }), // 4-동벽 8.34–9.39m
  ...photoRow(['4-4-09'], WALL_EAST, 'back', [-9.574], { centerHeight: 3.845, box: { width: 1.853, height: 1.390 } }), // 4-동벽 0.50–2.35m
  ...photoRow(['4-4-10'], WALL_EAST, 'back', [-0.990], { centerHeight: 2.355, box: { width: 1.042, height: 1.390 } }), // 4-동벽 9.49–10.53m
  ...photoRow(['4-4-11'], WALL_EAST, 'back', [3.725], { centerHeight: 3.845, box: { width: 1.042, height: 1.390 } }), // 4-동벽 14.20–15.25m
  ...photoRow(['4-4-13'], WALL_EAST, 'back', [-4.675], { centerHeight: 3.100, box: { width: 3.839, height: 2.880 } }), // 4-동벽 4.41–8.24m
  ...photoRow(['4-4-18'], WALL_EAST, 'back', [-7.621], { centerHeight: 2.355, box: { width: 1.853, height: 1.390 } }), // 4-동벽 2.45–4.31m
  ...photoRow(['4-4-19'], WALL_EAST, 'back', [-7.621], { centerHeight: 3.845, box: { width: 1.853, height: 1.390 } }), // 4-동벽 2.45–4.31m
  ...photoRow(['4-4-20'], WALL_EAST, 'back', [0.186], { centerHeight: 2.355, box: { width: 1.111, height: 1.390 } }), // 4-동벽 10.63–11.74m
  ...photoRow(['4-4-21'], WALL_EAST, 'back', [2.177], { centerHeight: 3.845, box: { width: 1.853, height: 1.390 } }), // 4-동벽 12.25–14.10m
  ...photoRow(['4-4-22'], WALL_EAST, 'back', [4.414], { centerHeight: 5.270, box: { width: 1.890, height: 1.260 } }), // 4-동벽 14.47–16.36m
  ...photoRow(['4-4-23'], WALL_EAST, 'back', [-1.729], { centerHeight: 3.845, box: { width: 1.853, height: 1.390 } }), // 4-동벽 8.34–10.20m
  ...photoRow(['4-4-24'], WALL_EAST, 'back', [4.867], { centerHeight: 3.845, box: { width: 1.042, height: 1.390 } }), // 4-동벽 15.35–16.39m
  ...photoRow(['4-4-25'], WALL_EAST, 'back', [-4.019], { centerHeight: 0.952, box: { width: 1.824, height: 1.216 } }), // 4-동벽 6.07–7.89m
  ...photoRow(['4-4-26'], WALL_EAST, 'back', [-7.867], { centerHeight: 0.952, box: { width: 1.824, height: 1.216 } }), // 4-동벽 2.22–4.05m
  ...photoRow(['4-4-27'], WALL_EAST, 'back', [2.425], { centerHeight: 5.270, box: { width: 1.889, height: 1.260 } }), // 4-동벽 12.48–14.37m
  ...photoRow(['4-4-28'], WALL_EAST, 'back', [-5.943], { centerHeight: 0.952, box: { width: 1.824, height: 1.216 } }), // 4-동벽 4.15–5.97m
  ...photoRow(['4-4-29'], WALL_EAST, 'back', [-2.094], { centerHeight: 0.952, box: { width: 1.824, height: 1.216 } }), // 4-동벽 7.99–9.82m
  ...photoRow(['4-4-30'], WALL_EAST, 'back', [0.224], { centerHeight: 3.845, box: { width: 1.853, height: 1.390 } }), // 4-동벽 10.30–12.15m
  ...photoRow(['4-4-31'], WALL_EAST, 'back', [-9.689], { centerHeight: 0.952, box: { width: 1.621, height: 1.216 } }), // 4-동벽 0.50–2.12m
  ...photoRow(['4-4-32'], WALL_EAST, 'back', [-9.574], { centerHeight: 2.355, box: { width: 1.853, height: 1.390 } }), // 4-동벽 0.50–2.35m
  ...photoRow(['4-4-35'], WALL_EAST, 'back', [-0.170], { centerHeight: 0.952, box: { width: 1.824, height: 1.216 } }), // 4-동벽 9.92–11.74m
  // 4-4 피크닉 7장: 4-가벽1 북쪽면 왼쪽 (12-17 사용자 그림, 4-동벽 가벽 너머에서 옮김)
  ...photoRow(['4-4-07'], CORRIDOR_WALL_SOUTH, 'back', [11.089], { centerHeight: 4.436, box: { width: 1.225, height: 0.718 } }), // 4-가벽1 북쪽면 1.30–2.52m
  ...photoRow(['4-4-12'], CORRIDOR_WALL_SOUTH, 'back', [12.223], { centerHeight: 3.206, box: { width: 0.954, height: 1.304 } }), // 4-가벽1 북쪽면 0.30–1.25m
  ...photoRow(['4-4-15'], CORRIDOR_WALL_SOUTH, 'back', [11.186], { centerHeight: 3.140, box: { width: 0.700, height: 1.225 } }), // 4-가벽1 북쪽면 1.46–2.16m
  ...photoRow(['4-4-16'], CORRIDOR_WALL_SOUTH, 'back', [10.052], { centerHeight: 3.215, box: { width: 0.972, height: 1.287 } }), // 4-가벽1 북쪽면 2.46–3.43m
  ...photoRow(['4-4-17'], CORRIDOR_WALL_SOUTH, 'back', [10.026], { centerHeight: 1.753, box: { width: 1.252, height: 0.937 } }), // 4-가벽1 북쪽면 2.35–3.60m
  ...photoRow(['4-4-33'], CORRIDOR_WALL_SOUTH, 'back', [12.223], { centerHeight: 1.691, box: { width: 0.954, height: 1.322 } }), // 4-가벽1 북쪽면 0.30–1.25m
  ...photoRow(['4-4-34'], CORRIDOR_WALL_SOUTH, 'back', [11.186], { centerHeight: 1.442, box: { width: 0.700, height: 1.313 } }), // 4-가벽1 북쪽면 1.46–2.16m
]

/** 이 슬라이드는 1m = 802860 EMU라 1pt = 0.0158m */
const PT = 12700 / 802860
const INK = '#111111'

/**
 * 슬라이드 글꼴: Gothic A1, 자간 −1pt (따로 적은 상자만 다름).
 * 행간: 슬라이드의 줄 간격(배수)에 글꼴 기본 줄 높이 1.2를 곱한 값 (130% → 1.56, 150% → 1.8, 1줄 → 1.2)
 * 굵기: Light = 300, Gothic A1 = 400, Medium = 500, SemiBold = 600, 굵게 = 700, ExtraBold = 800
 */
const type = (size: number, weight: number, spacing: number, extra: Partial<TypeStyle> = {}): TypeStyle => ({
  font: 'Gothic A1',
  size: size * PT,
  weight,
  tracking: -1 * PT,
  lineHeight: spacing * 1.2,
  ...extra,
})
/** 작은 구역 이름 (슬라이드 8pt) */
const LABEL: TypeStyle = { font: 'Gothic A1', size: 8 * PT, weight: 500, tracking: 0, lineHeight: 1.2 }
const base = (id: string, face: string, zone: string, from: number, to: number, top: number) => ({ id, face, zone, from, to, top, textColor: INK, title: '', paragraphs: [] as string[] })

/**
 * 4관 벽 글 (12-16 팀원 최종 슬라이드 「20261213_전시관배치_F」 5쪽의 글 상자 그대로: 자리 · 글꼴 · 크기 · 자간 · 행간 · 줄바꿈).
 * 글 상자 자리 = 슬라이드 상자에서 안쪽 여백(0.1m, 구역 이름은 왼쪽 0.18m)을 뺀 곳. top = 첫 줄 윗선(m).
 * 줄 간격이 넓은 상자는 슬라이드처럼 첫 줄 위에도 여백이 생겨 그만큼 내림. 줄 간격이 다른 빈 줄이 있으면 문단마다 상자를 나눔.
 * 칠: 슬라이드의 색 상자 그대로 (그라디언트는 진한 쪽 → 벽 색으로 고르게)
 * 4-서벽의 구역 이름 「4-2 밀어걷기 북토그」는 슬라이드에서 4-2-01 사진 뒤에 가려져 있어 넣지 않음.
 */
export const ROOM_4_WALL_TEXTS: WallTextConfig[] = [
  // ── 4관 편지: 4-북벽 (초록, 왼쪽으로 벽 색 그라디언트)
  { ...base('room4-paint-1723', '4-북벽', '4관 편지', 10.31, 26.0, 6.4), paint: '#7fc55e' },
  { ...base('room4-paint-1802', '4-북벽', '4관 편지', 0, 10.31, 6.4), paint: '#7fc55e', paintFade: { start: 10.31, end: 0, linear: true } },
  { ...base('room4-t512-0', '4-북벽', '4관 편지', 10.890, 14.804, 5.537), reading: 'title', type: type(28, 700, 1), lines: ['비서재와', '함께해 주신 분들께'] },
  {
    ...base('room4-t513-0', '4-북벽', '4관 편지', 15.014, 25.561, 5.569),
    type: type(12, 400, 1.3),
    lines: [
      '지난 10월의 셋째 주 토요일에는 한강에서 포틀럭 피크닉을, 일요일에는 유기견 봉사활동을 했습니다.',
      '어느 하나도 익숙한 활동이 아니었고 공수가 상당했음에도 이렇게 편성했던 이유는 \'어차피 나만 좀 힘들면 되니까\'였습니다.',
    ],
  },
  {
    ...base('room4-t513-1', '4-북벽', '4관 편지', 15.014, 25.561, 4.863),
    type: type(12, 400, 1.3),
    lines: [
      '착각이었습니다. 인천에서, 경기도에서, 광진구에서 모두 다른 출발지를 가진 여러 분들이 지난 주말 내내 함께해 주셨습니다.',
      '철학과 방향성을 심어둔 공간은 어느 순간을 만나면 그 안에 있는 사람들과 자꾸만 마음대로 움직이게 되는 모양입니다.',
    ],
  },
  {
    ...base('room4-t513-2', '4-북벽', '4관 편지', 15.014, 25.561, 4.156),
    type: type(12, 400, 1.3),
    lines: [
      '한강의 피크닉과 보호소의 봉사, 연이은 두 활동의 닮은 점은 \'순수성에 대한 허락\'이 아닐까 생각해봅니다.',
      '우리는 성장하고 적응하면서 동시에, 비극적이게도 마음을 닫고 스스로의 동의 없이 함부로 순응하게 됩니다.',
      '그 언젠가 눈을 반짝이며 몰입했던, 하지만 물질적 가치로 환원되지 않아 마치 존재한 적도 없던 것처럼 치부되던 순간들.',
      '그 순수한 행위의 회복을 꿈꿉니다. 숨겨둔 더 큰 욕심은 회복 후의 계속성입니다.',
    ],
  },
  {
    ...base('room4-t513-3', '4-북벽', '4관 편지', 15.014, 25.561, 2.858),
    type: type(12, 400, 1.3),
    lines: [
      '그 계속성은 혼자서는 지킬 수 없습니다. 이 안에서 경험하는 관계는 어떤 이름으로도 온전히 정의하기 어렵습니다.',
      '어쩌면 정의하고 싶지도 않은 마음입니다. 서로에게 필요한 만큼 가까워지고, 각자에게 편안한 거리를 유지하면서도 따뜻함을 나눌 수 있는 것.',
      '손에 잡히지 않을 만큼 얇은 두께여도, 서로에게 집중했던 꾸준한 시간과',
      '하나의 맥락 속에서 나눈 대화가 주는 믿음은 생각보다 큼지막하게 자리 잡았습니다.',
    ],
  },
  {
    ...base('room4-t513-4', '4-북벽', '4관 편지', 15.014, 25.561, 1.560),
    type: type(12, 400, 1.3),
    lines: [
      '정해진 형태 없이 각자의 방식으로 연결되는 비정형화된 온기 속에서 언제나 그 자리에 있는 관계로 남고 싶습니다.',
      '가끔은 실수하고, 가끔은 정돈되지 않은 말을 해도 괜찮습니다. 쉽게 미워하거나 쉽게 판단하지 않겠습니다.',
    ],
  },
  { ...base('room4-t513-5', '4-북벽', '4관 편지', 15.014, 25.561, 0.853), type: type(12, 400, 1.3), lines: ['지난 사계절 눈 떠도 잊히기 어려운, 색이 가득한 꿈같은 날들을 보냈습니다. 감사합니다.'] },
  { ...base('room4-t514-0', '4-북벽', '4관 편지', 24.465, 26.738, 0.702), type: type(12, 600, 1.3), lines: ['채민 드림'] },

  // ── 4-2 북토크: 4-서벽 (초록 → 벽 색 그라디언트)
  { ...base('room4-paint-1796', '4-서벽', '4-2 북토크', 8.58, 17.11, 6.4), paint: '#7fc55e', paintFade: { start: 8.58, end: 17.11, linear: true } },
  { ...base('room4-t517-0', '4-서벽', '4-2 북토크', 9.514, 12.896, 5.559), reading: 'title', type: type(20, 700, 1), lines: ['“밀어걷기” 초판 1쇄'] },
  { ...base('room4-t518-0', '4-서벽', '4-2 북토크', 9.605, 16.785, 4.868), type: type(12, 600, 1.5), lines: ['__**발문__  **서로의 생애에 관객이 되어주는 일 / 채민'] },
  {
    ...base('room4-t528-0', '4-서벽', '4-2 북토크', 16.410, 23.590, 4.593),
    type: type(10, 500, 1.5),
    lines: [
      '수일이 보영에게 당연한 존재가 아니었던 것처럼',
      '타자로서의 우리는 당연해질 수 없을 거예요.',
      '그렇지만 당연하지 않은 시간과 마음을 기꺼이, 당연토록 내어주는',
      '어딘가에 있는 다정한 아는 사람으로 남을 수 있도록',
      '재밌는 일을 계속해서 벌여 볼게요.',
    ],
  },
  {
    ...base('room4-t518-1', '4-서벽', '4-2 북토크', 9.605, 16.785, 4.536),
    type: type(10, 500, 1.5),
    lines: [
      '아름 님은 초고 클럽: 비완벽주의에서 글을 차곡 쌓아 오셨습니다.',
      '혼자 회고하고 퇴고하던 기존의 순서를 벗어나 큰 의미가 있으셨다고 해요.',
      '적어내고, 낭독하고, 표정을 공유하는 시간이 〈밀어걷기〉에 잔뜩 묻어 있어 말랑한 기분을 누렸습니다.',
    ],
  },
  {
    ...base('room4-t518-2', '4-서벽', '4-2 북토크', 9.605, 16.785, 3.587),
    type: type(10, 500, 1.5),
    lines: [
      '멤버십이라는 통상적인 단어 안에 묶이기는 제법 쉽습니다.',
      '때로는 회원가입만 해도, 때로는 어떤 재화를 구입하기만 해도 멤버십이라는 타이틀을 얻습니다.',
      '비서재의 이름이 붙은 멤버십은 복잡하고 번거롭습니다. 이해해야 할 것이 많습니다.',
      '절차도, 방식도, 사람도 말이에요.',
    ],
  },
  {
    ...base('room4-t528-1', '4-서벽', '4-2 북토크', 16.410, 23.590, 3.074),
    type: type(10, 500, 1.5),
    lines: [
      '서로의 생애에 관객이 되어주는 이 멋진 관계를 소중히 대해주세요.',
      '읽고, 쓰고, 생각하고, 말하는 행위를 멈추지 말아주세요.',
    ],
  },
  {
    ...base('room4-t518-3', '4-서벽', '4-2 북토크', 9.605, 16.785, 2.353),
    type: type(10, 500, 1.5),
    lines: [
      '각기 다른 적을 상대하는 사람들의 미움과 원망과 슬픔을 엿보는 동안,',
      '나는 지은과 서윤과 민지와 은아와 한주와 유정과 호임을 거쳐, 신혜와 효원과 승훈과 현하와 준희의 손을 지나,',
      '건 그리고 채민을 끝으로 보영의 손에 쥐어졌습니다. (〈밀어걷기〉 에필로그)',
    ],
  },
  {
    ...base('room4-t519-0', '4-서벽', '4-2 북토크', 19.174, 21.196, 1.627),
    type: type(10, 500, 1.3),
    lines: [
      '**발행    **8월을 여는 토요일',
      '**지은이    **아름',
      '**펴낸곳    **비서재',
      '**편집    **초고클럽: 비완벽주의',
    ],
  },
  {
    ...base('room4-t518-4', '4-서벽', '4-2 북토크', 9.605, 16.785, 1.404),
    type: type(10, 500, 1.5),
    lines: [
      '에필로그의 마지막 문장을 보며 멤버십이라는 지위 또는 신분에 대해 생각했습니다.',
      '우리의 신분은 창작자이고, 공연자이고, 관람객이자 수용가입니다.',
      '비서재와, 그리고 저와 어두운 저녁의 시간을 또렷하게 기억할 가까운 분들의',
      '인간적인 활동을 더욱이 응원하고 바라보아야겠다고 마음먹은 꿈같은 시간이었습니다.',
    ],
  },

  // ── 4-3 봉사활동: 4-가벽1 북쪽면 (분홍 → 벽 색 그라디언트)
  // 12-17 서쪽 통로를 넓히려고 가벽1을 21.14 → 18.77m로 줄임: 봉사활동 사진을 0.95m로 줄이고 간격 0.2m, 칠은 왼쪽(동쪽 끝 쪽)으로 0.74m(오른쪽 사진이 빠져 끝은 15.3m까지), 오른쪽 칸 글은 두 칸 사이를 띄우려고 0.6m 더 오른쪽, 글과 오른쪽 사진 9장은 함께 1.075m (사용자가 화면 보고 정한 자리)
  { ...base('room4-paint-1810', '4-가벽1 북쪽면', '4-3 봉사활동', 4.300, 15.300, 6.4), paint: '#fac8d3', paintFade: { start: 4.300, end: 15.300, linear: true } },
  { ...base('room4-t530-0', '4-가벽1 북쪽면', '4-3 봉사활동', 5.227, 6.765, 5.841), reading: 'label', type: LABEL, lines: ['4-3 유기견보호소 봉사활동'] },
  { ...base('room4-t531-0', '4-가벽1 북쪽면', '4-3 봉사활동', 5.127, 8.510, 5.611), reading: 'title', type: type(20, 700, 1), lines: ['샤넬의 일기'] },
  { ...base('room4-t534-0', '4-가벽1 북쪽면', '4-3 봉사활동', 6.739, 9.211, 5.471), type: type(11, 700, 1.3), lines: ['26.10.18    날씨 : 흐림'] },
  {
    ...base('room4-t532-0', '4-가벽1 북쪽면', '4-3 봉사활동', 5.204, 9.749, 4.886),
    type: type(12, 500, 1.3),
    lines: [
      '__**오늘은__ **밖에서 비 냄새가 났다.',
      '옆 견사의 친구에게 비가 올 것 같다는 말을 했더니',
      '그 애는 천장을 보며 우는 소리를 냈다. 나처럼 내심 산책을 기',
      '대하고 있었던 모양이었다. 아침을 먹은 지 얼마 지나지 않아',
      '자동차의 엔진 소리가 들렸다. 손님이 온 모양이었다.',
      '나는 귀를 세우고 옆 동에서 그들이 나누는 말소리를 들었다.',
      '곧이어 옆 건물의 개들이 짖는 소리와 무언가를 치우고',
      '청소하는 소음이 들려왔다. __**잠시 뒤__ **방진복을 입고 장갑을 낀',
      '한 무리의 사람들이 우리가 있는 곳으로 들어왔다. 으레 그렇듯',
      '그들은 하나둘 창살 안으로 들어가서 장난감을 흔들거나',
      '우리의 털을 쓰다듬었다. 사람은 적고 개는 많아서, 친구들은',
      '저마다 제 차례를 기다리며 창살 안을 서성였다.',
      '나도 벌떡 일어나 문 앞을 서성거렸다.',
    ],
  },
  {
    ...base('room4-t533-0', '4-가벽1 북쪽면', '4-3 봉사활동', 10.577, 16.387, 4.882),
    type: type(12, 500, 1.3),
    lines: [
      '맞은편의 나이 든 친구만은 너무 많은 손님을',
      '보아 온 탓인지 고개를 들지 않았다. __**이윽고** __한 여자가',
      '나의 창살 안으로 들어왔다. 나도 모르게 여자를 보고 컹 하고',
      '짖었다. 여자는 덩치가 큰 나를 만지기를 망설이는 듯했다.',
      '나는 바닥에 누워 배를 보여주었다. 여기를 만져도 되고,',
      '저기도 된다는 뜻으로. 여자는 그제야 조심스럽게 다가와',
      '장갑 낀 손으로 나를 만졌다. __**여자가**__ 나를 예뻐하면서도',
      '안쓰러워하는 것이 느껴졌다. 여자는 곧 가야 한다며',
      '미안한 얼굴로 나를 보았다. 나는 여자의 손에 머리를',
      '조금 더 기댔다. 언젠가 잠들지 못하던 주인의 곁에 붙어 누워',
      '따듯하게 해주었던 것처럼. __**이윽고__ **여자가 나가고 문이 닫혔다.',
      '나는 한동안 그 자리에 누워 있었다. 금방이라도 비가',
      '쏟아질 것 같았다. 나는 여자가 비를 맞지 않고',
      '집에 닿기를 바랐다.',
    ],
  },
]
