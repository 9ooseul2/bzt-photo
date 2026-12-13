import type { ArtworkConfig } from '../scenes/exhibition/artworks/types.ts'
import { publicAsset } from '../config/publicAsset.ts'
import type { ReadingText } from '../scenes/exhibition/wallTexts.ts'

/** 확대 화면에서 넘겨 보는 한 장: 사진 또는 벽 글 */
export type ViewerItem = ArtworkConfig | ReadingText

const isText = (item: ViewerItem | undefined): item is ReadingText => item !== undefined && 'kind' in item && item.kind === 'text'

/** 이만큼 옆으로 밀면 다음/이전 사진 (px) */
const SWIPE_DISTANCE = 50
const MAX_ZOOM = 4

/**
 * 사진 확대 화면 (4관 개편 확정안).
 * 전시장이 뒤에 비쳐 보이는 반투명 초록 배경 위에 사진만 크게 보여 주고,
 * 같은 구역 사진끼리 ‹ › · 키보드 ←→ · 휴대폰 밀기로 넘긴다. 두 손가락 · 휠로 확대.
 * 제목 · 작가 · 설명 대신 사진 위 구역 이름 칩과 사진 아래 "3 / 35"만 둔다.
 * 구역에 벽 글이 있으면 묶음 맨 앞에 글 한 장(읽기 카드)이 들어간다. 휴대폰에서 벽 글이 작게 보여도 여기서 또렷이 읽는다.
 */
export class ArtworkViewer {
  private readonly host: HTMLElement
  private readonly stage: HTMLElement
  private readonly image: HTMLImageElement
  private readonly reading: HTMLElement
  private readonly photoButton: HTMLButtonElement
  private readonly message: HTMLElement
  private readonly chipZone: HTMLElement
  private readonly chipRoom: HTMLElement
  private readonly counter: HTMLElement
  private readonly prevButtons: HTMLButtonElement[]
  private readonly nextButtons: HTMLButtonElement[]
  private readonly closeButton: HTMLButtonElement
  private readonly onVisibilityChange: (isVisible: boolean) => void

  private items: readonly ViewerItem[] = []
  private index = 0
  private previouslyFocused: HTMLElement | undefined

  private zoom = 1
  private panX = 0
  private panY = 0
  /** 화면에 닿아 있는 손가락(포인터)들 */
  private readonly pointers = new Map<number, { x: number; y: number }>()
  private gestureStart: { x: number; y: number; time: number } | undefined
  private pinchStart: { distance: number; zoom: number } | undefined
  private lastTap = 0

