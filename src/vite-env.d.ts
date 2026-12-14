/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CHECKOUT_BASE_URL?: string;
  readonly VITE_GA4_MEASUREMENT_ID?: string;
  readonly VITE_TIKTOK_PIXEL_ID?: string;
  readonly VITE_META_PIXEL_ID?: string;
  readonly VITE_MULTIPLAYER_WS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
