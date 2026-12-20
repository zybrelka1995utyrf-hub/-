import type { BirthData } from './types';
import { planetLongitude, type AstroResult } from './astro';
import { birthUtc, norm360 } from './util';
import { DASHA_ORDER, DASHA_YEARS, EXALT, GRAHA_INFO, GRAHAS, OWN, RASHIS, type Graha } from './data/vedic';

const NAK = 360 / 27;
const YEAR_MS = 365.25 * 86400_000;

/** Аянамша Лахири (градусы) на момент t */
export function lahiri(t: Date): number {
  const T = (t.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 86400_000);
  return 23.85709 + (5028.796195 * T + 1.1054348 * T * T) / 3600;
}

export const nakshatraOf = (sidLon: number) => Math.floor(norm360(sidLon) / NAK);
export const padaOf = (sidLon: number) => Math.floor((norm360(sidLon) % NAK) / (NAK / 4)) + 1;
export const navamsaOf = (sidLon: number) => Math.floor(norm360(sidLon) / (30 / 9)) % 12;

export type Dignity = 'exalted' | 'debilitated' | 'own' | null;
export function dignityOf(g: Graha, sign: number): Dignity {
  const ex = EXALT[g];
  if (ex === sign) return 'exalted';
  if (ex != null && (ex + 6) % 12 === sign) return 'debilitated';
  if (OWN[g]?.includes(sign)) return 'own';
  return null;
}

export interface VedicPlanet {
  key: Graha;
  lon: number;
  sign: number;
  deg: number;
  nakshatra: number;
  pada: number;
  house: number | null;
  navamsa: number;
  vargottama: boolean;
  dignity: Dignity;
  retro: boolean;
}

export interface DashaPeriod {
  lord: Graha;
  start: Date;
  end: Date;
}
export interface MahaDasha extends DashaPeriod {
  antar: DashaPeriod[];
}

export interface FoundYoga {
  key: string;
  detail: string;
  cancelled?: string;
}

export interface VedicResult {
  timeKnown: boolean;
  ayanamsa: number;
  lagna: number | null;
  lagnaSign: number | null;
  lagnaNakshatra: number | null;
  navamsaLagna: number | null;
  planets: VedicPlanet[];
  moonNakshatra: number;
  moonPada: number;
  dashas: MahaDasha[];
  yogas: FoundYoga[];
  mangalDosha: { present: boolean; from: 'lagna' | 'moon'; house: number; cancelled: string | null };
}

export const vp = (r: VedicResult, g: Graha) => r.planets.find((p) => p.key === g)!;
const houseFrom = (sign: number, from: number) => ((sign - from + 12) % 12) + 1;

export function vimshottari(moonSid: number, birth: Date): MahaDasha[] {
  const n = nakshatraOf(moonSid);
  const frac = (norm360(moonSid) % NAK) / NAK;
  const first = n % 9;
  let start = new Date(birth.getTime() - frac * DASHA_YEARS[DASHA_ORDER[first]] * YEAR_MS);
  const out: MahaDasha[] = [];
  for (let i = 0; i < 10; i++) {
    const lord = DASHA_ORDER[(first + i) % 9];
    const len = DASHA_YEARS[lord] * YEAR_MS;
    const end = new Date(start.getTime() + len);
    const antar: DashaPeriod[] = [];
    let s = start;
    const li = DASHA_ORDER.indexOf(lord);
    for (let k = 0; k < 9; k++) {
      const al = DASHA_ORDER[(li + k) % 9];
      const e = new Date(s.getTime() + (len * DASHA_YEARS[al]) / 120);
      antar.push({ lord: al, start: s, end: e });
      s = e;
    }
    out.push({ lord, start, end, antar });
    start = end;
  }
  return out;
}

export function dashaAt(dashas: MahaDasha[], t: Date): { maha: MahaDasha; antar: DashaPeriod } | null {
  const maha = dashas.find((d) => t >= d.start && t < d.end);
  if (!maha) return null;
  return { maha, antar: maha.antar.find((a) => t >= a.start && t < a.end)! };
}

