/*
 * 휴대폰 관람 안내 워크스루 (2026-12).
 * 긴 관람 안내 창 대신, 화면을 어둡게 덮고 실제 버튼 자리를 동그랗게 밝힌 뒤 그 옆에 짧은 말풍선을 띄운다.
 * 한 번에 한 가지씩, 아래 점(●○○○○)으로 몇 번째인지 보여 준다.
 * - [다음] 또는 어두운 곳을 누르면 다음, [건너뛰기]는 바로 닫기, 마지막은 [관람 시작하기]
 * - 처음 한 번만 저절로 뜬다. 다시 보려면 + 버튼 → 관람 안내
 * - 안내하는 동안에도 조이스틱 · 버튼이 보이도록 전시장은 멈추지 않는다 (어두운 막이 손가락을 막아 준다)
 * PC(마우스)는 기존 관람 안내 창을 그대로 쓴다 (ViewingGuide.ts).
 */

interface WalkthroughStep {
  title: string
  body: string
  /** 밝힐 버튼 (CSS 선택자). 없거나 안 보이면 화면 가운데에 말풍선만 */
  target?: string
  /** 가운데 말풍선일 때 함께 보여 줄 손가락 움직임 */
  gesture?: 'swipe' | 'tap'
}

const STEPS: readonly WalkthroughStep[] = [
  {
    title: '화면을 밀어 둘러보기',
    body: '손가락으로 화면을 밀면 주변을 둘러볼 수 있어요. 바닥을 톡 누르면 그곳으로 걸어가요.',
    gesture: 'swipe',
  },
  {
    title: '조이스틱으로 걷기',
    body: '엄지로 밀면 걸어요. 끝까지 밀면 달리고, 오른쪽 JUMP 버튼을 누르면 점프해요.',
    target: '.virtual-joystick',
  },
  {
    title: '사진과 글 크게 보기',
    body: '벽의 사진이나 글을 누르면 크게 보고 읽을 수 있어요. 옆으로 넘기면 다음 사진이에요.',
    gesture: 'tap',
  },
  {
    title: '다른 전시실로 이동',
    body: "'이동'을 누르면 다른 전시실이나 방명록으로 바로 갈 수 있어요.",
    target: '.room-switcher__toggle',
  },
  {
    title: '인증샷 · 꾸미기',
    body: '+ 버튼 안에 인증샷과 캐릭터 꾸미기가 있어요. 이 안내도 여기서 다시 볼 수 있어요.',
    target: '.floating-actions__toggle',
  },
]

/** 처음 한 번만 저절로 띄우기 위해 기억하는 이름 */
const SEEN_KEY = 'bzt-mobile-walkthrough-seen'
/** 밝힌 자리가 버튼보다 이만큼(px) 크게 */
const SPOT_PADDING = 10
/** 말풍선과 화면 가장자리 사이 (px) */
const EDGE = 14

export function hasSeenWalkthrough(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function rememberWalkthroughSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, '1')
  } catch {
    // 저장이 막힌 브라우저에서는 다음에 또 보일 수 있다
  }
}

export class MobileWalkthrough {
  private readonly root: HTMLElement
  private readonly spot: HTMLElement
  private readonly gesture: HTMLElement
  private readonly tip: HTMLElement
  private readonly arrow: HTMLElement
  private readonly title: HTMLElement
  private readonly body: HTMLElement
  private readonly dots: HTMLElement[]
  private readonly skipButton: HTMLButtonElement
  private readonly nextButton: HTMLButtonElement
  private readonly onClose: () => void
  private index = 0

