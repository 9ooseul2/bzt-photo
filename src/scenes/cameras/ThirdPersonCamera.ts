import { MathUtils, PerspectiveCamera, Raycaster, Vector3, type Object3D } from 'three'
import type { CameraBounds } from '../exhibition/types.ts'
import { VISITOR_CAMERA_CONFIG, cameraConfigForDevice, type ThirdPersonCameraConfig } from './visitorCameraConfig.ts'

const WORLD_UP = new Vector3(0, 1, 0)

/**
 * Orbit-style third-person camera with wall-aware placement.
 *
 * - 벽 충돌: 카메라를 가는 선 하나가 아니라 "굵은 막대"(가운데 + 상하좌우 4줄)로 검사해서,
 *   벽 모서리를 스치거나 비스듬한 벽에 붙을 때도 렌즈가 벽 안으로 들어가지 않게 한다.
 * - 자동 회전: 벽 때문에 카메라가 캐릭터에 너무 붙으면, 가장 가까운 트인 방향으로
 *   카메라가 천천히 돌아간다. 마우스로 직접 돌리면 잠시 동안은 끼어들지 않는다.
 * - 방에 막 들어온 순간에는 자동 회전을 하지 않는다. 방문자가 아무것도 안 했는데
 *   화면이 저절로 도는 것처럼 보이기 때문. 캐릭터가 걷기 시작하면(0.6m) 평소대로 돌아온다.
 */
export class ThirdPersonCamera {
  readonly camera: PerspectiveCamera
  private azimuth: number
  private appliedDistance: number
  private readonly config: ThirdPersonCameraConfig
  private readonly cameraRayDirection = new Vector3()
  private readonly lookDirection = new Vector3()
  private readonly lookTarget = new Vector3()
  private pitch: number
  private readonly raycaster = new Raycaster()
  private readonly probeDirection = new Vector3()
  private readonly probeOrigin = new Vector3()
  private readonly probeRight = new Vector3()
  private readonly probeUp = new Vector3()
  private readonly target = new Vector3()
  private targetAzimuth: number
  private targetDistance: number
  private targetPitch: number
  private zoomDistance: number
  private guidedRotationRemaining = 0
  /** Seconds left before auto-swing may move the camera after a manual drag. */
  private manualRotationHold = 0
  /** Seconds until the open-direction search runs again (it is throttled). */
  private autoSwingSearchCooldown = 0
  /** Remaining angle (radians, signed) the auto-swing still wants to turn. */
  private autoSwingRemaining = 0
  private autoSwingSuppressed = false
  /**
   * 방문자가 직접 시점을 돌리면, 캐릭터가 다시 걸어갈 때까지 카메라가 스스로 돌지 않는다.
   * (멈춰 서서 둘러보는 중에 캐릭터 뒤로 되돌아가 버리지 않게)
   */
  private manualViewLocked = false
  private readonly manualViewAnchor = new Vector3()
  private lastAutoSwingSign = 0
  /** 마지막으로 화각을 맞춘 화면 비율 (비율이 바뀔 때만 다시 계산) */
  private fittedAspect = 0
  /** 방에 들어온 첫 화면: 처음 시점을 그대로 붙잡아 둔다 (update 첫 호출 때 한 번) */
  private holdEntryView = true

  constructor(baseConfig: ThirdPersonCameraConfig = VISITOR_CAMERA_CONFIG) {
    // 휴대폰은 살짝 위에서 내려다보는 버드뷰 (visitorCameraConfig.ts의 MOBILE_BIRD_VIEW)
    const config = cameraConfigForDevice(baseConfig)
    this.config = config
    this.azimuth = config.initialAzimuth
    this.pitch = config.initialPitch
    this.targetAzimuth = config.initialAzimuth
    this.targetPitch = config.initialPitch
    this.targetDistance = config.distance
    this.zoomDistance = config.distance
    this.appliedDistance = config.distance
    this.camera = new PerspectiveCamera(config.fieldOfView, 1, config.nearClip, 100)
  }

  /**
   * 화면 비율에 맞춰 화각을 정한다. 데스크톱은 fieldOfView 그대로,
   * 세로로 긴 휴대폰은 좌우가 minimumHorizontalFieldOfView 이상 보이도록 위아래 화각을 넓힌다.
   */
  private fitFieldOfView(): void {
    const aspect = this.camera.aspect
    if (aspect === this.fittedAspect) return
    this.fittedAspect = aspect
    const halfHorizontal = MathUtils.degToRad(this.config.minimumHorizontalFieldOfView / 2)
    const neededVertical = MathUtils.radToDeg(2 * Math.atan(Math.tan(halfHorizontal) / Math.max(aspect, 0.01)))
    this.camera.fov = Math.min(this.config.maximumFieldOfView, Math.max(this.config.fieldOfView, neededVertical))
    this.camera.updateProjectionMatrix()
  }

