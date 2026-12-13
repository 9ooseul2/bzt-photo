import { CanvasTexture, Color, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three'
import type { RoomAppearanceConfig } from '../../rooms/types.ts'
import type { ExhibitionRoomConfig } from './types.ts'

/** 카펫 무늬 한 장이 덮는 바닥 크기(m). 무늬가 이 간격으로 반복된다. */
const CARPET_TILE_METERS = 2.8
/** 카펫 무늬 그림 크기(px). 휴대폰 메모리를 생각해 1024로 둔다. */
const CARPET_TEXTURE_SIZE = 1024

/** 같은 색 카펫은 한 번만 만들어 두고 같은 파트의 두 관이 함께 쓴다. */
const carpetCanvasCache = new Map<string, HTMLCanvasElement>()

/** Render object for the separately managed room floor. */
export class ExhibitionFloor {
  readonly mesh: Mesh<PlaneGeometry, MeshStandardMaterial>

  constructor(config: ExhibitionRoomConfig, appearance?: RoomAppearanceConfig) {
    const geometry = new PlaneGeometry(config.dimensions.width, config.dimensions.depth)
    const color = appearance?.floorColor ?? config.floor.color
    const material = appearance?.floorTexture === 'loop'
      ? createLoopCarpetMaterial(color, config.dimensions.width, config.dimensions.depth)
      : new MeshStandardMaterial({
          color,
          roughness: appearance?.floorRoughness ?? 0.95,
          metalness: 0,
        })

    this.mesh = new Mesh(geometry, material)
    this.mesh.name = config.floor.id
    this.mesh.rotation.x = -Math.PI / 2
    this.mesh.receiveShadow = true
    this.mesh.userData.navigationSurface = true
  }
}

/**
 * 루프 카펫: 작은 고리가 줄지어 있는 직조 결 + 은은한 얼룩 + 보풀.
 * 같은 그림을 색(map)과 요철(bumpMap)에 함께 써서 가까이서 보면 결이 살짝 도드라진다.
 */
function createLoopCarpetMaterial(baseColor: string, width: number, depth: number): MeshStandardMaterial {
  const map = new CanvasTexture(getLoopCarpetCanvas(baseColor))
  map.colorSpace = SRGBColorSpace
  map.wrapS = RepeatWrapping
  map.wrapT = RepeatWrapping
  map.repeat.set(width / CARPET_TILE_METERS, depth / CARPET_TILE_METERS)
  map.anisotropy = 8
  return new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: 1, metalness: 0 })
}

function getLoopCarpetCanvas(baseColor: string): HTMLCanvasElement {
  const cached = carpetCanvasCache.get(baseColor)
  if (cached) return cached

  const size = CARPET_TEXTURE_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return canvas

  // 매번 같은 무늬가 나오도록 고정된 난수
  let seed = 11
  const random = (): number => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const base = new Color(baseColor)
  const shade = (lightness: number): string => `#${base.clone().offsetHSL(0, 0, lightness).getHexString()}`

  context.fillStyle = baseColor
  context.fillRect(0, 0, size, size)

  // 1) 큰 얼룩: 빛과 밟힘에 따라 결이 눕는 느낌
  for (let index = 0; index < 70; index += 1) {
    const x = random() * size
    const y = random() * size
    const radius = 60 + random() * 160
    const tone = shade((random() - 0.5) * 0.08)
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, `${tone}66`)
    gradient.addColorStop(1, `${tone}00`)
    context.fillStyle = gradient
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  // 색 계산을 수십만 번 하지 않도록 쓸 색을 미리 몇 단계로 만들어 둔다 (휴대폰 속도)
  const loopShades = Array.from({ length: 8 }, (_, index) => shade(-0.05 - (index / 7) * 0.05))
  const loopHighlight = shade(0.03)
  const fuzzShades = Array.from({ length: 12 }, (_, index) => `${shade((index / 11 - 0.55) * 0.14)}bb`)
  const pick = (shades: readonly string[]): string => shades[Math.floor(random() * shades.length)]

  // 2) 루프: 작은 고리가 엇갈려 줄지은 결
  for (let y = 0; y < size; y += 8) {
    for (let x = (y / 8) % 2 ? 4 : 0; x < size; x += 8) {
      context.fillStyle = pick(loopShades)
      context.beginPath()
      context.ellipse(x + 4, y + 4, 3.2, 2.4, 0, 0, Math.PI * 2)
      context.fill()
      context.fillStyle = loopHighlight
      context.fillRect(x + 3, y + 2, 2, 1)
    }
  }

  // 3) 보풀: 아주 작은 밝고 어두운 점
  for (let index = 0; index < 140000; index += 1) {
    context.fillStyle = pick(fuzzShades)
    context.fillRect(random() * size, random() * size, 1.8, 1.8)
  }

  carpetCanvasCache.set(baseColor, canvas)
  return canvas
}