  /** onPhoto를 넘기면 오른쪽 위에 📷 인증샷 버튼이 보인다 */
  constructor(host: HTMLElement, onVisibilityChange: (isVisible: boolean) => void, onPhoto?: (artwork: ArtworkConfig) => void) {
    this.host = host
    this.onVisibilityChange = onVisibilityChange
    this.host.innerHTML = `
      <div class="artwork-viewer__top">
        <button class="artwork-viewer__round artwork-viewer__photo" type="button" aria-label="이 사진과 인증샷 남기기" hidden>📷</button>
        <button class="artwork-viewer__round artwork-viewer__close" type="button" aria-label="사진 닫기">×</button>
      </div>
      <section class="artwork-viewer__body" role="dialog" aria-modal="true" aria-label="사진 크게 보기">
        <p class="artwork-viewer__chip"><strong></strong><span></span></p>
        <div class="artwork-viewer__stage">
          <img class="artwork-viewer__image" draggable="false" alt="">
          <article class="artwork-viewer__reading" tabindex="0" hidden></article>
          <p class="artwork-viewer__message" hidden>사진을 불러오지 못했습니다</p>
        </div>
        <div class="artwork-viewer__pager">
          <button class="artwork-viewer__round artwork-viewer__arrow artwork-viewer__arrow--prev artwork-viewer__arrow--inline" type="button" aria-label="이전 사진">‹</button>
          <p class="artwork-viewer__counter" aria-live="polite"></p>
          <button class="artwork-viewer__round artwork-viewer__arrow artwork-viewer__arrow--next artwork-viewer__arrow--inline" type="button" aria-label="다음 사진">›</button>
        </div>
      </section>
      <button class="artwork-viewer__round artwork-viewer__arrow artwork-viewer__arrow--prev artwork-viewer__arrow--side" type="button" aria-label="이전 사진">‹</button>
      <button class="artwork-viewer__round artwork-viewer__arrow artwork-viewer__arrow--next artwork-viewer__arrow--side" type="button" aria-label="다음 사진">›</button>
    `

    const query = <T extends Element>(selector: string): T => {
      const element = host.querySelector<T>(selector)
      if (!element) throw new Error(`Artwork viewer is missing ${selector}.`)
      return element
    }
    this.stage = query('.artwork-viewer__stage')
    this.image = query('.artwork-viewer__image')
    this.reading = query('.artwork-viewer__reading')
    this.message = query('.artwork-viewer__message')
    this.chipZone = query('.artwork-viewer__chip strong')
    this.chipRoom = query('.artwork-viewer__chip span')
    this.counter = query('.artwork-viewer__counter')
    this.closeButton = query('.artwork-viewer__close')
    this.prevButtons = [...host.querySelectorAll<HTMLButtonElement>('.artwork-viewer__arrow--prev')]
    this.nextButtons = [...host.querySelectorAll<HTMLButtonElement>('.artwork-viewer__arrow--next')]

    const photoButton = query<HTMLButtonElement>('.artwork-viewer__photo')
    this.photoButton = photoButton
    if (onPhoto) {
      photoButton.hidden = false
      photoButton.addEventListener('click', () => {
        const artwork = this.items[this.index]
        if (!artwork || isText(artwork)) return
        this.close()
        onPhoto(artwork)
      })
    }

    this.closeButton.addEventListener('click', this.close)
    for (const button of this.prevButtons) button.addEventListener('click', () => this.go(-1))
    for (const button of this.nextButtons) button.addEventListener('click', () => this.go(1))
    // 사진 바깥(반투명 배경)을 누르면 닫힘
    this.host.addEventListener('click', (event) => {
      const target = event.target as HTMLElement
      if (target === this.host || target.classList.contains('artwork-viewer__body')) this.close()
    })
    this.image.addEventListener('load', this.handleImageLoad)
    this.image.addEventListener('error', this.handleImageError)
    this.stage.addEventListener('wheel', this.handleWheel, { passive: false })
    this.stage.addEventListener('pointerdown', this.handlePointerDown)
    this.stage.addEventListener('pointermove', this.handlePointerMove)
    this.stage.addEventListener('pointerup', this.handlePointerUp)
    this.stage.addEventListener('pointercancel', this.handlePointerUp)
    this.stage.addEventListener('dblclick', this.toggleZoom)
  }

  /**
   * group: 같은 구역 사진 목록 (벽에 걸린 순서). 없으면 이 사진 한 장만.
   */
  open(artwork: ViewerItem, group: readonly ViewerItem[] = [artwork]): void {
    if (this.host.hidden) {
      this.previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
      this.host.hidden = false
      this.host.setAttribute('aria-hidden', 'false')
      this.onVisibilityChange(true)
      window.addEventListener('keydown', this.handleKeydown)
    }
    this.items = group.length > 0 ? group : [artwork]
    this.index = Math.max(0, this.items.findIndex((item) => item.id === artwork.id))
    this.show()
    window.requestAnimationFrame(() => this.closeButton.focus())
  }

  close = (): void => {
    if (this.host.hidden) return
    window.removeEventListener('keydown', this.handleKeydown)
    this.host.hidden = true
    this.host.setAttribute('aria-hidden', 'true')
    this.pointers.clear()
    this.resetView()
    this.onVisibilityChange(false)
    this.previouslyFocused?.focus()
    this.previouslyFocused = undefined
  }

