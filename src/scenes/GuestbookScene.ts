import {
  ACESFilmicToneMapping,
  Clock,
  Color,
  DirectionalLight,
  HemisphereLight,
  PCFSoftShadowMap,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { DestinationMarker } from '../characters/DestinationMarker.ts'
import { VisitorCharacter } from '../characters/VisitorCharacter.ts'
import { CloseCameraFade } from '../characters/CloseCameraFade.ts'
import { JumpButton } from '../controls/JumpButton.ts'
import { KEYBOARD_TURN_SPEED, KeyboardMovementControls } from '../controls/KeyboardMovementControls.ts'
import { MovementInput } from '../controls/MovementInput.ts'
import { VirtualJoystick } from '../controls/VirtualJoystick.ts'
import { captureFreePhoto } from '../photo/photoShot.ts'
import { createFrogVisitorModel, FROG_VISITOR_CONFIG, KKEBOOK_SEAT_BOTTOM, type FrogVisitorVisual } from '../characters/models/FrogVisitorModel.ts'
import { GridPathfinder } from '../characters/pathfinding/GridPathfinder.ts'
import { VisitorOverheadDisplay } from '../characters/VisitorOverheadDisplay.ts'
import { GuestbookPostits } from '../guestbook/GuestbookPostits.ts'
import { GuestbookFurniture, getGuestbookFurnitureObstacles, type GuestbookSeat } from '../guestbook/GuestbookFurniture.ts'
import { GuestbookLinkObjects } from '../guestbook/GuestbookLinkObjects.ts'
import type { InstagramLink } from '../config/externalLinks.ts'
import { GUESTBOOK_WALL_TEXTS } from '../guestbook/guestbookWallTexts.ts'
import { WallTexts } from './exhibition/wallTexts.ts'
import { RoomNotice } from '../ui/RoomNotice.ts'
import { SeatKeyHint } from '../ui/SeatKeyHint.ts'
import { GUESTBOOK_ROOM_APPEARANCE, GUESTBOOK_ROOM_CONFIG } from '../guestbook/guestbookRoomConfig.ts'
import type { GuestbookEntry } from '../guestbook/types.ts'
import { EmotionStateStore } from '../user/EmotionState.ts'
import { ThirdPersonCamera } from './cameras/ThirdPersonCamera.ts'
import { CAMERA_INTERACTION_CONFIG } from './cameras/visitorCameraConfig.ts'
import { ExhibitionRoom } from './exhibition/ExhibitionRoom.ts'
import type { FrogCustomization } from '../characters/customization/types.ts'
import { PortalApproach } from './portals/PortalApproach.ts'
import { GUESTBOOK_PORTALS } from './portals/portalConfig.ts'
import { PortalSet, type PortalInstance } from './portals/PortalSet.ts'
import { RemoteVisitors } from '../realtime/RemoteVisitors.ts'
import type { LocalVisitorSnapshot, SharedRoomHost } from '../realtime/SharedRoomSession.ts'
import type { PortalAction } from './portals/types.ts'

/** 키보드로 다닐 때 문 앞 "Enter …" 안내를 띄우는 거리(m, 문 앞에 서는 자리에서) · 안내 높이(m) */
const PORTAL_KEY_HINT_DISTANCE = 2.0
const PORTAL_KEY_HINT_HEIGHT = 0.9

/** 키보드로 다닐 때 "Space 앉기"를 띄우는 거리 (앉기 전에 서는 자리에서) */
const SEAT_KEY_HINT_DISTANCE = 1.0
/** 이만큼 가까우면 걸어가지 않고 바로 앉는다 */
const SEAT_ALREADY_NEAR = 0.35
/** 키보드로 다닐 때 "Enter 인스타그램"을 띄우는 거리 (구슬 바로 아래 바닥에서, 테이블 옆에 서면 닿음) */
const LINK_KEY_HINT_DISTANCE = 2.3

interface PointerInteraction {
  button: number
  hasDragged: boolean
  lastX: number
  lastY: number
  pointerId: number
  startX: number
  startY: number
}

/** 방명록 방. 모두가 같은 방명록을 보고, 실시간 함께 있기가 연결되면 다른 방문자 개구리도 보인다. */
export class GuestbookScene implements SharedRoomHost {
  private readonly canvas: HTMLCanvasElement
  private readonly character: VisitorCharacter
  /** 카메라가 바짝 붙으면 깨북이를 반투명하게 */
  private readonly closeCameraFade: CloseCameraFade
  private readonly clock = new Clock()
  private readonly container: HTMLElement
  private readonly destinationMarker = new DestinationMarker()
  private readonly directMovementCameraDirection = new Vector3()
  private readonly keyboardControls: KeyboardMovementControls
  /** 지난 프레임에 ← → 로 돌고 있었는지 */
  private wasKeyboardTurning = false
  private readonly joystick: VirtualJoystick
  private readonly jumpButton: JumpButton
  private readonly movementInput = new MovementInput()
  private wasDirectMoving = false
  private readonly emotionState: EmotionStateStore
  private readonly frogVisual: FrogVisitorVisual
  private interactionEnabled = true
  private readonly overheadDisplay: VisitorOverheadDisplay
  private readonly onEntrySelected: (entry: GuestbookEntry) => void
  private readonly onPortalEnter: (action: PortalAction) => void
  private readonly pathfinder: GridPathfinder
  /** 같은 방에 있는 다른 방문자 개구리 (실시간 함께 있기) */
  readonly remoteVisitors: RemoteVisitors
  private readonly pointer = new Vector2()
  private pointerInteraction: PointerInteraction | undefined
  private readonly postits: GuestbookPostits
  /** 비서재처럼 꾸민 가구 (테이블 · 책장 · 조명 …) */
  private readonly furniture = new GuestbookFurniture()
  /** 테이블 위에 떠 있는 인스타그램 오브제 (12-17) */
  private readonly linkObjects = new GuestbookLinkObjects()
  private readonly onLinkSelected: (link: InstagramLink) => void
  /** 키보드: 구슬 가까이 서면 구슬 아래 "Enter 인스타그램" */
  private readonly linkKeyHint: SeatKeyHint
  private linkKeyTarget: InstagramLink | undefined
  /** 키보드: 문 앞에 서면 "Enter 들어가기" (12-18) */
  private readonly portalKeyHint: SeatKeyHint
  private portalKeyTarget: PortalInstance | undefined
  private readonly portalHintPosition = new Vector3()
  /** 북쪽 벽 가운데 마무리 시 */
  private readonly wallTexts: WallTexts
  /** 걸어가는 중인 의자 · 벤치 자리 */
  private pendingSeat: GuestbookSeat | undefined
  /** 지금 앉아 있는 자리 */
  private seatedAt: GuestbookSeat | undefined
  private seatedSince = 0
  private seatTakenNotice: RoomNotice | undefined
  private readonly seatKeyHint: SeatKeyHint
  private seatKeyTarget: GuestbookSeat | undefined
  private readonly seatHintPosition = new Vector3()
  /** 키보드로 걸은 적이 있으면 "Space 앉기" 안내를 띄운다 (휴대폰 조이스틱에는 Space가 없음) */
  private hasUsedKeyboard = false
  private readonly portalApproach: PortalApproach
  private readonly portals: PortalSet
  private readonly raycaster = new Raycaster()
  private readonly renderer: WebGLRenderer
  private readonly room: ExhibitionRoom
  private readonly scene = new Scene()
  private readonly thirdPersonCamera = new ThirdPersonCamera()
  private animationFrameId: number | undefined

  constructor(
    container: HTMLElement,
    nickname: string,
    emotionState: EmotionStateStore,
    customization: FrogCustomization,
    entries: readonly GuestbookEntry[],
    onEntrySelected: (entry: GuestbookEntry) => void,
    onPortalEnter: (action: PortalAction) => void,
    onLinkSelected: (link: InstagramLink) => void,
  ) {
    this.container = container
    this.emotionState = emotionState
    this.onEntrySelected = onEntrySelected
    this.onPortalEnter = onPortalEnter
    this.onLinkSelected = onLinkSelected
    this.renderer = new WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFSoftShadowMap
    container.append(this.renderer.domElement)
    this.canvas = this.renderer.domElement

    this.room = new ExhibitionRoom(GUESTBOOK_ROOM_CONFIG, GUESTBOOK_ROOM_APPEARANCE, getGuestbookFurnitureObstacles())
    this.frogVisual = createFrogVisitorModel(customization)
    this.character = new VisitorCharacter(this.frogVisual, this.room.navigation.spawnPoint, FROG_VISITOR_CONFIG)
    this.closeCameraFade = new CloseCameraFade(this.character.root)
    this.overheadDisplay = new VisitorOverheadDisplay(nickname, {
      nicknameHeight: FROG_VISITOR_CONFIG.nicknameHeight,
      emoteHeight: FROG_VISITOR_CONFIG.emoteHeight,
    })
    this.character.body.add(this.overheadDisplay.group)
    this.pathfinder = new GridPathfinder(this.room.navigation, this.character.collisionRadius)
    this.character.setCollisionCheck((point) => this.pathfinder.canStandAt(point))
    this.remoteVisitors = new RemoteVisitors(this.pathfinder, this.room.navigation.spawnPoint, this.furniture.seats)
    // 바닥: 가벼운 루프 카펫 무늬 (재질은 furniture가 정리)
    this.room.floor.mesh.material.dispose()
    this.room.floor.mesh.material = this.furniture.createCarpet(GUESTBOOK_ROOM_APPEARANCE.floorColor ?? '#3a3a3d')
    this.wallTexts = new WallTexts(GUESTBOOK_WALL_TEXTS, GUESTBOOK_ROOM_CONFIG, '방명록')
    this.postits = new GuestbookPostits(entries)
    this.portals = new PortalSet(GUESTBOOK_PORTALS, this.room.exteriorWalls, this.pathfinder)
    this.portalApproach = new PortalApproach(
      this.character,
      this.destinationMarker,
      this.pathfinder,
      (portal) => this.onPortalEnter(portal.config.action),
    )
    this.scene.add(this.room.group, this.furniture.group, this.wallTexts.group, this.character.root, this.destinationMarker.mesh, this.postits.group, this.portals.group, this.remoteVisitors.group, this.linkObjects.group)
    this.createLighting()
    this.thirdPersonCamera.update(this.character.getCameraTarget(), this.room.getCameraOccluders(), this.room.getCameraBounds())
    this.registerPointerControls()
    this.keyboardControls = new KeyboardMovementControls(this.movementInput, () => this.interactionEnabled, this.onSpaceKey)
    this.seatKeyHint = new SeatKeyHint(this.container)
    this.linkKeyHint = new SeatKeyHint(this.container, 'Enter')
    this.portalKeyHint = new SeatKeyHint(this.container, 'Enter')
    window.addEventListener('keydown', this.onLinkKey)
    this.joystick = new VirtualJoystick(this.container, this.movementInput)
    this.jumpButton = new JumpButton(this.container, () => this.character.jump())
    this.resize()
    window.addEventListener('resize', this.resize)
  }

  start(): void {
    this.clock.start()
    this.render()
  }

  addEntry(entry: GuestbookEntry): boolean {
    return this.postits.add(entry)
  }

  /** 벽의 포스트잇을 모두 다시 붙인다 (방명록이 차서 포스트잇 크기가 바뀌었을 때) */
  replaceEntries(entries: readonly GuestbookEntry[]): void {
    this.postits.clear()
    for (const entry of entries) this.postits.add(entry)
  }

  removeEntry(entryId: string): boolean {
    return this.postits.remove(entryId)
  }

  /** 다른 사람이 방금 붙인 글: 카메라는 그대로 두고 반짝임만 */
  highlightEntry(entryId: string): void {
    this.postits.highlight(entryId)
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

  /** Draws attention to a just-created note without moving the visitor or changing zoom. */
  revealEntry(entry: GuestbookEntry): void {
    const position = this.postits.getPosition(entry.id)
    if (!position) return
    this.postits.highlight(entry.id)
    this.thirdPersonCamera.guideToward(this.character.getCameraTarget(), position)
  }

  dispose(): void {
    if (this.animationFrameId !== undefined) window.cancelAnimationFrame(this.animationFrameId)
    window.removeEventListener('resize', this.resize)
    this.keyboardControls.dispose()
    this.joystick.dispose()
    this.jumpButton.dispose()
    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.canvas.removeEventListener('pointermove', this.onPointerMove)
    this.canvas.removeEventListener('pointerup', this.onPointerUp)
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel)
    this.canvas.removeEventListener('contextmenu', this.preventContextMenu)
    this.canvas.removeEventListener('wheel', this.onWheel)
    this.character.body.remove(this.overheadDisplay.group)
    this.overheadDisplay.dispose()
    this.frogVisual.dispose()
    this.remoteVisitors.dispose()
    this.furniture.dispose()
    this.linkObjects.dispose()
    this.wallTexts.dispose()
    this.seatKeyHint.dispose()
    this.linkKeyHint.dispose()
    this.portalKeyHint.dispose()
    window.removeEventListener('keydown', this.onLinkKey)
    this.seatTakenNotice?.dispose()
    this.destinationMarker.dispose()
    this.postits.dispose()
    this.portals.dispose()
    this.renderer.dispose()
    this.canvas.remove()
  }

  setInteractionEnabled(enabled: boolean): void {
    this.interactionEnabled = enabled
    this.character.setMovementEnabled(enabled)
    this.joystick.setEnabled(enabled)
    this.jumpButton.setEnabled(enabled)
    this.canvas.style.cursor = enabled ? 'default' : ''
    if (!enabled) {
      this.postits.setHovered(undefined)
      this.portalApproach.cancel()
      this.cancelPendingSeat()
    }
  }

  /** 인증샷 (정사각형): 바라보던 방향(방명록 벽, 주변 관람객)을 배경으로 광각으로 찍는다 */
  capturePhoto(): HTMLCanvasElement {
    this.closeCameraFade.reset()
    return captureFreePhoto({
      renderer: this.renderer,
      scene: this.scene,
      viewCamera: this.thirdPersonCamera.camera,
      frog: this.character.root,
      occluders: this.room.getCameraOccluders(),
    })
  }

  applyCustomization(customization: FrogCustomization): void {
    this.frogVisual.applyCustomization(customization)
  }

  private createLighting(): void {
    this.scene.background = new Color('#b9c1c5')
    // 12-15: 흰 천장이 어둡게 보이지 않게 아래쪽(바닥에서 올라오는) 빛을 밝게
    this.scene.add(new HemisphereLight('#fffaf0', '#b9b4aa', 1.85))
    const light = new DirectionalLight('#fff4dc', 3.1)
    light.position.set(7, 15, 9)
    light.castShadow = true
    light.shadow.mapSize.set(2048, 2048)
    // 매끈한 곡면(캐릭터)에 생기는 물결 무늬 그림자를 막는 보정값
    light.shadow.normalBias = 0.04
    light.shadow.camera.left = -12
    light.shadow.camera.right = 12
    light.shadow.camera.top = 10
    light.shadow.camera.bottom = -10
    this.scene.add(light)
  }

  private registerPointerControls(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerup', this.onPointerUp)
    this.canvas.addEventListener('pointercancel', this.onPointerCancel)
    this.canvas.addEventListener('contextmenu', this.preventContextMenu)
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false })
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!this.interactionEnabled || (event.button !== 0 && event.button !== 2)) return
    if (event.button === 2) event.preventDefault()
    this.pointerInteraction = {
      button: event.button, hasDragged: false, lastX: event.clientX, lastY: event.clientY,
      pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
    }
    this.canvas.setPointerCapture(event.pointerId)
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.interactionEnabled) return
    const interaction = this.pointerInteraction
    if (!interaction || interaction.pointerId !== event.pointerId) {
      this.updatePostitHover(event)
      return
    }
    if (!interaction.hasDragged && Math.hypot(event.clientX - interaction.startX, event.clientY - interaction.startY) < CAMERA_INTERACTION_CONFIG.dragThreshold) return
    interaction.hasDragged = true
    this.thirdPersonCamera.rotate(event.clientX - interaction.lastX, event.clientY - interaction.lastY)
    interaction.lastX = event.clientX
    interaction.lastY = event.clientY
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    const interaction = this.pointerInteraction
    if (!interaction || interaction.pointerId !== event.pointerId) return
    if (this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId)
    this.pointerInteraction = undefined
    if (this.interactionEnabled && interaction.button === 0 && !interaction.hasDragged) this.handleClick(event)
  }

  private readonly onPointerCancel = (event: PointerEvent): void => {
    if (this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId)
    this.pointerInteraction = undefined
  }

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault()
    if (!this.interactionEnabled) return
    const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * CAMERA_INTERACTION_CONFIG.wheelLineSize : event.deltaY
    this.thirdPersonCamera.zoom(delta)
  }

  private readonly preventContextMenu = (event: MouseEvent): void => event.preventDefault()

  private handleClick(event: PointerEvent): void {
    this.setRayFromEvent(event)
    const postitHit = this.raycaster.intersectObject(this.postits.group, true)[0]
    const entry = postitHit ? this.postits.getEntryFromObject(postitHit.object) : undefined
    if (entry) {
      this.portalApproach.cancel()
      this.onEntrySelected(entry)
      return
    }
    const link = this.getLinkAtRay()
    if (link) {
      this.portalApproach.cancel()
      this.onLinkSelected(link)
      return
    }
    const seat = this.getSeatAtRay()
    if (seat) {
      if (this.seatedAt?.id !== seat.id && this.pendingSeat?.id !== seat.id) this.startSeating(seat)
      return
    }
    // 앉아 있다가 다른 곳을 누르면 먼저 일어난다
    if (this.seatedAt) this.standUp()
    this.cancelPendingSeat()
    const portal = this.getPortalAtRay()
    if (portal) {
      this.portalApproach.start(portal)
      return
    }
    this.portalApproach.cancel()
    const floorHit = this.raycaster.intersectObject(this.room.floor.mesh)[0]
    if (!floorHit) return
    const destination = { x: floorHit.point.x, z: floorHit.point.z }
    if (!this.pathfinder.isWalkableDestination(destination)) return
    const path = this.pathfinder.findPath(this.character.root.position, destination)
    if (!this.character.setPath(path)) return
    const finalDestination = path.at(-1)
    if (finalDestination) this.destinationMarker.show(finalDestination)
  }

  private updatePostitHover(event: PointerEvent): void {
    this.setRayFromEvent(event)
    const hit = this.raycaster.intersectObject(this.postits.group, true)[0]
    const entry = hit ? this.postits.getEntryFromObject(hit.object) : undefined
    this.postits.setHovered(entry)
    const link = entry ? undefined : this.getLinkAtRay()
    this.linkObjects.setHovered(link)
    const portal = entry || link ? undefined : this.getPortalAtRay()
    const seat = entry || link || portal ? undefined : this.getSeatAtRay()
    this.canvas.style.cursor = entry || link || portal || seat ? 'pointer' : 'default'
  }

  /** 누른 곳이 테이블 위 인스타그램 오브제면 (벽이 앞에 있으면 아님) */
  private getLinkAtRay(): InstagramLink | undefined {
    const hit = this.raycaster.intersectObjects(this.linkObjects.targets, false)[0]
    if (!hit) return undefined
    const roomHit = this.raycaster.intersectObject(this.room.group, true)[0]
    if (roomHit && roomHit.distance < hit.distance) return undefined
    return this.linkObjects.getLinkFromObject(hit.object)
  }

  /** 누른 곳이 의자 · 벤치면 (가까운 벽 · 포스트잇이 앞에 있으면 아님) */
  private getSeatAtRay(): GuestbookSeat | undefined {
    const hit = this.raycaster.intersectObject(this.furniture.seatTargets, true)[0]
    if (!hit) return undefined
    const roomHit = this.raycaster.intersectObject(this.room.group, true)[0]
    if (roomHit && roomHit.distance < hit.distance) return undefined
    return this.furniture.getSeatFromObject(hit.object)
  }

  /** 의자 앞(뒤)까지 걸어간 뒤 앉는다. 다른 관람객이 앉아 있으면 안내만 한다 */
  private startSeating(seat: GuestbookSeat): void {
    if (this.remoteVisitors.isSeatTaken(seat.id)) {
      this.showSeatTakenNotice()
      return
    }
    this.portalApproach.cancel()
    if (this.seatedAt) this.standUp()
    this.pendingSeat = seat
    const position = this.character.root.position
    if (Math.hypot(position.x - seat.approachPoint.x, position.z - seat.approachPoint.z) <= SEAT_ALREADY_NEAR) return
    const path = this.pathfinder.findPath(position, seat.approachPoint)
    if (!this.character.setPath(path)) {
      this.pendingSeat = undefined
      return
    }
    this.destinationMarker.show(seat.approachPoint)
  }

  private updatePendingSeat(): void {
    const seat = this.pendingSeat
    if (!seat || this.character.isMoving) return
    this.pendingSeat = undefined
    this.destinationMarker.hide()
    // 걸어오는 동안 다른 관람객이 먼저 앉았으면 앉지 않는다
    if (this.remoteVisitors.isSeatTaken(seat.id)) {
      this.showSeatTakenNotice()
      return
    }
    this.character.sitAt(seat.position, seat.facing, seat.seatTop - KKEBOOK_SEAT_BOTTOM)
    this.seatedAt = seat
    this.seatedSince = Date.now()
  }

  private standUp(): void {
    const seat = this.seatedAt
    if (!seat) return
    this.seatedAt = undefined
    this.character.standAt(seat.approachPoint)
  }

  private cancelPendingSeat(): void {
    if (!this.pendingSeat) return
    this.pendingSeat = undefined
    this.character.clearPath()
    this.destinationMarker.hide()
  }

  /** 실시간 함께 있기: 같은 자리를 다른 관람객이 먼저 골랐으면 일어난다 */
  yieldSeat(): void {
    if (!this.seatedAt) return
    this.standUp()
    this.showSeatTakenNotice()
  }

  private showSeatTakenNotice(): void {
    this.seatTakenNotice?.dispose()
    this.seatTakenNotice = new RoomNotice(this.container, '다른 관람객이 앉아 있어요', 2200)
  }

  /** Space: 앉아 있으면 일어나고, "Space 앉기" 안내가 떠 있으면 앉고, 그 밖에는 점프 */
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

  /** Enter: 가까운 인스타그램 구슬의 안내 카드를 연다 (버튼 · 글 입력에 있는 Enter는 건드리지 않음) */
  private readonly onLinkKey = (event: KeyboardEvent): void => {
    if (event.code !== 'Enter' && event.code !== 'NumpadEnter') return
    if (event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const target = event.target
    if (target instanceof HTMLElement && target !== document.body && target !== this.canvas) return
    if (!this.interactionEnabled) return
    const link = this.linkKeyTarget
    if (link) {
      event.preventDefault()
      this.portalApproach.cancel()
      this.onLinkSelected(link)
      return
    }
    // 12-18: 문 앞이면 그 문으로 (전시실로 돌아가기 · GIFT SHOP)
    const portal = this.portalKeyTarget
    if (!portal) return
    event.preventDefault()
    this.cancelPendingSeat()
    this.portalApproach.start(portal)
  }

  /**
   * 키보드로 다니는 관람객에게만 (12-18): 문 앞에 서면 문 안에 "Enter 들어가기" 안내 (문 이름은 문에 이미 쓰여 있음).
   * Enter를 누르면 문을 눌렀을 때처럼 문 앞까지 걸어가 다음 방으로 간다.
   */
  private updatePortalKeyHint(): void {
    const hint = this.portalKeyHint
    this.portalKeyTarget = undefined
    if (!this.hasUsedKeyboard || !this.interactionEnabled || this.seatedAt || this.linkKeyTarget !== undefined || this.portalApproach.activePortalId !== undefined) {
      hint.hide()
      return
    }
    const position = this.character.root.position
    const portal = this.portals.findNearest(position.x, position.z, PORTAL_KEY_HINT_DISTANCE)
    if (!portal) {
      hint.hide()
      return
    }
    // 문 안 검은 면, 문 이름 글자보다 조금 아래
    this.portalHintPosition.copy(portal.facingPoint).setY(PORTAL_KEY_HINT_HEIGHT).project(this.thirdPersonCamera.camera)
    if (this.portalHintPosition.z > 1) {
      hint.hide()
      return
    }
    const { clientWidth, clientHeight } = this.container
    this.portalKeyTarget = portal
    hint.showAt(((this.portalHintPosition.x + 1) / 2) * clientWidth, ((1 - this.portalHintPosition.y) / 2) * clientHeight, '들어가기')
  }

  /** 키보드로 다니는 관람객에게만: 테이블 옆에 서면 가까운 구슬 아래 "Enter 인스타그램" (12-17) */
  private updateLinkKeyHint(): void {
    const hint = this.linkKeyHint
    this.linkKeyTarget = undefined
    if (!this.hasUsedKeyboard || !this.interactionEnabled || this.seatedAt) {
      hint.hide()
      return
    }
    const position = this.character.root.position
    const nearest = this.linkObjects.findNearest(position.x, position.z, LINK_KEY_HINT_DISTANCE)
    if (!nearest) {
      hint.hide()
      return
    }
    const projected = nearest.hintPoint.project(this.thirdPersonCamera.camera)
    if (projected.z > 1) {
      hint.hide()
      return
    }
    const { clientWidth, clientHeight } = this.container
    this.linkKeyTarget = nearest.link
    hint.showAt(((projected.x + 1) / 2) * clientWidth, ((1 - projected.y) / 2) * clientHeight, '인스타그램')
  }

  /** 키보드로 다니는 관람객에게만: 의자 · 벤치 가까이 서면 "Space 앉기", 앉아 있으면 "Space 일어나기" */
  private updateSeatKeyHint(): void {
    const hint = this.seatKeyHint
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
    let nearest: GuestbookSeat | undefined
    let nearestDistance = SEAT_KEY_HINT_DISTANCE
    for (const seat of this.furniture.seats) {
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
    this.seatHintPosition.copy(nearest.hintPoint).project(this.thirdPersonCamera.camera)
    if (this.seatHintPosition.z > 1) {
      hint.hide()
      return
    }
    const { clientWidth, clientHeight } = this.container
    this.seatKeyTarget = nearest
    hint.showAt(((this.seatHintPosition.x + 1) / 2) * clientWidth, ((1 - this.seatHintPosition.y) / 2) * clientHeight, '앉기')
  }

  /** A portal remains non-interactive when a room wall is physically in front of it. */
  private getPortalAtRay(): PortalInstance | undefined {
    const portalHit = this.raycaster.intersectObject(this.portals.group, true)[0]
    if (!portalHit) return undefined
    const roomHit = this.raycaster.intersectObject(this.room.group, true)[0]
    if (roomHit && roomHit.distance <= portalHit.distance) return undefined
    return this.portals.getPortalFromObject(portalHit.object)
  }

  private setRayFromEvent(event: PointerEvent): void {
    const bounds = this.canvas.getBoundingClientRect()
    this.pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1)
    this.raycaster.setFromCamera(this.pointer, this.thirdPersonCamera.camera)
  }

  private readonly resize = (): void => {
    const { clientHeight, clientWidth } = this.container
    this.thirdPersonCamera.camera.aspect = Math.max(clientWidth, 1) / Math.max(clientHeight, 1)
    this.thirdPersonCamera.camera.updateProjectionMatrix()
    this.renderer.setSize(Math.max(clientWidth, 1), Math.max(clientHeight, 1), false)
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
          this.portalApproach.cancel()
          this.cancelPendingSeat()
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
    if (isActive && this.movementInput.has('keyboard')) this.hasUsedKeyboard = true
    // 앉아 있을 때 방향키 · 조이스틱을 움직이면 먼저 일어나서 의자 앞에 선 뒤 걷는다
    if (isActive && this.seatedAt) this.standUp()
    if (isActive && !this.wasDirectMoving) {
      // Walking by hand takes over from any click-started approach.
      this.portalApproach.cancel()
      this.cancelPendingSeat()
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

  private readonly render = (): void => {
    const deltaSeconds = Math.min(this.clock.getDelta(), 0.05)
    const now = Date.now()
    this.applyKeyboardTurn(deltaSeconds)
    this.applyDirectMovementInput()
    const wasMoving = this.character.isMoving
    this.character.update(deltaSeconds)
    if (wasMoving && !this.character.isMoving) this.destinationMarker.hide()
    this.updatePendingSeat()
    this.updateSeatKeyHint()
    this.updateLinkKeyHint()
    this.updatePortalKeyHint()
    this.destinationMarker.update(deltaSeconds)
    this.remoteVisitors.update(deltaSeconds, now, this.character.root.position)
    this.postits.update(now)
    this.linkObjects.update(now / 1_000, deltaSeconds)
    this.portalApproach.update(deltaSeconds)
    this.portals.update(now / 1_000)
    this.overheadDisplay.updateEmotion(this.emotionState.state, now)
    this.emotionState.clearExpired(now)
    this.thirdPersonCamera.update(this.character.getCameraTarget(), this.room.getCameraOccluders(), this.room.getCameraBounds(), deltaSeconds)
    this.closeCameraFade.update(this.thirdPersonCamera.currentDistance)
    this.renderer.render(this.scene, this.thirdPersonCamera.camera)
    this.animationFrameId = window.requestAnimationFrame(this.render)
  }
}
