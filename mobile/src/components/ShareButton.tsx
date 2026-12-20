import { useState } from 'react';
import { Button, P } from '@/components/ui';
import { shareText } from '@/lib/share';
import { C } from '@/theme';

export function ShareButton({ title, label = 'Поделиться', make }: { title: string; label?: string; make: () => string }) {
  const [note, setNote] = useState<string | null>(null);
  return (
    <>
      <Button
        title={label}
        icon="↗"
        variant="ghost"
        onPress={async () => {
          const r = await shareText(title, make());
          setNote(r === 'copied' ? 'Текст скопирован — вставьте его в сообщение.' : r === 'failed' ? 'Не получилось поделиться.' : null);
        }}
      />
      {note && (
        <P small style={{ color: note.startsWith('Текст') ? C.ok : C.danger, textAlign: 'center' }}>
          {note}
        </P>
      )}
    </>
  );
}