  private go(step: number): void {
    const next = this.index + step
    if (next < 0 || next >= this.items.length) return
    this.index = next
    this.show()
  }

  private show(): void {
    const artwork = this.items[this.index]
    // 제목 = "4-4 피크닉", 작가 = "4관 · 세계" (photoLayout.ts에서 정함)
    this.chipZone.textContent = artwork.title
    this.chipRoom.textContent = artwork.artist
    this.counter.textContent = `${this.index + 1} / ${this.items.length}`
    const isFirst = this.index === 0
    const isLast = this.index === this.items.length - 1
    for (const button of this.prevButtons) button.hidden = isFirst
    for (const button of this.nextButtons) button.hidden = isLast
    this.host.classList.toggle('artwork-viewer--single', this.items.length === 1)

    this.message.hidden = true
    this.resetView()
    const textMode = isText(artwork)
    this.stage.classList.toggle('artwork-viewer__stage--reading', textMode)
    this.photoButton.classList.toggle('artwork-viewer__photo--off', textMode)
    if (textMode) {
      // 글 한 장: 사진 대신 읽기 카드 (벽에 칠한 관 색 바탕)
      this.image.hidden = true
      this.image.removeAttribute('src')
      this.renderReading(artwork)
      this.reading.hidden = false
      this.reading.scrollTop = 0
    } else {
      this.reading.hidden = true
      this.image.hidden = false
      this.image.alt = `${artwork.title} 사진 ${this.index + 1}`
      this.image.src = publicAsset(artwork.fullImageUrl ?? artwork.imageUrl)
    }
    // 다음 · 이전 사진을 미리 받아 두어 넘길 때 바로 보이게
    for (const neighbour of [this.items[this.index + 1], this.items[this.index - 1]]) {
      if (neighbour && !isText(neighbour)) new Image().src = publicAsset(neighbour.fullImageUrl ?? neighbour.imageUrl)
    }
  }

  private renderReading(text: ReadingText): void {
    this.reading.replaceChildren()
    this.reading.style.background = text.background ?? ''
    this.reading.style.color = text.textColor
    const heading = document.createElement('h2')
    heading.textContent = text.heading
    this.reading.append(heading)
    for (const paragraph of text.paragraphs) {
      const element = document.createElement(typeof paragraph === 'string' ? 'p' : 'h3')
      if (typeof paragraph === 'string') {
        // ~~삭선~~ 부분은 가운데 줄 (원문 그대로)
        paragraph.split('~~').forEach((part, index) => {
          if (index % 2 === 1) {
            const struck = document.createElement('s')
            struck.textContent = part
            element.append(struck)
          } else {
            element.append(part)
          }
        })
      } else {
        element.textContent = paragraph.heading
      }
      this.reading.append(element)
    }
    if (text.source) {
      const source = document.createElement('p')
      source.className = 'artwork-viewer__reading-source'
      source.textContent = text.source
      this.reading.append(source)
    }
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') this.close()
    else if (event.key === 'ArrowLeft') this.go(-1)
    else if (event.key === 'ArrowRight') this.go(1)
  }

  private readonly handleImageLoad = (): void => {
    if (isText(this.items[this.index])) return
    this.message.hidden = true
    this.image.hidden = false
  }

  private readonly handleImageError = (): void => {
    if (isText(this.items[this.index])) return
    this.image.hidden = true
    this.message.hidden = false
  }