export function computeVedic(b: BirthData, astro: AstroResult): VedicResult {
  const utc = birthUtc(b);
  const ay = lahiri(utc);
  const sid = (lon: number) => norm360(lon - ay);
  const lagna = astro.timeKnown && astro.asc != null ? sid(astro.asc) : null;
  const lagnaSign = lagna != null ? Math.floor(lagna / 30) : null;

  const tropical: Record<Graha, { lon: number; retro: boolean }> = {} as never;
  for (const g of GRAHAS) {
    if (g === 'rahu' || g === 'ketu') {
      const node = planetLongitude('node', utc);
      tropical[g] = { lon: g === 'rahu' ? node : norm360(node + 180), retro: true };
    } else {
      const p = astro.planets.find((x) => x.key === g)!;
      tropical[g] = { lon: p.lon, retro: p.retro };
    }
  }
  const planets: VedicPlanet[] = GRAHAS.map((g) => {
    const lon = sid(tropical[g].lon);
    const sign = Math.floor(lon / 30);
    const nav = navamsaOf(lon);
    return {
      key: g,
      lon,
      sign,
      deg: lon % 30,
      nakshatra: nakshatraOf(lon),
      pada: padaOf(lon),
      house: lagnaSign != null ? houseFrom(sign, lagnaSign) : null,
      navamsa: nav,
      vargottama: nav === sign,
      dignity: dignityOf(g, sign),
      retro: tropical[g].retro,
    };
  });
  const P = (g: Graha) => planets.find((p) => p.key === g)!;
  const moon = P('moon');

  // ---------- Йоги ----------
  const yogas: FoundYoga[] = [];
  const kendraFromMoon = (g: Graha) => [1, 4, 7, 10].includes(houseFrom(P(g).sign, moon.sign));
  if (kendraFromMoon('jupiter')) yogas.push({ key: 'gajakesari', detail: `Юпитер в ${houseFrom(P('jupiter').sign, moon.sign)}-м доме от Луны` });
  if (P('sun').sign === P('mercury').sign) yogas.push({ key: 'budhaditya', detail: `Солнце и Меркурий в знаке ${RASHIS[P('sun').sign].name}` });
  const mm = houseFrom(P('mars').sign, moon.sign);
  if (mm === 1 || mm === 7) yogas.push({ key: 'chandramangala', detail: mm === 1 ? 'Луна и Марс в одном знаке' : 'Луна и Марс напротив друг друга' });

  if (lagnaSign != null) {
    const MP: [Graha, string][] = [['mars', 'ruchaka'], ['mercury', 'bhadra'], ['jupiter', 'hamsa'], ['venus', 'malavya'], ['saturn', 'shasha']];
    for (const [g, key] of MP) {
      const p = P(g);
      if ((p.dignity === 'own' || p.dignity === 'exalted') && [1, 4, 7, 10].includes(p.house!)) {
        yogas.push({ key, detail: `${p.dignity === 'own' ? 'свой знак' : 'экзальтация'}, ${p.house}-й дом` });
      }
    }
    const lordOf = (h: number) => RASHIS[(lagnaSign + h - 1) % 12].lord;
    const kendraLords = new Set([1, 4, 7, 10].map(lordOf));
    const trikonaLords = new Set([1, 5, 9].map(lordOf));
    // Йогакарака: одна планета управляет кендрой (не 1-й) и триконой (не 1-й)
    for (const g of GRAHAS.slice(0, 7)) {
      const k = [4, 7, 10].some((h) => lordOf(h) === g);
      const t = [5, 9].some((h) => lordOf(h) === g);
      if (k && t) yogas.push({ key: 'yogakaraka', detail: `${GRAHA_INFO[g].west} управляет кендрой и триконой` });
    }
    const pairs: string[] = [];
    for (const a of kendraLords) {
      for (const c of trikonaLords) {
        if (a === c) continue;
        if (P(a).sign === P(c).sign) {
          const key = [a, c].sort().join('-');
          if (!pairs.includes(key)) pairs.push(key);
        }
      }
    }
    if (pairs.length) yogas.push({ key: 'raja', detail: pairs.map((k) => k.split('-').map((g) => GRAHA_INFO[g as Graha].west).join(' + ')).join('; ') });
    const dusthana = [6, 8, 12];
    const vip = dusthana.filter((h) => dusthana.includes(P(lordOf(h)).house!));
    if (vip.length) yogas.push({ key: 'viparita', detail: vip.map((h) => `управитель ${h}-го дома в ${P(lordOf(h)).house}-м`).join('; ') });
  }

  const real: Graha[] = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const near = real.filter((g) => [2, 12, 1].includes(houseFrom(P(g).sign, moon.sign)));
  if (near.length === 0) {
    const kendra = real.filter((g) => [4, 7, 10].includes(houseFrom(P(g).sign, moon.sign)));
    yogas.push({
      key: 'kemadruma',
      detail: 'во 2-м и 12-м от Луны нет планет',
      cancelled: kendra.length ? 'Отменяется: планеты в кендре от Луны поддерживают её.' : undefined,
    });
  }

  // ---------- Мангал-доша ----------
  const from: 'lagna' | 'moon' = lagnaSign != null ? 'lagna' : 'moon';
  const mh = houseFrom(P('mars').sign, from === 'lagna' ? lagnaSign! : moon.sign);
  const present = [1, 2, 4, 7, 8, 12].includes(mh);
  let cancelled: string | null = null;
  if (present) {
    const mars = P('mars');
    const jupAsp = [5, 7, 9].includes(houseFrom(mars.sign, P('jupiter').sign));
    if (mars.dignity === 'own' || mars.dignity === 'exalted') cancelled = 'Марс в своём знаке или экзальтации — доша ослаблена.';
    else if (mars.sign === P('jupiter').sign) cancelled = 'Марс в соединении с Юпитером — доша смягчена.';
    else if (jupAsp) cancelled = 'Юпитер аспектирует Марс — доша смягчена.';
    else if (mars.sign === moon.sign) cancelled = 'Марс с Луной — доша смягчена.';
  }

  return {
    timeKnown: lagna != null,
    ayanamsa: ay,
    lagna,
    lagnaSign,
    lagnaNakshatra: lagna != null ? nakshatraOf(lagna) : null,
    navamsaLagna: lagna != null ? navamsaOf(lagna) : null,
    planets,
    moonNakshatra: moon.nakshatra,
    moonPada: moon.pada,
    dashas: vimshottari(moon.lon, utc),
    yogas,
    mangalDosha: { present, from, house: mh, cancelled },
  };
}

/** Накшатра Луны на момент t */
export const moonNakshatraAt = (t: Date) => nakshatraOf(planetLongitude('moon', t) - lahiri(t));
