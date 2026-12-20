import { Modal, ScrollView, Text, View } from 'react-native';
import { Button, Eyebrow, H2, P } from '@/components/ui';
import { C, R } from '@/theme';

const SENT = ['Имя (только первое слово)', 'Результаты расчётов: знаки, числа, кин, накшатра, стихии', 'Для ладони — два фото руки', 'Ваши вопросы в чате и Уидже'];
const NOT_SENT = ['Фамилия и отчество', 'Дата, время и место рождения', 'Другие профили'];

export function ConsentModal({ visible, onAnswer }: { visible: boolean; onAnswer: (ok: boolean) => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => onAnswer(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(5,4,14,0.82)', justifyContent: 'center', padding: 18 }}>
        <View style={{ maxWidth: 520, width: '100%', alignSelf: 'center', backgroundColor: C.bg2, borderRadius: R.card, borderWidth: 1, borderColor: C.borderStrong, maxHeight: '90%' }}>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
            <Eyebrow>Перед первым запросом к ИИ</Eyebrow>
            <H2>Что уйдёт на сервер</H2>
            <P small muted>
              Чтобы ИИ мог ответить, приложение отправит на ваш сервер (а он — в сервис Claude компании Anthropic) только необходимое:
            </P>
            <View style={{ gap: 6 }}>
              {SENT.map((s) => (
                <Text key={s} style={{ color: C.text, fontSize: 14, lineHeight: 20 }}>
                  <Text style={{ color: C.ok }}>✓ </Text>
                  {s}
                </Text>
              ))}
            </View>
            <View style={{ gap: 6 }}>
              {NOT_SENT.map((s) => (
                <Text key={s} style={{ color: C.text, fontSize: 14, lineHeight: 20 }}>
                  <Text style={{ color: C.danger }}>✕ </Text>
                  Не отправляется: {s.toLowerCase()}
                </Text>
              ))}
            </View>
            <P small muted>
              Фото ладоней не сохраняются ни на сервере, ни в приложении — хранится только текст разбора. История ответов лежит на этом
              телефоне, её можно очистить в любой момент.
            </P>
            <Button title="Согласен, продолжить" onPress={() => onAnswer(true)} />
            <Button title="Не сейчас — показать демо" variant="ghost" onPress={() => onAnswer(false)} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
