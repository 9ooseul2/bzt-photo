import type { TypeStyle, WallTextConfig } from '../../scenes/exhibition/wallTexts.ts'
import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow } from '../shared/photoLayout.ts'
import { PARTITION_A, PARTITION_B, WALL_EAST, WALL_NORTH, WALL_SOUTH } from './room2Config.ts'

/**
 * 2관 사진 59장 (12-16 팀원 최종 슬라이드 「20261213_전시관배치_F」 3쪽 그대로: 사진마다 자리 · 가운데 높이 · 크기).
 * 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m), 끝의 주석은 ?walls 이름과 벽 왼쪽 끝부터 m.
 * 사진을 크게 볼 때 넘기는 순서 = 구역별 사진 번호 순서.
 */
export const ROOM_2_ARTWORKS: readonly ArtworkConfig[] = [
  // 2-1 자유독서 (19)
  ...photoRow(['2-1-01'], WALL_NORTH, 'front', [-4.938], { centerHeight: 2.599, box: { width: 1.611, height: 2.149 } }), // 2-북벽 5.26–6.87m
  ...photoRow(['2-1-02'], WALL_NORTH, 'front', [-2.974], { centerHeight: 2.895, box: { width: 1.450, height: 1.088 } }), // 2-북벽 7.30–8.75m
  ...photoRow(['2-1-03'], WALL_NORTH, 'front', [-1.396], { centerHeight: 2.800, box: { width: 1.087, height: 1.450 } }), // 2-북벽 9.06–10.15m
  ...photoRow(['2-1-04'], WALL_NORTH, 'front', [0.182], { centerHeight: 2.800, box: { width: 1.450, height: 0.667 } }), // 2-북벽 10.46–11.91m
  ...photoRow(['2-1-05'], WALL_NORTH, 'front', [1.875], { centerHeight: 2.800, box: { width: 1.087, height: 1.450 } }), // 2-북벽 12.33–13.42m
  ...photoRow(['2-1-06'], WALL_NORTH, 'front', [3.635], { centerHeight: 2.800, box: { width: 1.087, height: 1.450 } }), // 2-북벽 14.09–15.18m
  ...photoRow(['2-1-07'], WALL_EAST, 'back', [-1.900], { centerHeight: 3.809, box: { width: 0.600, height: 0.800 } }), // 2-동벽 5.80–6.40m
  ...photoRow(['2-1-08'], WALL_EAST, 'back', [-1.240], { centerHeight: 3.809, box: { width: 0.600, height: 0.800 } }), // 2-동벽 6.46–7.06m
  ...photoRow(['2-1-09'], WALL_EAST, 'back', [-0.580], { centerHeight: 3.809, box: { width: 0.600, height: 0.800 } }), // 2-동벽 7.12–7.72m
  ...photoRow(['2-1-10'], WALL_EAST, 'back', [0.080], { centerHeight: 3.809, box: { width: 0.600, height: 0.800 } }), // 2-동벽 7.78–8.38m
  ...photoRow(['2-1-11'], WALL_EAST, 'back', [0.740], { centerHeight: 3.809, box: { width: 0.600, height: 0.800 } }), // 2-동벽 8.44–9.04m
  ...photoRow(['2-1-12'], WALL_EAST, 'back', [1.400], { centerHeight: 3.809, box: { width: 0.600, height: 0.800 } }), // 2-동벽 9.10–9.70m
  ...photoRow(['2-1-13'], WALL_EAST, 'back', [-1.858], { centerHeight: 2.893, box: { width: 0.684, height: 0.912 } }), // 2-동벽 5.80–6.48m
  ...photoRow(['2-1-14'], WALL_EAST, 'back', [-1.091], { centerHeight: 2.893, box: { width: 0.730, height: 0.912 } }), // 2-동벽 6.54–7.27m
  ...photoRow(['2-1-15'], WALL_EAST, 'back', [-0.324], { centerHeight: 2.893, box: { width: 0.684, height: 0.912 } }), // 2-동벽 7.33–8.02m
  ...photoRow(['2-1-16'], WALL_EAST, 'back', [0.889], { centerHeight: 2.893, box: { width: 1.622, height: 0.912 } }), // 2-동벽 8.08–9.70m
  ...photoRow(['2-1-17'], WALL_EAST, 'back', [-1.895], { centerHeight: 1.834, box: { width: 0.611, height: 1.087 } }), // 2-동벽 5.80–6.41m
  ...photoRow(['2-1-18'], WALL_EAST, 'back', [-1.122], { centerHeight: 1.834, box: { width: 0.815, height: 1.087 } }), // 2-동벽 6.47–7.29m
  ...photoRow(['2-1-19'], WALL_EAST, 'back', [0.523], { centerHeight: 1.834, box: { width: 2.354, height: 1.087 } }), // 2-동벽 7.35–9.70m
  // 2-2 필사 (22)
  ...photoRow(['2-2-01'], PARTITION_A, 'front', [-5.109], { centerHeight: 3.522, box: { width: 1.458, height: 0.856 } }), // 2-가벽1 남쪽면 5.16–6.62m
  ...photoRow(['2-2-02'], PARTITION_A, 'front', [-4.001], { centerHeight: 3.522, box: { width: 0.638, height: 0.856 } }), // 2-가벽1 남쪽면 6.68–7.32m
  ...photoRow(['2-2-03'], PARTITION_A, 'front', [-3.302], { centerHeight: 3.522, box: { width: 0.642, height: 0.856 } }), // 2-가벽1 남쪽면 7.38–8.02m
  ...photoRow(['2-2-04'], PARTITION_A, 'front', [-2.115], { centerHeight: 3.522, box: { width: 1.611, height: 0.856 } }), // 2-가벽1 남쪽면 8.08–9.69m
  ...photoRow(['2-2-05'], PARTITION_A, 'front', [-0.757], { centerHeight: 3.522, box: { width: 0.986, height: 0.856 } }), // 2-가벽1 남쪽면 9.75–10.74m
  ...photoRow(['2-2-06'], PARTITION_A, 'front', [0.117], { centerHeight: 3.522, box: { width: 0.642, height: 0.856 } }), // 2-가벽1 남쪽면 10.80–11.44m
  ...photoRow(['2-2-07'], PARTITION_A, 'front', [-5.538], { centerHeight: 2.628, box: { width: 0.608, height: 0.811 } }), // 2-가벽1 남쪽면 5.16–5.77m
  ...photoRow(['2-2-08'], PARTITION_A, 'front', [-4.555], { centerHeight: 2.628, box: { width: 1.237, height: 0.811 } }), // 2-가벽1 남쪽면 5.83–7.06m
  ...photoRow(['2-2-09'], PARTITION_A, 'front', [-3.071], { centerHeight: 2.628, box: { width: 1.611, height: 0.811 } }), // 2-가벽1 남쪽면 7.12–8.73m
  ...photoRow(['2-2-10'], PARTITION_A, 'front', [-1.618], { centerHeight: 2.628, box: { width: 1.175, height: 0.811 } }), // 2-가벽1 남쪽면 8.79–9.97m
  ...photoRow(['2-2-11'], PARTITION_A, 'front', [-0.743], { centerHeight: 2.628, box: { width: 0.456, height: 0.811 } }), // 2-가벽1 남쪽면 10.03–10.49m
  ...photoRow(['2-2-12'], PARTITION_A, 'front', [-0.227], { centerHeight: 2.628, box: { width: 0.456, height: 0.811 } }), // 2-가벽1 남쪽면 10.55–11.00m
  ...photoRow(['2-2-13'], PARTITION_A, 'front', [0.251], { centerHeight: 2.628, box: { width: 0.381, height: 0.811 } }), // 2-가벽1 남쪽면 11.06–11.44m
  ...photoRow(['2-2-14'], PARTITION_A, 'front', [-5.651], { centerHeight: 1.757, box: { width: 0.399, height: 0.813 } }), // 2-가벽1 남쪽면 5.15–5.55m
  ...photoRow(['2-2-15'], PARTITION_A, 'front', [-4.533], { centerHeight: 1.757, box: { width: 1.716, height: 0.813 } }), // 2-가벽1 남쪽면 5.61–7.33m
  ...photoRow(['2-2-16'], PARTITION_A, 'front', [-3.074], { centerHeight: 1.757, box: { width: 1.084, height: 0.813 } }), // 2-가벽1 남쪽면 7.38–8.47m
  ...photoRow(['2-2-17'], PARTITION_A, 'front', [-2.281], { centerHeight: 1.757, box: { width: 0.382, height: 0.813 } }), // 2-가벽1 남쪽면 8.53–8.91m
  ...photoRow(['2-2-18'], PARTITION_A, 'front', [-1.838], { centerHeight: 1.757, box: { width: 0.382, height: 0.813 } }), // 2-가벽1 남쪽면 8.97–9.35m
  ...photoRow(['2-2-19'], PARTITION_A, 'front', [-1.396], { centerHeight: 1.757, box: { width: 0.382, height: 0.813 } }), // 2-가벽1 남쪽면 9.41–9.80m
  ...photoRow(['2-2-20'], PARTITION_A, 'front', [-0.969], { centerHeight: 1.757, box: { width: 0.351, height: 0.813 } }), // 2-가벽1 남쪽면 9.86–10.21m
  ...photoRow(['2-2-21'], PARTITION_A, 'front', [-0.541], { centerHeight: 1.757, box: { width: 0.383, height: 0.813 } }), // 2-가벽1 남쪽면 10.27–10.65m
  ...photoRow(['2-2-22'], PARTITION_A, 'front', [0.080], { centerHeight: 1.757, box: { width: 0.740, height: 0.813 } }), // 2-가벽1 남쪽면 10.71–11.45m
  // 2-3 통제 (13)
  ...photoRow(['2-3-01'], WALL_SOUTH, 'back', [5.303], { centerHeight: 2.600, box: { width: 0.858, height: 1.143 } }), // 2-남벽 5.27–6.13m
  ...photoRow(['2-3-02'], WALL_SOUTH, 'back', [2.951], { centerHeight: 2.600, box: { width: 2.486, height: 1.143 } }), // 2-남벽 6.81–9.29m
  ...photoRow(['2-3-03'], WALL_SOUTH, 'back', [0.252], { centerHeight: 2.486, box: { width: 0.882, height: 1.370 } }), // 2-남벽 10.31–11.19m
  ...photoRow(['2-3-04'], WALL_SOUTH, 'back', [-1.686], { centerHeight: 2.521, box: { width: 0.963, height: 1.359 } }), // 2-남벽 12.20–13.17m
  ...photoRow(['2-3-05'], WALL_SOUTH, 'back', [-3.910], { centerHeight: 2.521, box: { width: 1.019, height: 1.359 } }), // 2-남벽 14.40–15.42m
  ...photoRow(['2-3-06'], WALL_SOUTH, 'back', [-6.428], { centerHeight: 2.538, box: { width: 1.019, height: 1.359 } }), // 2-남벽 16.92–17.94m
  ...photoRow(['2-3-07'], WALL_SOUTH, 'back', [-9.150], { centerHeight: 2.521, box: { width: 1.019, height: 1.359 } }), // 2-남벽 19.64–20.66m
  ...photoRow(['2-3-08'], PARTITION_B, 'front', [-0.959], { centerHeight: 3.331, box: { width: 0.882, height: 1.176 } }), // 2-가벽2 남쪽면 3.20–4.08m
  ...photoRow(['2-3-09'], PARTITION_B, 'front', [0.821], { centerHeight: 3.331, box: { width: 2.558, height: 1.176 } }), // 2-가벽2 남쪽면 4.14–6.70m
  ...photoRow(['2-3-10'], PARTITION_B, 'front', [-0.912], { centerHeight: 2.032, box: { width: 0.976, height: 1.301 } }), // 2-가벽2 남쪽면 3.20–4.18m
  ...photoRow(['2-3-11'], PARTITION_B, 'front', [0.027], { centerHeight: 2.032, box: { width: 0.781, height: 1.301 } }), // 2-가벽2 남쪽면 4.24–5.02m
  ...photoRow(['2-3-12'], PARTITION_B, 'front', [0.867], { centerHeight: 2.032, box: { width: 0.781, height: 1.301 } }), // 2-가벽2 남쪽면 5.08–5.86m
  ...photoRow(['2-3-13'], PARTITION_B, 'front', [1.709], { centerHeight: 2.032, box: { width: 0.782, height: 1.301 } }), // 2-가벽2 남쪽면 5.92–6.70m
  // 2-4 AI와 사랑 (5)
  ...photoRow(['2-4-01'], PARTITION_B, 'front', [5.600], { centerHeight: 2.650, box: { width: 1.087, height: 1.450 } }), // 2-가벽2 남쪽면 9.66–10.74m
  ...photoRow(['2-4-02'], PARTITION_B, 'front', [7.300], { centerHeight: 2.650, box: { width: 1.087, height: 1.450 } }), // 2-가벽2 남쪽면 11.36–12.44m
  ...photoRow(['2-4-03'], PARTITION_B, 'front', [9.000], { centerHeight: 2.650, box: { width: 1.087, height: 1.450 } }), // 2-가벽2 남쪽면 13.06–14.14m
  ...photoRow(['2-4-04'], WALL_SOUTH, 'back', [9.036], { centerHeight: 2.650, box: { width: 1.450, height: 0.669 } }), // 2-남벽 1.24–2.69m
  ...photoRow(['2-4-05'], WALL_SOUTH, 'back', [6.955], { centerHeight: 2.650, box: { width: 1.087, height: 1.450 } }), // 2-남벽 3.50–4.59m
]