  constructor(parent: HTMLElement, onClose: () => void) {
    injectStyle()
    this.onClose = onClose
    this.root = document.createElement('section')
    this.root.className = 'walkthrough'
    this.root.hidden = true
    this.root.setAttribute('role', 'dialog')
    this.root.setAttribute('aria-modal', 'true')
    this.root.setAttribute('aria-label', '관람 안내')
    this.root.innerHTML = `
      <div class="walkthrough__spot" aria-hidden="true"></div>
      <div class="walkthrough__gesture" aria-hidden="true"><span></span></div>
      <div class="walkthrough__tip">
        <span class="walkthrough__arrow" aria-hidden="true"></span>
        <p class="walkthrough__count"></p>
        <h2 class="walkthrough__title"></h2>
        <p class="walkthrough__body" aria-live="polite"></p>
        <div class="walkthrough__footer">
          <button class="walkthrough__skip" type="button">건너뛰기</button>
          <div class="walkthrough__dots" aria-hidden="true">${STEPS.map(() => '<i></i>').join('')}</div>
          <button class="walkthrough__next" type="button">다음</button>
        </div>
      </div>
    `
    const query = <T extends HTMLElement>(selector: string): T => this.root.querySelector<T>(selector)!
    this.spot = query('.walkthrough__spot')
    this.gesture = query('.walkthrough__gesture')
    this.tip = query('.walkthrough__tip')
    this.arrow = query('.walkthrough__arrow')
    this.title = query('.walkthrough__title')
    this.body = query('.walkthrough__body')
    this.dots = [...this.root.querySelectorAll<HTMLElement>('.walkthrough__dots i')]
    this.skipButton = query('.walkthrough__skip')
    this.nextButton = query('.walkthrough__next')

    this.skipButton.addEventListener('click', () => this.close())
    this.nextButton.addEventListener('click', () => this.next())
    // 어두운 곳을 눌러도 다음으로 (말풍선 안을 누른 건 제외)
    this.root.addEventListener('click', (event) => {
      if (!this.tip.contains(event.target as Node)) this.next()
    })
    parent.append(this.root)
  }

  get isOpen(): boolean {
    return !this.root.hidden
  }

  start(): void {
    this.index = 0
    this.root.hidden = false
    window.addEventListener('resize', this.layout)
    window.addEventListener('keydown', this.onKeydown)
    // 버튼들이 자리를 잡은 뒤 위치를 잰다
    window.requestAnimationFrame(() => {
      this.render()
      this.nextButton.focus()
    })
  }

  close(): void {
    if (this.root.hidden) return
    rememberWalkthroughSeen()
    this.root.hidden = true
    window.removeEventListener('resize', this.layout)
    window.removeEventListener('keydown', this.onKeydown)
    this.onClose()
  }

  private next(): void {
    if (this.index >= STEPS.length - 1) {
      this.close()
      return
    }
    this.index += 1
    this.render()
  }

  private render(): void {
    const step = STEPS[this.index]
    const isLast = this.index === STEPS.length - 1
    this.title.textContent = step.title
    this.body.textContent = step.body
    this.root.querySelector('.walkthrough__count')!.textContent = `${this.index + 1} / ${STEPS.length}`
    this.dots.forEach((dot, dotIndex) => dot.classList.toggle('is-active', dotIndex === this.index))
    this.nextButton.textContent = isLast ? '관람 시작하기' : '다음'
    this.skipButton.hidden = isLast
    // 말풍선이 새로 떠오르는 느낌
    this.tip.classList.remove('is-entering')
    void this.tip.offsetWidth
    this.tip.classList.add('is-entering')
    this.layout()
  }

