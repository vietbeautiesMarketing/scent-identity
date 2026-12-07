import { ZodiacId } from './zodiacCollection';

export type VoucherRewardKind = 'percent_50' | 'amount_20k' | 'amount_50k';

export const DIRECT_50_ZODIAC_IDS: readonly ZodiacId[] = [
  'taurus',
  'scorpio',
  'capricorn',
] as const;

export const OFFICIAL_VOUCHER_CODE_50_PERCENT = 'miyako50';
export const OFFICIAL_VOUCHER_CODE_20K = 'miyako20k';
export const OFFICIAL_VOUCHER_CODE_50K = 'miyako50k';

export function isDirect50Zodiac(zodiacId: ZodiacId): boolean {
  return DIRECT_50_ZODIAC_IDS.includes(zodiacId);
}

export interface VoucherOffer {
  id: string;
  code: string;
  rewardKind: VoucherRewardKind;
  badgeLabelVi: string;
  shortValueVi: string;
  utmTerm: string;
  titleVi: string;
  subtitleVi: string;
  minOrderVi: string;
  expiryLabelVi: string;
  accentTheme: 'amber' | 'rose';
}

export function createDirect50Voucher(zodiacNameVi: string): VoucherOffer {
  return {
    id: `direct_50_${zodiacNameVi}`,
    code: OFFICIAL_VOUCHER_CODE_50_PERCENT,
    rewardKind: 'percent_50',
    badgeLabelVi: 'GIẢM 50%',
    shortValueVi: '-50%',
    utmTerm: 'voucher_50pct',
    titleVi: `Ưu Đãi Đặc Biệt Cung ${zodiacNameVi}`,
    subtitleVi: 'Giảm thẳng 50% khi đặt phiên bản 20ml & 50ml tại web chính VietBeauties.',
    minOrderVi: 'Áp dụng bản 20ml & 50ml',
    expiryLabelVi: 'Ưu đãi thẳng',
    accentTheme: 'rose',
  };
}

const VOUCHER_20K_TEMPLATES: Array<Omit<VoucherOffer, 'id' | 'code'>> = [
  {
    rewardKind: 'amount_20k',
    badgeLabelVi: 'GIẢM 20.000₫',
    shortValueVi: '-20K',
    utmTerm: 'voucher_20k',
    titleVi: 'Ưu Đãi Trải Nghiệm Studio',
    subtitleVi: 'Giảm trực tiếp 20.000₫ cho đơn bình khuếch tán tại web chính.',
    minOrderVi: 'Áp dụng đơn online',
    expiryLabelVi: 'HSD 14 ngày',
    accentTheme: 'amber',
  },
  {
    rewardKind: 'amount_20k',
    badgeLabelVi: 'GIẢM 20.000₫',
    shortValueVi: '-20K',
    utmTerm: 'voucher_20k',
    titleVi: 'Quà Tặng Nghệ Nhân Mới',
    subtitleVi: 'Giảm ngay 20.000₫ khi đặt BST 12 Cung Hoàng Đạo Miyako.',
    minOrderVi: 'Mọi dung tích',
    expiryLabelVi: 'HSD 14 ngày',
    accentTheme: 'amber',
  },
  {
    rewardKind: 'amount_20k',
    badgeLabelVi: 'GIẢM 20.000₫',
    shortValueVi: '-20K',
    utmTerm: 'voucher_20k',
    titleVi: 'Combo Thư Thái Phòng Ngủ',
    subtitleVi: 'Giảm 20.000₫ cho tinh dầu khuếch tán & que mây tự nhiên.',
    minOrderVi: 'Mọi dung tích',
    expiryLabelVi: 'HSD 30 ngày',
    accentTheme: 'amber',
  },
  {
    rewardKind: 'amount_20k',
    badgeLabelVi: 'GIẢM 20.000₫',
    shortValueVi: '-20K',
    utmTerm: 'voucher_20k',
    titleVi: 'Tri Ân Khách Ghé Studio',
    subtitleVi: 'Trừ ngay 20.000₫ trên hóa đơn thanh toán online tại web chính.',
    minOrderVi: 'Không giới hạn mẫu',
    expiryLabelVi: 'HSD 30 ngày',
    accentTheme: 'amber',
  },
];

const VOUCHER_50K_TEMPLATES: Array<Omit<VoucherOffer, 'id' | 'code'>> = [
  {
    rewardKind: 'amount_50k',
    badgeLabelVi: 'GIẢM 50.000₫',
    shortValueVi: '-50K',
    utmTerm: 'voucher_50k',
    titleVi: 'Siêu Ưu Đãi Độc Bản Miyako',
    subtitleVi: 'Giảm ngay 50.000₫ cho đơn đặt mùi hương khuếch tán vừa pha.',
    minOrderVi: 'Áp dụng đơn online',
    expiryLabelVi: 'HSD 7 ngày',
    accentTheme: 'rose',
  },
  {
    rewardKind: 'amount_50k',
    badgeLabelVi: 'GIẢM 50.000₫',
    shortValueVi: '-50K',
    utmTerm: 'voucher_50k',
    titleVi: 'Voucher Vàng • May Mắn',
    subtitleVi: 'Giảm trực tiếp 50.000₫ cho bộ bình khuếch tán 12 Cung chính hãng.',
    minOrderVi: 'Áp dụng đơn online',
    expiryLabelVi: 'HSD 7 ngày',
    accentTheme: 'rose',
  },
];

/** Generates 6 mystery voucher cards containing 20.000₫ (miyako20k) and 50.000₫ (miyako50k) rewards (4x 20K + 2x 50K), shuffled. */
export function generateVoucherDeck(): VoucherOffer[] {
  const raw: VoucherOffer[] = [
    ...VOUCHER_20K_TEMPLATES.map((tpl, idx) => ({
      ...tpl,
      id: `voucher_20k_${idx + 1}`,
      code: OFFICIAL_VOUCHER_CODE_20K,
    })),
    ...VOUCHER_50K_TEMPLATES.map((tpl, idx) => ({
      ...tpl,
      id: `voucher_50k_${idx + 1}`,
      code: OFFICIAL_VOUCHER_CODE_50K,
    })),
  ];

  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = raw[i];
    raw[i] = raw[j];
    raw[j] = tmp;
  }

  return raw;
}
