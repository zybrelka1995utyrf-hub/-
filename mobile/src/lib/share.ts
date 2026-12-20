import { Platform, Share } from 'react-native';

/** Поделиться текстом. В браузере без системного меню — копируем в буфер обмена. */
export async function shareText(title: string, message: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined;
      if (nav?.share) {
        await nav.share({ title, text: message });
        return 'shared';
      }
      await nav?.clipboard?.writeText(message);
      return 'copied';
    }
    await Share.share({ title, message });
    return 'shared';
  } catch {
    return 'failed';
  }
}
