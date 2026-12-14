import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SpotLight,
  SRGBColorSpace,
  VideoTexture,
  BufferGeometry,
  Vector3,
  type Material,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { AdditionalNavigationObstacle } from '../createNavigationLayout.ts'
import type { CameraBounds } from '../types.ts'
import { publicAsset } from '../../../config/publicAsset.ts'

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
  /**
   * 바깥 흰 껍질만 새 벽 쪽으로 방 벽까지 늘릴 때: 새 옆벽 바깥에서 방 벽 면까지 거리(m).
   * 안쪽 방은 그대로, 늘어난 부분은 막힌 덩어리 (그 쪽 둥근 세로 모서리는 없어지고 앞 위 모서리만 둥글게)
   */
  outerTo?: number
  /**
   * 새 옆벽 안쪽에 비추는 영상 (소리 없이 계속 반복). 동굴 벽에 비친 그림자처럼 테두리 없이 은은하게.
   * src = public 기준 경로, height = 화면 높이(m), centerY = 가운데 높이(m), centerZ = 로컬 z (없으면 옆벽 가운데)
   * width를 주면 그 크기를 꽉 채우도록 영상 위아래(또는 양옆)를 잘라 맞춘다. 없으면 영상 비율 그대로
   */
  loopVideo?: { src: string; height: number; centerY: number; centerZ?: number; width?: number }
  /** 새 옆벽 안쪽에 문(다른 관으로 가는 문)이 있을 때 그 가운데의 로컬 z → 그쪽 안쪽 모서리는 곧게 + 문 쪽에 은은한 조명 */
  exitDoorZ?: number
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
/** 바깥 둥근 모서리 반지름(m). 안쪽은 벽 두께만큼 작게. 입구 위 벽(입구 높이 ~ 천장)보다 작아야 함 */
const ROUND_RADIUS = 1.0
/** 둥근 면을 몇 조각으로 나눠 그릴지 (많을수록 매끈) */
const ROUND_SEGMENTS = 12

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
  // 바깥 껍질을 방 벽까지 늘리면 새 벽 쪽 끝도 그 벽 안으로 살짝 밀어 넣는다
  const newEnd = cave.outerTo !== undefined ? cave.outerTo + TUCK : WALL_T
  return {
    xa: cave.newSide === 'left' ? -newEnd : -TUCK,
    xb: cave.newSide === 'right' ? cave.width + newEnd : cave.width + TUCK,
  }
}

