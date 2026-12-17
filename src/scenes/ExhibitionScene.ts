import {
  ACESFilmicToneMapping,
  Clock,
  Color,
  DirectionalLight,
  HemisphereLight,
  type Object3D,
  PCFSoftShadowMap,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  MeshStandardMaterial,
} from 'three'
import { VisitorCharacter } from '../characters/VisitorCharacter.ts'
import { CloseCameraFade } from '../characters/CloseCameraFade.ts'
import { JumpButton } from '../controls/JumpButton.ts'
import { KEYBOARD_TURN_SPEED, KeyboardMovementControls } from '../controls/KeyboardMovementControls.ts'
import { MovementInput } from '../controls/MovementInput.ts'
import { VirtualJoystick } from '../controls/VirtualJoystick.ts'
import { createFrogVisitorModel, FROG_VISITOR_CONFIG, KKEBOOK_SEAT_BOTTOM, type FrogVisitorVisual } from '../characters/models/FrogVisitorModel.ts'
import { DestinationMarker } from '../characters/DestinationMarker.ts'
import { GridPathfinder } from '../characters/pathfinding/GridPathfinder.ts'
import { VisitorOverheadDisplay } from '../characters/VisitorOverheadDisplay.ts'
import { EmotionStateStore } from '../user/EmotionState.ts'
import { ThirdPersonCamera } from './cameras/ThirdPersonCamera.ts'
import { CAMERA_INTERACTION_CONFIG, VISITOR_CAMERA_CONFIG } from './cameras/visitorCameraConfig.ts'
import { ExhibitionRoom } from './exhibition/ExhibitionRoom.ts'
import type { FrogCustomization } from '../characters/customization/types.ts'
import { ArtworkGallery, type ArtworkInstance } from './exhibition/artworks/ArtworkGallery.ts'
import { captureArtworkPhoto, captureFreePhoto, type PhotoStage } from '../photo/photoShot.ts'
import { ALREADY_NEAR_DISTANCE, POPUP_DELAY_AFTER_ARRIVAL } from './exhibition/artworks/artworkConfig.ts'
import type { ViewingSpot } from './exhibition/artworks/types.ts'
import { chooseViewingSpot } from './exhibition/artworks/viewingSpots.ts'
import { PortalApproach } from './portals/PortalApproach.ts'
import { PortalSet, type PortalInstance } from './portals/PortalSet.ts'
import type { PortalConfig } from './portals/types.ts'
import { Minimap } from '../ui/Minimap.ts'
import { RoomIntroGallery, type RoomIntroInstance } from './exhibition/roomIntro/RoomIntroGallery.ts'
import type { RoomIntroConfig } from './exhibition/roomIntro/types.ts'
import { getRoomPropNavigationObstacles, RoomProps } from './exhibition/props/RoomProps.ts'
import { TrackLighting } from './exhibition/lighting/TrackLighting.ts'
import { CinemaHall, getCinemaNavigationObstacles, type CinemaSeat } from './exhibition/cinema/CinemaHall.ts'
import { getBenchNavigationObstacles, RoomBenches } from './exhibition/benches/RoomBenches.ts'
import { CaveCorner, getCaveNavigationObstacles } from './exhibition/cave/CaveCorner.ts'
import { FloorMarks } from './exhibition/floorMarks.ts'
import { WallTexts } from './exhibition/wallTexts.ts'
import type { CameraBounds } from './exhibition/types.ts'
import type { ExhibitionRoomDefinition, RoomLightingConfig } from '../rooms/types.ts'
import { RoomNotice } from '../ui/RoomNotice.ts'
import { SeatKeyHint } from '../ui/SeatKeyHint.ts'
import type { OccupancyProvider } from '../services/occupancy.ts'
import { createWallLabels } from './exhibition/debug/wallLabels.ts'
import { RemoteVisitors } from '../realtime/RemoteVisitors.ts'
import type { LocalVisitorSnapshot, SharedRoomHost } from '../realtime/SharedRoomSession.ts'

/**
 * 키보드 Enter 대상 찾기 (12-18): 캐릭터가 바라보는 쪽으로 이 거리(m)까지 여러 높이 · 각도의 선을 쏴서
 * 가장 앞에 있는 문 · 사진 · 벽 글 · 서문을 고른다. 바라보는 것 하나만 고르므로 문과 사진이 가까이 있어도 겹치지 않는다.
 */
const ENTER_KEY_REACH = 3.0
const ENTER_KEY_RAY_HEIGHTS = [0.9, 1.3, 1.7, 2.1, 2.5] as const
const ENTER_KEY_RAY_ANGLES = [0, -0.35, 0.35] as const
/** 찾기는 이 간격(초)마다 (매 프레임 할 필요 없음) */
const ENTER_KEY_SCAN_INTERVAL = 0.12

/** 소파 앞 서는 자리에서 이 거리(m) 안에 있으면 키보드 안내(Space 앉기)를 띄운다 */
const SEAT_KEY_HINT_DISTANCE = 1.0
/** 방에 들어오면 문 앞에서 방 안쪽으로 이만큼(m)까지 들어선 자리에서 시작 (stepIntoRoom) */
const ENTRY_STEP_DISTANCE = 2.4
/** 들어설 길에 벽 · 가구가 있는지 이 간격(m)으로 확인 */
const ENTRY_STEP_INTERVAL = 0.2

interface PointerInteraction {
  button: number
  hasDragged: boolean
  lastX: number
  lastY: number
  pointerId: number
  startX: number
  startY: number
}

interface PendingViewing {
  artwork: ArtworkInstance
  spot: ViewingSpot | undefined
  phase: 'walking' | 'turning' | 'waiting'
  elapsed: number
  hasStartedTurning: boolean
}

/** 의자로 걸어가는 중 */
interface PendingSeat {
  seat: CinemaSeat
}

/** 벽 글로 걸어가는 중 (도착하면 확대 화면에서 글을 연다) */
interface PendingWallText {
  zone: string
  center: Vector3
  elapsed: number
  hasStartedTurning: boolean
  phase: 'walking' | 'turning' | 'waiting'
}

/** 누른 벽 글: 구역 이름 · 누른 자리 · 벽이 바라보는 방향 */
interface WallTextTarget {
  zone: string
  point: Vector3
  normal: Vector3
}

/** 키보드 Enter로 열 수 있는 것 (의자는 Space라 빠짐) */
type EnterKeyTarget = { artwork?: ArtworkInstance; portal?: PortalInstance; roomIntro?: RoomIntroInstance; wallText?: WallTextTarget }

interface PendingRoomIntro {
  elapsed: number
  hasStartedTurning: boolean
  intro: RoomIntroInstance
  phase: 'walking' | 'turning' | 'waiting'
}

export interface ExhibitionSceneOptions {
  /** Spawn normally, or start just inside a named portal while facing into the room. */
  startAt?: 'spawn' | { portalId: string }
}

/**
 * Owns the gallery, visitor input, and the third-person visitor camera.
 */
