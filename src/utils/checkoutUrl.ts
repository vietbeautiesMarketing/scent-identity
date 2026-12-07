import { ZODIAC_COLLECTION_URL } from '../data/zodiacCollection';

const envStoreUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_CHECKOUT_BASE_URL as string | undefined)
    : undefined;

export const OFFICIAL_STORE_URL = envStoreUrl?.trim() || ZODIAC_COLLECTION_URL;
export const OFFICIAL_AUTO_COUPON_PARAM = 'coupon';

export interface OfficialCheckoutUrlOptions {
  campaign: string;
  content?: string;
  voucherCode?: string;
  discountPercent?: 20 | 50;
  scentName?: string;
  baseUrl?: string;
}

/** Builds the official VietBeauties / Miyako Home checkout URL with standardized UTM tracking params. */
export function buildOfficialCheckoutUrl(options: OfficialCheckoutUrlOptions): string {
  const url = new URL(options.baseUrl?.trim() || OFFICIAL_STORE_URL);
  url.searchParams.set('utm_source', 'miyako_scent_studio');
  url.searchParams.set('utm_medium', 'web3d_game');
  url.searchParams.set('utm_campaign', options.campaign);
  url.searchParams.set('utm_content', options.content || 'miyako_studio');

  if (options.discountPercent) {
    url.searchParams.set('utm_term', `voucher_${options.discountPercent}`);
  }
  if (options.voucherCode) {
    url.searchParams.set('coupon', options.voucherCode);
  }
  if (options.scentName?.trim()) {
    url.searchParams.set('scent', options.scentName.trim().slice(0, 64));
  }

  return url.toString();
}
