export interface BotMotionState {
  position: [number, number, number];
  targetPosition: [number, number, number];
  rotationY: number;
  seatedSeatId?: string | null;
  isRemote?: boolean;
  isMoving?: boolean;
  isRunning?: boolean;
  isJumping?: boolean;
  jumpY?: number;
  groundY?: number;
  jumpCount?: number;
  velocity?: [number, number, number];
  lastUpdateAt?: number;
}

export type NearbyStationZone = 'shelf' | 'bench' | 'showcase' | null;

export interface StudioStoolSpec {
  id: string;
  label: string;
  position: [number, number, number];
  facingRotY: number;
  cushionColor: string;
}

export const STUDIO_STOOLS: StudioStoolSpec[] = [
  {
    id: 'stool_player',
    label: 'Ghế Bàn Pha Chế',
    position: [-0.7, 0, 0.25],
    facingRotY: Math.PI,
    cushionColor: '#F9A8D4',
  },
  {
    id: 'stool_bot_1',
    label: 'Ghế Góc Sáng Tạo 1',
    position: [-5.1, 0, 0.35],
    facingRotY: Math.PI,
    cushionColor: '#86EFAC',
  },
  {
    id: 'stool_bot_2',
    label: 'Ghế Góc Sáng Tạo 2',
    position: [3.45, 0, 0.75],
    facingRotY: Math.PI,
    cushionColor: '#DDD6FE',
  },
];

export const GARDEN_SEATS: StudioStoolSpec[] = [
  {
    id: 'garden_bench_l1',
    label: 'Ghế Vườn Trái',
    position: [-1.66, 0, 5.34],
    facingRotY: Math.PI / 2,
    cushionColor: '#FBCFE8',
  },
  {
    id: 'garden_bench_l2',
    label: 'Ghế Vườn Trái',
    position: [-1.66, 0, 6.04],
    facingRotY: Math.PI / 2,
    cushionColor: '#FBCFE8',
  },
  {
    id: 'garden_bench_r1',
    label: 'Ghế Vườn Phải',
    position: [1.66, 0, 5.34],
    facingRotY: -Math.PI / 2,
    cushionColor: '#DDD6FE',
  },
  {
    id: 'garden_bench_r2',
    label: 'Ghế Vườn Phải',
    position: [1.66, 0, 6.04],
    facingRotY: -Math.PI / 2,
    cushionColor: '#DDD6FE',
  },
  {
    id: 'garden_egg_chair',
    label: 'Ghế Xích Đu Hồ Cá',
    position: [-5.88, 0.06, 7.25],
    facingRotY: 1.25,
    cushionColor: '#374151',
  },
];

export interface ObstacleBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Top surface height if jumpable/standable; undefined means full-height impassable wall */
  topY?: number;
}

