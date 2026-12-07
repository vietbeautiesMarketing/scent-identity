export type VoucherDiscountPercent = 20 | 50;

export interface VoucherOffer {
  id: string;
  code: string;
  discountPercent: VoucherDiscountPercent;
  titleVi: string;
  subtitleVi: string;
  minOrderVi: string;
  expiryLabelVi: string;
  accentTheme: 'amber' | 'rose';
}

const VOUCHER_20_TEMPLATES: Array<Omit<VoucherOffer, 'id' | 'code'>> = [
  {
    discountPercent: 20,
    titleVi: 'Ưu đãi Trải Nghiệm Studio',
    subtitleVi: 'Áp dụng cho bình khuếch tán 100ml – 300ml tại web chính',
    minOrderVi: 'Đơn từ 280.000 ₫',
    expiryLabelVi: 'HSD 14 ngày',
    accentTheme: 'amber',
  },
  {
    discountPercent: 20,
    titleVi: 'Quà Tặng Nghệ Nhân Mới',
    subtitleVi: 'Giảm 20% khi đặt BST 12 Cung Hoàng Đạo Miyako',
    minOrderVi: 'Mọi dung tích',
    expiryLabelVi: 'HSD 14 ngày',
    accentTheme: 'amber',
  },
  {
    discountPercent: 20,
    titleVi: 'Combo Thư Thái Phòng Ngủ',
    subtitleVi: 'Áp dụng cho tinh dầu khuếch tán & que mây tự nhiên',
    minOrderVi: 'Đơn từ 350.000 ₫',
    expiryLabelVi: 'HSD 30 ngày',
    accentTheme: 'amber',
  },
  {
    discountPercent: 20,
    titleVi: 'Tri Ân Khách Ghé Studio',
    subtitleVi: 'Giảm trực tiếp 20% trên tổng hóa đơn thanh toán online',
    minOrderVi: 'Không giới hạn mẫu',
    expiryLabelVi: 'HSD 30 ngày',
    accentTheme: 'amber',
  },
];

const VOUCHER_50_TEMPLATES: Array<Omit<VoucherOffer, 'id' | 'code'>> = [
  {
    discountPercent: 50,
    titleVi: 'Siêu Ưu Đãi Độc Bản Miyako',
    subtitleVi: 'Giảm ngay 50% (tối đa 250.000 ₫) cho đơn đặt mùi hương vừa pha',
    minOrderVi: 'Đơn từ 490.000 ₫',
    expiryLabelVi: 'HSD 7 ngày',
    accentTheme: 'rose',
  },
  {
    discountPercent: 50,
    titleVi: 'Voucher Vàng • Nửa Giá',
    subtitleVi: 'Ưu đãi đặc biệt 50% cho bộ bình khuếch tán 12 Cung chính hãng',
    minOrderVi: 'Đơn từ 450.000 ₫',
    expiryLabelVi: 'HSD 7 ngày',
    accentTheme: 'rose',
  },
];

export const OFFICIAL_VOUCHER_CODE_20 = 'miyako20';
export const OFFICIAL_VOUCHER_CODE_50 = 'miyako50';

/** Generates 6 reward voucher cards containing exclusively 20% and 50% discounts (4x 20% + 2x 50%), shuffled. */
export function generateVoucherDeck(): VoucherOffer[] {
  const raw: VoucherOffer[] = [
    ...VOUCHER_20_TEMPLATES.map((tpl, idx) => ({
      ...tpl,
      id: `voucher_20_${idx + 1}`,
      code: OFFICIAL_VOUCHER_CODE_20,
    })),
    ...VOUCHER_50_TEMPLATES.map((tpl, idx) => ({
      ...tpl,
      id: `voucher_50_${idx + 1}`,
      code: OFFICIAL_VOUCHER_CODE_50,
    })),
  ];

  // Fisher-Yates shuffle so 20% and 50% gift cards appear in randomized positions
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = raw[i];
    raw[i] = raw[j];
    raw[j] = tmp;
  }

  return raw;
}