  /** 밝힐 버튼 위치에 동그라미와 말풍선을 둔다 (화면 크기가 바뀌면 다시) */
  private readonly layout = (): void => {
    if (this.root.hidden) return
    const step = STEPS[this.index]
    const view = this.root.getBoundingClientRect()
    const target = step.target ? document.querySelector<HTMLElement>(step.target) : null
    const rect = target && target.offsetParent !== null ? target.getBoundingClientRect() : undefined
    const tipWidth = Math.min(300, view.width - EDGE * 2)
    this.tip.style.width = `${tipWidth}px`
    const tipHeight = this.tip.offsetHeight

    if (!rect || rect.width === 0) {
      // 가운데: 밝힌 곳 없이 어둡게, 손가락 움직임 + 말풍선
      const centerX = view.width / 2
      const centerY = view.height * 0.4
      this.placeSpot(centerX, centerY, 0, 0)
      this.gesture.className = `walkthrough__gesture walkthrough__gesture--${step.gesture ?? 'tap'}`
      this.gesture.hidden = !step.gesture
      this.gesture.style.left = `${centerX}px`
      this.gesture.style.top = `${centerY}px`
      this.tip.style.left = `${(view.width - tipWidth) / 2}px`
      this.tip.style.top = `${Math.min(view.height - tipHeight - EDGE, centerY + 70)}px`
      this.arrow.hidden = true
      return
    }

    this.gesture.hidden = true
    const centerX = rect.left - view.left + rect.width / 2
    const centerY = rect.top - view.top + rect.height / 2
    // 버튼 모양 그대로 (동그란 버튼은 동그랗게, 긴 버튼은 알약 모양으로)
    const spotWidth = rect.width + SPOT_PADDING * 2
    const spotHeight = rect.height + SPOT_PADDING * 2
    this.placeSpot(centerX, centerY, spotWidth, spotHeight)

    // 버튼이 화면 아래쪽이면 말풍선을 위에, 위쪽이면 아래에
    const above = centerY > view.height / 2
    const gap = spotHeight / 2 + 16
    const top = above ? centerY - gap - tipHeight : centerY + gap
    const left = Math.min(view.width - tipWidth - EDGE, Math.max(EDGE, centerX - tipWidth / 2))
    this.tip.style.left = `${left}px`
    this.tip.style.top = `${Math.min(view.height - tipHeight - EDGE, Math.max(EDGE, top))}px`
    this.arrow.hidden = false
    this.arrow.classList.toggle('walkthrough__arrow--down', above)
    this.arrow.style.left = `${Math.min(tipWidth - 22, Math.max(22, centerX - left))}px`
  }

  private placeSpot(x: number, y: number, width: number, height: number): void {
    this.spot.style.left = `${x - width / 2}px`
    this.spot.style.top = `${y - height / 2}px`
    this.spot.style.width = `${width}px`
    this.spot.style.height = `${height}px`
    this.spot.style.borderRadius = `${Math.min(width, height) / 2}px`
    this.spot.classList.toggle('walkthrough__spot--ring', width > 0)
  }

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') this.close()
    else if (event.key === 'ArrowRight' || event.key === 'Enter') this.next()
  }
}

let styleInjected = false

