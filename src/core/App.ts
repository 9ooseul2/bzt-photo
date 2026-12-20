import { ExhibitionScene } from '../scenes/ExhibitionScene.ts'
import { GuestbookScene } from '../scenes/GuestbookScene.ts'
import { createExhibitionShell } from '../ui/createExhibitionShell.ts'
import { EntryScreen } from '../ui/EntryScreen.ts'
import { FloatingActions } from '../ui/FloatingActions.ts'
import { LoadingScreen } from '../ui/LoadingScreen.ts'
import { Prologue } from '../ui/Prologue.ts'
import { ViewingGuide } from '../ui/ViewingGuide.ts'
import { GuestbookUi } from '../ui/GuestbookUi.ts'
import { PhotoPreview } from '../ui/PhotoPreview.ts'
import { PhotoRetakeBar } from '../ui/PhotoRetakeBar.ts'
import { composePhotoCard } from '../photo/photoCard.ts'
import { EmotionStateStore } from '../user/EmotionState.ts'
import { VisitorSession } from '../user/VisitorSession.ts'
import { GuestbookRepository, GuestbookSaveFailure, type GuestbookSaveError } from '../guestbook/GuestbookRepository.ts'
import { GUESTBOOK_CAPACITY, GUESTBOOK_ROOM_DIMENSIONS, layoutGuestbookWall } from '../guestbook/GuestbookPlacement.ts'
import { SharedRoomSession } from '../realtime/SharedRoomSession.ts'
import { SAMPLE_GUESTBOOK_ENTRIES } from '../guestbook/sampleEntries.ts'
import { preloadGuestbookFont } from '../guestbook/guestbookFont.ts'
import type { GuestbookColor, GuestbookEntry } from '../guestbook/types.ts'
import { FrogCustomizationStore } from '../characters/customization/FrogCustomizationStore.ts'
import type { FrogCustomization } from '../characters/customization/types.ts'
import { CustomizerScreen } from '../ui/CustomizerScreen.ts'
import { ArtworkViewer, type ViewerItem } from '../ui/ArtworkViewer.ts'
import { readingTextFor } from '../scenes/exhibition/wallTexts.ts'
import { GiftShopCard } from '../ui/GiftShopCard.ts'
import { RoomIntroReader } from '../ui/RoomIntroReader.ts'
import { RoomSwitcher } from '../ui/RoomSwitcher.ts'
import { EXHIBITION_ROOMS, getExhibitionRoom } from '../rooms/roomRegistry.ts'
import type { ExhibitionRoomDefinition } from '../rooms/types.ts'
import type { PortalConfig } from '../scenes/portals/types.ts'
import { NullOccupancyProvider } from '../services/occupancy.ts'

/** 탭을 숨긴 뒤 이만큼 지나면 실시간 연결을 끊는다 (돌아오면 다시 연결) */
const SHARED_ROOM_HIDDEN_GRACE_MS = 30_000
/** 방 안에서 이만큼 아무 조작이 없으면 실시간 연결을 끊는다 (움직이면 다시 연결) */
const SHARED_ROOM_IDLE_MS = 10 * 60_000
/** 조작이 없는지 살펴보는 간격 */
const SHARED_ROOM_IDLE_CHECK_MS = 30_000

/** Coordinates the page shell and the active 3D exhibition scene. */
/** 방명록 저장 실패 시 안내 문구 */
const GUESTBOOK_SAVE_MESSAGES: Readonly<Record<GuestbookSaveError, string>> = {
  'too-fast': '방명록은 30초에 한 번 남길 수 있어요. 잠시 후 다시 시도해 주세요.',
  busy: '지금 방명록이 붐벼요. 잠시 후 다시 시도해 주세요.',
  invalid: '내용을 확인해 주세요. (메시지 200자 이내)',
  network: '방명록을 저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
}

/** 서문 화면에서 사진을 기다리는 최대 시간(ms). 넘으면 사진이 덜 왔어도 입장 안내를 시작한다 */
const PROLOGUE_MAX_WAIT_MS = 20000

