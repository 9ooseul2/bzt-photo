import { FrogPreview } from './FrogPreview.ts'
import type { VisitorSession } from '../user/VisitorSession.ts'
import { ACCESSORY_CATALOG, ACCESSORY_SLOTS, DEFAULT_FROG_CUSTOMIZATION, FROG_COLORS, FROG_COLOR_VALUES, normalizeCustomization, takeOffAccessory, wearAccessory, type AccessoryId, type FrogColorId, type FrogCustomization } from '../characters/customization/types.ts'

export type CustomizerMode = 'entry' | 'edit'

/**
 * 캐릭터 꾸미기 화면. 아이템 카드는 눌러서 켜고 끈다 (여러 개 함께 착용 가능).
 * 함께 못 쓰는 아이템을 고르면 원래 쓰던 것을 벗기고 짧게 알려준다.
 *
 * 왼쪽: 깨북이 미리보기 + 닉네임(처음 입장할 때만) + 컬러 + RANDOM / OFF
 * 오른쪽: 악세서리
 */
export class CustomizerScreen {
  private draft: FrogCustomization = { ...DEFAULT_FROG_CUSTOMIZATION }
  private mode: CustomizerMode = 'entry'
  private readonly host: HTMLElement
  private readonly session: VisitorSession
  private readonly onCancel: () => void
  private readonly onConfirm: (customization: FrogCustomization, nickname: string) => void
  private readonly previewHost: HTMLElement
  private preview: FrogPreview | undefined
  private readonly inventoryHost: HTMLElement
  private readonly colorsHost: HTMLElement
  private readonly nicknameField: HTMLElement
  private readonly nicknameInput: HTMLInputElement
  private readonly description: HTMLElement
  private readonly cancelButton: HTMLButtonElement
  private readonly confirmButton: HTMLButtonElement
  private readonly notice: HTMLElement
  private noticeTimer: number | undefined

