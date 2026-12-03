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
          borderTopColor: c.border,
          ...(Platform.OS === 'web' ? { height: 64, paddingTop: 6, paddingBottom: 8 } : null),
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Heute', tabBarIcon: tabIcon('sunny-outline') }} />
      <Tabs.Screen name="upcoming" options={{ title: 'Demnächst', tabBarIcon: tabIcon('calendar-outline') }} />
      <Tabs.Screen name="all" options={{ title: 'Alle', tabBarIcon: tabIcon('checkbox-outline') }} />
      <Tabs.Screen name="lists" options={{ title: 'Listen', tabBarIcon: tabIcon('grid-outline') }} />
    </Tabs>
  );
}
