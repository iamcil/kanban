import { NoteCard } from '../types/kanban';

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isNoteExpired(
  note: Pick<NoteCard, 'expiryDate'>,
  todayStr = getTodayDateString()
): boolean {
  return Boolean(note.expiryDate && note.expiryDate < todayStr);
}

export function formatExpiryLabel(
  dateStr: string,
  todayStr = getTodayDateString()
): { label: string; isExpired: boolean } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  const short = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  if (dateStr < todayStr) {
    return { label: `Expired ${short}`, isExpired: true };
  }
  if (dateStr === todayStr) {
    return { label: 'Expires today', isExpired: false };
  }
  return { label: `Exp ${short}`, isExpired: false };
}
