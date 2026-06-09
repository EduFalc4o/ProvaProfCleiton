import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#1A3A5C' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '700', fontSize: 18 },
          contentStyle: { backgroundColor: '#F0F4F8' },
        }}
      >
        <Stack.Screen
          name="index"
          options={{ title: '⛽ Meu Tanque' }}
        />
        <Stack.Screen
          name="abastecimento/[id]"
          options={{ title: 'Abastecimento' }}
        />
      </Stack>
    </>
  );
}
