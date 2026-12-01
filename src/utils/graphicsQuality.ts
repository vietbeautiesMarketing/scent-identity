export type GraphicsTier = 'low' | 'medium' | 'high';
export type GraphicsMode = 'auto' | GraphicsTier;

export interface GraphicsSettingsConfig {
  tier: GraphicsTier;
  labelVi: string;
  shortLabelVi: string;
  descVi: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  contactShadowsMode: 'off' | 'static' | 'live';
  envResolution: 0 | 128 | 256;
  usePhysicalGlass: boolean;
  enableSparkles: boolean;
  sparkleCount: number;
  enableFullCityProps: boolean;
  enableAmbientParticles: boolean;
}

export const GRAPHICS_PRESETS: Record<GraphicsTier, GraphicsSettingsConfig> = {
  low: {
    tier: 'low',
    labelVi: 'Thấp (Nhẹ máy)',
    shortLabelVi: 'Thấp',
    descVi: 'Tắt bóng đổ & phản chiếu nặng, ưu tiên 60 FPS mượt cho máy yếu / mobile.',
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    contactShadowsMode: 'off',
    envResolution: 0,
    usePhysicalGlass: false,
    enableSparkles: false,
    sparkleCount: 0,
    enableFullCityProps: false,
    enableAmbientParticles: false,
  },
  medium: {
    tier: 'medium',
    labelVi: 'Trung Bình (Cân bằng)',
    shortLabelVi: 'Trung Bình',
    descVi: 'Ánh sáng studio dịu, bóng đổ vừa & kính sáng bóng nhẹ, mượt cho laptop.',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    contactShadowsMode: 'static',
    envResolution: 128,
    usePhysicalGlass: false,
    enableSparkles: true,
    sparkleCount: 22,
    enableFullCityProps: true,
    enableAmbientParticles: true,
  },
  high: {
    tier: 'high',
    labelVi: 'Cao (Đẹp nhất)',
    shortLabelVi: 'Cao',
    descVi: 'Phản chiếu Studio IBL, thủy tinh pha lê trong suốt, hạt nắng & bóng nét 2K.',
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    contactShadowsMode: 'live',
    envResolution: 256,
    usePhysicalGlass: true,
    enableSparkles: true,
    sparkleCount: 48,
    enableFullCityProps: true,
    enableAmbientParticles: true,
  },
};

export interface HardwareSignals {
  rendererString: string;
  cores: number;
  deviceMemoryGb?: number;
  isMobile: boolean;
  maxTextureSize: number;
}

const WEAK_GPU_PATTERNS = [
  'swiftshader',
  'llvmpipe',
  'software',
  'microsoft basic',
  'intel hd 4',
  'intel hd 5',
  'intel(r) hd graphics 4',
  'intel(r) hd graphics 5',
  'mali-4',
  'mali-t',
  'adreno 5',
  'adreno (tm) 5',
  'adreno 61',
  'adreno (tm) 61',
  'powervr',
];

const STRONG_GPU_PATTERNS = [
  'apple m1',
  'apple m2',
  'apple m3',
  'apple m4',
  'apple m5',
  'rtx',
  'gtx 16',
  'gtx 107',
  'gtx 108',
  'radeon rx',
  'radeon pro',
  'geforce',
  'arc(tm)',
  'intel(r) arc',
];

export function classifyHardwareToTier(signals: HardwareSignals): {
  tier: GraphicsTier;
  reasonVi: string;
} {
  const gpu = signals.rendererString.toLowerCase();

  if (
    WEAK_GPU_PATTERNS.some((p) => gpu.includes(p)) ||
    signals.maxTextureSize < 4096 ||
    (signals.deviceMemoryGb !== undefined && signals.deviceMemoryGb <= 4) ||
    (signals.isMobile && signals.cores <= 4)
  ) {
    return {
      tier: 'low',
      reasonVi: 'Phát hiện phần cứng gọn nhẹ — tự động chọn mức Thấp để giữ mượt mà.',
    };
  }

  if (signals.isMobile) {
    return {
      tier: 'medium',
      reasonVi: 'Thiết bị di động — tự động cân bằng ở mức Trung Bình để tiết kiệm pin & mượt.',
    };
  }

  const isStrongGpu =
    STRONG_GPU_PATTERNS.some((p) => gpu.includes(p)) ||
    (gpu.includes('apple gpu') && signals.cores >= 8);

  if (isStrongGpu && signals.cores >= 6 && (signals.deviceMemoryGb ?? 8) >= 8) {
    return {
      tier: 'high',
      reasonVi: 'GPU mạnh được phát hiện — tự động bật đồ họa Cao (phản chiếu & kính pha lê).',
    };
  }

  return {
    tier: 'medium',
    reasonVi: 'Cấu hình phổ thông — tự động chọn mức Trung Bình cân bằng đẹp và mượt.',
  };
}

export function detectDeviceGraphicsPreset(): {
  tier: GraphicsTier;
  reasonVi: string;
  rendererLabel: string;
} {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      tier: 'medium',
      reasonVi: 'Mặc định Trung Bình cho môi trường trình duyệt.',
      rendererLabel: 'Unknown',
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
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);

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
  };
}

const STORAGE_KEY = 'scent_identity_graphics_mode';

export function loadSavedGraphicsMode(): GraphicsMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'auto' || raw === 'low' || raw === 'medium' || raw === 'high') {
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
