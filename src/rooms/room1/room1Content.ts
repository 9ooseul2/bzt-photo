import type { TypeStyle, WallTextConfig } from '../../scenes/exhibition/wallTexts.ts'
import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow } from '../shared/photoLayout.ts'
import { PARTITION, ROOM_1_CAVE, WALL_EAST, WALL_NORTH, WALL_WEST } from './room1Config.ts'

/**
 * 1관 사진 13장 (12-14 팀원 슬라이드 「글-1관2페이지」 2쪽 그대로).
 * 사진마다 자리(평면도 좌표: 가로 벽 = x, 세로 벽 = z) · 가운데 높이 · 크기. 주석 = 슬라이드 벽 이름 · 왼쪽 끝부터 m
 */
export const ROOM_1_ARTWORKS: readonly ArtworkConfig[] = [
  ...photoRow(['1-1-01'], WALL_WEST, 'front', [0.925], { centerHeight: 2.910, box: { width: 1.950, height: 2.600 } }), // 1-서벽 4.10–6.05m
  ...photoRow(['1-1-02'], WALL_WEST, 'front', [-1.325], { centerHeight: 2.910, box: { width: 1.950, height: 2.600 } }), // 1-서벽 6.35–8.30m
  ...photoRow(['1-1-03'], WALL_WEST, 'front', [-3.575], { centerHeight: 2.900, box: { width: 1.950, height: 2.600 } }), // 1-서벽 8.60–10.55m
  ...photoRow(['1-3-01'], WALL_NORTH, 'front', [-5.591], { centerHeight: 2.253, box: { width: 1.700, height: 1.275 } }), // 1-북벽 1.56–3.26m
  ...photoRow(['1-3-02'], WALL_NORTH, 'front', [-3.689], { centerHeight: 2.253, box: { width: 1.700, height: 1.275 } }), // 1-북벽 3.46–5.16m
  ...photoRow(['1-3-03'], WALL_NORTH, 'front', [2.392], { centerHeight: 2.089, box: { width: 1.817, height: 2.424 } }), // 1-북벽 9.48–11.30m
  ...photoRow(['1-3-04'], WALL_EAST, 'back', [-1.025], { centerHeight: 2.450, box: { width: 1.950, height: 2.600 } }), // 1-동벽 4.00–5.95m
  ...photoRow(['1-3-05'], WALL_NORTH, 'front', [6.791], { centerHeight: 2.089, box: { width: 1.817, height: 2.424 } }), // 1-북벽 13.88–15.70m
  ...photoRow(['1-3-06'], WALL_NORTH, 'front', [4.591], { centerHeight: 2.089, box: { width: 1.817, height: 2.424 } }), // 1-북벽 11.68–13.50m
  ...photoRow(['1-3-07'], WALL_EAST, 'back', [-3.264], { centerHeight: 2.450, box: { width: 1.950, height: 2.600 } }), // 1-동벽 1.76–3.71m
  ...photoRow(['1-3-08'], WALL_NORTH, 'front', [-0.678], { centerHeight: 2.615, box: { width: 2.740, height: 3.653 } }), // 1-북벽 5.95–8.69m
  // 1-2 마술쇼: 동굴 안 가벽 동쪽 면. 동굴 밝기(ROOM_1_CAVE.ambient)에 맞춰 어둡게
  ...[
    ...photoRow(['1-2-01'], PARTITION, 'front', [2.400], { centerHeight: 1.600, box: { width: 1.900, height: 1.069 } }), // 1-가벽1 동쪽면 2.65–4.55m
    ...photoRow(['1-2-02'], PARTITION, 'front', [4.500], { centerHeight: 1.600, box: { width: 1.087, height: 1.450 } }), // 1-가벽1 동쪽면 0.96–2.04m
  ].map((photo) => ({ ...photo, ambientLight: ROOM_1_CAVE.ambient })),
]

/** 슬라이드 글자 크기 단위: 이 슬라이드는 1m = 1.25인치라 1pt = 0.0111m */
const PT = 12700 / 1143000
const INK = '#111111'
const SKY = '#60cae6'
/** 슬라이드 글꼴: Gothic A1, 자간 −1pt, 행간 130% */
const type = (size: number, weight: number, extra: Partial<TypeStyle> = {}): TypeStyle => ({
  font: 'Gothic A1',
  size: size * PT,
  weight,
  tracking: -1 * PT,
  lineHeight: 1.3,
  ...extra,
})
/** 작은 구역 이름 (슬라이드 8pt) */
const LABEL = type(8, 500, { tracking: 0 })

/**
 * 1관 벽 글 (12-14 팀원 슬라이드 「글-1관2페이지」 2쪽의 글 상자 그대로: 자리 · 글꼴 · 크기 · 자간 · 행간 · 줄바꿈).
 * 글 상자 자리 = 슬라이드 상자에서 안쪽 여백(0.08m, 구역 이름은 왼쪽 0.15m)을 뺀 곳. 슬라이드의 <…> 표시 = 삭선 (~~…~~)
 */
