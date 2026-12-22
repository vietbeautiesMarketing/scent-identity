/**
 * Google Identity Services, loaded only when the player opens the sign-in panel so the first
 * visit stays as light as before.
 */

const GSI_SRC = 'https://accounts.google.com/gsi/client';

interface GsiCredentialResponse {
  credential?: string;
}

interface GsiApi {
  accounts: {
    id: {
      initialize: (cfg: {
        client_id: string;
        callback: (r: GsiCredentialResponse) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
        context?: 'signin' | 'signup' | 'use';
        ux_mode?: 'popup' | 'redirect';
      }) => void;
      renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
      disableAutoSelect: () => void;
    };
  };
}

declare global {
  interface Window {
    google?: GsiApi;
  }
}

let loading: Promise<GsiApi> | null = null;

export function loadGoogleIdentity(): Promise<GsiApi> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (loading) return loading;
  loading = new Promise<GsiApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => (window.google?.accounts?.id ? resolve(window.google) : reject(new Error('gsi missing')));
    script.onerror = () => {
      loading = null;
      reject(new Error('gsi failed to load'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

let initializedFor: string | null = null;
let activeCallback: ((credential: string) => void) | null = null;

/** Renders Google's official sign-in button into `el`; `onCredential` gets the ID token. */
export async function renderGoogleButton(
  el: HTMLElement,
  clientId: string,
  onCredential: (credential: string) => void
): Promise<void> {
  const gsi = await loadGoogleIdentity();
  // GSI keeps one global config: initialize once, and route the credential to the latest button.
  activeCallback = onCredential;
  if (initializedFor !== clientId) {
    initializedFor = clientId;
    gsi.accounts.id.initialize({
      client_id: clientId,
      callback: (r) => {
        if (r.credential) activeCallback?.(r.credential);
      },
      auto_select: false,
      cancel_on_tap_outside: true,
      context: 'signin',
      ux_mode: 'popup',
    });
  }
  el.innerHTML = '';
  gsi.accounts.id.renderButton(el, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    shape: 'pill',
    text: 'signin_with',
    locale: 'vi',
    width: Math.max(200, Math.min(320, el.clientWidth || 280)),
  });
}

export function disableGoogleAutoSelect(): void {
  if (typeof window !== 'undefined') window.google?.accounts?.id?.disableAutoSelect();
}
