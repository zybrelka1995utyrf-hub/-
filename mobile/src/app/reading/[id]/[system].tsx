import { Stack, useLocalSearchParams } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { Disclaimer, P, Screen } from '@/components/ui';
import { useReading } from '@/hooks/useReading';
import { SYSTEM_NAMES } from '@/engine/synthesis';
import type { SystemKey } from '@/engine/types';
import { AstrologyDetail } from '@/components/systems/Astrology';
import { NumerologyDetail } from '@/components/systems/Numerology';
import { MatrixDetail } from '@/components/systems/Matrix';
import { BaziDetail, ChineseDetail } from '@/components/systems/Chinese';
import { FengShuiDetail, HumanDesignDetail, KabbalahDetail } from '@/components/systems/Esoteric';
import { VedicDetail } from '@/components/systems/Vedic';
import { TzolkinDetail } from '@/components/systems/Tzolkin';
import { LoShuDetail, NineStarDetail } from '@/components/systems/NineStarLoShu';

export default function SystemScreen() {
  const { id, system } = useLocalSearchParams<{ id: string; system: SystemKey }>();
  const { reading } = useReading(id);
  const { width } = useWindowDimensions();
  const chart = Math.max(260, Math.min(width - 64, 360));
  const title = SYSTEM_NAMES[system] ?? 'Система';
  if (!reading) {
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <P>Профиль не найден.</P>
      </Screen>
    );
  }
  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {system === 'astrology' && <AstrologyDetail r={reading} chart={chart} />}
      {system === 'numerology' && <NumerologyDetail r={reading} />}
      {system === 'matrix' && <MatrixDetail r={reading} chart={chart} />}
      {system === 'chinese' && <ChineseDetail r={reading} />}
      {system === 'bazi' && <BaziDetail r={reading} chart={chart} />}
      {system === 'fengshui' && <FengShuiDetail r={reading} chart={chart} />}
      {system === 'kabbalah' && <KabbalahDetail r={reading} chart={chart} />}
      {system === 'humandesign' && <HumanDesignDetail r={reading} chart={chart} />}
      {system === 'vedic' && <VedicDetail r={reading} chart={chart} />}
      {system === 'tzolkin' && <TzolkinDetail r={reading} />}
      {system === 'ninestar' && <NineStarDetail r={reading} />}
      {system === 'loshu' && <LoShuDetail r={reading} />}
      <Disclaimer />
    </Screen>
  );
}