export interface PlatformSurface {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

export const OBSTACLES: ObstacleBox[] = [
  // Player Workbench at [0, -0.85] (padded for avatar radius)
  { id: 'player_bench', minX: -1.36, maxX: 1.36, minZ: -1.74, maxZ: 0.04, topY: 0.84 },
  // Bot Bench 1 at [-4.4, -0.55]
  { id: 'bot_bench_1', minX: -5.43, maxX: -3.37, minZ: -1.32, maxZ: 0.22, topY: 0.79 },
  // Bot Bench 2 at [2.75, -0.1]
  { id: 'bot_bench_2', minX: 1.72, maxX: 3.78, minZ: -0.87, maxZ: 0.67, topY: 0.79 },
  // Community Showcase Table at [6.35, 0.45]
  { id: 'showcase_table', minX: 5.18, maxX: 7.52, minZ: -1.24, maxZ: 2.14, topY: 0.85 },
  // Back-Left Fluted Counter at [-8.3, -4.05]
  { id: 'bar_cart', minX: -9.3, maxX: -7.2, minZ: -4.7, maxZ: -3.25, topY: 0.94 },
  // Bottom-left corner at [-6.3, 5.25]: Christmas tree, Tết apricot tree or a plant, by season
  { id: 'corner_tree', minX: -7.2, maxX: -5.4, minZ: 4.35, maxZ: 6.15 },
  // Bottom-Right Studio Gift Box Cluster (jumpable & standable)
  { id: 'gift_box_large', minX: 5.87, maxX: 7.63, minZ: 4.0, maxZ: 5.7, topY: 0.88 },
  { id: 'gift_box_medium', minX: 4.75, maxX: 6.21, minZ: 4.23, maxZ: 5.67, topY: 0.58 },
  { id: 'gift_box_tall', minX: 6.24, maxX: 7.66, minZ: 3.02, maxZ: 4.42, topY: 1.26 },
  { id: 'gift_box_small', minX: 5.14, maxX: 6.3, minZ: 3.35, maxZ: 4.49, topY: 0.42 },
];

export const STUDIO_PLATFORMS: PlatformSurface[] = [
  { id: 'player_bench_top', minX: -1.14, maxX: 1.14, minZ: -1.52, maxZ: -0.18, topY: 0.84 },
  { id: 'bot_bench_1_top', minX: -5.2, maxX: -3.6, minZ: -1.09, maxZ: -0.01, topY: 0.79 },
  { id: 'bot_bench_2_top', minX: 1.95, maxX: 3.55, minZ: -0.64, maxZ: 0.44, topY: 0.79 },
  { id: 'showcase_table_top', minX: 5.42, maxX: 7.28, minZ: -1.0, maxZ: 1.9, topY: 0.85 },
  { id: 'showcase_riser_top', minX: 6.06, maxX: 6.88, minZ: -0.54, maxZ: 1.44, topY: 0.95 },
  { id: 'bar_cart_top', minX: -8.6, maxX: -7.36, minZ: -4.55, maxZ: -3.52, topY: 0.94 },
  { id: 'gift_box_large_top', minX: 6.03, maxX: 7.47, minZ: 4.16, maxZ: 5.54, topY: 0.88 },
  { id: 'gift_box_medium_top', minX: 4.91, maxX: 6.05, minZ: 4.39, maxZ: 5.51, topY: 0.58 },
  { id: 'gift_box_tall_top', minX: 6.4, maxX: 7.5, minZ: 3.18, maxZ: 4.26, topY: 1.26 },
  { id: 'gift_box_small_top', minX: 5.3, maxX: 6.14, minZ: 3.51, maxZ: 4.33, topY: 0.42 },
  ...STUDIO_STOOLS.map((stool) => ({
    id: `${stool.id}_top`,
    minX: stool.position[0] - 0.28,
    maxX: stool.position[0] + 0.28,
    minZ: stool.position[2] - 0.28,
    maxZ: stool.position[2] + 0.28,
    topY: 0.48,
  })),
];

export const ROOM_BOUNDS = {
  minX: -8.6,
  maxX: 8.4,
  minZ: -3.7,
  maxZ: 6.1,
};

export const COURTYARD_SPAWN: [number, number, number] = [0, 0, 12.9];
export const COURTYARD_EXIT_SPAWN: [number, number, number] = [0, 0, 2.65];
export const INTERIOR_SPAWN: [number, number, number] = [0, 0, 3.65];

export const COURTYARD_BOUNDS = {
  minX: -6.55,
  maxX: 4.8,
  minZ: 1.0,
  maxZ: 13.6,
};

// Boxes are padded by the avatar radius (~0.32) so the character body stops at the
// visual wall instead of clipping halfway into the imported garden geometry.
export const COURTYARD_OBSTACLES: ObstacleBox[] = [
  { id: 'gate_left', minX: -7.0, maxX: -1.05, minZ: 10.9, maxZ: 12.05 },
  { id: 'gate_right', minX: 1.05, maxX: 6.4, minZ: 10.9, maxZ: 12.05 },
  // Left Koi pond is fenced off and impassable even when jumping
  { id: 'garden_bed_left', minX: -5.4, maxX: -1.72, minZ: 3.75, maxZ: 9.45 },
  { id: 'garden_bed_right', minX: 1.72, maxX: 5.4, minZ: 3.75, maxZ: 9.45, topY: 0.38 },
  { id: 'facade_left', minX: -7.0, maxX: -1.55, minZ: 0.4, maxZ: 1.85 },
  { id: 'facade_right', minX: 1.55, maxX: 5.8, minZ: 0.4, maxZ: 1.85 },
];

export const COURTYARD_PLATFORMS: PlatformSurface[] = [
  { id: 'garden_bench_left', minX: -2.06, maxX: -1.44, minZ: 4.95, maxZ: 6.45, topY: 0.47 },
  { id: 'garden_bench_right', minX: 1.44, maxX: 2.06, minZ: 4.95, maxZ: 6.45, topY: 0.47 },
  { id: 'garden_bed_right_top', minX: 2.02, maxX: 4.8, minZ: 4.05, maxZ: 9.25, topY: 0.38 },
];

export const STUDIO_WALK_SPEED = 3.5;
export const STUDIO_RUN_SPEED = 6.0;
export const COURTYARD_WALK_SPEED = 3.8;
export const COURTYARD_RUN_SPEED = 6.5;

export const PLAYER_JUMP_VELOCITY = 6.3;
export const PLAYER_JUMP_GRAVITY = 18.0;
export const STEP_UP_TOLERANCE = 0.16;

export const motionBridge = {
  playerPos: [...COURTYARD_SPAWN] as [number, number, number],
  playerTarget: [...COURTYARD_SPAWN] as [number, number, number],
  playerPath: [] as [number, number][],
  playerRotY: Math.PI,
  playerMoving: false,
  playerRunning: false,
  playerJumpY: 0,
  playerGroundY: 0,
  playerJumpVelY: 0,
  playerJumping: false,
  playerJumpLandingTimer: 0,
  playerJumpBufferTimer: 0,
  playerCoyoteTimer: 0,
  playerJumpCount: 0,
  playerSeatedStoolId: null as string | null,
  pendingSeatStoolId: null as string | null,
  benchSpinY: 0,
  guidePos: [1.8, 0, 3.6] as [number, number, number],
  bots: {} as Record<string, BotMotionState>,
  gardenBots: {} as Record<string, BotMotionState>,
  deliveryTruck: {
    active: true,
    x: -3.95,
    z: 13.05,
    y: 0.055,
  },
  courtyardMascots: {
    chi_nha: { active: true, x: -1.58, z: 7.62 },
    hoang: { active: true, x: 0.0, z: 7.4 },
    momo: { active: true, x: 0.85, z: 5.2 },
    chi_nhi: { active: true, x: -5.88, z: 7.25 },
    bot: { active: true, x: -5.25, z: 8.15 },
  },
  chiNhiState: {
    sittingOnChair: true,
    botOnLap: false,
  },
  eggChairOccupiedByChiNhi: true,
  eggChairBobY: 0,
  touchInput: {
    moveX: 0,
    moveZ: 0,
    sprint: false,
  },
  cameraControl: {
    zoom: 1.0,
    yawOffset: 0,
    lastCameraSwipeAt: 0,
  },
};

export const CAMERA_ZOOM_MIN = 0.72;
export const CAMERA_ZOOM_MAX = 1.55;
export const CAMERA_YAW_MAX = 1.25;

export function getDefaultCameraZoom(): number {
  if (typeof window === 'undefined') return 1.0;
  const isPortraitMobile =
    window.innerWidth < window.innerHeight && window.innerWidth <= 900;
  return isPortraitMobile ? 1.15 : 1.0;
}

export function adjustCameraZoom(delta: number): void {
  const next = motionBridge.cameraControl.zoom + delta;
  motionBridge.cameraControl.zoom = Math.max(
    CAMERA_ZOOM_MIN,
    Math.min(CAMERA_ZOOM_MAX, next)
  );
}

export function adjustCameraYaw(delta: number): void {
  const next = motionBridge.cameraControl.yawOffset + delta;
  motionBridge.cameraControl.yawOffset = Math.max(
    -CAMERA_YAW_MAX,
    Math.min(CAMERA_YAW_MAX, next)
  );
}

export function resetCameraControl(defaultZoom = getDefaultCameraZoom()): void {
  motionBridge.cameraControl.zoom = defaultZoom;
  motionBridge.cameraControl.yawOffset = 0;
}

export function resetTouchInput() {
  motionBridge.touchInput.moveX = 0;
  motionBridge.touchInput.moveZ = 0;
  motionBridge.touchInput.sprint = false;
}

const TRUCK_SIDE_PAD = 0.26;
const TRUCK_PLATFORM_HALF_W = 0.72;

export function getDeliveryTruckObstacles(): ObstacleBox[] {
  const truck = motionBridge.deliveryTruck;
  if (!truck.active) return [];
  const minZ = truck.z - 0.67 - TRUCK_SIDE_PAD;
  const maxZ = truck.z + 0.67 + TRUCK_SIDE_PAD;
  return [
    {
      id: 'delivery_truck_hood',
      minX: truck.x - 1.66 - TRUCK_SIDE_PAD,
      maxX: truck.x - 0.68 + 0.08,
      minZ,
      maxZ,
      topY: 0.94,
    },
    {
      id: 'delivery_truck_cab',
      minX: truck.x - 0.68 - 0.08,
      maxX: truck.x + 0.38 + 0.08,
      minZ,
      maxZ,
      topY: 1.3,
    },
    {
      id: 'delivery_truck_bed',
      minX: truck.x + 0.38 - 0.08,
      maxX: truck.x + 1.66 + TRUCK_SIDE_PAD,
      minZ,
      maxZ,
      topY: 0.9,
    },
  ];
}

export function getDeliveryTruckPlatforms(): PlatformSurface[] {
  const truck = motionBridge.deliveryTruck;
  if (!truck.active) return [];
  const minZ = truck.z - TRUCK_PLATFORM_HALF_W;
  const maxZ = truck.z + TRUCK_PLATFORM_HALF_W;
  return [
    {
      id: 'delivery_truck_hood_top',
      minX: truck.x - 1.68,
      maxX: truck.x - 0.68,
      minZ,
      maxZ,
      topY: 0.94,
    },
    {
      id: 'delivery_truck_cab_top',
      minX: truck.x - 0.68,
      maxX: truck.x + 0.38,
      minZ,
      maxZ,
      topY: 1.3,
    },
    {
      id: 'delivery_truck_bed_top',
      minX: truck.x + 0.38,
      maxX: truck.x + 1.68,
      minZ,
      maxZ,
      topY: 0.9,
    },
  ];
}

export function getSupportHeight(
  x: number,
  z: number,
  currentY: number,
  area: 'interior' | 'courtyard'
): number {
  const platforms =
    area === 'interior'
      ? STUDIO_PLATFORMS
      : [...COURTYARD_PLATFORMS, ...getDeliveryTruckPlatforms()];
  let maxSupport = 0;
  for (const p of platforms) {
    if (
      x >= p.minX &&
      x <= p.maxX &&
      z >= p.minZ &&
      z <= p.maxZ &&
      p.topY <= currentY + STEP_UP_TOLERANCE &&
      p.topY > maxSupport
    ) {
      maxSupport = p.topY;
    }
  }
  return maxSupport;
}

export function triggerPlayerJump(): boolean {
  const canCoyoteJump =
    motionBridge.playerCoyoteTimer > 0 && motionBridge.playerJumpVelY <= 0;
  if (motionBridge.playerJumping && !canCoyoteJump) {
    motionBridge.playerJumpBufferTimer = 0.12;
    return false;
  }
  motionBridge.playerSeatedStoolId = null;
  motionBridge.pendingSeatStoolId = null;
  motionBridge.playerJumping = true;
  motionBridge.playerJumpVelY = PLAYER_JUMP_VELOCITY;
  motionBridge.playerJumpY = Math.max(motionBridge.playerJumpY, 0.001);
  motionBridge.playerJumpBufferTimer = 0;
  motionBridge.playerCoyoteTimer = 0;
  motionBridge.playerJumpCount += 1;
  return true;
}

export function stepPlayerJump(
  dt: number,
  supportY = 0
): { landed: boolean; autoJumped?: boolean } {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  motionBridge.playerJumpLandingTimer = Math.max(
    0,
    motionBridge.playerJumpLandingTimer - safeDt
  );
  motionBridge.playerJumpBufferTimer = Math.max(
    0,
    motionBridge.playerJumpBufferTimer - safeDt
  );
  motionBridge.playerCoyoteTimer = Math.max(
    0,
    motionBridge.playerCoyoteTimer - safeDt
  );

  if (!motionBridge.playerJumping) {
    if (motionBridge.playerJumpY > supportY + 0.01) {
      motionBridge.playerJumping = true;
      motionBridge.playerJumpVelY = 0;
    } else {
      motionBridge.playerJumpY = supportY;
      motionBridge.playerGroundY = supportY;
      motionBridge.playerCoyoteTimer = 0.09;
      return { landed: false };
    }
  }

  motionBridge.playerJumpVelY -= PLAYER_JUMP_GRAVITY * safeDt;
  motionBridge.playerJumpY += motionBridge.playerJumpVelY * safeDt;

  if (motionBridge.playerJumpVelY <= 0 && motionBridge.playerJumpY <= supportY) {
    motionBridge.playerJumpY = supportY;
    motionBridge.playerJumpVelY = 0;
    motionBridge.playerJumping = false;
    motionBridge.playerJumpLandingTimer = 0.14;
    motionBridge.playerGroundY = supportY;
    if (motionBridge.playerJumpBufferTimer > 0) {
      triggerPlayerJump();
      return { landed: true, autoJumped: true };
    }
    return { landed: true };
  }

  if (motionBridge.playerJumpY <= 0) {
    motionBridge.playerJumpY = 0;
    motionBridge.playerJumpVelY = 0;
    motionBridge.playerJumping = false;
    motionBridge.playerJumpLandingTimer = 0.14;
    motionBridge.playerGroundY = 0;
    if (motionBridge.playerJumpBufferTimer > 0) {
      triggerPlayerJump();
      return { landed: true, autoJumped: true };
    }
    return { landed: true };
  }

  motionBridge.playerGroundY = Math.min(motionBridge.playerJumpY, supportY);
  return { landed: false };
}

export function resetPlayerJump(): void {
  motionBridge.playerJumpY = 0;
  motionBridge.playerGroundY = 0;
  motionBridge.playerJumpVelY = 0;
  motionBridge.playerJumping = false;
  motionBridge.playerJumpLandingTimer = 0;
  motionBridge.playerJumpBufferTimer = 0;
  motionBridge.playerCoyoteTimer = 0;
}

type RectBounds = { minX: number; maxX: number; minZ: number; maxZ: number };

function clampToBounds(x: number, z: number, bounds: RectBounds): [number, number] {
  return [
    Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    Math.max(bounds.minZ, Math.min(bounds.maxZ, z)),
  ];
}

export function clampToRoom(x: number, z: number): [number, number] {
  return clampToBounds(x, z, ROOM_BOUNDS);
}

function isInsideBoxes(
  x: number,
  z: number,
  boxes: ObstacleBox[],
  margin = 0
): boolean {
  for (const box of boxes) {
    if (
      x > box.minX - margin &&
      x < box.maxX + margin &&
      z > box.minZ - margin &&
      z < box.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

export function isInsideObstacle(x: number, z: number, margin = 0): boolean {
  return isInsideBoxes(x, z, OBSTACLES, margin);
}

export function isInsideCourtyardObstacle(x: number, z: number, margin = 0): boolean {
  return isInsideBoxes(
    x,
    z,
    [...COURTYARD_OBSTACLES, ...getDeliveryTruckObstacles()],
    margin
  );
}

function resolveBoxCollisions(
  x: number,
  z: number,
  bounds: RectBounds,
  boxes: ObstacleBox[],
  playerY = 0
): [number, number] {
  let [rx, rz] = clampToBounds(x, z, bounds);

  for (let pass = 0; pass < 2; pass++) {
    for (const box of boxes) {
      if (box.topY !== undefined && playerY >= box.topY - STEP_UP_TOLERANCE) {
        continue;
      }
      if (rx > box.minX && rx < box.maxX && rz > box.minZ && rz < box.maxZ) {
        const candidates: { axis: 'x' | 'z'; val: number; dist: number }[] = [];
        if (box.minX >= bounds.minX) {
          candidates.push({ axis: 'x', val: box.minX, dist: rx - box.minX });
        }
        if (box.maxX <= bounds.maxX) {
          candidates.push({ axis: 'x', val: box.maxX, dist: box.maxX - rx });
        }
        if (box.minZ >= bounds.minZ) {
          candidates.push({ axis: 'z', val: box.minZ, dist: rz - box.minZ });
        }
        if (box.maxZ <= bounds.maxZ) {
          candidates.push({ axis: 'z', val: box.maxZ, dist: box.maxZ - rz });
        }
        candidates.sort((a, b) => a.dist - b.dist);
        const best = candidates[0];
        if (best) {
          if (best.axis === 'x') rx = best.val;
          else rz = best.val;
        }
      }
    }
  }

  return clampToBounds(rx, rz, bounds);
}

/**
 * Resolves AABB furniture collisions by pushing coordinates out along the shortest valid room-bounded axis.
 */
export function resolveObstacleCollision(
  x: number,
  z: number,
  playerY = 0
): [number, number] {
  return resolveBoxCollisions(x, z, ROOM_BOUNDS, OBSTACLES, playerY);
}

/**
 * Resolves AABB gate, garden bed, and boutique facade collisions in the exterior courtyard.
 */
export function resolveCourtyardCollision(
  x: number,
  z: number,
  playerY = 0
): [number, number] {
  return resolveBoxCollisions(
    x,
    z,
    COURTYARD_BOUNDS,
    [...COURTYARD_OBSTACLES, ...getDeliveryTruckObstacles()],
    playerY
  );
}

function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number
): boolean {
  const dist = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(2, Math.ceil(dist / 0.15));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = ax + (bx - ax) * t;
    const sz = az + (bz - az) * t;
    if (isInsideObstacle(sx, sz, -0.02)) {
      return false;
    }
  }
  return true;
}

const GRID_STEP = 0.35;
const GRID_COLS = Math.floor((ROOM_BOUNDS.maxX - ROOM_BOUNDS.minX) / GRID_STEP) + 1;
const GRID_ROWS = Math.floor((ROOM_BOUNDS.maxZ - ROOM_BOUNDS.minZ) / GRID_STEP) + 1;

function cellToWorld(col: number, row: number): [number, number] {
  return [
    Math.min(ROOM_BOUNDS.maxX, ROOM_BOUNDS.minX + col * GRID_STEP),
    Math.min(ROOM_BOUNDS.maxZ, ROOM_BOUNDS.minZ + row * GRID_STEP),
  ];
}

const GRID_SIZE = GRID_COLS * GRID_ROWS;
const STATIC_BLOCKED_GRID = new Uint8Array(GRID_SIZE);
for (let r = 0; r < GRID_ROWS; r++) {
  for (let c = 0; c < GRID_COLS; c++) {
    const [wx, wz] = cellToWorld(c, r);
    if (isInsideObstacle(wx, wz, -0.02)) {
      STATIC_BLOCKED_GRID[r * GRID_COLS + c] = 1;
    }
  }
}
const SCRATCH_GSCORE = new Float32Array(GRID_SIZE);
const SCRATCH_CAMEFROM = new Int32Array(GRID_SIZE);
const SCRATCH_CLOSED = new Uint8Array(GRID_SIZE);
const ASTAR_DIRS: readonly [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];

function worldToCell(x: number, z: number): [number, number] {
  const [cx, cz] = clampToRoom(x, z);
  const col = Math.max(
    0,
    Math.min(GRID_COLS - 1, Math.round((cx - ROOM_BOUNDS.minX) / GRID_STEP))
  );
  const row = Math.max(
    0,
    Math.min(GRID_ROWS - 1, Math.round((cz - ROOM_BOUNDS.minZ) / GRID_STEP))
  );
  return [col, row];
}

function findNearestWalkableCell(startCol: number, startRow: number): [number, number] {
  const [wx, wz] = cellToWorld(startCol, startRow);
  if (!isInsideObstacle(wx, wz, -0.02)) return [startCol, startRow];

  for (let r = 1; r <= 6; r++) {
    for (let dc = -r; dc <= r; dc++) {
      for (let dr = -r; dr <= r; dr++) {
        const nc = startCol + dc;
        const nr = startRow + dr;
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
        const [tx, tz] = cellToWorld(nc, nr);
        if (!isInsideObstacle(tx, tz, -0.02)) return [nc, nr];
      }
    }
  }
  return [startCol, startRow];
}

/**
 * Lightweight 8-directional A* pathfinder with line-of-sight smoothing around workshop furniture.
 */
export function findWalkPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number
): [number, number][] {
  const [safeStartX, safeStartZ] = resolveObstacleCollision(startX, startZ);
  const [safeGoalX, safeGoalZ] = resolveObstacleCollision(goalX, goalZ);

  if (hasLineOfSight(safeStartX, safeStartZ, safeGoalX, safeGoalZ)) {
    return [[safeGoalX, safeGoalZ]];
  }

  const rawStart = worldToCell(safeStartX, safeStartZ);
  const rawGoal = worldToCell(safeGoalX, safeGoalZ);
  const [sCol, sRow] = findNearestWalkableCell(rawStart[0], rawStart[1]);
  const [gCol, gRow] = findNearestWalkableCell(rawGoal[0], rawGoal[1]);

  const key = (c: number, r: number) => r * GRID_COLS + c;
  const startKey = key(sCol, sRow);
  const goalKey = key(gCol, gRow);

  const isBlocked = (k: number) =>
    k !== startKey && k !== goalKey && STATIC_BLOCKED_GRID[k] === 1;

  SCRATCH_GSCORE.fill(Infinity);
  SCRATCH_CAMEFROM.fill(-1);
  SCRATCH_CLOSED.fill(0);

  SCRATCH_GSCORE[startKey] = 0;
  const open: { k: number; c: number; r: number; f: number }[] = [
    {
      k: startKey,
      c: sCol,
      r: sRow,
      f: Math.hypot(gCol - sCol, gRow - sRow),
    },
  ];

  let found = false;
  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0];
    if (curr.k === goalKey) {
      found = true;
      break;
    }
    if (SCRATCH_CLOSED[curr.k]) continue;
    SCRATCH_CLOSED[curr.k] = 1;

