import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Button, Card, Chip, Eyebrow, Field, P, Row, Screen, Segmented, Toggle } from '@/components/ui';
import { PlanGrid } from '@/components/fengshui/PlanGrid';
import { CompassMeter } from '@/components/fengshui/Compass';
import { cellSectors, flyingStarChart, mountainOf, PERIOD_YEARS, periodOf, ROOM_TYPES, SECTOR_NAMES, type RoomType, type Side } from '@/engine/fengshui';
import type { Photo } from '@/lib/ai/images';
import { PhotoButton } from '@/components/PhotoButton';
import { deletePlan, storePlan } from '@/lib/planStore';
import { confirmDelete } from '@/lib/confirm';
import { DEFAULT_GRID, emptyRooms, newSpaceId, SPACE_KINDS, usePairs, type Space, type SpaceKind } from '@/storage/pairs';
import { useProfiles } from '@/storage/profiles';
import { C } from '@/theme';

const SIDES: { key: Side; label: string }[] = [
  { key: 'top', label: 'Верх' },
  { key: 'right', label: 'Право' },
  { key: 'bottom', label: 'Низ' },
  { key: 'left', label: 'Лево' },
];
const STEP = 0.02;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const thisYear = new Date().getFullYear();

function parseYear(s: string): number | null | 'bad' {
  if (!s.trim()) return null;
  const y = Number(s);
  if (!Number.isInteger(y) || y < 1800 || y > thisYear + 1) return 'bad';
  return y;
}

