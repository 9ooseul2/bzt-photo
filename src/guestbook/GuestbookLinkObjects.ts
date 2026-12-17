import {
  AdditiveBlending,
  BackSide,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  PlaneGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TextureLoader,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
  Vector3,
} from 'three'
import { GUESTBOOK_INSTAGRAM_LINKS, type InstagramLink } from '../config/externalLinks.ts'
import beeeezitPictureUrl from '../assets/guestbook/insta-beeeezit.png'
import nonOrdinaryLibraryPictureUrl from '../assets/guestbook/insta-non-ordinary-library.png'

/*
 * 방명록 방 가운데 대리석 테이블 위에 떠 있는 투명한 구슬 두 개 (12-17).
 * 구슬 안에 그 계정의 인스타그램 프로필 사진이 들어 있고, 누르면 그 계정으로 가는 안내 카드가 뜬다 (App → GiftShopCard).
 *   - 비서재 @non.ordinary.library = 책 읽는 개구리 사진
 *   - 팀 @beeeezit = 파란 바탕 「비지트 beeeezit」 로고
 * 프로필 사진은 둥글게 잘라 src/assets/guestbook/ 에 둠 (256px). 사진은 늘 보는 사람 쪽을 바라본다.
 * 숫자만 바꿔서 자리 · 높이 · 크기를 옮길 수 있다 (테이블 가운데 = (0, 0), 윗면 높이 0.8m, 길이 3.8m는 x 방향).
 */
const TABLE_TOP_Y = 0.8
/** 구슬 가운데 높이 · 위아래로 떠오르는 폭(m) · 한 번 오르내리는 시간(초) */
const FLOAT = { y: 1.5, amplitude: 0.06, period: 3.2 }
/** 구슬 반지름 · 안의 사진 지름 (m) */
const SPHERE_RADIUS = 0.34
const PICTURE_SIZE = 0.48
/** 계정 이름 생각풍선: 폭(m) · 그림 크기(px) · 높이 (풍선 가운데, 구슬 가운데 위로) */
const LABEL_WIDTH = 1.35
const LABEL_CANVAS = { width: 1024, height: 300 }
const LABEL_OFFSET_Y = 0.6
const OBJECT_SPOTS: Readonly<Record<InstagramLink['id'], { x: number; z: number }>> = {
  'non-ordinary-library': { x: -0.85, z: 0 },
  beeeezit: { x: 0.85, z: 0 },
}
const PICTURES: Readonly<Record<InstagramLink['id'], string>> = {
  'non-ordinary-library': nonOrdinaryLibraryPictureUrl,
  beeeezit: beeeezitPictureUrl,
}
/** 휴대폰에서도 누르기 쉽게 구슬보다 조금 넉넉한 투명 공 */
const HIT_RADIUS = 0.44
const HOVER_SCALE = 1.12

