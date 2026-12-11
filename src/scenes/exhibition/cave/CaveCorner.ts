import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  SpotLight,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { AdditionalNavigationObstacle } from '../createNavigationLayout.ts'
import type { CameraBounds } from '../types.ts'
import { drawCard } from './cardArt.ts'

/**
 * 마술쇼 "동굴" 코너 설정. 방 구석에 붙여 짓는 작은 방이다.
 *
 * 동굴만의 좌표(로컬)로 생각한다: 안쪽 바닥이 x 0 ~ width, z 0 ~ depth.
 *   z = 0     뒷벽 = 원래 방 벽 (하늘색 글 벽면)
 *   z = depth 앞벽 = 새로 세우는 벽, 입구가 있음
 *   왼쪽(x = 0) / 오른쪽(x = width) 중 newSide 쪽만 새 벽, 반대쪽은 원래 있던 벽(사진을 거는 벽)
 * 안에서 뒷벽을 바라볼 때 왼쪽 = x 0. origin은 로컬 (0, 0)의 실제 위치, rotationY는 동굴 전체의 회전.
 */
export interface CaveConfig {
  id: string
  origin: { x: number; z: number }
  rotationY: number
  width: number
  depth: number
  /** 동굴 천장 높이 (방보다 낮게) */
  height: number
  newSide: 'left' | 'right'
  /** 앞벽에 뚫린 입구 (center = 로컬 x) */
  door: { center: number; width: number; height: number }
  /** 입구 위 표지 */
  sign: string
  /** 안쪽 뒷벽 글: 왼쪽 위 = 제목·들어가는 말, 오른쪽 = 수칙 */
  wallText: { zone: string; titleLines: readonly string[]; intro: string; rules: readonly string[] }
  /** 동굴 안 기본 밝기 (1 = 방과 같음, 0.2 = 은은한 빛을 20%만) */
  ambient: number
}

const WALL = '#f4f1ea'
const BACK_BLUE = '#60cae6'
/** 동굴 안쪽 옆벽 · 앞벽 · 천장 색 (뒷벽 글 벽면은 하늘색 그대로) */
const INNER_WALL = '#6e6e72'
const INK = '#0e2a33'
const FONT = "Pretendard, 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif"
const WALL_T = 0.2
/** 원래 있던 벽 안으로 새 벽·지붕을 살짝 밀어 넣어 틈이 안 보이게 */
const TUCK = 0.14
const CARD_KINDS = ['J', 'HK', 'HQ', 'HA', 'J', 'H7', 'HQ', 'HK', 'H3', 'J', 'H9', 'HQ', 'H5', 'HK', 'J', 'HA']

/** 동굴 안쪽 면 재질: 방 전체에 퍼진 은은한 빛(간접광)만 줄이고, 스포트라이트는 그대로 받는다 */
const DARK_AO = (() => {
  const t = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  t.needsUpdate = true
  return t
})()

/** 로컬 좌표 → 실제 방 좌표 */
function toWorld(cave: CaveConfig, x: number, z: number): { x: number; z: number } {
  const c = Math.cos(cave.rotationY)
  const s = Math.sin(cave.rotationY)
  return { x: cave.origin.x + x * c + z * s, z: cave.origin.z - x * s + z * c }
}

/** 앞벽이 놓이는 x 범위 (새 벽 쪽은 벽 두께까지, 원래 벽 쪽은 그 안으로 살짝) */
function frontSpan(cave: CaveConfig): { xa: number; xb: number } {
  return {
    xa: cave.newSide === 'left' ? -WALL_T : -TUCK,
    xb: cave.newSide === 'right' ? cave.width + WALL_T : cave.width + TUCK,
  }
}

