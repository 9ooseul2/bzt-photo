import type { ArtworkConfig, FrameStyle } from '../../scenes/exhibition/artworks/types.ts'
import type { ArtworkSide, WallConfig } from '../../scenes/exhibition/types.ts'
import { PHOTO_RATIOS } from './photoRatios.ts'
import { PHOTO_TRIM } from './photoTrim.ts'

/**
 * 4관 사진 배치 도우미.
 *
 * 사진 이름은 '관-구역-순서' (예: '2-2-01'), 파일은 public/images/artworks/room-관/ 에 있다.
 * 위치는 "벽을 따라 몇 m" 대신 평면도의 실제 좌표(가로 벽이면 x, 세로 벽이면 z)로 적는다.
 * 그러면 평면도 그림의 숫자를 그대로 옮겨 적을 수 있다.
 */

/** 구역 번호 → 구역 이름 (사진 제목 자리에 쓰임) */
const ZONE_NAMES: Readonly<Record<string, string>> = {
  '1-1': '선언문',
  '1-2': '마술쇼',
  '1-3': '초고클럽',
  '2-1': '자유독서',
  '2-2': '필사',
  '2-3': '통제',
  '2-4': 'AI와 사랑',
  '3-1': '첫사랑',
  '3-2': '망한사랑',
  '3-3': '북데이트',
  '3-4': '모자무싸',
  '4-1': '포틀럭',
  '4-2': '북토크',
  '4-3': '봉사활동',
  '4-4': '피크닉',
}

/** 관 번호 → 관 이름 */
export const ROOM_NAMES: Readonly<Record<string, string>> = {
  '1': '1관 · 나',
  '2': '2관 · 한 사람',
  '3': '3관 · 곁의 사람들',
  '4': '4관 · 세계',
}

/** 낱장 사진이 들어갈 최대 크기 (가로 m × 세로 m). 가로 사진은 폭, 세로 사진은 높이에 맞춘다. */
const SINGLE_BOX = { width: 1.45, height: 1.45 }

/** '2-2' 구역의 1~22번 → ['2-2-01', ..., '2-2-22'] */
export function zonePhotos(zone: string, from: number, to: number): string[] {
  const names: string[] = []
  for (let index = from; index <= to; index += 1) names.push(`${zone}-${String(index).padStart(2, '0')}`)
  return names
}

/** 평면도 좌표를 벽 가운데 기준 거리(offsetX)로 바꾼다. */
function toOffset(wall: WallConfig, coordinate: number): number {
  const isHorizontal = Math.abs(Math.sin(wall.rotationY)) < 0.001
  // 세로 벽(rotationY = π/2)은 벽의 +x 방향이 평면도의 -z 방향이다.
  return isHorizontal ? coordinate - wall.position.x : -(coordinate - wall.position.z)
}

/**
 * 보는 사람 기준 왼쪽 → 오른쪽 순서로 정렬한다.
 * 앞면(front)은 offsetX가 커질수록 오른쪽, 뒷면(back)은 반대.
 * 이 순서가 나중에 확대 화면에서 ‹ › 로 넘기는 순서가 된다.
 */
function leftToRight(offsets: number[], side: ArtworkSide): number[] {
  return [...offsets].sort((a, b) => (side === 'front' ? a - b : b - a))
}

type Crop = NonNullable<ArtworkConfig['crop']>

/** 검정 테두리를 잘라 낸 뒤 벽에 보이는 부분과 그 가로/세로 비율 */
function visiblePart(name: string): { crop: Crop | undefined; ratio: number } {
  const rawRatio = PHOTO_RATIOS[name] ?? 4 / 3
  const trim = PHOTO_TRIM[name]
  if (!trim) return { crop: undefined, ratio: rawRatio }
  const [left, top, right, bottom] = trim
  const crop = { x: left, y: top, width: right - left, height: bottom - top }
  return { crop, ratio: rawRatio * (crop.width / crop.height) }
}

/** 칸 비율에 맞게 가운데를 기준으로 더 잘라 낸다 (테두리 자른 범위 안에서) */
function coverCrop(name: string, cellRatio: number): Crop {
  const { crop, ratio } = visiblePart(name)
  const base = crop ?? { x: 0, y: 0, width: 1, height: 1 }
  if (ratio > cellRatio) {
    // 사진이 칸보다 옆으로 길다 → 좌우를 자름
    const keep = cellRatio / ratio
    return { x: base.x + (base.width * (1 - keep)) / 2, y: base.y, width: base.width * keep, height: base.height }
  }
  // 사진이 칸보다 위아래로 길다 → 위아래를 자름
  const keep = ratio / cellRatio
  return { x: base.x, y: base.y + (base.height * (1 - keep)) / 2, width: base.width, height: base.height * keep }
}

function round(value: number): number {
  return Number(value.toFixed(3))
}

