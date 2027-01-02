import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { loadLanguage } from '../i18n';
import { loadThemePreference, useTheme } from '../theme/theme';

export default function RootLayout() {
  const { scheme, colors } = useTheme();

  useEffect(() => {
    void loadLanguage();
    void loadThemePreference();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding/[step]" />
        <Stack.Screen name="login" />
        <Stack.Screen name="loading" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="reference" />
        <Stack.Screen name="assistance" />
      </Stack>
    </SafeAreaProvider>
  );
}
