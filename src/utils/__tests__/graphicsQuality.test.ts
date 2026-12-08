import { describe, expect, it } from 'vitest';
import {
  classifyHardwareToTier,
  compareGraphicsTier,
  getHigherGraphicsTier,
  getLowerGraphicsTier,
  getMaxAutoGraphicsTier,
  GRAPHICS_PRESETS,
  GRAPHICS_TIER_ORDER,
  MAX_AUTO_GRAPHICS_TIER,
  MAX_AUTO_MOBILE_GRAPHICS_TIER,
} from '../graphicsQuality';

describe('graphicsQuality presets and auto-detection', () => {
  it('classifies software or ultra-weak GPUs as ultra_low and weak integrated GPUs as low', () => {
    expect(
      classifyHardwareToTier({
        rendererString: 'Google SwiftShader WebGL',
        cores: 8,
        deviceMemoryGb: 8,
        isMobile: false,
        maxTextureSize: 8192,
      }).tier
    ).toBe('ultra_low');

    expect(
      classifyHardwareToTier({
        rendererString: 'Intel(R) UHD Graphics 620',
        cores: 4,
        deviceMemoryGb: 4,
        isMobile: false,
        maxTextureSize: 8192,
      }).tier
    ).toBe('low');

    expect(
      classifyHardwareToTier({
        rendererString: 'Adreno (TM) 506',
        cores: 4,
        deviceMemoryGb: 3,
        isMobile: true,
        maxTextureSize: 4096,
      }).tier
    ).toBe('low');
  });

  it('caps mobile devices safely at low under auto mode', () => {
    expect(
      classifyHardwareToTier({
        rendererString: 'Apple GPU',
        cores: 6,
        deviceMemoryGb: 6,
        isMobile: true,
        maxTextureSize: 8192,
      }).tier
    ).toBe(MAX_AUTO_MOBILE_GRAPHICS_TIER);

    expect(getMaxAutoGraphicsTier(true)).toBe('low');
    expect(getMaxAutoGraphicsTier(false)).toBe('medium');
  });

  it('caps auto-detection for strong and flagship desktop GPUs at medium unless user selects higher manually', () => {
    expect(
      classifyHardwareToTier({
        rendererString: 'Apple M3 Pro',
        cores: 12,
        deviceMemoryGb: 16,
        isMobile: false,
        maxTextureSize: 16384,
      }).tier
    ).toBe(MAX_AUTO_GRAPHICS_TIER);

    expect(
      classifyHardwareToTier({
        rendererString: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Direct3D11)',
        cores: 16,
        deviceMemoryGb: 16,
        isMobile: false,
        maxTextureSize: 16384,
      }).tier
    ).toBe('medium');

    expect(
      classifyHardwareToTier({
        rendererString: 'Apple M4 Max',
        cores: 16,
        deviceMemoryGb: 32,
        isMobile: false,
        maxTextureSize: 16384,
      }).tier
    ).toBe('medium');

    expect(
      classifyHardwareToTier({
        rendererString: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Direct3D11)',
        cores: 16,
        deviceMemoryGb: 32,
        isMobile: false,
        maxTextureSize: 16384,
      }).tier
    ).toBe('medium');
  });

  it('maintains strictly increasing fidelity across all 5 tiers and tier-step helpers', () => {
    expect(GRAPHICS_PRESETS.ultra_low.shadows).toBe(false);
    expect(GRAPHICS_PRESETS.low.shadows).toBe(false);
    expect(GRAPHICS_PRESETS.medium.shadows).toBe(true);
    expect(GRAPHICS_PRESETS.high.shadows).toBe(true);
    expect(GRAPHICS_PRESETS.ultra.shadows).toBe(true);

    expect(GRAPHICS_PRESETS.ultra_low.enableWildflowers).toBe(false);
    expect(GRAPHICS_PRESETS.low.enableWildflowers).toBe(false);
    expect(GRAPHICS_PRESETS.medium.enableWildflowers).toBe(true);
    expect(GRAPHICS_PRESETS.high.usePhysicalGlass).toBe(true);
    expect(GRAPHICS_PRESETS.ultra.usePhysicalGlass).toBe(true);

    expect(GRAPHICS_PRESETS.ultra_low.studioLightLevel).toBe(0);
    expect(GRAPHICS_PRESETS.ultra_low.studioPointLightCount).toBe(0);
    expect(GRAPHICS_PRESETS.ultra_low.enableRichShelfDecor).toBe(false);
    expect(GRAPHICS_PRESETS.ultra_low.enableAnimatedLights).toBe(false);

    expect(GRAPHICS_PRESETS.low.studioLightLevel).toBe(1);
    expect(GRAPHICS_PRESETS.low.studioPointLightCount).toBe(0);
    expect(GRAPHICS_PRESETS.low.enableAnimatedLights).toBe(false);

    expect(GRAPHICS_PRESETS.medium.studioLightLevel).toBe(2);
    expect(GRAPHICS_PRESETS.medium.studioPointLightCount).toBe(3);
    expect(GRAPHICS_PRESETS.medium.enableRichShelfDecor).toBe(true);
    expect(GRAPHICS_PRESETS.medium.enableAnimatedLights).toBe(false);

    expect(GRAPHICS_PRESETS.high.studioLightLevel).toBe(3);
    expect(GRAPHICS_PRESETS.high.studioPointLightCount).toBe(5);
    expect(GRAPHICS_PRESETS.high.enableAnimatedLights).toBe(true);

    expect(GRAPHICS_PRESETS.ultra.studioLightLevel).toBe(3);
    expect(GRAPHICS_PRESETS.ultra.studioPointLightCount).toBe(6);
    expect(GRAPHICS_PRESETS.ultra.enableAnimatedLights).toBe(true);

    for (let i = 1; i < GRAPHICS_TIER_ORDER.length; i++) {
      const prev = GRAPHICS_PRESETS[GRAPHICS_TIER_ORDER[i - 1]];
      const curr = GRAPHICS_PRESETS[GRAPHICS_TIER_ORDER[i]];
      expect(prev.dpr[1]).toBeLessThan(curr.dpr[1]);
      expect(prev.shadowMapSize).toBeLessThan(curr.shadowMapSize);
      expect(prev.envResolution).toBeLessThanOrEqual(curr.envResolution);
      expect(prev.sparkleCount).toBeLessThanOrEqual(curr.sparkleCount);
      expect(prev.studioLightLevel).toBeLessThanOrEqual(curr.studioLightLevel);
      expect(prev.studioPointLightCount).toBeLessThanOrEqual(curr.studioPointLightCount);
    }

    expect(getLowerGraphicsTier('ultra_low')).toBeNull();
    expect(getLowerGraphicsTier('low')).toBe('ultra_low');
    expect(getHigherGraphicsTier('ultra')).toBeNull();
    expect(getHigherGraphicsTier('high')).toBe('ultra');
    expect(compareGraphicsTier('ultra_low', 'ultra')).toBeLessThan(0);
    expect(compareGraphicsTier('high', 'medium')).toBeGreaterThan(0);
  });
});
