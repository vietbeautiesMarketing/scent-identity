export type GraphicsTier = 'ultra_low' | 'low' | 'medium' | 'high' | 'ultra';
export type GraphicsMode = 'auto' | GraphicsTier;

export const GRAPHICS_TIER_ORDER: readonly GraphicsTier[] = [
  'ultra_low',
  'low',
  'medium',
  'high',
  'ultra',
] as const;

export const MAX_AUTO_GRAPHICS_TIER: GraphicsTier = 'medium';
export const MAX_AUTO_MOBILE_GRAPHICS_TIER: GraphicsTier = 'low';

export function getMaxAutoGraphicsTier(isMobile: boolean): GraphicsTier {
  return isMobile ? MAX_AUTO_MOBILE_GRAPHICS_TIER : MAX_AUTO_GRAPHICS_TIER;
}

export function getLowerGraphicsTier(tier: GraphicsTier): GraphicsTier | null {
  const idx = GRAPHICS_TIER_ORDER.indexOf(tier);
  return idx > 0 ? GRAPHICS_TIER_ORDER[idx - 1] : null;
}

export function getHigherGraphicsTier(tier: GraphicsTier): GraphicsTier | null {
  const idx = GRAPHICS_TIER_ORDER.indexOf(tier);
  return idx >= 0 && idx < GRAPHICS_TIER_ORDER.length - 1 ? GRAPHICS_TIER_ORDER[idx + 1] : null;
}

export function compareGraphicsTier(a: GraphicsTier, b: GraphicsTier): number {
  return GRAPHICS_TIER_ORDER.indexOf(a) - GRAPHICS_TIER_ORDER.indexOf(b);
}