export const ROOM_1_WALL_TEXTS: WallTextConfig[] = [
  // ── 1-1 선언문: 1-서벽 0–3.3m 하늘색 → 벽 색 그라디언트 (슬라이드: 왼쪽 #60CAE6 → 오른쪽 벽 색, 고르게)
  { id: 'room1-1-1-paint', face: '1-서벽', from: 0, to: 3.3, paint: SKY, paintFade: { start: 0, end: 3.3, linear: true }, textColor: INK, zone: '1-1 선언문', title: '', paragraphs: [] },
  { id: 'room1-1-1-label', face: '1-서벽', from: 0.5, to: 1.166, top: 5.025, textColor: INK, zone: '1-1 선언문', title: '', paragraphs: [], reading: 'label', type: LABEL, lines: ['1-1 선언문'] },
  { id: 'room1-1-1-title', face: '1-서벽', from: 0.43, to: 2.806, top: 4.863, textColor: INK, zone: '1-1 선언문', title: '', paragraphs: [], reading: 'title', type: type(20, 700), lines: ['비서재 2026 선언'] },
  {
    id: 'room1-1-1-body', face: '1-서벽', from: 0.43, to: 2.806, top: 4.412, textColor: INK, zone: '1-1 선언문', title: '', paragraphs: [],
    type: type(10, 500),
    lines: [
      '**제1조 (예술)**',
      '언젠가 모두 예술가가 되어야 하는 시대가 왔다.',
      '예술은 음악이나 미술에 국한되지 않는다.',
      '',
      '**제2조 (본체)**',
      '나를 일평생 알아가려는 노력, 인간의 본질을',
      '놓치지 않는 행동, 지구 안에서 이루어지는',
      '유기적 관계성에 대한 인식, 이것이 예술의 본체다.',
      '',
      '**제3조 (허락)**',
      '우리는 순수성을 허락한다.',
      '물질적 가치로 환원되지 않아 존재한 적도 없던 것처럼',
      '치부되던 순간을 회복한다.',
      '',
      '**제4조 (태도)**',
      '스스로에게 진지할 것.',
      '아무 쓸모 없이 스스로를 죽이고 배반하지 말 것.',
    ],
  },

  // ── 1관 서문: 1-가벽1 서쪽면 전체 하늘색, 가운데 정렬
  { id: 'room1-intro-paint', face: '1-가벽1 서쪽면', from: 0, to: 5.2, paint: SKY, textColor: INK, zone: '1관 서문', title: '', paragraphs: [] },
  { id: 'room1-intro-title', face: '1-가벽1 서쪽면', from: 0.645, to: 4.585, top: 4.96, textColor: INK, zone: '1관 서문', title: '', paragraphs: [], reading: 'title', type: type(20, 700, { align: 'center' }), lines: ['우리 속에서 나를 이해하는 일'] },
  {
    id: 'room1-intro-body', face: '1-가벽1 서쪽면', from: 0.711, to: 4.519, top: 3.78, textColor: INK, zone: '1관 서문', title: '', paragraphs: [],
    type: type(21, 600, { align: 'center' }),
    lines: ['사랑은 나를 긍정하는 일이다.', '믿을 수 있는 세계 안에서', '우리는 비로소', '나를 향한 온기를', '회복할 수 있다.'],
  },

  // ── 1-3 초고클럽: 1-북벽 (칠하지 않음)
  { id: 'room1-1-3-label', face: '1-북벽', from: 1.65, to: 2.316, top: 5.128, textColor: INK, zone: '1-3 초고클럽', title: '', paragraphs: [], reading: 'label', type: LABEL, lines: ['1-3 초고클럽'] },
  { id: 'room1-1-3-title', face: '1-북벽', from: 1.58, to: 4.32, top: 4.894, textColor: INK, zone: '1-3 초고클럽', title: '', paragraphs: [], reading: 'title', type: type(20, 800), lines: ['날 것의 이야기를 꺼내는 기쁨'] },
  {
    id: 'room1-1-3-a', face: '1-북벽', from: 1.58, to: 4.32, top: 4.413, textColor: INK, zone: '1-3 초고클럽', title: '', paragraphs: [],
    type: type(10, 500),
    lines: [
      '우리의 머릿속은 항상 복잡하다.',
      '~~이러저러한 일들에 대한 단상이 떠오르다 순식간에 사라진다.~~',
      '언젠가의 망한 사랑과 첫 사랑, 무가치하게 느껴졌던',
      '일상의 어느 순간, 또는 어느 가을날 평범한 산책을 끝낸 뒤의 기쁨.',
      '',
      '혹자가 말하길 기쁨과 슬픔의 반대말은 서로가 아닌 **망각**이라 한다.',
      '~~그 날 것의 기쁨과 슬픔이 망각으로~~ 휘발되기 전에',
      '글로 남기는 일 = 초고를 ~~갈기는~~ 남기는 일',
    ],
  },
  {
    id: 'room1-1-3-b', face: '1-북벽', from: 9.563, to: 14.92, top: 4.392, textColor: INK, zone: '1-3 초고클럽', title: '', paragraphs: [],
    type: type(10, 500),
    lines: [
      '월요일 저녁 7시.',
      '~~비서재에는 초고를 갈기려는 사람들이 모인다.~~',
      '호스트 림의 ‘갈기자’는 말과 함께 우리는 ~~각자 준비해온,~~',
      '~~혹은 준비해오지 않은~~ 이야기를 꺼내 몰입하여 적어본다.',
    ],
  },
  // 1-동벽 (칠하지 않음, 글자 15pt)
  {
    id: 'room1-1-3-c', face: '1-동벽', from: 0.48, to: 4.66, top: 5.645, textColor: INK, zone: '1-3 초고클럽', title: '', paragraphs: [],
    type: type(15, 500),
    lines: [
      '~~우리는~~ 생전 처음 (쓰는) 소설 쓰기에 도전~~해보기도 하~~고,',
      '지나간 사람을 그리워하는 노랫말을 ~~적기도 하며~~,',
      '지난 일주일을 돌아보는 일기를 ~~쓰기도 한다~~.',
      '어떤 글을 꺼내놓아도 괜찮다. 안전하다.',
      '글은 낭독하는 저마다를 닮~~아 있고~~았다.',
      '그 글속의 나를 따듯한 시선으로 바라보는 사람들이 여기 있다.',
    ],
  },
]
