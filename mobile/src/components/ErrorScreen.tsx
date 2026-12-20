import { router, type ErrorBoundaryProps } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, H2, P } from '@/components/ui';
import { C } from '@/theme';

/** Экран вместо «белого листа», если что-то сломалось при расчёте или отрисовке */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 80, gap: 14 }}>
        <Card strong style={{ gap: 12 }}>
          <Text style={{ color: C.gold, fontSize: 28, textAlign: 'center' }}>☾</Text>
          <H2 style={{ textAlign: 'center' }}>Что-то пошло не так</H2>
          <P small muted style={{ textAlign: 'center' }}>
            Этот экран не удалось показать. Ваши данные в порядке — они хранятся отдельно. Попробуйте ещё раз или вернитесь на главный экран.
          </P>
          <Button title="Попробовать снова" icon="↻" onPress={() => void retry()} />
          <Button title="На главный экран" variant="ghost" onPress={() => router.replace('/')} />
          <Text selectable style={{ color: C.faint, fontSize: 11 }}>
            Техническая подробность: {error.message}
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}
