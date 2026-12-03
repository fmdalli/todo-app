import type { TodayWidgetProps } from './types';

/** Web and other platforms have no home screen widget. */
const TodayWidget: { updateSnapshot: (props: TodayWidgetProps) => void } | null = null;
export default TodayWidget;
