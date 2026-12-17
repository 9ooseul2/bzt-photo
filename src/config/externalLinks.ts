// 굿즈샵 주문 페이지 (구글 앱스 스크립트). 주소가 바뀌면 이 줄만 고친다.
export const GIFT_SHOP_URL = 'https://script.google.com/macros/s/AKfycbxjbHU6ou55P-Rh0o6bVvlLH87HzxEGQHYxYiJ3ZTHStMYceuopZc9D4zlWKUBxLlE/exec'

/** 방명록 테이블 위 떠 있는 오브제로 가는 인스타그램 계정 (GuestbookLinkObjects) */
export interface InstagramLink {
  id: 'non-ordinary-library' | 'beeeezit'
  handle: string
  url: string
}

export const GUESTBOOK_INSTAGRAM_LINKS: readonly InstagramLink[] = [
  { id: 'non-ordinary-library', handle: 'non.ordinary.library', url: 'https://www.instagram.com/non.ordinary.library/' },
  { id: 'beeeezit', handle: 'beeeezit', url: 'https://www.instagram.com/beeeezit/' },
]
