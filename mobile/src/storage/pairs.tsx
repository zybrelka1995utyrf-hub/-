import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { BirthData } from '@/engine/types';
import type { Relation as PairRelation } from '@/engine/compat/data';
import type { RoomType, Side } from '@/engine/fengshui/data';
import { useProfiles } from './profiles';
import { deleteAiDoc } from './aiDocs';
import { deletePlan } from '@/lib/planStore';

/** Человек в паре: сохранённый профиль или данные, введённые прямо в паре */
export type PersonRef = { kind: 'profile'; id: string } | { kind: 'inline'; birth: BirthData };

export interface Pair {
  id: string;
  relation: PairRelation;
  a: PersonRef;
  b: PersonRef;
  createdAt: string;
  updatedAt: string;
}

export type SpaceKind = 'flat' | 'house' | 'office' | 'dacha';
export const SPACE_KINDS: { key: SpaceKind; label: string; icon: string }[] = [
  { key: 'flat', label: 'Квартира', icon: '▦' },
  { key: 'house', label: 'Дом', icon: '⌂' },
  { key: 'office', label: 'Офис', icon: '◆' },
  { key: 'dacha', label: 'Дача', icon: '❀' },
];

export interface Space {
  id: string;
  name: string;
  kind: SpaceKind;
  /** Азимут фасада (куда смотрит дом), градусы; null — ещё не измерен */
  facingDeg: number | null;
  facingSide: Side;
  entranceSide: Side;
  yearBuilt: number | null;
  yearMoved: number | null;
  useMoved: boolean;
  rooms: RoomType[][];
  /** id профилей жильцов (сотрудников) */
  residents: string[];
  plan: { uri: string; width: number; height: number } | null;
  /** Сетка поверх плана, доли от размеров изображения */
  grid: { x: number; y: number; w: number; h: number };
  createdAt: string;
  updatedAt: string;
}

export const emptyRooms = (): RoomType[][] => Array.from({ length: 9 }, () => []);
export const DEFAULT_GRID = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };

const PAIRS_KEY = 'sozvezdie.pairs.v1';
const SPACES_KEY = 'sozvezdie.spaces.v1';
export const pairDocKey = (id: string) => `pair.${id}`;
export const spaceDocKey = (id: string) => `space.${id}`;

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

