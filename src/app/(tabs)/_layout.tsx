import { Tabs } from 'expo-router/js-tabs';
import { Platform, type ColorValue } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { useColors } from '@/theme/use-theme';

function tabIcon(name: IconName) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={24} color={color as string} />;
  };
}

export default function TabLayout() {
  const c = useColors();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.separator,
          ...(Platform.OS === 'web' ? { height: 70, paddingTop: 6, paddingBottom: 12 } : null),
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Heute', tabBarIcon: tabIcon('sunny-outline') }} />
      <Tabs.Screen name="upcoming" options={{ title: 'Demnächst', tabBarIcon: tabIcon('calendar-outline') }} />
      <Tabs.Screen name="lists" options={{ title: 'Listen', tabBarIcon: tabIcon('list-outline') }} />
      {/* "Alle Aufgaben" is reached from the Listen tab, so the bar keeps three clear entries. */}
      <Tabs.Screen name="all" options={{ title: 'Alle', href: null }} />
    </Tabs>
  );
}
