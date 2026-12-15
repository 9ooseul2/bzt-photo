import type { WallTextConfig } from '../../scenes/exhibition/wallTexts.ts'
import type { ArtworkConfig } from '../../scenes/exhibition/artworks/types.ts'
import { photoRow } from '../shared/photoLayout.ts'
import { ISLAND_EAST, ISLAND_WEST, WALL_EAST, WALL_NORTH, WALL_WEST } from './room3Config.ts'

/**
 * 3관 사진 22장 (12-14 팀원 슬라이드 「20261213_전시관배치_3관」 4쪽 그대로).
 * 사진마다 자리(평면도 좌표) · 가운데 높이 · 크기를 따로 적음. 3-1-09는 슬라이드에서 쓰지 않음.
 */
export const ROOM_3_ARTWORKS: readonly ArtworkConfig[] = [
  ...photoRow(['3-1-01'], ISLAND_WEST, 'front', [5.35], { centerHeight: 2.50, box: { width: 4.14, height: 1.91 } }), // 3-가벽1 동쪽면 2.7m
  ...photoRow(['3-1-02'], ISLAND_WEST, 'front', [-0.97], { centerHeight: 2.82, box: { width: 4.14, height: 1.91 } }), // 3-가벽1 동쪽면 9.0m
  ...photoRow(['3-1-03'], ISLAND_WEST, 'back', [-1.00], { centerHeight: 2.83, box: { width: 2.06, height: 2.75 } }), // 3-가벽1 서쪽면 2.5m
  ...photoRow(['3-1-04'], WALL_WEST, 'front', [-1.03], { centerHeight: 2.21, box: { width: 1.83, height: 2.44 } }), // 3-서벽 9.0m
  ...photoRow(['3-1-05'], ISLAND_WEST, 'back', [2.07], { centerHeight: 2.33, box: { width: 2.06, height: 2.75 } }), // 3-가벽1 서쪽면 5.6m
  ...photoRow(['3-1-06'], WALL_WEST, 'front', [-5.94], { centerHeight: 2.58, box: { width: 1.83, height: 2.44 } }), // 3-서벽 13.9m
  ...photoRow(['3-1-07'], WALL_WEST, 'front', [1.31], { centerHeight: 2.67, box: { width: 1.83, height: 2.44 } }), // 3-서벽 6.7m
  ...photoRow(['3-1-08'], WALL_WEST, 'front', [-3.49], { centerHeight: 2.85, box: { width: 1.83, height: 2.44 } }), // 3-서벽 11.5m
  ...photoRow(['3-1-10'], ISLAND_WEST, 'front', [2.19], { centerHeight: 2.56, box: { width: 1.71, height: 2.28 } }), // 3-가벽1 동쪽면 5.8m
  ...photoRow(['3-1-11'], ISLAND_WEST, 'back', [5.16], { centerHeight: 2.66, box: { width: 2.06, height: 2.75 } }), // 3-가벽1 서쪽면 8.7m
  ...photoRow(['3-2-01'], WALL_NORTH, 'front', [1.16], { centerHeight: 2.52, box: { width: 2.70, height: 1.25 } }), // 3-북벽 10.2m
  ...photoRow(['3-2-02'], WALL_NORTH, 'front', [-1.39], { centerHeight: 2.60, box: { width: 1.72, height: 2.29 } }), // 3-북벽 7.6m
  ...photoRow(['3-3-01'], ISLAND_EAST, 'back', [0.36], { centerHeight: 2.25, box: { width: 1.51, height: 2.01 } }), // 3-가벽2 서쪽면 8.4m
  ...photoRow(['3-3-02'], ISLAND_EAST, 'front', [-0.91], { centerHeight: 2.09, box: { width: 1.51, height: 2.01 } }), // 3-가벽2 동쪽면 4.4m
  ...photoRow(['3-3-03'], ISLAND_EAST, 'back', [2.45], { centerHeight: 2.25, box: { width: 1.51, height: 2.01 } }), // 3-가벽2 서쪽면 10.5m
  ...photoRow(['3-3-04'], ISLAND_EAST, 'front', [-3.57], { centerHeight: 2.25, box: { width: 1.64, height: 2.19 } }), // 3-가벽2 동쪽면 7.1m
  ...photoRow(['3-3-05'], ISLAND_EAST, 'front', [-6.30], { centerHeight: 2.62, box: { width: 1.64, height: 2.19 } }), // 3-가벽2 동쪽면 9.8m
  ...photoRow(['3-3-06'], ISLAND_EAST, 'front', [1.67], { centerHeight: 2.60, box: { width: 1.64, height: 2.19 } }), // 3-가벽2 동쪽면 1.8m
  ...photoRow(['3-3-07'], ISLAND_EAST, 'back', [-1.74], { centerHeight: 2.19, box: { width: 1.51, height: 2.01 } }), // 3-가벽2 서쪽면 6.3m
  ...photoRow(['3-3-08'], ISLAND_EAST, 'back', [-3.86], { centerHeight: 2.25, box: { width: 1.51, height: 2.01 } }), // 3-가벽2 서쪽면 4.1m
  ...photoRow(['3-4-01'], WALL_EAST, 'back', [3.79], { centerHeight: 2.86, box: { width: 3.05, height: 2.29 } }), // 3-동벽 11.8m
  ...photoRow(['3-4-02'], WALL_EAST, 'back', [6.61], { centerHeight: 2.09, box: { width: 1.83, height: 2.44 } }), // 3-동벽 14.6m
]