    for (const [dc, dr, cost] of ASTAR_DIRS) {
      const nc = curr.c + dc;
      const nr = curr.r + dr;
      if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
      const nk = key(nc, nr);
      if (isBlocked(nk) || SCRATCH_CLOSED[nk]) continue;

      if (dc !== 0 && dr !== 0) {
        if (isBlocked(key(curr.c + dc, curr.r)) || isBlocked(key(curr.c, curr.r + dr))) {
          continue;
        }
      }

      const tentativeG = SCRATCH_GSCORE[curr.k] + cost;
      if (tentativeG < SCRATCH_GSCORE[nk]) {
        SCRATCH_CAMEFROM[nk] = curr.k;
        SCRATCH_GSCORE[nk] = tentativeG;
        const f = tentativeG + Math.hypot(gCol - nc, gRow - nr);
        open.push({ k: nk, c: nc, r: nr, f });
      }
    }
  }

  if (!found) {
    return [[safeGoalX, safeGoalZ]];
  }

  const rawPoints: [number, number][] = [];
  let trace = goalKey;
  while (trace !== -1 && trace !== startKey) {
    const c = trace % GRID_COLS;
    const r = Math.floor(trace / GRID_COLS);
    rawPoints.push(cellToWorld(c, r));
    trace = SCRATCH_CAMEFROM[trace];
  }
  rawPoints.reverse();
  if (rawPoints.length > 0) {
    rawPoints[rawPoints.length - 1] = [safeGoalX, safeGoalZ];
  } else {
    rawPoints.push([safeGoalX, safeGoalZ]);
  }

  const smoothed: [number, number][] = [];
  let anchorX = safeStartX;
  let anchorZ = safeStartZ;
  let idx = 0;

  while (idx < rawPoints.length) {
    let furthest = idx;
    for (let look = rawPoints.length - 1; look > idx; look--) {
      if (hasLineOfSight(anchorX, anchorZ, rawPoints[look][0], rawPoints[look][1])) {
        furthest = look;
        break;
      }
    }
    const chosen = rawPoints[furthest];
    smoothed.push(chosen);
    anchorX = chosen[0];
    anchorZ = chosen[1];
    idx = furthest + 1;
  }

  return smoothed;
}

