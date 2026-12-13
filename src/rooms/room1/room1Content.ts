import type { WallTextConfig } from '../../scenes/exhibition/wallTexts.ts'
import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow, zonePhotos } from '../shared/photoLayout.ts'
import { PARTITION, ROOM_1_CAVE, WALL_EAST, WALL_NORTH, WALL_WEST } from './room1Config.ts'

/** 1관 사진 13장. 위치 숫자는 평면도 좌표(가로 벽 = x, 세로 벽 = z, 단위 m) */
export const ROOM_1_ARTWORKS: readonly ArtworkConfig[] = [
  // 1-1 선언문: 서쪽 벽 (들어와서 왼쪽). 사진 높이를 선언문 글 높이(약 4.2 → 1.6m)에 맞춰 크게
  // 칠한 면(0–3.3m)과 80cm 띄우고 4.1m부터 0.3m 간격 (z = 6 − 벽 왼쪽 끝부터 m)
  ...photoRow(zonePhotos('1-1', 1, 3), WALL_WEST, 'front', [0.925, -1.325, -3.575], { centerHeight: 2.91, box: { width: 1.95, height: 2.6 } }),
  // 1-3 초고클럽: 사용자 손 스케치대로 글과 사진을 섞어 배치 (북쪽 벽 1.5–14m, 동쪽 벽 1–6m)
  // 북쪽 벽 x = 벽 왼쪽 끝부터 m − 8, 동쪽 벽 z = 벽 왼쪽 끝부터 m − 6. 북쪽 벽 가운데 칸 사진 1 · 2는 같은 크기, 윗변 4.4m
  // 북쪽 벽 오른쪽 칸은 글이 위, 사진 3 · 6 · 5가 아래 한 줄(같은 크기, 글 폭 10.4–13.65m에 맞춤)
  // 동쪽 벽 사진 7 · 4는 두 문단 사이, 왼쪽 끝을 글 왼쪽 끝(1.0m)에 맞춤. 위 · 아래 문단과 보이는 간격이 같게 크기를 키움
  ...photoRow(['1-3-01'], WALL_NORTH, 'front', [-1.65], { centerHeight: 3.7625, box: { width: 1.7, height: 1.275 } }),
  ...photoRow(['1-3-02'], WALL_NORTH, 'front', [0.35], { centerHeight: 3.7625, box: { width: 1.7, height: 1.275 } }),
  ...photoRow(['1-3-03'], WALL_NORTH, 'front', [2.875], { centerHeight: 2.93, box: { width: 0.95, height: 1.267 } }),
  ...photoRow(['1-3-04'], WALL_EAST, 'back', [-2.775], { centerHeight: 3.17, box: { width: 1.35, height: 1.8 } }),
  ...photoRow(['1-3-05'], WALL_NORTH, 'front', [5.175], { centerHeight: 2.93, box: { width: 0.95, height: 1.267 } }),
  ...photoRow(['1-3-06'], WALL_NORTH, 'front', [4.025], { centerHeight: 2.93, box: { width: 0.95, height: 1.267 } }),
  ...photoRow(['1-3-07'], WALL_EAST, 'back', [-4.325], { centerHeight: 3.17, box: { width: 1.35, height: 1.8 } }),
  ...photoRow(['1-3-08'], WALL_NORTH, 'front', [-4.85], { centerHeight: 2.2, box: { width: 1.8, height: 2.4 } }),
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
  // 1-3 초고클럽: 글을 사진 사이에 나눠 씀 (사용자 손 스케치). 칠하지 않고 벽에 바로 검정 글씨
  // 글 왼쪽 끝 = from + 0.35m (안쪽 여백). 같은 zone이라 확대 화면에서는 아래 순서대로 이어져 한 장의 글이 됨
  // ~~ ~~ = 엑셀 원문의 삭선 (글의 포인트라 꼭 그대로)
  {
    // 북쪽 벽 왼쪽: 제목 + 사진 8 위
    id: 'room1-1-3-a',
    face: '1-북벽',
    from: 1.15,
    to: 4.85,
    textColor: '#111111',
    zone: '1-3 초고클럽',
    columns: 1,
    bodySize: 0.12,
    // 줄 간격을 조금 넓게 (기본 1.65배)
    lineHeight: 1.95,
    title: '날 것의 이야기를 꺼내는 기쁨',
    // 제목이 한 줄에 들어가게 조금 작게
    titleScale: 1.9,
    // 제목과 첫 문단 사이를 넓게
    titleGap: 1.1,
    top: 4.9,
    paragraphs: ['우리의 머릿속은 항상 복잡하다. ~~이러저러한 일들에 대한 단상이 떠오르다 순식간에 사라진다.~~'],
  },
  {
    // 북쪽 벽 가운데: 사진 1 · 2(같은 크기) 아래
    id: 'room1-1-3-b',
    face: '1-북벽',
    from: 5.15,
    to: 9.55,
    textColor: '#111111',
    zone: '1-3 초고클럽',
    columns: 1,
    bodySize: 0.12,
    // 줄 간격을 조금 넓게 (기본 1.65배)
    lineHeight: 1.95,
    title: '',
    top: 2.875,
    paragraphs: [
      '언젠가의 망한 사랑과 첫 사랑, 무가치하게 느껴졌던 일상의 어느 순간, 또는 어느 가을날 평범한 산책을 끝낸 뒤의 기쁨. 혹자가 말하길 기쁨과 슬픔의 반대말은 서로가 아닌 망각이라 한다. ~~그 날 것의 기쁨과 슬픔이 망각으로~~ 휘발되기 전에 글로 남기는 일 = 초고를 ~~갈기는~~ 남기는 일',
    ],
  },
  {
    // 북쪽 벽 오른쪽: 맨 위 (그 아래 사진 3 · 6 · 5 한 줄)
    id: 'room1-1-3-c',
    face: '1-북벽',
    from: 10.05,
    to: 14,
    textColor: '#111111',
    zone: '1-3 초고클럽',
    columns: 1,
    bodySize: 0.12,
    // 줄 간격을 조금 넓게 (기본 1.65배)
    lineHeight: 1.95,
    title: '',
    top: 4.4,
    paragraphs: [
      '월요일 저녁 7시. ~~비서재에는 초고를 갈기려는 사람들이 모인다.~~ 호스트 림의 ‘갈기자’는 말과 함께 우리는 ~~각자 준비해온, 혹은 준비해오지 않은~~ 이야기를 꺼내 몰입하여 적어본다.',
    ],
  },
  {
    // 동쪽 벽 위: 첫 문단 (그 아래 사진 7 · 4)
    id: 'room1-1-3-d',
    face: '1-동벽',
    from: 0.65,
    to: 6.05,
    textColor: '#111111',
    zone: '1-3 초고클럽',
    columns: 1,
    bodySize: 0.12,
    // 줄 간격을 조금 넓게 (기본 1.65배)
    lineHeight: 1.95,
    title: '',
    // 사진 7 · 4와 위 · 아래 문단의 보이는 간격이 같게 (약 22cm)
    top: 4.64,
    paragraphs: ['~~우리는~~ 생전 처음 (쓰는) 소설 쓰기에 도전~~해보기도 하고~~, 지나간 사람을 그리워하는 노랫말을 ~~적기도 하며~~, 지난 일주일을 돌아보는 일기를 ~~쓰기도 한다~~.'],
  },
  {
    // 동쪽 벽 사진 7 · 4 아래: 둘째 문단
    id: 'room1-1-3-e',
    face: '1-동벽',
    from: 0.65,
    to: 6.05,
    textColor: '#111111',
    zone: '1-3 초고클럽',
    columns: 1,
    bodySize: 0.12,
    // 줄 간격을 조금 넓게 (기본 1.65배)
    lineHeight: 1.95,
    title: '',
    top: 2.05,
    paragraphs: ['어떤 글을 꺼내놓아도 ~~괜찮다~~. 안전하다. 글은 낭독하는 저마다를 닮~~아 있고~~았다.'],
  },
  {
    // 동쪽 벽 맨 아래: 마지막 문장을 따로 떼어 아래로
    id: 'room1-1-3-f',
    face: '1-동벽',
    from: 0.65,
    to: 6.05,
    textColor: '#111111',
    zone: '1-3 초고클럽',
    columns: 1,
    bodySize: 0.12,
    title: '',
    top: 1.55,
    paragraphs: ['그 글속의 나를 따듯한 시선으로 바라보는 사람들이 여기 있다.'],
  },
]
