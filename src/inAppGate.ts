import inviteDrawingUrl from './assets/entry/invite-drawing.jpg'

/*
 * 카카오톡 · 인스타그램 앱 안의 브라우저(인앱 브라우저)로 들어오면 전시 대신 "브라우저에서 열어 주세요" 화면만 보여 준다.
 * (결정: mobile-uxui/decisions/D08. 2026-12 카카오톡까지 넓힘)
 *
 * 왜 막는가
 * - 인앱 브라우저에서는 인증샷 저장·공유 버튼이 막히는 경우가 많다.
 * - 앱마다 저장 공간이 따로라서, 인앱에서 만든 닉네임·캐릭터가 외부 브라우저로 이어지지 않는다.
 *   그래서 방명록에서 막힌 뒤에 옮기라고 하면 처음부터 다시 해야 한다. 들어오자마자 옮기게 한다.
 *
 * 판별 원칙
 * - User-Agent에 앱 이름(KAKAOTALK, Instagram)이 분명히 있을 때만 막는다. 애매하면 평소처럼 입장 화면을 보여 준다.
 * - 열자마자 저절로 다른 브라우저로 넘기지 않는다. 반드시 버튼을 눌렀을 때만 시도한다 (D08 "하지 않는 것").
 *
 * PC에서 이 화면을 미리 보려면 주소 끝에 ?inapp=kakao 또는 ?inapp=instagram 을 붙인다.
 */

type InAppKind = 'kakao' | 'instagram'

const APP_NAME: Record<InAppKind, string> = { kakao: '카카오톡', instagram: '인스타그램' }

function detectInApp(): InAppKind | undefined {
  const preview = new URLSearchParams(window.location.search).get('inapp')
  if (preview === 'kakao' || preview === 'instagram') return preview
  const ua = navigator.userAgent
  if (/KAKAOTALK/i.test(ua)) return 'kakao'
  if (/Instagram/.test(ua)) return 'instagram'
  return undefined
}

function isIos(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
}

/** 외부 브라우저로 넘길 주소 (미리보기용 ?inapp= 은 뺀다) */
function siteUrl(): URL {
  const url = new URL(window.location.href)
  url.searchParams.delete('inapp')
  return url
}

/** 버튼을 눌렀을 때 시도할 "다른 브라우저로 열기" 주소 */
function externalOpenHref(kind: InAppKind, ios: boolean): string {
  const url = siteUrl()
  // 카카오톡은 아이폰·안드로이드 모두 공식 주소로 기본 브라우저를 열 수 있다
  if (kind === 'kakao') return `kakaotalk://web/openExternal?url=${encodeURIComponent(url.href)}`
  // 인스타그램 아이폰: iOS 17 이상 Safari에서 열기 시도 (안 될 수 있어 단계 안내를 함께 둔다)
  if (ios) return `x-safari-${url.href}`
  // 인스타그램 안드로이드: 기본 브라우저 열기 시도
  return `intent://${url.host}${url.pathname}${url.search}${url.hash}#Intent;scheme=https;end`
}

/**
 * 인앱 브라우저면 안내 화면을 띄우고 true를 돌려준다. (그때는 전시를 시작하지 않는다)
 * 일반 브라우저면 아무것도 하지 않고 false.
 */
export function showInAppGate(root: HTMLElement): boolean {
  const kind = detectInApp()
  if (!kind) return false

  const ios = isIos()
  const browserName = ios ? 'Safari' : '브라우저'
  const appName = APP_NAME[kind]
  const steps = kind === 'instagram'
    ? ['오른쪽 위 <b>···</b> 를 누르세요', `<b>"외부 브라우저에서 열기"</b>를 누르세요`]
    : ['화면의 <b>⋮</b> 또는 <b>공유</b> 메뉴를 누르세요', `<b>"다른 브라우저로 열기"</b>를 누르세요`]

  injectStyle()
  document.title = '브라우저에서 열어 주세요 - 2026 비서재 사진전'
  root.innerHTML = `
    <main class="inapp-gate" data-kind="${kind}">
      ${kind === 'instagram' ? '<div class="inapp-gate__arrow" aria-hidden="true">↗</div>' : ''}
      <div class="inapp-gate__card">
        <img class="inapp-gate__image" src="${inviteDrawingUrl}" alt="">
        <p class="inapp-gate__eyebrow">2026 비서재 사진전</p>
        <p class="inapp-gate__exhibition">비정형 온기 : 사랑의 반경</p>
        <h1 class="inapp-gate__title">${browserName}에서 열어 주세요</h1>
        <p class="inapp-gate__body">
          ${appName} 안에서는 인증샷을 저장할 수 없고, 전시실이 좁게 보여요.
          ${browserName}에서 열면 전시를 끝까지 제대로 즐길 수 있어요.
        </p>
        <button class="inapp-gate__primary" type="button">${browserName}로 바로 열기</button>
        <p class="inapp-gate__fail" role="status" hidden>자동으로 열리지 않았어요. 아래 방법으로 열어 주세요.</p>
        <ol class="inapp-gate__steps">
          <li>${steps[0]}</li>
          <li>${steps[1]}</li>
        </ol>
        <button class="inapp-gate__secondary" type="button">링크 복사</button>
        <p class="inapp-gate__copied" role="status" hidden></p>
      </div>
    </main>`

  const primary = root.querySelector<HTMLButtonElement>('.inapp-gate__primary')!
  const fail = root.querySelector<HTMLElement>('.inapp-gate__fail')!
  const stepsList = root.querySelector<HTMLElement>('.inapp-gate__steps')!
  const copyButton = root.querySelector<HTMLButtonElement>('.inapp-gate__secondary')!
  const copied = root.querySelector<HTMLElement>('.inapp-gate__copied')!

  primary.addEventListener('click', () => {
    fail.hidden = true
    let left = false
    const onHide = () => { if (document.hidden) left = true }
    document.addEventListener('visibilitychange', onHide)
    window.location.href = externalOpenHref(kind, ios)
    // 1.5초 안에 화면이 가려지지 않으면 다른 브라우저가 안 열린 것으로 본다
    window.setTimeout(() => {
      document.removeEventListener('visibilitychange', onHide)
      if (left) return
      fail.hidden = false
      stepsList.classList.add('is-highlighted')
    }, 1500)
  })

  copyButton.addEventListener('click', () => {
    const href = siteUrl().href
    const done = () => {
      copied.textContent = `링크를 복사했어요. ${browserName}를 열고 주소창에 붙여 넣어 주세요.`
      copied.hidden = false
    }
    const fallback = () => {
      // 복사가 막힌 앱: 주소를 글자로 보여 주고 길게 눌러 복사하게 한다
      copied.innerHTML = '복사가 막혀 있어요. 아래 주소를 길게 눌러 복사해 주세요.<br><span class="inapp-gate__url"></span>'
      copied.querySelector('span')!.textContent = href
      copied.hidden = false
    }
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(href).then(done, fallback)
    else fallback()
  })

  return true
}