const PINK = '#f9bfcb'

/** 3관 글 (12-14 슬라이드 「20261213_전시관배치_3관」 자리 + 엑셀 「글」 (1) 개요 G33 · G34 · G36 원문) */
export const ROOM_3_WALL_TEXTS: WallTextConfig[] = [
  // 3-1 첫사랑: 3-서벽 0–4.7m (2관에서 들어오자마자 왼쪽)
  {
    id: 'room3-3-1', face: '3-서벽', from: 0, to: 4.7, paint: PINK, textColor: '#111111', zone: '3-1 첫사랑', top: 4.5, columns: 2, bodySize: 0.12,
    title: '표제어: 첫사랑',
    paragraphs: [
      { heading: '첫사랑 [첟싸랑] 「명사」' },
      '1. 현재까지의 사랑에도 영향을 미치는, 가장 영향력 있던 처음.',
      '2. 가장 오랜 기간 사랑했던 연인.',
      '3. 풋풋했던 시절의 귀여운 짝사랑.',
      '출전 : 26년 5월의 첫 주. 비서재 첫사랑 대화세션.',
      "어원 : '처음'과 '사랑'의 합성어. 사람마다 처음과 사랑의 정의가 달라 뜻이 하나로 모이지 않는다.",
      '용례 : "애석하게도 우리 중 누구도 ~에 성공한 사람은 없었다."',
      { columnBreak: true },
      '참고 : 우리가 첫사랑에 대해 떠올리고 그것의 기쁨과 슬픔에 대해 곱씹고 나누었던 자리는 분명 의미가 있었다. 묻어둔 사랑을 꺼내 다시 살펴보면, 그때의 나와 지금의 내가 사랑을 대할 때 무엇이 달라졌고 무엇이 변하지 않았는지 어렴풋이 보인다. 그렇게 내 사랑의 모양이 어느 방향에서는 둥그러지고 어느 각도에서는 더 모나지는 과정을 밟아, 퍼즐을 맞추듯 나에게 맞는 다음의 인연을 더 잘 찾아갈 수 있게 되지 않을지?',
      '관련 질문 평생 사랑하기 vs 평생 사랑받기.',
    ],
  },
  // 3-2 망한사랑: 3-북벽 0.4–6.3m (서쪽 통로 끝)
  {
    id: 'room3-3-2', face: '3-북벽', from: 0.4, to: 6.3, paint: PINK, textColor: '#111111', zone: '3-2 망한사랑', top: 4.5, columns: 2, bodySize: 0.12,
    title: '망한사랑대회 요강',
    paragraphs: [
      '개최 배경 : 첫사랑과 짝사랑을 두고 대화 세션을 두 번 열었다. 결론은 둘이었다. 하나, 사랑 이야기 역시 재밌다. 둘, 다들 본인의 사랑을 꺼내어보고 싶어 한다.',
      '참가 자격 : 사랑에 망해본 사람',
      { heading: '출품 부문' },
      '- 타이밍 : 너무 사랑했지만 어긋난 인연',
      '- 불가항력 : 자력으로는 극복할 수 없던 치명적인 외부 요인',
      '- 기만 : 용인할 수 없는 속임수',
      '- 자가발생 : 어리숙해서, 회의감에 점철되어 사랑을 한 내부 요인.',
      '부상 : 7월 4일 한주의 공연',
      { columnBreak: true },
      '심사평 : 출품작의 스펙트럼은 장르물 전집을 편찬해도 될 정도였습니다. 풋풋해서 웃기거나, 서툴러서 지독하거나, 순수해서 폭력적이기까지 했고요. 얼마나 망해야 망한 것인지, 애초에 사랑이 망할 수 있는지, 아니 망하지 않을 수는 있는지, 주최 측도 끝내 정하지 못했습니다만, 우리 각자의 해석 아래 하나의 소설처럼 남겨진 망한사랑 이야기가 반드시 아름답진 않았어도, 소중한 서로를 잃지는 않았기에 다행이라고 생각했습니다. 여전히 나로 남을 수 있도록 해준 유일한 구원자로서의 스스로를 다독이기를 바라며 부상인 한주의 공연으로 몇 곡의 이해와 몇 자의 위로를 남깁니다. 사랑을 애도하는 과정에 서로가 있어 외롭지 않았기를 바랍니다.',
    ],
  },
  // 3-4 모자무싸: 3-동벽 0.4–9.9m (동쪽 통로, 4관 문 가기 전)
  {
    id: 'room3-3-4', face: '3-동벽', from: 0.37, to: 9.87, paint: PINK, textColor: '#111111', zone: '3-4 모자무싸', top: 4.5, columns: 3, bodySize: 0.12,
    title: '모두가 자신의 무가치함과 싸우고 있다',
    paragraphs: [
      { heading: 'S#1. 드라마가 끝나고' },
      '26년 봄, 12부작 드라마 한 편이 방영됐다. 잘난 친구들 사이에서 혼자만 안 풀려 괴로운 사람이 평화를 찾아가는 이야기였다. 유독 비서재에는 이 드라마를 기다리고 재미있게 본 사람이 많았다. 그 이유가 궁금해서 모였는데 어쩌다 보니 세 번을 만났다.',
      { heading: 'S#2. 누구를 닮았는가' },
      '우리는 왜 무가치함을 느끼는가. 드라마 속 인물들은 각자 어떤 무가치함과 싸우고 있는가. 우리는 그중 누구를 닮아 있는가.',
      '감독이 되지 못해서가 아니라, 감독이 되지 못한 자신을 아무것도 아닌 인간으로 느끼며 괴로워하는 사람이 있다. 그 곁에는 이미 사회적으로 인정받고도 그 이상의 인정이 필요해 자꾸만 미운 마음을 가지는 사람도 있다. 실패한 사람도, 성공한 사람도 무가치함과 싸운다. 드라마가 꺼내는 질문은 실패의 유무가 아니라 존재의 가치에 대한 판정이었다.',
      { columnBreak: true },
      { heading: 'S#3. 평화 찾기' },
      '세 번의 대화에서 느낀 것은, 나만 나의 무가치함 때문에 괴로운 것은 아니라는 것. 무가치함과 싸우며 살아가는 괴로움은 결국 사랑받고 싶어 하는 마음속 깊이 내재된 외로움 때문이라는 것.',
      '지친 우리에게 필요한 것은 애정 어린 시선으로 봐주는 한 명의 사람이 아니었는지. 동만과 은아가, 경세와 혜진이, 또한 동만과 경세가, 진만과 동만이 서로의 가치를 느끼게 해주었듯. 우리의 평화는 온기 어린 시선 하나를 느끼는 것에서 시작되는 것이 아닐까 싶다.',
      { columnBreak: true },
      { heading: 'S#4. 그리고 공연' },
      '대화는 8월 16일, 한주의 공연으로 이어졌다. 어딘가 잘못이 묻어 있는, 그럼에도 자기 존재를 스스로 허락하고자 하는 사람들에게 바치는 공연이었다.',
      '우리는 서로의 구원이 될 수 있을까. 구원은 구제가 아닐테고, 단지 서로의 목격자가 필요할 뿐이다. 나를 대신 살아주기를 바라지는 말되, 내가 누구인지 알아봐 주는 사람에 대한 갈망을 멈추지는 말기를. 그러기 위해 서로를 여전히 궁금해하기를. 증명하기 위한 삶보다 살아보고 싶은 삶을 욕심 낼 수 있기를 응원한다.',
    ],
  },
  // 3-3 북데이트: 사진만 있는 구역 → 이름표만 (3-가벽2 서쪽면 왼쪽)
  {
    id: 'room3-3-3', face: '3-가벽2 서쪽면', from: 0.19, to: 2.79, textColor: '#111111', zone: '3-3 북데이트', top: 2.22, columns: 1, bodySize: 0.12,
    title: '북데이트',
    paragraphs: [],
  },
]