  private readonly handleWheel = (event: WheelEvent): void => {
    // 글 카드에서는 휠로 글을 스크롤
    if (isText(this.items[this.index])) return
    event.preventDefault()
    event.stopPropagation()
    if (this.image.hidden) return
    this.setZoom(this.zoom * Math.exp(-event.deltaY * 0.0015), { x: event.clientX, y: event.clientY })
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (isText(this.items[this.index])) {
      // 글 카드: 위아래는 글 스크롤(브라우저에 맡김), 옆으로 밀기만 보고 다음 장으로
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (this.pointers.size === 1) this.gestureStart = { x: event.clientX, y: event.clientY, time: performance.now() }
      return
    }
    if (this.image.hidden) return
    this.stage.setPointerCapture(event.pointerId)
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (this.pointers.size === 1) {
      this.gestureStart = { x: event.clientX, y: event.clientY, time: performance.now() }
    } else if (this.pointers.size === 2) {
      // 두 손가락: 확대 시작
      this.pinchStart = { distance: this.pointerDistance(), zoom: this.zoom }
      this.gestureStart = undefined
    }
    event.preventDefault()
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const previous = this.pointers.get(event.pointerId)
    if (!previous) return
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (isText(this.items[this.index])) return
    if (this.pointers.size === 2 && this.pinchStart) {
      const center = this.pointerCenter()
      this.setZoom(this.pinchStart.zoom * (this.pointerDistance() / this.pinchStart.distance), center)
    } else if (this.pointers.size === 1 && this.zoom > 1) {
      // 확대된 상태에서 한 손가락: 사진 옮기기
      this.panX += event.clientX - previous.x
      this.panY += event.clientY - previous.y
      this.clampPan()
      this.applyTransform()
    }
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (!this.pointers.has(event.pointerId)) return
    if (this.stage.hasPointerCapture(event.pointerId)) this.stage.releasePointerCapture(event.pointerId)
    this.pointers.delete(event.pointerId)
    if (this.pointers.size < 2) this.pinchStart = undefined
    const start = this.gestureStart
    if (this.pointers.size === 0 && start) {
      this.gestureStart = undefined
      const dx = event.clientX - start.x
      const dy = event.clientY - start.y
      if (this.zoom <= 1 && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.2) {
        // 확대 안 한 상태에서 옆으로 밀기: 왼쪽으로 밀면 다음 사진
        this.go(dx < 0 ? 1 : -1)
      } else if (event.pointerType === 'touch' && Math.hypot(dx, dy) < 10 && !isText(this.items[this.index])) {
        // 두 번 톡톡: 확대 / 원래대로
        const now = performance.now()
        if (now - this.lastTap < 300) {
          this.toggleZoom(event)
          this.lastTap = 0
        } else {
          this.lastTap = now
        }
      }
    }
  }

  private readonly toggleZoom = (event: MouseEvent | PointerEvent): void => {
    if (isText(this.items[this.index])) return
    if (this.zoom > 1) this.resetView()
    else this.setZoom(2.2, { x: event.clientX, y: event.clientY })
  }

  private pointerDistance(): number {
    const [a, b] = [...this.pointers.values()]
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }

  private pointerCenter(): { x: number; y: number } {
    const [a, b] = [...this.pointers.values()]
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }

  private resetView(): void {
    this.zoom = 1
    this.panX = 0
    this.panY = 0
    this.applyTransform()
  }

  private setZoom(nextZoom: number, pointer: { x: number; y: number }): void {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, nextZoom))
    const bounds = this.stage.getBoundingClientRect()
    const offsetX = pointer.x - bounds.left - bounds.width / 2
    const offsetY = pointer.y - bounds.top - bounds.height / 2
    const ratio = zoom / this.zoom
    this.panX = offsetX - (offsetX - this.panX) * ratio
    this.panY = offsetY - (offsetY - this.panY) * ratio
    this.zoom = zoom
    this.clampPan()
    this.applyTransform()
  }

  private clampPan(): void {
    const maximumX = Math.max(0, (this.image.offsetWidth * this.zoom - this.stage.clientWidth) / 2)
    const maximumY = Math.max(0, (this.image.offsetHeight * this.zoom - this.stage.clientHeight) / 2)
    this.panX = Math.min(maximumX, Math.max(-maximumX, this.panX))
    this.panY = Math.min(maximumY, Math.max(-maximumY, this.panY))
  }

  private applyTransform(): void {
    this.image.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`
    this.stage.classList.toggle('artwork-viewer__stage--zoomed', this.zoom > 1)
  }
}
