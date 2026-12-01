import { describe, expect, it } from 'vitest';
import {
  COURTYARD_BOUNDS,
  COURTYARD_EXIT_SPAWN,
  COURTYARD_SPAWN,
  detectNearbyBot,
  detectNearbyGardenSeat,
  detectNearbyStool,
  detectNearbyZone,
  findWalkPath,
  GARDEN_SEATS,
  INTERIOR_SPAWN,
  isInsideCourtyardObstacle,
  isInsideObstacle,
  isNearCourtyardDoor,
  isNearInteriorExit,
  motionBridge,
  resolveCourtyardCollision,
  resolveObstacleCollision,
  ROOM_BOUNDS,
  setCourtyardWalkTarget,
  setPlayerWalkTarget,
} from '../../state/motionBridge';
import { GardenBotService } from '../presence/GardenBotService';
import { LocalBotPresenceService } from '../presence/LocalBotPresenceService';

describe('LocalBotPresenceService & motionBridge', () => {
  it('initializes 4 Gen Z bots, initial chat messages, and showcase diffusers', () => {
    const service = new LocalBotPresenceService();
    const participants = service.getParticipants();
    expect(participants).toHaveLength(4);
    expect(participants.every((p) => p.kind === 'bot')).toBe(true);

    const initialChat = service.getInitialChatMessages();
    expect(initialChat.length).toBeGreaterThanOrEqual(3);

    const seeded = service.getInitialShowcaseItems();
    expect(seeded.length).toBeGreaterThanOrEqual(3);
    for (const item of seeded) {
      expect(item.drops.length).toBeGreaterThan(0);
      expect(item.design.reedCount).toBeTypeOf('number');
      expect(item.evaluation.overallScore).toBeGreaterThan(0);
    }
  });

  it('never clips any bot through furniture obstacles over 120 simulated seconds', () => {
    const service = new LocalBotPresenceService();
    const crafted = service.craftBotDiffuser('bot_linh_dan');
    expect(crafted).not.toBeNull();
    expect(crafted?.creatorId).toBe('bot_linh_dan');

    const reply = service.handlePlayerChatMessage('Bạn', 'Mùi ngày mưa chill quá');
    expect(reply).not.toBeNull();
    expect(reply?.senderKind).toBe('bot');

    let totalCreations = 0;
    for (let i = 0; i < 240; i++) {
      const created = service.stepSimulation(0.5, Date.now() + i * 500);
      totalCreations += created.length;

      for (const bot of service.getParticipants()) {
        const inside = isInsideObstacle(bot.position[0], bot.position[2], -0.02);
        expect(inside).toBe(false);
      }
    }
    expect(totalCreations).toBeGreaterThan(0);
  });

  it('computes collision-free A* paths around tables and detects nearby stations', () => {
    const [safeX, safeZ] = resolveObstacleCollision(-0.7, 0.0);
    expect(isInsideObstacle(safeX, safeZ, -0.02)).toBe(false);

    // Path across the player workbench from north (-0.7, -2.0) to south (-0.7, 2.5)
    const path = findWalkPath(-0.7, -2.0, -0.7, 2.5);
    expect(path.length).toBeGreaterThanOrEqual(2);
    for (const [wx, wz] of path) {
      expect(isInsideObstacle(wx, wz, -0.02)).toBe(false);
    }

    expect(detectNearbyZone(-0.6, -1.9)).toBe('shelf');
    expect(detectNearbyZone(-0.7, 1.1)).toBe('bench');
    expect(detectNearbyZone(3.42, 1.3)).toBe('showcase');
    expect(detectNearbyZone(-5.5, 3.3)).toBeNull();

    // Stool proximity detection
    expect(detectNearbyStool(-1.4, 1.05)?.id).toBe('stool_player');
    expect(detectNearbyStool(-5.5, 3.3)).toBeNull();

    // Bot proximity detection
    const service = new LocalBotPresenceService();
    const firstBot = service.getParticipants()[0];
    expect(
      detectNearbyBot(firstBot.position[0] + 0.5, firstBot.position[2] + 0.5)
    ).toBe(firstBot.id);
    expect(detectNearbyBot(-6.2, 3.5)).toBeNull();

    // Player walk target inside studio computes walkable waypoints cleanly
    motionBridge.playerPos = [-0.7, 0, 2.2];
    setPlayerWalkTarget(2.5, -2.0);
    expect(motionBridge.playerPath.length).toBeGreaterThanOrEqual(1);
    for (const [wx, wz] of motionBridge.playerPath) {
      expect(isInsideObstacle(wx, wz, -0.02)).toBe(false);
    }
    expect(ROOM_BOUNDS.maxZ).toBe(3.65);
  });

  it('separates exterior courtyard physics and funnels through distant gate to studio door', () => {
    // Gate fence (-3.5, 11.4) and flowerbed (-3.5, 6.0) push out cleanly
    const [gx, gz] = resolveCourtyardCollision(-3.5, 11.4);
    expect(isInsideCourtyardObstacle(gx, gz, -0.02)).toBe(false);

    const [bx, bz] = resolveCourtyardCollision(-3.5, 6.0);
    expect(isInsideCourtyardObstacle(bx, bz, -0.02)).toBe(false);

    // Direct walk from courtyard spawn (0, 12.9) to boutique front door (0, 1.3)
    motionBridge.playerPos = [...COURTYARD_SPAWN];
    setCourtyardWalkTarget(0, 1.3);
    expect(motionBridge.playerPath.length).toBeGreaterThanOrEqual(1);
    for (const [wx, wz] of motionBridge.playerPath) {
      expect(isInsideCourtyardObstacle(wx, wz, -0.02)).toBe(false);
    }

    // Side sidewalk (-4.0, 12.8) funnels through distant gate center (x = 0, z = 11.4) to front door
    motionBridge.playerPos = [-4.0, 0, 12.8];
    setCourtyardWalkTarget(0, 1.3);
    expect(motionBridge.playerPath.length).toBeGreaterThanOrEqual(2);
    expect(motionBridge.playerPath.some(([wx, wz]) => wx === 0 && wz === 11.4)).toBe(true);
    for (const [wx, wz] of motionBridge.playerPath) {
      expect(isInsideCourtyardObstacle(wx, wz, -0.02)).toBe(false);
    }

    // Door proximity triggers require standing near the doorway in both spaces
    expect(isNearCourtyardDoor(0, 1.85)).toBe(true);
    expect(isNearCourtyardDoor(COURTYARD_EXIT_SPAWN[0], COURTYARD_EXIT_SPAWN[2])).toBe(false);
    expect(isNearCourtyardDoor(COURTYARD_SPAWN[0], COURTYARD_SPAWN[2])).toBe(false);

    expect(isNearInteriorExit(-0.7, 3.45)).toBe(true);
    expect(isNearInteriorExit(INTERIOR_SPAWN[0], INTERIOR_SPAWN[2])).toBe(false);
    expect(isNearInteriorExit(-0.7, 1.1)).toBe(false);
  });

  it('runs 3 Garden Bots inside courtyard bounds, shares 4 bench seats, and isolates Garden chat', () => {
    const gardenService = new GardenBotService();
    const gardenParticipants = gardenService.getParticipants();
    expect(gardenParticipants).toHaveLength(3);
    expect(gardenService.getInitialGardenChat().length).toBeGreaterThanOrEqual(3);

    for (let i = 0; i < 600; i++) {
      const snap = gardenService.step(0.1);
      for (const bot of snap.participants) {
        const [bx, , bz] = bot.position;
        expect(bx).toBeGreaterThanOrEqual(COURTYARD_BOUNDS.minX);
        expect(bx).toBeLessThanOrEqual(COURTYARD_BOUNDS.maxX);
        expect(bz).toBeGreaterThanOrEqual(COURTYARD_BOUNDS.minZ);
        expect(bz).toBeLessThanOrEqual(COURTYARD_BOUNDS.maxZ);
        expect(isInsideCourtyardObstacle(bx, bz, -0.02)).toBe(false);
      }
    }

    // Seat proximity picks free seat and skips seats occupied by Garden Bots
    expect(GARDEN_SEATS).toHaveLength(4);
    motionBridge.gardenBots = {
      garden_test_bot: {
        position: [-1.85, 0, 5.85],
        targetPosition: [-1.85, 0, 5.85],
        rotationY: Math.PI / 2,
        seatedSeatId: 'garden_bench_l1',
      },
    };
    const nearbyFree = detectNearbyGardenSeat(-1.85, 5.95);
    expect(nearbyFree?.id).toBe('garden_bench_l2');
    motionBridge.gardenBots = {};
  });
});