function createPhoto(
  name: string,
  wall: WallConfig,
  side: ArtworkSide,
  offsetX: number,
  size: { width: number; height?: number },
  centerHeight: number | undefined,
  frameStyle: FrameStyle,
  crop: Crop | undefined,
): ArtworkConfig {
  const [room, zone] = name.split('-')
  return {
    id: `photo-${name}`,
    // 벽에는 긴 변 1024px 사진(wall 폴더), 확대 화면에서만 원본 (scripts/make-wall-photos.sh로 만듦)
    imageUrl: `/images/artworks/room-${room}/wall/${name}.jpg`,
    fullImageUrl: `/images/artworks/room-${room}/${name}.jpg`,
    title: `${room}-${zone} ${ZONE_NAMES[`${room}-${zone}`] ?? ''}`.trim(),
    artist: ROOM_NAMES[room] ?? '',
    placement: { wallId: wall.id, side, offsetX: round(offsetX), centerHeight: centerHeight === undefined ? undefined : round(centerHeight) },
    width: round(size.width),
    ...(size.height === undefined ? {} : { height: round(size.height) }),
    ...(crop ? { crop: { x: round(crop.x), y: round(crop.y), width: round(crop.width), height: round(crop.height) } } : {}),
    frameStyle,
  }
}

/** 상자 안에 들어가는 크기 (비율 유지) */
function fitBox(name: string, box: { width: number; height: number }): { width: number; height: number; crop: Crop | undefined } {
  const { crop, ratio } = visiblePart(name)
  const width = Math.min(box.width, box.height * ratio)
  return { width, height: width / ratio, crop }
}

/**
 * 낱장 사진 여러 장을 한 벽에 나란히 건다.
 * positions: 평면도 좌표(가로 벽 = x, 세로 벽 = z). 사진은 보는 사람 기준 왼쪽부터 순서대로 걸린다.
 */
export function photoRow(
  names: readonly string[],
  wall: WallConfig,
  side: ArtworkSide,
  positions: readonly number[],
  options: { centerHeight?: number; box?: { width: number; height: number } } = {},
): ArtworkConfig[] {
  if (names.length !== positions.length) {
    throw new Error(`photoRow(${wall.id}): 사진 ${names.length}장, 자리 ${positions.length}개 — 수가 맞지 않습니다.`)
  }
  const offsets = leftToRight(positions.map((position) => toOffset(wall, position)), side)
  return names.map((name, index) => {
    const { width, height, crop } = fitBox(name, options.box ?? SINGLE_BOX)
    return createPhoto(name, wall, side, offsets[index], { width, height }, options.centerHeight, 'none', crop)
  })
}

/**
 * 작은 사진을 바둑판(그리드)으로 모은다. 위 줄 왼쪽부터 차례로 채운다.
 * center: 그리드 가운데의 평면도 좌표, centerHeight: 그리드 가운데 높이(m)
 */
export function photoGrid(
  names: readonly string[],
  wall: WallConfig,
  side: ArtworkSide,
  layout: { center: number; centerHeight: number; columns: number; rows: number; cell: { width: number; height: number }; gap: number },
): ArtworkConfig[] {
  const { columns, rows, cell, gap } = layout
  if (names.length > columns * rows) {
    throw new Error(`photoGrid(${wall.id}): 사진 ${names.length}장이 ${columns}×${rows} 칸보다 많습니다.`)
  }
  const centerOffset = toOffset(wall, layout.center)
  const direction = side === 'front' ? 1 : -1
  const pitchX = cell.width + gap
  const pitchY = cell.height + gap
  return names.map((name, index) => {
    const column = index % columns
    const row = Math.floor(index / columns)
    const offsetX = centerOffset + direction * (column - (columns - 1) / 2) * pitchX
    const centerHeight = layout.centerHeight + ((rows - 1) / 2 - row) * pitchY
    const { width, height, crop } = fitBox(name, cell)
    return createPhoto(name, wall, side, offsetX, { width, height }, centerHeight, 'none', crop)
  })
}

/**
 * 같은 크기 칸 바둑판. 사진이 칸 비율과 다르면 가운데를 기준으로 잘라 칸을 꽉 채운다.
 * (화상회의 화면처럼 반듯하게 보여야 하는 구역용)
 */
export function photoCoverGrid(
  names: readonly string[],
  wall: WallConfig,
  side: ArtworkSide,
  layout: { center: number; centerHeight: number; columns: number; rows: number; cell: { width: number; height: number }; gap: number },
): ArtworkConfig[] {
  const { columns, rows, cell, gap } = layout
  if (names.length > columns * rows) {
    throw new Error(`photoCoverGrid(${wall.id}): 사진 ${names.length}장이 ${columns}×${rows} 칸보다 많습니다.`)
  }
  const centerOffset = toOffset(wall, layout.center)
  const direction = side === 'front' ? 1 : -1
  const cellRatio = cell.width / cell.height
  return names.map((name, index) => {
    const column = index % columns
    const row = Math.floor(index / columns)
    const offsetX = centerOffset + direction * (column - (columns - 1) / 2) * (cell.width + gap)
    const centerHeight = layout.centerHeight + ((rows - 1) / 2 - row) * (cell.height + gap)
    return createPhoto(name, wall, side, offsetX, cell, centerHeight, 'none', coverCrop(name, cellRatio))
  })
}