/** 이 슬라이드는 1m = 957129 EMU라 1pt = 0.0133m */
const PT = 12700 / 957129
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
/** 글 상자 밑 가는 선 (슬라이드 짙은 파랑 #1f497d, 두께 1.5pt) */
const rule = (face: string, zone: string, from: number, to: number, y: number): WallTextConfig => ({
  id: `room2-rule-${face}-${from}-${y}`, face, from, to, paint: '#1f497d', paintBand: { bottom: y - 0.01, top: y + 0.01 }, textColor: INK, zone, title: '', paragraphs: [],
})

/**
 * 2관 벽 글 (12-16 팀원 최종 슬라이드 「20261213_전시관배치_F」 3쪽의 글 상자 그대로: 자리 · 글꼴 · 크기 · 자간 · 행간 · 줄바꿈).
 * 글 상자 자리 = 슬라이드 상자에서 안쪽 여백(0.1m, 구역 이름은 왼쪽 0.18m)을 뺀 곳. top = 첫 줄 윗선(m).
 * 줄 간격이 넓은 상자는 슬라이드처럼 첫 줄 위에도 여백이 생겨 그만큼 내림. 줄 간격이 다른 빈 줄이 있으면 문단마다 상자를 나눔.
 * 칠: 슬라이드의 색 상자 그대로 (그라디언트는 진한 쪽 → 벽 색으로 고르게)
 * 슬라이드의 흰 "(이름표)" 자리 상자는 넣지 않음 (그 아래 실제 글 "일요필사"를 씀).
 * 2-가벽1 북쪽면 인용은 5장 글과 같은 문장이라 확대 화면 글 카드에는 넣지 않음 (누르면 자유독서 글 카드가 열림).
 */