  /** 지금 카메라와 캐릭터(시선 기준점) 사이 거리(m). 벽 때문에 당겨지면 줄어든다. */
  get currentDistance(): number {
    return this.appliedDistance
  }

  rotate(deltaX: number, deltaY: number): void {
    this.guidedRotationRemaining = 0
    this.manualRotationHold = this.config.autoSwingDelayAfterManual
    this.autoSwingRemaining = 0
    this.manualViewLocked = true
    this.manualViewAnchor.copy(this.target)
    this.targetAzimuth -= deltaX * this.config.rotationSensitivity
    this.targetPitch = Math.min(
      this.config.maximumPitch,
      Math.max(
        this.config.minimumPitch,
        this.targetPitch - deltaY * this.config.verticalRotationSensitivity,
      ),
    )
  }

  /**
   * 12-17 키보드 ← →: 시점을 바로 돌린다 (부드럽게 따라가는 지연 없이). 양수 = 왼쪽으로, 음수 = 오른쪽으로.
   * 직접 돌린 시점처럼 다룬다: 그동안 벽 피하기 자동 회전이 끼어들지 않고, 걸어가면 다시 풀린다.
   */
  turnBy(radians: number): void {
    this.guidedRotationRemaining = 0
    this.manualRotationHold = this.config.autoSwingDelayAfterManual
    this.autoSwingRemaining = 0
    this.manualViewLocked = true
    this.manualViewAnchor.copy(this.target)
    this.azimuth += radians
    this.targetAzimuth += radians
  }

  /** 카메라가 (돌아간 뒤에) 바라볼 바닥 방향 (길이 1) */
  get headingForward(): { x: number; z: number } {
    return { x: -Math.sin(this.targetAzimuth), z: -Math.cos(this.targetAzimuth) }
  }

  zoom(wheelDelta: number): void {
    this.targetDistance = this.clamp(
      this.targetDistance + wheelDelta * this.config.wheelZoomSensitivity,
      this.config.minimumZoomDistance,
      this.config.maximumZoomDistance,
    )
  }

  /** Briefly orients the existing orbit toward a world-space point without changing zoom. */
  guideToward(focusTarget: Vector3, worldPoint: Vector3, durationSeconds = 0.8): void {
    const directionX = worldPoint.x - focusTarget.x
    const directionZ = worldPoint.z - focusTarget.z
    if (Math.hypot(directionX, directionZ) < Number.EPSILON) return

    // Place the camera on the opposite side of the visitor, so the note is in view beyond it.
    this.targetAzimuth = Math.atan2(-directionX, -directionZ)
    this.guidedRotationRemaining = durationSeconds
    this.autoSwingRemaining = 0
    // 사진 앞으로 안내한 시점도 걸어가기 전까지 유지
    this.manualViewLocked = true
    this.manualViewAnchor.copy(focusTarget)
    this.manualViewAnchor.y += this.config.focusHeightOffset
  }

  /** 작은 방(마술쇼 동굴) 안에서는 카메라가 스스로 돌지 않게 한다. 보는 방향은 방문자가 정한다. */
  setAutoSwingSuppressed(suppressed: boolean): void {
    this.autoSwingSuppressed = suppressed
    if (suppressed) this.autoSwingRemaining = 0
  }