/** 유리 구슬: 가운데는 거의 투명, 가장자리는 밝게(프레넬), 왼쪽 위에 반짝이는 빛 */
const GLASS_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`
const GLASS_FRAGMENT = /* glsl */ `
  uniform float uGlow;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec3 n = normalize(vNormal);
    float facing = clamp(dot(n, vViewDir), 0.0, 1.0);
    float rim = pow(1.0 - facing, 2.2);
    float highlight = pow(max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0), 70.0);
    float soft = pow(max(dot(n, normalize(vec3(0.5, -0.45, 0.75))), 0.0), 18.0) * 0.18;
    vec3 tint = vec3(0.86, 0.93, 1.0);
    float alpha = 0.05 + rim * (0.55 + uGlow * 0.25) + highlight * 0.9 + soft;
    vec3 color = mix(tint, vec3(1.0), highlight);
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`

interface LinkObject {
  link: InstagramLink
  /** 떠오르는 몸 (구슬 + 사진 + 글자) */
  floater: Group
  picture: Sprite
  glass: ShaderMaterial
  phase: number
  scale: number
  targetScale: number
}

export class GuestbookLinkObjects {
  readonly group = new Group()
  /** 누르기 판정용 투명 공들 (각 구슬 안에 들어 있음) */
  readonly targets: Mesh[] = []
  private readonly objects: LinkObject[] = []
  private readonly disposables: Array<BufferGeometry | Material | Texture> = []
  private hovered: InstagramLink | undefined

  constructor() {
    this.group.name = 'guestbook-link-objects'
    const loader = new TextureLoader()
    const sphereGeometry = this.keep(new SphereGeometry(SPHERE_RADIUS, 40, 28))
    const hitGeometry = this.keep(new SphereGeometry(HIT_RADIUS, 12, 8))
    const hitMaterial = this.keep(new MeshBasicMaterial({ visible: false }))
    GUESTBOOK_INSTAGRAM_LINKS.forEach((link, index) => {
      const spot = OBJECT_SPOTS[link.id]
      const root = new Group()
      root.position.set(spot.x, 0, spot.z)
      const floater = new Group()
      floater.position.y = FLOAT.y

      // 구슬 안 프로필 사진 (늘 보는 사람 쪽을 바라봄). 색이 바래지 않게 톤 매핑을 끔
      const texture = this.keep(loader.load(PICTURES[link.id]))
      texture.colorSpace = SRGBColorSpace
      const picture = new Sprite(this.keep(new SpriteMaterial({ map: texture, transparent: true, toneMapped: false })))
      picture.scale.set(PICTURE_SIZE, PICTURE_SIZE, 1)
      picture.renderOrder = 1

      // 유리 구슬: 사진 뒤 면은 은은하게, 앞 면은 반짝이게 (두 겹)
      const glass = this.keep(new ShaderMaterial({
        uniforms: { uGlow: { value: 0 } },
        vertexShader: GLASS_VERTEX,
        fragmentShader: GLASS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: NormalBlending,
      }))
      const front = new Mesh(sphereGeometry, glass)
      front.renderOrder = 3
      const backMaterial = this.keep(new MeshBasicMaterial({ color: '#dfeaf5', transparent: true, opacity: 0.08, depthWrite: false, side: BackSide }))
      const back = new Mesh(sphereGeometry, backMaterial)
      back.renderOrder = 0

      const label = this.buildLabel(`@${link.handle}`)
      label.position.y = LABEL_OFFSET_Y

      const hit = new Mesh(hitGeometry, hitMaterial)
      hit.userData.guestbookLinkId = link.id
      this.targets.push(hit)

      floater.add(back, picture, front, label, hit)
      root.add(floater, this.buildTableGlow())
      this.group.add(root)
      this.objects.push({ link, floater, picture, glass, phase: index * 1.7, scale: 1, targetScale: 1 })
    })
    // 글꼴이 늦게 오면 글자를 다시 그린다
    void document.fonts?.ready.then(() => {
      for (const object of this.objects) {
        const label = object.floater.children.find((child): child is Sprite => child instanceof Sprite && child !== object.picture)
        if (label) this.drawLabel(label, `@${object.link.handle}`)
      }
    })
  }

  /**
   * 키보드 안내용: 바닥에서 이 점까지 가까우면 「Enter 인스타그램」 (점 = 구슬 바로 아래, 월드 좌표).
   * 가장 가까운 구슬 하나와 그 안내 자리를 돌려준다.
   */
  findNearest(x: number, z: number, maxDistance: number): { link: InstagramLink; hintPoint: Vector3 } | undefined {
    let found: { link: InstagramLink; hintPoint: Vector3 } | undefined
    let best = maxDistance
    for (const object of this.objects) {
      const spot = OBJECT_SPOTS[object.link.id]
      const distance = Math.hypot(x - (this.group.position.x + spot.x), z - (this.group.position.z + spot.z))
      if (distance > best) continue
      best = distance
      found = {
        link: object.link,
        hintPoint: object.floater.getWorldPosition(new Vector3()).add(new Vector3(0, -(SPHERE_RADIUS + 0.2) * object.scale, 0)),
      }
    }
    return found
  }

  getLinkFromObject(object: Object3D | undefined): InstagramLink | undefined {
    let current: Object3D | null | undefined = object
    while (current) {
      const id = current.userData.guestbookLinkId as string | undefined
      if (id) return GUESTBOOK_INSTAGRAM_LINKS.find((link) => link.id === id)
      current = current.parent
    }
    return undefined
  }

  setHovered(link: InstagramLink | undefined): void {
    if (this.hovered?.id === link?.id) return
    this.hovered = link
    for (const object of this.objects) object.targetScale = object.link.id === link?.id ? HOVER_SCALE : 1
  }

  /** time = 초 */
  update(time: number, deltaSeconds: number): void {
    for (const object of this.objects) {
      const t = time + object.phase
      object.floater.position.y = FLOAT.y + Math.sin((t / FLOAT.period) * Math.PI * 2) * FLOAT.amplitude
      // 사진이 구슬 안에서 살짝 흔들림
      object.picture.material.rotation = Math.sin(t * 0.8) * 0.07
      object.scale += (object.targetScale - object.scale) * Math.min(1, deltaSeconds * 10)
      object.floater.scale.setScalar(object.scale)
      object.glass.uniforms.uGlow.value = (object.scale - 1) / (HOVER_SCALE - 1)
    }
  }

  dispose(): void {
    for (const item of this.disposables) item.dispose()
    this.disposables.length = 0
    this.group.removeFromParent()
  }

  // ── 계정 이름 글자 · 테이블 위 빛 ───────────────────────────
  private buildLabel(text: string): Sprite {
    const canvas = document.createElement('canvas')
    canvas.width = LABEL_CANVAS.width
    canvas.height = LABEL_CANVAS.height
    const texture = this.keep(new CanvasTexture(canvas))
    texture.colorSpace = SRGBColorSpace
    const material = this.keep(new SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }))
    const sprite = new Sprite(material)
    sprite.scale.set(LABEL_WIDTH, LABEL_WIDTH * (LABEL_CANVAS.height / LABEL_CANVAS.width), 1)
    sprite.renderOrder = 4
    this.drawLabel(sprite, text)
    return sprite
  }

  /**
   * 흰 생각풍선: 몽글몽글한 구름 몸통 + 아래로 작아지는 동그라미 셋(구슬 쪽).
   * 흰 벽 앞에서도 보이게 옅은 회색 테두리와 그림자를 둔다.
   */
  private drawLabel(sprite: Sprite, text: string): void {
    const texture = sprite.material.map as CanvasTexture
    const canvas = texture.image as HTMLCanvasElement
    const context = canvas.getContext('2d')!
    const { width, height } = canvas
    context.clearRect(0, 0, width, height)
    context.font = `600 60px 'Gothic A1', 'Apple SD Gothic Neo', sans-serif`
    const textWidth = Math.min(context.measureText(text).width, width - 200)

    // 몸통 크기 (글자에 맞춤)
    const bodyH = 150
    const bodyW = textWidth + 120
    const left = (width - bodyW) / 2
    const top = 24
    const bump = bodyH * 0.36
    const circles: Array<[number, number, number]> = []
    const count = Math.max(3, Math.round(bodyW / (bump * 1.5)))
    for (let index = 0; index <= count; index += 1) {
      const x = left + (bodyW * index) / count
      const wobble = index % 2 === 0 ? 1 : 0.86
      circles.push([x, top + bump * 0.9, bump * wobble])
      circles.push([x + bodyW / count / 2, top + bodyH - bump * 0.9, bump * (index % 2 === 0 ? 0.88 : 1)])
    }
    circles.push([left, top + bodyH / 2, bump * 1.05], [left + bodyW, top + bodyH / 2, bump * 1.05])
    // 꼬리 동그라미 (가운데 아래로, 점점 작게)
    const tail: Array<[number, number, number]> = [
      [width / 2 - 6, top + bodyH + 44, 24],
      [width / 2 + 10, top + bodyH + 88, 15],
      [width / 2 + 20, top + bodyH + 118, 9],
    ]
    const paint = (grow: number) => {
      context.beginPath()
      context.roundRect(left - grow, top + bump * 0.5 - grow, bodyW + grow * 2, bodyH - bump + grow * 2, 20)
      for (const [x, y, r] of [...circles, ...tail]) {
        context.moveTo(x + r + grow, y)
        context.arc(x, y, r + grow, 0, Math.PI * 2)
      }
      context.fill()
    }
    // 그림자 + 테두리 → 흰 몸통
    context.save()
    context.shadowColor = 'rgba(0, 0, 0, 0.18)'
    context.shadowBlur = 14
    context.shadowOffsetY = 4
    context.fillStyle = 'rgba(150, 150, 150, 0.9)'
    paint(3)
    context.restore()
    context.fillStyle = '#ffffff'
    paint(0)

    context.fillStyle = '#1f1f22'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, width / 2, top + bodyH / 2 + 3, width - 200)
    texture.needsUpdate = true
  }

  /** 구슬 아래 테이블에 은은한 빛 (떠 있는 느낌) */
  private buildTableGlow(): Mesh {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(255, 244, 220, 0.5)')
    gradient.addColorStop(1, 'rgba(255, 244, 220, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
    const texture = this.keep(new CanvasTexture(canvas))
    const glow = new Mesh(this.keep(new PlaneGeometry(0.95, 0.95)), this.keep(new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending: AdditiveBlending })))
    glow.rotation.x = -Math.PI / 2
    glow.position.y = TABLE_TOP_Y + 0.002
    return glow
  }

  private keep<T extends BufferGeometry | Material | Texture>(item: T): T {
    this.disposables.push(item)
    return item
  }
}
