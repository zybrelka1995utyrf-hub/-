import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, PanResponder, Pressable, Text, View } from 'react-native';
import type { Side } from '@/engine/fengshui';
import type { Space } from '@/storage/pairs';
import { C } from '@/theme';

const EDGE: Record<Side, object> = {
  top: { top: -3, left: 0, right: 0, height: 5 },
  bottom: { bottom: -3, left: 0, right: 0, height: 5 },
  left: { left: -3, top: 0, bottom: 0, width: 5 },
  right: { right: -3, top: 0, bottom: 0, width: 5 },
};
const LABEL_POS: Record<Side, object> = {
  top: { top: -22, left: 0, right: 0, alignItems: 'center' },
  bottom: { bottom: -22, left: 0, right: 0, alignItems: 'center' },
  left: { left: -2, top: '50%', transform: [{ translateX: -40 }, { translateY: -8 }, { rotate: '-90deg' }], width: 80, alignItems: 'center' },
  right: { right: -2, top: '50%', transform: [{ translateX: 40 }, { translateY: -8 }, { rotate: '90deg' }], width: 80, alignItems: 'center' },
};

type Grid = Space['grid'];
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Обработчик жестов создаётся один раз; актуальные колбэки подставляются после каждой отрисовки */
function makeResponder() {
  let cur = { onStart: () => {}, onMove: (_dx: number, _dy: number) => {} };
  const pr = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => cur.onStart(),
    onPanResponderMove: (_, g) => cur.onMove(g.dx, g.dy),
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
  });
  return { pr, cb: { set: (c: typeof cur) => (cur = c) } };
}

/** Ручка, которую тянут пальцем (или мышью в браузере) */
function Handle({ onStart, onMove, label, icon, style }: { onStart: () => void; onMove: (dx: number, dy: number) => void; label: string; icon: string; style: object }) {
  const [{ pr, cb: setCb }] = useState(makeResponder);
  useEffect(() => {
    setCb.set({ onStart, onMove });
  });
  return (
    <View
      {...pr.panHandlers}
      accessibilityLabel={label}
      style={[{ position: 'absolute', width: 34, height: 34, borderRadius: 17, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg, cursor: 'grab' } as object, style]}
    >
      <Text style={{ color: C.bg, fontWeight: '900', fontSize: 15 }}>{icon}</Text>
    </View>
  );
}

/**
 * План помещения с сеткой 3×3 поверх. Без плана — просто сетка.
 * Подсвечены стороны: фасад (золото) и вход (фиолетовый).
 */
export function PlanGrid({
  plan,
  grid,
  width,
  facingSide,
  entranceSide,
  selected,
  onCell,
  renderCell,
  cellLabel,
  onGridChange,
  dim = 0.35,
}: {
  plan: Space['plan'];
  grid: Space['grid'];
  width: number;
  facingSide?: Side;
  entranceSide?: Side;
  selected?: number | null;
  onCell?: (i: number) => void;
  renderCell: (i: number) => ReactNode;
  cellLabel?: (i: number) => string;
  /** Если задано — сетку можно двигать и растягивать ручками */
  onGridChange?: (g: Grid) => void;
  /** Затемнение клеток, чтобы текст читался поверх плана */
  dim?: number;
}) {
  const pad = 24;
  const W = width - pad * 2;
  const H = plan ? Math.round((W * plan.height) / plan.width) : W;
  const g = plan ? grid : { x: 0, y: 0, w: 1, h: 1 };
  const gx = g.x * W;
  const gy = g.y * H;
  const gw = g.w * W;
  const gh = g.h * H;
  const start = useRef<Grid>(g);
  const begin = () => {
    start.current = grid;
  };
  const moveBy = (dx: number, dy: number) => {
    const s0 = start.current;
    onGridChange?.({ ...s0, x: clamp(s0.x + dx / W, 0, 1 - s0.w), y: clamp(s0.y + dy / H, 0, 1 - s0.h) });
  };
  const resizeBR = (dx: number, dy: number) => {
    const s0 = start.current;
    onGridChange?.({ ...s0, w: clamp(s0.w + dx / W, 0.2, 1 - s0.x), h: clamp(s0.h + dy / H, 0.2, 1 - s0.y) });
  };
  const resizeTL = (dx: number, dy: number) => {
    const s0 = start.current;
    const x = clamp(s0.x + dx / W, 0, s0.x + s0.w - 0.2);
    const y = clamp(s0.y + dy / H, 0, s0.y + s0.h - 0.2);
    onGridChange?.({ x, y, w: s0.x + s0.w - x, h: s0.y + s0.h - y });
  };
  const editable = !!plan && !!onGridChange;
  return (
    <View style={{ width, height: H + pad * 2, padding: pad }}>
      <View style={{ width: W, height: H, borderRadius: 8, overflow: 'visible' }}>
        {plan ? (
          <Image source={{ uri: plan.uri }} style={{ position: 'absolute', width: W, height: H, borderRadius: 8 }} resizeMode="stretch" accessibilityLabel="План помещения" />
        ) : null}
        <View style={{ position: 'absolute', left: gx, top: gy, width: gw, height: gh, borderWidth: 1, borderColor: C.borderStrong }}>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap' }}>
            {Array.from({ length: 9 }, (_, i) => (
              <Pressable
                key={i}
                disabled={!onCell}
                onPress={() => onCell?.(i)}
                accessibilityRole={onCell ? 'button' : undefined}
                accessibilityLabel={cellLabel?.(i)}
                style={{
                  width: '33.333%',
                  height: '33.333%',
                  borderWidth: selected === i ? 2 : 0.5,
                  borderColor: selected === i ? C.text : C.border,
                  backgroundColor: plan ? `rgba(18,15,38,${dim})` : 'rgba(255,255,255,0.03)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 2,
                }}
              >
                {renderCell(i)}
              </Pressable>
            ))}
          </View>
          {entranceSide && entranceSide !== facingSide && <View style={[{ position: 'absolute', backgroundColor: C.violet, borderRadius: 3 }, EDGE[entranceSide]]} />}
          {facingSide && <View style={[{ position: 'absolute', backgroundColor: C.gold, borderRadius: 3 }, EDGE[facingSide]]} />}
          {facingSide && (
            <View style={[{ position: 'absolute' }, LABEL_POS[facingSide]]} pointerEvents="none">
              <Text style={{ color: C.gold, fontSize: 11, fontWeight: '800' }}>
                ФАСАД{entranceSide === facingSide ? ' · ВХОД' : ''}
              </Text>
            </View>
          )}
          {entranceSide && entranceSide !== facingSide && (
            <View style={[{ position: 'absolute' }, LABEL_POS[entranceSide]]} pointerEvents="none">
              <Text style={{ color: C.violet, fontSize: 11, fontWeight: '800' }}>ВХОД</Text>
            </View>
          )}
          {editable && (
            <>
              <Handle label="Перетащить сетку" icon="✥" onStart={begin} onMove={moveBy} style={{ right: -17, top: -17 }} />
              <Handle label="Растянуть сетку от правого нижнего угла" icon="⤡" onStart={begin} onMove={resizeBR} style={{ right: -17, bottom: -17 }} />
              <Handle label="Растянуть сетку от левого верхнего угла" icon="⤡" onStart={begin} onMove={resizeTL} style={{ left: -17, top: -17 }} />
            </>
          )}
        </View>
      </View>
    </View>
  );
}
