import type { ExhibitionRoomDefinition } from '../rooms/types.ts'
import { formatOccupancy, type OccupancyProvider } from '../services/occupancy.ts'

interface RoomSwitcherCallbacks {
  onSelect: (roomId: string) => void
  /** 메뉴 맨 아래 '방명록' 항목 */
  onGuestbook: () => void
}

/** 방명록 항목의 data-room-id (포커스 복원용, 실제 전시실 id와 겹치지 않게) */
const GUESTBOOK_ITEM_ID = '__guestbook'

/** Accessible room menu, kept independent from Three.js scene lifetime. */
export class RoomSwitcher {
  private readonly button: HTMLButtonElement
  private currentRoomId: string | undefined
  private readonly host: HTMLElement
  private readonly menu: HTMLElement
  /** [이동] 옆 '지금 여기' 표시 */
  private readonly here: HTMLElement
  private readonly occupancyProvider: OccupancyProvider
  private readonly onSelect: (roomId: string) => void
  private readonly onGuestbook: () => void
  private readonly rooms: readonly ExhibitionRoomDefinition[]
  private readonly unsubscribe: () => void

  constructor(
    host: HTMLElement,
    rooms: readonly ExhibitionRoomDefinition[],
    occupancyProvider: OccupancyProvider,
    callbacks: RoomSwitcherCallbacks,
  ) {
    injectHereStyle()
    this.host = host
    this.rooms = rooms
    this.occupancyProvider = occupancyProvider
    this.onSelect = callbacks.onSelect
    this.onGuestbook = callbacks.onGuestbook
    // [이동 ▾] 옆에 지금 있는 전시관 이름 (메뉴를 열지 않아도 내 위치를 알 수 있게)
    this.host.innerHTML = `
      <div class="room-switcher__bar">
        <button class="room-switcher__toggle" type="button" aria-haspopup="menu" aria-expanded="false">
          <span>이동</span>
          <svg class="room-switcher__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
        <p class="room-switcher__here" aria-live="polite" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11A6.5 6.5 0 0 1 18.5 10c0 4.9-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></svg>
          <span class="room-switcher__here-text"></span>
        </p>
      </div>
      <div class="room-switcher__menu" role="menu" aria-label="이동할 곳" hidden></div>
    `
    const button = host.querySelector<HTMLButtonElement>('.room-switcher__toggle')
    const menu = host.querySelector<HTMLElement>('.room-switcher__menu')
    if (!button || !menu) throw new Error('Room switcher could not be created.')
    this.button = button
    this.menu = menu
    this.here = host.querySelector<HTMLElement>('.room-switcher__here')!
    this.button.addEventListener('click', this.toggle)
    this.button.addEventListener('keydown', this.handleButtonKeydown)
    this.menu.addEventListener('keydown', this.handleMenuKeydown)
    this.host.addEventListener('pointerdown', this.stopSceneEvent)
    this.host.addEventListener('pointermove', this.stopSceneEvent)
    this.host.addEventListener('pointerup', this.stopSceneEvent)
    this.host.addEventListener('wheel', this.stopSceneEvent, { passive: false })
    this.unsubscribe = occupancyProvider.subscribe(this.render)
    this.render()
  }

  show(currentRoomId: string): void {
    this.currentRoomId = currentRoomId
    this.host.hidden = false
    this.render()
  }

  hide = (): void => {
    this.close(false)
    this.host.hidden = true
  }

  dispose(): void {
    this.close(false)
    this.unsubscribe()
    this.button.removeEventListener('click', this.toggle)
    this.button.removeEventListener('keydown', this.handleButtonKeydown)
    this.menu.removeEventListener('keydown', this.handleMenuKeydown)
    this.host.removeEventListener('pointerdown', this.stopSceneEvent)
    this.host.removeEventListener('pointermove', this.stopSceneEvent)
    this.host.removeEventListener('pointerup', this.stopSceneEvent)
    this.host.removeEventListener('wheel', this.stopSceneEvent)
    this.host.replaceChildren()
  }