  constructor(
    host: HTMLElement,
    session: VisitorSession,
    onConfirm: (customization: FrogCustomization, nickname: string) => void,
    onCancel: () => void,
  ) {
    this.host = host
    this.session = session
    this.onConfirm = onConfirm
    this.onCancel = onCancel
    host.innerHTML = `
      <div class="customizer-screen__panel">
        <header class="customizer-screen__header"><p>MY VISITOR</p><h1>CUSTOM</h1><span class="customizer-screen__description"></span></header>
        <div class="customizer-screen__body">
          <div class="customizer-side">
            <section class="customizer-preview"><div class="customizer-preview__canvas"><p class="customizer-notice" role="status" hidden></p></div><p>드래그해서 위아래, 옆모습까지 둘러보세요.</p></section>
            <section class="customizer-settings">
              <div class="customizer-nickname">
                <label class="customizer-settings__title" for="visitor-nickname">닉네임</label>
                <input id="visitor-nickname" class="customizer-nickname__input" name="nickname" type="text" maxlength="12" autocomplete="nickname" placeholder="닉네임을 입력해주세요" aria-describedby="visitor-nickname-hint">
                <p id="visitor-nickname-hint" class="customizer-nickname__hint">최대 12자 · 전시실에서 깨북이 머리 위에 보여요</p>
              </div>
              <div class="customizer-colors"><h2 class="customizer-settings__title">컬러</h2><div class="customizer-colors__chips"></div></div>
              <div class="customizer-quick">
                <button class="customizer-quick__random" type="button" data-action="random">🎲 RANDOM</button>
                <button class="customizer-quick__off" type="button" data-action="off">OFF</button>
              </div>
            </section>
          </div>
          <section class="customizer-inventory"></section>
        </div>
        <footer class="customizer-screen__footer"><div><button class="customizer-cancel" type="button">취소</button><button class="customizer-confirm" type="button">이 캐릭터로 입장하기</button></div></footer>
      </div>`
    this.inventoryHost = host.querySelector<HTMLElement>('.customizer-inventory')!
    this.colorsHost = host.querySelector<HTMLElement>('.customizer-colors__chips')!
    this.nicknameField = host.querySelector<HTMLElement>('.customizer-nickname')!
    this.nicknameInput = host.querySelector<HTMLInputElement>('.customizer-nickname__input')!
    this.description = host.querySelector<HTMLElement>('.customizer-screen__description')!
    this.previewHost = host.querySelector<HTMLElement>('.customizer-preview__canvas')!
    this.cancelButton = host.querySelector<HTMLButtonElement>('.customizer-cancel')!
    this.confirmButton = host.querySelector<HTMLButtonElement>('.customizer-confirm')!
    this.notice = host.querySelector<HTMLElement>('.customizer-notice')!
    // 컬러·RANDOM·OFF·악세서리 버튼을 한곳에서 처리한다
    host.querySelector<HTMLElement>('.customizer-screen__body')!.addEventListener('click', this.onInventoryClick)
    this.nicknameInput.addEventListener('input', () => this.updateConfirmState())
    this.nicknameInput.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.isComposing) this.confirm() })
    this.cancelButton.addEventListener('click', () => { this.close(); this.onCancel() })
    this.confirmButton.addEventListener('click', () => this.confirm())
  }

  private confirm(): void {
    const nickname = this.session.normalizeNickname(this.nicknameInput.value)
    if (this.mode === 'entry' && !this.session.hasValidNickname(nickname)) {
      this.nicknameInput.focus()
      return
    }
    const state = { ...this.draft }
    this.close()
    this.onConfirm(state, nickname)
  }

  /** 처음 입장할 때는 닉네임을 써야 입장 버튼이 켜진다 */
  private updateConfirmState(): void {
    this.confirmButton.disabled = this.mode === 'entry' && !this.session.hasValidNickname(this.nicknameInput.value)
  }

  open(mode: CustomizerMode, customization: FrogCustomization): void {
    this.mode = mode
    this.draft = normalizeCustomization(customization)
    this.host.hidden = false
    this.cancelButton.hidden = mode === 'entry'
    this.confirmButton.textContent = mode === 'entry' ? '이 캐릭터로 입장하기' : '적용하기'
    this.description.textContent = mode === 'entry' ? '전시회 입장 전 내 캐릭터를 꾸미는 공간입니다.' : '옷 갈아입기'
    this.nicknameField.hidden = mode !== 'entry'
    this.nicknameInput.value = this.session.nickname
    this.updateConfirmState()
    this.renderInventory()
    this.preview = new FrogPreview(this.previewHost, this.draft)
  }

  close(): void {
    this.hideNotice()
    this.preview?.dispose()
    this.preview = undefined
    this.host.hidden = true
  }

  private updateDraft(next: FrogCustomization): void {
    this.draft = normalizeCustomization(next)
    this.preview?.setCustomization(this.draft)
    this.renderInventory()
  }

  private renderInventory(): void {
    const worn = new Set(this.draft.accessories)
    const colors = Object.entries(FROG_COLOR_VALUES).map(([id, item]) => `
      <button class="color-chip ${this.draft.color === id ? 'is-selected' : ''}" data-color="${id}" type="button" aria-label="${item.label}" title="${item.label}"><span style="background:${item.value}"></span></button>`).join('')
    const slots = ACCESSORY_SLOTS.map((slot) => {
      const cards = Object.entries(ACCESSORY_CATALOG).filter(([, item]) => item.slot === slot).map(([id, item]) => {
        const isWorn = worn.has(id as AccessoryId)
        return `
        <button class="inventory-card ${isWorn ? 'is-selected' : ''}" data-item="${id}" type="button" aria-pressed="${isWorn}"><span>${item.icon}</span><b>${item.label}</b></button>`
      }).join('')
      return `<section class="inventory-slot"><h2>${slot.toUpperCase()}</h2><div class="inventory-slot__cards inventory-slot__cards--three">${cards}</div></section>`
    }).join('')
    const count = this.draft.accessories.length
    this.colorsHost.innerHTML = colors
    this.inventoryHost.innerHTML = `<div class="inventory-summary"><span>착용 중 <b>${count}</b>개</span></div>${slots}`
  }

  private readonly onInventoryClick = (event: MouseEvent): void => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!button) return
    const color = button.dataset.color
    if (color && color in FROG_COLOR_VALUES) {
      this.updateDraft({ ...this.draft, color: color as FrogColorId })
      return
    }
    if (button.dataset.action === 'random') {
      this.updateDraft(randomCustomization())
      return
    }
    if (button.dataset.action === 'off') {
      this.updateDraft({ ...DEFAULT_FROG_CUSTOMIZATION })
      return
    }
    const item = button.dataset.item
    if (!item || !(item in ACCESSORY_CATALOG)) return
    const id = item as AccessoryId
    if (this.draft.accessories.includes(id)) {
      this.updateDraft(takeOffAccessory(this.draft, id))
      return
    }
    const { next, removed } = wearAccessory(this.draft, id)
    this.updateDraft(next)
    if (removed.length > 0) {
      const removedNames = removed.map((other) => ACCESSORY_CATALOG[other].label)
      this.showNotice(`${withObjectParticle(removedNames.join(', '))} 벗고 ${withObjectParticle(ACCESSORY_CATALOG[id].label)} 착용했어요`)
    }
  }

  /** 미리보기 위쪽에 잠깐 띄우는 안내 (함께 못 쓰는 아이템을 바꿨을 때) */
  private showNotice(message: string): void {
    this.notice.textContent = message
    this.notice.hidden = false
    window.clearTimeout(this.noticeTimer)
    this.noticeTimer = window.setTimeout(() => this.hideNotice(), 2600)
  }

  private hideNotice(): void {
    window.clearTimeout(this.noticeTimer)
    this.notice.hidden = true
  }
}

/**
 * RANDOM: 색 하나와 악세서리 몇 개(0~4개 정도)를 무작위로 고른다.
 * 함께 못 쓰는 아이템은 wearAccessory가 알아서 정리해 준다.
 */
function randomCustomization(): FrogCustomization {
  let next: FrogCustomization = { color: FROG_COLORS[Math.floor(Math.random() * FROG_COLORS.length)], accessories: [] }
  for (const id of Object.keys(ACCESSORY_CATALOG) as AccessoryId[]) {
    if (Math.random() < 0.3) next = wearAccessory(next, id).next
  }
  return next
}

/** 받침 있는 글자로 끝나면 '을', 아니면 '를' (예: 책을, 캡모자를) */
function withObjectParticle(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  const hasFinalConsonant = code >= 0 && code <= 11171 && code % 28 !== 0
  return `${word}${hasFinalConsonant ? '을' : '를'}`
}