/**
 * 모자이크: 사진 비율을 그대로 두고, 줄마다 높이를 맞춰 정해진 사각형을 빈틈 없이 채운다.
 * (사진은 잘리지 않음. 캡처 검정 테두리만 잘라 냄.) 위 줄 왼쪽부터 순서대로.
 * area: 사각형 가운데의 평면도 좌표(center) · 가운데 높이(centerHeight) · 폭 · 높이(m)
 */
export function photoMosaic(
  names: readonly string[],
  wall: WallConfig,
  side: ArtworkSide,
  area: { center: number; centerHeight: number; width: number; height: number; gap: number },
): ArtworkConfig[] {
  const parts = names.map((name) => visiblePart(name))
  const ratios = parts.map((part) => part.ratio)
  const rows = bestRows(ratios, area.width, area.height, area.gap)

  // 줄 높이 = 줄 폭을 비율 합으로 나눈 값. 전체가 사각형보다 높으면 한꺼번에 줄인다.
  const rowHeights = rows.map(([start, end]) => (area.width - area.gap * (end - start - 1)) / sum(ratios.slice(start, end)))
  const scale = Math.min(1, (area.height - area.gap * (rows.length - 1)) / sum(rowHeights))
  const usedHeight = sum(rowHeights) * scale + area.gap * (rows.length - 1)

  const centerOffset = toOffset(wall, area.center)
  const direction = side === 'front' ? 1 : -1
  const result: ArtworkConfig[] = []
  let top = area.centerHeight + usedHeight / 2
  rows.forEach(([start, end], rowIndex) => {
    const rowHeight = rowHeights[rowIndex] * scale
    const widths = ratios.slice(start, end).map((ratio) => ratio * rowHeight)
    const rowWidth = sum(widths) + area.gap * (end - start - 1)
    let left = -rowWidth / 2
    const centerHeight = top - rowHeight / 2
    for (let index = start; index < end; index += 1) {
      const width = widths[index - start]
      const offsetX = centerOffset + direction * (left + width / 2)
      result.push(createPhoto(names[index], wall, side, offsetX, { width, height: rowHeight }, centerHeight, 'none', parts[index].crop))
      left += width + area.gap
    }
    top -= rowHeight + area.gap
  })
  return result
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

/** 몇 줄로 나눌지와 어디서 끊을지 정한다: 사각형 높이에 가장 잘 맞고 줄 길이가 고른 쪽 */
function bestRows(ratios: readonly number[], width: number, height: number, gap: number): Array<[number, number]> {
  let best: Array<[number, number]> = [[0, ratios.length]]
  let bestScore = Infinity
  for (let rowCount = 1; rowCount <= Math.min(ratios.length, 8); rowCount += 1) {
    const rows = balancedRows(ratios, rowCount)
    const rowHeights = rows.map(([start, end]) => (width - gap * (end - start - 1)) / sum(ratios.slice(start, end)))
    const total = sum(rowHeights) + gap * (rowCount - 1)
    // 넘치면 줄여야 해서 폭이 남으므로 조금 더 벌점
    const score = total > height ? (total - height) * 1.5 : height - total
    if (score < bestScore) {
      bestScore = score
      best = rows
    }
  }
  return best
}

/** 순서를 지키면서 줄마다 비율 합이 비슷해지게 나눈다 */
function balancedRows(ratios: readonly number[], rowCount: number): Array<[number, number]> {
  const count = ratios.length
  const prefix = [0]
  for (const ratio of ratios) prefix.push(prefix[prefix.length - 1] + ratio)
  const target = prefix[count] / rowCount
  const cost: number[][] = Array.from({ length: rowCount + 1 }, () => Array(count + 1).fill(Infinity))
  const cut: number[][] = Array.from({ length: rowCount + 1 }, () => Array(count + 1).fill(0))
  cost[0][0] = 0
  for (let row = 1; row <= rowCount; row += 1) {
    for (let end = row; end <= count; end += 1) {
      for (let start = row - 1; start < end; start += 1) {
        const value = cost[row - 1][start] + (prefix[end] - prefix[start] - target) ** 2
        if (value < cost[row][end]) {
          cost[row][end] = value
          cut[row][end] = start
        }
      }
    }
  }
  const rows: Array<[number, number]> = []
  let end = count
  for (let row = rowCount; row >= 1; row -= 1) {
    const start = cut[row][end]
    rows.unshift([start, end])
    end = start
  }
  return rows
}