function SmallBtn({ label, onPress, a11y }: { label: string; onPress: () => void; a11y: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={4} style={{ minWidth: 40, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: C.border, alignItems: 'center' }}>
      <Text style={{ color: C.goldLight, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

function SpaceForm({ initial, isNew }: { initial: Space; isNew: boolean }) {
  const { saveSpace, removeSpace } = usePairs();
  const { profiles } = useProfiles();
  const { width } = useWindowDimensions();
  const inner = Math.max(260, Math.min(width, 720) - 64);

  const [name, setName] = useState(initial.name);
  const [kind, setKind] = useState<SpaceKind>(initial.kind);
  const [plan, setPlan] = useState(initial.plan);
  const [grid, setGrid] = useState(initial.grid);
  const [facingSide, setFacingSide] = useState<Side>(initial.facingSide);
  const [entranceSide, setEntranceSide] = useState<Side>(initial.entranceSide);
  const [deg, setDeg] = useState(initial.facingDeg != null ? String(initial.facingDeg) : '');
  const [degNote, setDegNote] = useState<string | null>(null);
  const [built, setBuilt] = useState(initial.yearBuilt ? String(initial.yearBuilt) : '');
  const [moved, setMoved] = useState(initial.yearMoved ? String(initial.yearMoved) : '');
  const [useMoved, setUseMoved] = useState(initial.useMoved);
  const [rooms, setRooms] = useState<RoomType[][]>(initial.rooms);
  const [residents, setResidents] = useState<string[]>(initial.residents);
  const [cell, setCell] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Новый план, ещё не сохранённый: если уйти без сохранения — удаляем файл
  const pending = useRef<string | null>(null);
  const saved = useRef(false);
  useEffect(
    () => () => {
      if (!saved.current && pending.current) void deletePlan(pending.current);
    },
    [],
  );

  const degNum = deg.trim() === '' ? null : Number(deg.replace(',', '.'));
  const degValid = degNum != null && Number.isFinite(degNum) && degNum >= 0 && degNum < 360;
  const yb = parseYear(built);
  const ym = parseYear(moved);
  const sectors = useMemo(() => (degValid ? cellSectors(degNum!, facingSide) : null), [degValid, degNum, facingSide]);
  const mtn = degValid ? mountainOf(degNum!) : null;
  const warnings = degValid ? flyingStarChart(9, degNum!).warnings : [];

  const choosePlan = async (res: { photo?: Photo; error?: string }) => {
    if (res.error) setError(res.error);
    if (!res.photo) return;
    const uri = await storePlan(initial.id, res.photo.base64);
    if (pending.current) await deletePlan(pending.current);
    pending.current = uri;
    setPlan({ uri, width: res.photo.width ?? 1000, height: res.photo.height ?? 1000 });
    setGrid(DEFAULT_GRID);
  };
  const removePlanLocal = async () => {
    if (pending.current) await deletePlan(pending.current);
    pending.current = null;
    setPlan(null);
  };
  const move = (dx: number, dy: number) => setGrid((g) => ({ ...g, x: clamp01(Math.min(g.x + dx, 1 - g.w)), y: clamp01(Math.min(g.y + dy, 1 - g.h)) }));
  const size = (dw: number, dh: number) =>
    setGrid((g) => {
      const w = Math.max(0.2, Math.min(1 - g.x, g.w + dw));
      const h = Math.max(0.2, Math.min(1 - g.y, g.h + dh));
      return { ...g, w, h };
    });

  const toggleRoom = (r: RoomType) => {
    if (cell == null) return;
    setRooms((all) => all.map((list, i) => (i !== cell ? list : list.includes(r) ? list.filter((x) => x !== r) : [...list, r])));
  };

  const submit = async () => {
    if (!name.trim()) return setError('Введите название помещения.');
    if (deg.trim() && !degValid) return setError('Азимут фасада — число от 0 до 359.');
    if (yb === 'bad' || ym === 'bad') return setError(`Год — четыре цифры, от 1800 до ${thisYear + 1}.`);
    setError(null);
    setSaving(true);
    const s = await saveSpace({
      id: initial.id,
      name: name.trim(),
      kind,
      plan,
      grid,
      facingSide,
      entranceSide,
      facingDeg: degValid ? Math.round(degNum! * 10) / 10 : null,
      yearBuilt: yb,
      yearMoved: ym,
      useMoved: useMoved && ym != null,
      rooms,
      residents,
    });
    saved.current = true;
    setSaving(false);
    if (isNew) router.replace({ pathname: '/spaces/[id]', params: { id: s.id } });
    else router.back();
  };

  const del = () =>
    confirmDelete('Удалить помещение?', 'План, разметка и ИИ-разбор этого помещения будут удалены с телефона. Профили жильцов останутся.', async () => {
      saved.current = true;
      await removeSpace(initial.id);
      router.dismissTo('/');
    });

  const periodHint = (y: number | null | 'bad') => (typeof y === 'number' ? `Период ${periodOf(y)} (${PERIOD_YEARS(periodOf(y)).join('–')})` : undefined);

  return (
    <Screen>
      <Stack.Screen options={{ title: isNew ? 'Новое помещение' : 'Изменить помещение' }} />

      <Card style={{ gap: 12 }}>
        <Field label="Название" value={name} onChangeText={setName} placeholder="Например: Квартира на Лесной" maxLength={60} />
        <Row style={{ flexWrap: 'wrap' }} gap={8}>
          {SPACE_KINDS.map((k) => (
            <Chip key={k.key} label={`${k.icon} ${k.label}`} active={kind === k.key} onPress={() => setKind(k.key)} />
          ))}
        </Row>
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow>1. План</Eyebrow>
        <P small muted>
          Фото или скриншот плана квартиры (из документов, с сайта застройщика или нарисованный от руки). План хранится только на этом телефоне.
        </P>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          <PhotoButton source="library" title={plan ? 'Другой план' : 'Из галереи'} icon="▤" variant="ghost" onResult={choosePlan} />
          <PhotoButton source="camera" title="Сфотографировать" icon="◉" variant="ghost" onResult={choosePlan} />
          {plan && <Button title="Убрать план" variant="danger" onPress={removePlanLocal} />}
        </Row>
        {plan && (
          <View style={{ gap: 8 }}>
            <P small>Совместите сетку с контуром помещения: она делит его на 9 секторов. Тяните золотые ручки на плане ниже (✥ — сдвинуть, ⤡ — растянуть) или пользуйтесь кнопками.</P>
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              <SmallBtn label="←" a11y="Сдвинуть сетку влево" onPress={() => move(-STEP, 0)} />
              <SmallBtn label="→" a11y="Сдвинуть сетку вправо" onPress={() => move(STEP, 0)} />
              <SmallBtn label="↑" a11y="Сдвинуть сетку вверх" onPress={() => move(0, -STEP)} />
              <SmallBtn label="↓" a11y="Сдвинуть сетку вниз" onPress={() => move(0, STEP)} />
              <SmallBtn label="Шире" a11y="Сетка шире" onPress={() => size(STEP, 0)} />
              <SmallBtn label="Уже" a11y="Сетка уже" onPress={() => size(-STEP, 0)} />
              <SmallBtn label="Выше" a11y="Сетка выше" onPress={() => size(0, STEP)} />
              <SmallBtn label="Ниже" a11y="Сетка ниже" onPress={() => size(0, -STEP)} />
              <SmallBtn label="Сброс" a11y="Сбросить сетку" onPress={() => setGrid(DEFAULT_GRID)} />
            </Row>
          </View>
        )}
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow>2. Ориентация</Eyebrow>
        <P small muted>
          Фасад — сторона, куда «смотрит» здание: обычно сторона с главным входом в дом или с самыми большими окнами на улицу. Для квартиры — фасад всего дома, а не дверь квартиры.
        </P>
        <Text style={{ color: C.muted, fontSize: 13 }}>Какая сторона плана — фасад?</Text>
        <Segmented options={SIDES} value={facingSide} onChange={setFacingSide} />
        <Field
          label="Азимут фасада, градусы"
          value={deg}
          onChangeText={(t) => {
            setDeg(t.replace(/[^\d.,]/g, ''));
            setDegNote(null);
          }}
          keyboardType="decimal-pad"
          placeholder="например, 165"
          hint="Встаньте у фасада лицом наружу, телефон — ровно, верхом от себя. 0° — север, 90° — восток, 180° — юг, 270° — запад."
          maxLength={5}
        />
        <CompassMeter
          onPick={(r) => {
            setDeg(String(r.deg));
            setDegNote(r.isTrue ? 'Измерено компасом (истинный север).' : 'Измерено компасом (магнитный север, без поправки на склонение).');
          }}
        />
        {degNote && <P small muted>{degNote}</P>}
        {mtn && (
          <P small>
            Фасад: {SECTOR_NAMES[mtn.palace].toLowerCase()}, гора {mtn.name} {mtn.char}.
          </P>
        )}
        {warnings.map((w, i) => (
          <P key={i} small style={{ color: C.danger }}>
            {w}
          </P>
        ))}
        <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>С какой стороны плана вход в помещение? (для Ба Гуа)</Text>
        <Segmented options={SIDES} value={entranceSide} onChange={setEntranceSide} />
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow>3. Комнаты</Eyebrow>
        <P small muted>
          Нажмите на клетку и отметьте, что в ней находится. Буквы — стороны света (появятся, когда указан азимут).
        </P>
        <PlanGrid
          plan={plan}
          grid={grid}
          width={inner}
          facingSide={facingSide}
          entranceSide={entranceSide}
          selected={cell}
          onCell={setCell}
          onGridChange={setGrid}
          cellLabel={(i) => `Клетка ${i + 1}${sectors ? `, ${SECTOR_NAMES[sectors[i]]}` : ''}`}
          renderCell={(i) => (
            <View style={{ alignItems: 'center', gap: 2 }}>
              {sectors && <Text style={{ color: C.goldLight, fontWeight: '800', fontSize: 13 }}>{sectors[i]}</Text>}
              <Text style={{ color: C.text, fontSize: 13 }} numberOfLines={2}>
                {rooms[i].map((r) => ROOM_TYPES.find((x) => x.key === r)!.icon).join(' ')}
              </Text>
            </View>
          )}
        />
        {cell != null ? (
          <View style={{ gap: 8 }}>
            <Text style={{ color: C.text, fontWeight: '700' }}>Клетка {sectors ? `«${SECTOR_NAMES[sectors[cell]]}»` : cell + 1}:</Text>
            <Row style={{ flexWrap: 'wrap' }} gap={8}>
              {ROOM_TYPES.map((r) => (
                <Chip key={r.key} label={`${r.icon} ${r.label}`} active={rooms[cell].includes(r.key)} onPress={() => toggleRoom(r.key)} />
              ))}
            </Row>
          </View>
        ) : (
          <P small muted>Отметьте хотя бы вход, спальни, кухню и санузлы — советы станут точнее.</P>
        )}
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow>4. Годы (для Летящих звёзд)</Eyebrow>
        <Field label="Год постройки дома" value={built} onChangeText={(t) => setBuilt(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} placeholder="например, 1998" hint={periodHint(yb)} error={yb === 'bad' ? 'Проверьте год' : null} />
        <Field label="Год въезда или капитального ремонта" value={moved} onChangeText={(t) => setMoved(t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} placeholder="необязательно" hint={periodHint(ym)} error={ym === 'bad' ? 'Проверьте год' : null} />
        {typeof ym === 'number' && <Toggle label="Основная карта — по году въезда/ремонта" value={useMoved} onChange={setUseMoved} />}
        <P small muted>
          Классическая школа строит карту по году постройки. Многие мастера считают, что капитальный ремонт с заменой окон и дверей или въезд новых жильцов «перезапускают» дом. Вторая карта будет доступна переключателем.
        </P>
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow>5. Кто здесь живёт или работает</Eyebrow>
        {profiles.length === 0 ? (
          <P small muted>Профилей пока нет. Жильцы нужны для личных направлений (Восемь дворцов) и дат.</P>
        ) : (
          <Row style={{ flexWrap: 'wrap' }} gap={8}>
            {profiles.map((p) => (
              <Chip
                key={p.id}
                label={p.birth.firstName}
                active={residents.includes(p.id)}
                onPress={() => setResidents((r) => (r.includes(p.id) ? r.filter((x) => x !== p.id) : [...r, p.id]))}
              />
            ))}
          </Row>
        )}
        <Button title="Добавить профиль" variant="ghost" icon="＋" onPress={() => router.push('/profile')} />
      </Card>

      {error && <P style={{ color: C.danger }}>{error}</P>}
      <Button title={isNew ? 'Сохранить и рассчитать' : 'Сохранить'} icon="✓" onPress={submit} disabled={saving} />
      {!isNew && <Button title="Удалить помещение" variant="danger" onPress={del} />}
    </Screen>
  );
}

export default function SpaceEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { getSpace, ready } = usePairs();
  const existing = id ? getSpace(id) : undefined;
  const [fresh] = useState<Space>(() => {
    const now = new Date().toISOString();
    return {
      id: newSpaceId(),
      name: '',
      kind: 'flat',
      facingDeg: null,
      facingSide: 'top',
      entranceSide: 'bottom',
      yearBuilt: null,
      yearMoved: null,
      useMoved: false,
      rooms: emptyRooms(),
      residents: [],
      plan: null,
      grid: DEFAULT_GRID,
      createdAt: now,
      updatedAt: now,
    };
  });
  if (id && !ready) return <Screen><P muted>Загрузка…</P></Screen>;
  if (id && !existing) return <Screen><P>Помещение не найдено.</P></Screen>;
  return <SpaceForm key={existing?.id ?? fresh.id} initial={existing ?? fresh} isNew={!existing} />;
}