  update(
    focusTarget: Vector3,
    occluders: readonly Object3D[],
    cameraBounds?: CameraBounds,
    deltaSeconds = 1 / 60,
  ): void {
    const occluderList = occluders as Object3D[]
    this.fitFieldOfView()

    this.target.copy(focusTarget)
    this.target.y += this.config.focusHeightOffset

    // 방에 들어온 첫 화면은 직접 돌린 시점처럼 붙잡아 둔다: 걷기 전까지 저절로 돌지 않음
    if (this.holdEntryView) {
      this.holdEntryView = false
      this.manualViewLocked = true
      this.manualViewAnchor.copy(this.target)
    }

    // 직접 돌린 시점은 캐릭터가 0.6m 이상 걸어가면 풀린다 (그때부터 다시 벽을 피해 자동으로 돎)
    if (this.manualViewLocked && this.target.distanceTo(this.manualViewAnchor) > 0.6) this.manualViewLocked = false

    this.updateAutoSwing(occluderList, cameraBounds, deltaSeconds)

    const rotationSpeed = this.guidedRotationRemaining > 0 ? 5.8 : this.config.rotationSmoothing
    const rotationBlend = this.smoothingBlend(rotationSpeed, deltaSeconds)
    this.azimuth += this.shortestAngle(this.azimuth, this.targetAzimuth) * rotationBlend
    this.pitch += (this.targetPitch - this.pitch) * rotationBlend
    this.guidedRotationRemaining = Math.max(0, this.guidedRotationRemaining - deltaSeconds)
    this.zoomDistance +=
      (this.targetDistance - this.zoomDistance) *
      this.smoothingBlend(this.config.zoomSmoothing, deltaSeconds)

    const desiredDistance = this.zoomDistance
    this.setOrbitDirection(this.azimuth, this.cameraRayDirection)
    const permittedDistance = this.measurePermittedDistance(
      this.cameraRayDirection,
      desiredDistance,
      occluderList,
      cameraBounds,
    )
    const targetCameraDistance = Math.min(desiredDistance, permittedDistance)
    const isOccluded = permittedDistance < desiredDistance
    const collisionSmoothing =
      targetCameraDistance < this.config.minimumCollisionDistance
        ? this.config.cameraDistanceSmoothing * 2
        : this.config.cameraDistanceSmoothing
    const distanceBlend = this.smoothingBlend(collisionSmoothing, deltaSeconds)

    this.appliedDistance += (targetCameraDistance - this.appliedDistance) * distanceBlend

    // Never ease through a wall when an obstacle suddenly enters the camera ray.
    if (isOccluded && this.appliedDistance > targetCameraDistance) {
      this.appliedDistance = targetCameraDistance
    }

    this.camera.position.copy(this.target).addScaledVector(this.cameraRayDirection, this.appliedDistance)
    // 휴대폰 버드뷰: 벽에 막혀 카메라가 당겨진 만큼 보는 각도를 closeUpPitch 쪽으로 눕힌다 (PC는 그대로)
    const { closeUpPitch } = this.config
    const reach = closeUpPitch === undefined ? 1 : this.clamp(this.appliedDistance / Math.max(desiredDistance, 0.01), 0, 1)
    const lookPitch = closeUpPitch === undefined ? this.pitch : closeUpPitch + (this.pitch - closeUpPitch) * reach
    this.lookDirection.set(
      Math.sin(this.azimuth + Math.PI) * Math.cos(lookPitch),
      Math.sin(lookPitch),
      Math.cos(this.azimuth + Math.PI) * Math.cos(lookPitch),
    )
    this.lookTarget.copy(this.camera.position).add(this.lookDirection)
    this.camera.lookAt(this.lookTarget)
  }

  /**
   * When walls squeeze the camera toward the visitor, turn the orbit toward the
   * closest open direction instead of making the visitor fix it with the mouse.
   */
  private updateAutoSwing(
    occluders: Object3D[],
    cameraBounds: CameraBounds | undefined,
    deltaSeconds: number,
  ): void {
    this.manualRotationHold = Math.max(0, this.manualRotationHold - deltaSeconds)
    this.autoSwingSearchCooldown = Math.max(0, this.autoSwingSearchCooldown - deltaSeconds)

    const { autoSwing } = this.config
    if (!autoSwing.enabled || this.autoSwingSuppressed || this.manualViewLocked || this.manualRotationHold > 0 || this.guidedRotationRemaining > 0) {
      this.autoSwingRemaining = 0
      return
    }

    if (this.autoSwingSearchCooldown <= 0) {
      this.autoSwingSearchCooldown = autoSwing.searchInterval
      this.autoSwingRemaining = this.findOpenSwing(occluders, cameraBounds)
      if (this.autoSwingRemaining !== 0) this.lastAutoSwingSign = Math.sign(this.autoSwingRemaining)
    }

    if (this.autoSwingRemaining === 0) return

    // Constant, gentle angular speed so the turn reads as the camera "sliding" off the wall.
    const step = Math.sign(this.autoSwingRemaining) *
      Math.min(Math.abs(this.autoSwingRemaining), autoSwing.speed * deltaSeconds)
    this.targetAzimuth += step
    this.autoSwingRemaining -= step
    if (Math.abs(this.autoSwingRemaining) < 1e-4) this.autoSwingRemaining = 0
  }

