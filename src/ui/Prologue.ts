/**
 * 전시 서문 화면 (캐릭터를 만든 뒤, 1관에 들어가기 전). 처음 온 방문자에게 한 번만 보여 준다.
 * 까만 화면에 전시 서문 「사랑의 반경」 본문이 묶음별로 차례로 빛을 띠며 떠오르고,
 * 그동안 뒤에서 1관과 사진을 미리 불러 둔다. 마지막 문장까지 뜨고 준비가 끝나면
 * "5초 뒤 입장합니다" → 4 → … → 1 → 서문이 사라지며 전시장 시작 (COUNTDOWN_SECONDS).
 * 글 원문: 엑셀 「(1) 개요」 시트 0번 공통(도입) 전시 서문. 묶음 = 원문 2 · 2 · 2 · 1줄
 * 한 줄 안의 '\n'은 휴대폰(좁은 화면)에서만 줄을 바꾸는 자리 (PC에서는 띄어쓰기로 이어짐)
 */
const PROLOGUE_GROUPS: readonly (readonly string[])[] = [
  [
    "사랑이 '나'에게서 출발해 한 사람, 곁의 사람들, 세상으로 넓어진 1년.",
    '우리가 비서재 안에서 서로에게 느꼈던 비정형의 온기는 나와 우리를 넘어 어디까지 닿았을까요?',
  ],
  [
    '돌아보니 우리는 매달 사랑을 고민하고 있었습니다.',
    '나를 허락하는 일에서 시작한 그 고민은 깊어질수록 더 먼 곳의 이들을 향했습니다.',
  ],
  [
    '이 전시는 그 반경을 따라 걷습니다.',
    '우리 속에서 나를 이해하는 일에서,\n세계 안에서 서로를 사랑하는 일로.',
    '관람 순서는 자유입니다.',
  ],
  ['다만 어느 방에서든 유머와 사랑을 잃지 마세요.'],
]

/** 첫 묶음이 뜨기까지(ms) · 묶음 사이 간격(ms, 읽는 시간) · 묶음이 또렷해지는 시간(ms, style.css와 같게) */
const FIRST_DELAY = 700
const GROUP_INTERVAL = 4200
const FADE_IN = 1600
/** 마지막 문장이 뜬 뒤 입장까지 초 */
const COUNTDOWN_SECONDS = 5
/** 서문을 본 적 있는지 기억하는 브라우저 저장 이름 */
const SEEN_KEY = 'bzt-prologue-seen'

/** 이 브라우저에서 서문을 처음 보는지 (주소 끝에 ?prologue를 붙이면 언제나 다시 보여 줌: 팀 확인용) */
export function shouldShowPrologue(): boolean {
  if (new URLSearchParams(window.location.search).has('prologue')) return true
  try {
    return window.localStorage.getItem(SEEN_KEY) !== '1'
  } catch {
    return true
  }
}

function rememberPrologueSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, '1')
  } catch {
    // 저장이 막힌 브라우저(시크릿 모드 등)에서는 다음에 또 보일 수 있다
  }
}

export class Prologue {
  private readonly host: HTMLElement
  private readonly groups: HTMLElement[]
  private readonly status: HTMLElement
  private timers: number[] = []
  private allShown = false
  private ready = false
  private countingDown = false
  private resolveClosed: (() => void) | undefined

  constructor(parent: HTMLElement) {
    this.host = document.createElement('section')
    this.host.className = 'prologue'
    this.host.hidden = true
    this.host.setAttribute('aria-label', '전시 서문')
    this.host.innerHTML = `
      <div class="prologue__text"></div>
      <div class="prologue__footer">
        <p class="prologue__status" aria-live="polite" hidden></p>
      </div>
    `
    const text = this.host.querySelector<HTMLElement>('.prologue__text')!
    this.groups = PROLOGUE_GROUPS.map((lines) => {
      const group = document.createElement('div')
      group.className = 'prologue__group'
      for (const line of lines) {
        const paragraph = document.createElement('p')
        line.split('\n').forEach((part, index) => {
          if (index > 0) {
            // 휴대폰에서만 줄바꿈 (PC에서는 숨겨지고 앞의 띄어쓰기로 이어짐)
            paragraph.append(' ')
            const lineBreak = document.createElement('br')
            lineBreak.className = 'prologue__mobile-break'
            paragraph.append(lineBreak)
          }
          paragraph.append(part)
        })
        group.append(paragraph)
      }
      text.append(group)
      return group
    })
    this.status = this.host.querySelector<HTMLElement>('.prologue__status')!
    parent.append(this.host)
  }

  /** 서문을 띄우고, 서문이 끝나 전시장으로 들어갈 때 끝나는 약속을 돌려준다 */
  show(): Promise<void> {
    this.clearTimers()
    this.allShown = false
    this.ready = false
    this.countingDown = false
    for (const group of this.groups) group.classList.remove('prologue__group--shown')
    this.host.classList.remove('prologue--leaving')
    this.status.hidden = true
    this.host.hidden = false
    this.groups.forEach((group, index) => {
      this.timers.push(window.setTimeout(() => group.classList.add('prologue__group--shown'), FIRST_DELAY + GROUP_INTERVAL * index))
    })
    // 마지막 묶음이 또렷해진 뒤부터 입장 안내
    const lastShownAt = FIRST_DELAY + GROUP_INTERVAL * (this.groups.length - 1) + FADE_IN
    this.timers.push(window.setTimeout(() => {
      this.allShown = true
      this.update()
    }, lastShownAt))
    return new Promise<void>((resolve) => {
      this.resolveClosed = resolve
    })
  }

  /** 뒤에서 전시장 준비(사진 불러오기)가 끝났을 때 */
  setReady(): void {
    this.ready = true
    this.update()
  }

  /** 준비 중 문제가 생기면 서문을 바로 닫는다 (오류 안내가 보이게) */
  dismiss(): void {
    this.clearTimers()
    this.host.hidden = true
    this.resolveClosed = undefined
  }

  private update(): void {
    if (!this.allShown || this.countingDown) return
    this.status.hidden = false
    if (!this.ready) {
      // 다 읽었는데 사진이 아직이면 잠깐 기다림
      this.status.textContent = '전시장을 준비하고 있어요'
      this.status.classList.add('prologue__status--waiting')
      return
    }
    this.countingDown = true
    this.status.classList.remove('prologue__status--waiting')
    for (let second = COUNTDOWN_SECONDS; second >= 1; second -= 1) {
      this.timers.push(window.setTimeout(() => {
        this.status.textContent = `${second}초 뒤 입장합니다`
      }, (COUNTDOWN_SECONDS - second) * 1000))
    }
    this.timers.push(window.setTimeout(() => this.close(), COUNTDOWN_SECONDS * 1000))
  }

  private close(): void {
    this.clearTimers()
    rememberPrologueSeen()
    this.host.classList.add('prologue--leaving')
    window.setTimeout(() => {
      this.host.hidden = true
      this.host.classList.remove('prologue--leaving')
      const resolve = this.resolveClosed
      this.resolveClosed = undefined
      resolve?.()
    }, 700)
  }

  private clearTimers(): void {
    for (const timer of this.timers) window.clearTimeout(timer)
    this.timers = []
  }
}
