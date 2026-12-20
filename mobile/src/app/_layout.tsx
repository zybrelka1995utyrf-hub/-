import { useFonts } from "expo-font";
import { Stack, ThemeProvider, DarkTheme } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import {
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
  CormorantGaramond_700Bold,
} from "@expo-google-fonts/cormorant-garamond";
import { ProfilesProvider, useProfiles } from "@/storage/profiles";
import { PairsProvider } from "@/storage/pairs";
import { DataReloadRoot } from "@/storage/reload";
import { SettingsProvider, useSettings } from "@/storage/settings";
import { initNotificationHandler, rescheduleDaily } from "@/lib/notifications";
import { AiProvider } from "@/lib/ai/AiProvider";
import { C, F } from "@/theme";

export { ErrorBoundary } from "@/components/ErrorScreen";

SplashScreen.preventAutoHideAsync().catch(() => {});
initNotificationHandler();

/** При запуске перепланирует уведомления на 14 дней вперёд со свежими текстами */
function NotificationSync() {
  const { ready, profiles } = useProfiles();
  const { ready: sReady, settings } = useSettings();
  const self = profiles.find((p) => p.relation === "self");
  const key = `${ready && sReady}:${settings.notify.enabled}:${self?.id}:${self?.updatedAt}`;
  useEffect(() => {
    if (ready && sReady && settings.notify.enabled)
      rescheduleDaily(self, settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: C.bg,
    card: C.bg,
    text: C.text,
    primary: C.gold,
    border: C.border,
  },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_700Bold,
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <ThemeProvider value={theme}>
      <DataReloadRoot>
        <ProfilesProvider>
          <PairsProvider>
            <SettingsProvider>
              <AiProvider>
                <NotificationSync />
                <StatusBar style="light" />
                <Stack
                  screenOptions={{
                    headerStyle: { backgroundColor: C.bg2 },
                    headerTintColor: C.gold,
                    headerTitleStyle: {
                      fontFamily: F.display,
                      fontSize: 21,
                      color: C.goldLight,
                    },
                    headerShadowVisible: false,
                    contentStyle: { backgroundColor: C.bg },
                    headerBackTitle: "Назад",
                  }}
                />
              </AiProvider>
            </SettingsProvider>
          </PairsProvider>
        </ProfilesProvider>
      </DataReloadRoot>
    </ThemeProvider>
  );
}
