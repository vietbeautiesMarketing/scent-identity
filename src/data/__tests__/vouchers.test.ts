import { beforeEach, describe, expect, it } from 'vitest';
import {
  DIRECT_50_ZODIAC_IDS,
  generateVoucherDeck,
  isDirect50Zodiac,
  OFFICIAL_VOUCHER_CODE_20K,
  OFFICIAL_VOUCHER_CODE_50K,
  OFFICIAL_VOUCHER_CODE_50_PERCENT,
} from '../vouchers';
import { ZODIAC_PRODUCT_MAP } from '../zodiacCollection';
import { useWorkshopStore } from '../../store/useWorkshopStore';

describe('Miyako Voucher Reward System', () => {
  beforeEach(() => {
    useWorkshopStore.setState({
      drops: [],
      activeZone: 'bench',
      isVoucherPopupOpen: false,
      isIdentityModalOpen: false,
      voucherDeck: [],
      claimedVoucher: null,
      latestCreatedDiffuser: null,
    });
  });

  it('generates 6 mystery cards using official miyako20k and miyako50k codes', () => {
    const deck = generateVoucherDeck();
    expect(deck).toHaveLength(6);

    const cards20k = deck.filter((v) => v.rewardKind === 'amount_20k');
    const cards50k = deck.filter((v) => v.rewardKind === 'amount_50k');
    expect(cards20k).toHaveLength(4);
    expect(cards50k).toHaveLength(2);
    expect(cards20k.every((v) => v.code === OFFICIAL_VOUCHER_CODE_20K)).toBe(true);
    expect(cards50k.every((v) => v.code === OFFICIAL_VOUCHER_CODE_50K)).toBe(true);

    const ids = new Set(deck.map((v) => v.id));
    expect(ids.size).toBe(6);

    expect(DIRECT_50_ZODIAC_IDS).toEqual(['taurus', 'scorpio', 'capricorn']);
    expect(isDirect50Zodiac('taurus')).toBe(true);
    expect(isDirect50Zodiac('scorpio')).toBe(true);
    expect(isDirect50Zodiac('capricorn')).toBe(true);
    expect(isDirect50Zodiac('aquarius')).toBe(false);
  });

  it('requires 5+ drops and opens 6 mystery 20K/50K boxes for standard Zodiac blends', () => {
    // Under 5 drops -> should not complete craft
    useWorkshopStore.getState().addNoteToTray('ozonic_breeze');
    useWorkshopStore.getState().pourDrop('ozonic_breeze', 3);
    useWorkshopStore.getState().completeDiffuserCreation();
    expect(useWorkshopStore.getState().isVoucherPopupOpen).toBe(false);
    expect(useWorkshopStore.getState().latestCreatedDiffuser).toBeNull();

    // Reach 5+ drops matching Aquarius (not in direct-50% group)
    useWorkshopStore.getState().addNoteToTray('ocean_algae');
    useWorkshopStore.getState().pourDrop('ocean_algae', 3);
    useWorkshopStore.getState().completeDiffuserCreation();

    const st = useWorkshopStore.getState();
    expect(st.activeZone).toBe('roam');
    expect(st.drops).toEqual([]);
    expect(st.latestCreatedDiffuser).not.toBeNull();
    expect(st.isVoucherPopupOpen).toBe(true);
    expect(st.isIdentityModalOpen).toBe(false);
    expect(st.voucherDeck).toHaveLength(6);
    expect(st.claimedVoucher).toBeNull();

    const picked = st.voucherDeck[0];
    st.claimVoucher(picked.id);
    expect(useWorkshopStore.getState().claimedVoucher?.code).toBe(picked.code);

    useWorkshopStore.getState().closeVoucherPopup(true);
    expect(useWorkshopStore.getState().isVoucherPopupOpen).toBe(false);
    expect(useWorkshopStore.getState().isIdentityModalOpen).toBe(true);
  });

  it('grants direct 50% (miyako50 for 20ml & 50ml) without mystery boxes for Kim Ngưu, Bọ Cạp, Ma Kết', () => {
    for (const drop of ZODIAC_PRODUCT_MAP.taurus.studioDrops) {
      useWorkshopStore.getState().addNoteToTray(drop.noteId);
      useWorkshopStore.getState().pourDrop(drop.noteId, drop.drops);
    }
    useWorkshopStore.getState().completeDiffuserCreation();

    const st = useWorkshopStore.getState();
    expect(st.isVoucherPopupOpen).toBe(true);
    expect(st.voucherDeck).toEqual([]);
    expect(st.claimedVoucher).not.toBeNull();
    expect(st.claimedVoucher?.code).toBe(OFFICIAL_VOUCHER_CODE_50_PERCENT);
    expect(st.claimedVoucher?.rewardKind).toBe('percent_50');
    expect(st.claimedVoucher?.subtitleVi).toContain('20ml & 50ml');
  });
});