export function getCaveNavigationObstacles(cave: CaveConfig): AdditionalNavigationObstacle[] {
  const { width: W, depth: D, door } = cave
  const { xa, xb } = frontSpan(cave)
  const doorL = door.center - door.width / 2
  const doorR = door.center + door.width / 2
  const sideX = cave.newSide === 'left' ? -WALL_T / 2 : W + WALL_T / 2
  // 바깥에 붙은 카드 두께까지 넉넉히
  const t = WALL_T + 0.16
  const local = [
    { id: 'front-l', x: (xa + doorL) / 2, z: D + WALL_T / 2 + 0.06, length: doorL - xa, thickness: t, rotationY: 0 },
    { id: 'front-r', x: (doorR + xb) / 2, z: D + WALL_T / 2 + 0.06, length: xb - doorR, thickness: t, rotationY: 0 },
    { id: 'side', x: sideX + (cave.newSide === 'left' ? -0.06 : 0.06), z: (D + WALL_T - TUCK) / 2, length: D + WALL_T + TUCK, thickness: t, rotationY: Math.PI / 2 },
    { id: 'table', x: tablePosition(cave).x, z: tablePosition(cave).z, length: 1.0, thickness: 0.75, rotationY: 0 },
  ]
  return local.map((o) => ({
    id: `${cave.id}:${o.id}`,
    center: toWorld(cave, o.x, o.z),
    length: o.length,
    thickness: o.thickness,
    rotationY: o.rotationY + cave.rotationY,
  }))
}

function textLayout(cave: CaveConfig) {
  const W = cave.width
  const lx0 = 0.3
  const lx1 = W * 0.42
  return { lx0, lx1, rx0: lx1 + 0.25, rx1: W - 0.3 }
}

function tablePosition(cave: CaveConfig): { x: number; z: number } {
  const { lx0, lx1 } = textLayout(cave)
  return { x: (lx0 + lx1) / 2, z: 0.42 }
}

export class CaveCorner {
  readonly group = new Group()
  /** 카메라가 뚫고 지나가면 안 되는 벽·지붕 */
  readonly occluders: Mesh[] = []
  private readonly disposables: Array<{ dispose(): void }> = []
  private readonly cave: CaveConfig
  /** 오른쪽 수칙 글의 가운데 높이 (조명이 여기를 비춤) */
  private rulesCenterY = 1.6

  constructor(cave: CaveConfig, floorTexture?: Texture) {
    this.cave = cave
    this.group.name = cave.id
    this.group.position.set(cave.origin.x, 0, cave.origin.z)
    this.group.rotation.y = cave.rotationY
    this.buildShell(floorTexture)
    this.buildBackWall()
    this.buildTable()
    this.buildLights()
    this.buildCards()
    this.buildSign()
  }

  /** 이 위치가 동굴 안이면 동굴 안쪽 카메라 범위, 아니면 undefined */
  getCameraBoundsAt(x: number, z: number): CameraBounds | undefined {
    const corners = [toWorld(this.cave, 0, 0), toWorld(this.cave, this.cave.width, this.cave.depth)]
    const minX = Math.min(corners[0].x, corners[1].x)
    const maxX = Math.max(corners[0].x, corners[1].x)
    const minZ = Math.min(corners[0].z, corners[1].z)
    const maxZ = Math.max(corners[0].z, corners[1].z)
    if (x < minX || x > maxX || z < minZ || z > maxZ) return undefined
    const m = 0.15
    return { minX: minX + m, maxX: maxX - m, minY: 0.15, maxY: this.cave.height - 0.2, minZ: minZ + m, maxZ: maxZ - m }
  }

  dispose(): void {
    this.group.removeFromParent()
    for (const item of this.disposables) item.dispose()
  }

  // ── 재질·도형 도우미 ──
  private track<T extends { dispose(): void }>(item: T): T {
    this.disposables.push(item)
    return item
  }

  private inside(color: string, roughness = 0.95, map?: Texture): MeshStandardMaterial {
    return this.track(new MeshStandardMaterial({ color, roughness, map, aoMap: DARK_AO, aoMapIntensity: 1 - this.cave.ambient }))
  }

  private box(w: number, h: number, d: number, material: Material, x: number, y: number, z: number, occluder = false): Mesh {
    const mesh = new Mesh(this.track(new BoxGeometry(w, h, d)), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
    if (occluder) this.occluders.push(mesh)
    return mesh
  }

  private plane(w: number, h: number, material: Material, x: number, y: number, z: number, ry = 0, rx = 0, clickable = true): Mesh {
    const mesh = new Mesh(this.track(new PlaneGeometry(w, h)), material)
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, 0, 'YXZ')
    mesh.receiveShadow = true
    // 바닥 덮개처럼 클릭을 막으면 안 되는 면은 클릭 검사에서 뺀다
    if (!clickable) mesh.raycast = () => {}
    this.group.add(mesh)
    return mesh
  }

  private canvasTexture(widthPx: number, heightPx: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(widthPx)
    canvas.height = Math.round(heightPx)
    const context = canvas.getContext('2d')
    if (context) draw(context, canvas.width, canvas.height)
    const texture = this.track(new CanvasTexture(canvas))
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return texture
  }

