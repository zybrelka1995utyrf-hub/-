import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface Photo {
  uri: string;
  base64: string;
  mediaType: 'image/jpeg';
  width?: number;
  height?: number;
}

/** Сделать или выбрать фото, уменьшить до 1400 px и сжать в JPEG. Фото остаётся только в памяти экрана. */
export async function pickPhoto(source: 'camera' | 'library'): Promise<{ photo?: Photo; error?: string }> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return { error: 'Нет доступа к камере. Разрешите его в настройках телефона или выберите фото из галереи.' };
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsEditing: false, exif: false };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets?.[0]) return {};
    const a = res.assets[0];
    const ctx = ImageManipulator.manipulate(a.uri);
    if ((a.width ?? 0) > 1400 || (a.height ?? 0) > 1400) {
      if ((a.width ?? 0) >= (a.height ?? 0)) ctx.resize({ width: 1400 });
      else ctx.resize({ height: 1400 });
    }
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.82, base64: true });
    if (!out.base64) return { error: 'Не удалось прочитать фото.' };
    return { photo: { uri: out.uri, base64: out.base64, mediaType: 'image/jpeg', width: img.width, height: img.height } };
  } catch (e) {
    return { error: `Не удалось получить фото: ${e instanceof Error ? e.message : String(e)}` };
  }
}