export class App {
  private readonly canvasHost: HTMLDivElement
  private readonly customizer: CustomizerScreen
  private readonly customizeButton: HTMLButtonElement
  private readonly customizationStore = new FrogCustomizationStore()
  private customizerMode: 'edit' | 'entry' = 'entry'
  private readonly entryScreen: EntryScreen
  private readonly floatingActions: FloatingActions
  private readonly emotionState = new EmotionStateStore()
  private readonly artworkViewer: ArtworkViewer
  private readonly guestbookRepository = new GuestbookRepository()
  /** 지금 방명록 방 벽에 붙어 있는 글 (자리 계산용) */
  private guestbookEntries: GuestbookEntry[] = []
  /** 지금 벽에 붙은 포스트잇 크기 (방명록이 차면 작아진다) */
  private guestbookPostitSize = 0
  private readonly giftShopCard: GiftShopCard
  private readonly guestbookUi: GuestbookUi
  private readonly helpButton: HTMLButtonElement
  private readonly loadingScreen: LoadingScreen
  private readonly prologue: Prologue
  private readonly minimapHost: HTMLElement
  private readonly roomIntroReader: RoomIntroReader
  private readonly roomSwitcher: RoomSwitcher
  private readonly session = new VisitorSession()
  private readonly viewingGuide: ViewingGuide
  private readonly transitionHost: HTMLElement
  private readonly occupancyProvider = new NullOccupancyProvider()
  private currentRoomId = 'room-1'
  private guestbookScene: GuestbookScene | undefined
  private lastExhibitionRoomId = 'room-1'
  private scene: ExhibitionScene | undefined
  private sceneTransitionInProgress = false
  /** 방명록 · 영상관의 실시간 함께 있기 (그 밖의 방에서는 없음) */
  private sharedRoom: SharedRoomSession | undefined
  /** 지금 방(방명록 · 영상관)의 실시간 연결을 다시 만드는 함수. 탭을 숨겼다 돌아올 때 쓴다 (12-20) */
  private sharedRoomFactory: (() => SharedRoomSession) | undefined
  private sharedRoomPauseTimer: number | undefined
  /** 마지막으로 클릭 · 터치 · 키보드를 쓴 시각 (조작 없으면 끊기용, 12-20) */
  private lastInteractionAt = Date.now()
  private readonly photoButton: HTMLButtonElement
  private readonly photoPreview: PhotoPreview
  private readonly photoRetakeBar: PhotoRetakeBar