export function setPlayerWalkTarget(x: number, z: number): void {
  motionBridge.playerSeatedStoolId = null;
  motionBridge.pendingSeatStoolId = null;
  const [safeX, safeZ] = resolveObstacleCollision(x, z);
  const path = findWalkPath(
    motionBridge.playerPos[0],
    motionBridge.playerPos[2],
    safeX,
    safeZ
  );
  motionBridge.playerPath = path;
  motionBridge.playerTarget[0] = safeX;
  motionBridge.playerTarget[1] = 0;
  motionBridge.playerTarget[2] = safeZ;
  const dist = Math.hypot(
    safeX - motionBridge.playerPos[0],
    safeZ - motionBridge.playerPos[2]
  );
  motionBridge.playerMoving = dist > 0.1;
}

/**
 * Computes collision-free waypoints in the exterior courtyard, funneling across the distant gate (z = 11.4) and central promenade.
 */
export function setCourtyardWalkTarget(x: number, z: number): void {
  motionBridge.playerSeatedStoolId = null;
  motionBridge.pendingSeatStoolId = null;

  const [safeX, safeZ] = resolveCourtyardCollision(x, z);
  const px = motionBridge.playerPos[0];
  const pz = motionBridge.playerPos[2];

  const waypoints: [number, number][] = [];
  const pushWp = (wx: number, wz: number) => {
    const prev = waypoints.length > 0 ? waypoints[waypoints.length - 1] : [px, pz];
    if (Math.hypot(wx - prev[0], wz - prev[1]) > 0.12) {
      waypoints.push([wx, wz]);
    }
  };

  const crossingGate = (pz > 11.4 && safeZ < 11.4) || (pz < 11.4 && safeZ > 11.4);
  if (crossingGate) {
    if (pz > 11.4 && Math.abs(px) > 1.3) {
      pushWp(0, 12.25);
    } else if (pz < 11.4 && Math.abs(px) > 1.3) {
      pushWp(0, 10.15);
    }
    pushWp(0, 11.4);
    if (safeZ < 11.4 && Math.abs(safeX) > 1.3) {
      pushWp(0, safeZ <= 9.6 ? Math.min(2.6, Math.max(1.8, safeZ)) : 10.15);
    } else if (safeZ > 11.4 && Math.abs(safeX) > 1.3) {
      pushWp(0, 12.25);
    }
  } else if (
    ((pz >= 3.0 && pz <= 9.6) || (safeZ >= 3.0 && safeZ <= 9.6)) &&
    Math.abs(px - safeX) > 2.2
  ) {
    pushWp(0, pz);
    pushWp(0, safeZ);
  }

  pushWp(safeX, safeZ);

  motionBridge.playerPath = waypoints;
  motionBridge.playerTarget[0] = safeX;
  motionBridge.playerTarget[1] = 0;
  motionBridge.playerTarget[2] = safeZ;
  const dist = Math.hypot(safeX - px, safeZ - pz);
  motionBridge.playerMoving = dist > 0.1;
}

