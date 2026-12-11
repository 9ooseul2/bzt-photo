import { CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three'
import { resolveWallConfig } from '../createNavigationLayout.ts'
import type { ArtworkSide, ExhibitionRoomConfig, WallConfig } from '../types.ts'

/**
 * 작업용 벽 이름표 (개발 화면에서만, 주소 끝에 ?walls 를 붙였을 때).
 * 벽 면마다 "4-가벽1 북쪽면" 같은 이름과 m 눈금(보는 사람 기준 왼쪽 끝이 0)을 붙여서,
 * "이 글은 4-북벽 6~9m에" 처럼 위치를 말할 수 있게 한다. 실제 사이트에는 나오지 않는다.
 */

export interface WallFace {
  /** 화면과 시트에 쓰는 이름, 예: '4-북벽', '4-가벽1 남쪽면' */
  name: string
  wallId: string
  side: ArtworkSide
  length: number
  /** 보는 사람 기준 왼쪽 끝 · 오른쪽 끝 (평면도 좌표) */
  left: { x: number; z: number }
  right: { x: number; z: number }
  /** 벽 면이 바라보는 방향 (평면도 좌표) */
  normal: { x: number; z: number }
}

const DIRECTION_NAMES = { north: '북', south: '남', east: '동', west: '서' } as const

function directionOf(normal: { x: number; z: number }): keyof typeof DIRECTION_NAMES {
  if (Math.abs(normal.x) > Math.abs(normal.z)) return normal.x > 0 ? 'east' : 'west'
  return normal.z > 0 ? 'south' : 'north'
}

/** 한 벽 면의 양 끝과 방향 */
function describeFace(wall: WallConfig, side: ArtworkSide, length: number): Omit<WallFace, 'name' | 'wallId' | 'side'> {
  const cos = Math.cos(wall.rotationY)
  const sin = Math.sin(wall.rotationY)
  // 벽의 +x 방향과 앞면(front) 방향을 평면도 좌표로
  const along = { x: cos, z: -sin }
  const frontNormal = { x: sin, z: cos }
  const normal = side === 'front' ? frontNormal : { x: -frontNormal.x, z: -frontNormal.z }
  // 앞면은 +x 쪽이 보는 사람의 오른쪽, 뒷면은 반대
  const sign = side === 'front' ? 1 : -1
  const half = length / 2
  return {
    length,
    left: { x: wall.position.x - along.x * half * sign, z: wall.position.z - along.z * half * sign },
    right: { x: wall.position.x + along.x * half * sign, z: wall.position.z + along.z * half * sign },
    normal,
  }
}

/** 방의 모든 벽 면 목록: 바깥 벽은 안쪽 면만, 가벽은 양면 */
export function listWallFaces(room: ExhibitionRoomConfig, roomNumber: string): WallFace[] {
  const faces: WallFace[] = []
  const exterior = room.exteriorWalls.map((wall) => {
    const resolved = resolveWallConfig(wall, room)
    const front = describeFace(wall, 'front', resolved.length)
    // 방 가운데(0, 0)를 향하는 면이 안쪽
    const toCenter = -(wall.position.x * front.normal.x + wall.position.z * front.normal.z)
    const side: ArtworkSide = toCenter >= 0 ? 'front' : 'back'
    return { wall, side, face: describeFace(wall, side, resolved.length) }
  })
  for (const { wall, side, face } of exterior) {
    const direction = directionOf({ x: -face.normal.x, z: -face.normal.z })
    const sameDirection = exterior.filter((other) => directionOf({ x: -other.face.normal.x, z: -other.face.normal.z }) === direction)
    let name = `${roomNumber}-${DIRECTION_NAMES[direction]}벽`
    if (sameDirection.length > 1) {
      // 한 방향에 벽이 둘 이상이면 (입구로 나뉜 벽) 서쪽/동쪽 또는 북쪽/남쪽을 붙인다
      const horizontal = direction === 'north' || direction === 'south'
      const mine = horizontal ? wall.position.x : wall.position.z
      const others = sameDirection.map((other) => (horizontal ? other.wall.position.x : other.wall.position.z))
      const isLow = mine === Math.min(...others)
      name += horizontal ? (isLow ? '(서)' : '(동)') : (isLow ? '(북)' : '(남)')
    }
    faces.push({ name, wallId: wall.id, side, ...face })
  }
  room.partitions.forEach((wall, index) => {
    const resolved = resolveWallConfig(wall, room)
    for (const side of ['front', 'back'] as const) {
      const face = describeFace(wall, side, resolved.length)
      faces.push({
        name: `${roomNumber}-가벽${index + 1} ${DIRECTION_NAMES[directionOf(face.normal)]}쪽면`,
        wallId: wall.id,
        side,
        ...face,
      })
    }
  })
  return faces
}

/** 사진과 겹치지 않게 바닥 가까이 (사진은 0.9m 위부터) */
const NAME_HEIGHT = 0.62
const RULER_HEIGHT = 0.2
const RULER_STRIP = 0.34
/** 긴 벽은 이름표를 이 간격마다 반복 */
const NAME_REPEAT = 8
const PIXELS_PER_METER = 120

/** 3D 이름표 + 눈금 */
export function createWallLabels(room: ExhibitionRoomConfig, roomNumber: string): Group {
  const group = new Group()
  group.name = 'debug-wall-labels'
  for (const face of listWallFaces(room, roomNumber)) {
    const thickness = room.wallThickness
    const center = new Vector3((face.left.x + face.right.x) / 2, 0, (face.left.z + face.right.z) / 2)
    const offset = thickness / 2 + 0.035
    const facing = Math.atan2(face.normal.x, face.normal.z)

    const ruler = new Mesh(new PlaneGeometry(face.length, RULER_STRIP), new MeshBasicMaterial({ map: drawRuler(face.length), transparent: true, side: DoubleSide }))
    ruler.position.set(center.x + face.normal.x * offset, RULER_HEIGHT, center.z + face.normal.z * offset)
    ruler.rotation.y = facing
    group.add(ruler)

    const label = drawName(face.name, face.length)
    const material = new MeshBasicMaterial({ map: label.texture, transparent: true, side: DoubleSide })
    const geometry = new PlaneGeometry(label.width, label.width * 0.156)
    const count = Math.max(1, Math.round(face.length / NAME_REPEAT))
    for (let index = 0; index < count; index += 1) {
      const t = (index + 0.5) / count
      const plate = new Mesh(geometry, material)
      plate.position.set(
        face.left.x + (face.right.x - face.left.x) * t + face.normal.x * offset,
        NAME_HEIGHT,
        face.left.z + (face.right.z - face.left.z) * t + face.normal.z * offset,
      )
      plate.rotation.y = facing
      group.add(plate)
    }
  }
  return group
}

function drawRuler(length: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(4096, Math.ceil(length * PIXELS_PER_METER))
  canvas.height = 52
  const scale = canvas.width / length
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = 'rgba(20, 20, 20, 0.78)'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#ffe14d'
    context.strokeStyle = '#ffe14d'
    context.font = '700 26px system-ui, sans-serif'
    context.textBaseline = 'middle'
    for (let meter = 0; meter <= Math.floor(length); meter += 1) {
      const x = meter * scale
      context.lineWidth = 3
      context.beginPath()
      context.moveTo(x, 0)
      context.lineTo(x, meter % 5 === 0 ? 26 : 16)
      context.stroke()
      context.textAlign = meter === 0 ? 'left' : 'center'
      if (x < canvas.width - 10) context.fillText(String(meter), meter === 0 ? 4 : x, 38)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function drawName(name: string, faceLength: number): { texture: CanvasTexture; width: number } {
  const text = `${name} (${faceLength.toFixed(1)}m)`
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 160
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = '#1d6b45'
    context.beginPath()
    context.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 28)
    context.fill()
    context.fillStyle = '#ffffff'
    context.font = '700 76px system-ui, "Noto Sans KR", sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, canvas.width / 2, canvas.height / 2 + 4)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { texture, width: Math.min(3.2, Math.max(1.2, faceLength * 0.8)) }
}
