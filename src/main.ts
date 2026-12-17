import './style.css'
import { App } from './core/App.ts'
import { showInAppGate } from './inAppGate.ts'
import { initAnalytics } from './analytics.ts'

const appElement = document.querySelector<HTMLDivElement>('#app')

if (!appElement) {
  throw new Error('Application root element (#app) was not found.')
}

// 카카오톡·인스타그램 앱 안에서 열었으면 "브라우저에서 열어 주세요" 화면만 보여 주고 전시는 시작하지 않는다
if (!showInAppGate(appElement)) {
  keepViewportAtTop()
  blockBrowserTouchGestures()
  // 방문 통계 (공개 주소에서만, 사용 안내는 첫 화면 맨 아래)
  initAnalytics()
  const app = new App(appElement)
  app.start()
}

/**
 * iOS Safari(특히 iOS 26)는 키보드를 닫거나 화면을 쓸어 올린 뒤 페이지가 위로 밀린 채 남는 일이 있다.
 * 그러면 방명록·꾸미기 버튼이 시계와 다이내믹 아일랜드 아래로 들어간다.
 * 이 사이트는 페이지 자체가 스크롤될 일이 없으므로, 밀려 있으면 맨 위로 되돌린다.
 * 글을 입력하는 중에는 키보드 위로 입력창을 보여 주려는 동작이라 건드리지 않는다.
 */
function keepViewportAtTop(): void {
  const isTyping = () => {
    const active = document.activeElement
    return active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || (active instanceof HTMLElement && active.isContentEditable)
  }
  const reset = () => {
    if (isTyping()) return
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0)
    if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0
    if (document.body.scrollTop !== 0) document.body.scrollTop = 0
  }
  // 키보드가 닫힌 직후에는 Safari가 화면 크기를 다시 계산하는 중이라 조금 기다렸다가 맞춘다.
  document.addEventListener('focusout', () => {
    window.setTimeout(reset, 60)
    window.setTimeout(reset, 350)
  })
  window.visualViewport?.addEventListener('resize', reset)
  window.addEventListener('scroll', reset, { passive: true })
  window.addEventListener('orientationchange', () => window.setTimeout(reset, 300))
}

/**
 * 브라우저가 스스로 하는 터치 동작 중 전시 조작과 부딪히는 것을 막는다. (CSS 쪽은 style.css "모바일 터치 정리")
 * 1) iOS Safari는 viewport의 maximum-scale=1을 무시하고 두 손가락으로 페이지 전체를 확대한다.
 *    버튼·안내창 위에서 핀치하면 화면이 확대된 채 남아 조작이 먹히지 않던 원인이다.
 *    전시장 화면과 사진 보기의 확대·축소는 사이트가 직접 처리하므로 영향이 없다.
 * 2) 터치 기기에서 길게 누르면 뜨는 메뉴(이미지 저장·복사 등)를 막는다.
 *    글 쓰는 칸, 벽 글 읽기 카드, 인증샷 미리보기 사진은 그대로 둔다. PC 마우스 오른쪽 클릭은 건드리지 않는다.
 */
function blockBrowserTouchGestures(): void {
  const preventDefault = (event: Event) => event.preventDefault()
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, preventDefault, { passive: false })
  }

  if (!window.matchMedia('(pointer: coarse)').matches) return
  const allowMenu = 'input, textarea, [contenteditable="true"], .artwork-viewer__reading, .photo-preview__image'
  document.addEventListener('contextmenu', (event) => {
    const target = event.target
    if (target instanceof Element && target.closest(allowMenu)) return
    event.preventDefault()
  })
}
