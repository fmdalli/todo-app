/** What the home screen widget shows. Everything is prepared by the app. */
export interface TodayWidgetProps {
  /** "Donnerstag, 3. Dezember" */
  date: string;
  open: number;
  overdue: number;
  /** Up to 5 lines like "10:00 · Zahnarzt" */
  items: string[];
}