  /** Signed angle to the nearest orbit direction with enough room; 0 when no turn is needed or helps. */
  private findOpenSwing(occluders: Object3D[], cameraBounds: CameraBounds | undefined): number {
    const { autoSwing } = this.config
    const desiredDistance = this.targetDistance
    const baseAzimuth = this.targetAzimuth

    this.setOrbitDirection(baseAzimuth, this.probeDirection)
    const currentRoom = this.measurePermittedDistance(this.probeDirection, desiredDistance, occluders, cameraBounds)
    if (currentRoom >= desiredDistance * autoSwing.triggerRatio) return 0

    const enoughRoom = desiredDistance * autoSwing.satisfiedRatio
    let bestAngle = 0
    let bestRoom = currentRoom
    const steps = Math.max(1, Math.round(autoSwing.maximumAngle / autoSwing.searchStep))

    for (let index = 1; index <= steps; index += 1) {
      const magnitude = index * autoSwing.searchStep
      // Try the side we were already turning toward first, so the camera never flip-flops.
      const preferred = this.lastAutoSwingSign || 1
      for (const sign of [preferred, -preferred]) {
        const angle = sign * magnitude
        this.setOrbitDirection(baseAzimuth + angle, this.probeDirection)
        const room = this.measurePermittedDistance(this.probeDirection, desiredDistance, occluders, cameraBounds)
        if (room >= enoughRoom) return angle
        if (room > bestRoom + autoSwing.minimumGain) {
          bestRoom = room
          bestAngle = angle
        }
      }
    }

    // In a tight corner nothing is fully open: settle for the roomiest direction found.
    return bestAngle
  }

  /** Unit vector from the focus point toward the camera for a given orbit azimuth. */
  private setOrbitDirection(azimuth: number, out: Vector3): Vector3 {
    // 동굴처럼 작은 방(자동 회전을 끈 곳)에서는 카메라를 낮게 둬서 낮은 천장에 걸리지 않게 한다
    const elevation = this.autoSwingSuppressed ? this.config.smallRoomOrbitElevation : this.config.orbitElevation
    return out.set(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimuth) * Math.cos(elevation),
    )
  }

  /**
   * How far the camera can travel from the focus point along `direction`.
   * Casts a bundle of parallel rays (centre + up/down/left/right) so the lens
   * keeps a margin from walls it would otherwise graze past.
   */
  private measurePermittedDistance(
    direction: Vector3,
    maximumDistance: number,
    occluders: Object3D[],
    cameraBounds: CameraBounds | undefined,
  ): number {
    let permitted = maximumDistance
    const radius = this.config.collisionRadius

    this.probeRight.crossVectors(direction, WORLD_UP)
    if (this.probeRight.lengthSq() < 1e-6) this.probeRight.set(1, 0, 0)
    this.probeRight.normalize()
    this.probeUp.crossVectors(this.probeRight, direction).normalize()

    const offsets: ReadonlyArray<readonly [number, number]> = [
      [0, 0],
      [radius, 0],
      [-radius, 0],
      [0, radius],
      [0, -radius],
    ]

    this.raycaster.far = maximumDistance
    for (const [right, up] of offsets) {
      this.probeOrigin
        .copy(this.target)
        .addScaledVector(this.probeRight, right)
        .addScaledVector(this.probeUp, up)
      this.raycaster.set(this.probeOrigin, direction)
      const hit = this.raycaster.intersectObjects(occluders, true)[0]
      if (hit) permitted = Math.min(permitted, Math.max(0, hit.distance - this.config.occlusionPadding))
    }

    if (cameraBounds) {
      permitted = Math.min(permitted, this.getBoundsPermittedDistance(cameraBounds, direction, maximumDistance))
    }

    return permitted
  }

  private smoothingBlend(speed: number, deltaSeconds: number): number {
    return 1 - Math.exp(-speed * deltaSeconds)
  }

  private shortestAngle(from: number, to: number): number {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from))
  }

  private clamp(value: number, minimum: number, maximum: number): number {
    return Math.min(maximum, Math.max(minimum, value))
  }

  private getBoundsPermittedDistance(bounds: CameraBounds, direction: Vector3, maximumDistance: number): number {
    let permittedDistance = maximumDistance

    const constrainAxis = (origin: number, axisDirection: number, minimum: number, maximum: number): void => {
      if (axisDirection > 0) {
        permittedDistance = Math.min(permittedDistance, (maximum - origin) / axisDirection)
      } else if (axisDirection < 0) {
        permittedDistance = Math.min(permittedDistance, (minimum - origin) / axisDirection)
      }
    }

    constrainAxis(this.target.x, direction.x, bounds.minX, bounds.maxX)
    constrainAxis(this.target.y, direction.y, bounds.minY, bounds.maxY)
    constrainAxis(this.target.z, direction.z, bounds.minZ, bounds.maxZ)

    return Math.max(0, permittedDistance)
  }
}
