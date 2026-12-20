import { Platform } from 'react-native';
import * as FS from 'expo-file-system/legacy';

/**
 * Планы помещений хранятся только на телефоне: в папке приложения (Android/iOS)
 * или внутри данных браузера (веб-версия).
 */
export async function storePlan(spaceId: string, base64: string): Promise<string> {
  if (Platform.OS === 'web' || !FS.documentDirectory) return `data:image/jpeg;base64,${base64}`;
  const dir = `${FS.documentDirectory}plans/`;
  await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const uri = `${dir}${spaceId}-${Date.now()}.jpg`;
  await FS.writeAsStringAsync(uri, base64, { encoding: FS.EncodingType.Base64 });
  return uri;
}

export async function deletePlan(uri: string | null | undefined) {
  if (!uri || uri.startsWith('data:') || Platform.OS === 'web') return;
  await FS.deleteAsync(uri, { idempotent: true }).catch(() => {});
}

/** Фото плана в base64 — только для отправки на ИИ-сервер, когда пользователь это разрешил */
export async function readPlanBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:')) return uri.slice(uri.indexOf(',') + 1);
  return FS.readAsStringAsync(uri, { encoding: FS.EncodingType.Base64 });
}
