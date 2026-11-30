import { describe, expect, it } from 'vitest';
import { LocalBotPresenceService } from '../presence/LocalBotPresenceService';

describe('LocalBotPresenceService', () => {
  it('initializes 4 Gen Z bots and seeds valid Reed Diffusers on showcase', () => {
    const service = new LocalBotPresenceService();
    const participants = service.getParticipants();
    expect(participants).toHaveLength(4);
    expect(participants.every((p) => p.kind === 'bot')).toBe(true);

    const seeded = service.getInitialShowcaseItems();
    expect(seeded.length).toBeGreaterThanOrEqual(3);
    for (const item of seeded) {
      expect(item.drops.length).toBeGreaterThan(0);
      expect(item.design.reedCount).toBeTypeOf('number');
      expect(item.evaluation.overallScore).toBeGreaterThan(0);
    }
  });

  it('advances bot simulation and crafts new diffusers over time', () => {
    const service = new LocalBotPresenceService();
    const crafted = service.craftBotDiffuser('bot_linh_dan');
    expect(crafted).not.toBeNull();
    expect(crafted?.creatorId).toBe('bot_linh_dan');
    expect(crafted?.drops.length).toBeGreaterThanOrEqual(2);

    // Step simulation forward enough seconds to trigger movement & FSM transitions
    let totalCreations = 0;
    for (let i = 0; i < 60; i++) {
      const created = service.stepSimulation(0.5, Date.now() + i * 500);
      totalCreations += created.length;
    }
    expect(totalCreations).toBeGreaterThan(0);
  });
});
