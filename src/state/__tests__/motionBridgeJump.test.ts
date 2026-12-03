import { beforeEach, describe, expect, it } from 'vitest';
import {
  getSupportHeight,
  motionBridge,
  PLAYER_JUMP_VELOCITY,
  resetPlayerJump,
  resolveCourtyardCollision,
  resolveObstacleCollision,
  stepPlayerJump,
  triggerPlayerJump,
} from '../motionBridge';

describe('motionBridge jump & 3D platform physics', () => {
  beforeEach(() => {
    resetPlayerJump();
    motionBridge.playerJumpCount = 0;
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
  });

  it('triggers a jump, clears seat state, and blocks mid-air double jump', () => {
    motionBridge.playerSeatedStoolId = 'stool_player';
    motionBridge.pendingSeatStoolId = 'stool_bot_1';

    expect(triggerPlayerJump()).toBe(true);
    expect(motionBridge.playerJumping).toBe(true);
    expect(motionBridge.playerJumpVelY).toBe(PLAYER_JUMP_VELOCITY);
    expect(motionBridge.playerSeatedStoolId).toBeNull();
    expect(motionBridge.pendingSeatStoolId).toBeNull();
    expect(motionBridge.playerJumpCount).toBe(1);

    // Mid-air press must not trigger a second jump
    expect(triggerPlayerJump()).toBe(false);
    expect(motionBridge.playerJumpCount).toBe(1);
  });

  it('rises along a parabolic arc, lands cleanly, and counts down landing squash timer', () => {
    triggerPlayerJump();
    let maxHeight = 0;
    let landed = false;

    for (let i = 0; i < 80; i++) {
      const res = stepPlayerJump(0.02, 0);
      if (motionBridge.playerJumpY > maxHeight) {
        maxHeight = motionBridge.playerJumpY;
      }
      if (res.landed) {
        landed = true;
        break;
      }
    }

    expect(maxHeight).toBeGreaterThan(1.0);
    expect(landed).toBe(true);
    expect(motionBridge.playerJumping).toBe(false);
    expect(motionBridge.playerJumpY).toBe(0);
    expect(motionBridge.playerGroundY).toBe(0);
    expect(motionBridge.playerJumpVelY).toBe(0);
    expect(motionBridge.playerJumpLandingTimer).toBeCloseTo(0.14, 5);

    stepPlayerJump(0.05, 0);
    expect(motionBridge.playerJumpLandingTimer).toBeCloseTo(0.09, 5);
    stepPlayerJump(0.05, 0);
    stepPlayerJump(0.05, 0);
    expect(motionBridge.playerJumpLandingTimer).toBe(0);

    // Can jump again after landing
    expect(triggerPlayerJump()).toBe(true);
    expect(motionBridge.playerJumpCount).toBe(2);
  });

  it('allows jumping onto Studio furniture platforms, multi-tier jumping, and ledge fall-off', () => {
    // At ground level, player workbench blocks horizontal entry into its footprint
    const [blockedX, blockedZ] = resolveObstacleCollision(0, -0.85, 0);
    expect(Math.abs(blockedX) > 1.2 || blockedZ > -0.05 || blockedZ < -1.7).toBe(true);

    // Approach bench from floor (0, 0.10), jump up, then move forward onto bench center (0, -0.85)
    let px = 0;
    let pz = 0.1;
    triggerPlayerJump();
    let landedOnBench = false;
    for (let i = 0; i < 80; i++) {
      // Once high enough to clear tabletop, move forward toward -0.85
      if (motionBridge.playerJumpY >= 0.72) {
        pz = Math.max(-0.85, pz - 0.12);
      }
      const supportY = getSupportHeight(px, pz, motionBridge.playerJumpY, 'interior');
      const [hx, hz] = resolveObstacleCollision(px, pz, motionBridge.playerJumpY);
      px = hx;
      pz = hz;
      const res = stepPlayerJump(0.02, supportY);
      if (res.landed) {
        landedOnBench = true;
        break;
      }
    }

    expect(pz).toBeLessThan(-0.2);
    expect(landedOnBench).toBe(true);
    expect(motionBridge.playerJumpY).toBeCloseTo(0.84, 5);
    expect(motionBridge.playerGroundY).toBeCloseTo(0.84, 5);

    // Can jump again while standing on top of the bench
    expect(triggerPlayerJump()).toBe(true);
    stepPlayerJump(0.05, 0.84);
    stepPlayerJump(0.05, 0.84);
    expect(motionBridge.playerJumpY).toBeGreaterThan(1.2);

    // Settle back onto the bench, then walk off edge -> gravity pulls down to floor
    resetPlayerJump();
    motionBridge.playerJumpY = 0.84;
    motionBridge.playerGroundY = 0.84;
    let landedOnFloor = false;
    for (let i = 0; i < 80; i++) {
      const offBenchSupport = getSupportHeight(0, 1.5, motionBridge.playerJumpY, 'interior');
      const res = stepPlayerJump(0.02, offBenchSupport);
      if (res.landed) {
        landedOnFloor = true;
        break;
      }
    }
    expect(landedOnFloor).toBe(true);
    expect(motionBridge.playerJumpY).toBe(0);
    expect(motionBridge.playerGroundY).toBe(0);
  });

  it('ignores stool platforms while walking on the floor, but supports landing on stools and courtyard props while keeping walls solid', () => {
    // Standing on floor at player stool [-0.7, 0.25] does NOT snap player up
    expect(getSupportHeight(-0.7, 0.25, 0, 'interior')).toBe(0);
    // Jumping above stool height allows landing on top (0.48)
    expect(getSupportHeight(-0.7, 0.25, 0.65, 'interior')).toBeCloseTo(0.48, 5);

    // Courtyard garden bench (0.47) & raised flower bed (0.38)
    expect(getSupportHeight(-1.75, 5.69, 0.7, 'courtyard')).toBeCloseTo(0.47, 5);
    expect(getSupportHeight(-3.2, 6.5, 0.6, 'courtyard')).toBeCloseTo(0.38, 5);
    expect(resolveCourtyardCollision(-3.2, 6.5, 0.6)).toEqual([-3.2, 6.5]);

    // Gate & facade walls remain solid horizontally even when airborne at 1.1m
    const [gx, gz] = resolveCourtyardCollision(-2.5, 11.4, 1.1);
    expect(gx === -2.5 && gz === 11.4).toBe(false);
    const [fx, fz] = resolveCourtyardCollision(3.0, 1.2, 1.1);
    expect(fx === 3.0 && fz === 1.2).toBe(false);
  });

  it('resets airborne and platform state cleanly via resetPlayerJump', () => {
    triggerPlayerJump();
    stepPlayerJump(0.05, 0);
    expect(motionBridge.playerJumpY).toBeGreaterThan(0);

    resetPlayerJump();
    expect(motionBridge.playerJumping).toBe(false);
    expect(motionBridge.playerJumpY).toBe(0);
    expect(motionBridge.playerGroundY).toBe(0);
    expect(motionBridge.playerJumpVelY).toBe(0);
    expect(motionBridge.playerJumpLandingTimer).toBe(0);
  });
});
