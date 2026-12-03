import { Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, padding, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { TodayWidgetProps } from './types';

/**
 * Home screen widget "Heute" for iPhone. It runs in its own small runtime:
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
  const small = environment.widgetFamily === 'systemSmall';
  const max = small ? 3 : environment.widgetFamily === 'systemLarge' ? 10 : 4;
  const items = props.items.slice(0, max);

  return (
    <VStack
      alignment="leading"
      spacing={4}
      modifiers={[containerBackground(bg, 'widget'), widgetURL('todoapp://'), frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' })]}>
      <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(accent)]}>HEUTE</Text>
      <Text modifiers={[font({ size: small ? 28 : 22, weight: 'heavy' }), foregroundStyle(text)]}>
        {props.open === 0 ? 'Alles erledigt' : props.open === 1 ? '1 Aufgabe' : `${props.open} Aufgaben`}
      </Text>
      {props.overdue > 0 ? (
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(warn)]}>{`${props.overdue} überfällig`}</Text>
      ) : null}
      {items.map((line, i) => (
        <Text key={i} modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(text), lineLimit(1), padding({ top: i === 0 ? 4 : 0 })]}>
          {`○ ${line}`}
        </Text>
      ))}
      <Spacer />
      {!small ? <Text modifiers={[font({ size: 11 }), foregroundStyle(muted)]}>{props.date}</Text> : null}
    </VStack>
  );
};

export default createWidget<TodayWidgetProps>('TodayWidget', TodayWidget, { date: '', open: 0, overdue: 0, items: [] });