export interface GraphicsSettingsConfig {
  tier: GraphicsTier;
  labelVi: string;
  shortLabelVi: string;
  descVi: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: 256 | 512 | 1024 | 2048 | 4096;
  contactShadowsMode: 'off' | 'static' | 'live';
  contactShadowsResolution: 0 | 256 | 512;
  contactShadowsOpacity: number;
  envResolution: 0 | 128 | 256 | 512;
  usePhysicalGlass: boolean;
  enableWildflowers: boolean;
  enablePointLights: boolean;
  studioLightLevel: 0 | 1 | 2 | 3;
  studioPointLightCount: 0 | 3 | 5 | 6;
  enableRichShelfDecor: boolean;
  enableAnimatedLights: boolean;
  enableSparkles: boolean;
  sparkleCount: number;
  enableFullCityProps: boolean;
  enableAmbientParticles: boolean;
  toneMappingExposure: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsTier, GraphicsSettingsConfig> = {
  ultra_low: {
    tier: 'ultra_low',
    labelVi: 'Cực Thấp (Siêu nhẹ)',
    shortLabelVi: 'Cực Thấp',
    descVi: 'Giảm độ phân giải render, tắt bóng đổ, đèn phụ & chi tiết trang trí cho máy rất yếu.',
    dpr: [0.75, 0.85],
    shadows: false,
    shadowMapSize: 256,
    contactShadowsMode: 'off',
    contactShadowsResolution: 0,
    contactShadowsOpacity: 0,
    envResolution: 0,
    usePhysicalGlass: false,
    enableWildflowers: false,
    enablePointLights: false,
    studioLightLevel: 0,
    studioPointLightCount: 0,
    enableRichShelfDecor: false,
    enableAnimatedLights: false,
    enableSparkles: false,
    sparkleCount: 0,
    enableFullCityProps: false,
    enableAmbientParticles: false,
    toneMappingExposure: 1.01,
  },
  low: {
    tier: 'low',
    labelVi: 'Thấp (Nhẹ máy)',
    shortLabelVi: 'Thấp',
    descVi: 'Giữ khung kệ viền đồng & đèn LED tĩnh nhẹ máy, tắt bóng đổ nặng để giữ 60 FPS trên mobile.',
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    contactShadowsMode: 'off',
    contactShadowsResolution: 0,
    contactShadowsOpacity: 0,
    envResolution: 0,
    usePhysicalGlass: false,
    enableWildflowers: false,
    enablePointLights: false,
    studioLightLevel: 1,
    studioPointLightCount: 0,
    enableRichShelfDecor: false,
    enableAnimatedLights: false,
    enableSparkles: false,
    sparkleCount: 0,
    enableFullCityProps: false,
    enableAmbientParticles: false,
    toneMappingExposure: 1.02,
  },
  medium: {
    tier: 'medium',
    labelVi: 'Trung Bình (Cân bằng)',
    shortLabelVi: 'Trung Bình',
    descVi: 'Quầng sáng đèn ấm, hắt sáng kệ tủ, đồ trang trí đầy đủ & 3 nguồn sáng cân bằng.',
    dpr: [1, 1.35],
    shadows: true,
    shadowMapSize: 1024,
    contactShadowsMode: 'static',
    contactShadowsResolution: 256,
    contactShadowsOpacity: 0.22,
    envResolution: 128,
    usePhysicalGlass: false,
    enableWildflowers: true,
    enablePointLights: true,
    studioLightLevel: 2,
    studioPointLightCount: 3,
    enableRichShelfDecor: true,
    enableAnimatedLights: false,
    enableSparkles: true,
    sparkleCount: 18,
    enableFullCityProps: true,
    enableAmbientParticles: true,
    toneMappingExposure: 1.02,
  },
  high: {
    tier: 'high',
    labelVi: 'Cao (Sắc nét)',
    shortLabelVi: 'Cao',
    descVi: 'Luồng sáng nón ấm, tia nắng cửa sổ, nến & dây đèn lung linh nhẹ với 5 nguồn sáng.',
    dpr: [1, 1.65],
    shadows: true,
    shadowMapSize: 2048,
    contactShadowsMode: 'static',
    contactShadowsResolution: 512,
    contactShadowsOpacity: 0.26,
    envResolution: 256,
    usePhysicalGlass: true,
    enableWildflowers: true,
    enablePointLights: true,
    studioLightLevel: 3,
    studioPointLightCount: 5,
    enableRichShelfDecor: true,
    enableAnimatedLights: true,
    enableSparkles: true,
    sparkleCount: 36,
    enableFullCityProps: true,
    enableAmbientParticles: true,
    toneMappingExposure: 1.02,
  },
  ultra: {
    tier: 'ultra',
    labelVi: 'Cực Cao (Tối đa)',
    shortLabelVi: 'Cực Cao',
    descVi: 'Retina 2x, IBL 512, 6 đèn chiếu vòm kệ & tủ trưng bày, nón sáng & hạt nắng tối đa.',
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 4096,
    contactShadowsMode: 'live',
    contactShadowsResolution: 512,
    contactShadowsOpacity: 0.3,
    envResolution: 512,
    usePhysicalGlass: true,
    enableWildflowers: true,
    enablePointLights: true,
    studioLightLevel: 3,
    studioPointLightCount: 6,
    enableRichShelfDecor: true,
    enableAnimatedLights: true,
    enableSparkles: true,
    sparkleCount: 56,
    enableFullCityProps: true,
    enableAmbientParticles: true,
    toneMappingExposure: 1.03,
  },
};

export interface HardwareSignals {
  rendererString: string;
  cores: number;
  deviceMemoryGb?: number;
  isMobile: boolean;
  maxTextureSize: number;
}

const SOFTWARE_GPU_PATTERNS = [
  'swiftshader',
  'llvmpipe',
  'software',
  'microsoft basic',
];

const WEAK_GPU_PATTERNS = [
  'intel hd 4',
  'intel hd 5',
  'intel(r) hd graphics 4',
  'intel(r) hd graphics 5',
  'intel(r) uhd graphics 6',
  'mali-4',
  'mali-t',
  'adreno 5',
  'adreno (tm) 5',
  'adreno 61',
  'adreno (tm) 61',
  'powervr',
];

export function classifyHardwareToTier(signals: HardwareSignals): {
  tier: GraphicsTier;
  reasonVi: string;
} {
  const gpu = signals.rendererString.toLowerCase();

  if (
    SOFTWARE_GPU_PATTERNS.some((p) => gpu.includes(p)) ||
    signals.maxTextureSize < 4096 ||
    (signals.deviceMemoryGb !== undefined && signals.deviceMemoryGb <= 2) ||
    (signals.isMobile && signals.cores <= 2)
  ) {
    return {
      tier: 'ultra_low',
      reasonVi: 'Phát hiện phần cứng siêu nhẹ / GPU phần mềm — tự động chọn Cực Thấp để giữ mượt.',
    };
  }

  if (
    WEAK_GPU_PATTERNS.some((p) => gpu.includes(p)) ||
    (signals.deviceMemoryGb !== undefined && signals.deviceMemoryGb <= 4) ||
    (signals.isMobile && signals.cores <= 4)
  ) {
    return {
      tier: 'low',
      reasonVi: 'Phát hiện phần cứng gọn nhẹ — tự động chọn mức Thấp để giữ 60 FPS ổn định.',
    };
  }

  if (signals.isMobile) {
    return {
      tier: MAX_AUTO_MOBILE_GRAPHICS_TIER,
      reasonVi:
        'Thiết bị di động — tự động giữ tối đa ở mức Thấp để tiết kiệm pin & mượt (bạn có thể tự chỉnh cao hơn nếu muốn).',
    };
  }

  return {
    tier: MAX_AUTO_GRAPHICS_TIER,
    reasonVi:
      'Tự động giữ tối đa ở mức Trung Bình để luôn mượt (chủ động chọn Cao hoặc Cực Cao nếu muốn).',
  };
}

export function detectDeviceGraphicsPreset(): {
  tier: GraphicsTier;
  reasonVi: string;
  rendererLabel: string;
  isMobile: boolean;
} {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      tier: 'medium',
      reasonVi: 'Mặc định Trung Bình cho môi trường trình duyệt.',
      rendererLabel: 'Unknown',
      isMobile: false,
    };
  }

  let rendererString = '';
  let maxTextureSize = 8192;

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (gl) {
      maxTextureSize = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 8192;
      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugExt) {
        rendererString = String(
          gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || ''
        );
      } else {
        rendererString = String(gl.getParameter(gl.RENDERER) || '');
      }
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      loseCtx?.loseContext();
    }
  } catch {
    // Fall back safely if WebGL probe fails
  }

  const nav = window.navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const deviceMemoryGb = nav.deviceMemory;
  const ua = nav.userAgent || '';
  const isMobile =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches &&
      window.innerWidth <= 900);

  const classified = classifyHardwareToTier({
    rendererString,
    cores,
    deviceMemoryGb,
    isMobile,
    maxTextureSize,
  });

  return {
    ...classified,
    rendererLabel: rendererString || 'Integrated WebGL GPU',
    isMobile,
  };
}

const STORAGE_KEY = 'scent_identity_graphics_mode';

export function loadSavedGraphicsMode(): GraphicsMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (
      raw === 'auto' ||
      raw === 'ultra_low' ||
      raw === 'low' ||
      raw === 'medium' ||
      raw === 'high' ||
      raw === 'ultra'
    ) {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

export function saveGraphicsMode(mode: GraphicsMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors
  }
}