  // ── 벽·지붕·안쪽 면 ──
  private buildShell(floorTexture?: Texture): void {
    const { width: W, depth: D, height: H, door, newSide } = this.cave
    const outer = this.track(new MeshStandardMaterial({ color: WALL, roughness: 0.9 }))
    const { xa, xb } = frontSpan(this.cave)
    const doorL = door.center - door.width / 2
    const doorR = door.center + door.width / 2
    const frontZ = D + WALL_T / 2
    const sideX = newSide === 'left' ? -WALL_T / 2 : W + WALL_T / 2

    // 앞벽(입구 양옆 + 입구 위), 새 옆벽, 지붕
    this.box(doorL - xa, H, WALL_T, outer, (xa + doorL) / 2, H / 2, frontZ, true)
    this.box(xb - doorR, H, WALL_T, outer, (doorR + xb) / 2, H / 2, frontZ, true)
    this.box(door.width, H - door.height, WALL_T, outer, door.center, door.height + (H - door.height) / 2, frontZ, true)
    this.box(WALL_T, H, D + WALL_T + TUCK, outer, sideX, H / 2, (D + WALL_T - TUCK) / 2, true)
    this.box(xb - xa, 0.2, D + WALL_T + TUCK, outer, (xa + xb) / 2, H + 0.1, (D + WALL_T - TUCK) / 2, true)

    // 안쪽 면: 어둡게
    const lining = this.inside(INNER_WALL)
    let floorMap: Texture | undefined
    if (floorTexture) {
      floorMap = this.track(floorTexture.clone())
      floorMap.wrapS = floorMap.wrapT = RepeatWrapping
      floorMap.repeat.set(W / 2.8, D / 2.8)
      floorMap.needsUpdate = true
    }
    this.plane(W, D, this.inside(floorMap ? '#ffffff' : '#ee312f', 1, floorMap), W / 2, 0.004, D / 2, 0, -Math.PI / 2, false)
    this.plane(W, D, this.inside(INNER_WALL), W / 2, H - 0.005, D / 2, 0, Math.PI / 2, false)
    this.plane(D, H, lining, 0.004, H / 2, D / 2, Math.PI / 2)
    this.plane(D, H, lining, W - 0.004, H / 2, D / 2, -Math.PI / 2)
    const innerFront = D - 0.004
    this.plane(doorL, H, lining, doorL / 2, H / 2, innerFront, Math.PI)
    this.plane(W - doorR, H, lining, (doorR + W) / 2, H / 2, innerFront, Math.PI)
    this.plane(door.width, H - door.height, lining, door.center, door.height + (H - door.height) / 2, innerFront, Math.PI)
  }

  // ── 안쪽 뒷벽: 하늘색 면 + 관람 수칙 ──
  private buildBackWall(): void {
    const { width: W, height: H, wallText } = this.cave
    const z = 0.006
    this.plane(W, H, this.inside(BACK_BLUE), W / 2, H / 2, z)
    const { lx0, lx1, rx0, rx1 } = textLayout(this.cave)
    const PX = 260

    const leftW = lx1 - lx0
    const leftH = 1.6
    const TOP = 0.25
    // 왼쪽 마지막 줄의 위치(천장 쪽 글 시작점에서 m) — 오른쪽 수칙이 여기 다음 줄부터 시작한다
    let leftLastLine = 0
    const left = this.canvasTexture(leftW * PX, leftH * PX, (g, w) => {
      const u = PX
      g.fillStyle = INK
      g.textBaseline = 'alphabetic'
      g.font = `700 ${u * 0.075}px ${FONT}`
      g.fillText(wallText.zone, 0, u * 0.1)
      g.font = `800 ${u * 0.15}px ${FONT}`
      wallText.titleLines.forEach((line, i) => g.fillText(line, 0, u * (0.3 + i * 0.18)))
      g.font = `500 ${u * 0.088}px ${FONT}`
      let y = u * (0.3 + wallText.titleLines.length * 0.18 + 0.04)
      for (const line of wrap(g, wallText.intro, w)) {
        g.fillText(line, 0, y)
        leftLastLine = y / u
        y += u * 0.135
      }
    })
    const leftMat = this.inside('#ffffff', 0.95, left)
    leftMat.transparent = true
    this.plane(leftW, leftH, leftMat, (lx0 + lx1) / 2, H - TOP - leftH / 2, z + 0.004)

    // 오른쪽 수칙: 왼쪽 문단이 끝나는 높이에서 수칙 1이 시작
    const rightW = rx1 - rx0
    const FIRST = 0.09
    const LINE = 0.122
    const GAP = 0.06
    const ruleFont = `500 ${PX * 0.083}px ${FONT}`
    const measure = document.createElement('canvas').getContext('2d')
    let lineCount = 0
    if (measure) {
      measure.font = ruleFont
      for (const rule of wallText.rules) lineCount += wrap(measure, rule, rightW * PX).length
    }
    const rightH = FIRST + lineCount * LINE + wallText.rules.length * GAP
    const rightTop = TOP + leftLastLine + 0.135 + 0.04 - FIRST
    const right = this.canvasTexture(rightW * PX, rightH * PX, (g, w) => {
      const u = PX
      g.fillStyle = INK
      g.font = ruleFont
      let y = u * FIRST
      for (const rule of wallText.rules) {
        for (const line of wrap(g, rule, w)) {
          g.fillText(line, 0, y)
          y += u * LINE
        }
        y += u * GAP
      }
    })
    const rightMat = this.inside('#ffffff', 0.95, right)
    rightMat.transparent = true
    this.rulesCenterY = H - rightTop - rightH / 2
    this.plane(rightW, rightH, rightMat, (rx0 + rx1) / 2, this.rulesCenterY, z + 0.004)
  }

