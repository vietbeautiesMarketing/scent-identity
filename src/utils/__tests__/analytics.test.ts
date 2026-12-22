import { afterEach, describe, expect, it, vi } from 'vitest';
import { initAnalytics, trackEvent } from '../analytics';

const originalWindow = globalThis.window;

afterEach(() => {
  if (originalWindow === undefined) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete (globalThis as { window?: unknown }).window;
  } else {
    globalThis.window = originalWindow;
  }
});

describe('analytics trackEvent', () => {
  it('is a safe no-op when window is undefined', () => {
    delete (globalThis as { window?: unknown }).window;
    expect(() =>
      trackEvent('outbound_checkout_click', { campaign: 'test' })
    ).not.toThrow();
  });

  it('forwards events to GA4, TikTok Pixel, and Meta Pixel and strips undefined params', () => {
    const gtag = vi.fn();
    const ttqTrack = vi.fn();
    const fbq = vi.fn();

    globalThis.window = {
      gtag,
      ttq: { track: ttqTrack },
      fbq,
    } as unknown as Window & typeof globalThis;

    trackEvent('outbound_checkout_click', {
      campaign: 'craft_voucher_reward',
      zodiac: 'aries',
      voucher_code: undefined,
    });

    expect(gtag).toHaveBeenCalledWith('event', 'outbound_checkout_click', {
      campaign: 'craft_voucher_reward',
      zodiac: 'aries',
    });
    expect(ttqTrack).toHaveBeenCalledWith('ClickButton', {
      campaign: 'craft_voucher_reward',
      zodiac: 'aries',
    });
    expect(fbq).toHaveBeenCalledWith('track', 'InitiateCheckout', {
      campaign: 'craft_voucher_reward',
      zodiac: 'aries',
    });

    trackEvent('voucher_claimed', { voucher_id: 'v50', zodiac: 'leo' });
    expect(ttqTrack).toHaveBeenCalledWith('AddToWishlist', {
      voucher_id: 'v50',
      zodiac: 'leo',
    });
    expect(fbq).toHaveBeenCalledWith('trackCustom', 'VoucherClaimed', {
      voucher_id: 'v50',
      zodiac: 'leo',
    });

    trackEvent('scent_crafted', { zodiac: 'pisces' });
    expect(ttqTrack).toHaveBeenCalledWith('CompleteRegistration', {
      zodiac: 'pisces',
    });
    expect(fbq).toHaveBeenCalledWith('trackCustom', 'ScentCrafted', {
      zodiac: 'pisces',
    });
  });

  function stubBrowser() {
    const scripts: string[] = [];
    globalThis.window = {} as unknown as Window & typeof globalThis;
    vi.stubGlobal('document', {
      getElementById: () => null,
      createElement: () => ({}),
      getElementsByTagName: () => [],
      head: { appendChild: (el: { src: string }) => scripts.push(el.src) },
    });
    return scripts;
  }

  it('queues GA4 commands as real arguments objects (gtag.js ignores arrays)', () => {
    stubBrowser();
    initAnalytics({ ga4MeasurementId: 'G-ABC123XYZ' });
    const layer = globalThis.window.dataLayer!;
    expect(layer).toHaveLength(2);
    for (const cmd of layer) expect(Object.prototype.toString.call(cmd)).toBe('[object Arguments]');
    vi.unstubAllGlobals();
  });

  it('does not load pixels for placeholder ids', () => {
    const scripts = stubBrowser();
    initAnalytics({ ga4MeasurementId: '0', tiktokPixelId: '0', metaPixelId: '0' });
    expect(scripts).toEqual([]);
    vi.unstubAllGlobals();
  });
});
