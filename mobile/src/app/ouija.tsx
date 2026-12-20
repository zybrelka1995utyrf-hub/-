import { Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, TextInput, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { Button, Card, Chip, P, Row, Screen } from '@/components/ui';
import { AiBadge, DemoNote } from '@/components/ai/AiBadge';
import { useProfiles } from '@/storage/profiles';
import { computeReading } from '@/engine/synthesis';
import { errorText, useAi } from '@/lib/ai/AiProvider';
import { callAi } from '@/lib/ai/client';
import { buildAiContext } from '@/lib/ai/context';
import { demoOuija, type OuijaKind } from '@/lib/ai/demo';
import { C, F, R } from '@/theme';

const ROW1 = 'АБВГДЕЖЗИЙКЛМНОП'.split('');
const ROW2 = 'РСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');
const DIGITS = '1234567890'.split('');
const RATIO = 0.7;

type Pt = { x: number; y: number };

/** Координаты на доске в долях ширины/высоты */
function layout() {
  const pos: Record<string, Pt> = {};
  const arc = (letters: string[], y0: number, k: number) =>
    letters.forEach((l, i) => {
      const x = 0.075 + (0.85 * i) / (letters.length - 1);
      const t = (x - 0.5) / 0.425;
      pos[l] = { x, y: y0 - k * (1 - t * t) };
    });
  arc(ROW1, 0.47, 0.11);
  arc(ROW2, 0.66, 0.11);
  DIGITS.forEach((d, i) => (pos[d] = { x: 0.24 + (0.52 * i) / 9, y: 0.79 }));
  pos['ДА'] = { x: 0.15, y: 0.12 };
  pos['НЕТ'] = { x: 0.85, y: 0.12 };
  pos['ПРОЩАЙ'] = { x: 0.5, y: 0.92 };
  pos.rest = { x: 0.5, y: 0.2 };
  return pos;
}
const POS = layout();

interface QA {
  q: string;
  a: string;
  kind: OuijaKind;
  demo: boolean;
}

