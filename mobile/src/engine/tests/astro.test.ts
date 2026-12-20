import * as Astronomy from 'astronomy-engine';
import { computeHouses, planetLongitude, placidusCusp } from '../astro';
import { asinD, atan2D, cosD, norm360, sinD } from '../util';

let fails = 0;
const check = (name: string, ok: boolean, info = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${info}`);
  if (!ok) fails++;
};

// Солнце 2000-01-01 12:00 TT ≈ 280.37°
const sun = planetLongitude('sun', new Date(Date.UTC(2000, 0, 1, 12)));
check('Солнце J2000', Math.abs(sun - 280.37) < 0.05, sun.toFixed(3));

// Асцендент должен лежать на восточном горизонте, MC — на меридиане
const cases = [
  { lat: 55.7558, lon: 37.6173, date: new Date(Date.UTC(1990, 5, 15, 7, 30)) },
  { lat: -33.87, lon: 151.21, date: new Date(Date.UTC(1985, 10, 3, 22, 10)) },
  { lat: 40.71, lon: -74.0, date: new Date(Date.UTC(2003, 2, 20, 15, 45)) },
  { lat: 60.0, lon: 30.3, date: new Date(Date.UTC(1977, 11, 25, 2, 5)) },
];
for (const c of cases) {
  const h = computeHouses(c.date, c.lat, c.lon);
  const obs = new Astronomy.Observer(c.lat, c.lon, 0);
  const toHor = (lam: number) => {
    const dec = asinD(sinD(h.eps) * sinD(lam));
    const ra = norm360(atan2D(sinD(lam) * cosD(h.eps), cosD(lam)));
    return Astronomy.Horizon(c.date, obs, ra / 15, dec);
  };
  const a = toHor(h.asc);
  check(`ASC на горизонте (${c.lat})`, Math.abs(a.altitude) < 0.05 && a.azimuth > 0 && a.azimuth < 180,
    `alt=${a.altitude.toFixed(3)} az=${a.azimuth.toFixed(1)}`);
  const m = toHor(h.mc);
  check(`MC на юге/севере (${c.lat})`, Math.abs(Math.sin(m.azimuth * Math.PI / 180)) < 0.01 && m.altitude > 0,
    `alt=${m.altitude.toFixed(2)} az=${m.azimuth.toFixed(2)}`);
  // Плацидус при f=1 сходится к асценденту
  const pAsc = placidusCusp(h.ramc, h.eps, c.lat, 1, true)!;
  check(`Плацидус f=1 = ASC (${c.lat})`, Math.abs(norm360(pAsc - h.asc + 180) - 180) < 1e-4);
  // Куспиды идут по порядку зодиака
  let ordered = true;
  for (let i = 0; i < 12; i++) {
    const span = norm360(h.cusps[(i + 1) % 12] - h.cusps[i]);
    if (span <= 0 || span >= 180) ordered = false;
  }
  check(`Куспиды по порядку (${c.lat})`, ordered, h.cusps.map((x) => x.toFixed(1)).join(' '));
}

// Истинный узел в пределах ±2° от среднего
const d = new Date(Date.UTC(1990, 5, 15));
const T = (Astronomy.MakeTime(d).tt) / 36525;
const mean = norm360(125.0445479 - 1934.1362891 * T);
const tn = planetLongitude('node', d);
check('Истинный узел ≈ средний', Math.abs(norm360(tn - mean + 180) - 180) < 2.5, `true=${tn.toFixed(2)} mean=${mean.toFixed(2)}`);

if (fails) { console.log(`\n${fails} FAILED`); process.exit(1); } else console.log('\nall passed');
