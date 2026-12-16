import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import marbleUrl from '../assets/entry/desk-marble.jpg'
import type { AdditionalNavigationObstacle } from '../scenes/exhibition/createNavigationLayout.ts'
import { GUESTBOOK_ROOM_DIMENSIONS } from './GuestbookPlacement.ts'

/**
 * 방명록 방을 실제 비서재처럼 꾸미는 가구 (12-15).
 * 가운데 검정 대리석 테이블 + 나무 의자 8개, 방 테두리에 검정 벤치, 구석 스탠드, 천장 트랙 조명.
 * 의자 · 벤치는 모두 앉을 수 있다 (GuestbookSeat). 벽에 붙는 가구(책장 등)는 두지 않는다.
 *
 * 숫자만 바꿔서 자리를 옮길 수 있다 (방 가운데 = (0, 0), 남쪽 = +z = 처음 서는 쪽 벽, 단위 m).
 * 남쪽 벽 전시실 문(x = 6) 앞과 북쪽 벽 굿즈샵 문(x = −6) 앞, 처음 서는 자리(0, 4.3)는 비워 둘 것.
 */
const { width, depth, wallHeight } = GUESTBOOK_ROOM_DIMENSIONS
const TABLE = { x: 0, z: 0, length: 3.8, width: 1.8, height: 0.8 }
/** 의자: 긴 쪽에 3개씩 + 양 끝에 1개씩 */
const CHAIR = { seatHeight: 0.46, width: 0.5, depth: 0.46, gap: 0.36 }
const BENCH = { length: 2.4, depth: 0.5, seatHeight: 0.44, seatsPerBench: 3 }
/** 벽 안쪽 면에서 조금 띄운 벤치 가운데 */
const BENCH_INSET = 0.14 + BENCH.depth / 2 + 0.25
/** 벤치 자리: x · z = 가운데, face = 앉은 사람이 바라보는 방향 (0 = +z) */
const BENCHES: ReadonlyArray<{ x: number; z: number; face: number }> = [
  { x: -width / 2 + BENCH_INSET, z: -3, face: Math.PI / 2 },
  { x: -width / 2 + BENCH_INSET, z: 2, face: Math.PI / 2 },
  { x: width / 2 - BENCH_INSET, z: -3, face: -Math.PI / 2 },
  { x: width / 2 - BENCH_INSET, z: 2, face: -Math.PI / 2 },
  { x: 0, z: -depth / 2 + BENCH_INSET, face: 0 },
  { x: 5.8, z: -depth / 2 + BENCH_INSET, face: 0 },
  { x: -4.8, z: depth / 2 - BENCH_INSET, face: Math.PI },
  { x: 2.6, z: depth / 2 - BENCH_INSET, face: Math.PI },
]
/** 스탠드 두 개: 처음 서는 쪽 왼쪽 구석 + 대각선 맞은편 구석 */
/** 굿즈샵 문(북쪽 벽 x −6, 높이 2.6m) 위 EXIT 글자 (width · height = 글자가 차지하는 대략의 크기) */
/** 12-17: 전시실 문 위 NEXT · BACK 글자와 같은 높이(문 바로 위 2.8m)로 맞춤 */
const EXIT_SIGN = { x: -6, y: 2.8, width: 0.9, height: 0.34 }
const LAMPS = [
  { x: -width / 2 + 0.8, z: depth / 2 - 0.9 },
  { x: width / 2 - 0.8, z: -depth / 2 + 0.9 },
]
/** 트랙 조명 레일 (천장, x 방향) */
const TRACKS = [{ z: -2.8 }, { z: 2.4 }]
/** 앉기 전에 서는 자리까지 거리 */
const APPROACH = 0.75

const BLACK = '#1c1c1e'
/** 카펫 무늬 한 조각이 덮는 길이 (m) */
const CARPET_TILE = 0.7
const CHAIR_WOODS = ['#a8713f', '#6f4a2c', '#c58b52', '#3d2f25', '#8f5f37', '#b98450', '#7d5634', '#c2915e']

