import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { TodayWidgetProps } from './types';

/**
 * Home screen widget "Heute" for Android. It runs in its own small runtime:
 * no hooks, no imports at runtime, all data comes in through props.
 */
const TodayWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const bg = dark ? '#18181D' : '#FFFFFF';
  const text = dark ? '#F4F4F5' : '#0B0B0F';
  const muted = dark ? '#B4B8C0' : '#4B5563';
  const accent = dark ? '#7EA2FF' : '#1F4FE0';
  const warn = dark ? '#FF9F5A' : '#C2410C';

  return (
    <Column modifiers={[fillMaxSize(), background(bg), paddingAll(16)]}>
      <Text color={accent} style={{ fontSize: 13, fontWeight: 'bold' }}>
        HEUTE
      </Text>
      <Text color={text} style={{ fontSize: 22, fontWeight: '800' }}>
        {props.open === 0 ? 'Alles erledigt' : props.open === 1 ? '1 Aufgabe' : `${props.open} Aufgaben`}
      </Text>
      {props.overdue > 0 ? (
        <Text color={warn} style={{ fontSize: 12, fontWeight: '600' }}>
          {`${props.overdue} überfällig`}
        </Text>
      ) : null}
      {props.items.slice(0, 5).map((line, i) => (
        <Text key={i} color={text} maxLines={1} style={{ fontSize: 14 }}>
          {`○ ${line}`}
        </Text>
      ))}
      <Text color={muted} style={{ fontSize: 11 }}>
        {props.date}
      </Text>
    </Column>
  );
};

export default createWidget<TodayWidgetProps>('TodayWidget', TodayWidget, { date: '', open: 0, overdue: 0, items: [] });
