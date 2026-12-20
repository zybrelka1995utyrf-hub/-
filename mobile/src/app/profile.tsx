import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, Eyebrow, Field, P, Row, Screen, Segmented, Toggle } from '@/components/ui';
import { RELATIONS, useProfiles, type Relation } from '@/storage/profiles';
import { CITIES, searchCities, type City } from '@/data/cities';
import { formatOffset, tzOffsetHours } from '@/lib/timezone';
import type { Gender } from '@/engine/types';
import { pad2 } from '@/engine/util';
import { C } from '@/theme';

/** Маска ДД.ММ.ГГГГ */
const maskDate = (s: string) => {
  const d = s.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('.');
};
/** Маска ЧЧ:ММ */
const maskTime = (s: string) => {
  const d = s.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};

const parseDate = (s: string) => {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  if (y < 1900 || dt.getTime() > Date.now()) return null;
  return { y, m: mo, d };
};
const parseTime = (s: string) => {
  const m = /^(\d{2}):(\d{2})$/.exec(s);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return { h: +m[1], min: +m[2] };
};
const parseNum = (s: string) => {
  const v = Number(s.replace(',', '.').replace('−', '-'));
  return s.trim() !== '' && Number.isFinite(v) ? v : null;
};

function confirm(title: string, msg: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${msg}`)) onYes();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Отмена', style: 'cancel' },
    { text: 'Удалить', style: 'destructive', onPress: onYes },
  ]);
}

export default function ProfileEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { get, save, remove, profiles } = useProfiles();
  const existing = id ? get(id) : undefined;
  const b = existing?.birth;

  const [relation, setRelation] = useState<Relation>(existing?.relation ?? (profiles.some((p) => p.relation === 'self') ? 'friend' : 'self'));
  const [lastName, setLastName] = useState(b?.lastName ?? '');
  const [firstName, setFirstName] = useState(b?.firstName ?? '');
  const [middleName, setMiddleName] = useState(b?.middleName ?? '');
  const [gender, setGender] = useState<Gender>(b?.gender ?? 'f');
  const [date, setDate] = useState(b ? `${pad2(b.date.d)}.${pad2(b.date.m)}.${b.date.y}` : '');
  const [timeUnknown, setTimeUnknown] = useState(b ? b.time == null : false);
  const [time, setTime] = useState(b?.time ? `${pad2(b.time.h)}:${pad2(b.time.min)}` : '');
  const initialCity = b ? CITIES.find((c) => c.name === b.place.name && Math.abs(c.lat - b.place.lat) < 0.01) ?? null : null;
  const [city, setCity] = useState<City | null>(initialCity);
  const [cityQuery, setCityQuery] = useState(b?.place.name ?? '');
  const [manual, setManual] = useState(b ? !initialCity : false);
  const [placeName, setPlaceName] = useState(b && !initialCity ? b.place.name : '');
  const [lat, setLat] = useState(b && !initialCity ? String(b.place.lat) : '');
  const [lon, setLon] = useState(b && !initialCity ? String(b.place.lon) : '');
  const [offset, setOffset] = useState(b && !initialCity ? String(b.place.utcOffset) : '');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const pd = parseDate(date);
  const pt = timeUnknown ? null : parseTime(time);
  const results = useMemo(() => (city && cityQuery === city.name ? [] : searchCities(cityQuery)), [cityQuery, city]);

  const autoOffset = useMemo(() => {
    if (!city || !pd) return null;
    const t = pt ?? { h: 12, min: 0 };
    return tzOffsetHours(city.tz, pd.y, pd.m, pd.d, t.h, t.min) ?? city.std;
  }, [city, pd?.y, pd?.m, pd?.d, pt?.h, pt?.min]); // eslint-disable-line react-hooks/exhaustive-deps

  const errors = {
    firstName: firstName.trim() ? null : 'Укажите имя',
    date: pd ? null : date.length < 10 ? 'Формат ДД.ММ.ГГГГ' : 'Такой даты нет или она в будущем',
    time: timeUnknown || pt ? null : 'Формат ЧЧ:ММ (24 часа)',
    city: manual || city ? null : 'Выберите город из списка',
    lat: !manual || (parseNum(lat) != null && Math.abs(parseNum(lat)!) <= 90) ? null : 'Широта от −90 до 90',
    lon: !manual || (parseNum(lon) != null && Math.abs(parseNum(lon)!) <= 180) ? null : 'Долгота от −180 до 180',
    offset: !manual || (parseNum(offset) != null && Math.abs(parseNum(offset)!) <= 14) ? null : 'Например: 3 или 5.5',
  };
  const valid = Object.values(errors).every((e) => e == null);
  const err = (k: keyof typeof errors) => (submitted ? errors[k] : null);

  const onSave = async () => {
    setSubmitted(true);
    if (!valid || !pd) return;
    setSaving(true);
    const place = manual
      ? { name: placeName.trim() || 'Своё место', lat: parseNum(lat)!, lon: parseNum(lon)!, utcOffset: parseNum(offset)! }
      : { name: city!.name, lat: city!.lat, lon: city!.lon, tz: city!.tz, utcOffset: autoOffset ?? city!.std };
    const saved = await save({
      id: existing?.id,
      relation,
      tzAuto: !manual,
      birth: {
        lastName: lastName.trim(),
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        gender,
        date: pd,
        time: pt,
        place,
      },
    });
    setSaving(false);
    if (existing) router.back();
    else router.replace({ pathname: '/reading/[id]', params: { id: saved.id } });
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Профиль' : 'Новый профиль' }} />

      <Card style={{ gap: 14 }}>
        <Eyebrow>Кто это</Eyebrow>
        <Row style={{ flexWrap: 'wrap' }} gap={8}>
          {RELATIONS.map((r) => (
            <Chip key={r.key} label={r.label} active={relation === r.key} onPress={() => setRelation(r.key)} />
          ))}
        </Row>
        <Segmented options={[{ key: 'f', label: 'Женщина' }, { key: 'm', label: 'Мужчина' }]} value={gender} onChange={setGender} />
        <P muted small>Пол нужен для числа Гуа в фэн-шуй.</P>
      </Card>

      <Card style={{ gap: 14 }}>
        <Eyebrow>Имя при рождении</Eyebrow>
        <Field label="Фамилия" value={lastName} onChangeText={setLastName} placeholder="Иванова" autoCapitalize="words" />
        <Field label="Имя *" value={firstName} onChangeText={setFirstName} placeholder="Анна" autoCapitalize="words" error={err('firstName')} />
        <Field label="Отчество" value={middleName} onChangeText={setMiddleName} placeholder="Сергеевна" autoCapitalize="words" hint="Полное имя используется в нумерологии и Каббале" />
      </Card>

      <Card style={{ gap: 14 }}>
        <Eyebrow>Дата и время рождения</Eyebrow>
        <Field label="Дата *" value={date} onChangeText={(t) => setDate(maskDate(t))} placeholder="ДД.ММ.ГГГГ" keyboardType="number-pad" maxLength={10} error={err('date')} />
        <Toggle label="Не знаю время рождения" value={timeUnknown} onChange={setTimeUnknown} />
        {timeUnknown ? (
          <P muted small>
            Без времени не будут рассчитаны асцендент, дома гороскопа и столп часа в Ба Цзы, а знак Луны может оказаться неточным. Всё остальное посчитается.
          </P>
        ) : (
          <Field label="Время *" value={time} onChangeText={(t) => setTime(maskTime(t))} placeholder="ЧЧ:ММ" keyboardType="number-pad" maxLength={5} error={err('time')} hint="Местное время по документам (как в свидетельстве о рождении)" />
        )}
      </Card>

      <Card style={{ gap: 12 }}>
        <Eyebrow>Место рождения</Eyebrow>
        {!manual ? (
          <>
            <Field
              label="Город *"
              value={cityQuery}
              onChangeText={(t) => {
                setCityQuery(t);
                if (city && t !== city.name) setCity(null);
              }}
              placeholder="Начните вводить: Москва, Казань…"
              autoCorrect={false}
              error={err('city')}
            />
            {results.length > 0 && (
              <View style={{ borderRadius: 12, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }}>
                {results.map((c, i) => (
                  <Pressable
                    key={`${c.name}-${c.region}`}
                    onPress={() => {
                      setCity(c);
                      setCityQuery(c.name);
                    }}
                    style={({ pressed }) => ({
                      padding: 12,
                      backgroundColor: pressed ? C.goldSoft : 'rgba(10,9,24,0.6)',
                      borderTopWidth: i ? 1 : 0,
                      borderTopColor: C.border,
                    })}
                  >
                    <Text style={{ color: C.text, fontSize: 15 }}>{c.name}</Text>
                    <Text style={{ color: C.faint, fontSize: 12 }}>{c.region}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {city && (
              <View style={{ backgroundColor: C.goldSoft, borderRadius: 12, padding: 12, gap: 2 }}>
                <Text style={{ color: C.goldLight, fontWeight: '700' }}>
                  {city.name}, {city.region}
                </Text>
                <Text style={{ color: C.muted, fontSize: 13 }}>
                  {city.lat.toFixed(2)}°, {city.lon.toFixed(2)}° · {autoOffset != null ? `${formatOffset(autoOffset)} на дату рождения` : 'укажите дату, чтобы определить часовой пояс'}
                </Text>
              </View>
            )}
            {cityQuery.length > 1 && results.length === 0 && !city && (
              <P muted small>Города нет в списке — выберите ближайший крупный город или введите координаты вручную.</P>
            )}
          </>
        ) : (
          <>
            <Field label="Название места" value={placeName} onChangeText={setPlaceName} placeholder="Например: пос. Сосновка" />
            <Row gap={10}>
              <View style={{ flex: 1 }}>
                <Field label="Широта *" value={lat} onChangeText={setLat} placeholder="55.75" keyboardType="numbers-and-punctuation" error={err('lat')} hint="север +, юг −" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Долгота *" value={lon} onChangeText={setLon} placeholder="37.62" keyboardType="numbers-and-punctuation" error={err('lon')} hint="восток +, запад −" />
              </View>
            </Row>
            <Field label="Смещение от UTC на момент рождения *" value={offset} onChangeText={setOffset} placeholder="3" keyboardType="numbers-and-punctuation" error={err('offset')} hint="С учётом летнего времени, действовавшего тогда" />
          </>
        )}
        <Toggle label="Ввести координаты вручную" value={manual} onChange={setManual} />
      </Card>

      {submitted && !valid && <P style={{ color: C.danger, textAlign: 'center' }}>Проверьте поля, отмеченные красным</P>}
      <Button title={existing ? 'Сохранить и пересчитать' : 'Рассчитать разбор'} icon="✦" onPress={onSave} disabled={saving} />
      {existing && (
        <Button
          title="Удалить профиль"
          variant="danger"
          onPress={() =>
            confirm('Удалить профиль?', `${existing.birth.firstName} будет удалён с этого устройства.`, async () => {
              await remove(existing.id);
              router.dismissAll();
            })
          }
        />
      )}
      <P muted small style={{ textAlign: 'center' }}>Данные хранятся только на этом устройстве.</P>
    </Screen>
  );
}