/** 안내 화면 전용 스타일. 전시 스타일(style.css)과 섞이지 않게 이 파일 안에 둔다 */
function injectStyle(): void {
  const style = document.createElement('style')
  style.textContent = `
    .inapp-gate {
      position: fixed; inset: 0; overflow-y: auto;
      display: flex;
      padding: max(3.5rem, env(safe-area-inset-top)) 1.25rem max(1.5rem, env(safe-area-inset-bottom));
      background: var(--brand-paper, #e3dfdb); color: var(--brand-ink, #1a1a1a);
      font-family: -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif;
      word-break: keep-all;
    }
    .inapp-gate__arrow {
      position: fixed; top: max(0.5rem, env(safe-area-inset-top)); right: 1.1rem;
      font-size: 2.2rem; line-height: 1; color: var(--brand-deep, #081b0d);
      animation: inapp-gate-bob 1.2s ease-in-out infinite;
    }
    @keyframes inapp-gate-bob { 50% { transform: translate(3px, -6px); } }
    @media (prefers-reduced-motion: reduce) { .inapp-gate__arrow { animation: none; } }
    .inapp-gate__card {
      width: 100%; max-width: 22rem; margin: auto; padding: 1.5rem 1.25rem;
      border-radius: 1rem; background: var(--surface, #fff); text-align: center;
      box-shadow: 0 10px 30px rgb(0 0 0 / 10%);
    }
    .inapp-gate__image { display: block; width: 100%; max-height: 11rem; object-fit: cover; border-radius: 0.6rem; margin-bottom: 1rem; }
    .inapp-gate__eyebrow { margin: 0; font-size: 0.75rem; color: var(--ink-muted, #666); }
    .inapp-gate__exhibition { margin: 0.15rem 0 1rem; font-size: 0.95rem; font-weight: 700; }
    .inapp-gate__title { margin: 0 0 0.5rem; font-size: 1.3rem; }
    .inapp-gate__body { margin: 0 0 1.25rem; font-size: 0.88rem; line-height: 1.6; color: #444; }
    .inapp-gate__primary, .inapp-gate__secondary {
      display: block; width: 100%; padding: 0.85rem; border-radius: 0.6rem;
      font-size: 0.95rem; font-weight: 700; cursor: pointer;
    }
    .inapp-gate__primary { border: 0; background: var(--brand-deep, #081b0d); color: #fff; }
    .inapp-gate__secondary { margin-top: 0.5rem; border: 1px solid var(--brand-line, #ccc); background: transparent; color: inherit; }
    .inapp-gate__fail { margin: 0.6rem 0 0; font-size: 0.82rem; font-weight: 700; color: #b3261e; }
    .inapp-gate__steps {
      margin: 1rem 0 0.25rem; padding: 0.8rem 0.9rem 0.8rem 2rem; border-radius: 0.6rem;
      background: #f4f2ef; text-align: left; font-size: 0.85rem; line-height: 1.8;
      transition: background 0.2s, box-shadow 0.2s;
    }
    .inapp-gate__steps.is-highlighted { background: #fff3c4; box-shadow: 0 0 0 2px #e0b400 inset; }
    .inapp-gate__copied { margin: 0.6rem 0 0; font-size: 0.8rem; line-height: 1.5; color: #444; }
    .inapp-gate__url { display: inline-block; margin-top: 0.3rem; padding: 0.3rem 0.5rem; border-radius: 0.4rem; background: #f4f2ef; user-select: all; -webkit-user-select: all; word-break: break-all; }
  `
  document.head.append(style)
}
