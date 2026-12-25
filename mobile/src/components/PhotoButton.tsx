import type { StyleProp, ViewStyle } from 'react-native';
import { Button } from '@/components/ui';
import { pickPhoto, type Photo } from '@/lib/ai/images';

export interface PhotoButtonProps {
  source: 'camera' | 'library';
  title: string;
  icon?: string;
  variant?: 'primary' | 'ghost' | 'danger';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  onResult: (r: { photo?: Photo; error?: string }) => void;
}

/** Кнопка «Камера» / «Галерея». На телефоне — системный выбор фото, в браузере — см. PhotoButton.web.tsx */
export function PhotoButton({ source, onResult, ...btn }: PhotoButtonProps) {
  return <Button {...btn} onPress={() => pickPhoto(source).then(onResult)} />;
}
