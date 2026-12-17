export interface CameraAutoSwingConfig {
  /** Turn the camera toward open space automatically when walls squeeze it. */
  enabled: boolean
  /** Start swinging when the free distance drops below this share of the zoom distance. */
  triggerRatio: number
  /** A direction counts as open when it has at least this share of the zoom distance. */
  satisfiedRatio: number
  /** Furthest the camera will swing to either side, in radians. */
  maximumAngle: number
  /** Angular spacing of the candidate directions that are tested, in radians. */
  searchStep: number
  /** When nothing is fully open, a direction must gain this many metres to be worth turning to. */
  minimumGain: number
  /** Turning speed in radians per second. */
  speed: number
  /** Seconds between open-direction searches. */
  searchInterval: number
}

export interface ThirdPersonCameraConfig {
  /** Seconds after a manual camera drag during which auto-swing stays out of the way. */
  autoSwingDelayAfterManual: number
  autoSwing: CameraAutoSwingConfig
  /** Half-width of the camera's collision probe; keeps the lens off walls it would graze. */
  collisionRadius: number
  /** Camera near plane in metres; smaller means less of the wall can slip into view. */
  nearClip: number
  /** Initial camera-to-focus distance in metres. */
  distance: number
  /** 위아래 화각(도). 가로로 넓은 화면(데스크톱)은 이 값을 그대로 쓴다. */
  fieldOfView: number
  /**
   * 좌우로 최소한 이만큼(도)은 보이게 한다. 세로로 긴 휴대폰에서 위아래 화각만 고정하면
   * 좌우가 너무 좁아져 벽이 코앞처럼 보이므로, 이 값을 맞추도록 위아래 화각을 넓힌다.
   */
  minimumHorizontalFieldOfView: number
  /** 위아래 화각의 상한(도). 너무 넓어져 가장자리가 늘어나 보이지 않게 막는다. */
  maximumFieldOfView: number
  /** Raises the camera's look target above the character head for artwork-first framing. */
  focusHeightOffset: number
  initialAzimuth: number
  /** Initial viewing pitch relative to horizontal; negative looks downward. */
  initialPitch: number
  maximumZoomDistance: number
  /** Highest view pitch relative to horizontal. */
  maximumPitch: number
  /** Preferred lower camera distance; physical geometry takes priority in tighter spaces. */
  minimumCollisionDistance: number
  /** Lowest view pitch relative to horizontal. */
  minimumPitch: number
  /**
   * (휴대폰 버드뷰) 벽 때문에 카메라가 캐릭터 쪽으로 당겨질수록 보는 각도를 이 값으로 눕힌다.
   * 가까이 붙은 채 아래를 내려다보면 바닥만 보이기 때문. 없으면(PC) 각도를 바꾸지 않는다.
   */
  closeUpPitch?: number
  minimumZoomDistance: number
  occlusionPadding: number
  /** Fixed vertical placement of the camera around the tracked character. */
  orbitElevation: number
  /** 작은 방(마술쇼 동굴)처럼 천장이 낮은 곳에서 쓰는 카메라 높이 각도. */
  smallRoomOrbitElevation: number
  cameraDistanceSmoothing: number
  rotationSensitivity: number
  rotationSmoothing: number
  verticalRotationSensitivity: number
  wheelZoomSensitivity: number
  zoomSmoothing: number
}

export interface CameraInteractionConfig {
  /** Pointer travel required before a left press becomes a camera drag. */
  dragThreshold: number
  /** Browser wheel line units converted to pixel-like units for consistent zoom. */
  wheelLineSize: number
}

/**
 * Visitor camera composition. Adjust these values without changing input or
 * character code when refining the final exhibition viewing distance.
 */
export const VISITOR_CAMERA_CONFIG: ThirdPersonCameraConfig = {
  autoSwingDelayAfterManual: 1.2,
  autoSwing: {
    enabled: true,
    triggerRatio: 0.7,
    satisfiedRatio: 0.9,
    maximumAngle: (120 * Math.PI) / 180,
    searchStep: (10 * Math.PI) / 180,
    minimumGain: 0.4,
    speed: (95 * Math.PI) / 180,
    searchInterval: 0.12,
  },
  collisionRadius: 0.25,
  nearClip: 0.05,
  distance: 4.5,
  fieldOfView: 56,
  minimumHorizontalFieldOfView: 32,
  maximumFieldOfView: 80,
  focusHeightOffset: 0.8,
  initialAzimuth: 0,
  initialPitch: (-12 * Math.PI) / 180,
  maximumZoomDistance: 6,
  maximumPitch: (15 * Math.PI) / 180,
  minimumCollisionDistance: 1.1,
  minimumPitch: (-25 * Math.PI) / 180,
  minimumZoomDistance: 3,
  occlusionPadding: 0.22,
  orbitElevation: (15 * Math.PI) / 180,
  smallRoomOrbitElevation: (12 * Math.PI) / 180,
  cameraDistanceSmoothing: 12,
  rotationSensitivity: 0.0044,
  rotationSmoothing: 14,
  verticalRotationSensitivity: 0.0033,
  wheelZoomSensitivity: 0.01,
  zoomSmoothing: 14,
}

/**
 * 휴대폰(손가락으로 쓰는 기기) 시점: 살짝 위에서 내려다보는 버드뷰 (2026-12).
 * 휴대폰은 손가락으로 밀어 시점을 돌리기가 PC 마우스만큼 정확하지 않아서,
 * 처음부터 캐릭터 뒤 높은 곳에서 방이 넓게 내려다보이게 두고 위아래로는 거의 움직이지 않게 한다.
 * - 카메라: 캐릭터에서 6.2m, 36° 위 (천장 6.4m 아래에 들어오는 높이)
 * - 보는 각도: 30° 아래. 위아래로 밀어도 -42° ~ -18° 사이에서만, 느리게 움직인다
 * - 벽에 막혀 카메라가 캐릭터 쪽으로 당겨지면 보는 각도도 -8°까지 눕혀 벽의 글 · 사진이 보이게 한다
 * - 좌우로 밀어 방향 돌리기는 그대로
 * PC(마우스)는 VISITOR_CAMERA_CONFIG 그대로 쓴다.
 */
export const MOBILE_BIRD_VIEW: Partial<ThirdPersonCameraConfig> = {
  distance: 6.2,
  minimumZoomDistance: 4.5,
  maximumZoomDistance: 7,
  orbitElevation: (36 * Math.PI) / 180,
  initialPitch: (-30 * Math.PI) / 180,
  minimumPitch: (-42 * Math.PI) / 180,
  maximumPitch: (-18 * Math.PI) / 180,
  verticalRotationSensitivity: 0.0012,
  closeUpPitch: (-8 * Math.PI) / 180,
}

/** 휴대폰이면 버드뷰 값을 덮어쓴 설정, PC면 받은 설정 그대로 */
export function cameraConfigForDevice(config: ThirdPersonCameraConfig): ThirdPersonCameraConfig {
  const touch = typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches ?? false)
  return touch ? { ...config, ...MOBILE_BIRD_VIEW } : config
}

export const CAMERA_INTERACTION_CONFIG: CameraInteractionConfig = {
  dragThreshold: 6,
  wheelLineSize: 16,
}
