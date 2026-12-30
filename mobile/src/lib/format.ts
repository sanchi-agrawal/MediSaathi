// Display formatting: Hindi dates and times in Hindi mode, otherwise the phone's locale.
import { getLanguage } from '@/i18n';

const locale = () => (getLanguage() === 'hi' ? 'hi-IN' : undefined);

/** "YYYY-MM-DD" -> e.g. "Mon, 10 Jan 2027". */
export function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/** "HH:MM" -> e.g. "8:00 PM". */
export function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
}

/** A moment -> e.g. "Tue, 12 Jan, 8:00 PM". */
export function formatMoment(date: Date) {
  return date.toLocaleString(locale(), { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