export function isNearCourtyardDoor(x: number, z: number): boolean {
  return z <= 2.3 && Math.abs(x) <= 1.75;
}

/** Cây Lộc stands in the right flower bed, reached from the path (x, z). */
export const LOC_TREE_POS: [number, number] = [2.45, 7.3];

export function isNearLocTree(x: number, z: number): boolean {
  return Math.hypot(x - LOC_TREE_POS[0], z - LOC_TREE_POS[1]) <= 1.9;
}

export function isNearInteriorExit(x: number, z: number): boolean {
  return z >= 4.45 && Math.abs(x) <= 1.75;
}

export function detectNearbyZone(x: number, z: number): NearbyStationZone {
  if (z <= -2.65) return 'shelf';
  if (Math.hypot(x, z + 0.85) <= 1.65) return 'bench';
  if (Math.hypot(x - 6.35, z - 0.45) <= 2.35) return 'showcase';
  return null;
}

export function detectNearbyStool(x: number, z: number): StudioStoolSpec | null {
  let best: StudioStoolSpec | null = null;
  let bestDist = 1.2;
  for (const stool of STUDIO_STOOLS) {
    const d = Math.hypot(x - stool.position[0], z - stool.position[2]);
    if (d <= bestDist) {
      bestDist = d;
      best = stool;
    }
  }
  return best;
}

