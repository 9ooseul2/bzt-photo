import type { ArtworkConfig } from '../scenes/exhibition/artworks/types.ts'
import { publicAsset } from '../config/publicAsset.ts'
import type { ReadingText } from '../scenes/exhibition/wallTexts.ts'

/** 확대 화면에서 넘겨 보는 한 장: 사진 또는 벽 글 */
export type ViewerItem = ArtworkConfig | ReadingText

const isText = (item: ViewerItem | undefined): item is ReadingText => item !== undefined && 'kind' in item && item.kind === 'text'

/** 이만큼 옆으로 밀면 다음/이전 사진 (px) */
const SWIPE_DISTANCE = 50
/** 짧게 휙 밀어도 넘어가는 손가락 속도 (px/ms) */
const SWIPE_VELOCITY = 0.35
const MAX_ZOOM = 4
/** 사진이 옆으로 미끄러져 바뀌는 시간 (ms) */
const SLIDE_MS = 240
/** 옆 사진과의 간격 (px) */
const SLIDE_GAP = 24
/**
 * 한 구역 사진(벽 글 포함)이 이만큼 이상이면 사진 아래에 작은 사진 띠를 보여 준다.
 * 아이폰 사진첩 아래 띠처럼 쭉 밀면 가운데 칸의 사진이 바로 크게 바뀐다. 숫자만 바꾸면 기준이 바뀐다.
 */
export const STRIP_MIN_ITEMS = 10

