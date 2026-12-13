import type { Material, Object3D } from 'three'

/** 카메라가 이 거리(m)보다 가까워지면 캐릭터가 흐려지기 시작한다. */
const FADE_START_DISTANCE = 2.0
/** 이 거리(m) 이하에서는 가장 흐린 상태가 된다. */
const FADE_END_DISTANCE = 0.9
/** 가장 흐릴 때의 불투명도 (0 = 완전히 투명, 1 = 그대로) */
const MINIMUM_OPACITY = 0.22

interface MaterialOriginal {
  opacity: number
  transparent: boolean
  depthWrite: boolean
}

/**
 * 좁은 곳에서 벽 때문에 카메라가 캐릭터 바로 뒤로 당겨지면, 캐릭터(이름표 포함)를 반투명하게 만들어
 * 앞의 전시장이 비쳐 보이게 한다. 다시 멀어지면 원래대로 돌아온다.
 */
export class CloseCameraFade {
  private readonly originals = new Map<Material, MaterialOriginal>()
  private appliedOpacity = 1

  private readonly root: Object3D

  constructor(root: Object3D) {
    this.root = root
  }

  /** 매 프레임 카메라와 캐릭터 사이 거리(m)를 넘겨준다. */
  update(cameraDistance: number): void {
    const progress = (cameraDistance - FADE_END_DISTANCE) / (FADE_START_DISTANCE - FADE_END_DISTANCE)
    const opacity = MINIMUM_OPACITY + (1 - MINIMUM_OPACITY) * Math.min(1, Math.max(0, progress))
    if (opacity >= 0.999) {
      this.reset()
      return
    }
    this.apply(opacity)
  }

  /** 즉시 원래 모습으로 되돌린다 (인증샷을 찍기 직전 등). */
  reset(): void {
    if (this.appliedOpacity >= 1) return
    this.originals.forEach((original, material) => {
      material.opacity = original.opacity
      material.transparent = original.transparent
      material.depthWrite = original.depthWrite
    })
    this.originals.clear()
    this.appliedOpacity = 1
  }

  private apply(opacity: number): void {
    // 꾸미기 등으로 재질이 바뀌어도 따라가도록 매번 훑는다 (캐릭터 부품 수가 적어 부담이 거의 없다)
    this.root.traverse((object) => {
      const material = (object as { material?: Material | Material[] }).material
      if (!material) return
      for (const item of Array.isArray(material) ? material : [material]) {
        let original = this.originals.get(item)
        if (!original) {
          original = { opacity: item.opacity, transparent: item.transparent, depthWrite: item.depthWrite }
          this.originals.set(item, original)
        }
        item.transparent = true
        item.opacity = original.opacity * opacity
        item.depthWrite = false
      }
    })
    this.appliedOpacity = opacity
  }
}
