import { Fragment } from 'react';
import { Text, View } from 'react-native';
import { C, F } from '@/theme';

/** Простой Markdown: ## заголовки, **жирный**, списки «- », абзацы. */
function Inline({ text, color = C.text }: { text: string; color?: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} style={{ fontWeight: '700', color: C.goldLight }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          <Fragment key={i}>{p.replace(/\*/g, '')}</Fragment>
        ),
      )}
    </>
  );
}

export function Markdown({ text, size = 15 }: { text: string; size?: number }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/);
  const out: React.ReactNode[] = [];
  blocks.forEach((block, bi) => {
    const lines = block.split('\n');
    let para: string[] = [];
    const flush = (k: string) => {
      if (!para.length) return;
      out.push(
        <Text key={k} style={{ color: C.text, fontSize: size, lineHeight: size * 1.55 }}>
          <Inline text={para.join(' ')} />
        </Text>,
      );
      para = [];
    };
    lines.forEach((ln, li) => {
      const k = `${bi}-${li}`;
      const h = /^#{1,4}\s+(.*)$/.exec(ln.trim());
      const li_ = /^\s*[-•*]\s+(.*)$/.exec(ln);
      if (h) {
        flush(`${k}p`);
        out.push(
          <Text key={k} style={{ fontFamily: F.display, fontSize: size + 8, color: C.goldLight, marginTop: out.length ? 10 : 0 }}>
            {h[1].replace(/\*/g, '')}
          </Text>,
        );
      } else if (li_) {
        flush(`${k}p`);
        out.push(
          <View key={k} style={{ flexDirection: 'row', gap: 8, paddingLeft: 4 }}>
            <Text style={{ color: C.gold, fontSize: size, lineHeight: size * 1.55 }}>•</Text>
            <Text style={{ color: C.text, fontSize: size, lineHeight: size * 1.55, flex: 1 }}>
              <Inline text={li_[1]} />
            </Text>
          </View>,
        );
      } else if (ln.trim()) para.push(ln.trim());
    });
    flush(`${bi}-end`);
  });
  return <View style={{ gap: 10 }}>{out}</View>;
}