export function detectNearbyBot(x: number, z: number): string | null {
  let bestId: string | null = null;
  let bestDist = 1.95;
  for (const [id, botState] of Object.entries(motionBridge.bots)) {
    const d = Math.hypot(x - botState.position[0], z - botState.position[2]);
    if (d <= bestDist) {
      bestDist = d;
      bestId = id;
    }
  }
  return bestId;
}

export function isNearStudioGuide(x: number, z: number): boolean {
  return Math.hypot(x - motionBridge.guidePos[0], z - motionBridge.guidePos[2]) <= 2.35;
}

export function isNearGiftCorner(x: number, z: number): boolean {
  return x >= 4.2 && x <= 8.4 && z >= 2.95 && z <= 6.1;
}

export function isGardenSeatOccupiedByBot(seatId: string): boolean {
  if (seatId === 'garden_egg_chair' && motionBridge.eggChairOccupiedByChiNhi) {
    return true;
  }
  return Object.values(motionBridge.gardenBots).some(
    (botState) => botState.seatedSeatId === seatId
  );
}

export function detectNearbyGardenSeat(x: number, z: number): StudioStoolSpec | null {
  let best: StudioStoolSpec | null = null;
  let bestDist = 1.25;
  for (const seat of GARDEN_SEATS) {
    if (isGardenSeatOccupiedByBot(seat.id)) continue;
    const d = Math.hypot(x - seat.position[0], z - seat.position[2]);
    if (d <= bestDist) {
      bestDist = d;
      best = seat;
    }
  }
  return best;
}