export class ExhibitionScene implements SharedRoomHost {
  private readonly artworkGallery: ArtworkGallery
  private readonly canvas: HTMLCanvasElement
  private readonly character: VisitorCharacter
  /** 카메라가 바짝 붙으면 깨북이를 반투명하게 */
  private readonly closeCameraFade: CloseCameraFade
  private readonly clock = new Clock()
  private readonly container: HTMLElement
  private readonly destinationMarker: DestinationMarker
  private readonly directMovementCameraDirection = new Vector3()
  private readonly keyboardControls: KeyboardMovementControls
  /** 지난 프레임에 ← → 로 돌고 있었는지 */
  private wasKeyboardTurning = false
  private readonly joystick: VirtualJoystick
  private readonly jumpButton: JumpButton
  private readonly movementInput = new MovementInput()
  private wasDirectMoving = false
  private readonly frogVisual: FrogVisitorVisual
  private readonly emotionState: EmotionStateStore
  private interactionEnabled = true
  private readonly overheadDisplay: VisitorOverheadDisplay
  private hoverAnimationFrameId: number | undefined
  private latestHoverEvent: PointerEvent | undefined
  private readonly minimap: Minimap
  private readonly minimapCameraDirection = new Vector3()
  private readonly onArtworkSelect: (artwork: ArtworkInstance['config']) => void
  private readonly onRoomIntroSelect: (intro: RoomIntroConfig) => void
  private readonly onWallTextSelect: (zone: string) => void
  private readonly onPortalEnter: (portal: PortalConfig) => void
  private readonly pathfinder: GridPathfinder
  private readonly portalApproach: PortalApproach
  private readonly portals: PortalSet
  private readonly pointer = new Vector2()
  private readonly raycaster = new Raycaster()
  private readonly renderer: WebGLRenderer
  private readonly room: ExhibitionRoom
  private readonly roomIntroGallery: RoomIntroGallery
  private readonly roomProps: RoomProps
  private readonly scene = new Scene()
  private readonly thirdPersonCamera: ThirdPersonCamera
  /** Walls/ceiling plus portal frames and furniture, so the camera never passes through them. */
  private readonly cameraOccluders: readonly Object3D[]
  private readonly trackLighting: TrackLighting | undefined
  /** 영상관일 때만 있음 */
  private readonly cinema: CinemaHall | undefined
  /** 전시실 벤치 (4관 광장): 앉아서 벽 글을 읽는 자리 */
  private readonly benches: RoomBenches | undefined
  private readonly cave: CaveCorner | undefined
  private readonly floorMarks: FloorMarks
  private readonly wallTexts: WallTexts
  private pendingSeat: PendingSeat | undefined
  /** 지금 앉아 있는 의자 */
  private seatedAt: CinemaSeat | undefined
  /** 소파에 앉은 시각 (같은 소파를 동시에 골랐을 때 먼저 앉은 사람이 남음) */
  private seatedSince = 0
  /** "다른 관람객이 앉아 있어요" 안내 */
  private seatTakenNotice: RoomNotice | undefined
  /** 같은 방에 있는 다른 방문자 개구리 (실시간 함께 있기, 영상관에서만 채워짐) */
  readonly remoteVisitors: RemoteVisitors
  /** 영상관 입장 안내 문구 */
  private readonly roomNotice: RoomNotice | undefined
  /** 키보드로 다니는 관람객용 "Space 앉기" 안내 */
  private readonly seatKeyHint: SeatKeyHint | undefined
  /** 키보드: 문 앞에 서면 "Enter 들어가기" (12-18) */
  private readonly portalKeyHint: SeatKeyHint
  /** 지금 Enter로 열 수 있는 것과 안내를 띄울 자리 (12-18: 문 + 사진 · 벽 글 · 서문) */
  private enterKeyTarget: { target: EnterKeyTarget; point: Vector3 } | undefined
  private enterKeyScanCooldown = 0
  private readonly portalHintPosition = new Vector3()
  private readonly enterRayOrigin = new Vector3()
  private readonly enterRayDirection = new Vector3()
  /** 지금 Space를 누르면 앉게 될 소파 */
  private seatKeyTarget: CinemaSeat | undefined
  /** 키보드로 한 번이라도 걸었는지 (마우스·모바일 관람객에게는 키 안내를 띄우지 않는다) */
  private hasUsedKeyboard = false
  private readonly seatHintPosition = new Vector3()
  private animationFrameId: number | undefined
  private pendingViewing: PendingViewing | undefined
  private pendingRoomIntro: PendingRoomIntro | undefined
  private pendingWallText: PendingWallText | undefined
  private pointerInteraction: PointerInteraction | undefined