  private readonly render = (): void => {
    const currentRoom = this.rooms.find((room) => room.id === this.currentRoomId)
    this.here.hidden = !currentRoom
    this.here.querySelector('.room-switcher__here-text')!.textContent = currentRoom?.displayName ?? ''
    this.here.setAttribute('aria-label', currentRoom ? `지금 위치: ${currentRoom.displayName}` : '')
    const activeElement = document.activeElement
    const roomItems = this.rooms.map((room) => {
      const isCurrent = room.id === this.currentRoomId
      const item = document.createElement('button')
      item.className = 'room-switcher__item'
      item.type = 'button'
      item.setAttribute('role', 'menuitem')
      item.dataset.roomId = room.id
      item.disabled = isCurrent
      item.setAttribute('aria-current', isCurrent ? 'true' : 'false')
      const count = this.occupancyProvider.getCount(room.id)
      item.textContent = count === null ? room.displayName : `${room.displayName} · ${formatOccupancy(count)}`
      if (isCurrent) {
        const current = document.createElement('span')
        current.className = 'room-switcher__current'
        current.textContent = '현재'
        item.append(' ', current)
      }
      item.addEventListener('click', () => {
        if (item.disabled) return
        this.close(false)
        this.onSelect(room.id)
      })
      return item
    })
    const guestbookItem = document.createElement('button')
    guestbookItem.className = 'room-switcher__item room-switcher__item--guestbook'
    guestbookItem.type = 'button'
    guestbookItem.setAttribute('role', 'menuitem')
    guestbookItem.dataset.roomId = GUESTBOOK_ITEM_ID
    guestbookItem.textContent = '방명록'
    guestbookItem.addEventListener('click', () => {
      this.close(false)
      this.onGuestbook()
    })
    this.menu.replaceChildren(...roomItems, guestbookItem)
    if (activeElement instanceof HTMLElement && activeElement.dataset.roomId) {
      this.menu.querySelector<HTMLElement>(`[data-room-id="${activeElement.dataset.roomId}"]`)?.focus()
    }
  }

  private readonly toggle = (): void => {
    if (this.menu.hidden) this.open()
    else this.close(true)
  }

  private open(): void {
    this.render()
    this.menu.hidden = false
    this.button.setAttribute('aria-expanded', 'true')
    document.addEventListener('pointerdown', this.handleOutsidePointer, true)
    window.addEventListener('keydown', this.handleWindowKeydown)
  }

  private close(restoreFocus: boolean): void {
    if (this.menu.hidden) return
    this.menu.hidden = true
    this.button.setAttribute('aria-expanded', 'false')
    document.removeEventListener('pointerdown', this.handleOutsidePointer, true)
    window.removeEventListener('keydown', this.handleWindowKeydown)
    if (restoreFocus) this.button.focus()
  }

  private readonly handleOutsidePointer = (event: PointerEvent): void => {
    if (!this.host.contains(event.target as Node)) this.close(true)
  }

  private readonly handleWindowKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault()
      this.close(true)
    }
  }

  private readonly handleButtonKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    if (this.menu.hidden) this.open()
    this.focusItem(event.key === 'ArrowDown' ? 0 : -1)
  }

  private readonly handleMenuKeydown = (event: KeyboardEvent): void => {
    const items = this.enabledItems
    if (items.length === 0) return
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      const nextIndex = (currentIndex + direction + items.length) % items.length
      items[nextIndex].focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      this.focusItem(event.key === 'Home' ? 0 : -1)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      this.close(true)
    }
  }

  private get enabledItems(): HTMLButtonElement[] {
    return [...this.menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')]
  }

  private focusItem(index: number): void {
    const items = this.enabledItems
    if (items.length === 0) return
    items[index < 0 ? items.length - 1 : index]?.focus()
  }

  private readonly stopSceneEvent = (event: Event): void => {
    event.stopPropagation()
    if (event.type === 'wheel') event.preventDefault()
  }
}

let hereStyleInjected = false

/** [이동] 옆 '지금 여기' 표시 스타일 (이 파일 하나만 바꾸면 되도록 style.css 대신 여기에 둔다) */
function injectHereStyle(): void {
  if (hereStyleInjected) return
  hereStyleInjected = true
  const style = document.createElement('style')
  style.textContent = `
    /* [이동 ▾] 버튼과 그 옆 '지금 여기' 표시를 한 줄로 */
    .room-switcher__bar { display: flex; align-items: center; gap: 0.45rem; }
    /* 지금 있는 전시관 이름: 누르는 버튼과 헷갈리지 않게 밝은 바탕의 알약 모양 */
    .room-switcher__here {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      margin: 0;
      padding: 0.42rem 0.72rem 0.42rem 0.55rem;
      border-radius: 999px;
      background: rgb(255 255 255 / 88%);
      box-shadow: 0 4px 14px rgb(0 0 0 / 12%);
      color: var(--brand-ink);
      font-size: 0.8rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .room-switcher__here[hidden] { display: none; }
    .room-switcher__here svg {
      flex: none;
      width: 0.95rem;
      height: 0.95rem;
      fill: none;
      stroke: var(--brand-deep);
      stroke-width: 2;
      stroke-linejoin: round;
    }
    /* 좁은 휴대폰: 오른쪽 미니맵과 겹치지 않게 조금 작게 */
    @media (max-width: 400px) {
      .room-switcher__here { padding: 0.38rem 0.6rem 0.38rem 0.45rem; font-size: 0.74rem; }
    }
  `
  document.head.append(style)
}
