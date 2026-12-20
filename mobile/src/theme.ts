import type { ChineseElement, WesternElement } from '@/engine/types';

export const C = {
  bg: '#0A0918',
  bg2: '#15112F',
  card: 'rgba(30, 25, 64, 0.78)',
  cardStrong: 'rgba(40, 33, 84, 0.92)',
  border: 'rgba(217, 182, 93, 0.22)',
  borderStrong: 'rgba(217, 182, 93, 0.5)',
  gold: '#D9B65D',
  goldLight: '#F2DC9E',
  text: '#EFE8D8',
  muted: '#ABA4C8',
  faint: '#6F6992',
  violet: '#9A7FF5',
  violetSoft: 'rgba(154, 127, 245, 0.18)',
  goldSoft: 'rgba(217, 182, 93, 0.14)',
  danger: '#E2768F',
  ok: '#7FCBA4',
};

export const ELEMENT_COLORS: Record<WesternElement, string> = {
  fire: '#E8785A',
  earth: '#C49A5C',
  air: '#93C1E8',
  water: '#6A8BEA',
};

export const CH_ELEMENT_COLORS: Record<ChineseElement, string> = {
  wood: '#78BE74',
  fire: '#E8785A',
  earth: '#C49A5C',
  metal: '#CFD3DE',
  water: '#6A8BEA',
};

export const F = {
  display: 'CormorantGaramond_600SemiBold',
  displayBold: 'CormorantGaramond_700Bold',
  displayItalic: 'CormorantGaramond_500Medium_Italic',
};

export const R = { card: 18, chip: 999, input: 12 };