/** 앉을 수 있는 자리 하나 (의자 한 개, 또는 벤치의 한 칸) */
export interface GuestbookSeat {
  id: string
  /** 앉았을 때 캐릭터가 놓일 바닥 위치 */
  position: { x: number; z: number }
  /** 앉아서 바라보는 한 점 */
  facing: { x: number; z: number }
  /** 앉기 전에 서는 자리 */
  approachPoint: { x: number; z: number }
  /** 앉았을 때 엉덩이가 닿는 높이 */
  seatTop: number
  /** "Space 앉기" 안내를 띄울 곳 */
  hintPoint: Vector3
}

export class GuestbookFurniture {
  readonly group = new Group()
  readonly seats: GuestbookSeat[] = []
  /** 누르면 앉는 보이지 않는 상자들 (userData.guestbookSeatId) */
  readonly seatTargets = new Group()
  private readonly disposables: Array<{ dispose(): void }> = []
  private readonly materials = new Map<string, MeshStandardMaterial>()
  private readonly hitMaterial = new MeshStandardMaterial({ visible: false })
  private readonly lampShade = new MeshStandardMaterial({ color: '#fff3dc', emissive: new Color('#ffcf8a'), emissiveIntensity: 0.9, roughness: 0.9, side: DoubleSide })

  constructor() {
    this.group.name = 'guestbook-furniture'
    this.seatTargets.name = 'guestbook-seat-targets'
    this.disposables.push(this.hitMaterial, this.lampShade)
    this.buildTable()
    this.buildChairs()
    BENCHES.forEach((bench, index) => this.buildBench(bench.x, bench.z, bench.face, index))
    for (const lamp of LAMPS) this.buildFloorLamp(lamp.x, lamp.z)
    this.buildTrackLights()
    // 상자 수백 개를 재료별로 몇 덩어리로 합친다 (그리는 횟수가 줄어 들어갈 때 · 다닐 때 가벼워짐)
    this.mergeByMaterial()
    // 합치지 않는 것: 스스로 빛나는 EXIT 글자
    this.buildExitSign(EXIT_SIGN.x, -depth / 2 + 0.14)
    this.group.traverse((object) => {
      if (!(object instanceof Mesh)) return
      // 스스로 빛나는 판(EXIT 글자 · 빛 번짐)은 그림자를 만들지 않음
      const glowing = object.material instanceof MeshBasicMaterial
      object.castShadow = !glowing
      object.receiveShadow = !glowing
      // 가구 자체는 클릭 대상이 아님 (바닥 · 포스트잇 클릭을 가리지 않게). 앉기는 seatTargets로
      object.raycast = () => {}
    })
    this.group.add(this.seatTargets)
  }

  /** 같은 재료(한 가지 재료만 쓰는 도형)끼리 하나로 합친다. 대리석 윗면처럼 재료가 여러 개인 도형은 그대로 */
  private mergeByMaterial(): void {
    this.group.updateMatrixWorld(true)
    const buckets = new Map<Material, BufferGeometry[]>()
    const merged: Mesh[] = []
    this.group.traverse((object) => {
      if (object instanceof Mesh && !Array.isArray(object.material)) merged.push(object)
    })
    for (const mesh of merged) {
      const material = mesh.material as Material
      const geometry = (mesh.geometry as BufferGeometry).clone().applyMatrix4(mesh.matrixWorld)
      const list = buckets.get(material) ?? []
      list.push(geometry.index ? geometry.toNonIndexed() : geometry)
      buckets.set(material, list)
      mesh.removeFromParent()
    }
    for (const [material, geometries] of buckets) {
      const geometry = mergeGeometries(geometries)
      for (const piece of geometries) piece.dispose()
      if (!geometry) continue
      this.disposables.push(geometry)
      this.group.add(new Mesh(geometry, material))
    }
    // 빈 껍데기 묶음(의자 · 벤치 · 조명 머리) 정리
    for (const child of [...this.group.children]) {
      if (child instanceof Group && child.children.length === 0) child.removeFromParent()
    }
  }

