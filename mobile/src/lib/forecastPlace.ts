import type { ForecastPlace, YMD } from '@/engine/forecast';
import type { BirthData } from '@/engine/types';
import type { City } from '@/data/cities';
import { tzOffsetHours } from './timezone';

/** Место для прогноза: выбранный в настройках город или место рождения */
export function forecastPlaceFor(birth: BirthData, city: City | null): ForecastPlace {
  if (city) {
    return {
      name: city.name,
      lat: city.lat,
      lon: city.lon,
      offsetAt: (d: YMD) => tzOffsetHours(city.tz, d.y, d.m, d.d, 12, 0) ?? city.std,
    };
  }
  const p = birth.place;
  return {
    name: p.name,
    lat: p.lat,
    lon: p.lon,
    offsetAt: (d: YMD) => (p.tz ? tzOffsetHours(p.tz, d.y, d.m, d.d, 12, 0) ?? p.utcOffset : p.utcOffset),
  };
}

export const todayYMD = (): YMD => {
  const n = new Date();
  return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
};
