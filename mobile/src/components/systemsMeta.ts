import type { SystemKey } from '@/engine/types';

export const SYSTEM_ICONS: Record<SystemKey, string> = {
  astrology: '☉',
  numerology: '№',
  matrix: '✧',
  chinese: '龍',
  bazi: '柱',
  fengshui: '☯',
  kabbalah: '✡',
  humandesign: '◬',
  vedic: 'ॐ',
  tzolkin: '◈',
  ninestar: '✲',
  loshu: '▦',
};

export const SYSTEM_ORDER: SystemKey[] = ['astrology', 'numerology', 'matrix', 'chinese', 'bazi', 'fengshui', 'kabbalah', 'humandesign', 'vedic', 'tzolkin', 'ninestar', 'loshu'];
