import { describe, expect, it } from 'vitest';
import {
  detectNearbyBot,
  detectNearbyStool,
  detectNearbyZone,
  findWalkPath,
  isInsideObstacle,
  motionBridge,
  resolveObstacleCollision,
  setPlayerWalkTarget,
} from '../../state/motionBridge';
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

    // Player walk target computes walkable waypoints cleanly
    setPlayerWalkTarget(2.5, -2.0);
    expect(motionBridge.playerPath.length).toBeGreaterThanOrEqual(1);
    for (const [wx, wz] of motionBridge.playerPath) {
      expect(isInsideObstacle(wx, wz, -0.02)).toBe(false);
    }
  });
});
