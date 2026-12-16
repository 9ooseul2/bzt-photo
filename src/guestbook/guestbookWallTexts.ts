import type { TypeStyle, WallTextConfig } from '../scenes/exhibition/wallTexts.ts'

/**
 * 방명록 방 북쪽 벽(처음 들어왔을 때 맞은편 벽) 가운데의 마무리 시 (12-15). 가운데 정렬.
 * 벽 이름 '방명록-북벽'은 왼쪽 끝(x = −9)이 0m라서, 방 가운데(x = 0)가 9m.
 * 시 옆으로는 포스트잇이 붙지 않는다 (GuestbookPlacement.ts의 REGIONS).
 */
const INK = '#1a1a1a'
const POEM: TypeStyle = { font: 'Gothic A1', size: 0.15, weight: 500, tracking: -0.004, lineHeight: 2.0, align: 'center' }
const SOURCE: TypeStyle = { font: 'Gothic A1', size: 0.12, weight: 500, tracking: 0, lineHeight: 1.4, align: 'center' }

export const GUESTBOOK_WALL_TEXTS: WallTextConfig[] = [
  {
    id: 'guestbook-poem',
    face: '방명록-북벽',
    from: 4.8,
    to: 13.2,
    top: 3.35,
    textColor: INK,
    zone: '마무리 시',
    title: '',
    paragraphs: [],
    type: POEM,
    lines: [
      '그러나 나의 기억은 부정확할 것이며 기억의 세부는 흐려질것이다.',
      '나는 부주의하게 기억할 것이고, 기억이 나지 않는 부분은 지어낼 것이며 과거는 걷잡을 수 없이 여러 길이 되어버릴 것이다.',
      '허나 언젠가, 나는 그 계절로 면회를 가리. 여러 갈래로 무수히 갈라지는 과거를 미래가 아닌 단어로 묘사하는 방법을 모르리.',
    ],
  },
  {
    id: 'guestbook-poem-source',
    face: '방명록-북벽',
    from: 4.8,
    to: 13.2,
    top: 2.3,
    textColor: INK,
    zone: '마무리 시',
    title: '',
    paragraphs: [],
    type: SOURCE,
    lines: ['- 문보영 / <삶의 반대편에 들판이 있다면>'],
  },
]
