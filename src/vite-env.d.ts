/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CHECKOUT_BASE_URL?: string;
  readonly VITE_GA4_MEASUREMENT_ID?: string;
  readonly VITE_TIKTOK_PIXEL_ID?: string;
  readonly VITE_META_PIXEL_ID?: string;
  readonly VITE_MULTIPLAYER_WS_URL?: string;
  /** Google OAuth Web client ID; sign-in is hidden when it is not set. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
