/**
 * 방문 통계: Google 애널리틱스 4 (12-18).
 *
 * - 공개 주소(2026.non-ordinary-library.com)에서만 켠다. 내 컴퓨터(npm run dev)나 다른 주소에서 돌아다닌 기록은
 *   통계에 섞이지 않는다.
 * - 자동 수집만 쓴다 (방문 수 · 머문 시간 · 유입 경로 · 기기 · 대략적인 지역). 전시 안 행동 이벤트는 보내지 않는다.
 * - 광고용 기능(Google 신호 · 광고 맞춤 설정)은 끈다. 닉네임 · 방명록 내용은 보내지 않는다.
 * - 사용 사실은 첫 화면 맨 아래에 알린다 (EntryScreen의 .entry-privacy). 이 파일을 켜면 그 안내도 함께 있어야 한다.
 */
const MEASUREMENT_ID = 'G-LP6NR2660N'
const PRODUCTION_HOST = '2026.non-ordinary-library.com'

type Gtag = (...args: unknown[]) => void

export function initAnalytics(): void {
  if (window.location.hostname !== PRODUCTION_HOST) return
  const target = window as unknown as { dataLayer?: unknown[]; gtag?: Gtag }
  if (target.gtag) return

  target.dataLayer = target.dataLayer ?? []
  const dataLayer = target.dataLayer
  // gtag.js가 요구하는 모양 그대로 (arguments 객체를 넣어야 함)
  target.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments)
  }
  target.gtag('js', new Date())
  target.gtag('config', MEASUREMENT_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
  document.head.append(script)
}
