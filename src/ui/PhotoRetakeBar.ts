/**
 * 인증샷 "다시 찍기" (12-16): 바로 다시 찍지 않고, 카메라 앱처럼 자리 · 시점을 바꿀 기회를 준다.
 * 미리보기를 닫고 화면 위에 작은 띠를 띄운다 → 걷거나 화면을 돌린 뒤 [찍기]를 누르면 그때 찍는다.
 */
export class PhotoRetakeBar {
  private readonly element: HTMLElement
  private readonly onShoot: () => void

  constructor(parent: HTMLElement, onShoot: () => void) {
    this.onShoot = onShoot
    this.element = document.createElement('div')
    this.element.className = 'photo-retake'
    this.element.hidden = true
    this.element.setAttribute('role', 'status')
    this.element.innerHTML = `
      <span class="photo-retake__text">자리와 각도를 바꿔 보세요</span>
      <button class="photo-retake__shoot" type="button">📷 찍기</button>
      <button class="photo-retake__cancel" type="button" aria-label="다시 찍기 그만두기">×</button>`
    this.element.querySelector('.photo-retake__shoot')?.addEventListener('click', () => {
      this.hide()
      this.onShoot()
    })
    this.element.querySelector('.photo-retake__cancel')?.addEventListener('click', () => this.hide())
    parent.append(this.element)
  }

  get isVisible(): boolean {
    return !this.element.hidden
  }

  show(): void {
    this.element.hidden = false
  }

  hide(): void {
    this.element.hidden = true
  }
}