export const ROOM_2_WALL_TEXTS: WallTextConfig[] = [
  // ── 2-1 자유독서: 2-북벽 왼쪽 (주황 → 벽 색 그라디언트) · 오른쪽 끝 4장 (주황)
  { ...base('room2-paint-761', '2-북벽', '2-1 자유독서', 0, 5.99, 6.4), paint: '#f47523', paintFade: { start: 0, end: 5.99, linear: true } },
  { ...base('room2-paint-850', '2-북벽', '2-1 자유독서', 16.53, 22.0, 6.4), paint: '#f47523' },
  { ...base('room2-t456-0', '2-북벽', '2-1 자유독서', 1.182, 1.977, 5.501), reading: 'label', type: LABEL, lines: ['2-1 자유독서'] },
  { ...base('room2-t457-0', '2-북벽', '2-1 자유독서', 1.098, 3.935, 5.309), reading: 'title', type: type(20, 700, 1), lines: ['책 읽는 사람들의', '비일상적 독서시간'] },
  {
    ...base('room2-t458-0', '2-북벽', '2-1 자유독서', 1.098, 5.021, 4.487),
    type: type(12, 500, 1.3),
    lines: [
      '**차례**',
      '**1장 · 착석 — 7쪽**',
      '목요일 7시. 8인용 테이블 아무 구석.',
      '도착한 순서대로 자리 잡는다.',
    ],
  },
  {
    ...base('room2-t458-1', '2-북벽', '2-1 자유독서', 1.098, 5.021, 3.398),
    type: type(12, 500, 1.3),
    lines: [
      '**2장 · 한 시간의 독서 — 15쪽**',
      '가져온 책을 읽는다. 가져온 책을 다 읽은 사람은',
      '서재에 있던 새로운 책을 꺼내 읽는다.',
    ],
  },
  {
    ...base('room2-t458-2', '2-북벽', '2-1 자유독서', 1.098, 5.021, 2.558),
    type: type(12, 500, 1.3),
    lines: [
      '**3장 · 가져온 책 이야기 — 27쪽**',
      '독서 이후, 대화를 나눈다. 이 세상에 존재하는지도',
      '몰랐던 책들을 처음 보는 사람들로부터 소개받는다.',
    ],
  },
  {
    ...base('room2-t458-3', '2-북벽', '2-1 자유독서', 1.098, 5.021, 1.717),
    type: type(12, 500, 1.3),
    lines: [
      '"__요즘 뭐 읽지?__" 혹은 "__뭐가 재밌지?__"와 같은 책 추천의',
      '시간이기도 하고, 이런 책은 어떤 유형의 사람들이 재미있어',
      '하는구나를 알 수 있는 시간이기도 하다.',
    ],
  },
  {
    ...base('room2-t458-4', '2-북벽', '2-1 자유독서', 1.098, 5.021, 0.984),
    type: type(7, 500, 1.3, { tracking: -0.8 * PT }),
    lines: [
      '@ 원문 : 260917 비서재 자유독서 후기 https://shorturl.at/9R6LE',
    ],
  },
  {
    ...base('room2-t477-0', '2-북벽', '2-1 자유독서', 17.459, 21.415, 4.951),
    type: type(12, 500, 1.3),
    lines: [
      '**4장 · 어느 목요일의 일곱 사람 — 41쪽**',
      '26년 9월 17일. 책장 파먹기를 하고 있다는 효원씨는 소설책을,',
      '감자를 좋아한다는 감자씨는 “이유 없이 친구의 얼굴을',
      '후려쳐도 되느냐”는 질문으로 시작되는 철학책을 들고 왔다.',
      '지연씨는 자신을 닮은 다정한 마음을 그린 소설집을 읽었으며,',
      '여울씨가 들고 온 베스트셀러에는 이날 옆 사람의 이름(미도리)과',
      '동일한 이름을 가진 주인공이 등장했다.',
      '그 동명이인의 미도리씨는 나로는 안 될 것 같을 때',
      '책을 읽으며 조금씩 새로워진다는 한 수필가의 책을 소개했다.',
    ],
  },
  {
    ...base('room2-t477-1', '2-북벽', '2-1 자유독서', 17.459, 21.415, 2.620),
    type: type(12, 500, 1.3),
    lines: [
      '스미스씨는 전날 완독을 하는 바람에 서재에 있던',
      '새로운 책을 읽었고, 반면 바트씨는 도서관 반납 직전의',
      '대만 소설을 들고 오기도 했다.',
      '이날의 호스트였던 투단씨는 추리소설을 들고 왔는데',
      '그날 투단씨의 필통에는 미도리라는',
      '이름이 적힌 브랜드 라벨이 붙어 있었다.',
      '(투단씨는 이 공교로움을 크게 신비해했다.)',
    ],
  },

  // ── 2-1 자유독서: 2-동벽 5장 (주황)
  { ...base('room2-paint-762', '2-동벽', '2-1 자유독서', 0, 5.0, 6.4), paint: '#f47523' },
  {
    ...base('room2-t475-0', '2-동벽', '2-1 자유독서', 0.459, 4.415, 4.951),
    type: type(12, 500, 1.3),
    lines: [
      '**5장 · 자기만의 작은 세계 — 53쪽**',
      '좋아하는 책 이야기를 하는 사람들에게는',
      '자기만의 작은 세계가 있다.',
      '그 세계를 별다른 의심 없이 진지하게 살아가는 마음도.',
      ' 세상의 복잡함과는 무관하게 자기만의 작은 세계,',
      '독서의 기쁨을 성실하게 돌보는 사람들이',
      '이곳에 있다.',
    ],
  },

  // ── 2-1 자유독서 인용: 2-가벽1 북쪽면 (칠하지 않음, 주황 글자)
  {
    ...base('room2-t491-0', '2-가벽1 북쪽면', '2-1 자유독서', 4.163, 12.046, 3.408), reading: 'label', textColor: '#f47523',
    type: type(30, 700, 1.3, { align: 'center' }),
    lines: [
      '‘좋아하는 책 이야기를 하는 사람들에게는',
      '자기만의 작은 세계가 있다.’',
    ],
  },

  // ── 2-2 필사: 2-가벽1 남쪽면 (주황 → 벽 색 그라디언트)
  { ...base('room2-paint-853', '2-가벽1 남쪽면', '2-2 필사', 0.02, 6.01, 6.4), paint: '#f47523', paintFade: { start: 0.02, end: 6.01, linear: true } },
  { ...base('room2-t489-0', '2-가벽1 남쪽면', '2-2 필사', 5.258, 8.095, 4.604), reading: 'title', type: type(20, 700, 1), lines: ['일요필사'] },

  // ── 2-3 통제: 2-서벽 (주황, 칸 제목 밑에 짙은 파랑 선)
  // 12-17 사용자 요청: 칠을 가벽 붙는 곳(10.46m)까지 채우고, 글 전체를 칠 가운데로 0.277m 오른쪽으로 옮김 (슬라이드는 0–10m)
  { ...base('room2-paint-763', '2-서벽', '2-3 통제', 0, 10.46, 6.4), paint: '#f47523' },
  { ...base('room2-t459-0', '2-서벽', '2-3 통제', 0.985, 1.781, 5.720), reading: 'label', type: LABEL, lines: ['2-3 통제'] },
  { ...base('room2-t460-0', '2-서벽', '2-3 통제', 0.902, 3.739, 5.527), reading: 'title', type: type(20, 700, 1), lines: ['통제형 인간에 관한 연구'] },
  { ...base('room2-t461-0', '2-서벽', '2-3 통제', 0.902, 3.739, 5.130), type: type(11, 700, 1), lines: ['연구자 지연 · 비서재 과학세션'] },
  { ...base('room2-t462-0', '2-서벽', '2-3 통제', 0.902, 3.161, 4.915), type: type(11, 500, 1), lines: ['**실험 일시 : **26년 8–9월'] },
  { ...base('room2-t464-0', '2-서벽', '2-3 통제', 0.902, 3.161, 4.515), type: type(11, 700, 1), lines: ['연구질문'] },
  rule('2-서벽', '2-3 통제', 0.827, 3.532, 4.291),
  {
    ...base('room2-t463-0', '2-서벽', '2-3 통제', 0.902, 3.351, 4.167),
    type: type(13, 600, 1.3),
    lines: [
      '스스로를 "통제형 인간"이라고',
      '생각해 본 적 있는가?',
      '계획과 다르게 흘러가는 상황,',
      '내 마음과 다르게 움직이는 관계.',
      '그중에서도 사랑하는 사람이',
      '내 마음과 다르게 움직일 때,',
      '우리는 왜 그토록 붙잡고 싶어질까?',
      '통제는 사랑의 반대편에 있을까,',
      '혹은 사랑의 뒷면일까?',
    ],
  },
  { ...base('room2-t466-0', '2-서벽', '2-3 통제', 3.869, 6.128, 4.510), type: type(11, 700, 1), lines: ['가설과 결과'] },
  { ...base('room2-t468-0', '2-서벽', '2-3 통제', 6.993, 9.252, 4.510), type: type(11, 700, 1), lines: ['후속 시험'] },
  rule('2-서벽', '2-3 통제', 3.796, 6.501, 4.291),
  rule('2-서벽', '2-3 통제', 6.930, 9.634, 4.291),
  {
    ...base('room2-t465-0', '2-서벽', '2-3 통제', 3.869, 8.034, 4.169),
    type: type(10, 400, 1.3),
    lines: [
      '진화인류학자 애나 마친은 통제를',
      '"사랑의 뒷면"이라 표현한다.',
      '애착 대상에게 질투심을 느끼고',
      '통제욕을 갖는 건 자연스러운 현상.',
      '통제권을 행사하려 하는 건 진화한 생물학적 본능.',
      '흥미롭게도 선택권이 있고 통제하고 있다 느낄 때',
      '뇌에서는 보상회로가 활성화되고, 통제권을 잃을 때는',
      '위기 상황으로 간주한다고 한다.',
      '함께한 분들 대부분이 스스로를 \'통제형 인간\'으로 여겼다.',
      '그래서 우리는 그 성질을 긍정하는 것에서 출발했다.',
    ],
  },
  {
    ...base('room2-t467-0', '2-서벽', '2-3 통제', 6.993, 9.908, 4.145),
    type: type(10, 400, 1.5),
    lines: [
      '주관적 통제감을 높이기 위한 사소한 실천으로,',
      '뽑기로 정한 미션을 수행해보자는 즉흥 과제가 생겼다.',
      '연구자는 어설프지만 요리 비슷한 것을 시도했다.',
    ],
  },
  { ...base('room2-t470-0', '2-서벽', '2-3 통제', 6.993, 9.252, 3.084), type: type(11, 700, 1), lines: ['결론'] },
  rule('2-서벽', '2-3 통제', 6.930, 9.634, 2.848),
  {
    ...base('room2-t469-0', '2-서벽', '2-3 통제', 7.009, 9.924, 2.712),
    type: type(10, 400, 1.5),
    lines: [
      '통제는 사랑의 반대편이 아니라 뒷면에 가까웠다.',
      '그러므로 자기 자신에게 과도한 스트레스가 되지 않고,',
      '사랑하는 사람들을 괴롭히지 않는 선에서',
      '스스로를 긍정해보기로 하자.',
      '그것은 어렵고 또 지난 하겠지만',
      '통제감을 회복하는 시도가 우리 삶의 작은 환기구가 되기를.',
      '그 틈으로 들어온 바람이, 사랑하는 사람을',
      '조금 덜 붙잡고 조금 더 바라보게 해주기를.',
    ],
  },
  {
    ...base('room2-t465-1', '2-서벽', '2-3 통제', 3.869, 8.034, 2.019),
    type: type(10, 400, 1.3),
    lines: [
      '다만 과학이 이처럼 명료한 설명을 제공하더라도,',
      '이분법적 결론으로만 이어지는 건 아니었다.',
      '우리는 관계에서의 통제를 이야기할 때',
      '모두 지난 관계를 되짚어 보았다. 나란히 생각에 잠겼다가',
      '고해성사를 한바탕 했다. 그리고 결국 중요한 건',
      '주관적인 통제감(perceived control)이라는 데에 이르렀고,',
      '객관적으로 통제할 수 없는 상황에서',
      '스스로 주관적 통제감을 회복하는 방법들을 나누었다.',
    ],
  },
]
