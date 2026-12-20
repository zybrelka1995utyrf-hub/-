import * as Astronomy from 'astronomy-engine';
import type { BirthData, WesternElement } from './types';
import {
  angleDiff,
  asinD,
  atan2D,
  birthUtc,
  cosD,
  norm360,
  sinD,
  tanD,
} from './util';
import { SIGNS } from './data/signs';

export type PlanetKey =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto'
  | 'node';

export const PLANET_KEYS: PlanetKey[] = [
  'sun',
  'moon',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
  'node',
];

const BODY: Record<Exclude<PlanetKey, 'node'>, Astronomy.Body> = {
  sun: Astronomy.Body.Sun,
  moon: Astronomy.Body.Moon,
  mercury: Astronomy.Body.Mercury,
  venus: Astronomy.Body.Venus,
  mars: Astronomy.Body.Mars,
  jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn,
  uranus: Astronomy.Body.Uranus,
  neptune: Astronomy.Body.Neptune,
  pluto: Astronomy.Body.Pluto,
};

/** Истинный (оскулирующий) лунный узел: направление пересечения орбиты Луны с эклиптикой */
function trueNode(date: Date): number {
  const t1 = Astronomy.MakeTime(date);
  const dt = 1 / 24; // сутки
  const t2 = t1.AddDays(dt);
  const e1 = Astronomy.Ecliptic(Astronomy.GeoMoon(t1)).vec;
  const e2 = Astronomy.Ecliptic(Astronomy.GeoMoon(t2)).vec;
  const v = { x: (e2.x - e1.x) / dt, y: (e2.y - e1.y) / dt, z: (e2.z - e1.z) / dt };
  // h = r × v
  const hx = e1.y * v.z - e1.z * v.y;
  const hy = e1.z * v.x - e1.x * v.z;
  return norm360(atan2D(hx, -hy));
}

/** Геоцентрическая эклиптическая долгота (истинная эклиптика даты) */
export function planetLongitude(key: PlanetKey, date: Date): number {
  if (key === 'node') return trueNode(date);
  const t = Astronomy.MakeTime(date);
  if (key === 'sun') return norm360(Astronomy.SunPosition(t).elon);
  if (key === 'moon') return norm360(Astronomy.EclipticGeoMoon(t).lon);
  const vec = Astronomy.GeoVector(BODY[key], t, true);
  return norm360(Astronomy.Ecliptic(vec).elon);
}

export const signOf = (lon: number) => Math.floor(norm360(lon) / 30);

export interface PlanetPos {
  key: PlanetKey;
  lon: number;
  sign: number;
  degInSign: number;
  retro: boolean;
  house: number | null;
}

export type AspectKey = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';

export const ASPECTS: { key: AspectKey; angle: number; orb: number }[] = [
  { key: 'conjunction', angle: 0, orb: 8 },
  { key: 'sextile', angle: 60, orb: 5 },
  { key: 'square', angle: 90, orb: 7 },
  { key: 'trine', angle: 120, orb: 7 },
  { key: 'opposition', angle: 180, orb: 8 },
];

export interface Aspect {
  a: PlanetKey | 'asc' | 'mc';
  b: PlanetKey | 'asc' | 'mc';
  type: AspectKey;
  orb: number;
}

export interface AstroResult {
  timeKnown: boolean;
  planets: PlanetPos[];
  asc: number | null;
  mc: number | null;
  cusps: number[] | null;
  houseSystem: 'placidus' | 'porphyry' | null;
  aspects: Aspect[];
  /** Доли стихий в процентах */
  elements: Record<WesternElement, number>;
  modalities: Record<'cardinal' | 'fixed' | 'mutable', number>;
  dominantElement: WesternElement;
}

function meanObliquity(date: Date): number {
  const T = Astronomy.MakeTime(date).tt / 36525;
  return 23.4392911 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T * T * T;
}

/** Переводит прямое восхождение точки эклиптики в эклиптическую долготу */
const raToLon = (ra: number, eps: number) => norm360(atan2D(sinD(ra), cosD(ra) * cosD(eps)));

export function ascendant(ramc: number, eps: number, lat: number): number {
  return norm360(atan2D(cosD(ramc), -(sinD(ramc) * cosD(eps) + tanD(lat) * sinD(eps))));
}

export function midheaven(ramc: number, eps: number): number {
  return norm360(atan2D(sinD(ramc), cosD(ramc) * cosD(eps)));
}

/**
 * Куспид дома по Плацидусу: деление полудуги точки на трети.
 * above=true — дома 11 и 12 (дневная полудуга), false — дома 2 и 3 (ночная полудуга).
 */
export function placidusCusp(
  ramc: number,
  eps: number,
  lat: number,
  f: number,
  above: boolean,
): number | null {
  let ra = above ? ramc + f * 90 : ramc + 180 - f * 90;
  for (let i = 0; i < 100; i++) {
    const lam = raToLon(ra, eps);
    const dec = asinD(sinD(eps) * sinD(lam));
    const x = tanD(lat) * tanD(dec);
    if (Math.abs(x) >= 1) return null;
    const ad = asinD(x);
    const next = above ? ramc + f * (90 + ad) : ramc + 180 - f * (90 - ad);
    if (angleDiff(next, ra) < 1e-7) {
      ra = next;
      break;
    }
    ra = next;
  }
  return raToLon(ra, eps);
}