  // ── 반타원 나무 테이블 + 소품 (빨간 매트, 실크햇, 반원 카드, 하트 소품, 연필·펜) ──
  private buildTable(): void {
    const { x: TX, z: TZ } = tablePosition(this.cave)
    const TY = 0.92
    const TL = 1.0
    const TD = 0.75
    const shape = new Shape()
    shape.moveTo(-TL / 2, -TD / 2)
    shape.lineTo(TL / 2 - TD / 2, -TD / 2)
    shape.absarc(TL / 2 - TD / 2, 0, TD / 2, -Math.PI / 2, Math.PI / 2, false)
    shape.lineTo(-TL / 2, TD / 2)
    shape.closePath()
    const topGeo = this.track(new ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 32 }).rotateX(Math.PI / 2))
    const top = new Mesh(topGeo, this.inside('#c39a63', 0.65))
    top.position.set(TX, TY + 0.04, TZ)
    top.castShadow = top.receiveShadow = true
    this.group.add(top)
    const legMat = this.inside('#b48a55', 0.7)
    this.box(0.03, TY, 0.6, legMat, TX - 0.3, TY / 2, TZ)
    this.box(0.6, TY, 0.03, legMat, TX, TY / 2, TZ)
    this.box(0.03, TY, 0.6, legMat, TX + 0.3, TY / 2, TZ)

    const Y0 = TY + 0.056
    this.box(0.62, 0.006, 0.5, this.inside('#7a1420', 1), TX - 0.12, Y0, TZ + 0.03)
    // 실크햇
    const felt = this.inside('#121111', 0.8)
    const brim = new Mesh(this.track(new CylinderGeometry(0.17, 0.17, 0.01, 40)), felt)
    brim.position.set(TX - 0.12, Y0 + 0.008, TZ - 0.06)
    brim.scale.z = 0.86
    const crown = new Mesh(this.track(new CylinderGeometry(0.11, 0.105, 0.15, 40)), felt)
    crown.position.set(TX - 0.12, Y0 + 0.088, TZ - 0.06)
    crown.scale.z = 0.86
    for (const m of [brim, crown]) {
      m.castShadow = m.receiveShadow = true
      this.group.add(m)
    }
    // 파란 뒷면 카드 40장을 반원(U자)으로 펼침 → 한 덩어리로 합쳐 가볍게
    const back = this.canvasTexture(64, 90, (g) => {
      g.fillStyle = '#fbfbf8'
      g.fillRect(0, 0, 64, 90)
      g.fillStyle = '#28408f'
      g.fillRect(5, 5, 54, 80)
      g.strokeStyle = '#6f86c9'
      g.lineWidth = 1
      g.save()
      g.beginPath()
      g.rect(5, 5, 54, 80)
      g.clip()
      for (let i = -90; i < 90; i += 9) {
        g.beginPath(); g.moveTo(5, 5 + i); g.lineTo(59, 59 + i); g.stroke()
        g.beginPath(); g.moveTo(59, 5 + i); g.lineTo(5, 59 + i); g.stroke()
      }
      g.restore()
    })
    const cardGeos: BufferGeometry[] = []
    const N = 40
    const R = 0.19
    for (let i = 0; i < N; i++) {
      const a = Math.PI * (1.05 - (i / (N - 1)) * 1.1)
      const geo = new PlaneGeometry(0.057, 0.08).rotateX(-Math.PI / 2).rotateY(-a + Math.PI / 2)
      geo.translate(TX - 0.12 + Math.cos(a) * R, Y0 + 0.005 + i * 0.0006, TZ - 0.02 + Math.sin(a) * R * 0.95)
      cardGeos.push(geo)
    }
    const fan = new Mesh(this.track(mergeGeometries(cardGeos)), this.inside('#ffffff', 0.7, back))
    for (const geo of cardGeos) geo.dispose()
    fan.receiveShadow = true
    this.group.add(fan)
    // 하트 소품 + 받침
    const hs = new Shape()
    hs.moveTo(0, -0.07)
    hs.bezierCurveTo(-0.1, 0, -0.07, 0.08, 0, 0.04)
    hs.bezierCurveTo(0.07, 0.08, 0.1, 0, 0, -0.07)
    const heart = new Mesh(this.track(new ExtrudeGeometry(hs, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 16 })), this.inside('#e0262c', 0.55))
    heart.position.set(TX + 0.33, Y0 + 0.17, TZ + 0.02)
    heart.rotation.y = -0.5
    heart.castShadow = true
    this.group.add(heart)
    this.box(0.1, 0.03, 0.08, this.inside('#4a1a1c', 0.6), TX + 0.35, Y0 + 0.015, TZ + 0.04)
    const post = new Mesh(this.track(new CylinderGeometry(0.008, 0.008, 0.1, 10)), this.inside('#c9ccd0', 0.3))
    post.position.set(TX + 0.35, Y0 + 0.08, TZ + 0.04)
    this.group.add(post)
    for (const [color, dx, len] of [['#2e57a8', 0.22, 0.17], ['#9aa0a6', 0.25, 0.14]] as const) {
      const pen = new Mesh(this.track(new CylinderGeometry(0.005, 0.005, len, 8)), this.inside(color, 0.5))
      pen.rotation.set(Math.PI / 2, 0, 0.05)
      pen.position.set(TX + dx, Y0 + 0.006, TZ + 0.12)
      this.group.add(pen)
    }
  }

  // ── 스포트라이트 4개: 사진 벽 · 왼쪽 글 · 오른쪽 수칙 · 테이블(그림자) ──
  private buildLights(): void {
    const { width: W, depth: D, height: H, newSide } = this.cave
    const { lx0, lx1, rx0, rx1 } = textLayout(this.cave)
    const table = tablePosition(this.cave)
    const spot = (intensity: number, from: [number, number, number], to: [number, number, number], angle: number, shadow = false) => {
      const light = new SpotLight(0xfff0d8, intensity, 0, angle, 0.55, 2)
      light.position.set(...from)
      light.target.position.set(...to)
      light.castShadow = shadow
      if (shadow) {
        light.shadow.mapSize.set(512, 512)
        light.shadow.bias = -0.0005
      }
      this.group.add(light, light.target)
      this.track({ dispose: () => light.dispose() })
    }
    // 사진은 원래 있던 옆벽(새 벽 반대쪽)에 건다
    const photoWallX = newSide === 'left' ? W : 0
    const lampX = newSide === 'left' ? W - 1.5 : 1.5
    spot(9, [lampX, H - 0.15, D / 2], [photoWallX, 1.65, D / 2], 0.66)
    spot(9, [(lx0 + lx1) / 2, H - 0.15, 1.5], [(lx0 + lx1) / 2, 2.1, 0], 0.6)
    spot(10, [(rx0 + rx1) / 2, H - 0.15, 1.6], [(rx0 + rx1) / 2, this.rulesCenterY, 0], 0.62)
    spot(12, [table.x, H - 0.1, table.z + 0.6], [table.x, 0.92, table.z], 0.4, true)
  }

  // ── 바깥: 큰 트럼프 카드로 덮기 (같은 그림끼리 합쳐서 그리기 횟수를 줄임) ──
  private buildCards(): void {
    const { width: W, depth: D, height: H, door, newSide } = this.cave
    const CW = 1.35
    const CH = 2.0
    const geosByKind = new Map<string, BufferGeometry[]>()
    let seed = 3
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let n = 0
    const add = (scale: number, x: number, y: number, z: number, ry: number, rz: number) => {
      const kind = CARD_KINDS[n++ % CARD_KINDS.length]
      const geo = new PlaneGeometry(CW * scale, CH * scale).rotateZ(rz).rotateY(ry)
      geo.translate(x, y, z)
      const list = geosByKind.get(kind) ?? []
      list.push(geo)
      geosByKind.set(kind, list)
    }
    const frontZ = D + WALL_T + 0.02
    const doorL = door.center - door.width / 2
    const doorR = door.center + door.width / 2
    // 원래 벽 쪽 끝은 카드가 벽을 파고들지 않게, 새 벽 쪽 끝은 모서리를 살짝 넘어가게
    const leftEnd = newSide === 'left' ? -WALL_T + 0.35 : CW / 2 + 0.05
    const rightEnd = newSide === 'right' ? W + WALL_T - 0.35 : W - CW / 2 - 0.05
    const rowsY: number[] = []
    for (let y = 0.85; y <= H + 0.2; y += 0.85) rowsY.push(y)
    const nearDoor = (x: number) => Math.abs(x - door.center) < door.width / 2 + CW / 2 + 0.5
    for (const y of rowsY) {
      // 입구 왼쪽: 입구 쪽에서 바깥으로
      for (let x = doorL - CW / 2 - 0.06; x >= leftEnd - 0.01; x -= 0.6) {
        const cx = Math.max(x - rnd() * 0.15, leftEnd)
        add(1, cx, y + (rnd() - 0.5) * 0.2, frontZ + rnd() * 0.04, 0, (rnd() - 0.5) * (nearDoor(cx) ? 0.08 : 0.5))
      }
      // 입구 오른쪽
      for (let x = doorR + CW / 2 + 0.06; x <= rightEnd + 0.01; x += 0.6) {
        const cx = Math.min(x + rnd() * 0.15, rightEnd)
        add(1, cx, y + (rnd() - 0.5) * 0.2, frontZ + rnd() * 0.04, 0, (rnd() - 0.5) * (nearDoor(cx) ? 0.08 : 0.5))
      }
    }
    // 입구 위 두 장
    add(0.8, doorL + 0.15, H + 0.05, frontZ + 0.05, 0, 0.3)
    add(0.8, doorR - 0.15, H + 0.1, frontZ + 0.05, 0, -0.25)
    // 새 옆벽 바깥
    const sideX = newSide === 'left' ? -WALL_T - 0.02 : W + WALL_T + 0.02
    const sideRy = newSide === 'left' ? -Math.PI / 2 : Math.PI / 2
    for (const y of rowsY) {
      for (let z = D - 0.6; z >= 0.5; z -= 0.6) {
        const out = newSide === 'left' ? -rnd() * 0.04 : rnd() * 0.04
        add(1, sideX + out, y + (rnd() - 0.5) * 0.2, z + (rnd() - 0.5) * 0.25, sideRy, (rnd() - 0.5) * 0.5)
      }
    }

    for (const [kind, geos] of geosByKind) {
      const texture = this.canvasTexture(CW * 300, CH * 300, (g, w, h) => drawCard(g, w, h, kind))
      const material = this.track(new MeshStandardMaterial({ map: texture, alphaTest: 0.5, roughness: 0.95, side: DoubleSide }))
      const mesh = new Mesh(this.track(mergeGeometries(geos)), material)
      for (const geo of geos) geo.dispose()
      mesh.receiveShadow = true
      mesh.castShadow = true
      this.group.add(mesh)
      this.occluders.push(mesh)
    }
  }

  // ── 입구 위 표지 ──
  private buildSign(): void {
    const { depth: D, door } = this.cave
    const texture = this.canvasTexture(2.0 * 200, 0.34 * 200, (g, w, h) => {
      g.fillStyle = 'rgba(253,251,246,0.96)'
      g.beginPath()
      g.roundRect(0, 0, w, h, h * 0.2)
      g.fill()
      g.fillStyle = '#1a1a1a'
      g.font = `800 ${h * 0.5}px ${FONT}`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(this.cave.sign, w / 2, h / 2 + 2)
    })
    const material = this.track(new MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.9 }))
    this.plane(1.7, 0.29, material, door.center, door.height + 0.28, D + WALL_T + 0.1)
  }
}

function wrap(g: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (g.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}