/** 이 기능 전용 스타일. 큰 style.css와 따로 두어 다른 작업과 겹치지 않게 한다 */
function injectStyle(): void {
  if (styleInjected) return
  styleInjected = true
  const style = document.createElement('style')
  style.textContent = `
    .walkthrough {
      position: absolute;
      inset: 0;
      z-index: 40;
      overflow: hidden;
      touch-action: none;
      -webkit-tap-highlight-color: transparent;
    }
    .walkthrough[hidden] { display: none; }

    /* 밝힌 자리: 둘레 그림자로 나머지 화면을 어둡게 덮는다 */
    .walkthrough__spot {
      position: absolute;
      box-shadow: 0 0 0 200vmax rgb(6 10 7 / 72%);
      transition: left 320ms ease, top 320ms ease, width 320ms ease, height 320ms ease, border-radius 320ms ease;
      pointer-events: none;
    }
    .walkthrough__spot--ring::after {
      content: '';
      position: absolute;
      inset: -4px;
      border: 2px solid rgb(255 255 255 / 85%);
      border-radius: inherit;
      animation: walkthrough-pulse 1.6s ease-out infinite;
    }
    @keyframes walkthrough-pulse {
      0% { transform: scale(1); opacity: 0.9; }
      100% { transform: scale(1.18); opacity: 0; }
    }

    /* 가운데 안내의 손가락 자리 */
    .walkthrough__gesture { position: absolute; width: 0; height: 0; pointer-events: none; }
    .walkthrough__gesture[hidden] { display: none; }
    .walkthrough__gesture span {
      position: absolute;
      left: -18px;
      top: -18px;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: rgb(255 255 255 / 90%);
      box-shadow: 0 0 0 8px rgb(255 255 255 / 22%);
    }
    .walkthrough__gesture--swipe span { animation: walkthrough-swipe 2s ease-in-out infinite; }
    .walkthrough__gesture--tap span { animation: walkthrough-tap 1.4s ease-in-out infinite; }
    @keyframes walkthrough-swipe {
      0% { transform: translateX(-60px); opacity: 0; }
      15% { opacity: 1; }
      70% { transform: translateX(60px); opacity: 1; }
      100% { transform: translateX(60px); opacity: 0; }
    }
    @keyframes walkthrough-tap {
      0%, 100% { transform: scale(1); }
      40% { transform: scale(0.78); box-shadow: 0 0 0 16px rgb(255 255 255 / 12%); }
    }

    /* 말풍선 */
    .walkthrough__tip {
      position: absolute;
      box-sizing: border-box;
      padding: 1rem 1.1rem 0.85rem;
      border-radius: 1rem;
      background: var(--surface, #fff);
      color: var(--brand-ink, #1a1a1a);
      box-shadow: 0 12px 32px rgb(0 0 0 / 28%);
      word-break: keep-all;
      transition: left 320ms ease, top 320ms ease;
    }
    .walkthrough__tip.is-entering { animation: walkthrough-in 260ms ease both; }
    @keyframes walkthrough-in {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: none; }
    }
    .walkthrough__arrow {
      position: absolute;
      top: -7px;
      width: 14px;
      height: 14px;
      margin-left: -7px;
      background: inherit;
      transform: rotate(45deg);
      border-radius: 2px;
    }
    .walkthrough__arrow--down { top: auto; bottom: -7px; }
    .walkthrough__arrow[hidden] { display: none; }
    .walkthrough__count {
      margin: 0 0 0.2rem;
      color: var(--ink-muted, #6e6e6e);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.04em;
    }
    .walkthrough__title { margin: 0 0 0.35rem; font-size: 1.05rem; font-weight: 800; }
    .walkthrough__body { margin: 0; font-size: 0.9rem; line-height: 1.55; }
    .walkthrough__footer {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.9rem;
    }
    .walkthrough__skip {
      justify-self: start;
      padding: 0.5rem 0.2rem;
      border: 0;
      background: none;
      color: var(--ink-muted, #6e6e6e);
      font: inherit;
      font-size: 0.82rem;
      cursor: pointer;
    }
    .walkthrough__skip[hidden] { visibility: hidden; display: block; }
    .walkthrough__dots { display: flex; gap: 6px; }
    .walkthrough__dots i {
      width: 6px;
      height: 6px;
      border-radius: 3px;
      background: var(--brand-line, #ccc);
      transition: width 200ms ease, background 200ms ease;
    }
    .walkthrough__dots i.is-active { width: 18px; background: var(--brand-deep, #081b0d); }
    .walkthrough__next {
      justify-self: end;
      min-height: 40px;
      padding: 0.5rem 1rem;
      border: 0;
      border-radius: 999px;
      background: var(--brand-deep, #081b0d);
      color: #fff;
      font: inherit;
      font-size: 0.88rem;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }
    @media (prefers-reduced-motion: reduce) {
      .walkthrough__spot, .walkthrough__tip { transition: none; }
      .walkthrough__spot--ring::after, .walkthrough__gesture span, .walkthrough__tip.is-entering { animation: none; }
    }
  `
  document.head.append(style)
}
