import * as Astronomy from 'astronomy-engine';
import type { BirthData } from './types';
import { birthUtc, norm360 } from './util';
import { PLANET_KEYS, planetLongitude, type PlanetKey } from './astro';
import {
  CENTER_GATES, CHANNELS, GATE_ORDER, WHEEL_START,
  type Authority, type CenterKey, type HDType,
} from './data/humandesign';

export type HDBody = PlanetKey | 'earth' | 'snode';

export interface Activation {
  body: HDBody;
  gate: number;
  line: number;
}

export interface HDResult {
  personality: Activation[];
  design: Activation[];
  designDate: Date;
  gates: number[];
  channels: { gates: [number, number]; name: string }[];
  defined: CenterKey[];
  type: HDType;
  authority: Authority;
  profile: [number, number];
  definition: number;
  cross: [number, number, number, number];
}

export function gateOf(lon: number): { gate: number; line: number } {
  const x = norm360(lon - WHEEL_START);
  const idx = Math.floor(x / 5.625);
  const line = Math.floor((x - idx * 5.625) / 0.9375) + 1;
  return { gate: GATE_ORDER[idx], line };
}

const GATE_CENTER: Record<number, CenterKey> = {};
(Object.keys(CENTER_GATES) as CenterKey[]).forEach((c) => CENTER_GATES[c].forEach((g) => (GATE_CENTER[g] = c)));

function activations(date: Date): Activation[] {
  const res: Activation[] = [];
  for (const k of PLANET_KEYS) {
    const lon = planetLongitude(k, date);
    res.push({ body: k, ...gateOf(lon) });
    if (k === 'sun') res.push({ body: 'earth', ...gateOf(lon + 180) });
    if (k === 'node') res.push({ body: 'snode', ...gateOf(lon + 180) });
  }
  return res;
}

const MOTORS: CenterKey[] = ['heart', 'sacral', 'solar', 'root'];

export function computeHumanDesign(b: BirthData): HDResult {
  const birth = birthUtc(b);
  const sunLon = planetLongitude('sun', birth);
  const target = norm360(sunLon - 88);
  const designT = Astronomy.SearchSunLongitude(target, new Date(birth.getTime() - 96 * 86400_000), 20)!;
  const designDate = designT.date;

  const personality = activations(birth);
  const design = activations(designDate);
  const gates = [...new Set([...personality, ...design].map((a) => a.gate))].sort((x, y) => x - y);
  const gs = new Set(gates);
  const channels = CHANNELS.filter((c) => gs.has(c.gates[0]) && gs.has(c.gates[1]));

  const adj: Record<CenterKey, Set<CenterKey>> = {
    head: new Set(), ajna: new Set(), throat: new Set(), g: new Set(), heart: new Set(),
    spleen: new Set(), sacral: new Set(), solar: new Set(), root: new Set(),
  };
  for (const c of channels) {
    const a = GATE_CENTER[c.gates[0]];
    const bb = GATE_CENTER[c.gates[1]];
    adj[a].add(bb);
    adj[bb].add(a);
  }
  const defined = (Object.keys(adj) as CenterKey[]).filter((c) => adj[c].size > 0);
  const isDef = (c: CenterKey) => defined.includes(c);

  const reach = (from: CenterKey) => {
    const seen = new Set<CenterKey>([from]);
    const stack = [from];
    while (stack.length) {
      const x = stack.pop()!;
      adj[x].forEach((y) => {
        if (!seen.has(y)) {
          seen.add(y);
          stack.push(y);
        }
      });
    }
    return seen;
  };
  const fromThroat = reach('throat');
  const motorToThroat = isDef('throat') && MOTORS.some((m) => fromThroat.has(m) && m !== 'throat');

  let type: HDType;
  if (defined.length === 0) type = 'reflector';
  else if (isDef('sacral')) type = motorToThroat ? 'mg' : 'generator';
  else type = motorToThroat ? 'manifestor' : 'projector';

  let authority: Authority;
  if (type === 'reflector') authority = 'lunar';
  else if (isDef('solar')) authority = 'emotional';
  else if (isDef('sacral')) authority = 'sacral';
  else if (isDef('spleen')) authority = 'splenic';
  else if (isDef('heart')) authority = 'ego';
  else if (isDef('g') && fromThroat.has('g')) authority = 'self';
  else authority = 'mental';

  // Количество связных областей определённых центров
  const seen = new Set<CenterKey>();
  let definition = 0;
  for (const c of defined) {
    if (seen.has(c)) continue;
    definition++;
    reach(c).forEach((x) => seen.add(x));
  }

  const pSun = personality.find((a) => a.body === 'sun')!;
  const pEarth = personality.find((a) => a.body === 'earth')!;
  const dSun = design.find((a) => a.body === 'sun')!;
  const dEarth = design.find((a) => a.body === 'earth')!;

  return {
    personality,
    design,
    designDate,
    gates,
    channels,
    defined,
    type,
    authority,
    profile: [pSun.line, dSun.line],
    definition: Math.min(definition, 4),
    cross: [pSun.gate, pEarth.gate, dSun.gate, dEarth.gate],
  };
}
