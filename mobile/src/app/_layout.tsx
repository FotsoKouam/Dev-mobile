import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        {/* Each route below inherits headerShown: false */}
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding/[step]" />
        <Stack.Screen name="login" />
        <Stack.Screen name="home-placeholder" />
      </Stack>
    </>
  );
}
