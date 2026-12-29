export interface AnalyticsConfig {
  ga4MeasurementId?: string;
  tiktokPixelId?: string;
  metaPixelId?: string;
}

export type AnalyticsEventName =
  | 'voucher_claimed'
  | 'outbound_checkout_click'
  | 'scent_crafted'
  | 'share_card'
  | 'friend_challenge_open'
  | 'sign_in'
  | 'tet_loc_claimed';

export type AnalyticsEventParams = Record<string, string | number | boolean | undefined>;

interface TikTokQueue {
  methods?: string[];
  _i?: Record<string, unknown>;
  _t?: Record<string, number>;
  _o?: Record<string, unknown>;
  load?: (pixelId: string) => void;
  page?: () => void;
  track?: (eventName: string, params?: Record<string, string | number | boolean>) => void;
  setAndDefer?: (target: unknown, method: string) => void;
  [key: string]: unknown;
}

interface MetaPixelQueue {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: (...args: unknown[]) => void;
  loaded?: boolean;
  version?: string;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    ttq?: TikTokQueue & unknown[];
    TiktokAnalyticsObject?: string;
    fbq?: MetaPixelQueue;
    _fbq?: MetaPixelQueue;
  }
}

const initializedProviders = new Set<string>();

function normalizeId(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Placeholder or malformed IDs (such as "0") must not load a broken pixel. */
const ID_PATTERNS = {
  ga4: /^G-[A-Z0-9]{4,}$/i,
  tiktok: /^[A-Z0-9]{12,}$/i,
  meta: /^\d{8,}$/,
};

function validId(value: string | undefined, pattern: RegExp): string {
  const id = normalizeId(value);
  return pattern.test(id) ? id : '';
}

function stripUndefinedParams(
  params?: AnalyticsEventParams
): Record<string, string | number | boolean> {
  if (!params) return {};
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

function appendExternalScript(id: string, src: string): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = src;
  const firstScript = document.getElementsByTagName('script')[0];
  if (firstScript?.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }
}

/** Reads analytics and pixel IDs from Vite environment variables. */
export function readAnalyticsConfigFromEnv(): AnalyticsConfig {
  const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined;
  return {
    ga4MeasurementId: normalizeId(env?.VITE_GA4_MEASUREMENT_ID),
    tiktokPixelId: normalizeId(env?.VITE_TIKTOK_PIXEL_ID),
    metaPixelId: normalizeId(env?.VITE_META_PIXEL_ID),
  };
}

function initGa4(measurementId: string): void {
  const key = `ga4:${measurementId}`;
  if (initializedProviders.has(key)) return;
  initializedProviders.add(key);

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    // gtag.js only understands real `arguments` objects; a plain array is silently ignored.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }

  appendExternalScript(
    `ga4-script-${measurementId}`,
    `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
  );
  window.gtag('js', new Date());
  window.gtag('config', measurementId);
}

function initTikTokPixel(pixelId: string): void {
  const key = `ttq:${pixelId}`;
  if (initializedProviders.has(key)) return;
  initializedProviders.add(key);

  window.TiktokAnalyticsObject = 'ttq';
  const ttq = (window.ttq = window.ttq || ([] as unknown as TikTokQueue & unknown[]));
  ttq.methods = [
    'page',
    'track',
    'identify',
    'instances',
    'debug',
    'on',
    'off',
    'once',
    'ready',
    'alias',
    'group',
    'enableCookie',
    'disableCookie',
  ];
  ttq.setAndDefer = (target: unknown, method: string) => {
    const obj = target as Record<string, (...args: unknown[]) => void> & unknown[];
    obj[method] = (...args: unknown[]) => {
      obj.push([method, ...args]);
    };
  };
  for (const method of ttq.methods) {
    ttq.setAndDefer(ttq, method);
  }

  appendExternalScript(
    'tiktok-pixel-script',
    `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(pixelId)}&lib=ttq`
  );
  ttq.load?.(pixelId);
  ttq.page?.();
}

function initMetaPixel(pixelId: string): void {
  const key = `fbq:${pixelId}`;
  if (initializedProviders.has(key)) return;
  initializedProviders.add(key);

  if (!window.fbq) {
    const fbq: MetaPixelQueue = function (...args: unknown[]) {
      if (fbq.callMethod) {
        fbq.callMethod(...args);
      } else {
        fbq.queue?.push(args);
      }
    };
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    window.fbq = fbq;
  }

  appendExternalScript(
    'meta-pixel-script',
    'https://connect.facebook.net/en_US/fbevents.js'
  );
  window.fbq('init', pixelId);
  window.fbq('track', 'PageView');
}

/** Initializes configured GA4, TikTok Pixel, and Meta Pixel scripts once in the browser. */
export function initAnalytics(config: AnalyticsConfig = readAnalyticsConfigFromEnv()): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const ga4Id = validId(config.ga4MeasurementId, ID_PATTERNS.ga4);
  const tiktokId = validId(config.tiktokPixelId, ID_PATTERNS.tiktok);
  const metaId = validId(config.metaPixelId, ID_PATTERNS.meta);

  if (ga4Id) initGa4(ga4Id);
  if (tiktokId) initTikTokPixel(tiktokId);
  if (metaId) initMetaPixel(metaId);
}

const TIKTOK_EVENT_MAP: Record<AnalyticsEventName, string> = {
  outbound_checkout_click: 'ClickButton',
  voucher_claimed: 'AddToWishlist',
  scent_crafted: 'CompleteRegistration',
  share_card: 'ShareCard',
  friend_challenge_open: 'FriendChallengeOpen',
  sign_in: 'SignIn',
  tet_loc_claimed: 'TetLocClaimed',
};

const META_CUSTOM_EVENT: Partial<Record<AnalyticsEventName, string>> = {
  voucher_claimed: 'VoucherClaimed',
  scent_crafted: 'ScentCrafted',
  share_card: 'ShareCard',
  friend_challenge_open: 'FriendChallengeOpen',
  sign_in: 'SignIn',
  tet_loc_claimed: 'TetLocClaimed',
};

/** Sends a normalized conversion or engagement event to any active analytics providers. */
export function trackEvent(
  eventName: AnalyticsEventName,
  params?: AnalyticsEventParams
): void {
  if (typeof window === 'undefined') return;

  const cleanParams = stripUndefinedParams(params);

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, cleanParams);
  }

  if (typeof window.ttq?.track === 'function') {
    window.ttq.track(TIKTOK_EVENT_MAP[eventName], cleanParams);
  }

  if (typeof window.fbq === 'function') {
    if (eventName === 'outbound_checkout_click') {
      window.fbq('track', 'InitiateCheckout', cleanParams);
    } else {
      window.fbq('trackCustom', META_CUSTOM_EVENT[eventName] ?? eventName, cleanParams);
    }
  }
}
