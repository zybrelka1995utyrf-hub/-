import { Alert, Platform } from 'react-native';

/** Подтверждение удаления: на вебе — window.confirm, на телефоне — системный диалог */
export function confirmDelete(title: string, msg: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${msg}`)) onYes();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Отмена', style: 'cancel' },
    { text: 'Удалить', style: 'destructive', onPress: onYes },
  ]);
}
