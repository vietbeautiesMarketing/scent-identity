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
];

export const REED_STYLE_OPTIONS: StyleOption<ReedStyle>[] = [
  { id: 'natural_rattan', labelVi: 'Que mây tự nhiên', swatchHex: '#D7B384' },
  { id: 'black_fiber', labelVi: 'Que sợi đen', swatchHex: '#262335' },
  { id: 'wavy_art', labelVi: 'Que uốn nghệ thuật', swatchHex: '#E3C39D' },
  { id: 'gilded', labelVi: 'Que nhũ vàng', swatchHex: '#D4A84B' },
];

export const REED_STYLE_LABELS = Object.fromEntries(
  REED_STYLE_OPTIONS.map((o) => [o.id, o.labelVi])
) as Record<ReedStyle, string>;