  constructor(rootElement: HTMLElement) {
    const shell = createExhibitionShell(rootElement)
    this.canvasHost = shell.canvasHost
    this.customizeButton = shell.customizeButton
    this.helpButton = shell.helpButton
    this.minimapHost = shell.minimapHost
    this.transitionHost = shell.sceneTransition
    this.roomSwitcher = new RoomSwitcher(
      shell.roomSwitcherHost,
      EXHIBITION_ROOMS,
      this.occupancyProvider,
      {
        onSelect: (roomId) => { void this.moveToRoom(roomId) },
        onGuestbook: () => { void this.enterGuestbook() },
      },
    )
    this.loadingScreen = new LoadingScreen(shell.loadingHost)
    this.prologue = new Prologue(shell.loadingHost.parentElement ?? document.body)
    this.floatingActions = new FloatingActions(shell.floatingActionsHost, shell.canvasHost)
    this.artworkViewer = new ArtworkViewer(shell.artworkViewerHost, (isVisible) => {
      this.scene?.setInteractionEnabled(!isVisible)
      if (isVisible) this.floatingActions.close()
    }, (artwork) => this.takePhoto(artwork.id))
    this.photoButton = shell.photoButton
    this.photoButton.addEventListener('click', () => this.takePhoto())
    this.photoPreview = new PhotoPreview(shell.photoPreviewHost, (isVisible) => {
      this.scene?.setInteractionEnabled(!isVisible)
      this.guestbookScene?.setInteractionEnabled(!isVisible)
    }, () => this.photoRetakeBar.show())
    // 다시 찍기: 미리보기를 닫고 자리 · 시점을 바꿀 기회를 준 뒤, [찍기]를 누르면 같은 방식(작품과 함께/자유)으로 찍는다
    this.photoRetakeBar = new PhotoRetakeBar(shell.photoPreviewHost.parentElement ?? document.body, () => this.takePhoto(this.lastPhotoArtworkId))
    this.roomIntroReader = new RoomIntroReader(shell.roomIntroReaderHost, (isVisible) => {
      this.scene?.setInteractionEnabled(!isVisible)
      if (isVisible) this.floatingActions.close()
    })
    this.giftShopCard = new GiftShopCard(shell.giftShopCardHost, (isVisible) => {
      this.guestbookScene?.setInteractionEnabled(!isVisible)
      if (isVisible) this.floatingActions.close()
    })
    this.customizer = new CustomizerScreen(
      shell.customizerHost,
      this.session,
      (customization, nickname) => this.confirmCustomization(customization, nickname),
      () => this.cancelCustomization(),
    )
    this.customizeButton.addEventListener('click', () => this.openCustomizationEditor())
    this.guestbookUi = new GuestbookUi(
      {
        modalHost: shell.guestbookModalHost,
        returnButton: shell.guestbookReturnButton,
        toastHost: shell.toastHost,
        writeButton: shell.guestbookWriteButton,
      },
      {
        onLeave: () => { void this.returnToGallery() },
        onModalVisibility: (isVisible) => this.guestbookScene?.setInteractionEnabled(!isVisible),
        onSubmit: (message, color) => this.createGuestbookEntry(message, color),
        getAppearance: () => this.customizationStore.state,
      },
    )
    this.viewingGuide = new ViewingGuide(shell.guideHost, shell.helpButton, (isVisible) => {
      this.scene?.setInteractionEnabled(!isVisible)
      this.guestbookScene?.setInteractionEnabled(!isVisible)
    })
    this.entryScreen = new EntryScreen(shell.entryHost, () => this.openEntryCustomizer())
    // 창을 닫거나 다른 사이트로 가면 바로 방에서 나간다 (다른 사람 화면에서 개구리가 곧바로 사라지게)
    window.addEventListener('pagehide', () => this.pauseSharedRoom())
    // 뒤로 가기로 다시 돌아온 경우 (브라우저가 페이지를 그대로 보관했다가 되살린 경우)
    window.addEventListener('pageshow', (event) => { if (event.persisted) this.resumeSharedRoom() })
    // 12-20: 탭을 숨기거나 휴대폰 화면을 끄면 잠시 뒤 연결을 끊고, 돌아오면 다시 잇는다
    // (숨겨진 탭이 연결을 붙잡거나 재연결을 반복해 동시 접속 수가 부풀던 문제)
    document.addEventListener('visibilitychange', () => this.handleVisibilityChange())
    // 12-20: 화면은 켜 둔 채 자리를 비운 경우 — 10분 동안 조작이 없으면 끊고, 다시 만지면 잇는다
    const markInteraction = (): void => this.handleInteraction()
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const) {
      window.addEventListener(type, markInteraction, { capture: true, passive: true })
    }
    window.setInterval(() => this.checkSharedRoomIdle(), SHARED_ROOM_IDLE_CHECK_MS)
  }

  start(): void {
    this.entryScreen.show()
  }

  private lastPhotoArtworkId: string | undefined

  /**
   * 인증샷: 전시실(작품을 고르면 그 작품과 함께)·방명록 방에서 찍는다. 영상관에서는 찍지 않는다.
   * 찍은 사진은 폴라로이드(1080×1350)로 만들어 미리보기로 보여 준다. 서버로는 보내지 않는다.
   */
  private takePhoto(artworkId?: string): void {
    if (this.sceneTransitionInProgress) return
    this.photoRetakeBar.hide()
    const photo = this.guestbookScene ? this.guestbookScene.capturePhoto() : this.scene?.capturePhoto(artworkId)
    if (!photo) return
    this.lastPhotoArtworkId = artworkId
    this.photoPreview.flash()
    void this.photoPreview.open(composePhotoCard(photo))
  }

  /** 📷 버튼은 전시실·방명록 방에서만 (영상관 제외) */
  private updatePhotoButton(): void {
    this.photoButton.hidden = !(this.guestbookScene || (this.scene && !this.currentRoomDefinition.cinema))
  }

  /** 첫 화면의 "입장하기" → 꾸미기 화면 (닉네임은 여기서 입력) */
  private openEntryCustomizer(): void {
    this.photoButton.hidden = true
    this.entryScreen.hide()
    this.customizerMode = 'entry'
    this.customizer.open('entry', this.customizationStore.state)
  }

  /**
   * 입장할 때마다: 까만 화면에 전시 서문을 띄워 두고, 그 뒤에서 1관과 벽 사진을 미리 불러온다.
   * 서문이 다 뜨고 사진 준비가 끝나면 "5초 뒤 입장합니다" 카운트다운 → 저절로 1관 (처음이면 조작 안내).
   */
  private async enterWithPrologue(): Promise<void> {
    const closed = this.prologue.show()
    await this.initializeGallery(false)
    const scene = this.scene
    if (!scene) {
      // 준비하다 문제가 생기면 서문을 닫아 오류 안내("다시 시도하기")가 보이게
      this.prologue.dismiss()
      return
    }
    // 서문을 보는 동안 키보드로 캐릭터가 움직이지 않게
    scene.setInteractionEnabled(false)
    this.helpButton.hidden = true
    // 사진이 아주 느리게 오면 일정 시간 뒤에는 그냥 들어갈 수 있게 (나머지 사진은 들어가서도 계속 받아짐)
    await Promise.race([
      scene.whenPhotosReady(),
      new Promise<void>((resolve) => window.setTimeout(resolve, PROLOGUE_MAX_WAIT_MS)),
    ])
    this.prologue.setReady()
    await closed
    if (this.scene !== scene) return
    scene.setInteractionEnabled(true)
    this.viewingGuide.showAutomatically()
  }

  private async initializeGallery(
    showGuide: boolean,
    startAtPortalId: string | undefined = undefined,
    showMinimap = true,
  ): Promise<void> {
    const roomDefinition = this.currentRoomDefinition
    this.loadingScreen.show()

    // Gives the browser a paint opportunity for the loading state without adding a timed delay.
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))

    try {
      this.stopSharedRoom()
      this.scene?.dispose()
      this.scene = undefined

      const scene = new ExhibitionScene(
        this.canvasHost,
        this.session.nickname,
        this.emotionState,
        this.customizationStore.state,
        roomDefinition,
        // 같은 구역(제목이 같은) 사진끼리 벽에 걸린 순서대로 넘겨 본다. 그 구역의 벽 글이 있으면 맨 앞에 글 한 장
        (artwork) => this.artworkViewer.open(artwork, this.zoneViewerItems(roomDefinition, artwork.title)),
        (intro) => this.roomIntroReader.open(intro),
        // 벽 글을 누르면 확대 화면에서 글부터 (이어서 같은 구역 사진)
        (zone) => {
          const items = this.zoneViewerItems(roomDefinition, zone)
          if (items[0]) this.artworkViewer.open(items[0], items)
        },
        (portal) => this.handleExhibitionPortal(portal),
        this.minimapHost,
        this.occupancyProvider,
        { startAt: startAtPortalId ? { portalId: startAtPortalId } : 'spawn' },
      )
      scene.start()
      this.scene = scene
      // 영상관에서만 다른 방문자와 함께 있기 (전시실 1~4관은 혼자 보기)
      if (roomDefinition.cinema) {
        const { width, depth } = roomDefinition.config.dimensions
        this.sharedRoomFactory = () => new SharedRoomSession({
          roomKey: 'video-room',
          bounds: { halfWidth: width / 2, halfDepth: depth / 2 },
          seatIds: scene.remoteVisitors.seatIds,
          host: scene,
          nickname: this.session.nickname,
          look: this.customizationStore.state,
          emotionState: this.emotionState,
        })
        this.resumeSharedRoom()
      }
      this.loadingScreen.hide()
      this.updatePhotoButton()
      this.customizeButton.hidden = false
      this.guestbookUi.showGalleryControls()
      this.roomSwitcher.show(this.currentRoomId)
      scene.setMinimapVisible(showMinimap)
      if (showGuide) this.viewingGuide.showAutomatically()
      else this.helpButton.hidden = false
    } catch (error) {
      console.error('Failed to initialize the exhibition scene.', error)
      this.scene?.dispose()
      this.scene = undefined
      this.photoButton.hidden = true
      this.customizeButton.hidden = true
      this.loadingScreen.showError(() => {
        void this.initializeGallery(showGuide, startAtPortalId, showMinimap)
      })
    }
  }

  private async enterGuestbook(): Promise<void> {
    if (this.sceneTransitionInProgress || !this.scene) return
    this.lastExhibitionRoomId = this.currentRoomId
    // 카드 손글씨 글꼴(약 2MB)을 지금부터 받아 둔다. 첫 로딩에는 넣지 않는다.
    preloadGuestbookFont()
    this.roomSwitcher.hide()
    this.scene?.setMinimapVisible(false)
    await this.withTransition(async () => {
      this.artworkViewer.close()
      this.roomIntroReader.close()
      this.giftShopCard.close()
      this.stopSharedRoom()
      this.scene?.dispose()
      this.scene = undefined
      this.customizeButton.hidden = true
      this.guestbookUi.close()
      // 서버에서 최신 글을 불러온다. 글이 하나도 없거나 서버에 닿지 못하면 샘플 방명록을 보여준다.
      const saved = await this.guestbookRepository.loadLatest(GUESTBOOK_CAPACITY)
      if (saved === null) this.guestbookUi.toast('방명록을 불러오지 못했어요. 잠시 후 다시 들어와 주세요.')
      this.guestbookEntries = saved && saved.length > 0 ? saved : [...SAMPLE_GUESTBOOK_ENTRIES]
      const { entries, postitSize } = layoutGuestbookWall(this.guestbookEntries)
      this.guestbookPostitSize = postitSize
      this.guestbookScene = new GuestbookScene(
        this.canvasHost,
        this.session.nickname,
        this.emotionState,
        this.customizationStore.state,
        entries,
        (entry) => this.openGuestbookEntry(entry),
        (action) => {
          if (action === 'return-to-gallery') void this.returnToGallery()
          if (action === 'open-gift-shop') this.giftShopCard.open()
        },
        // 12-17: 테이블 위 인스타그램 오브제 → 굿즈샵과 같은 안내 카드
        (link) => this.giftShopCard.open({ title: 'INSTAGRAM', message: `@${link.handle} 인스타그램으로 이동합니다.`, url: link.url }),
      )
      this.guestbookScene.start()
      const guestbookScene = this.guestbookScene
      this.sharedRoomFactory = () => new SharedRoomSession({
        roomKey: 'guestbook',
        bounds: { halfWidth: GUESTBOOK_ROOM_DIMENSIONS.width / 2, halfDepth: GUESTBOOK_ROOM_DIMENSIONS.depth / 2 },
        // 12-15: 방명록 의자 · 벤치에 앉기 (영상관 소파와 같은 방식)
        seatIds: guestbookScene.remoteVisitors.seatIds,
        host: guestbookScene,
        nickname: this.session.nickname,
        look: this.customizationStore.state,
        emotionState: this.emotionState,
        onGuestbookAdded: (entryId) => { void this.showOthersGuestbookEntry(entryId) },
        onGuestbookRemoved: (entryId) => { void this.removeOthersGuestbookEntry(entryId) },
      })
      this.resumeSharedRoom()
      this.guestbookUi.showGuestbookControls()
      this.updatePhotoButton()
    })
  }

  /**
   * 방명록 글 읽기. 화살표로 다른 글로 넘길 수 있다 (12-16).
   * 넘기는 순서 = 최신 글부터 (› 를 누르면 더 예전 글)
   */
  private openGuestbookEntry(entry: GuestbookEntry): void {
    const list = [...this.guestbookEntries].sort((left, right) => right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id))
    const index = list.findIndex((item) => item.id === entry.id)
    const prev = index > 0 ? list[index - 1] : undefined
    const next = index >= 0 && index < list.length - 1 ? list[index + 1] : undefined
    this.guestbookUi.showRead(
      entry,
      this.guestbookRepository.isMine(entry.id) ? () => this.deleteGuestbookEntry(entry.id) : undefined,
      index < 0 ? undefined : {
        position: index + 1,
        total: list.length,
        onPrev: prev ? () => this.openGuestbookEntry(prev) : undefined,
        onNext: next ? () => this.openGuestbookEntry(next) : undefined,
      },
    )
  }

  private async returnToGallery(): Promise<void> {
    if (this.sceneTransitionInProgress) return
    this.guestbookUi.close()
    this.giftShopCard.close()
    const returningRoom = getExhibitionRoom(this.lastExhibitionRoomId) ?? EXHIBITION_ROOMS[0]
    this.currentRoomId = returningRoom.id
    const arrivalPortalId = this.findPortalId(returningRoom, (portal) => portal.action === 'enter-guestbook')
    await this.withTransition(async () => {
      this.stopSharedRoom()
      this.guestbookScene?.dispose()
      this.guestbookScene = undefined
      await this.initializeGallery(false, arrivalPortalId, false)
    })
    this.scene?.setMinimapVisible(true)
  }

  private async moveToRoom(targetRoomId: string): Promise<void> {
    const destinationRoom = getExhibitionRoom(targetRoomId)
    if (!destinationRoom || targetRoomId === this.currentRoomId || this.sceneTransitionInProgress || !this.scene) return

    const sourceRoomId = this.currentRoomId
    const arrivalPortalId = this.findPortalId(
      destinationRoom,
      (portal) => portal.action === 'go-to-room' && portal.targetRoomId === sourceRoomId,
    )
    this.roomSwitcher.hide()
    this.scene.cancelInteractions()
    this.scene.setMinimapVisible(false)
    await this.withTransition(async () => {
      this.artworkViewer.close()
      this.roomIntroReader.close()
      this.currentRoomId = destinationRoom.id
      await this.initializeGallery(false, arrivalPortalId)
    })
  }

  private handleExhibitionPortal(portal: PortalConfig): void {
    if (portal.action === 'enter-guestbook') {
      void this.enterGuestbook()
    } else if (portal.action === 'go-to-room' && portal.targetRoomId) {
      void this.moveToRoom(portal.targetRoomId)
    }
  }

  /** 확대 화면에서 넘겨 볼 한 구역 묶음: 벽 글(있으면) + 같은 구역 사진 (벽에 걸린 순서) */
  private zoneViewerItems(room: ExhibitionRoomDefinition, zone: string): ViewerItem[] {
    const text = readingTextFor(room.wallTexts, zone, room.displayName)
    const photos = room.artworks.filter((item) => item.title === zone)
    return text ? [text, ...photos] : photos
  }

  private get currentRoomDefinition(): ExhibitionRoomDefinition {
    return getExhibitionRoom(this.currentRoomId) ?? EXHIBITION_ROOMS[0]
  }

  private findPortalId(
    room: ExhibitionRoomDefinition,
    predicate: (portal: PortalConfig) => boolean,
  ): string | undefined {
    return room.portals.find(predicate)?.id
  }

  private async createGuestbookEntry(message: string, color: GuestbookColor): Promise<boolean> {
    if (!this.guestbookScene) return false
    let saved: GuestbookEntry
    try {
      // 등록하는 순간의 꾸미기 상태를 함께 저장한다 (나중에 꾸미기를 바꿔도 이 글의 개구리는 그대로)
      saved = await this.guestbookRepository.save({ nickname: this.session.nickname, message, color, appearance: this.customizationStore.state })
    } catch (error) {
      const reason: GuestbookSaveError = error instanceof GuestbookSaveFailure ? error.reason : 'network'
      this.guestbookUi.toast(GUESTBOOK_SAVE_MESSAGES[reason])
      return false
    }
    // 같은 방에 있는 다른 방문자 벽에도 바로 붙도록 글 번호만 알린다 (받는 쪽이 서버에서 직접 확인)
    this.sharedRoom?.announceGuestbookAdded(saved.id)
    const entry = this.placeGuestbookEntry(saved)
    if (entry && this.guestbookScene) {
      this.guestbookScene.revealEntry(entry)
      this.guestbookUi.toast('방명록이 벽에 붙었어요.')
    }
    return true
  }

  /**
   * 새 글을 벽에 붙인다. 붙였으면 그 자리, 못 붙였으면 undefined.
   * 샘플만 보이던 방이면 샘플을 치우지 않고 그 옆에 붙인다 (다음 입장부터는 실제 글만 보임)
   */
  private placeGuestbookEntry(saved: GuestbookEntry): ReturnType<typeof layoutGuestbookWall>['entries'][number] | undefined {
    if (!this.guestbookScene) return undefined
    this.guestbookEntries = [...this.guestbookEntries, saved]
    // 새 글은 가장 마지막에 붙으므로 기존 글의 자리는 그대로다. 단, 벽이 차서 포스트잇 크기가 바뀌면 전부 다시 붙인다.
    const layout = layoutGuestbookWall(this.guestbookEntries)
    const entry = layout.entries.find((item) => item.id === saved.id)
    if (!entry) return undefined
    if (layout.postitSize !== this.guestbookPostitSize) {
      this.guestbookPostitSize = layout.postitSize
      this.guestbookScene.replaceEntries(layout.entries)
      return entry
    }
    return this.guestbookScene.addEntry(entry) ? entry : undefined
  }

  /** 같은 방의 다른 방문자가 방명록을 썼다는 소식: 서버에 진짜 있는 글이면 내 벽에도 붙인다 */
  private async showOthersGuestbookEntry(entryId: string): Promise<void> {
    const scene = this.guestbookScene
    if (!scene || this.guestbookEntries.some((entry) => entry.id === entryId)) return
    const found = await this.guestbookRepository.loadById(entryId)
    if (!found || found === 'missing' || this.guestbookScene !== scene) return
    if (this.guestbookEntries.some((entry) => entry.id === entryId)) return
    const entry = this.placeGuestbookEntry(found)
    if (entry) scene.highlightEntry(entry.id)
  }

  /** 같은 방의 다른 방문자가 글을 지웠다는 소식: 서버에서 정말 없어졌으면 내 벽에서도 뗀다 */
  private async removeOthersGuestbookEntry(entryId: string): Promise<void> {
    const scene = this.guestbookScene
    if (!scene || !this.guestbookEntries.some((entry) => entry.id === entryId)) return
    const found = await this.guestbookRepository.loadById(entryId)
    if (found !== 'missing' || this.guestbookScene !== scene) return
    this.guestbookEntries = this.guestbookEntries.filter((entry) => entry.id !== entryId)
    scene.removeEntry(entryId)
  }

  /** 방을 떠날 때: 연결을 끊고, 돌아와도 다시 잇지 않는다 */
  private stopSharedRoom(): void {
    this.sharedRoomFactory = undefined
    this.pauseSharedRoom()
  }

  /** 잠시 끊기: 같은 방에 있는 채로 연결만 끊는다 (다시 보이면 resumeSharedRoom 으로 잇는다) */
  private pauseSharedRoom(): void {
    if (this.sharedRoomPauseTimer !== undefined) window.clearTimeout(this.sharedRoomPauseTimer)
    this.sharedRoomPauseTimer = undefined
    this.sharedRoom?.dispose()
    this.sharedRoom = undefined
  }

  /** 지금 방이 방명록 · 영상관이고 화면이 보이는 중이면 연결한다 (이미 연결돼 있으면 그대로) */
  private resumeSharedRoom(): void {
    if (this.sharedRoomPauseTimer !== undefined) window.clearTimeout(this.sharedRoomPauseTimer)
    this.sharedRoomPauseTimer = undefined
    if (this.sharedRoom || !this.sharedRoomFactory || document.visibilityState === 'hidden') return
    // 다시 이을 때는 방금 조작한 것으로 본다 (곧바로 다시 끊기지 않게)
    this.lastInteractionAt = Date.now()
    this.sharedRoom = this.sharedRoomFactory()
  }

  private handleInteraction(): void {
    this.lastInteractionAt = Date.now()
    // 조작이 없어 끊겼던 경우: 다시 만지면 바로 잇는다
    if (!this.sharedRoom && this.sharedRoomFactory) this.resumeSharedRoom()
  }

  private checkSharedRoomIdle(): void {
    if (!this.sharedRoom) return
    if (Date.now() - this.lastInteractionAt >= SHARED_ROOM_IDLE_MS) this.pauseSharedRoom()
  }

  private handleVisibilityChange(): void {
    if (document.visibilityState === 'visible') {
      this.resumeSharedRoom()
      return
    }
    // 잠깐 다른 앱 · 탭을 보고 오는 정도로는 끊지 않는다
    if (!this.sharedRoom || this.sharedRoomPauseTimer !== undefined) return
    this.sharedRoomPauseTimer = window.setTimeout(() => {
      this.sharedRoomPauseTimer = undefined
      if (document.visibilityState === 'hidden') this.pauseSharedRoom()
    }, SHARED_ROOM_HIDDEN_GRACE_MS)
  }

  private async deleteGuestbookEntry(entryId: string): Promise<boolean> {
    const deleted = await this.guestbookRepository.delete(entryId)
    if (!deleted) {
      this.guestbookUi.toast('방명록을 지우지 못했어요. 잠시 후 다시 시도해 주세요.')
      return false
    }
    this.guestbookEntries = this.guestbookEntries.filter((entry) => entry.id !== entryId)
    this.guestbookScene?.removeEntry(entryId)
    this.sharedRoom?.announceGuestbookRemoved(entryId)
    this.guestbookUi.toast('방명록을 지웠어요.')
    return true
  }

  private async withTransition(task: () => Promise<void> | void): Promise<void> {
    if (this.sceneTransitionInProgress) return
    this.sceneTransitionInProgress = true
    this.photoRetakeBar.hide()
    this.transitionHost.hidden = false
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
      this.transitionHost.classList.add('scene-transition--visible')
      await new Promise<void>((resolve) => window.setTimeout(resolve, 160))
      await task()
      this.transitionHost.classList.remove('scene-transition--visible')
      await new Promise<void>((resolve) => window.setTimeout(resolve, 180))
      this.transitionHost.hidden = true
    } finally {
      this.sceneTransitionInProgress = false
    }
  }

  private confirmCustomization(customization: FrogCustomization, nickname: string): void {
    this.customizationStore.save(customization)
    if (this.customizerMode === 'entry') {
      this.session.setNickname(nickname)
      this.guestbookUi.setNickname(this.session.nickname)
      // 전시 서문은 들어올 때마다 (12-18, 화면을 눌러 넘기거나 건너뛸 수 있음)
      void this.enterWithPrologue()
      return
    }
    this.scene?.applyCustomization(customization)
    this.sharedRoom?.updateLook(customization)
    this.scene?.setInteractionEnabled(true)
    this.scene?.setMinimapVisible(true)
    this.customizeButton.hidden = false
    this.roomSwitcher.show(this.currentRoomId)
  }

  private cancelCustomization(): void {
    if (this.customizerMode !== 'edit') return
    this.scene?.setInteractionEnabled(true)
    this.scene?.setMinimapVisible(true)
    this.customizeButton.hidden = false
    this.roomSwitcher.show(this.currentRoomId)
  }

  private openCustomizationEditor(): void {
    if (!this.scene) return
    this.customizerMode = 'edit'
    this.scene.setInteractionEnabled(false)
    this.scene.setMinimapVisible(false)
    this.customizeButton.hidden = true
    this.roomSwitcher.hide()
    this.floatingActions.close()
    this.customizer.open('edit', this.customizationStore.state)
  }
}