  constructor(
    container: HTMLElement,
    nickname: string,
    emotionState: EmotionStateStore,
    customization: FrogCustomization,
    roomDefinition: ExhibitionRoomDefinition,
    onArtworkSelect: (artwork: ArtworkInstance['config']) => void,
    onRoomIntroSelect: (intro: RoomIntroConfig) => void,
    onWallTextSelect: (zone: string) => void,
    onPortalEnter: (portal: PortalConfig) => void,
    minimapHost: HTMLElement,
    occupancyProvider: OccupancyProvider,
    options: ExhibitionSceneOptions = {},
  ) {
    this.container = container
    this.emotionState = emotionState
    this.onArtworkSelect = onArtworkSelect
    this.onRoomIntroSelect = onRoomIntroSelect
    this.onWallTextSelect = onWallTextSelect
    this.onPortalEnter = onPortalEnter

    this.renderer = new WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFSoftShadowMap
    this.container.append(this.renderer.domElement)
    this.canvas = this.renderer.domElement

    const roomProps = roomDefinition.props ?? []
    this.room = new ExhibitionRoom(
      roomDefinition.config,
      roomDefinition.appearance,
      [
        ...getRoomPropNavigationObstacles(roomProps),
        ...(roomDefinition.cinema ? getCinemaNavigationObstacles(roomDefinition.cinema) : []),
        ...(roomDefinition.cave ? getCaveNavigationObstacles(roomDefinition.cave) : []),
        ...(roomDefinition.benches ? getBenchNavigationObstacles(roomDefinition.benches) : []),
      ],
    )
    // 마술쇼 동굴: 방(room.group) 안에 넣어서, 동굴 벽 뒤의 바닥·사진은 클릭되지 않게 한다
    this.cave = roomDefinition.cave
      ? new CaveCorner(roomDefinition.cave, (this.room.floor.mesh.material as MeshStandardMaterial).map ?? undefined)
      : undefined
    if (this.cave) this.room.group.add(this.cave.group)
    // 바닥 '>' 안내 표시
    this.floorMarks = new FloorMarks(roomDefinition.floorMarks ?? [])
    this.room.group.add(this.floorMarks.group)
    // 구역 글 벽면 (관 색 칠 + 글). 누를 수 있어서 벽 · 카메라 충돌 묶음 밖에 둔다 (소개글과 같은 방식)
    this.wallTexts = new WallTexts(roomDefinition.wallTexts ?? [], this.room.config, roomDefinition.id.replace(/^room-/, ''))
    this.scene.add(this.wallTexts.group)
    this.cinema = roomDefinition.cinema ? new CinemaHall(roomDefinition.cinema) : undefined
    this.benches = roomDefinition.benches && roomDefinition.benches.length > 0 ? new RoomBenches(roomDefinition.benches) : undefined
    this.frogVisual = createFrogVisitorModel(customization)
    this.character = new VisitorCharacter(
      this.frogVisual,
      this.room.navigation.spawnPoint,
      FROG_VISITOR_CONFIG,
    )
    this.overheadDisplay = new VisitorOverheadDisplay(nickname, {
      nicknameHeight: FROG_VISITOR_CONFIG.nicknameHeight,
      emoteHeight: FROG_VISITOR_CONFIG.emoteHeight,
    })
    this.character.body.add(this.overheadDisplay.group)
    this.closeCameraFade = new CloseCameraFade(this.character.root)
    this.pathfinder = new GridPathfinder(this.room.navigation, this.character.collisionRadius)
    this.character.setCollisionCheck((point) => this.pathfinder.canStandAt(point))
    this.remoteVisitors = new RemoteVisitors(
      this.pathfinder,
      this.room.navigation.spawnPoint,
      this.cinema?.seats ?? [],
      this.cinema ? { x: this.cinema.screenCenter.x, z: this.cinema.screenCenter.z } : undefined,
    )
    this.destinationMarker = new DestinationMarker()
    this.portals = new PortalSet(
      roomDefinition.portals,
      [...this.room.exteriorWalls, ...this.room.partitionWalls],
      this.pathfinder,
    )
    this.minimap = new Minimap(minimapHost, this.room.config, roomDefinition.id, roomDefinition.displayName, [
      {
        id: this.room.config.entrance.id,
        kind: 'entrance',
        rotationY: this.room.config.entrance.rotationY,
        width: this.room.config.entrance.width,
        x: this.room.config.entrance.position.x,
        z: this.room.config.entrance.position.z,
      },
      ...this.portals.getMapPositions().map((portal) => ({ ...portal, kind: 'portal' as const })),
    ], occupancyProvider)
    const initialAzimuth = typeof options.startAt === 'object' ? this.startAtPortal(options.startAt.portalId) : undefined
    this.stepIntoRoom(initialAzimuth ?? VISITOR_CAMERA_CONFIG.initialAzimuth)
    this.thirdPersonCamera = new ThirdPersonCamera(
      initialAzimuth === undefined ? VISITOR_CAMERA_CONFIG : { ...VISITOR_CAMERA_CONFIG, initialAzimuth },
    )
    this.portalApproach = new PortalApproach(
      this.character,
      this.destinationMarker,
      this.pathfinder,
      (portal) => this.onPortalEnter(portal.config),
    )
    // 4관 개편: 가벽뿐 아니라 바깥 벽에도 사진을 건다 (사진을 걸 면은 각 벽의 artworkSides로 정함)
    this.artworkGallery = new ArtworkGallery(roomDefinition.artworks, [...this.room.exteriorWalls, ...this.room.partitionWalls], this.pathfinder)
    this.roomIntroGallery = new RoomIntroGallery(
      roomDefinition.intros,
      [...this.room.exteriorWalls, ...this.room.partitionWalls],
      this.room.partitionWalls,
      this.pathfinder,
      roomDefinition.artworks,
      roomDefinition.portals,
      this.renderer.capabilities.getMaxAnisotropy(),
    )
    this.roomProps = new RoomProps(roomProps, [...this.room.exteriorWalls, ...this.room.partitionWalls])
    this.cameraOccluders = [...this.room.getCameraOccluders(), this.portals.group, this.roomProps.group, ...(this.cave?.occluders ?? [])]
    this.trackLighting = roomDefinition.lighting?.trackLighting
      ? new TrackLighting(this.room.config, this.artworkGallery, this.roomIntroGallery)
      : undefined
    this.scene.add(this.room.group)
    // 작업용 벽 이름표: 개발 화면(npm run dev)에서 주소 끝에 ?walls 를 붙였을 때만 보인다
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('walls')) {
      this.room.group.add(createWallLabels(this.room.config, roomDefinition.id.replace(/^room-/, '')))
    }
    this.scene.add(this.artworkGallery.group)
    this.scene.add(this.roomIntroGallery.group)
    this.scene.add(this.portals.group)
    this.scene.add(this.roomProps.group)
    if (this.trackLighting) this.scene.add(this.trackLighting.group)
    if (this.cinema) this.scene.add(this.cinema.group)
    if (this.benches) this.scene.add(this.benches.group)
    this.scene.add(this.character.root)
    this.scene.add(this.remoteVisitors.group)
    this.scene.add(this.destinationMarker.mesh)
    this.createLighting(roomDefinition.lighting)
    this.thirdPersonCamera.update(
      this.character.getCameraTarget(),
      this.cameraOccluders,
      this.getCameraBounds(),
    )
    this.registerPointerControls()
    this.keyboardControls = new KeyboardMovementControls(this.movementInput, () => this.interactionEnabled, this.onSpaceKey)
    this.portalKeyHint = new SeatKeyHint(this.container, 'Enter')
    window.addEventListener('keydown', this.onEnterKey)
    this.joystick = new VirtualJoystick(this.container, this.movementInput)
    this.jumpButton = new JumpButton(this.container, () => this.character.jump())
    if (roomDefinition.cinema) {
      this.roomNotice = new RoomNotice(this.container, roomDefinition.cinema.entryNotice)
      this.seatKeyHint = new SeatKeyHint(this.container)
    } else if (this.benches) {
      this.seatKeyHint = new SeatKeyHint(this.container)
    }
    this.resize()
    window.addEventListener('resize', this.resize)
  }

  start(): void {
    this.clock.start()
    this.render()
  }

  dispose(): void {
    if (this.animationFrameId !== undefined) {
      window.cancelAnimationFrame(this.animationFrameId)
    }
    if (this.hoverAnimationFrameId !== undefined) {
      window.cancelAnimationFrame(this.hoverAnimationFrameId)
    }

    window.removeEventListener('resize', this.resize)
    this.keyboardControls.dispose()
    this.joystick.dispose()
    this.jumpButton.dispose()
    this.roomNotice?.dispose()
    this.seatKeyHint?.dispose()
    this.portalKeyHint.dispose()
    window.removeEventListener('keydown', this.onEnterKey)
    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.canvas.removeEventListener('pointermove', this.onPointerMove)
    this.canvas.removeEventListener('pointerup', this.onPointerUp)
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel)
    this.canvas.removeEventListener('pointermove', this.onArtworkHover)
    this.canvas.removeEventListener('contextmenu', this.preventContextMenu)
    this.canvas.removeEventListener('wheel', this.onWheel)
    this.character.body.remove(this.overheadDisplay.group)
    this.overheadDisplay.dispose()
    this.frogVisual.dispose()
    this.destinationMarker.dispose()
    this.artworkGallery.dispose()
    this.roomIntroGallery.dispose()
    this.roomProps.dispose()
    this.trackLighting?.dispose()
    this.remoteVisitors.dispose()
    this.seatTakenNotice?.dispose()
    this.cinema?.dispose()
    this.benches?.dispose()
    this.cave?.dispose()
    this.floorMarks.dispose()
    this.wallTexts.dispose()
    this.portals.dispose()
    this.minimap.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  /** Pauses only visitor input; the scene keeps rendering beneath modal UI. */
  /** 처음 걸린 벽 사진을 모두 불러올 때까지 기다린다 (서문 화면용) */
  whenPhotosReady(): Promise<void> {
    return this.artworkGallery.photosReady
  }

  setInteractionEnabled(enabled: boolean): void {
    if (this.interactionEnabled === enabled) {
      return
    }

    this.interactionEnabled = enabled
    this.character.setMovementEnabled(enabled)
    this.joystick.setEnabled(enabled)
    this.jumpButton.setEnabled(enabled)

    if (!enabled) {
      this.cancelPendingViewing()
      this.cancelPendingRoomIntro()
      this.cancelPendingWallText()
      this.cancelPendingSeat()
      this.portalApproach.cancel()
      this.canvas.style.cursor = 'default'
    }

    if (!enabled && this.pointerInteraction) {
      const { pointerId } = this.pointerInteraction
      if (this.canvas.hasPointerCapture(pointerId)) {
        this.canvas.releasePointerCapture(pointerId)
      }
      this.pointerInteraction = undefined
    }
  }

  /** Stops any in-progress click-to-move choreography before a direct room switch. */
  cancelInteractions(): void {
    this.cancelPendingViewing()
    this.cancelPendingRoomIntro()
    this.cancelPendingWallText()
    this.cancelPendingSeat()
    this.portalApproach.cancel()
  }

  /** Allows a future distance-culling system to hide both overhead labels together. */
  setOverheadDisplayVisible(isVisible: boolean): void {
    this.overheadDisplay.setVisible(isVisible)
  }

  /** Gallery UI controls the minimap separately from the canvas interaction state. */
  setMinimapVisible(isVisible: boolean): void {
    this.minimap.setVisible(isVisible)
  }

  /**
   * 인증샷 (정사각형). artworkId를 주면 그 작품을 정면에서 깨북이와 함께, 없으면 바라보던 방향으로 찍는다.
   * 영상관에서는 찍지 않는다.
   */
  capturePhoto(artworkId?: string): HTMLCanvasElement | undefined {
    if (this.cinema) return undefined
    this.closeCameraFade.reset()
    const stage: PhotoStage = {
      renderer: this.renderer,
      scene: this.scene,
      viewCamera: this.thirdPersonCamera.camera,
      frog: this.character.root,
      occluders: this.room.getCameraOccluders(),
    }
    const artwork = artworkId ? this.artworkGallery.instances.find((item) => item.config.id === artworkId) : undefined
    if (!artwork) return captureFreePhoto(stage)
    return captureArtworkPhoto({ ...stage, frogStand: this.photoStandFor(artwork) }, artwork)
  }

  /**
   * 사진 앞에 깨북이가 이미 서 있으면 그 자리 그대로, 멀리 있으면(확대 화면에서 다른 사진으로 넘긴 경우)
   * 그 사진의 감상 자리 중 가장 정면인 곳에 잠깐 세워서 찍는다.
   */
  private photoStandFor(artwork: ArtworkInstance): { x: number; z: number } | undefined {
    const frog = this.character.root.position
    const toFrog = new Vector3(frog.x - artwork.center.x, 0, frog.z - artwork.center.z)
    const inFront = toFrog.dot(artwork.normal)
    const sideways = Math.abs(toFrog.x * artwork.normal.z - toFrog.z * artwork.normal.x)
    if (inFront > 0.5 && inFront < 4.5 && sideways < 1.6) return undefined
    const front = { x: artwork.center.x + artwork.normal.x * 2.15, z: artwork.center.z + artwork.normal.z * 2.15 }
    let best: { x: number; z: number } | undefined
    let bestDistance = Infinity
    for (const spot of artwork.viewingSpots) {
      const distance = Math.hypot(spot.position.x - front.x, spot.position.z - front.z)
      if (distance < bestDistance) {
        best = spot.position
        bestDistance = distance
      }
    }
    return best ?? front
  }

  applyCustomization(customization: FrogCustomization): void {
    this.frogVisual.applyCustomization(customization)
  }

  /**
   * 방에 들어오면 문 · 벽 바로 앞이 아니라 방 안쪽으로 몇 걸음(최대 ENTRY_STEP_DISTANCE) 들어선 자리에서 시작한다.
   * 등 뒤에 카메라가 설 공간이 생겨, 처음 화면이 캐릭터 뒤에서 방 안을 바라보는 모습이 된다
   * (벽에 눌린 카메라가 저절로 돌아가는 일도 줄어든다). 가는 길에 벽 · 가구가 있으면 그 앞까지만.
   * azimuth: 처음 카메라 방향. 카메라 반대쪽(= 화면 안쪽)으로 걸어 들어간다.
   */
  private stepIntoRoom(azimuth: number): void {
    const directionX = -Math.sin(azimuth)
    const directionZ = -Math.cos(azimuth)
    const start = this.character.root.position
    let reachable = 0
    for (let distance = ENTRY_STEP_INTERVAL; distance <= ENTRY_STEP_DISTANCE + 1e-6; distance += ENTRY_STEP_INTERVAL) {
      if (!this.pathfinder.canStandAt({ x: start.x + directionX * distance, z: start.z + directionZ * distance })) break
      reachable = distance
    }
    if (reachable > 0) start.set(start.x + directionX * reachable, start.y, start.z + directionZ * reachable)
    // 캐릭터도 방 안쪽을 보게 (카메라는 그 뒤에)
    this.character.root.rotation.y = Math.atan2(directionX, directionZ)
  }

  /** Returns the camera azimuth after placing the visitor just inside a returning portal. */
  private startAtPortal(portalId: string): number | undefined {
    const approachPoint = this.portals.getApproachPoint(portalId)
    const facingPoint = this.portals.getFacingPoint(portalId)
    if (!approachPoint || !facingPoint) return undefined

    const directionX = approachPoint.x - facingPoint.x
    const directionZ = approachPoint.z - facingPoint.z
    if (Math.hypot(directionX, directionZ) < Number.EPSILON) return undefined
    this.character.root.position.set(approachPoint.x, 0, approachPoint.z)
    this.character.root.rotation.y = Math.atan2(directionX, directionZ)
    // Matches guideToward: camera remains opposite the direction the visitor faces into the room.
    return Math.atan2(-directionX, -directionZ)
  }

  private createLighting(lighting?: RoomLightingConfig): void {
    this.scene.background = new Color(lighting?.background ?? '#b9c1c5')

    const hemisphere = lighting?.hemisphere ?? { sky: '#fffaf0', ground: '#72716c', intensity: 1.85 }
    const ambientLight = new HemisphereLight(hemisphere.sky, hemisphere.ground, hemisphere.intensity)
    this.scene.add(ambientLight)

    const keyLightConfig = lighting === undefined
      ? { color: '#fff4dc', intensity: 3.1, castShadow: true }
      : lighting.keyLight
    if (keyLightConfig) {
      const keyLight = new DirectionalLight(keyLightConfig.color, keyLightConfig.intensity)
      keyLight.position.set(7, 15, 9)
      keyLight.castShadow = keyLightConfig.castShadow
      if (keyLight.castShadow) {
        keyLight.shadow.mapSize.set(2048, 2048)
        // 매끈한 곡면(캐릭터)에 생기는 물결 무늬 그림자를 막는 보정값
        keyLight.shadow.normalBias = 0.04
        keyLight.shadow.camera.left = -22
        keyLight.shadow.camera.right = 22
        keyLight.shadow.camera.top = 18
        keyLight.shadow.camera.bottom = -18
      }
      this.scene.add(keyLight)
    }
  }

  private registerPointerControls(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerup', this.onPointerUp)
    this.canvas.addEventListener('pointercancel', this.onPointerCancel)
    this.canvas.addEventListener('pointermove', this.onArtworkHover)
    this.canvas.addEventListener('contextmenu', this.preventContextMenu)
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false })
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!this.interactionEnabled) {
      return
    }

    if (event.button !== 0 && event.button !== 2) {
      return
    }

    if (event.button === 2) {
      event.preventDefault()
    }

    this.pointerInteraction = {
      button: event.button,
      hasDragged: false,
      lastX: event.clientX,
      lastY: event.clientY,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    }
    this.canvas.setPointerCapture(event.pointerId)
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.interactionEnabled) {
      return
    }

    const interaction = this.pointerInteraction

    if (!interaction || interaction.pointerId !== event.pointerId) {
      return
    }

    const travelledDistance = Math.hypot(event.clientX - interaction.startX, event.clientY - interaction.startY)

    if (!interaction.hasDragged && travelledDistance < CAMERA_INTERACTION_CONFIG.dragThreshold) {
      return
    }

    interaction.hasDragged = true
    this.thirdPersonCamera.rotate(event.clientX - interaction.lastX, event.clientY - interaction.lastY)
    interaction.lastX = event.clientX
    interaction.lastY = event.clientY
  }

  /** Artwork and portal hover run independently because camera dragging deliberately returns early above. */
  private readonly onArtworkHover = (event: PointerEvent): void => {
    if (!this.interactionEnabled || this.pointerInteraction?.hasDragged) {
      this.canvas.style.cursor = 'default'
      return
    }

    this.latestHoverEvent = event
    if (this.hoverAnimationFrameId !== undefined) return
    this.hoverAnimationFrameId = window.requestAnimationFrame(() => {
      this.hoverAnimationFrameId = undefined
      const latestEvent = this.latestHoverEvent
      if (!latestEvent || !this.interactionEnabled || this.pointerInteraction?.hasDragged) {
        this.canvas.style.cursor = 'default'
        return
      }
      this.setRayFromEvent(latestEvent)
      this.canvas.style.cursor = this.getInteractiveTargetAtRay() ? 'pointer' : 'default'
    })
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    this.finishPointerInteraction(event, true)
  }

  private readonly onPointerCancel = (event: PointerEvent): void => {
    this.finishPointerInteraction(event, false)
  }

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault()

    if (!this.interactionEnabled) {
      return
    }

    const wheelDelta =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? event.deltaY * CAMERA_INTERACTION_CONFIG.wheelLineSize
        : event.deltaY

    this.thirdPersonCamera.zoom(wheelDelta)
  }

  private readonly preventContextMenu = (event: MouseEvent): void => {
    event.preventDefault()
  }

  private finishPointerInteraction(event: PointerEvent, acceptClick: boolean): void {
    if (!this.interactionEnabled) {
      return
    }

    const interaction = this.pointerInteraction

    if (!interaction || interaction.pointerId !== event.pointerId) {
      return
    }

    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId)
    }

    this.pointerInteraction = undefined

    if (acceptClick && interaction.button === 0 && !interaction.hasDragged) {
      this.handleSceneClick(event)
    }
  }

  private handleSceneClick(event: PointerEvent): void {
    this.setRayFromEvent(event)
    const target = this.getInteractiveTargetAtRay()
    if (target?.seat) {
      if (this.seatedAt?.id !== target.seat.id && this.pendingSeat?.seat.id !== target.seat.id) this.startSeating(target.seat)
      return
    }
    // 앉아 있다가 다른 곳을 누르면 먼저 일어난다
    if (this.seatedAt) this.standUp()
    this.cancelPendingSeat()
    if (target?.artwork) {
      if (this.pendingViewing?.artwork.config.id !== target.artwork.config.id) {
        this.startArtworkViewing(target.artwork)
      }
      return
    }
    if (target?.portal) {
      if (this.portalApproach.activePortalId !== target.portal.config.id) {
        this.cancelPendingViewing()
        this.cancelPendingRoomIntro()
        this.cancelPendingWallText()
        this.portalApproach.start(target.portal)
      }
      return
    }
    if (target?.roomIntro) {
      if (this.pendingRoomIntro?.intro.config.id !== target.roomIntro.config.id) {
        this.startRoomIntro(target.roomIntro)
      }
      return
    }
    if (target?.wallText) {
      if (this.pendingWallText?.zone !== target.wallText.zone) this.startWallText(target.wallText)
      return
    }

    this.cancelPendingViewing()
    this.cancelPendingRoomIntro()
    this.cancelPendingWallText()
    this.portalApproach.cancel()
    this.setMovementDestination()
  }

  /** 동굴 안에 있을 때는 카메라도 동굴 안에만 머문다 (입구 밖에서 들여다보는 화면이 되지 않게) */
  private getCameraBounds(): CameraBounds {
    const position = this.character.root.position
    const caveBounds = this.cave?.getCameraBoundsAt(position.x, position.z)
    // 동굴 안에서는 카메라가 벽을 피하려고 저절로 돌아가지 않게 (글을 보는 방향이 그대로 유지되도록)
    this.thirdPersonCamera.setAutoSwingSuppressed(caveBounds !== undefined)
    // 동굴 벽 영상은 동굴 안에 있을 때만 재생
    this.cave?.setVideoActive(caveBounds !== undefined)
    return caveBounds ?? this.room.getCameraBounds()
  }

  private setMovementDestination(): void {
    const closestHit = this.raycaster.intersectObject(this.room.group, true)[0]

    // A wall in front of the floor blocks the click target, as it does visually.
    if (!closestHit || closestHit.object !== this.room.floor.mesh) {
      return
    }

    const destination = {
      x: closestHit.point.x,
      z: closestHit.point.z,
    }

    if (!this.pathfinder.isWalkableDestination(destination)) {
      return
    }

    const path = this.pathfinder.findPath(this.character.root.position, destination)

    if (!this.character.setPath(path)) {
      return
    }

    const finalDestination = path.at(-1)

    if (finalDestination) {
      this.destinationMarker.show(finalDestination)
    }
  }

  private startArtworkViewing(artwork: ArtworkInstance): void {
    this.portalApproach.cancel()
    this.cancelPendingRoomIntro()
    this.cancelPendingWallText()
    this.cancelPendingViewing()
    const spot = chooseViewingSpot(artwork.viewingSpots, this.character.root.position)
    this.pendingViewing = { artwork, spot, phase: 'turning', elapsed: 0, hasStartedTurning: false }

    if (!spot) {
      this.character.clearPath()
      this.destinationMarker.hide()
      return
    }

    const isAlreadyNear = Math.hypot(
      this.character.root.position.x - spot.position.x,
      this.character.root.position.z - spot.position.z,
    ) <= ALREADY_NEAR_DISTANCE
    const path = isAlreadyNear ? [] : this.pathfinder.findPath(this.character.root.position, spot.position)

    if (isAlreadyNear || !this.character.setPath(path)) {
      this.character.clearPath()
      this.destinationMarker.hide()
      return
    }

    this.pendingViewing.phase = 'walking'
    this.destinationMarker.show(spot.position)
  }

  /** 의자 앞까지 걸어간 뒤 앉는다 */
  private startSeating(seat: CinemaSeat): void {
    // 한 소파에는 한 명만: 다른 관람객이 앉아 있으면 안내만 한다
    if (this.remoteVisitors.isSeatTaken(seat.id)) {
      this.showSeatTakenNotice()
      return
    }
    // 클릭(또는 Space) 순간에 영상을 준비해 둬야 휴대폰에서도 앉은 뒤 소리가 난다
    this.cinema?.prepare()
    this.portalApproach.cancel()
    this.cancelPendingViewing()
    this.cancelPendingRoomIntro()
    this.cancelPendingWallText()
    if (this.seatedAt) this.standUp()
    this.pendingSeat = { seat }
    const isAlreadyNear = Math.hypot(
      this.character.root.position.x - seat.approachPoint.x,
      this.character.root.position.z - seat.approachPoint.z,
    ) <= ALREADY_NEAR_DISTANCE
    if (isAlreadyNear) return
    const path = this.pathfinder.findPath(this.character.root.position, seat.approachPoint)
    if (!this.character.setPath(path)) {
      this.pendingSeat = undefined
      return
    }
    this.destinationMarker.show(seat.approachPoint)
  }

  private updatePendingSeat(): void {
    const pending = this.pendingSeat
    if (!pending || this.character.isMoving || (!this.cinema && !this.benches)) return
    this.pendingSeat = undefined
    this.destinationMarker.hide()
    const { seat } = pending
    // 걸어오는 동안 다른 관람객이 먼저 앉았으면 앉지 않는다
    if (this.remoteVisitors.isSeatTaken(seat.id)) {
      this.showSeatTakenNotice()
      return
    }
    // 벤치는 자리마다 정한 곳(벽 글)을, 영상관 소파는 스크린 가운데를 바라본다
    const benchSeat = this.benches?.seats.find((candidate) => candidate.id === seat.id)
    const look = benchSeat ? benchSeat.lookAt : this.cinema ? { x: this.cinema.screenCenter.x, z: this.cinema.screenCenter.z } : undefined
    if (!look) return
    this.character.sitAt(seat.position, look, seat.seatTop - KKEBOOK_SEAT_BOTTOM)
    this.seatedAt = seat
    this.seatedSince = Date.now()
    if (benchSeat) {
      this.thirdPersonCamera.guideToward(this.character.getCameraTarget(), new Vector3(look.x, 2.6, look.z), 1.1)
      return
    }
    if (!this.cinema) return
    // 카메라가 스크린 정면을 보게 하고, 영상을 0초부터 재생한다
    this.thirdPersonCamera.guideToward(this.character.getCameraTarget(), this.cinema.screenCenter, 1.1)
    this.cinema.startScreening()
  }

  private standUp(): void {
    const seat = this.seatedAt
    if (!seat) return
    this.seatedAt = undefined
    this.character.standAt(seat.approachPoint)
    this.cinema?.stopScreening()
  }

  /**
   * 키보드로 다니는 관람객에게만: 소파 앞(1m 안)에 서면 그 소파 위에 "Space 앉기",
   * 앉아 있으면 화면 아래에 "Space 일어나기"를 띄운다.
   */
  /**
   * 키보드로 다니는 관람객에게만 (12-18): 바라보는 앞(3m 안)에 문이 있으면 "Enter 들어가기",
   * 사진 · 벽 글 · 서문이 있으면 "Enter 크게 보기"를 그 자리에 띄운다. 한 번에 하나만.
   */
  private updatePortalKeyHint(deltaSeconds: number): void {
    const hint = this.portalKeyHint
    const isBusy = this.portalApproach.activePortalId !== undefined || this.pendingViewing || this.pendingRoomIntro || this.pendingWallText
    if (!this.hasUsedKeyboard || !this.interactionEnabled || this.seatedAt || isBusy) {
      this.enterKeyTarget = undefined
      this.enterKeyScanCooldown = 0
      hint.hide()
      return
    }
    this.enterKeyScanCooldown -= deltaSeconds
    if (this.enterKeyScanCooldown <= 0) {
      this.enterKeyScanCooldown = ENTER_KEY_SCAN_INTERVAL
      this.enterKeyTarget = this.findEnterKeyTarget()
    }
    const found = this.enterKeyTarget
    if (!found) {
      hint.hide()
      return
    }
    this.portalHintPosition.copy(found.point).project(this.thirdPersonCamera.camera)
    if (this.portalHintPosition.z > 1) {
      hint.hide()
      return
    }
    const { clientWidth, clientHeight } = this.container
    hint.showAt(((this.portalHintPosition.x + 1) / 2) * clientWidth, ((1 - this.portalHintPosition.y) / 2) * clientHeight, found.target.portal ? '들어가기' : '크게 보기')
  }

  /** 캐릭터가 바라보는 쪽으로 선을 여러 개 쏴서 가장 앞(가운데 · 가까운 것 우선)의 대상을 고른다 */
  private findEnterKeyTarget(): { target: EnterKeyTarget; point: Vector3 } | undefined {
    const position = this.character.root.position
    const heading = this.character.root.rotation.y
    let best: { target: EnterKeyTarget; point: Vector3; score: number } | undefined
    this.raycaster.far = ENTER_KEY_REACH
    try {
      for (const angle of ENTER_KEY_RAY_ANGLES) {
        this.enterRayDirection.set(Math.sin(heading + angle), 0, Math.cos(heading + angle))
        for (const height of ENTER_KEY_RAY_HEIGHTS) {
          this.enterRayOrigin.set(position.x, height, position.z)
          this.raycaster.set(this.enterRayOrigin, this.enterRayDirection)
          const hit = this.getInteractiveHitAtRay()
          if (!hit || hit.target.seat) continue
          const score = hit.distance + Math.abs(angle) * 1.5
          if (best && best.score <= score) continue
          const { seat: _seat, ...target } = hit.target
          best = { target, point: target.portal ? target.portal.facingPoint.clone().setY(0.9) : hit.point, score }
        }
      }
    } finally {
      this.raycaster.far = Infinity
    }
    return best ? { target: best.target, point: best.point } : undefined
  }

  /** Enter: 바라보는 문으로 들어가거나 사진 · 벽 글 · 서문을 크게 본다 (버튼 · 글 입력에 있는 Enter는 건드리지 않음) */
  private readonly onEnterKey = (event: KeyboardEvent): void => {
    if (event.code !== 'Enter' && event.code !== 'NumpadEnter') return
    if (event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const eventTarget = event.target
    if (eventTarget instanceof HTMLElement && eventTarget !== document.body && eventTarget !== this.canvas) return
    const found = this.enterKeyTarget
    if (!found || !this.interactionEnabled) return
    event.preventDefault()
    this.enterKeyTarget = undefined
    const { target } = found
    // 마우스로 눌렀을 때와 같은 동작 (handleSceneClick)
    this.cancelPendingSeat()
    if (target.artwork) this.startArtworkViewing(target.artwork)
    else if (target.portal) {
      this.cancelPendingViewing()
      this.cancelPendingRoomIntro()
      this.cancelPendingWallText()
      this.portalApproach.start(target.portal)
    } else if (target.roomIntro) this.startRoomIntro(target.roomIntro)
    else if (target.wallText) this.startWallText(target.wallText)
  }

  private updateSeatKeyHint(): void {
    const hint = this.seatKeyHint
    if (!hint || (!this.cinema && !this.benches)) return
    this.seatKeyTarget = undefined
    if (!this.hasUsedKeyboard || !this.interactionEnabled || this.pendingSeat) {
      hint.hide()
      return
    }
    if (this.seatedAt) {
      hint.showDocked('일어나기')
      return
    }
    const position = this.character.root.position
    let nearest: CinemaSeat | undefined
    let nearestDistance = SEAT_KEY_HINT_DISTANCE
    for (const seat of [...(this.cinema?.seats ?? []), ...(this.benches?.seats ?? [])]) {
      if (this.remoteVisitors.isSeatTaken(seat.id)) continue
      const distance = Math.hypot(position.x - seat.approachPoint.x, position.z - seat.approachPoint.z)
      if (distance <= nearestDistance) {
        nearest = seat
        nearestDistance = distance
      }
    }
    if (!nearest) {
      hint.hide()
      return
    }
    // 소파 위쪽 한 점을 화면 좌표로 바꿔서 안내를 띄운다
    this.seatHintPosition.set(nearest.object.position.x, 1.05, nearest.object.position.z).project(this.thirdPersonCamera.camera)
    if (this.seatHintPosition.z > 1) {
      hint.hide()
      return
    }
    const { clientWidth, clientHeight } = this.container
    this.seatKeyTarget = nearest
    hint.showAt(((this.seatHintPosition.x + 1) / 2) * clientWidth, ((1 - this.seatHintPosition.y) / 2) * clientHeight, '앉기')
  }

  /**
   * Space: 앉아 있으면 일어나고, "Space 앉기" 안내가 떠 있으면 그 소파에 앉고, 그 밖에는 점프한다.
   * (입력칸·Tab 으로 고른 버튼에서 누른 Space 는 KeyboardMovementControls 가 미리 걸러 낸다.)
   */
  private readonly onSpaceKey = (): void => {
    if (!this.interactionEnabled) return
    if (this.seatedAt) {
      this.standUp()
      return
    }
    if (this.seatKeyTarget) {
      this.startSeating(this.seatKeyTarget)
      return
    }
    this.character.jump()
  }

  /** 실시간 함께 있기: 같은 소파를 다른 관람객이 먼저 골랐으면 일어난다 */
  yieldSeat(): void {
    if (!this.seatedAt) return
    this.standUp()
    this.showSeatTakenNotice()
  }

  /** 실시간 함께 있기: 지금 내 개구리 상태 */
  getLocalSnapshot(): LocalVisitorSnapshot {
    const { root } = this.character
    const destination = this.character.destination
    return {
      x: root.position.x,
      z: root.position.z,
      heading: root.rotation.y,
      destination: destination ? { x: destination.x, z: destination.z } : null,
      directMoving: this.character.isDirectMoving,
      jumping: this.character.isJumping,
      seatId: this.seatedAt?.id ?? null,
      seatAt: this.seatedSince,
    }
  }

  private showSeatTakenNotice(): void {
    this.seatTakenNotice?.dispose()
    this.seatTakenNotice = new RoomNotice(this.container, '다른 관람객이 앉아 있어요', 2200)
  }

  private cancelPendingSeat(): void {
    if (!this.pendingSeat) return
    this.pendingSeat = undefined
    this.character.clearPath()
    this.destinationMarker.hide()
  }

  private cancelPendingViewing(): void {
    if (!this.pendingViewing) return
    this.pendingViewing = undefined
    this.character.clearPath()
    this.destinationMarker.hide()
  }

  private startRoomIntro(intro: RoomIntroInstance): void {
    this.portalApproach.cancel()
    this.cancelPendingViewing()
    this.cancelPendingRoomIntro()
    this.cancelPendingWallText()
    this.pendingRoomIntro = { intro, phase: 'turning', elapsed: 0, hasStartedTurning: false }
    const approachPoint = intro.approachPoint
    if (!approachPoint) {
      this.character.clearPath()
      this.destinationMarker.hide()
      return
    }

    const isAlreadyNear = Math.hypot(
      this.character.root.position.x - approachPoint.x,
      this.character.root.position.z - approachPoint.z,
    ) <= ALREADY_NEAR_DISTANCE
    const path = isAlreadyNear ? [] : this.pathfinder.findPath(this.character.root.position, approachPoint)
    if (isAlreadyNear || !this.character.setPath(path)) {
      this.character.clearPath()
      this.destinationMarker.hide()
      return
    }

    this.pendingRoomIntro.phase = 'walking'
    this.destinationMarker.show(approachPoint)
  }

  /** 벽 글을 누르면: 누른 자리 앞(약 2m)으로 걸어가 글 쪽을 본 뒤 확대 화면에서 글을 연다 */
  private startWallText(target: WallTextTarget): void {
    this.portalApproach.cancel()
    this.cancelPendingViewing()
    this.cancelPendingRoomIntro()
    this.cancelPendingWallText()
    const center = new Vector3(target.point.x, Math.min(Math.max(target.point.y, 1.4), 2.4), target.point.z)
    this.pendingWallText = { zone: target.zone, center, phase: 'turning', elapsed: 0, hasStartedTurning: false }
    const approachPoint = [2, 1.6, 1.2]
      .map((distance) => new Vector3(target.point.x + target.normal.x * distance, 0, target.point.z + target.normal.z * distance))
      .find((point) => this.pathfinder.isWalkableDestination(point))
    if (!approachPoint) {
      this.character.clearPath()
      this.destinationMarker.hide()
      return
    }
    const isAlreadyNear = Math.hypot(
      this.character.root.position.x - approachPoint.x,
      this.character.root.position.z - approachPoint.z,
    ) <= ALREADY_NEAR_DISTANCE
    const path = isAlreadyNear ? [] : this.pathfinder.findPath(this.character.root.position, approachPoint)
    if (isAlreadyNear || !this.character.setPath(path)) {
      this.character.clearPath()
      this.destinationMarker.hide()
      return
    }
    this.pendingWallText.phase = 'walking'
    this.destinationMarker.show(approachPoint)
  }

  private cancelPendingWallText(): void {
    if (!this.pendingWallText) return
    this.pendingWallText = undefined
    this.character.clearPath()
    this.destinationMarker.hide()
  }

  private updatePendingWallText(deltaSeconds: number): void {
    const pending = this.pendingWallText
    if (!pending) return
    if (pending.phase === 'walking') {
      if (!this.character.isMoving) {
        pending.phase = 'turning'
        pending.elapsed = 0
        pending.hasStartedTurning = false
      }
      return
    }
    if (pending.phase === 'turning') {
      if (!pending.hasStartedTurning) {
        this.character.faceToward(pending.center)
        this.thirdPersonCamera.guideToward(this.character.getCameraTarget(), pending.center)
        pending.hasStartedTurning = true
      }
      pending.elapsed += deltaSeconds
      if (this.character.isFacingTarget || pending.elapsed >= 0.8) {
        pending.phase = 'waiting'
        pending.elapsed = 0
      }
      return
    }
    pending.elapsed += deltaSeconds
    if (pending.elapsed >= 0.35) {
      this.pendingWallText = undefined
      this.onWallTextSelect(pending.zone)
    }
  }

  private cancelPendingRoomIntro(): void {
    if (!this.pendingRoomIntro) return
    this.pendingRoomIntro = undefined
    this.character.clearPath()
    this.destinationMarker.hide()
  }

  private setRayFromEvent(event: PointerEvent): void {
    const bounds = this.canvas.getBoundingClientRect()
    this.pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointer, this.thirdPersonCamera.camera)
  }

  /** Interactive foreground content is valid only when rendered in front of structural room geometry. */
  private getInteractiveTargetAtRay(): { artwork?: ArtworkInstance; portal?: PortalInstance; roomIntro?: RoomIntroInstance; seat?: CinemaSeat; wallText?: WallTextTarget } | undefined {
    return this.getInteractiveHitAtRay()?.target
  }

  /** 가장 앞에 맞은 대상 + 거리 · 맞은 자리 (키보드 Enter 찾기도 씀) */
  private getInteractiveHitAtRay(): { distance: number; point: Vector3; target: { artwork?: ArtworkInstance; portal?: PortalInstance; roomIntro?: RoomIntroInstance; seat?: CinemaSeat; wallText?: WallTextTarget } } | undefined {
    const artworkHit = this.raycaster.intersectObject(this.artworkGallery.group, true)[0]
    const portalHit = this.raycaster.intersectObject(this.portals.group, true)[0]
    const roomIntroHit = this.raycaster.intersectObject(this.roomIntroGallery.group, true)[0]
    const wallTextHit = this.raycaster.intersectObject(this.wallTexts.group, true)[0]
    const roomHit = this.raycaster.intersectObject(this.room.group, true)[0]
    const isInFrontOfRoom = (distance: number): boolean => !roomHit || distance < roomHit.distance
    const targets: Array<{ distance: number; point: Vector3; target: { artwork?: ArtworkInstance; portal?: PortalInstance; roomIntro?: RoomIntroInstance; seat?: CinemaSeat; wallText?: WallTextTarget } }> = []
    const artwork = artworkHit && isInFrontOfRoom(artworkHit.distance) ? this.artworkGallery.getArtworkFromObject(artworkHit.object) : undefined
    const portal = portalHit && isInFrontOfRoom(portalHit.distance) ? this.portals.getPortalFromObject(portalHit.object) : undefined
    const roomIntro = roomIntroHit && isInFrontOfRoom(roomIntroHit.distance) ? this.roomIntroGallery.getIntroFromObject(roomIntroHit.object) : undefined
    if (artwork && artworkHit) targets.push({ distance: artworkHit.distance, point: artworkHit.point, target: { artwork } })
    if (portal && portalHit) targets.push({ distance: portalHit.distance, point: portalHit.point, target: { portal } })
    if (roomIntro && roomIntroHit) targets.push({ distance: roomIntroHit.distance, point: roomIntroHit.point, target: { roomIntro } })
    const wallText = wallTextHit && isInFrontOfRoom(wallTextHit.distance) ? this.wallTexts.getTextFromObject(wallTextHit.object) : undefined
    if (wallText && wallTextHit) targets.push({ distance: wallTextHit.distance, point: wallTextHit.point, target: { wallText: { ...wallText, point: wallTextHit.point.clone() } } })
    if (this.cinema) {
      const seatHit = this.raycaster.intersectObject(this.cinema.group, true).find((hit) => this.cinema?.getSeatFromObject(hit.object))
      const seat = seatHit && isInFrontOfRoom(seatHit.distance) ? this.cinema.getSeatFromObject(seatHit.object) : undefined
      if (seat && seatHit) targets.push({ distance: seatHit.distance, point: seatHit.point, target: { seat } })
    }
    if (this.benches) {
      const seatHit = this.raycaster.intersectObject(this.benches.group, true).find((hit) => this.benches?.getSeatFromObject(hit.object))
      const seat = seatHit && isInFrontOfRoom(seatHit.distance) ? this.benches.getSeatFromObject(seatHit.object) : undefined
      if (seat && seatHit) targets.push({ distance: seatHit.distance, point: seatHit.point, target: { seat } })
    }
    targets.sort((left, right) => left.distance - right.distance)
    return targets[0]
  }

  private readonly resize = (): void => {
    const { clientHeight, clientWidth } = this.container
    const width = Math.max(clientWidth, 1)
    const height = Math.max(clientHeight, 1)

    this.thirdPersonCamera.camera.aspect = width / height
    this.thirdPersonCamera.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  private readonly render = (): void => {
    const deltaSeconds = Math.min(this.clock.getDelta(), 0.05)
    const now = Date.now()
    this.applyKeyboardTurn(deltaSeconds)
    this.applyDirectMovementInput()
    const wasMoving = this.character.isMoving
    this.character.update(deltaSeconds)
    if (wasMoving && !this.character.isMoving) {
      this.destinationMarker.hide()
    }
    this.destinationMarker.update(deltaSeconds)
    this.remoteVisitors.update(deltaSeconds, now, this.character.root.position)
    this.updatePendingViewing(deltaSeconds)
    this.updatePendingRoomIntro(deltaSeconds)
    this.updatePendingWallText(deltaSeconds)
    this.updatePendingSeat()
    this.updateSeatKeyHint()
    this.updatePortalKeyHint(deltaSeconds)
    this.portalApproach.update(deltaSeconds)
    this.portals.update(now / 1_000)
    this.overheadDisplay.updateEmotion(this.emotionState.state, now)
    this.emotionState.clearExpired(now)
    this.thirdPersonCamera.update(
      this.character.getCameraTarget(),
      this.cameraOccluders,
      this.getCameraBounds(),
      deltaSeconds,
    )
    this.closeCameraFade.update(this.thirdPersonCamera.currentDistance)
    this.thirdPersonCamera.camera.getWorldDirection(this.minimapCameraDirection)
    this.minimap.update({
      cameraDirection: this.minimapCameraDirection,
      characterHeading: this.character.root.rotation.y,
      characterPosition: this.character.root.position,
    })
    this.renderer.render(this.scene, this.thirdPersonCamera.camera)
    this.animationFrameId = window.requestAnimationFrame(this.render)
  }

  /** Turns keyboard and joystick input into a world direction relative to where the camera looks. */
  /**
   * 키보드 ← → (12-17): 캐릭터와 카메라가 함께 제자리에서 돈다. ↑와 같이 누르면 걸으면서 휘어 간다.
   * 앉아 있을 때는 카메라만 돌아 둘러본다.
   */
  private applyKeyboardTurn(deltaSeconds: number): void {
    const turn = this.keyboardControls.turnAxis
    const isTurning = turn !== 0
    if (isTurning) {
      this.hasUsedKeyboard = true
      this.thirdPersonCamera.turnBy(-turn * KEYBOARD_TURN_SPEED * deltaSeconds)
      if (!this.seatedAt) {
        if (!this.wasKeyboardTurning) {
          // 돌기 시작하면 클릭으로 시작한 걸어가기 · 앉으러 가기는 멈춘다 (방향키로 걷기와 같음)
          this.cancelInteractions()
          this.destinationMarker.hide()
          this.character.clearPath()
        }
        const position = this.character.root.position
        const heading = this.thirdPersonCamera.headingForward
        this.character.faceToward({ x: position.x + heading.x, z: position.z + heading.z })
      }
    }
    this.wasKeyboardTurning = isTurning
  }

  private applyDirectMovementInput(): void {
    const { forward, right } = this.interactionEnabled ? this.movementInput.axes : { forward: 0, right: 0 }
    const isActive = forward !== 0 || right !== 0
    // "Space 앉기" 안내는 키보드로 걸을 때만 띄운다(휴대폰 조이스틱에는 Space 키가 없다).
    if (isActive && this.movementInput.has('keyboard')) this.hasUsedKeyboard = true
    // 소파에 앉아 있을 때 방향키를 누르면 먼저 일어나서 소파 앞에 선 뒤 걷는다
    if (isActive && this.seatedAt) this.standUp()
    if (isActive && !this.wasDirectMoving) {
      // Walking by hand takes over from any click-started approach.
      this.cancelInteractions()
      this.destinationMarker.hide()
    }
    this.wasDirectMoving = isActive
    if (!isActive) {
      this.character.setDirectMovement(0, 0)
      return
    }

    this.thirdPersonCamera.camera.getWorldDirection(this.directMovementCameraDirection)
    const length = Math.hypot(this.directMovementCameraDirection.x, this.directMovementCameraDirection.z)
    if (length < Number.EPSILON) {
      this.character.setDirectMovement(0, 0)
      return
    }
    const forwardX = this.directMovementCameraDirection.x / length
    const forwardZ = this.directMovementCameraDirection.z / length
    // Screen-right on the floor is the camera's forward turned a quarter clockwise: (-forwardZ, forwardX).
    this.character.setDirectMovement(
      forwardX * forward - forwardZ * right,
      forwardZ * forward + forwardX * right,
    )
  }

  private updatePendingViewing(deltaSeconds: number): void {
    const pending = this.pendingViewing
    if (!pending) return

    if (pending.phase === 'walking') {
      if (!this.character.isMoving) {
        pending.phase = 'turning'
        pending.elapsed = 0
        pending.hasStartedTurning = false
      }
      return
    }

    if (pending.phase === 'turning') {
      if (!pending.hasStartedTurning) {
        this.character.faceToward(pending.artwork.center)
        this.thirdPersonCamera.guideToward(this.character.getCameraTarget(), pending.artwork.center)
        pending.hasStartedTurning = true
      }
      pending.elapsed += deltaSeconds
      if (this.character.isFacingTarget || pending.elapsed >= 0.8) {
        pending.phase = 'waiting'
        pending.elapsed = 0
      }
      return
    }

    pending.elapsed += deltaSeconds
    if (pending.elapsed >= POPUP_DELAY_AFTER_ARRIVAL) {
      const artwork = pending.artwork.config
      this.pendingViewing = undefined
      this.onArtworkSelect(artwork)
    }
  }

  private updatePendingRoomIntro(deltaSeconds: number): void {
    const pending = this.pendingRoomIntro
    if (!pending) return
    if (pending.phase === 'walking') {
      if (!this.character.isMoving) {
        pending.phase = 'turning'
        pending.elapsed = 0
        pending.hasStartedTurning = false
      }
      return
    }
    if (pending.phase === 'turning') {
      if (!pending.hasStartedTurning) {
        this.character.faceToward(pending.intro.center)
        this.thirdPersonCamera.guideToward(this.character.getCameraTarget(), pending.intro.center)
        pending.hasStartedTurning = true
      }
      pending.elapsed += deltaSeconds
      if (this.character.isFacingTarget || pending.elapsed >= 0.8) {
        pending.phase = 'waiting'
        pending.elapsed = 0
      }
      return
    }
    pending.elapsed += deltaSeconds
    if (pending.elapsed >= 0.35) {
      const intro = pending.intro.config
      this.pendingRoomIntro = undefined
      this.onRoomIntroSelect(intro)
    }
  }
}