export function getCaveNavigationObstacles(cave: CaveConfig): AdditionalNavigationObstacle[] {
  const { width: W, depth: D, door } = cave
  const { xa, xb } = frontSpan(cave)
  const doorL = door.center - door.width / 2
  const doorR = door.center + door.width / 2
  const sideX = cave.newSide === 'left' ? -WALL_T / 2 : W + WALL_T / 2
  // 벽 두께보다 조금 넉넉히 (캐릭터가 바깥 벽에 붙지 않게)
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
  private video?: HTMLVideoElement
  /** 캐릭터가 동굴 안에 있을 때만 영상을 재생 (밖에서는 멈춰서 휴대폰 부담을 줄임) */
  private videoActive = false

  constructor(cave: CaveConfig, floorTexture?: Texture) {
    this.cave = cave
    this.group.name = cave.id
    this.group.position.set(cave.origin.x, 0, cave.origin.z)
    this.group.rotation.y = cave.rotationY
    this.buildShell(floorTexture)
    this.buildBackWall()
    this.buildTable()
    this.buildLights()
    this.buildSign()
    this.buildLoopVideo()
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

  /** 캐릭터가 동굴 안에 들어오면 영상 재생, 나가면 멈춤 (매 화면 불러도 바뀔 때만 동작) */
  setVideoActive(active: boolean): void {
    if (!this.video || active === this.videoActive) return
    this.videoActive = active
    if (active) void this.video.play().catch(() => {})
    else this.video.pause()
  }

  dispose(): void {
    if (this.video) {
      this.video.pause()
      this.video.removeAttribute('src')
      this.video.load()
    }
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

  // ── 벽·지붕·안쪽 면 (보이는 바깥 모서리는 이글루처럼 둥글게, 안쪽도 같은 중심으로 둥글게 → 두께가 일정한 껍질) ──
  private buildShell(floorTexture?: Texture): void {
    const { width: W, depth: D, height: H, door, newSide } = this.cave
    const outer = this.track(new MeshStandardMaterial({ color: WALL, roughness: 0.9 }))
    const outerSkin = this.track(new MeshStandardMaterial({ color: WALL, roughness: 0.9, side: DoubleSide }))
    const { xa: spanA, xb: spanB } = frontSpan(this.cave)
    // 아래 계산은 새 벽이 왼쪽(x 0)인 기준으로 하고 mx로 뒤집는다: 원래 벽 쪽 끝 xb, 새 벽 쪽 바깥 끝 xOut(음수)
    const xb = newSide === 'left' ? spanB : W - spanA
    const xOut = newSide === 'left' ? spanA : W - spanB
    const extended = this.cave.outerTo !== undefined
    const doorL = door.center - door.width / 2
    const doorR = door.center + door.width / 2
    const T = WALL_T
    const R = ROUND_RADIUS
    const Ri = R - T
    const roofY = H + T
    /** 둥글게 꺾이기 시작하는 높이 (바깥 · 안쪽 같음) */
    const yA = roofY - R
    /** 둥근 모서리의 중심선 (새 옆벽 쪽 x, 앞벽 쪽 z). 바깥 · 안쪽이 같은 중심 */
    const cx = R - T
    const cz = D + T - R
    // 새 벽이 오른쪽이면 좌우를 뒤집어 같은 방식으로 만든다
    const mx = (x: number) => (newSide === 'left' ? x : W - x)
    const at = (x: number, y: number, z: number) => new Vector3(mx(x), y, z)

    // 곧은 부분: 앞벽(입구 양옆 + 입구 위), 새 옆벽 — 둥글게 꺾이는 높이(yA)까지만
    // 껍질을 늘렸으면 앞벽이 새 벽 쪽 방 벽까지 이어진다 (둥근 세로 모서리 없음)
    const frontL = { a: extended ? xOut : cx, b: doorL }
    const frontR = { a: doorR, b: xb }
    const frontZ = D + T / 2
    this.box(frontL.b - frontL.a, yA, T, outer, mx((frontL.a + frontL.b) / 2), yA / 2, frontZ, true)
    this.box(frontR.b - frontR.a, yA, T, outer, mx((frontR.a + frontR.b) / 2), yA / 2, frontZ, true)
    this.box(door.width, yA - door.height, T, outer, mx(door.center), door.height + (yA - door.height) / 2, frontZ, true)
    if (!extended) this.box(T, yA, cz + TUCK, outer, mx(-T / 2), yA / 2, (cz - TUCK) / 2, true)
    // 늘렸으면 새 옆벽은 안쪽 방을 막는 벽일 뿐 (바깥에서 안 보임): 앞벽까지 곧게 (둥근 앞 위 모서리 아래까지)
    else this.box(T, yA, D + TUCK, outer, mx(-T / 2), yA / 2, (D - TUCK) / 2, true)

    // 둥근 면의 단면: 바깥 = 반지름 R, 안쪽 = 반지름 Ri (d = 중심선에서 바깥으로 거리)
    const arc = (radius: number, baseY: number, withVertical: boolean) => {
      const points: { d: number; y: number }[] = withVertical ? [{ d: radius, y: 0 }] : []
      for (let k = 0; k <= ROUND_SEGMENTS; k++) {
        const phi = (k / ROUND_SEGMENTS) * (Math.PI / 2)
        points.push({ d: radius * Math.cos(phi), y: baseY + radius * Math.sin(phi) })
      }
      return points
    }
    const outerArc = arc(R, yA, false)
    const outerFull = arc(R, yA, true)
    const innerArc = arc(Ri, yA, false)
    const innerFull = arc(Ri, yA, true)
    const steps = (from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)
    const angles = steps(0, Math.PI / 2, ROUND_SEGMENTS)

    // 바깥 껍질: 옆벽 위 둥근 면, 모서리(세로로 둥근 기둥 + 위 둥근 지붕 모서리), 앞벽 위 둥근 면, 평평한 지붕
    if (!extended) {
      this.skin(steps(-TUCK, cz, 1).map((z) => outerArc.map(({ d, y }) => at(cx - d, y, z))), outerSkin, true)
      this.skin(angles.map((t) => outerFull.map(({ d, y }) => at(cx - d * Math.cos(t), y, cz + d * Math.sin(t)))), outerSkin, true)
    }
    const roofStart = extended ? xOut : cx
    this.skin(steps(roofStart, xb, 1).map((x) => outerArc.map(({ d, y }) => at(x, y, cz + d))), outerSkin, true)
    this.skin([[at(roofStart, roofY, -TUCK), at(roofStart, roofY, cz)], [at(xb, roofY, -TUCK), at(xb, roofY, cz)]], outerSkin, true)

    // 안쪽 면: 어둡게
    const lining = this.inside(INNER_WALL)
    const liningSkin = this.inside(INNER_WALL)
    liningSkin.side = DoubleSide
    let floorMap: Texture | undefined
    if (floorTexture) {
      floorMap = this.track(floorTexture.clone())
      floorMap.wrapS = floorMap.wrapT = RepeatWrapping
      floorMap.repeat.set(W / 2.8, D / 2.8)
      floorMap.needsUpdate = true
    }
    this.plane(W, D, this.inside(floorMap ? '#ffffff' : '#ee312f', 1, floorMap), W / 2, 0.004, D / 2, 0, -Math.PI / 2, false)
    // 새 옆벽 안쪽에 문이 있으면 그쪽 안쪽 모서리는 둥글게 하지 않는다 (둥근 면이 문 윗부분을 가리지 않게)
    const sideDoor = this.cave.exitDoorZ !== undefined
    const sideStart = sideDoor ? 0 : cx
    // 천장: 둥근 모서리 안쪽만 평평하게
    this.plane(W - sideStart, cz, this.inside(INNER_WALL), mx((sideStart + W) / 2), H - 0.005, cz / 2, 0, Math.PI / 2, false)
    // 새 옆벽 안쪽 (둥글게 꺾이기 전까지 / 안쪽에 문이 있으면 천장까지, 앞 위 귀퉁이만 앞쪽 둥근 면에 맞춰 깎음)
    if (!sideDoor) this.plane(cz, yA, lining, mx(0.004), yA / 2, cz / 2, newSide === 'left' ? Math.PI / 2 : -Math.PI / 2)
    else this.roundedPlane(D, H, Ri, newSide === 'left' ? 'left' : 'right', lining, mx(0.004), H / 2, D / 2, newSide === 'left' ? Math.PI / 2 : -Math.PI / 2)
    // 원래 벽 쪽 안쪽 (사진 벽): 입구 쪽 위 귀퉁이를 안쪽 둥근 면에 맞춰 깎는다 (바깥으로 삐져나오지 않게)
    this.roundedPlane(D, H, Ri, newSide === 'left' ? 'right' : 'left', lining, mx(W - 0.004), H / 2, D / 2, newSide === 'left' ? -Math.PI / 2 : Math.PI / 2)
    const innerFront = D - 0.004
    this.plane(doorL - sideStart, yA, lining, mx((sideStart + doorL) / 2), yA / 2, innerFront, Math.PI)
    this.plane(W - doorR, yA, lining, mx((doorR + W) / 2), yA / 2, innerFront, Math.PI)
    this.plane(door.width, yA - door.height, lining, mx(door.center), door.height + (yA - door.height) / 2, innerFront, Math.PI)
    // 안쪽 둥근 면: 옆벽 위, 모서리, 앞벽 위
    if (!sideDoor) {
      this.skin(steps(0, cz, 1).map((z) => innerArc.map(({ d, y }) => at(cx - d, y, z))), liningSkin)
      this.skin(angles.map((t) => innerFull.map(({ d, y }) => at(cx - d * Math.cos(t), y, cz + d * Math.sin(t)))), liningSkin)
    }
    this.skin(steps(sideStart, W, 1).map((x) => innerArc.map(({ d, y }) => at(x, y, cz + d))), liningSkin)
  }

  /** 위 귀퉁이 하나를 둥글게 깎은 판 (가운데 기준, plane과 같은 놓는 방식) */
  private roundedPlane(w: number, h: number, radius: number, corner: 'left' | 'right', material: Material, x: number, y: number, z: number, ry = 0): Mesh {
    const shape = new Shape()
    const left = -w / 2
    const right = w / 2
    const top = h / 2
    shape.moveTo(left, -h / 2)
    shape.lineTo(right, -h / 2)
    if (corner === 'right') {
      shape.lineTo(right, top - radius)
      shape.absarc(right - radius, top - radius, radius, 0, Math.PI / 2, false)
      shape.lineTo(left, top)
    } else {
      shape.lineTo(right, top)
      shape.lineTo(left + radius, top)
      shape.absarc(left + radius, top - radius, radius, Math.PI / 2, Math.PI, false)
    }
    shape.closePath()
    const mesh = new Mesh(this.track(new ShapeGeometry(shape, ROUND_SEGMENTS)), material)
    mesh.position.set(x, y, z)
    mesh.rotation.y = ry
    mesh.receiveShadow = true
    this.group.add(mesh)
    return mesh
  }

  /** 점 격자(줄마다 같은 수의 점)를 이어 곡면 하나로 만든다 */
  private skin(rows: Vector3[][], material: Material, occluder = false): Mesh {
    const columns = rows[0].length
    const positions: number[] = []
    const uvs: number[] = []
    rows.forEach((row, i) => {
      row.forEach((point, j) => {
        positions.push(point.x, point.y, point.z)
        uvs.push(i / Math.max(1, rows.length - 1), j / Math.max(1, columns - 1))
      })
    })
    const indices: number[] = []
    for (let i = 0; i < rows.length - 1; i++) {
      for (let j = 0; j < columns - 1; j++) {
        const a = i * columns + j
        const b = a + columns
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
    const geometry = this.track(new BufferGeometry())
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
    if (occluder) this.occluders.push(mesh)
    return mesh
  }

  // ── 안쪽 뒷벽: 하늘색 면 + 관람 수칙 ──
  private buildBackWall(): void {
    const { width: W, height: H, wallText } = this.cave
    const z = 0.006
    // 새 옆벽 쪽 위 귀퉁이는 안쪽 둥근 면에 맞춰 깎는다 (껍질을 늘렸으면 그쪽은 둥글지 않아 네모 그대로)
    if (this.cave.exitDoorZ !== undefined) this.plane(W, H, this.inside(BACK_BLUE), W / 2, H / 2, z)
    else this.roundedPlane(W, H, ROUND_RADIUS - WALL_T, this.cave.newSide, this.inside(BACK_BLUE), W / 2, H / 2, z)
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
    // 새 옆벽 안쪽 문(다른 관으로 가는 문)을 은은하게 비춤
    if (this.cave.exitDoorZ !== undefined) {
      const doorX = newSide === 'left' ? 0 : W
      const fromX = newSide === 'left' ? 1.6 : W - 1.6
      spot(7, [fromX, H - 0.15, this.cave.exitDoorZ], [doorX, 1.5, this.cave.exitDoorZ], 0.62)
    }
  }

  // ── 새 옆벽에 비추는 반복 영상 (소리 없음) ──
  private buildLoopVideo(): void {
    const lv = this.cave.loopVideo
    if (!lv) return
    const video = document.createElement('video')
    video.src = publicAsset(lv.src)
    video.loop = true
    video.muted = true
    video.playsInline = true
    video.setAttribute('playsinline', '')
    video.setAttribute('webkit-playsinline', '')
    video.crossOrigin = 'anonymous'
    video.preload = 'auto'
    this.video = video
    const texture = this.track(new VideoTexture(video))
    texture.colorSpace = SRGBColorSpace
    // 휴대폰이 자동 재생을 막았으면, 동굴 안에서 화면을 누를 때 다시 시도
    const retry = () => {
      if (this.videoActive && video.paused) void video.play().catch(() => {})
    }
    window.addEventListener('pointerdown', retry)
    this.track({ dispose: () => window.removeEventListener('pointerdown', retry) })

    // 가장자리가 벽에 스며드는 투명도 (프로젝터로 비춘 느낌)
    const edge = this.canvasTexture(128, 160, (g, w, h) => {
      const img = g.createImageData(w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const fx = Math.min(x, w - 1 - x) / (w * 0.08)
          const fy = Math.min(y, h - 1 - y) / (h * 0.08)
          const a = Math.max(0, Math.min(1, fx, fy))
          const v = Math.round(255 * a * a * (3 - 2 * a))
          const k = (y * w + x) * 4
          img.data[k] = img.data[k + 1] = img.data[k + 2] = v
          img.data[k + 3] = 255
        }
      g.putImageData(img, 0, 0)
    })
    const material = this.track(
      new MeshBasicMaterial({ map: texture, alphaMap: edge, transparent: true, opacity: 0.92, toneMapped: false, color: 0xdcd6cc }),
    )
    const aspect = 404 / 506
    const h = lv.height
    const w = lv.width ?? h * aspect
    // 칸 비율이 영상과 다르면 가운데를 기준으로 잘라서 꽉 채움
    const boxAspect = w / h
    if (boxAspect > aspect) {
      texture.repeat.set(1, aspect / boxAspect)
      texture.offset.set(0, (1 - aspect / boxAspect) / 2)
    } else if (boxAspect < aspect) {
      texture.repeat.set(boxAspect / aspect, 1)
      texture.offset.set((1 - boxAspect / aspect) / 2, 0)
    }
    const wallX = this.cave.newSide === 'left' ? 0.02 : this.cave.width - 0.02
    const ry = this.cave.newSide === 'left' ? Math.PI / 2 : -Math.PI / 2
    const z = lv.centerZ ?? this.cave.depth / 2
    const screen = this.plane(w, h, material, wallX, lv.centerY, z, ry, 0, false)
    screen.receiveShadow = false
    // 영상 둘레에 번지는 빛
    const glow = this.canvasTexture(128, 128, (g, cw, ch) => {
      const grd = g.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, cw / 2)
      grd.addColorStop(0, 'rgba(255,240,215,0.35)')
      grd.addColorStop(1, 'rgba(255,240,215,0)')
      g.fillStyle = grd
      g.fillRect(0, 0, cw, ch)
    })
    const glowMat = this.track(new MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false }))
    // 빛 번짐이 옆벽 밖(천장 위 · 앞벽 밖)으로 삐져나오지 않게
    const haloW = Math.min(w * 1.9, 2 * Math.min(z, this.cave.depth - z) - 0.1)
    const haloH = Math.min(h * 1.6, 2 * Math.min(lv.centerY, this.cave.height - lv.centerY) - 0.1)
    const halo = this.plane(haloW, haloH, glowMat, wallX + (this.cave.newSide === 'left' ? -0.005 : 0.005), lv.centerY, z, ry, 0, false)
    halo.receiveShadow = false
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
    this.plane(1.7, 0.29, material, door.center, door.height + 0.28, D + WALL_T + 0.03)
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
