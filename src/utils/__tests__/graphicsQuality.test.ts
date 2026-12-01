import { describe, expect, it } from 'vitest';
import {
  classifyHardwareToTier,
  GRAPHICS_PRESETS,
} from '../graphicsQuality';

describe('graphicsQuality presets and auto-detection', () => {
  it('classifies software or low-spec GPUs as low', () => {
    expect(
      classifyHardwareToTier({
        rendererString: 'Google SwiftShader WebGL',
        cores: 8,
        deviceMemoryGb: 8,
        isMobile: false,
        maxTextureSize: 8192,
      }).tier
    ).toBe('low');

    expect(
      classifyHardwareToTier({
        rendererString: 'Intel(R) UHD Graphics 620',
        cores: 4,
        deviceMemoryGb: 4,
        isMobile: false,
        maxTextureSize: 8192,
      }).tier
    ).toBe('low');
  });

  it('caps mobile devices safely to medium (or low if weak)', () => {
    expect(
      classifyHardwareToTier({
        rendererString: 'Apple GPU',
        cores: 6,
        deviceMemoryGb: 6,
        isMobile: true,
        maxTextureSize: 8192,
      }).tier
    ).toBe('medium');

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

  it('selects high tier for Apple Silicon and discrete desktop GPUs', () => {
    expect(
      classifyHardwareToTier({
        rendererString: 'Apple M3 Pro',
        cores: 12,
        deviceMemoryGb: 16,
        isMobile: false,
        maxTextureSize: 16384,
      }).tier
    ).toBe('high');

    expect(
      classifyHardwareToTier({
        rendererString: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Direct3D11)',
        cores: 16,
        deviceMemoryGb: 16,
        isMobile: false,
        maxTextureSize: 16384,
      }).tier
    ).toBe('high');
  });

  it('maintains strictly increasing fidelity from low -> medium -> high', () => {
    expect(GRAPHICS_PRESETS.low.shadows).toBe(false);
    expect(GRAPHICS_PRESETS.medium.shadows).toBe(true);
    expect(GRAPHICS_PRESETS.high.shadows).toBe(true);

    expect(GRAPHICS_PRESETS.low.shadowMapSize).toBeLessThan(
      GRAPHICS_PRESETS.medium.shadowMapSize
    );
    expect(GRAPHICS_PRESETS.medium.shadowMapSize).toBeLessThan(
      GRAPHICS_PRESETS.high.shadowMapSize
    );

    expect(GRAPHICS_PRESETS.low.envResolution).toBe(0);
    expect(GRAPHICS_PRESETS.medium.envResolution).toBe(128);
    expect(GRAPHICS_PRESETS.high.envResolution).toBe(256);
    expect(GRAPHICS_PRESETS.high.usePhysicalGlass).toBe(true);
  });
});
