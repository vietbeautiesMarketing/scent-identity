import { beforeEach, describe, expect, it } from 'vitest';
import {
  generateVoucherDeck,
  OFFICIAL_VOUCHER_CODE_20,
  OFFICIAL_VOUCHER_CODE_50,
} from '../vouchers';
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

  it('generates 6 voucher cards using official miyako20 and miyako50 codes', () => {
    const deck = generateVoucherDeck();
    expect(deck).toHaveLength(6);

    const cards20 = deck.filter((v) => v.discountPercent === 20);
    const cards50 = deck.filter((v) => v.discountPercent === 50);
    expect(cards20).toHaveLength(4);
    expect(cards50).toHaveLength(2);
    expect(cards20.every((v) => v.code === OFFICIAL_VOUCHER_CODE_20)).toBe(true);
    expect(cards50.every((v) => v.code === OFFICIAL_VOUCHER_CODE_50)).toBe(true);

    const ids = new Set(deck.map((v) => v.id));
    expect(ids.size).toBe(6);
  });

  it('requires at least 5 drops before completing craft and triggers 6-card voucher popup', () => {
    // Under 5 drops -> should not complete craft
    useWorkshopStore.getState().addNoteToTray('bergamot');
    useWorkshopStore.getState().pourDrop('bergamot', 3);
    useWorkshopStore.getState().completeDiffuserCreation();
    expect(useWorkshopStore.getState().isVoucherPopupOpen).toBe(false);
    expect(useWorkshopStore.getState().latestCreatedDiffuser).toBeNull();

    // Reach 5+ drops -> craft completes, exits bench, resets tray, opens voucher popup
    useWorkshopStore.getState().addNoteToTray('white_tea');
    useWorkshopStore.getState().pourDrop('white_tea', 3);
    useWorkshopStore.getState().completeDiffuserCreation();

    const st = useWorkshopStore.getState();
    expect(st.activeZone).toBe('roam');
    expect(st.drops).toEqual([]);
    expect(st.latestCreatedDiffuser).not.toBeNull();
    expect(st.isVoucherPopupOpen).toBe(true);
    expect(st.isIdentityModalOpen).toBe(false);
    expect(st.voucherDeck).toHaveLength(6);

    // Claiming a voucher sets claimedVoucher and transitioning opens ScentIdentityModal
    const picked = st.voucherDeck[0];
    st.claimVoucher(picked.id);
    expect(useWorkshopStore.getState().claimedVoucher?.code).toBe(picked.code);

    useWorkshopStore.getState().closeVoucherPopup(true);
    expect(useWorkshopStore.getState().isVoucherPopupOpen).toBe(false);
    expect(useWorkshopStore.getState().isIdentityModalOpen).toBe(true);
  });
});
