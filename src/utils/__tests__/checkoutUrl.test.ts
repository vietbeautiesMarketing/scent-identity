import { describe, expect, it } from 'vitest';
import { ZODIAC_PRODUCT_MAP } from '../../data/zodiacCollection';
import { buildOfficialCheckoutUrl, OFFICIAL_AUTO_COUPON_PARAM } from '../checkoutUrl';

describe('Official Web Checkout UTM Builder', () => {
  it('links to the matched Zodiac product page with UTM params, coupon, and scent name', () => {
    const productUrl = ZODIAC_PRODUCT_MAP.aries.sourceUrl;
    const raw = buildOfficialCheckoutUrl({
      campaign: 'craft_voucher_reward',
      content: 'taurus',
      voucherCode: 'miyako50',
      voucherTerm: 'voucher_50pct',
      scentName: 'Nắng Đầu Ngày',
      baseUrl: productUrl,
    });

    const parsed = new URL(raw);
    expect(raw.startsWith(productUrl)).toBe(true);
    expect(parsed.searchParams.get('utm_source')).toBe('miyako_scent_studio');
    expect(parsed.searchParams.get('utm_medium')).toBe('web3d_game');
    expect(parsed.searchParams.get('utm_campaign')).toBe('craft_voucher_reward');
    expect(parsed.searchParams.get('utm_content')).toBe('taurus');
    expect(parsed.searchParams.get('utm_term')).toBe('voucher_50pct');
    expect(parsed.searchParams.get(OFFICIAL_AUTO_COUPON_PARAM)).toBe('miyako50');
    expect(parsed.searchParams.get('scent')).toBe('Nắng Đầu Ngày');
  });

  it('omits coupon and utm_term when no voucher is claimed yet', () => {
    const raw = buildOfficialCheckoutUrl({
      campaign: 'zodiac_reveal',
      content: 'pisces',
    });
    const parsed = new URL(raw);
    expect(parsed.searchParams.get('utm_source')).toBe('miyako_scent_studio');
    expect(parsed.searchParams.get('utm_campaign')).toBe('zodiac_reveal');
    expect(parsed.searchParams.get('coupon')).toBeNull();
    expect(parsed.searchParams.get('utm_term')).toBeNull();
  });
});
