export type Gender = 'm' | 'f';

export interface Place {
  name: string;
  lat: number;
  lon: number;
  /** IANA-зона, если известна (например, Europe/Moscow) */
  tz?: string;
  /** Смещение от UTC в часах на момент рождения (с учётом летнего времени) */
  utcOffset: number;
}

export interface BirthData {
  lastName: string;
  firstName: string;
  middleName: string;
  gender: Gender;
  date: { y: number; m: number; d: number };
  /** null — время рождения неизвестно */
  time: { h: number; min: number } | null;
  place: Place;
}

export type WesternElement = 'fire' | 'earth' | 'air' | 'water';
export type ChineseElement = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

/** Оси «радара качеств», общие для всех систем */
export type Quality =
  | 'leadership'
  | 'intellect'
  | 'empathy'
  | 'intuition'
  | 'creativity'
  | 'practicality'
  | 'freedom'
  | 'harmony';

export type QualityVector = Partial<Record<Quality, number>>;

export type SystemKey =
  | 'astrology'
  | 'numerology'
  | 'matrix'
  | 'chinese'
  | 'bazi'
  | 'fengshui'
  | 'kabbalah'
  | 'humandesign'
  | 'vedic'
  | 'tzolkin'
  | 'ninestar'
  | 'loshu';
