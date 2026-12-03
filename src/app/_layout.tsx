import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PostponeHost } from '@/components/postpone-sheet';
import { UndoToast } from '@/components/undo-toast';
import { ReminderManager } from '@/notifications/reminder-manager';
import { WidgetSync } from '@/widgets/widget-sync';
import { TaskStoreProvider, useStore } from '@/store/task-store';
import { AuthProvider } from '@/sync/auth-provider';
import { useColors, useScheme } from '@/theme/use-theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <TaskStoreProvider>
          <App />
        </TaskStoreProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

function App() {
  const { ready } = useStore();
  const scheme = useScheme();
  const c = useColors();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.surface, text: c.text, border: c.border, primary: c.accent },
  };

  return (
    <ThemeProvider value={theme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="task/[id]" />
        <Stack.Screen name="list/[id]" />
        <Stack.Screen name="search" />
        <Stack.Screen name="archive" />
        <Stack.Screen name="account" options={{ presentation: 'modal' }} />
      </Stack>
      <UndoToast />
      <PostponeHost />
      <ReminderManager />
      <WidgetSync />
    </ThemeProvider>
  );
}
