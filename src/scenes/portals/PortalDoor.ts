import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Texture,
} from 'three'
import {
  PORTAL_HEIGHT,
  PORTAL_BASE_OPACITY,
  PORTAL_PULSE_AMPLITUDE,
  PORTAL_PULSE_PERIOD,
  PORTAL_WIDTH,
} from './portalConfig.ts'
import type { PortalConfig } from './types.ts'

interface PortalVisual {
  group: Group
  portalMaterial: MeshBasicMaterial
}

/** A calm procedural stand-in that can later be replaced by a single GLB door. */
export class PortalDoor {
  readonly group: Group
  private readonly portalMaterial: MeshBasicMaterial

  constructor(config: PortalConfig) {
    const visual = createPortalVisual(config)
    this.group = visual.group
    this.portalMaterial = visual.portalMaterial
  }

  update(elapsedSeconds: number): void {
    this.portalMaterial.opacity = PORTAL_BASE_OPACITY + Math.sin((elapsedSeconds / PORTAL_PULSE_PERIOD) * Math.PI * 2) * PORTAL_PULSE_AMPLITUDE
  }

  dispose(): void {
    const geometries = new Set<BufferGeometryLike>()
    const materials = new Set<MeshBasicMaterial>()
    const textures = new Set<Texture>()
    this.group.traverse((object) => {
      if (!(object instanceof Mesh)) return
      geometries.add(object.geometry)
      const objectMaterials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of objectMaterials) {
        const textured = material as MeshBasicMaterial
        if (textured.map) textures.add(textured.map)
        materials.add(material as MeshBasicMaterial)
      }
    })
    for (const geometry of geometries) geometry.dispose()
    for (const material of materials) material.dispose()
    for (const texture of textures) texture.dispose()
    this.group.clear()
  }
}

type BufferGeometryLike = PlaneGeometry

/** Keeps every primitive used by the temporary portal exterior in one replaceable function. */
export function createPortalVisual(config: PortalConfig): PortalVisual {
  const group = new Group()
  group.name = `portal:${config.id}`
  group.userData.portalId = config.id

  // 12-15: 아치형 문틀을 없애고 마술쇼 동굴 입구와 같은 크기의 직사각형 문으로 (벽에서 튀어나오지 않게)
  const portalTexture = createPortalTexture()
  // 문 안쪽은 검정: 다른 공간으로 넘어가는 입구라는 표시 (벽이 비치지 않게 불투명)
  const portalMaterial = new MeshBasicMaterial({
    map: portalTexture,
    transparent: false,
    opacity: PORTAL_BASE_OPACITY,
  })
  const portalSurface = new Mesh(new PlaneGeometry(PORTAL_WIDTH, PORTAL_HEIGHT), portalMaterial)
  portalSurface.name = `${config.id}:light`
  portalSurface.position.set(0, PORTAL_HEIGHT / 2, 0.006)
  portalSurface.renderOrder = 1

  // 문 안 검은 면에 가는 곳 이름 (움직이지 않음): '2관 · 한 사람' → 크게 '2관', 아래 작게 '한 사람'
  // 12-13: 예전 문 위에 떠 있던 이름표는 없앰 (문 안 이름으로 대신)
  const { mesh: inside, texture: insideTexture } = createInsideName(config.label)
  inside.name = `${config.id}:inside-name`
  inside.position.set(0, INSIDE_NAME_CENTER, 0.012)
  inside.renderOrder = 2

  group.add(portalSurface, inside)
  // Retained through materials, but naming the texture keeps resource ownership clear to future GLB work.
  group.userData.portalTextures = [portalTexture, insideTexture]
  return { group, portalMaterial }
}

function createPortalTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1400
  const context = canvas.getContext('2d')
  if (context) {
    // 가운데가 아주 조금 밝은 검정: 안쪽으로 깊이 이어지는 통로처럼 보이게
    const gradient = context.createRadialGradient(512, 900, 60, 512, 760, 760)
    gradient.addColorStop(0, '#1c1c1e')
    gradient.addColorStop(0.55, '#0b0b0c')
    gradient.addColorStop(1, '#000000')
    context.fillStyle = gradient
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** 문 안 이름의 가운데 높이(m) */
const INSIDE_NAME_CENTER = 1.6

/** 문 안 검은 면에 쓰는 이름: '·' 앞은 크게(관 번호), 뒤는 작게(관 이름). '·'가 없으면 한 줄 */
function createInsideName(label: string): { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; texture: CanvasTexture } {
  const [main, sub] = label.split('·').map((part) => part.trim())
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 600
  const context = canvas.getContext('2d')
  if (context) {
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillStyle = '#f4efe6'
    context.shadowColor = 'rgba(255, 228, 190, 0.45)'
    context.shadowBlur = 24
    const font = 'Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", sans-serif'
    if (sub) {
      context.font = `700 230px ${font}`
      context.fillText(main, canvas.width / 2, 230)
      context.font = `500 104px ${font}`
      context.fillText(sub, canvas.width / 2, 455)
    } else {
      context.font = `600 120px ${font}`
      context.fillText(main, canvas.width / 2, canvas.height / 2, canvas.width - 80)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const width = PORTAL_WIDTH * 0.8
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  return { mesh: new Mesh(new PlaneGeometry(width, width * (canvas.height / canvas.width)), material), texture }
}
