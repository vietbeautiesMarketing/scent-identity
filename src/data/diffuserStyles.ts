import { CollarStyle, ReedStyle } from '../types/fragrance';

export interface StyleOption<T extends string> {
  id: T;
  labelVi: string;
  /** Swatch colour for pickers (matches the 3D material colour). */
  swatchHex: string;
}

export const COLLAR_STYLE_OPTIONS: StyleOption<CollarStyle>[] = [
  { id: 'champagne_gold', labelVi: 'Vàng Champagne', swatchHex: '#E8C987' },
  { id: 'oak', labelVi: 'Gỗ Sồi', swatchHex: '#D6B08C' },
  { id: 'matte_silver', labelVi: 'Bạc Mờ', swatchHex: '#CBD5E1' },
  { id: 'pastel_clay', labelVi: 'Gốm Pastel', swatchHex: '#F3D5DE' },
  { id: 'rose_gold', labelVi: 'Vàng Hồng', swatchHex: '#E8A792' },
  { id: 'jade_celadon', labelVi: 'Ngọc Bích', swatchHex: '#8FC9AE' },
  { id: 'midnight_lacquer', labelVi: 'Sơn Mài Đêm', swatchHex: '#1E2A4A' },
  { id: 'pearl', labelVi: 'Ngọc Trai', swatchHex: '#F1ECE4' },
  { id: 'copper_patina', labelVi: 'Đồng Rêu', swatchHex: '#5FA294' },
  { id: 'obsidian_gold', labelVi: 'Hắc Kim', swatchHex: '#2A2320' },
  { id: 'zodiac_gold', labelVi: 'Vàng Hoàng Đạo', swatchHex: '#F2B632' },
  { id: 'lucky_red', labelVi: 'Son Đỏ Cát Tường', swatchHex: '#C81E1E' },
];

export const REED_STYLE_OPTIONS: StyleOption<ReedStyle>[] = [
  { id: 'natural_rattan', labelVi: 'Que mây tự nhiên', swatchHex: '#D7B384' },
  { id: 'black_fiber', labelVi: 'Que sợi đen', swatchHex: '#262335' },
  { id: 'wavy_art', labelVi: 'Que uốn nghệ thuật', swatchHex: '#E3C39D' },
  { id: 'gilded', labelVi: 'Que nhũ vàng', swatchHex: '#D4A84B' },
  { id: 'lavender', labelVi: 'Que tím oải hương', swatchHex: '#A58BC9' },
  { id: 'rosewood', labelVi: 'Que gỗ hồng', swatchHex: '#9E5A4C' },
  { id: 'starlight', labelVi: 'Que Ánh Sao', swatchHex: '#B9C8F5' },
  { id: 'peach_blossom', labelVi: 'Que Đào Phai', swatchHex: '#F4A6BC' },
];

export const REED_STYLE_LABELS = Object.fromEntries(
  REED_STYLE_OPTIONS.map((o) => [o.id, o.labelVi])
) as Record<ReedStyle, string>;
