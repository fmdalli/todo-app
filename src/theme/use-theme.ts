import { useColorScheme } from 'react-native';

import { useStore } from '@/store/task-store';

import { LIST_COLORS, palette, type Colors, type ListColor } from './tokens';

export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const { themePref } = useStore();
  if (themePref === 'light' || themePref === 'dark') return themePref;
  return system === 'dark' ? 'dark' : 'light';
}

export function useColors(): Colors {
  return palette[useScheme()];
}

/** Foreground and soft background colour of a list, for the current theme. */
export function useListColor(color: string | undefined): { fg: string; soft: string } {
  const scheme = useScheme();
  const entry = LIST_COLORS[(color ?? 'blue') as ListColor] ?? LIST_COLORS.blue;
  return entry[scheme];
}

export function listColorFor(color: string | undefined, scheme: 'light' | 'dark'): { fg: string; soft: string } {
  const entry = LIST_COLORS[(color ?? 'blue') as ListColor] ?? LIST_COLORS.blue;
  return entry[scheme];
}