export default function OuijaScreen() {
  const { profiles } = useProfiles();
  const self = profiles.find((p) => p.relation === 'self');
  const reading = useMemo(() => (self ? computeReading(self.birth) : null), [self]);
  const [useChart, setUseChart] = useState(true);
  const { run } = useAi();
  const [w, setW] = useState(0);
  const [question, setQuestion] = useState('');
  const [spelled, setSpelled] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<QA[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const [xy] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const h = w * RATIO;
  const pSize = Math.max(64, w * 0.18);
  const toPx = (p: Pt) => ({ x: p.x * w - pSize / 2, y: p.y * h - pSize / 2 });

  useEffect(() => {
    if (w) xy.setValue(toPx(POS.rest));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w]);

  const move = (p: Pt, ms: number) =>
    new Promise<void>((resolve) =>
      Animated.timing(xy, { toValue: toPx(p), duration: ms, easing: Easing.inOut(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(() => resolve()),
    );
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  /** Планшетка проводит ответ: по буквам или в зону ДА / НЕТ / ПРОЩАЙ */
  const spell = async (text: string, kind: OuijaKind) => {
    setSpelled('');
    if (kind !== 'word') {
      const key = kind === 'yes' ? 'ДА' : kind === 'no' ? 'НЕТ' : 'ПРОЩАЙ';
      await move(POS[key], 1100);
      if (!alive.current) return;
      setActive(key);
      setSpelled(key);
      await wait(1200);
      setActive(null);
      await move(POS.rest, 900);
      return;
    }
    const chars = text.split('');
    const letters = chars.filter((c) => c !== ' ').length || 1;
    const step = Math.max(380, Math.min(700, 9000 / letters));
    let acc = '';
    for (const ch of chars) {
      if (!alive.current) return;
      if (ch === ' ') {
        acc += ' ';
        setSpelled(acc);
        await move(POS.rest, step * 0.8);
        continue;
      }
      const p = POS[ch];
      if (!p) continue;
      await move(p, step);
      setActive(ch);
      acc += ch;
      setSpelled(acc);
      await wait(Math.max(220, step * 0.45));
      setActive(null);
    }
    await move(POS.rest, 900);
  };

  const ask = async () => {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setError(null);
    setNote(undefined);
    setSpelled('');
    try {
      const chart = useChart && reading ? reading : null;
      const res = await run(
        (srv) =>
          callAi<{ text: string; kind: OuijaKind }>(srv, '/v1/ouija', {
            question: q,
            ...(chart ? { context: buildAiContext(chart) } : {}),
            history: session.slice(-6).map((s) => ({ q: s.q, a: s.a })),
          }),
        () => demoOuija(q, chart),
      );
      setQuestion('');
      setNote(res.note);
      await spell(res.value.text, res.value.kind);
      if (alive.current) setSession((s) => [...s, { q, a: res.value.text, kind: res.value.kind, demo: res.demo }]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const onLayout = (e: LayoutChangeEvent) => setW(Math.min(e.nativeEvent.layout.width, 640));
  const letterSize = Math.max(13, w * 0.045);
  const glyph = (key: string, label = key, size = letterSize, extra = {}) => {
    const p = POS[key];
    const on = active === key;
    return (
      <Text
        key={key}
        style={{
          position: 'absolute',
          left: p.x * w - 40,
          top: p.y * h - size * 0.7,
          width: 80,
          textAlign: 'center',
          fontFamily: F.displayBold,
          fontSize: size,
          color: on ? '#FFF4CF' : '#3B2A12',
          textShadowColor: on ? 'rgba(255,220,140,0.95)' : 'transparent',
          textShadowRadius: on ? 12 : 0,
          ...extra,
        }}
      >
        {label}
      </Text>
    );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Уиджа' }} />
      <Row gap={8} style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Chip label="Развлечение" tone="violet" />
        <Text style={{ color: C.muted, fontSize: 12 }}>сеансы не сохраняются</Text>
      </Row>

      <View onLayout={onLayout} style={{ width: '100%', alignItems: 'center' }}>
        {w > 0 && (
          <View style={{ width: w, height: h, borderRadius: 22, overflow: 'hidden', borderWidth: 2, borderColor: '#7A5A2A' }}>
            <Svg width={w} height={h} style={{ position: 'absolute' }}>
              <Defs>
                <RadialGradient id="wood" cx="50%" cy="45%" r="70%">
                  <Stop offset="0" stopColor="#E9CF98" />
                  <Stop offset="0.7" stopColor="#C9A465" />
                  <Stop offset="1" stopColor="#8E6A35" />
                </RadialGradient>
              </Defs>
              <Path d={`M0 0 H${w} V${h} H0 Z`} fill="url(#wood)" />
              {/* Солнце и луна */}
              <Circle cx={w * 0.15} cy={h * 0.12} r={w * 0.055} fill="none" stroke="#5A4120" strokeWidth={1.2} opacity={0.5} />
              <Path d={`M ${w * 0.82} ${h * 0.05} a ${w * 0.05} ${w * 0.05} 0 1 0 ${w * 0.06} ${h * 0.13} a ${w * 0.04} ${w * 0.04} 0 1 1 -${w * 0.06} -${h * 0.13}`} fill="#5A4120" opacity={0.18} />
              <Path d={`M ${w * 0.06} ${h * 0.86} H ${w * 0.94}`} stroke="#5A4120" strokeWidth={1} opacity={0.35} />
              <Path d={`M ${w * 0.06} ${h * 0.28} H ${w * 0.94}`} stroke="#5A4120" strokeWidth={1} opacity={0.35} />
            </Svg>
            {glyph('ДА', 'ДА', letterSize * 1.4)}
            {glyph('НЕТ', 'НЕТ', letterSize * 1.4)}
            {[...ROW1, ...ROW2].map((l) => glyph(l))}
            {DIGITS.map((d) => glyph(d, d, letterSize * 0.85))}
            {glyph('ПРОЩАЙ', 'ПРОЩАЙ', letterSize * 1.15, { width: 160, left: POS['ПРОЩАЙ'].x * w - 80 })}

            {/* Планшетка */}
            <Animated.View pointerEvents="none" style={{ position: 'absolute', width: pSize, height: pSize, transform: xy.getTranslateTransform() }}>
              <Svg width={pSize} height={pSize} viewBox="0 0 100 100">
                <Path d="M50 4 C 78 4, 96 36, 92 62 C 88 86, 66 96, 50 96 C 34 96, 12 86, 8 62 C 4 36, 22 4, 50 4 Z" fill="rgba(40,26,10,0.78)" stroke="#E9CF98" strokeWidth={2.5} />
                <Circle cx={50} cy={50} r={17} fill="rgba(255,240,200,0.14)" stroke="#F2DC9E" strokeWidth={2.5} />
                <Circle cx={50} cy={50} r={2} fill="#F2DC9E" />
              </Svg>
            </Animated.View>
          </View>
        )}
      </View>

      <Card strong style={{ alignItems: 'center', minHeight: 70, justifyContent: 'center', gap: 4 }}>
        {spelled || busy ? (
          <Text style={{ color: C.goldLight, fontFamily: F.displayBold, fontSize: 28, letterSpacing: 4, textAlign: 'center' }}>{spelled || '…'}</Text>
        ) : (
          <Text style={{ color: C.faint, fontSize: 13 }}>Задайте вопрос — и следите за планшеткой</Text>
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Ваш вопрос духу доски…"
          placeholderTextColor={C.faint}
          selectionColor={C.gold}
          maxLength={300}
          editable={!busy}
          onSubmitEditing={ask}
          returnKeyType="send"
          style={{ color: C.text, fontSize: 16, borderWidth: 1, borderColor: C.border, borderRadius: R.input, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: 'rgba(10,9,24,0.6)' }}
        />
        <Button title={busy ? 'Планшетка движется…' : 'Спросить'} icon="☾" onPress={ask} disabled={busy || !question.trim()} />
        {self && (
          <Pressable onPress={() => setUseChart((v) => !v)} accessibilityRole="switch" accessibilityState={{ checked: useChart }} hitSlop={6}>
            <Text style={{ color: C.muted, fontSize: 13 }}>
              <Text style={{ color: useChart ? C.gold : C.faint }}>{useChart ? '◉' : '○'} </Text>
              Учитывать карту: {self.birth.firstName}
            </Text>
          </Pressable>
        )}
        {error && <P small style={{ color: C.danger }}>{error}</P>}
        <DemoNote text={note} />
      </Card>

      {session.length > 0 && (
        <Card style={{ gap: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.gold, fontSize: 11, letterSpacing: 1.6, fontWeight: '700' }}>ЭТОТ СЕАНС</Text>
            <Text onPress={() => setSession([])} style={{ color: C.muted, fontSize: 12 }} accessibilityRole="button">
              Очистить
            </Text>
          </Row>
          {[...session].reverse().map((s, i) => (
            <View key={i} style={{ gap: 2, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}>
              <Text style={{ color: C.muted, fontSize: 13 }}>{s.q}</Text>
              <Row gap={8} style={{ alignItems: 'center' }}>
                <Text style={{ color: C.goldLight, fontWeight: '700', letterSpacing: 2 }}>{s.a}</Text>
                <AiBadge demo={s.demo} />
              </Row>
            </View>
          ))}
        </Card>
      )}

      <P small muted style={{ textAlign: 'center', color: C.faint }}>
        Уиджа здесь — атмосферная игра. Доска не общается с духами и не предсказывает будущее; на вопросы о смерти и болезнях она не
        отвечает.
      </P>
    </Screen>
  );
}