export function computeHouses(
  date: Date,
  lat: number,
  lon: number,
): { asc: number; mc: number; cusps: number[]; system: 'placidus' | 'porphyry'; ramc: number; eps: number } {
  const gast = Astronomy.SiderealTime(date);
  const ramc = norm360(gast * 15 + lon);
  const eps = meanObliquity(date);
  const asc = ascendant(ramc, eps, lat);
  const mc = midheaven(ramc, eps);
  const c11 = placidusCusp(ramc, eps, lat, 1 / 3, true);
  const c12 = placidusCusp(ramc, eps, lat, 2 / 3, true);
  const c2 = placidusCusp(ramc, eps, lat, 2 / 3, false);
  const c3 = placidusCusp(ramc, eps, lat, 1 / 3, false);
  let cusps: number[];
  let system: 'placidus' | 'porphyry' = 'placidus';
  if (c11 == null || c12 == null || c2 == null || c3 == null) {
    // Полярные широты: Плацидус не определён, используем Порфирия
    system = 'porphyry';
    const q1 = norm360(asc - mc); // от MC до ASC
    const q2 = norm360(mc + 180 - asc); // от ASC до IC
    cusps = [
      asc,
      norm360(asc + q2 / 3),
      norm360(asc + (2 * q2) / 3),
      norm360(mc + 180),
      0,
      0,
      0,
      0,
      0,
      mc,
      norm360(mc + q1 / 3),
      norm360(mc + (2 * q1) / 3),
    ];
  } else {
    cusps = [asc, c2, c3, norm360(mc + 180), 0, 0, 0, 0, 0, mc, c11, c12];
  }
  // дома 5..9 противоположны 11, 12, 1, 2, 3
  cusps[4] = norm360(cusps[10] + 180);
  cusps[5] = norm360(cusps[11] + 180);
  cusps[6] = norm360(cusps[0] + 180);
  cusps[7] = norm360(cusps[1] + 180);
  cusps[8] = norm360(cusps[2] + 180);
  return { asc, mc, cusps, system, ramc, eps };
}

export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const end = cusps[(i + 1) % 12];
    const span = norm360(end - start);
    if (norm360(lon - start) < span) return i + 1;
  }
  return 1;
}

const ELEMENT_WEIGHT: Record<PlanetKey | 'asc', number> = {
  sun: 4,
  moon: 4,
  asc: 3,
  mercury: 2,
  venus: 2,
  mars: 2,
  jupiter: 1,
  saturn: 1,
  uranus: 0.5,
  neptune: 0.5,
  pluto: 0.5,
  node: 0,
};

export function computeAstrology(b: BirthData): AstroResult {
  const date = birthUtc(b);
  const timeKnown = b.time != null;
  const houses = timeKnown ? computeHouses(date, b.place.lat, b.place.lon) : null;

  const planets: PlanetPos[] = PLANET_KEYS.map((key) => {
    const lon = planetLongitude(key, date);
    const before = planetLongitude(key, new Date(date.getTime() - 43_200_000));
    const after = planetLongitude(key, new Date(date.getTime() + 43_200_000));
    let speed = after - before;
    if (speed > 180) speed -= 360;
    if (speed < -180) speed += 360;
    const retro = key === 'sun' || key === 'moon' ? false : key === 'node' ? false : speed < 0;
    return {
      key,
      lon,
      sign: signOf(lon),
      degInSign: lon % 30,
      retro,
      house: houses ? houseOf(lon, houses.cusps) : null,
    };
  });

  // Аспекты между планетами (без узла) и с углами карты
  const points: { k: Aspect['a']; lon: number }[] = planets
    .filter((p) => p.key !== 'node')
    .map((p) => ({ k: p.key, lon: p.lon }));
  if (houses) {
    points.push({ k: 'asc', lon: houses.asc }, { k: 'mc', lon: houses.mc });
  }
  const aspects: Aspect[] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i];
      const bb = points[j];
      if ((a.k === 'asc' || a.k === 'mc') && (bb.k === 'asc' || bb.k === 'mc')) continue;
      const d = angleDiff(a.lon, bb.lon);
      const lum = [a.k, bb.k].some((k) => k === 'sun' || k === 'moon') ? 2 : 0;
      for (const asp of ASPECTS) {
        const orb = Math.abs(d - asp.angle);
        if (orb <= asp.orb + lum) {
          aspects.push({ a: a.k, b: bb.k, type: asp.key, orb });
          break;
        }
      }
    }
  }
  aspects.sort((x, y) => x.orb - y.orb);

  const el: Record<WesternElement, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  const mod = { cardinal: 0, fixed: 0, mutable: 0 };
  const add = (lon: number, w: number) => {
    const s = SIGNS[signOf(lon)];
    el[s.element] += w;
    mod[s.modality] += w;
  };
  for (const p of planets) {
    if (!timeKnown && p.key === 'moon') add(p.lon, ELEMENT_WEIGHT.moon * 0.75);
    else add(p.lon, ELEMENT_WEIGHT[p.key]);
  }
  if (houses) add(houses.asc, ELEMENT_WEIGHT.asc);
  const total = el.fire + el.earth + el.air + el.water;
  const mt = mod.cardinal + mod.fixed + mod.mutable;
  const elements = {
    fire: (el.fire / total) * 100,
    earth: (el.earth / total) * 100,
    air: (el.air / total) * 100,
    water: (el.water / total) * 100,
  };
  const dominantElement = (Object.keys(elements) as WesternElement[]).reduce((a, c) =>
    elements[c] > elements[a] ? c : a,
  );

  return {
    timeKnown,
    planets,
    asc: houses?.asc ?? null,
    mc: houses?.mc ?? null,
    cusps: houses?.cusps ?? null,
    houseSystem: houses?.system ?? null,
    aspects,
    elements,
    modalities: {
      cardinal: (mod.cardinal / mt) * 100,
      fixed: (mod.fixed / mt) * 100,
      mutable: (mod.mutable / mt) * 100,
    },
    dominantElement,
  };
}

export const planet = (r: AstroResult, k: PlanetKey) => r.planets.find((p) => p.key === k)!;
