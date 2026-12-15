import { HELP_TOPICS, type FaqTopic, type TopicKey } from './helpTopics';
import type { SupportStatus, SupportTicketSummary } from '@/services/support.api';

export const SUBJECT_MIN = 5;
export const SUBJECT_MAX = 120;
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 1000;
export const REPLY_MAX = 1000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'pdf'];
export const FILE_ACCEPT = '.png,.jpg,.jpeg,.pdf';

export interface TicketDraft {
  topic: string;
  subject: string;
  message: string;
}

export function isTopicKey(value: string): value is TopicKey {
  return HELP_TOPICS.some((t) => t.key === value);
}

/** Length in code points, matching the backend's rune count (an emoji is 1, not 2). */
export function charCount(value: string): number {
  return Array.from(value).length;
}

/** Truncates to at most `max` code points without splitting a surrogate pair. */
export function clampChars(value: string, max: number): string {
  const chars = Array.from(value);
  return chars.length <= max ? value : chars.slice(0, max).join('');
}

/** Mirrors the backend rules: known topic, subject 5-120, message 10-1000 (trimmed, in code points). */
export function canSubmitTicket({ topic, subject, message }: TicketDraft): boolean {
  const s = charCount(subject.trim());
  const m = charCount(message.trim());
  return isTopicKey(topic) && s >= SUBJECT_MIN && s <= SUBJECT_MAX && m >= MESSAGE_MIN && m <= MESSAGE_MAX;
}

/** Client-side attachment check. Returns a message to show, or null when the file is fine. */
export function fileError(file: { name: string; size: number }): string | null {
  const dot = file.name.lastIndexOf('.');
  const ext = dot >= 0 ? file.name.slice(dot + 1).toLowerCase() : '';
  if (!ALLOWED_EXTENSIONS.includes(ext)) return 'Only PNG, JPG or PDF files can be attached.';
  if (file.size > MAX_FILE_BYTES) return 'This file is larger than 5 MB. Please attach a smaller one.';
  return null;
}

export function topicLabel(topic: FaqTopic | string): string {
  if (topic === 'general') return 'General';
  return HELP_TOPICS.find((t) => t.key === topic)?.label ?? topic;
}

export function answerCount(n: number): string {
  return `${n} ${n === 1 ? 'answer' : 'answers'}`;
}

export interface StatusChip {
  label: string;
  fg: string;
  bg: string;
}

export function statusChip(status: SupportStatus): StatusChip {
  switch (status) {
    case 'resolved':
      return { label: 'Resolved', fg: '#15803D', bg: '#E7F6EC' };
    case 'awaiting_student':
      return { label: 'Replied', fg: '#B45309', bg: '#FEF3C7' };
    default:
      return { label: 'Open', fg: '#B45309', bg: '#FEF3C7' };
  }
}

/** "Open" tab holds open + awaiting_student; "Resolved" holds resolved. Order is preserved. */
export function splitTickets<T extends Pick<SupportTicketSummary, 'status'>>(
  tickets: T[],
): { open: T[]; resolved: T[] } {
  const open: T[] = [];
  const resolved: T[] = [];
  for (const t of tickets) (t.status === 'resolved' ? resolved : open).push(t);
  return { open, resolved };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Short, human relative time: "Just now", "5 min ago", "3 h ago", "Yesterday", "4 days ago", "12 Dec 2026". */
export function formatWhen(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return '';
  const diff = Math.max(0, now.getTime() - then.getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return `${then.getDate()} ${MONTHS[then.getMonth()]} ${then.getFullYear()}`;
}

/** Turns an apiRequest error into copy a student can act on. */
export function supportErrorMessage(err: unknown, fallback: string): string {
  const status = (err as { status?: number } | null)?.status;
  if (status === 429) {
    return 'You’ve created several tickets in the last hour. Please wait a little and try again.';
  }
  if (status === 409) {
    return 'This request is resolved, so it can’t take new replies. Create a new ticket if you still need help.';
  }
  if (status === 413) return 'That file is too large. The limit is 5 MB.';
  // 5xx bodies carry internal text ("Internal error", "Failed to store attachment").
  if (typeof status === 'number' && status >= 500) return fallback;
  const message = err instanceof Error ? err.message : '';
  return message && message !== 'Request failed' ? message : fallback;
}
