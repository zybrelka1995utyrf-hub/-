// Пиксели фото для распознавания линий (телефон): уменьшаем снимок и раскодируем JPEG прямо в приложении.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';
import type { Pixels } from '@/engine/palmVision';

const SIDE = 720;

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function loadPixels(uri: string, width?: number, height?: number): Promise<Pixels> {
  const ctx = ImageManipulator.manipulate(uri);
  if (width && height) ctx.resize(width >= height ? { width: Math.min(SIDE, width) } : { height: Math.min(SIDE, height) });
  else ctx.resize({ width: SIDE });
  const img = await ctx.renderAsync();
  const res = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.9, base64: true });
  const raw = jpeg.decode(b64ToBytes(res.base64 ?? ''), { useTArray: true, formatAsRGBA: true });
  return { width: raw.width, height: raw.height, data: raw.data };
}
