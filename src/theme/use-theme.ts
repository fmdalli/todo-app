import { useColorScheme } from 'react-native';

import { useStore } from '@/store/task-store';

import { palette, type Colors } from './tokens';

export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const { themePref } = useStore();
  if (themePref === 'light' || themePref === 'dark') return themePref;
  return system === 'dark' ? 'dark' : 'light';
}

export function useColors(): Colors {
  return palette[useScheme()];
}
