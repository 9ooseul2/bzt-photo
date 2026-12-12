import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * 바닥 안내 표시 한 곳: (x, z)에서 toward 쪽을 가리키는 검정 '>' 두 개.
 * 길이 꺾여서 헷갈리는 곳에만 둔다.
 */
export interface FloorMarkSpot {
  x: number
  z: number
  toward: { x: number; z: number }
}

/** '>' 하나의 크기(m)와 두 개 사이 간격(m) */
const MARK_SIZE = 0.7
const MARK_STEP = 0.55
const MARK_COLOR = '#111111'

/** 끝이 둥근 굵은 '>' (캔버스 위쪽을 가리키게 그림) */
function drawChevron(g: CanvasRenderingContext2D, n: number): void {
  g.strokeStyle = MARK_COLOR
  g.lineWidth = n * 0.16
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(n * 0.2, n * 0.72)
  g.lineTo(n * 0.5, n * 0.38)
  g.lineTo(n * 0.8, n * 0.72)
  g.stroke()
}

/** 한 방의 바닥 표시 전체. 모든 '>'를 한 덩어리로 합쳐 한 번에 그린다 (휴대폰 부담 최소) */
export class FloorMarks {
  readonly group = new Group()
  private readonly disposables: Array<{ dispose(): void }> = []

  constructor(spots: readonly FloorMarkSpot[]) {
    this.group.name = 'floor-marks'
    if (spots.length === 0) return

    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const context = canvas.getContext('2d')
    if (context) drawChevron(context, 256)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8

    const pieces: BufferGeometry[] = []
    for (const spot of spots) {
      const angle = Math.atan2(spot.toward.x - spot.x, spot.toward.z - spot.z)
      const forwardX = Math.sin(angle)
      const forwardZ = Math.cos(angle)
      for (const step of [0, MARK_STEP]) {
        const piece = new PlaneGeometry(MARK_SIZE, MARK_SIZE).rotateX(-Math.PI / 2).rotateY(angle + Math.PI)
        piece.translate(spot.x + forwardX * step, 0.006, spot.z + forwardZ * step)
        pieces.push(piece)
      }
    }
    const geometry = mergeGeometries(pieces)
    for (const piece of pieces) piece.dispose()
    const material = new MeshStandardMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.3,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
    const mesh = new Mesh(geometry, material)
    mesh.receiveShadow = true
    // 바닥 클릭(이동)을 가로막지 않게 클릭 검사에서 뺀다
    mesh.raycast = () => {}
    this.group.add(mesh)
    this.disposables.push(texture, geometry, material)
  }

  dispose(): void {
    this.group.removeFromParent()
    for (const item of this.disposables) item.dispose()
  }
}
