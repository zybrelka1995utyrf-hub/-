import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { Button, Card, Eyebrow, P } from '@/components/ui';
import { exportBackup, pickBackup, restoreBackup, summarize, type Backup } from '@/lib/backup';
import { useDataReload } from '@/storage/reload';
import { C } from '@/theme';

const fmtWhen = (iso: string) => new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function confirmReplace(text: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`Заменить данные?\n\n${text}`)) onYes();
    return;
  }
  Alert.alert('Заменить данные?', text, [
    { text: 'Отмена', style: 'cancel' },
    { text: 'Заменить', style: 'destructive', onPress: onYes },
  ]);
}

/** Резервная копия: всё хранится только на телефоне, поэтому даём выгрузить и вернуть данные */
export function BackupCard() {
  const reload = useDataReload();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const doExport = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const s = await exportBackup();
      setMsg({ ok: true, text: `Копия готова: профилей ${s.profiles}, пар ${s.pairs}, помещений ${s.spaces}, планов ${s.plans}. Сохраните файл в надёжное место.` });
    } catch (e) {
      setMsg({ ok: false, text: `Не удалось сохранить копию: ${e instanceof Error ? e.message : String(e)}` });
    } finally {
      setBusy(false);
    }
  };

  const apply = async (b: Backup) => {
    setBusy(true);
    try {
      await restoreBackup(b);
      router.replace('/');
      reload();
    } catch (e) {
      setBusy(false);
      setMsg({ ok: false, text: `Не удалось восстановить: ${e instanceof Error ? e.message : String(e)}` });
    }
  };

  const doImport = async () => {
    setMsg(null);
    try {
      const b = await pickBackup();
      if (!b) return;
      const s = summarize(b);
      confirmReplace(
        `Копия от ${fmtWhen(s.createdAt)}: профилей ${s.profiles}, пар ${s.pairs}, помещений ${s.spaces}. Все текущие данные на этом устройстве будут заменены ею.`,
        () => void apply(b),
      );
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <Eyebrow>Резервная копия</Eyebrow>
      <P small muted>
        Все данные хранятся только на этом устройстве. Сохраните копию — пригодится при смене телефона или переустановке. В копию входят профили, пары, помещения с
        планами, настройки и ИИ-тексты. Код доступа к ИИ-серверу в неё не попадает.
      </P>
      <View style={{ gap: 8 }}>
        <Button title="Сохранить копию" icon="⇩" variant="ghost" onPress={doExport} disabled={busy} />
        <Button title="Восстановить из копии" icon="⇧" variant="ghost" onPress={doImport} disabled={busy} />
      </View>
      {msg && (
        <P small style={{ color: msg.ok ? C.ok : C.danger }}>
          {msg.text}
        </P>
      )}
    </Card>
  );
}