  /**
   * 짙은 회색 루프 카펫 재질. 전시실 카펫(1024px 그림을 들어갈 때마다 새로 그림)보다 훨씬 작은
   * 256px 조각 하나를 0.7m마다 되풀이해서, 결은 살리고 그리는 시간은 몇 ms로 줄였다 (12-16)
   */
  createCarpet(baseColor: string): MeshStandardMaterial {
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const g = canvas.getContext('2d')
    if (g) drawLoopCarpet(g, size, baseColor)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.wrapS = RepeatWrapping
    map.wrapT = RepeatWrapping
    map.repeat.set(width / CARPET_TILE, depth / CARPET_TILE)
    map.anisotropy = 4
    const material = new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: 1, metalness: 0 })
    this.disposables.push(map, material)
    return material
  }

  /** 누른 물체가 앉는 자리면 그 자리 */
  getSeatFromObject(object: Object3D): GuestbookSeat | undefined {
    const id = object.userData.guestbookSeatId as string | undefined
    return id ? this.seats.find((seat) => seat.id === id) : undefined
  }

  dispose(): void {
    for (const item of this.disposables) item.dispose()
    for (const material of this.materials.values()) material.dispose()
    this.group.clear()
  }

  // ── 재료 · 도형 ───────────────────────────────────────
  private mat(color: string, roughness = 0.75, metalness = 0): MeshStandardMaterial {
    const key = `${color}|${roughness}|${metalness}`
    let material = this.materials.get(key)
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness, metalness })
      this.materials.set(key, material)
    }
    return material
  }

  private box(w: number, h: number, d: number, material: Material | Material[], x: number, y: number, z: number, parent: Object3D = this.group): Mesh {
    const geometry = new BoxGeometry(w, h, d)
    this.disposables.push(geometry)
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  private cylinder(rTop: number, rBottom: number, h: number, material: Material, x: number, y: number, z: number, parent: Object3D = this.group, segments = 16): Mesh {
    const geometry = new CylinderGeometry(rTop, rBottom, h, segments)
    this.disposables.push(geometry)
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  /** 앉는 자리 하나를 등록하고, 누를 수 있는 보이지 않는 상자를 놓는다 */
  private addSeat(id: string, x: number, z: number, face: number, seatTop: number, hit: { w: number; h: number; d: number }): void {
    const dx = Math.sin(face)
    const dz = Math.cos(face)
    // 의자는 테이블 쪽을 보므로 뒤에서, 벤치는 앞에서 다가간다
    const fromBehind = id.startsWith('gb-chair')
    const sign = fromBehind ? -1 : 1
    this.seats.push({
      id,
      position: { x, z },
      facing: { x: x + dx, z: z + dz },
      approachPoint: { x: x + dx * APPROACH * sign, z: z + dz * APPROACH * sign },
      seatTop,
      hintPoint: new Vector3(x, seatTop + 0.6, z),
    })
    const geometry = new BoxGeometry(hit.w, hit.h, hit.d)
    this.disposables.push(geometry)
    const target = new Mesh(geometry, this.hitMaterial)
    target.position.set(x, hit.h / 2, z)
    target.rotation.y = face
    target.userData.guestbookSeatId = id
    this.seatTargets.add(target)
  }

  // ── 가운데 대리석 테이블 (첫 화면 배경과 같은 무늬) ───────
  private buildTable(): void {
    const { x, z, length, width: w, height } = TABLE
    const texture = new TextureLoader().load(marbleUrl)
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    this.disposables.push(texture)
    const marble = new MeshStandardMaterial({ map: texture, roughness: 0.28, metalness: 0.05 })
    this.disposables.push(marble)
    const edge = this.mat('#141414', 0.35)
    // BoxGeometry 면 순서: +x, −x, +y(윗면), −y, +z, −z
    const top = this.box(length, 0.06, w, [edge, edge, marble, edge, edge, edge], x, height - 0.03, z)
    top.name = 'guestbook-table'
    const leg = this.mat(BLACK, 0.5, 0.3)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) this.box(0.06, height - 0.06, 0.06, leg, x + sx * (length / 2 - 0.15), (height - 0.06) / 2, z + sz * (w / 2 - 0.12))
    }
  }

  private buildChairs(): void {
    const { x, z, length, width: w } = TABLE
    const side = w / 2 + CHAIR.gap
    const spots = [
      { x: x - 1.25, z: z - side, face: 0, turn: 0.08 },
      { x: x, z: z - side - 0.05, face: 0, turn: -0.06 },
      { x: x + 1.25, z: z - side, face: 0, turn: -0.12 },
      { x: x - 1.25, z: z + side + 0.08, face: Math.PI, turn: 0.15 },
      { x: x, z: z + side, face: Math.PI, turn: 0.04 },
      { x: x + 1.25, z: z + side, face: Math.PI, turn: -0.08 },
      { x: x - length / 2 - CHAIR.gap, z: z + 0.05, face: Math.PI / 2, turn: -0.1 },
      { x: x + length / 2 + CHAIR.gap + 0.04, z: z - 0.1, face: -Math.PI / 2, turn: 0.18 },
    ]
    spots.forEach((spot, index) => {
      const face = spot.face + spot.turn
      this.buildChair(spot.x, spot.z, face, CHAIR_WOODS[index % CHAIR_WOODS.length], index % 3)
      this.addSeat(`gb-chair-${index + 1}`, spot.x, spot.z, face, CHAIR.seatHeight + 0.03, { w: 0.6, h: 1.0, d: 0.6 })
    })
  }

  /** 나무 의자. face = 앉은 사람이 바라보는 방향 (0 = +z쪽을 봄) */
  private buildChair(x: number, z: number, face: number, color: string, style: number): void {
    const chair = new Group()
    chair.position.set(x, 0, z)
    chair.rotation.y = face
    this.group.add(chair)
    const wood = this.mat(color, 0.62)
    const seatY = CHAIR.seatHeight
    const seatW = CHAIR.width
    const seatD = CHAIR.depth
    this.box(seatW, 0.05, seatD, wood, 0, seatY, 0, chair)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) this.box(0.04, seatY, 0.04, wood, sx * (seatW / 2 - 0.04), seatY / 2, sz * (seatD / 2 - 0.04), chair)
    }
    // 등받이 (의자 뒤쪽 = −z)
    const backZ = -seatD / 2 + 0.025
    for (const sx of [-1, 1]) this.box(0.04, 0.5, 0.04, wood, sx * (seatW / 2 - 0.04), seatY + 0.25, backZ, chair)
    if (style === 0) {
      this.box(seatW, 0.2, 0.03, wood, 0, seatY + 0.38, backZ, chair)
    } else if (style === 1) {
      for (const y of [0.24, 0.42]) this.box(seatW, 0.06, 0.03, wood, 0, seatY + y, backZ, chair)
    } else {
      this.box(seatW, 0.08, 0.03, wood, 0, seatY + 0.46, backZ, chair)
      for (const sx of [-0.11, 0, 0.11]) this.box(0.03, 0.34, 0.025, wood, sx, seatY + 0.24, backZ, chair)
    }
  }

  // ── 방 테두리 검정 벤치 (한 벤치에 세 자리) ────────────────
  private buildBench(x: number, z: number, face: number, index: number): void {
    const bench = new Group()
    bench.position.set(x, 0, z)
    bench.rotation.y = face
    this.group.add(bench)
    const black = this.mat(BLACK, 0.55, 0.15)
    const { length, depth: d, seatHeight } = BENCH
    this.box(length, 0.06, d, black, 0, seatHeight - 0.03, 0, bench)
    for (const sx of [-1, 1]) this.box(0.06, seatHeight - 0.06, d - 0.06, black, sx * (length / 2 - 0.12), (seatHeight - 0.06) / 2, 0, bench)
    const dx = Math.cos(face)
    const dz = -Math.sin(face)
    const step = length / BENCH.seatsPerBench
    for (let k = 0; k < BENCH.seatsPerBench; k++) {
      const offset = -length / 2 + step * (k + 0.5)
      this.addSeat(`gb-bench-${index + 1}-${k + 1}`, x + dx * offset, z + dz * offset, face, seatHeight, { w: step - 0.04, h: 0.8, d })
    }
  }

  // ── 스탠드 조명 (따뜻한 빛) ───────────────────────────────
  private buildFloorLamp(x: number, z: number): void {
    const black = this.mat(BLACK, 0.45, 0.4)
    this.cylinder(0.2, 0.22, 0.04, black, x, 0.02, z)
    this.cylinder(0.016, 0.016, 2.0, black, x, 1.02, z)
    const shade = this.lampShade
    const cone = new CylinderGeometry(0.17, 0.28, 0.32, 24, 1, true)
    this.disposables.push(cone)
    const lampShade = new Mesh(cone, shade)
    lampShade.position.set(x, 2.12, z)
    this.group.add(lampShade)
    // 진짜 빛(PointLight)은 휴대폰에서 방 전체를 무겁게 해서 쓰지 않고, 갓이 스스로 빛나 보이게만
  }

  // ── 굿즈샵 문 위 EXIT 글자 (판 없이 빨간 글자만 벽에 떠 있고, 글자 둘레로 빛이 번짐) ──
  private buildExitSign(x: number, wallZ: number): void {
    const { y, width: w, height: h } = EXIT_SIGN
    // 빛 번짐이 잘리지 않게 글자보다 넉넉한 판에 그린다
    const planeW = w * 1.7
    const planeH = h * 2.6
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = Math.round(768 * (planeH / planeW))
    const g = canvas.getContext('2d')
    if (g) {
      const fontPx = Math.round(canvas.height * 0.3)
      g.font = `800 ${fontPx}px "Gothic A1", "Arial Black", sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      const cx = canvas.width / 2
      const cy = canvas.height * 0.53
      // 번짐만 그리기: 글자는 화면 밖에 그리고 그림자만 제자리로 옮겨 온다 (글자 자체가 뭉개지지 않게)
      const away = canvas.width * 2
      for (const [blur, alpha] of [[40, 0.6], [40, 0.6], [16, 0.85]] as const) {
        g.shadowColor = `rgba(255, 50, 30, ${alpha})`
        g.shadowBlur = blur
        g.shadowOffsetX = away
        g.fillStyle = '#000'
        g.fillText('EXIT', cx - away, cy)
      }
      // 또렷한 빨간 글자
      g.shadowOffsetX = 0
      g.shadowBlur = 4
      g.shadowColor = 'rgba(255, 120, 100, 0.9)'
      g.fillStyle = '#ff3b2b'
      g.fillText('EXIT', cx, cy)
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
    const geometry = new PlaneGeometry(planeW, planeH)
    this.disposables.push(texture, material, geometry)
    const sign = new Mesh(geometry, material)
    sign.position.set(x, y, wallZ + 0.01)
    this.group.add(sign)
  }

  // ── 천장 트랙 조명 ───────────────────────────────────────
  private buildTrackLights(): void {
    const black = this.mat('#2b2b2d', 0.5, 0.4)
    const lens = new MeshStandardMaterial({ color: '#fff6e5', emissive: new Color('#fff1d6'), emissiveIntensity: 1.4 })
    const discGeometry = new CircleGeometry(0.095, 20)
    this.disposables.push(lens, discGeometry)
    const y = wallHeight - 0.05
    for (const track of TRACKS) {
      this.box(width * 0.62, 0.05, 0.07, black, 0, y, track.z)
      for (let i = 0; i < 5; i++) {
        const x = -width * 0.25 + (i * width * 0.5) / 4
        const head = new Group()
        head.position.set(x, y - 0.18, track.z)
        head.rotation.x = (track.z < 0 ? -1 : 1) * 0.5 // 벽 · 테이블 쪽으로 기울임
        this.group.add(head)
        this.cylinder(0.11, 0.11, 0.3, black, 0, 0, 0, head)
        const disc = new Mesh(discGeometry, lens)
        disc.rotation.x = Math.PI / 2
        disc.position.y = -0.152
        head.add(disc)
        this.cylinder(0.015, 0.015, 0.14, black, 0, 0.2, 0, head, 6)
      }
    }
  }
}

/** 길 찾기에서 피해 가는 자리 (가구 바닥 면적 + 조금 여유) */
export function getGuestbookFurnitureObstacles(): AdditionalNavigationObstacle[] {
  const { x, z, length, width: w } = TABLE
  return [
    { id: 'gb-table', center: { x, z }, length: length + 0.2, thickness: w + 0.2, rotationY: 0 },
    // 의자는 테이블을 둘러싼 띠로 한꺼번에 (의자 뒤 다가가는 자리는 띠 밖)
    { id: 'gb-chairs-n', center: { x, z: z - w / 2 - CHAIR.gap }, length: length, thickness: 0.6, rotationY: 0 },
    { id: 'gb-chairs-s', center: { x, z: z + w / 2 + CHAIR.gap }, length: length, thickness: 0.6, rotationY: 0 },
    { id: 'gb-chair-w', center: { x: x - length / 2 - CHAIR.gap, z }, length: 0.6, thickness: 0.6, rotationY: 0 },
    { id: 'gb-chair-e', center: { x: x + length / 2 + CHAIR.gap, z }, length: 0.6, thickness: 0.6, rotationY: 0 },
    ...BENCHES.map((bench, index) => ({
      id: `gb-bench-${index + 1}`,
      center: { x: bench.x, z: bench.z },
      length: BENCH.length,
      thickness: BENCH.depth,
      // 벤치 길이 방향 = 벤치를 돌린 각도
      rotationY: bench.face,
    })),
    ...LAMPS.map((lamp, index) => ({ id: `gb-lamp-${index + 1}`, center: lamp, length: 0.5, thickness: 0.5, rotationY: 0 })),
  ]
}

/** 카펫 한 조각: 엇갈려 줄지은 작은 고리 + 보풀 점 (조각 끝이 이어지도록 가장자리도 같은 간격) */
function drawLoopCarpet(g: CanvasRenderingContext2D, size: number, baseColor: string): void {
  const base = new Color(baseColor)
  const shade = (lightness: number): string => `#${base.clone().offsetHSL(0, 0, lightness).getHexString()}`
  let seed = 23
  const random = (): number => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const loops = Array.from({ length: 6 }, (_, i) => shade(-0.045 - i * 0.012))
  const highlight = shade(0.045)
  const fuzz = Array.from({ length: 8 }, (_, i) => shade((i / 7 - 0.5) * 0.12))
  g.fillStyle = baseColor
  g.fillRect(0, 0, size, size)
  const step = 8
  for (let y = 0; y < size; y += step) {
    for (let x = (y / step) % 2 ? step / 2 : 0; x < size + step; x += step) {
      g.fillStyle = loops[Math.floor(random() * loops.length)]
      g.beginPath()
      g.ellipse(x, y + step / 2, 3.3, 2.5, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = highlight
      g.fillRect(x - 1, y + 2, 2, 1)
    }
  }
  for (let i = 0; i < 2500; i += 1) {
    g.fillStyle = fuzz[Math.floor(random() * fuzz.length)]
    g.fillRect(random() * size, random() * size, 1.5, 1.5)
  }
}
