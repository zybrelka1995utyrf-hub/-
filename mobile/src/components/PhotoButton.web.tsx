// В браузере окно выбора файла открывается только от настоящего нажатия на поле <input type="file">.
// Программный «клик» (как делает expo-image-picker) телефонные браузеры, встроенные окна приложений
// и страницы во фрейме часто молча блокируют. Поэтому прозрачное поле лежит прямо поверх кнопки.
import { createElement, type ChangeEvent } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/ui';
import type { Photo } from '@/lib/ai/images';
import type { PhotoButtonProps } from './PhotoButton';

const MAX = 1400;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('decode'));
    img.src = url;
  });
}

/** Уменьшить до 1400 px и сжать в JPEG — как на телефоне */
export async function photoFromFile(file: File): Promise<{ photo?: Photo; error?: string }> {
  if (file.type && !file.type.startsWith('image/')) return { error: 'Это не фото. Выберите изображение (JPEG или PNG).' };
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const w0 = img.naturalWidth || img.width;
    const h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw new Error('size');
    const k = Math.min(1, MAX / Math.max(w0, h0));
    const width = Math.round(w0 * k);
    const height = Math.round(h0 * k);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    const base64 = dataUrl.split(',')[1] ?? '';
    if (!base64) throw new Error('encode');
    return { photo: { uri: dataUrl, base64, mediaType: 'image/jpeg', width, height } };
  } catch {
    return {
      error: /heic|heif/i.test(file.type || file.name)
        ? 'Этот браузер не открывает фото в формате HEIC. Выберите JPEG или сфотографируйте через кнопку «Камера».'
        : 'Не удалось открыть это фото. Попробуйте другое (JPEG или PNG).',
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PhotoButton({ source, onResult, style, disabled, ...btn }: PhotoButtonProps) {
  const onChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const r = await photoFromFile(file);
    input.value = ''; // чтобы можно было выбрать тот же файл ещё раз
    onResult(r);
  };
  return (
    <View style={[{ position: 'relative' }, style]}>
      <Button {...btn} disabled={disabled} />
      {createElement('input', {
        type: 'file',
        accept: 'image/*',
        ...(source === 'camera' ? { capture: 'environment' } : {}),
        disabled,
        onChange,
        'aria-label': btn.title,
        title: btn.title,
        'data-testid': `photo-${source}`,
        style: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: disabled ? 'default' : 'pointer', fontSize: 0 },
      })}
    </View>
  );
}
