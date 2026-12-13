import type { ArtworkSide } from '../types.ts'

export type FrameStyle = 'thin-wood' | 'white-mat' | 'none'

/** Data-only description of a work, ready to be replaced by CMS or API data later. */
export interface ArtworkConfig {
  id: string
  /** URL relative to the Vite public directory. 벽에 거는 사진(작은 크기) */
  imageUrl: string
  /** 확대 화면에서 보여 줄 원본 (없으면 imageUrl). 벽에는 작은 사진을 써서 데이터를 아낀다 */
  fullImageUrl?: string
  /** 어두운 작은 방(마술쇼 동굴) 안 사진: 방 전체의 은은한 빛을 이만큼만 받는다 (0.2 = 20%). 스포트 조명은 그대로 */
  ambientLight?: number
  title: string
  artist: string
  comment?: string
  placement: {
    wallId: string
    side: ArtworkSide
    /** Horizontal offset from the wall centre, along its local X axis. */
    offsetX: number
    /** Height of the photo centre above the floor. */
    centerHeight?: number
  }
  /** Photo width in world metres; its height follows the source image ratio. */
  width: number
  /**
   * 벽에 보이는 높이(m). 정하면 사진 비율 대신 이 높이를 쓴다 (그리드 · 모자이크 칸 맞추기용).
   * crop과 함께 써서 칸 비율에 맞게 잘라 보여 준다.
   */
  height?: number
  /**
   * 사진의 일부만 벽에 보여 줄 때 (캡처 검정 테두리 제거, 칸에 맞추기).
   * 원본 기준 비율(0~1), 왼쪽 위가 (0, 0). 확대 화면에서는 원본 전체가 보인다.
   */
  crop?: { x: number; y: number; width: number; height: number }
  frameStyle: FrameStyle
}

/** A future multiplayer visitor can reserve one of these IDs before walking to it. */
export interface ViewingSpot {
  id: string
  artworkId: string
  position: { x: number; z: number }
}