interface Ctx {
  ready: boolean;
  pairs: Pair[];
  spaces: Space[];
  savePair: (p: Omit<Pair, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Pair>;
  removePair: (id: string) => Promise<void>;
  getPair: (id: string) => Pair | undefined;
  saveSpace: (s: Omit<Space, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Space>;
  removeSpace: (id: string) => Promise<void>;
  getSpace: (id: string) => Space | undefined;
  forgetProfile: (profileId: string) => Promise<void>;
  /** Данные рождения человека из пары (undefined — профиль удалён) */
  resolve: (ref: PersonRef) => BirthData | undefined;
}

const PairsContext = createContext<Ctx | null>(null);

export function PairsProvider({ children }: { children: ReactNode }) {
  const { profiles, ready: profilesReady } = useProfiles();
  const [rawPairs, setRawPairs] = useState<Pair[]>([]);
  const [rawSpaces, setRawSpaces] = useState<Space[]>([]);
  const [loaded, setLoaded] = useState(false);
  const pairsRef = useRef<Pair[]>([]);
  const spacesRef = useRef<Space[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [p, s] = await Promise.all([AsyncStorage.getItem(PAIRS_KEY), AsyncStorage.getItem(SPACES_KEY)]);
        const ps = p ? (JSON.parse(p) as Pair[]) : [];
        const ss = s ? (JSON.parse(s) as Space[]).map((x) => ({ ...x, rooms: x.rooms?.length === 9 ? x.rooms : emptyRooms() })) : [];
        pairsRef.current = ps;
        spacesRef.current = ss;
        setRawPairs(ps);
        setRawSpaces(ss);
      } catch {
        // повреждённые данные — начинаем с чистого листа
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const ids = useMemo(() => new Set(profiles.map((p) => p.id)), [profiles]);
  const alive = useCallback((r: PersonRef) => r.kind === 'inline' || ids.has(r.id), [ids]);
  // Пары с удалёнными профилями не показываем и не сохраняем; жильцы удалённых профилей выпадают из помещений
  const pairs = useMemo(() => (profilesReady ? rawPairs.filter((p) => alive(p.a) && alive(p.b)) : []), [rawPairs, alive, profilesReady]);
  const spaces = useMemo(
    () => (profilesReady ? rawSpaces.map((s) => ({ ...s, residents: s.residents.filter((r) => ids.has(r)) })) : []),
    [rawSpaces, ids, profilesReady],
  );

  // Сохраняем как есть: новый профиль мог ещё не попасть в список (он обновится на следующем кадре)
  const persistPairs = useCallback(async (next: Pair[]) => {
    pairsRef.current = next;
    setRawPairs(next);
    await AsyncStorage.setItem(PAIRS_KEY, JSON.stringify(next));
  }, []);
  const persistSpaces = useCallback(async (next: Space[]) => {
    spacesRef.current = next;
    setRawSpaces(next);
    await AsyncStorage.setItem(SPACES_KEY, JSON.stringify(next));
  }, []);

  /** Профиль удалён: убираем его пары (с ИИ-портретами) и выписываем из помещений */
  const forgetProfile = useCallback(
    async (profileId: string) => {
      const uses = (r: PersonRef) => r.kind === 'profile' && r.id === profileId;
      const gone = pairsRef.current.filter((p) => uses(p.a) || uses(p.b));
      await persistPairs(pairsRef.current.filter((p) => !gone.includes(p)));
      for (const p of gone) await deleteAiDoc(pairDocKey(p.id));
      if (spacesRef.current.some((s) => s.residents.includes(profileId))) {
        await persistSpaces(spacesRef.current.map((s) => ({ ...s, residents: s.residents.filter((r) => r !== profileId) })));
      }
    },
    [persistPairs, persistSpaces],
  );

  const savePair: Ctx['savePair'] = useCallback(
    async (p) => {
      const now = new Date().toISOString();
      const existing = p.id ? pairsRef.current.find((x) => x.id === p.id) : undefined;
      const pair: Pair = existing ? { ...existing, ...p, id: existing.id, updatedAt: now } : { ...p, id: newId(), createdAt: now, updatedAt: now };
      await persistPairs(existing ? pairsRef.current.map((x) => (x.id === pair.id ? pair : x)) : [pair, ...pairsRef.current]);
      return pair;
    },
    [persistPairs],
  );
  const removePair = useCallback(
    async (id: string) => {
      await persistPairs(pairsRef.current.filter((x) => x.id !== id));
      await deleteAiDoc(pairDocKey(id));
    },
    [persistPairs],
  );
  const saveSpace: Ctx['saveSpace'] = useCallback(
    async (s) => {
      const now = new Date().toISOString();
      const existing = s.id ? spacesRef.current.find((x) => x.id === s.id) : undefined;
      const space: Space = existing ? { ...existing, ...s, id: existing.id, updatedAt: now } : { ...s, id: s.id ?? newId(), createdAt: now, updatedAt: now };
      if (existing?.plan && existing.plan.uri !== space.plan?.uri) await deletePlan(existing.plan.uri);
      await persistSpaces(existing ? spacesRef.current.map((x) => (x.id === space.id ? space : x)) : [...spacesRef.current, space]);
      return space;
    },
    [persistSpaces],
  );
  const removeSpace = useCallback(
    async (id: string) => {
      const s = spacesRef.current.find((x) => x.id === id);
      await persistSpaces(spacesRef.current.filter((x) => x.id !== id));
      await deletePlan(s?.plan?.uri);
      await deleteAiDoc(spaceDocKey(id));
    },
    [persistSpaces],
  );
  const getPair = useCallback((id: string) => pairs.find((x) => x.id === id), [pairs]);
  const getSpace = useCallback((id: string) => spaces.find((x) => x.id === id), [spaces]);
  const resolve = useCallback((r: PersonRef) => (r.kind === 'inline' ? r.birth : profiles.find((p) => p.id === r.id)?.birth), [profiles]);

  const value = useMemo(
    () => ({ ready: loaded && profilesReady, pairs, spaces, savePair, removePair, getPair, saveSpace, removeSpace, getSpace, forgetProfile, resolve }),
    [loaded, profilesReady, pairs, spaces, savePair, removePair, getPair, saveSpace, removeSpace, getSpace, forgetProfile, resolve],
  );
  return <PairsContext.Provider value={value}>{children}</PairsContext.Provider>;
}

export function usePairs() {
  const ctx = useContext(PairsContext);
  if (!ctx) throw new Error('usePairs вне PairsProvider');
  return ctx;
}

export const newSpaceId = newId;
