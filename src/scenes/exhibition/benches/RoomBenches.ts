import { BoxGeometry, Group, Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three'
import type { AdditionalNavigationObstacle } from '../createNavigationLayout.ts'
import type { CinemaSeat } from '../cinema/CinemaHall.ts'

/**
 * 전시실 벤치 (앉아서 벽 글을 천천히 읽는 자리). 4관 광장 가운데에 쓴다.
 * 영상관 소파와 같은 방식: 누르면(또는 Space) 앞까지 걸어가 앉고, 앉으면 캐릭터와 카메라가 lookAt 쪽을 본다.
 */
export interface BenchConfig {
  id: string
  /** 벤치 가운데 (평면도 좌표) */
  x: number
  z: number
  /** 앉았을 때 바라볼 곳 (평면도 좌표, 보통 글이 있는 벽 가운데). 벤치도 이쪽을 향해 놓인다 */
  lookAt: { x: number; z: number }
}

/** 앉는 자리 하나 + 앉았을 때 바라볼 곳 */
export interface BenchSeat extends CinemaSeat {
  lookAt: { x: number; z: number }
}

/** 길이 2.4m · 깊이 0.5m · 앉는 높이 0.44m (방명록 벤치와 같은 크기). 전시실은 혼자 보는 곳이라 한 자리(가운데): 벤치 어디를 눌러도 가운데에 앉는다 */
const BENCH = { length: 2.4, depth: 0.5, seatHeight: 0.44, seatsPerBench: 1 }
/** 벤치 앞 이만큼에 서서 앉는다 (m) */
const APPROACH = 0.75
/** 밝은 나무 상판 + 짙은 다리 */
const WOOD = '#c9a274'
const LEG = '#2b2b2b'

/** 벤치가 바라보는 각도: 앞(+z)이 lookAt 쪽이 되도록 */
function facingAngle(bench: BenchConfig): number {
  return Math.atan2(bench.lookAt.x - bench.x, bench.lookAt.z - bench.z)
}

export class RoomBenches {
  readonly group = new Group()
  readonly seats: BenchSeat[] = []
  private readonly disposables: { dispose(): void }[] = []
  private readonly hitMaterial = new MeshStandardMaterial({ visible: false })

  constructor(benches: readonly BenchConfig[]) {
    this.group.name = 'room-benches'
    this.disposables.push(this.hitMaterial)
    const wood = new MeshStandardMaterial({ color: WOOD, roughness: 0.7, metalness: 0 })
    const leg = new MeshStandardMaterial({ color: LEG, roughness: 0.55, metalness: 0.2 })
    this.disposables.push(wood, leg)
    for (const bench of benches) this.buildBench(bench, wood, leg)
  }

  /** 누른 물체가 벤치 자리면 그 자리 */
  getSeatFromObject(object: Object3D): BenchSeat | undefined {
    let current: Object3D | null = object
    while (current) {
      const id = current.userData.roomSeatId as string | undefined
      if (id) return this.seats.find((seat) => seat.id === id)
      current = current.parent
    }
    return undefined
  }

  dispose(): void {
    this.group.removeFromParent()
    for (const item of this.disposables) item.dispose()
  }

  private buildBench(config: BenchConfig, wood: Material, leg: Material): void {
    const face = facingAngle(config)
    const bench = new Group()
    bench.position.set(config.x, 0, config.z)
    bench.rotation.y = face
    this.group.add(bench)
    const { length, depth, seatHeight } = BENCH
    // 상판 (두께 6cm) + 양끝 다리 판
    this.box(length, 0.06, depth, wood, 0, seatHeight - 0.03, 0, bench, true)
    for (const side of [-1, 1]) this.box(0.06, seatHeight - 0.06, depth - 0.08, leg, side * (length / 2 - 0.14), (seatHeight - 0.06) / 2, 0, bench, true)

    // 앉는 자리: 벤치 길이 방향으로 나눈 칸 (지금은 한 칸 = 벤치 전체)
    const along = { x: Math.cos(face), z: -Math.sin(face) }
    const front = { x: Math.sin(face), z: Math.cos(face) }
    const step = length / BENCH.seatsPerBench
    for (let k = 0; k < BENCH.seatsPerBench; k++) {
      const offset = -length / 2 + step * (k + 0.5)
      const x = config.x + along.x * offset
      const z = config.z + along.z * offset
      const object = new Group()
      object.position.set(x, 0, z)
      object.rotation.y = face
      const geometry = new BoxGeometry(step - 0.04, 0.8, depth)
      this.disposables.push(geometry)
      const hit = new Mesh(geometry, this.hitMaterial)
      hit.position.y = 0.4
      object.add(hit)
      const id = BENCH.seatsPerBench === 1 ? config.id : `${config.id}-${k + 1}`
      object.userData.roomSeatId = id
      this.group.add(object)
      // 자리마다 바라보는 곳은 벽 글 쪽으로 같은 방향 (나란히 앉은 느낌)
      this.seats.push({
        id,
        position: { x, z },
        approachPoint: { x: x + front.x * APPROACH, z: z + front.z * APPROACH },
        seatTop: seatHeight,
        object,
        lookAt: { x: x + front.x * 10, z: z + front.z * 10 },
      })
    }
  }

  private box(w: number, h: number, d: number, material: Material, x: number, y: number, z: number, parent: Group, shadow: boolean): void {
    const geometry = new BoxGeometry(w, h, d)
    this.disposables.push(geometry)
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
  }
}

/** 벤치 자리는 걸어서 지나가지 못하게 (캐릭터가 벤치를 뚫고 지나가지 않도록) */
export function getBenchNavigationObstacles(benches: readonly BenchConfig[]): AdditionalNavigationObstacle[] {
  return benches.map((bench) => ({
    id: `bench-${bench.id}`,
    center: { x: bench.x, z: bench.z },
    length: BENCH.length,
    thickness: BENCH.depth,
    rotationY: facingAngle(bench),
  }))
}
