/**
 * Калибровка шкалы совместимости: считает среднее и разброс сырых сумм
 * на выборке случайных пар и перезаписывает src/engine/compat/calib.ts.
 * Запуск: npx tsx scripts/calibrate-compat.ts
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { computeReading } from '../src/engine/synthesis';
import { computeCompat, REL_SPHERES, type Relation } from '../src/engine/compat';
import type { Reading } from '../src/engine/synthesis';

let seed = 20260101;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const person = (g: 'm' | 'f'): Reading =>
  computeReading({
    lastName: '', firstName: g === 'm' ? 'Иван' : 'Мария', middleName: '', gender: g,
    date: { y: 1950 + Math.floor(rnd() * 70), m: 1 + Math.floor(rnd() * 12), d: 1 + Math.floor(rnd() * 28) },
    time: rnd() < 0.2 ? null : { h: Math.floor(rnd() * 24), min: Math.floor(rnd() * 60) },
    place: { name: 'М', lat: 40 + rnd() * 20, lon: 20 + rnd() * 60, utcOffset: 3 },
  });

const N = 90;
const people = Array.from({ length: N }, (_, i) => person(i % 2 ? 'm' : 'f'));
const stat = (xs: number[]): [number, number] => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
  return [Math.round(m * 1000) / 1000, Math.round(Math.max(sd, 0.05) * 1000) / 1000];
};
const out = { sphere: {} as Record<string, Record<string, [number, number]>>, system: {} as Record<string, Record<string, [number, number]>>, index: {} as Record<string, [number, number]> };

for (const rel of ['love', 'friend', 'work', 'family'] as Relation[]) {
  const res = [];
  for (let i = 0; i < N; i += 2) for (let j = 1; j < N; j += 4) res.push(computeCompat(people[i], people[j], rel));
  const sph: Record<string, number[]> = {};
  const sys: Record<string, number[]> = {};
  for (const r of res) {
    for (const s of REL_SPHERES[rel]) (sph[s.key] ??= []).push(r.stats.sphereRaw[s.key] ?? 0);
    for (const [k, v] of Object.entries(r.stats.sysRaw)) (sys[k] ??= []).push(v);
  }
  out.sphere[rel] = Object.fromEntries(Object.entries(sph).map(([k, v]) => [k, stat(v)]));
  out.system[rel] = Object.fromEntries(Object.entries(sys).map(([k, v]) => [k, stat(v)]));
  const z = res.map((r) => {
    let zi = REL_SPHERES[rel].reduce((s, x) => {
      const [m, sd] = out.sphere[rel][x.key];
      return s + ((r.stats.sphereRaw[x.key] ?? 0) - m) / sd;
    }, 0) / REL_SPHERES[rel].length;
    if (rel === 'love') zi = zi * 0.85 + ((r.guna!.total - 19.5) / 5.5) * 0.15;
    return zi;
  });
  out.index[rel] = stat(z);
  console.log(rel, res.length, 'пар');
}

const file = join(__dirname, '../src/engine/compat/calib.ts');
writeFileSync(file, `import type { Relation } from './data';

/** Среднее и разброс сырых сумм на выборке случайных пар. Сгенерировано scripts/calibrate-compat.ts — не править вручную. */
export const CAL: {
  sphere: Record<Relation, Record<string, [number, number]>>;
  system: Record<Relation, Record<string, [number, number]>>;
  index: Record<Relation, [number, number]>;
} = ${JSON.stringify(out, null, 2)};
`);
console.log('записано', file);
