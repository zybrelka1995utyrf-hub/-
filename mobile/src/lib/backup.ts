import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { readPlanBase64, storePlan } from './planStore';
import { parseBackup, PREFIX, SETTINGS_KEY, SPACES_KEY, summarize, type Backup, type BackupSummary } from './backupFormat';

export { parseBackup, summarize, type Backup, type BackupSummary };

/**
 * Резервная копия всех данных приложения в одном JSON-файле:
 * профили, пары, помещения с фото планов, настройки и ИИ-тексты.
 * Код доступа к ИИ-серверу в копию не попадает.
 */
export async function buildBackup(): Promise<Backup> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
  const pairs = await AsyncStorage.multiGet(keys);
  const items: Record<string, string> = {};
  for (const [k, v] of pairs) if (v != null) items[k] = v;
  if (items[SETTINGS_KEY]) {
    try {
      const s = JSON.parse(items[SETTINGS_KEY]);
      if (s.ai) s.ai = { ...s.ai, code: '' };
      items[SETTINGS_KEY] = JSON.stringify(s);
    } catch {
      delete items[SETTINGS_KEY];
    }
  }
  const plans: Record<string, string> = {};
  if (items[SPACES_KEY]) {
    const spaces = JSON.parse(items[SPACES_KEY]) as { id: string; plan: { uri: string } | null }[];
    for (const s of spaces) {
      if (!s.plan) continue;
      try {
        plans[s.id] = await readPlanBase64(s.plan.uri);
      } catch {
        // файл плана потерян — помещение сохранится без него
      }
    }
    // В самой копии ссылки на файлы не нужны: при восстановлении они создаются заново
    items[SPACES_KEY] = JSON.stringify(spaces.map((s) => (s.plan ? { ...s, plan: { ...s.plan, uri: '' } } : s)));
  }
  return { app: 'sozvezdie', version: 1, createdAt: new Date().toISOString(), items, plans };
}

const fileName = () => `sozvezdie-${new Date().toISOString().slice(0, 10)}.json`;

/** Сохранить копию: в браузере — скачать файл, на телефоне — «Поделиться» (Файлы, Диск, почта, мессенджер) */
export async function exportBackup(): Promise<BackupSummary> {
  const b = await buildBackup();
  const json = JSON.stringify(b);
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return summarize(b);
  }
  const uri = `${FS.cacheDirectory}${fileName()}`;
  await FS.writeAsStringAsync(uri, json);
  if (!(await Sharing.isAvailableAsync())) throw new Error('На этом устройстве недоступна функция «Поделиться».');
  await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Резервная копия «Созвездия»', UTI: 'public.json' });
  return summarize(b);
}

/** Выбрать файл копии. null — пользователь передумал */
export async function pickBackup(): Promise<Backup | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  const text = a.file ? await a.file.text() : await FS.readAsStringAsync(a.uri);
  return parseBackup(text);
}

/** Заменить все данные приложения содержимым копии. Код ИИ-сервера на этом телефоне сохраняется. */
export async function restoreBackup(b: Backup): Promise<void> {
  const items = { ...b.items };
  // Код доступа к серверу в копии пустой — оставляем текущий
  const curSettings = await AsyncStorage.getItem(SETTINGS_KEY);
  if (items[SETTINGS_KEY]) {
    try {
      const s = JSON.parse(items[SETTINGS_KEY]);
      const cur = curSettings ? JSON.parse(curSettings) : null;
      if (cur?.ai?.code && s.ai && s.ai.url === cur.ai.url) s.ai.code = cur.ai.code;
      items[SETTINGS_KEY] = JSON.stringify(s);
    } catch {
      delete items[SETTINGS_KEY];
    }
  }
  if (items[SPACES_KEY]) {
    const spaces = JSON.parse(items[SPACES_KEY]) as { id: string; plan: { uri: string } | null }[];
    for (const s of spaces) {
      if (!s.plan) continue;
      const data = b.plans[s.id];
      s.plan = data ? { ...s.plan, uri: await storePlan(s.id, data) } : null;
    }
    items[SPACES_KEY] = JSON.stringify(spaces);
  }
  const old = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
  // Старые файлы планов больше не нужны
  const oldSpaces = await AsyncStorage.getItem(SPACES_KEY);
  await AsyncStorage.multiRemove(old);
  await AsyncStorage.multiSet(Object.entries(items));
  if (oldSpaces && Platform.OS !== 'web') {
    try {
      for (const s of JSON.parse(oldSpaces) as { plan: { uri: string } | null }[]) {
        if (s.plan?.uri && !s.plan.uri.startsWith('data:')) await FS.deleteAsync(s.plan.uri, { idempotent: true }).catch(() => {});
      }
    } catch {
      // не страшно: останется лишний файл
    }
  }
}
