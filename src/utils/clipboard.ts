/** Copies text, falling back to a hidden field for in-app browsers without the clipboard API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      el.remove();
    }
  }
}

/** Zalo, Messenger, Instagram and TikTok open links in their own browser, where Google refuses sign-in. */
export function isInAppBrowser(ua: string): boolean {
  return /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|musical_ly|BytedanceWebview|TikTok|Line\//i.test(ua);
}
