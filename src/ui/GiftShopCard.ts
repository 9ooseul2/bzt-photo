import { GIFT_SHOP_URL } from '../config/externalLinks.ts'

/** 밖으로 나가는 링크 안내 카드 (내용을 바꿔 연다) */
export interface ExternalLinkTarget {
  title: string
  message: string
  url: string
}

const GIFT_SHOP_TARGET: ExternalLinkTarget = { title: '비서재 홈페이지로 이동해요', message: '어떤 공간인지, 어떤 모임이 있는지 볼 수 있어요.', url: GIFT_SHOP_URL }

/**
 * Lightweight interstitial for the external shop, kept independent from the guestbook UI.
 * 12-17: 방명록 테이블 위 인스타그램 오브제도 같은 카드를 쓴다 (open에 내용을 넘김, 없으면 굿즈샵).
 */
export class GiftShopCard {
  private readonly closeButton: HTMLButtonElement
  private readonly host: HTMLElement
  private readonly openButton: HTMLButtonElement
  private readonly title: HTMLElement
  private readonly message: HTMLElement
  private target: ExternalLinkTarget = GIFT_SHOP_TARGET
  private readonly onVisibilityChange: (isVisible: boolean) => void
  private previouslyFocused: HTMLElement | undefined

  constructor(host: HTMLElement, onVisibilityChange: (isVisible: boolean) => void) {
    this.host = host
    this.onVisibilityChange = onVisibilityChange
    this.host.innerHTML = `
      <section class="gift-shop-card__dialog" role="dialog" aria-modal="true" aria-labelledby="gift-shop-card-title">
        <h2 id="gift-shop-card-title"></h2>
        <p class="gift-shop-card__message"></p>
        <div class="gift-shop-card__actions">
          <button class="gift-shop-card__open" type="button">새 탭에서 열기</button>
          <button class="gift-shop-card__close" type="button">닫기</button>
        </div>
      </section>
    `
    const closeButton = host.querySelector<HTMLButtonElement>('.gift-shop-card__close')
    const openButton = host.querySelector<HTMLButtonElement>('.gift-shop-card__open')
    const message = host.querySelector<HTMLElement>('.gift-shop-card__message')
    const title = host.querySelector<HTMLElement>('#gift-shop-card-title')
    if (!closeButton || !openButton || !message || !title) throw new Error('Gift shop card could not be created.')

    this.title = title
    this.message = message
    this.closeButton = closeButton
    this.openButton = openButton
    this.closeButton.addEventListener('click', this.close)
    this.openButton.addEventListener('click', this.openGiftShop)
    this.host.addEventListener('click', this.handleBackgroundClick)
  }

  open = (target: ExternalLinkTarget = GIFT_SHOP_TARGET): void => {
    if (!this.host.hidden) return
    this.target = target
    const isAvailable = target.url.trim().length > 0
    this.title.textContent = target.title
    this.message.textContent = isAvailable ? target.message : '준비 중입니다'
    this.openButton.disabled = !isAvailable
    this.previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    this.host.hidden = false
    this.host.setAttribute('aria-hidden', 'false')
    this.onVisibilityChange(true)
    window.addEventListener('keydown', this.handleKeydown)
    window.requestAnimationFrame(() => (this.openButton.disabled ? this.closeButton : this.openButton).focus())
  }

  close = (): void => {
    if (this.host.hidden) return
    window.removeEventListener('keydown', this.handleKeydown)
    this.host.hidden = true
    this.host.setAttribute('aria-hidden', 'true')
    this.onVisibilityChange(false)
    this.previouslyFocused?.focus()
    this.previouslyFocused = undefined
  }

  private readonly openGiftShop = (): void => {
    if (!this.target.url.trim()) return
    window.open(this.target.url, '_blank', 'noopener,noreferrer')
    this.close()
  }

  private readonly handleBackgroundClick = (event: MouseEvent): void => {
    if (event.target === this.host) this.close()
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') this.close()
  }
}
