import { useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StarField } from './StarField';
import { C, F, R } from '@/theme';

export function Screen({ children, scroll = true, padded = true }: { children: ReactNode; scroll?: boolean; padded?: boolean }) {
  const inner = padded ? { padding: 16, paddingBottom: 48, gap: 14 } : undefined;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StarField />
      <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']}>
        {scroll ? (
          <ScrollView contentContainerStyle={[inner, styles.maxW]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, inner, styles.maxW]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

export function Card({ children, style, strong }: { children: ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  return <View style={[styles.card, strong && { backgroundColor: C.cardStrong, borderColor: C.borderStrong }, style]}>{children}</View>;
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h1, style]}>{children}</Text>;
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h2, style]}>{children}</Text>;
}

export function Eyebrow({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.eyebrow, style]}>{children}</Text>;
}

export function P({ children, style, muted, small }: { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean; small?: boolean }) {
  return <Text style={[styles.p, muted && { color: C.muted }, small && { fontSize: 13, lineHeight: 19 }, style]}>{children}</Text>;
}

export function SectionTitle({ title, subtitle, icon }: { title: string; subtitle?: string; icon?: string }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon ? <Text style={{ color: C.gold, fontSize: 16 }}>{icon}</Text> : null}
        <H2>{title}</H2>
      </View>
      {subtitle ? <P muted small style={{ marginTop: 2 }}>{subtitle}</P> : null}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  icon,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        primary ? styles.btnPrimary : variant === 'danger' ? styles.btnDanger : styles.btnGhost,
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.8 },
        style,
      ]}
    >
      {icon ? <Text style={[styles.btnText, { color: primary ? C.bg : C.gold }]}>{icon}</Text> : null}
      <Text style={[styles.btnText, { color: primary ? C.bg : variant === 'danger' ? C.danger : C.goldLight }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  tone = 'gold',
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  tone?: 'gold' | 'violet' | 'plain';
  style?: StyleProp<ViewStyle>;
}) {
  const bg = active ? (tone === 'violet' ? C.violet : C.gold) : tone === 'violet' ? C.violetSoft : C.goldSoft;
  const color = active ? C.bg : tone === 'violet' ? '#CDBEFF' : C.goldLight;
  const content = (
    <View style={[styles.chip, { backgroundColor: bg, borderColor: active ? 'transparent' : C.border }, style]}>
      <Text style={{ color, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }} hitSlop={4}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

export function Field({
  label,
  hint,
  error,
  ...props
}: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={C.faint}
        selectionColor={C.gold}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && { borderColor: C.gold },
          error ? { borderColor: C.danger } : null,
          props.style,
        ]}
      />
      {error ? <Text style={{ color: C.danger, fontSize: 12 }}>{error}</Text> : hint ? <Text style={{ color: C.faint, fontSize: 12 }}>{hint}</Text> : null}
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.segItem, active && { backgroundColor: C.gold }]}
          >
            <Text style={{ color: active ? C.bg : C.muted, fontWeight: '600' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}
    >
      <View style={[styles.toggle, value && { backgroundColor: C.gold, borderColor: C.gold }]}>
        <View style={[styles.knob, value && { transform: [{ translateX: 18 }], backgroundColor: C.bg }]} />
      </View>
      <Text style={{ color: C.text, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Accordion({
  title,
  subtitle,
  icon,
  children,
  initiallyOpen = false,
}: {
  title: string;
  subtitle?: string;
  icon?: string;
  children: ReactNode;
  initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <Card style={{ padding: 0 }}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 }}
      >
        {icon ? (
          <View style={styles.iconBubble}>
            <Text style={{ color: C.gold, fontSize: 18 }}>{icon}</Text>
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={styles.h3}>{title}</Text>
          {subtitle ? <P muted small style={{ marginTop: 4 }}>{subtitle}</P> : null}
        </View>
        <Text style={{ color: C.gold, fontSize: 18, transform: [{ rotate: open ? '180deg' : '0deg' }] }}>⌄</Text>
      </Pressable>
      {open ? <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 12 }}>{children}</View> : null}
    </Card>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: C.border, marginVertical: 4 }} />;
}

export function KeyValue({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 }}>
      <Text style={{ color: C.muted, fontSize: 14, flexShrink: 1 }}>{k}</Text>
      <Text style={{ color: accent ? C.goldLight : C.text, fontSize: 14, fontWeight: '600', textAlign: 'right', flexShrink: 1 }}>{v}</Text>
    </View>
  );
}

export function Disclaimer() {
  return (
    <P muted small style={{ textAlign: 'center', marginTop: 8, color: C.faint }}>
      Для самопознания и развлечения. Эзотерические системы не имеют научного подтверждения и не заменяют советов врача, психолога или юриста.
    </P>
  );
}

const styles = StyleSheet.create({
  maxW: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  card: {
    backgroundColor: C.card,
    borderRadius: R.card,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
  },
  h1: { fontFamily: F.displayBold, fontSize: 34, color: C.goldLight, lineHeight: 38 },
  h2: { fontFamily: F.display, fontSize: 24, color: C.goldLight, lineHeight: 28 },
  h3: { fontFamily: F.display, fontSize: 20, color: C.text, lineHeight: 24 },
  eyebrow: { color: C.gold, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', fontWeight: '700' },
  p: { color: C.text, fontSize: 15, lineHeight: 23 },
  label: { color: C.muted, fontSize: 13, fontWeight: '600' },
  input: {
    backgroundColor: 'rgba(10, 9, 24, 0.6)',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: R.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: C.text,
    fontSize: 16,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
  },
  btnPrimary: { backgroundColor: C.gold },
  btnGhost: { borderWidth: 1, borderColor: C.borderStrong },
  btnDanger: { borderWidth: 1, borderColor: 'rgba(226,118,143,0.5)' },
  btnText: { fontSize: 16, fontWeight: '700' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: R.chip, borderWidth: 1 },
  segment: {
    flexDirection: 'row',
    backgroundColor: 'rgba(10, 9, 24, 0.6)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 3,
  },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 9 },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.borderStrong,
    padding: 3,
    justifyContent: 'center',
  },
  knob: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.gold },
  iconBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
});