/**
 * 사진 확대 화면 (4관 개편 확정안).
 * 전시장이 뒤에 비쳐 보이는 반투명 초록 배경 위에 사진만 크게 보여 주고,
 * 같은 구역 사진끼리 ‹ › · 키보드 ←→ · 밀기로 넘긴다. 밀면 사진첩처럼 손가락을 따라 옆 사진이 들어온다. 두 손가락 · 휠로 확대.
 * 사진이 많은 구역(STRIP_MIN_ITEMS장 이상)은 아래 작은 사진 띠를 쭉 밀어 훑어보거나 눌러서 바로 갈 수 있다.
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
  private lastPointerType = ''

  /** 옆으로 밀기: 지금 사진과 양옆 사진이 손가락을 따라 움직인 거리 */
  private dragX = 0
  private dragAxis: 'x' | 'y' | undefined
  private lastMove = { x: 0, time: 0 }
  private velocity = 0
  /** 미끄러지는 동안에는 새 손가락 입력을 받지 않는다 */
  private settling = false
  private readonly prevGhost: HTMLElement
  private readonly nextGhost: HTMLElement
  /** 다음 사진이 도착한 뒤 큰 사진이 그려질 때까지 그 자리를 덮고 있는 옆 사진 */
  private holdingGhost: HTMLElement | undefined

  /** 사진이 많은 구역의 작은 사진 띠 */
  private readonly strip: HTMLElement
  private readonly stripTrack: HTMLElement
  private thumbs: HTMLButtonElement[] = []
  private stripItems: readonly ViewerItem[] = []
  /** 사람이 띠를 밀고 있는 중 (이때는 띠 위치가 사진을 고른다) */
  private stripDriven = false
  private stripTouching = false
  private stripIdleTimer = 0
  private stripFrame = 0
  /** 띠를 미는 동안에는 가벼운 벽용 사진을 먼저 보여 주고, 멈추면 원본으로 바꾼다 */
  private showingQuickImage = false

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
          <div class="artwork-viewer__ghost artwork-viewer__ghost--prev" aria-hidden="true"><img draggable="false" alt=""><p></p></div>
          <div class="artwork-viewer__ghost artwork-viewer__ghost--next" aria-hidden="true"><img draggable="false" alt=""><p></p></div>
          <img class="artwork-viewer__image" draggable="false" alt="">
          <article class="artwork-viewer__reading" tabindex="0" hidden></article>
          <p class="artwork-viewer__message" hidden>사진을 불러오지 못했습니다</p>
        </div>
        <div class="artwork-viewer__pager">
          <button class="artwork-viewer__round artwork-viewer__arrow artwork-viewer__arrow--prev artwork-viewer__arrow--inline" type="button" aria-label="이전 사진">‹</button>
          <p class="artwork-viewer__counter" aria-live="polite"></p>
          <button class="artwork-viewer__round artwork-viewer__arrow artwork-viewer__arrow--next artwork-viewer__arrow--inline" type="button" aria-label="다음 사진">›</button>
        </div>
        <div class="artwork-viewer__strip" role="group" aria-label="이 구역 사진 목록" hidden><div class="artwork-viewer__strip-track"></div></div>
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
    this.prevGhost = query('.artwork-viewer__ghost--prev')
    this.nextGhost = query('.artwork-viewer__ghost--next')
    this.strip = query('.artwork-viewer__strip')
    this.stripTrack = query('.artwork-viewer__strip-track')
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
    // 마우스 더블클릭만. 손가락 두 번 톡톡은 handlePointerUp이 처리한다
    // (휴대폰 브라우저도 dblclick을 보내서, 둘 다 받으면 확대되자마자 원래대로 돌아갔다)
    this.stage.addEventListener('dblclick', (event) => {
      if (this.lastPointerType !== 'touch') this.toggleZoom(event)
    })

    // 작은 사진 띠: 미는 동안 가운데 칸의 사진을 크게 보여 준다
    this.strip.addEventListener('scroll', this.handleStripScroll, { passive: true })
    this.strip.addEventListener('touchstart', () => {
      this.stripTouching = true
      this.stripDriven = true
      window.clearTimeout(this.stripIdleTimer)
    }, { passive: true })
    const endTouch = () => {
      this.stripTouching = false
      this.scheduleStripIdle()
    }
    this.strip.addEventListener('touchend', endTouch, { passive: true })
    this.strip.addEventListener('touchcancel', endTouch, { passive: true })
    // PC: 마우스 휠을 위아래로 굴려도 띠가 옆으로 움직이게
    this.strip.addEventListener('wheel', (event) => {
      this.stripDriven = true
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault()
        this.strip.scrollLeft += event.deltaY
      }
      this.scheduleStripIdle()
    }, { passive: false })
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
    this.buildStrip()
    this.show()
    this.centerStrip(false)
    window.requestAnimationFrame(() => this.closeButton.focus())
  }

  close = (): void => {
    if (this.host.hidden) return
    window.removeEventListener('keydown', this.handleKeydown)
    this.host.hidden = true
    this.host.setAttribute('aria-hidden', 'true')
    this.pointers.clear()
    this.gestureStart = undefined
    this.dragAxis = undefined
    this.dragX = 0
    this.settling = false
    this.releaseGhost()
    this.stopStripDrive()
    this.stage.classList.remove('artwork-viewer__stage--dragging', 'artwork-viewer__stage--settling')
    this.resetView()
    this.onVisibilityChange(false)
    this.previouslyFocused?.focus()
    this.previouslyFocused = undefined
  }

  private go(step: number): void {
    if (this.settling) return
    const next = this.index + step
    if (next < 0 || next >= this.items.length) return
    this.index = next
    this.show()
  }

  /** quick: 띠를 미는 중이라 가벼운 벽용 사진만 보여 준다 (멈추면 원본으로 다시 부른다) */
  private show({ quick = false }: { quick?: boolean } = {}): void {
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
      this.image.src = publicAsset(quick ? artwork.imageUrl : (artwork.fullImageUrl ?? artwork.imageUrl))
    }
    this.showingQuickImage = quick && !textMode
    this.updateStrip()
    if (quick) return
    // 다음 · 이전 사진을 미리 받아 두어 넘길 때 바로 보이게 (밀 때 옆에 따라오는 사진도 이것)
    for (const neighbour of [this.items[this.index + 1], this.items[this.index - 1]]) {
      if (neighbour && !isText(neighbour)) new Image().src = publicAsset(neighbour.fullImageUrl ?? neighbour.imageUrl)
    }
    this.updateGhosts()
    this.applyDrag()
  }

  // ───────── 옆으로 밀어 넘기기: 사진첩처럼 손가락을 따라 움직이고, 옆 사진이 따라 들어온다 ─────────

  /** 지금 화면 가운데에 있는 것 (사진 · 글 카드 · 불러오기 실패 문구) */
  private currentElement(): HTMLElement {
    if (isText(this.items[this.index])) return this.reading
    return this.image.hidden ? this.message : this.image
  }

  private slideDistance(): number {
    return this.host.clientWidth + SLIDE_GAP
  }

  /** 양옆 사진을 이웃 사진으로 채운다. 크기는 큰 사진이 들어갈 수 있는 최대 칸에 맞춘다 */
  private updateGhosts(): void {
    const body = this.stage.parentElement
    const maxHeight = Number.parseFloat(window.getComputedStyle(this.image).maxHeight)
    if (body) this.stage.style.setProperty('--ghost-width', `${body.clientWidth}px`)
    if (Number.isFinite(maxHeight)) this.stage.style.setProperty('--ghost-height', `${maxHeight}px`)
    const fill = (ghost: HTMLElement, item: ViewerItem | undefined) => {
      if (ghost === this.holdingGhost) return
      const image = ghost.querySelector('img')
      const label = ghost.querySelector('p')
      if (!image || !label) return
      ghost.hidden = !item
      if (!item) return
      const textMode = isText(item)
      ghost.classList.toggle('artwork-viewer__ghost--text', textMode)
      image.hidden = textMode
      label.hidden = !textMode
      if (textMode) {
        label.textContent = item.heading
        label.style.background = item.background ?? ''
        label.style.color = item.textColor
        image.removeAttribute('src')
      } else {
        const source = publicAsset(item.fullImageUrl ?? item.imageUrl)
        if (image.getAttribute('src') !== source) image.src = source
      }
    }
    fill(this.prevGhost, this.items[this.index - 1])
    fill(this.nextGhost, this.items[this.index + 1])
  }

  private applyDrag(): void {
    const current = this.currentElement()
    if (current === this.image) this.applyTransform()
    else current.style.transform = this.dragX === 0 ? '' : `translateX(${this.dragX}px)`
    const offset = this.slideDistance()
    if (this.prevGhost !== this.holdingGhost) this.prevGhost.style.transform = `translate(calc(-50% + ${this.dragX - offset}px), -50%)`
    if (this.nextGhost !== this.holdingGhost) this.nextGhost.style.transform = `translate(calc(-50% + ${this.dragX + offset}px), -50%)`
  }

  /** 손을 뗀 뒤 옆 사진으로 미끄러져 넘어간다 */
  private slideTo(step: number): void {
    this.settling = true
    this.stage.classList.add('artwork-viewer__stage--settling')
    this.dragX = -step * this.slideDistance()
    this.applyDrag()
    const arriving = step > 0 ? this.nextGhost : this.prevGhost
    window.setTimeout(() => {
      if (this.host.hidden) return
      this.stage.classList.remove('artwork-viewer__stage--settling')
      // 도착한 옆 사진이 가운데를 덮고 있는 동안 큰 사진을 바꾼다 (바뀌는 순간 깜빡이지 않게)
      this.holdingGhost = arriving
      arriving.classList.add('artwork-viewer__ghost--hold')
      this.index += step
      this.dragX = 0
      const arrivingText = isText(this.items[this.index])
      if (!arrivingText) this.image.style.visibility = 'hidden'
      this.show()
      const release = () => {
        if (this.holdingGhost !== arriving) return
        this.releaseGhost()
        this.updateGhosts()
        this.applyDrag()
        this.stage.classList.remove('artwork-viewer__stage--dragging')
        this.settling = false
      }
      if (arrivingText) {
        window.requestAnimationFrame(release)
      } else {
        this.image.decode().then(release, release)
        window.setTimeout(release, 700)
      }
    }, this.slideMs())
  }

  /** 덜 밀었으면 제자리로 돌아온다 */
  private settleBack(): void {
    if (this.dragX === 0) {
      this.stage.classList.remove('artwork-viewer__stage--dragging')
      return
    }
    this.settling = true
    this.stage.classList.add('artwork-viewer__stage--settling')
    this.dragX = 0
    this.applyDrag()
    window.setTimeout(() => {
      this.stage.classList.remove('artwork-viewer__stage--settling', 'artwork-viewer__stage--dragging')
      this.settling = false
    }, this.slideMs())
  }

  private releaseGhost(): void {
    this.image.style.visibility = ''
    if (!this.holdingGhost) return
    this.holdingGhost.classList.remove('artwork-viewer__ghost--hold')
    this.holdingGhost = undefined
  }

  private slideMs(): number {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : SLIDE_MS
  }

  // ───────── 작은 사진 띠 (사진이 많은 구역만) ─────────

  private buildStrip(): void {
    const useStrip = this.items.length >= STRIP_MIN_ITEMS
    this.strip.hidden = !useStrip
    this.host.classList.toggle('artwork-viewer--strip', useStrip)
    if (!useStrip) {
      this.stripTrack.replaceChildren()
      this.thumbs = []
      this.stripItems = []
      return
    }
    if (this.stripItems === this.items) return
    this.stripItems = this.items
    this.thumbs = this.items.map((item, itemIndex) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'artwork-viewer__thumb'
      button.setAttribute('aria-label', `${itemIndex + 1} / ${this.items.length}`)
      if (isText(item)) {
        button.classList.add('artwork-viewer__thumb--text')
        button.textContent = '글'
        if (item.background) button.style.background = item.background
      } else {
        const image = document.createElement('img')
        image.alt = ''
        image.draggable = false
        image.loading = 'lazy'
        image.decoding = 'async'
        // 벽에 거는 작은 사진(이미 전시장에서 받아 둔 것)을 그대로 쓴다
        image.src = publicAsset(item.imageUrl)
        button.append(image)
      }
      button.addEventListener('click', () => {
        this.stopStripDrive()
        if (this.settling || itemIndex === this.index) return
        this.index = itemIndex
        this.show()
      })
      return button
    })
    this.stripTrack.replaceChildren(...this.thumbs)
  }

  private updateStrip(): void {
    if (this.strip.hidden) return
    this.thumbs.forEach((thumb, thumbIndex) => {
      const active = thumbIndex === this.index
      thumb.classList.toggle('artwork-viewer__thumb--active', active)
      if (active) thumb.setAttribute('aria-current', 'true')
      else thumb.removeAttribute('aria-current')
    })
    if (!this.stripDriven) this.centerStrip(true)
  }

  private centerStrip(smooth: boolean): void {
    const thumb = this.thumbs[this.index]
    if (this.strip.hidden || !thumb) return
    const left = thumb.offsetLeft + thumb.offsetWidth / 2 - this.strip.clientWidth / 2
    this.strip.scrollTo({ left, behavior: smooth && this.slideMs() > 0 ? 'smooth' : 'auto' })
  }

  private readonly handleStripScroll = (): void => {
    if (!this.stripDriven) return
    if (!this.stripTouching) this.scheduleStripIdle()
    if (this.stripFrame) return
    this.stripFrame = window.requestAnimationFrame(() => {
      this.stripFrame = 0
      const middle = this.strip.scrollLeft + this.strip.clientWidth / 2
      let nearest = this.index
      let nearestDistance = Number.POSITIVE_INFINITY
      this.thumbs.forEach((thumb, thumbIndex) => {
        const distance = Math.abs(thumb.offsetLeft + thumb.offsetWidth / 2 - middle)
        if (distance < nearestDistance) {
          nearest = thumbIndex
          nearestDistance = distance
        }
      })
      if (nearest !== this.index && !this.settling) {
        this.index = nearest
        this.show({ quick: true })
      }
    })
  }

  /** 띠가 멈추면 원본 사진으로 바꾸고, 다시 사진 쪽 입력이 띠 위치를 정하게 한다 */
  private scheduleStripIdle(): void {
    window.clearTimeout(this.stripIdleTimer)
    this.stripIdleTimer = window.setTimeout(() => {
      if (this.stripTouching) return
      this.stripDriven = false
      if (this.showingQuickImage && !this.host.hidden) this.show()
      else this.updateGhosts()
    }, 180)
  }

  private stopStripDrive(): void {
    window.clearTimeout(this.stripIdleTimer)
    this.stripDriven = false
    this.stripTouching = false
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
    this.lastPointerType = event.pointerType
    if (this.settling) return
    // 띠를 밀다가 바로 큰 사진을 만지면: 원본 사진과 옆 사진부터 준비
    if (this.stripDriven || this.showingQuickImage) {
      this.stopStripDrive()
      if (this.showingQuickImage) this.show()
    }
    const textMode = isText(this.items[this.index])
    // 글 카드: 위아래는 글 스크롤(브라우저에 맡김), 옆으로 밀면 다음 장으로
    this.stage.setPointerCapture(event.pointerId)
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (this.pointers.size === 1) {
      const now = performance.now()
      this.gestureStart = { x: event.clientX, y: event.clientY, time: now }
      this.dragAxis = undefined
      this.lastMove = { x: event.clientX, time: now }
      this.velocity = 0
    } else if (this.pointers.size === 2 && !textMode && !this.image.hidden) {
      // 두 손가락: 확대 시작 (밀던 중이었으면 제자리로)
      this.pinchStart = { distance: this.pointerDistance(), zoom: this.zoom }
      this.gestureStart = undefined
      this.dragAxis = undefined
      if (this.dragX !== 0) {
        this.dragX = 0
        this.applyDrag()
        this.stage.classList.remove('artwork-viewer__stage--dragging')
      }
    }
    if (!textMode) event.preventDefault()
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const previous = this.pointers.get(event.pointerId)
    if (!previous) return
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const textMode = isText(this.items[this.index])
    if (this.pointers.size === 2 && this.pinchStart && !textMode) {
      const center = this.pointerCenter()
      this.setZoom(this.pinchStart.zoom * (this.pointerDistance() / this.pinchStart.distance), center)
      return
    }
    const start = this.gestureStart
    if (this.pointers.size !== 1 || !start) return
    if (this.zoom > 1 && !textMode) {
      // 확대된 상태에서 한 손가락: 사진 옮기기
      this.panX += event.clientX - previous.x
      this.panY += event.clientY - previous.y
      this.clampPan()
      this.applyTransform()
      return
    }
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!this.dragAxis) {
      if (Math.hypot(dx, dy) < 8) return
      this.dragAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    }
    if (this.dragAxis !== 'x') return
    const now = performance.now()
    const instant = (event.clientX - this.lastMove.x) / Math.max(1, now - this.lastMove.time)
    this.velocity = this.velocity * 0.3 + instant * 0.7
    this.lastMove = { x: event.clientX, time: now }
    // 첫 장 · 마지막 장 끝에서는 고무줄처럼 조금만 따라온다
    const hasNeighbour = this.items[this.index + (dx < 0 ? 1 : -1)] !== undefined
    this.dragX = hasNeighbour ? dx : dx * 0.3
    this.stage.classList.add('artwork-viewer__stage--dragging')
    this.applyDrag()
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (!this.pointers.has(event.pointerId)) return
    if (this.stage.hasPointerCapture(event.pointerId)) this.stage.releasePointerCapture(event.pointerId)
    this.pointers.delete(event.pointerId)
    if (this.pointers.size < 2) this.pinchStart = undefined
    const start = this.gestureStart
    if (this.pointers.size !== 0 || !start) return
    this.gestureStart = undefined
    const axis = this.dragAxis
    this.dragAxis = undefined
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (axis === 'x' && this.zoom <= 1) {
      // 왼쪽으로 밀면 다음 사진. 충분히 밀었거나 휙 밀었으면 넘기고, 아니면 제자리로
      const step = dx < 0 ? 1 : -1
      const canGo = this.items[this.index + step] !== undefined
      const flick = Math.abs(this.velocity) > SWIPE_VELOCITY && Math.sign(this.velocity) === Math.sign(dx) && Math.abs(dx) > 20
      if (event.type === 'pointerup' && canGo && (Math.abs(dx) > SWIPE_DISTANCE || flick)) this.slideTo(step)
      else this.settleBack()
      return
    }
    if (event.type === 'pointerup' && event.pointerType === 'touch' && Math.hypot(dx, dy) < 10 && !isText(this.items[this.index])) {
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

  private readonly toggleZoom = (event: MouseEvent | PointerEvent): void => {
    if (isText(this.items[this.index]) || this.image.hidden || this.settling) return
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
    this.image.style.transform = `translate(${this.panX + this.dragX}px, ${this.panY}px) scale(${this.zoom})`
    this.stage.classList.toggle('artwork-viewer__stage--zoomed', this.zoom > 1)
  }
}
