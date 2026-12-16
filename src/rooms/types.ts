import type { BenchConfig } from '../scenes/exhibition/benches/RoomBenches.ts'
import type { WallTextConfig } from '../scenes/exhibition/wallTexts.ts'
import type { FloorMarkSpot } from '../scenes/exhibition/floorMarks.ts'
import type { CaveConfig } from '../scenes/exhibition/cave/CaveCorner.ts'
import type { ArtworkConfig } from '../scenes/exhibition/artworks/types.ts'
import type { ExhibitionRoomConfig } from '../scenes/exhibition/types.ts'
import type { RoomIntroConfig } from '../scenes/exhibition/roomIntro/types.ts'
import type { RoomPropConfig } from '../scenes/exhibition/props/types.ts'
import type { PortalConfig } from '../scenes/portals/types.ts'
import type { CinemaConfig } from '../scenes/exhibition/cinema/types.ts'

/** Optional room-level material overrides; omitted values retain gallery one defaults. */
export interface RoomAppearanceConfig {
  wallColor: string
  ceilingColor: string
  floorColor: string
  floorRoughness: number
  /** 'loop': 루프 카펫 질감 (코드로 만든 무늬, 이미지 파일 없음). 없으면 단색 바닥 */
  floorTexture?: 'loop'
}

/** Optional room-level illumination. A defined room controls whether it has a key light. */
export interface RoomLightingConfig {
  background: string
  hemisphere: {
    sky: string
    ground: string
    intensity: number
  }
  keyLight?: {
    color: string
    intensity: number
    castShadow: boolean
  }
  trackLighting?: boolean
}

/**
 * All content owned by one exhibition room. Future appearance, lighting, and
 * prop options belong alongside this data without changing scene consumers.
 */
export interface ExhibitionRoomDefinition {
  id: string
  displayName: string
  config: ExhibitionRoomConfig
  portals: readonly PortalConfig[]
  artworks: readonly ArtworkConfig[]
  intros: readonly RoomIntroConfig[]
  appearance?: RoomAppearanceConfig
  lighting?: RoomLightingConfig
  props?: readonly RoomPropConfig[]
  /** 영상관: 스크린과 의자 */
  cinema?: CinemaConfig
  /** 마술쇼 동굴 같은 작은 안쪽 방 */
  cave?: CaveConfig
  /** 바닥 '>' 안내 표시 위치 */
  floorMarks?: readonly FloorMarkSpot[]
  /** 구역 글 벽면 (관 색으로 칠한 구간 + 글) */
  wallTexts?: readonly WallTextConfig[]
  /** 앉아서 벽 글을 읽는 벤치 (4관 광장) */
  benches?: readonly BenchConfig[]
}
