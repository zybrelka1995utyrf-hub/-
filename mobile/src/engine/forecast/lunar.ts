import * as Astronomy from 'astronomy-engine';
import { PHASE_NAMES } from '../data/forecast';

export interface MoonPhaseInfo {
  angle: number;
  index: number;
  name: string;
  illumination: number;
  waxing: boolean;
}

export function moonPhase(t: Date): MoonPhaseInfo {
  const angle = Astronomy.MoonPhase(t);
  const index = Math.floor(((angle + 22.5) % 360) / 45);
  return {
    angle,
    index,
    name: PHASE_NAMES[index],
    illumination: (1 - Math.cos((angle * Math.PI) / 180)) / 2,
    waxing: angle < 180,
  };
}

/**
 * Кэш новолуний и восходов Луны на интервале. Лунный день по традиции:
 * 1-й — от новолуния до первого восхода Луны, далее — от восхода до восхода.
 */
export class LunarCache {
  private newMoons: number[] = [];
  private rises: number[] = [];
  private polar = false;

  constructor(from: Date, to: Date, lat: number, lon: number) {
    const start = new Date(from.getTime() - 32 * 86400_000);
    let t = Astronomy.MakeTime(start);
    for (;;) {
      const nm = Astronomy.SearchMoonPhase(0, t, 40);
      if (!nm) break;
      this.newMoons.push(nm.date.getTime());
      if (nm.date > to) break;
      t = nm.AddDays(1);
    }
    const obs = new Astronomy.Observer(lat, lon, 0);
    let s = Astronomy.MakeTime(start);
    let guard = 0;
    while (s.date <= to && guard++ < 2000) {
      const r = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, +1, s, 3);
      if (!r) {
        this.polar = true;
        break;
      }
      this.rises.push(r.date.getTime());
      s = r.AddDays(0.05);
    }
  }

  lastNewMoon(t: Date): number {
    const ms = t.getTime();
    let best = this.newMoons[0];
    for (const n of this.newMoons) if (n <= ms) best = n;
    return best;
  }

  lunarDay(t: Date): number {
    const ms = t.getTime();
    const nm = this.lastNewMoon(t);
    if (this.polar) return Math.min(30, Math.floor((ms - nm) / 86400_000) + 1);
    const n = this.rises.filter((r) => r > nm && r <= ms).length;
    return Math.min(30, n + 1);
  }
}

/** Четверти Луны в интервале */
export function moonQuarters(from: Date, to: Date): { date: Date; quarter: number }[] {
  const res: { date: Date; quarter: number }[] = [];
  let mq = Astronomy.SearchMoonQuarter(new Date(from.getTime() - 86400_000));
  while (mq.time.date <= to) {
    if (mq.time.date >= from) res.push({ date: mq.time.date, quarter: mq.quarter });
    mq = Astronomy.NextMoonQuarter(mq);
  }
  return res;
}
