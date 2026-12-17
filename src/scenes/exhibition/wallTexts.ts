import { CanvasTexture, Group, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three'
import type { ExhibitionRoomConfig } from './types.ts'
import { listWallFaces, type WallFace } from './debug/wallLabels.ts'
import { resolveWallConfig } from './createNavigationLayout.ts'

/**
 * 글 한 덩어리: 그냥 문단(문자열), 굵은 소제목, 또는 "여기서 다음 칸으로 넘기기" 표시.
 * 소제목 예: '1장 · 착석 — 7쪽'
 * 문단 안에서 ~~이렇게~~ 감싼 부분은 삭선(가운데 줄)으로 그린다 (엑셀 원문의 삭선을 그대로 살림)
 */
export type WallParagraph = string | { readonly heading: string } | { readonly columnBreak: true }

/**
 * 구역 글 벽면(B안): 벽의 한 구간을 바닥부터 천장까지 관 색으로 칠하고, 그 위에 글을 바로 쓴다.
 * 위치는 작업용 벽 이름표와 같은 말로 적는다: 벽 이름(예: '1-서벽')과 왼쪽 끝부터 m.
 * 같은 zone(구역 이름)의 사진을 누르면 확대 화면에서 이 글도 같은 묶음으로 넘겨 볼 수 있다.
 */
export interface WallTextConfig {
  id: string
  /** 벽 면 이름 (npm run dev 주소 끝에 ?walls 로 보이는 이름) */
  face: string
  /** 칠하는 구간: 벽 앞에 서서 봤을 때 왼쪽 끝부터 m */
  from: number
  to: number
  /** 칠할 색 (없으면 칠하지 않고 글만) */
  paint?: string
  /**
   * 칠한 색이 오른쪽으로 갈수록 벽에 스며들게 (그라디언트). start(m)까지는 진한 색, end(m)에서 벽 색과 같아짐.
   * 둘 다 벽 왼쪽 끝부터 m. end가 to보다 크면 칠하는 면만 end까지 늘어나고 글 너비는 그대로.
   * start가 end보다 크면 방향이 반대 (오른쪽 start에서 진하고 왼쪽 end에서 벽 색)
   */
  paintFade?: { start: number; end: number; linear?: boolean }
  /** 칠을 벽 전체 높이가 아니라 이 높이 사이에만 (m, 바닥 기준). 글 상자 밑 가는 선처럼 쓴다 */
  paintBand?: { bottom: number; top: number }
  textColor: string
  /** 작은 글씨이자 구역 이름 (예: '1-1 선언문'). 사진 제목과 같으면 확대 화면에서 사진과 한 묶음이 된다 */
  zone?: string
  title: string
  paragraphs: readonly WallParagraph[]
  /** 인용 출처 같은 작은 글씨: 글 맨 아래 왼쪽(첫 칸 아래)에 작게 */
  source?: string
  /** 줄 간격 = 글자 크기의 몇 배 (기본 1.65) */
  lineHeight?: number
  /** 제목과 첫 문단 사이 = 제목 글자 크기의 몇 배 (기본 0.5) */
  titleGap?: number
  /** 본문 글자 크기(m). 기본 0.105. 제목 · 작은 글씨도 같은 비율로 커진다 */
  bodySize?: number
  /** 글 맨 위 높이(m). 기본 4.2 */
  top?: number
  /** 글을 몇 칸(단)으로 나눌지. 없으면 넓이에 맞춰 자동 (한 칸 약 2.4m) */
  columns?: number
  /** true: 줄을 나누지 않고, 가장 긴 줄이 구간 너비를 꽉 채우도록 글자를 키운다 (서문처럼 짧은 글) */
  fitWidth?: boolean
  /** 제목 크기 = 본문의 몇 배 (기본 약 2.3배) */
  titleScale?: number
  /** 글 정렬 (기본 양쪽 정렬: 문단 마지막 줄과 소제목은 왼쪽) */
  align?: 'justify' | 'left' | 'center'
  /** 줄 · 문단 간격을 좁게 */
  compact?: boolean
  /**
   * 슬라이드에서 정한 글자 그대로 쓰기 (서체 · 크기 · 자간 · 행간 · 줄바꿈). lines가 있으면 위 title · paragraphs 대신 이것만 그린다.
   * from–to = 글 상자 왼쪽 · 오른쪽 (m), top = 첫 줄 윗선 (m). 칠은 하지 않는다 (칠은 따로 paint만 있는 글로).
   */
  lines?: readonly string[]
  type?: TypeStyle
  /** 확대 화면 글 카드에서 이 글 상자의 역할: 'label' = 작은 구역 이름(카드에 안 넣음), 'title' = 제목, 없으면 본문 */
  reading?: 'label' | 'title'
}

/**
 * 글자 모양 (슬라이드 값 그대로). size · tracking은 m 단위 (1관 슬라이드 1pt = 0.0111m, 2관 슬라이드 1pt = 0.0133m).
 * lines 안에서 **굵게**, ~~삭선~~, __밑줄__, 빈 문자열 = 빈 줄.
 */
export interface TypeStyle {
  /** 글꼴 이름 (예: 'Gothic A1'). 사이트에 글꼴 파일이 있어야 함 (style.css @font-face) */
  font: string
  /** 글자 크기 (m) */
  size: number
  /** 굵기 (500 Medium, 600 SemiBold, 700 Bold, 800 ExtraBold) */
  weight: number
  /** **굵게** 부분의 굵기 (기본 700) */
  boldWeight?: number
  /** 자간 (m, 음수면 좁게) */
  tracking?: number
  /** 줄 높이 = 글자 크기의 몇 배 (기본 1.3) */
  lineHeight?: number
  align?: 'left' | 'center'
}

/** 확대 화면에서 사진과 함께 넘겨 보는 "글 한 장" */
export interface ReadingText {
  kind: 'text'
  id: string
  /** 위 칩: 구역 이름 (예: '2-1 자유독서') */
  title: string
  /** 위 칩 옆: 관 이름 (예: '2관 · 한 사람') */
  artist: string
  heading: string
  paragraphs: readonly ({ heading: string } | string)[]
  /** 인용 출처 (카드 맨 아래 작은 글씨) */
  source?: string
  /** 글 카드 바탕색 (벽에 칠한 관 색) */
  background?: string
  textColor: string
}

const FONT = "Pretendard, 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif"
/** 칠한 면 안쪽 여백(m) */
const MARGIN = 0.35
/** 글자 크기(m): 본문 · 제목 · 작은 글씨 */
const BODY_BASE = 0.105
const TITLE_BASE = 0.24
const ZONE_BASE = 0.09
const LINE_BASE = 1.65
/** 칸(단) 사이 간격 · 한 칸의 대략 너비 (m) */
const COLUMN_GAP = 0.45
const COLUMN_WIDTH = 2.4
/** 캔버스 해상도: 1m당 최대 픽셀, 그림 한 장의 최대 가로 픽셀 (휴대폰 메모리 고려) */
const MAX_PX = 300
const MAX_CANVAS = 3072
/** 글 맨 아래가 이 높이(m)보다 내려가지 않게 */
const MIN_BOTTOM = 0.7

/** 띄어쓰기 단위 줄바꿈 */
function wrapWords(g: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (line && g.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

/** 칸 안에 들어갈 줄 하나 */
interface ColumnLine {
  text: string
  heading: boolean
  /** 이 줄 위 여백(m) */
  gapBefore: number
  /** 줄 높이(m) */
  height: number
  /** 문단의 마지막 줄 (양쪽 정렬하지 않음) */
  last: boolean
  /** 글자마다 삭선 여부 (없으면 삭선 없음) */
  strike?: boolean[]
}

/** '~~삭선~~' 표시를 떼어 낸 글과, 글자마다 삭선 여부. 띄어쓰기는 하나로 줄이고, 양옆이 모두 삭선일 때만 삭선 */
export function parseStrike(text: string): { plain: string; strike: boolean[] } {
  const chars: string[] = []
  const marks: boolean[] = []
  let striking = false
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith('~~', i)) {
      striking = !striking
      i += 1
      continue
    }
    const char = /\s/.test(text[i]) ? ' ' : text[i]
    if (char === ' ' && (chars.length === 0 || chars[chars.length - 1] === ' ')) continue
    chars.push(char)
    marks.push(striking)
  }
  while (chars[chars.length - 1] === ' ') {
    chars.pop()
    marks.pop()
  }
  chars.forEach((char, i) => {
    if (char === ' ') marks[i] = Boolean(marks[i - 1] && marks[i + 1])
  })
  return { plain: chars.join(''), strike: marks }
}

/** 띄어쓰기 단위 줄바꿈 (삭선 표시도 줄마다 나눠 줌) */
function wrapMarked(g: CanvasRenderingContext2D, plain: string, strike: boolean[], maxWidth: number): { text: string; strike: boolean[] }[] {
  const lines: { text: string; strike: boolean[] }[] = []
  let start = 0
  let end = 0
  let index = 0
  while (index <= plain.length) {
    const nextSpace = plain.indexOf(' ', index)
    const wordEnd = nextSpace === -1 ? plain.length : nextSpace
    if (end > start && g.measureText(plain.slice(start, wordEnd)).width > maxWidth) {
      lines.push({ text: plain.slice(start, end), strike: strike.slice(start, end) })
      start = index
    }
    end = wordEnd
    if (nextSpace === -1) break
    index = nextSpace + 1
  }
  if (end > start) lines.push({ text: plain.slice(start, end), strike: strike.slice(start, end) })
  return lines
}

/**
 * 한 줄을 쓴다 (양쪽 정렬 · 삭선 포함). 양쪽 정렬은 한글이 띄어쓰기가 적어 단어 사이만 넓히면 틈이 크게 벌어지므로,
 * 남는 폭을 글자 사이에 고르게 나누고 띄어쓰기 자리는 조금 더(1.5배) 준다. 너무 벌어지는 줄은 그냥 왼쪽 정렬.
 */
function fillLine(g: CanvasRenderingContext2D, text: string, strike: boolean[] | undefined, x: number, y: number, width: number, justify: boolean, fontPx: number): void {
  const chars = Array.from(text)
  const extra = width - g.measureText(text).width
  const weights = chars.slice(0, -1).map((char) => (char === ' ' ? 1.5 : 1))
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  const unit = totalWeight > 0 ? extra / totalWeight : 0
  const spread = justify && chars.length > 1 && extra > 0 && unit <= fontPx * 0.15
  // 글자마다 시작 위치
  const starts: number[] = []
  if (spread) {
    let cursor = x
    chars.forEach((char, index) => {
      starts.push(cursor)
      g.fillText(char, cursor, y)
      cursor += g.measureText(char).width + unit * (weights[index] ?? 0)
    })
  } else {
    g.fillText(text, x, y)
    if (strike?.some(Boolean)) chars.forEach((_, index) => starts.push(x + g.measureText(chars.slice(0, index).join('')).width))
  }
  // 삭선: 이어진 삭선 글자를 한 줄로
  if (!strike?.some(Boolean)) return
  const thickness = Math.max(1, fontPx * 0.075)
  const lineY = y + fontPx * 0.55 - thickness / 2
  let runStart = -1
  for (let index = 0; index <= chars.length; index++) {
    const struck = index < chars.length && strike[index]
    if (struck && runStart < 0) runStart = index
    if (!struck && runStart >= 0) {
      const last = index - 1
      const x0 = starts[runStart]
      const x1 = starts[last] + g.measureText(chars[last]).width
      g.fillRect(x0, lineY, x1 - x0, thickness)
      runStart = -1
    }
  }
}

/**
 * 구역 이름(zone)이 같은 벽 글을 모아 확대 화면용 "글 한 장"으로 만든다 (벽 순서대로 이어 붙임).
 */
export function readingTextFor(configs: readonly WallTextConfig[] | undefined, zone: string, roomName: string): ReadingText | undefined {
  const parts = (configs ?? []).filter((config) => config.zone === zone)
  if (parts.length === 0) return undefined
  const paragraphs: ({ heading: string } | string)[] = []
  let typedHeading = ''
  for (const part of parts) {
    if (part.lines) {
      const plain = part.lines.map((line) => line.replace(/\*\*|__/g, '').trim())
      if (part.reading === 'label') continue
      if (part.reading === 'title') {
        typedHeading = typedHeading || plain.join(' ').trim()
        continue
      }
      // 빈 줄로 문단을 나누고, 문단 안 줄은 이어 붙임
      let current: string[] = []
      for (const line of [...plain, '']) {
        if (line) current.push(line)
        else if (current.length > 0) {
          paragraphs.push(current.join(' '))
          current = []
        }
      }
      continue
    }
    for (const paragraph of part.paragraphs) {
      if (typeof paragraph === 'string') paragraphs.push(paragraph)
      else if ('heading' in paragraph) paragraphs.push({ heading: paragraph.heading })
    }
  }
  const source = parts.map((part) => part.source).filter(Boolean).join(' · ') || undefined
  const first = parts[0]
  return {
    kind: 'text',
    id: `text-${zone}`,
    title: zone,
    artist: roomName,
    heading: typedHeading || (parts.find((part) => part.title)?.title ?? ''),
    paragraphs,
    source,
    background: parts.find((part) => part.paint)?.paint ?? first.paint,
    textColor: first.textColor,
  }
}

export class WallTexts {
  readonly group = new Group()
  private readonly disposables: Array<{ dispose(): void }> = []

  constructor(configs: readonly WallTextConfig[], room: ExhibitionRoomConfig, roomNumber: string) {
    this.group.name = 'wall-texts'
    if (configs.length === 0) return
    const faces = new Map(listWallFaces(room, roomNumber).map((face) => [face.name, face]))
    const wallsById = new Map([...room.exteriorWalls, ...room.partitions].map((wall) => [wall.id, wall]))
    for (const config of configs) {
      const face = faces.get(config.face)
      const wall = face ? wallsById.get(face.wallId) : undefined
      if (!face || !wall) {
        console.warn(`벽 글 "${config.id}": 벽 이름 "${config.face}"을 찾지 못했어요.`)
        continue
      }
      const resolved = resolveWallConfig(wall, room)
      this.build(config, face, resolved.thickness, resolved.height)
    }
  }

  /** 누른 물체가 벽 글이면: 구역 이름과 벽이 바라보는 방향 */
  getTextFromObject(object: Object3D): { zone: string; normal: Vector3 } | undefined {
    const data = object.userData as { wallTextZone?: string; wallTextNormal?: Vector3 }
    return data.wallTextZone && data.wallTextNormal ? { zone: data.wallTextZone, normal: data.wallTextNormal } : undefined
  }

  dispose(): void {
    this.group.removeFromParent()
    for (const item of this.disposables) item.dispose()
  }

  private build(config: WallTextConfig, face: WallFace, thickness: number, wallHeight: number): void {
    const from = Math.max(0, Math.min(config.from, face.length))
    const to = Math.max(from, Math.min(config.to, face.length))
    const width = to - from
    if (width <= 0) return
    const mid = (from + to) / 2 / face.length
    const x = face.left.x + (face.right.x - face.left.x) * mid
    const z = face.left.z + (face.right.z - face.left.z) * mid
    const rotationY = Math.atan2(face.normal.x, face.normal.z)
    const surface = thickness / 2
    const normal = new Vector3(face.normal.x, 0, face.normal.z).normalize()
    // 글이나 칠한 면을 누르면 확대 화면에서 글을 읽을 수 있게 (구역 이름이 있을 때만)
    const clickData = config.zone ? { wallTextZone: config.zone, wallTextNormal: normal } : undefined

    if (config.paint) {
      const fade = config.paintFade
      const paintTo = fade ? Math.max(to, Math.min(fade.end, face.length)) : to
      const paintWidth = paintTo - from
      const paintMid = (from + paintTo) / 2 / face.length
      const px = face.left.x + (face.right.x - face.left.x) * paintMid
      const pz = face.left.z + (face.right.z - face.left.z) * paintMid
      const material = new MeshStandardMaterial({ color: config.paint, roughness: 0.92 })
      if (fade) {
        // 왼쪽(진한 색) → 오른쪽(투명) 투명도 그림. 부드럽게 옅어지도록 smoothstep
        const c = document.createElement('canvas')
        c.width = 512
        c.height = 1
        const cg = c.getContext('2d')
        if (cg) {
          const img = cg.createImageData(c.width, 1)
          for (let i = 0; i < c.width; i++) {
            const m = from + ((i + 0.5) / c.width) * paintWidth
            // start > end 이면 반대로 (오른쪽이 진하고 왼쪽으로 갈수록 옅어짐)
            const span = fade.end - fade.start
            const t = Math.max(0, Math.min(1, (m - fade.start) / (Math.abs(span) < 0.01 ? 0.01 : span)))
            const a = fade.linear ? 1 - t : 1 - t * t * (3 - 2 * t)
            const v = Math.round(255 * a)
            img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v
            img.data[i * 4 + 3] = 255
          }
          cg.putImageData(img, 0, 0)
          const alpha = new CanvasTexture(c)
          material.alphaMap = alpha
          material.transparent = true
          this.disposables.push(alpha)
        }
      }
      const band = config.paintBand
      // 띠(선)는 넓은 칠 위에 보이도록 조금 더 앞에
      const lift = band ? 0.007 : 0.004
      const paint = new Mesh(new PlaneGeometry(paintWidth, band ? band.top - band.bottom : wallHeight), material)
      paint.position.set(px + face.normal.x * (surface + lift), band ? (band.top + band.bottom) / 2 : wallHeight / 2, pz + face.normal.z * (surface + lift))
      paint.rotation.y = rotationY
      paint.receiveShadow = true
      // 투명한 칠(그라디언트)은 글보다 먼저 그려야 글 뒤가 비어 보이지 않음
      if (fade) paint.renderOrder = -1
      if (clickData) Object.assign(paint.userData, clickData)
      else paint.raycast = () => {}
      this.group.add(paint)
      this.disposables.push(paint.geometry, paint.material)
    }

    if (config.lines) {
      if (config.lines.length > 0 && config.type) this.buildTypeset(config, config.type, config.lines, face, x, z, width, rotationY, surface, clickData)
      return
    }
    // 칠만 하는 글 (제목 · 본문 없음)
    if (!config.title && config.paragraphs.length === 0) return

    // 글: 캔버스에 그려서 칠한 면 위에 붙인다
    const textWidth = Math.max(0.5, width - MARGIN * 2)
    const canvas = document.createElement('canvas')
    const g = canvas.getContext('2d')
    if (!g) return
    const PX = Math.min(MAX_PX, MAX_CANVAS / textWidth)
    const maxPx = textWidth * PX
    const titleRatio = config.titleScale ?? TITLE_BASE / BODY_BASE
    const bodyStrings = config.paragraphs.filter((paragraph): paragraph is string => typeof paragraph === 'string').map((paragraph) => parseStrike(paragraph).plain)
    // 글자 크기: 기본값, 또는 가장 긴 줄이 너비를 채우도록 키운 값
    let k = (config.bodySize ?? BODY_BASE) / BODY_BASE
    if (config.fitWidth) {
      g.font = `800 ${BODY_BASE * titleRatio * PX}px ${FONT}`
      let widest = g.measureText(config.title).width
      g.font = `500 ${BODY_BASE * PX}px ${FONT}`
      for (const paragraph of bodyStrings) widest = Math.max(widest, g.measureText(paragraph).width)
      k = maxPx / Math.max(1, widest)
    }
    // 글자 크기 k로 줄 · 칸 배치를 계산한다
    const layout = (k: number) => {
      const BODY = BODY_BASE * k
      const TITLE = BODY * titleRatio
      const ZONE = ZONE_BASE * k
      const HEADING = BODY * 1.08
      const LINE = config.lineHeight ?? (config.compact ? 1.35 : LINE_BASE)
      const PARAGRAPH_GAP = BODY * (config.compact ? 0.35 : 0.9)
      const TITLE_GAP = config.titleGap ?? (config.compact ? 0.25 : 0.5)
      const center = config.align === 'center'

      // 칸(단) 나누기: 넓은 벽은 한 줄이 너무 길어지지 않게 여러 칸으로
      const columnCount = config.fitWidth
        ? 1
        : Math.max(1, config.columns ?? Math.round((textWidth + COLUMN_GAP) / (COLUMN_WIDTH + COLUMN_GAP)))
      const columnWidth = (textWidth - COLUMN_GAP * (columnCount - 1)) / columnCount
      const columnPx = columnWidth * PX

      // 머리(작은 글씨 + 제목)는 칸을 가로질러 위에 쓴다
      g.font = `800 ${TITLE * PX}px ${FONT}`
      const titleLines = !config.title ? [] : config.fitWidth ? [config.title] : wrapWords(g, config.title, maxPx)
      const zoneH = config.zone && config.title ? ZONE * 2.2 : 0
      const titleH = titleLines.length > 0 ? titleLines.length * TITLE * 1.3 + TITLE * TITLE_GAP : 0
      const headH = zoneH + titleH

      // 본문을 칸 너비로 줄바꿈 → 구간(columnBreak로 나뉨)마다 칸에 고르게 나눠 담기
      const segments: WallParagraph[][] = [[]]
      for (const paragraph of config.paragraphs) {
        if (typeof paragraph !== 'string' && 'columnBreak' in paragraph) segments.push([])
        else segments[segments.length - 1].push(paragraph)
      }
      const columnsPerSegment = Math.max(1, Math.floor(columnCount / segments.length))
      const columns: ColumnLine[][] = []
      for (const segment of segments) {
        const lines: ColumnLine[] = []
        segment.forEach((paragraph, index) => {
          const isHeading = typeof paragraph !== 'string'
          const text = typeof paragraph === 'string' ? paragraph : 'heading' in paragraph ? paragraph.heading : ''
          g.font = isHeading ? `700 ${HEADING * PX}px ${FONT}` : `500 ${BODY * PX}px ${FONT}`
          const marked = parseStrike(text)
          const wrapped = config.fitWidth ? [{ text: marked.plain, strike: marked.strike }] : wrapMarked(g, marked.plain, marked.strike, columnPx)
          // 소제목 바로 다음 문단은 붙여서, 그 밖의 문단 사이는 띄워서
          const previous = segment[index - 1]
          const afterHeading = previous !== undefined && typeof previous !== 'string'
          wrapped.forEach((line, lineIndex) => {
            lines.push({
              text: line.text,
              strike: line.strike,
              heading: isHeading,
              gapBefore: lineIndex === 0 && index > 0 ? (afterHeading ? BODY * 0.15 : PARAGRAPH_GAP) : 0,
              height: (isHeading ? HEADING : BODY) * LINE,
              last: lineIndex === wrapped.length - 1,
            })
          })
        })
        columns.push(...balanceColumns(lines, columnsPerSegment))
      }
      const columnHeight = (lines: ColumnLine[]) => lines.reduce((sum, line, index) => sum + (index === 0 ? 0 : line.gapBefore) + line.height, 0)
      // 출처: 작은 글씨로 첫 칸 맨 아래 (첫 칸이 가장 길면 그 아래에 이어서)
      const SOURCE = ZONE * 0.95
      g.font = `500 ${SOURCE * PX}px ${FONT}`
      const sourceLines = config.source ? wrapWords(g, config.source, columnPx) : []
      const sourceH = sourceLines.length * SOURCE * 1.45
      const firstColumnH = columns[0] ? columnHeight(columns[0]) : 0
      const bodyH = Math.max(0, ...columns.map(columnHeight), sourceLines.length > 0 ? firstColumnH + BODY * 1.2 + sourceH : 0)
      const textHeight = headH + bodyH
      return { BODY, TITLE, ZONE, HEADING, LINE, titleLines, zoneH, headH, columns, columnWidth, columnPx, center, textHeight, SOURCE, sourceLines, sourceH }
    }
    // 글이 바닥 가까이(MIN_BOTTOM 아래)까지 내려가면 들어갈 때까지 글자를 조금씩 줄인다
    const top = config.top ?? 4.2
    let fitted = layout(k)
    for (let step = 0; step < 20 && top - fitted.textHeight < MIN_BOTTOM; step += 1) {
      k *= 0.96
      fitted = layout(k)
    }
    const { TITLE, ZONE, HEADING, BODY, titleLines, zoneH, headH, columns, columnWidth, columnPx, center, textHeight, SOURCE, sourceLines, sourceH } = fitted
    const justify = !center && config.align !== 'left'
    canvas.width = Math.round(maxPx)
    canvas.height = Math.max(1, Math.round(textHeight * PX))
    g.fillStyle = config.textColor
    g.textBaseline = 'top'
    g.textAlign = center ? 'center' : 'left'
    const textX = center ? canvas.width / 2 : 0
    let y = 0
    if (zoneH > 0 && config.zone) {
      g.font = `700 ${ZONE * PX}px ${FONT}`
      g.fillText(config.zone, textX, y)
      y += zoneH * PX
    }
    g.font = `800 ${TITLE * PX}px ${FONT}`
    for (const line of titleLines) {
      g.fillText(line, textX, y)
      y += TITLE * 1.3 * PX
    }
    columns.forEach((lines, columnIndex) => {
      const columnX = center ? textX : columnIndex * (columnWidth + COLUMN_GAP) * PX
      let lineY = headH * PX
      lines.forEach((line, index) => {
        if (index > 0) lineY += line.gapBefore * PX
        g.font = line.heading ? `700 ${HEADING * PX}px ${FONT}` : `500 ${BODY * PX}px ${FONT}`
        if (center) g.fillText(line.text, columnX, lineY)
        else fillLine(g, line.text, line.strike, columnX, lineY, columnPx, justify && !line.heading && !line.last, (line.heading ? HEADING : BODY) * PX)
        lineY += line.height * PX
      })
    })

    if (sourceLines.length > 0) {
      g.font = `500 ${SOURCE * PX}px ${FONT}`
      g.textAlign = 'left'
      let sourceY = (textHeight - sourceH) * PX
      for (const line of sourceLines) {
        g.fillText(line, 0, sourceY)
        sourceY += SOURCE * 1.45 * PX
      }
    }

    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    const material = new MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.92 })
    const text = new Mesh(new PlaneGeometry(textWidth, textHeight), material)
    text.position.set(x + face.normal.x * (surface + 0.01), top - textHeight / 2, z + face.normal.z * (surface + 0.01))
    text.rotation.y = rotationY
    if (clickData) Object.assign(text.userData, clickData)
    else text.raycast = () => {}
    this.group.add(text)
    this.disposables.push(text.geometry, material, texture)
  }

  /** 슬라이드 글자 그대로: 줄마다 **굵게** · ~~삭선~~ · __밑줄__ 을 읽어 한 글자씩 자간을 주며 그린다 */
  private buildTypeset(
    config: WallTextConfig,
    type: TypeStyle,
    lines: readonly string[],
    face: WallFace,
    x: number,
    z: number,
    width: number,
    rotationY: number,
    surface: number,
    clickData: { wallTextZone: string; wallTextNormal: Vector3 } | undefined,
  ): void {
    const canvas = document.createElement('canvas')
    const g = canvas.getContext('2d')
    if (!g) return
    const PX = Math.min(MAX_PX * 1.5, MAX_CANVAS / width)
    const size = type.size
    const lineH = size * (type.lineHeight ?? 1.3)
    const tracking = (type.tracking ?? 0) * PX
    const family = `'${type.font}', ${FONT}`
    const fontOf = (bold: boolean) => `${bold ? type.boldWeight ?? 700 : type.weight} ${size * PX}px ${family}`
    // 줄 → 글자 하나하나 (굵게 · 삭선)
    const parsed = lines.map((line) => {
      const chars: { ch: string; bold: boolean; strike: boolean; under: boolean }[] = []
      let bold = false
      let strike = false
      let under = false
      for (let i = 0; i < line.length; i++) {
        if (line.startsWith('**', i)) { bold = !bold; i += 1; continue }
        if (line.startsWith('~~', i)) { strike = !strike; i += 1; continue }
        if (line.startsWith('__', i)) { under = !under; i += 1; continue }
        chars.push({ ch: line[i], bold, strike, under })
      }
      while (chars.length > 0 && chars[chars.length - 1].ch === ' ') chars.pop()
      return chars
    })
    const measure = (chars: { ch: string; bold: boolean }[]) =>
      chars.reduce((sum, c) => {
        g.font = fontOf(c.bold)
        return sum + g.measureText(c.ch).width + tracking
      }, 0) - (chars.length > 0 ? tracking : 0)
    const draw = () => {
      // 상자보다 긴 줄은 띄어쓰기에서 나눈다 (슬라이드와 글자 폭이 아주 조금 달라도 줄이 바뀌지 않게 5% 여유)
      const rows: typeof parsed = []
      const maxPx = width * PX
      const limit = maxPx * 1.05
      for (const chars of parsed) {
        if (measure(chars) <= limit) { rows.push(chars); continue }
        let start = 0
        let lastSpace = -1
        for (let i = 0; i < chars.length; i++) {
          if (chars[i].ch === ' ') lastSpace = i
          if (measure(chars.slice(start, i + 1)) > limit && lastSpace > start) {
            rows.push(chars.slice(start, lastSpace))
            start = lastSpace + 1
          }
        }
        rows.push(chars.slice(start))
      }
      // 가운데 정렬 줄이 상자보다 조금 넓어도 잘리지 않게 캔버스는 여유 폭까지
      canvas.width = Math.round(limit)
      canvas.height = Math.max(1, Math.round(rows.length * lineH * PX))
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.fillStyle = config.textColor
      g.textBaseline = 'middle'
      rows.forEach((chars, row) => {
        const rowW = measure(chars)
        let cx = type.align === 'center' ? (maxPx - rowW) / 2 : 0
        const cy = (row + 0.5) * lineH * PX
        const thickness = Math.max(1, size * PX * 0.07)
        chars.forEach((c) => {
          g.font = fontOf(c.bold)
          const w = g.measureText(c.ch).width
          g.fillText(c.ch, cx, cy)
          if (c.strike) g.fillRect(cx, cy - thickness / 2, w + tracking, thickness)
          if (c.under) g.fillRect(cx, cy + size * PX * 0.58, w + tracking, thickness)
          cx += w + tracking
        })
      })
      return rows.length
    }
    const rowCount = draw()
    const height = rowCount * lineH
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    // 글 상자끼리 겹쳐도(투명한 여백끼리) 서로 가려 깨지지 않게 깊이는 기록하지 않는다
    const material = new MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.92, depthWrite: false })
    // 캔버스가 상자보다 5% 넓으므로 판도 같은 비율로 (왼쪽 끝은 상자 왼쪽에 맞춤)
    const planeW = width * 1.05
    const mesh = new Mesh(new PlaneGeometry(planeW, height), material)
    const top = config.top ?? 4.2
    const along = new Vector3(face.right.x - face.left.x, 0, face.right.z - face.left.z).normalize()
    const shift = (planeW - width) / 2
    mesh.position.set(x + along.x * shift + face.normal.x * (surface + 0.012), top - height / 2, z + along.z * shift + face.normal.z * (surface + 0.012))
    mesh.rotation.y = rotationY
    if (clickData) Object.assign(mesh.userData, clickData)
    else mesh.raycast = () => {}
    this.group.add(mesh)
    this.disposables.push(mesh.geometry, material, texture)
    // 글꼴 파일을 받은 뒤 다시 그린다 (처음엔 기본 글꼴로 보일 수 있음)
    if (typeof document !== 'undefined' && document.fonts) {
      const sample = lines.join('').replace(/\*\*|~~|__/g, '')
      const weights = new Set([type.weight, type.boldWeight ?? 700])
      void Promise.all([...weights].map((w) => document.fonts.load(`${w} ${size * PX}px '${type.font}'`, sample))).then(() => {
        const rowsNow = draw()
        if (rowsNow !== rowCount) {
          const h = rowsNow * lineH
          mesh.geometry.dispose()
          mesh.geometry = new PlaneGeometry(planeW, h)
          mesh.position.y = top - h / 2
          this.disposables.push(mesh.geometry)
        }
        texture.needsUpdate = true
      })
    }
  }
}

/**
 * 줄들을 n칸에 고르게 나눈다 (위에서부터 채우고, 칸 높이가 비슷해지게).
 * 소제목이 칸 맨 아래에 홀로 남지 않게 다음 줄과 같이 넘긴다.
 */
function balanceColumns(lines: ColumnLine[], count: number): ColumnLine[][] {
  if (count <= 1) return [lines]
  const total = lines.reduce((sum, line, index) => sum + (index === 0 ? 0 : line.gapBefore) + line.height, 0)
  const target = total / count
  const columns: ColumnLine[][] = [[]]
  let height = 0
  lines.forEach((line, index) => {
    const current = columns[columns.length - 1]
    const add = (current.length === 0 ? 0 : line.gapBefore) + line.height
    const next = lines[index + 1]
    const keepWithNext = line.heading && next !== undefined
    const overflow = height + add + (keepWithNext ? next.height : 0) > target * 1.04
    if (current.length > 0 && overflow && columns.length < count) {
      columns.push([line])
      height = line.height
    } else {
      current.push(line)
      height += add
    }
  })
  return columns
}
