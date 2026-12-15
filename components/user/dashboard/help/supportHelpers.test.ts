import {
  answerCount,
  canSubmitTicket,
  charCount,
  clampChars,
  fileError,
  formatWhen,
  splitTickets,
  statusChip,
  supportErrorMessage,
  topicLabel,
} from './supportHelpers';
import { canSubmitTicket as drawerCanSubmit, fileError as drawerFileError } from './NewTicketDrawer';

const MB = 1024 * 1024;

describe('canSubmitTicket', () => {
  const ok = { topic: 'resources', subject: 'Hello', message: '0123456789' };

  it('accepts a 5-char subject and a 10-char message', () => {
    expect(canSubmitTicket(ok)).toBe(true);
  });
  it('rejects a 4-char subject', () => {
    expect(canSubmitTicket({ ...ok, subject: 'Hell' })).toBe(false);
  });
  it('rejects a 9-char message', () => {
    expect(canSubmitTicket({ ...ok, message: '012345678' })).toBe(false);
  });
  it('measures trimmed text', () => {
    expect(canSubmitTicket({ ...ok, subject: '  Hell  ' })).toBe(false);
    expect(canSubmitTicket({ ...ok, message: '   012345678   ' })).toBe(false);
  });
  it('requires a known topic', () => {
    expect(canSubmitTicket({ ...ok, topic: '' })).toBe(false);
    expect(canSubmitTicket({ ...ok, topic: 'general' })).toBe(false);
  });
  it('enforces upper bounds', () => {
    expect(canSubmitTicket({ ...ok, subject: 'x'.repeat(121) })).toBe(false);
    expect(canSubmitTicket({ ...ok, message: 'x'.repeat(1001) })).toBe(false);
    expect(canSubmitTicket({ ...ok, subject: 'x'.repeat(120), message: 'x'.repeat(1000) })).toBe(true);
  });
  it('counts code points like the server (runes), not UTF-16 units', () => {
    // 3 emoji are 6 UTF-16 units; the server sees 3 runes and rejects them.
    expect(canSubmitTicket({ ...ok, subject: '😀😀😀' })).toBe(false);
    expect(canSubmitTicket({ ...ok, subject: '😀😀😀😀😀' })).toBe(true);
    expect(canSubmitTicket({ ...ok, message: '😀'.repeat(9) })).toBe(false);
    expect(canSubmitTicket({ ...ok, message: '😀'.repeat(10) })).toBe(true);
    expect(canSubmitTicket({ ...ok, subject: '😀'.repeat(120), message: '😀'.repeat(1000) })).toBe(true);
    expect(canSubmitTicket({ ...ok, subject: '😀'.repeat(121) })).toBe(false);
  });
  it('is the same function the drawer uses', () => {
    expect(drawerCanSubmit).toBe(canSubmitTicket);
    expect(drawerFileError).toBe(fileError);
  });
});

describe('charCount / clampChars', () => {
  it('counts code points', () => {
    expect(charCount('😀a')).toBe(2);
    expect(charCount('')).toBe(0);
  });
  it('clamps by code points without splitting a surrogate pair', () => {
    expect(clampChars('😀😀😀', 2)).toBe('😀😀');
    expect(clampChars('ab', 5)).toBe('ab');
  });
});

describe('fileError', () => {
  it('accepts a 5 MB png', () => {
    expect(fileError({ name: 'shot.png', size: 5 * MB })).toBeNull();
  });
  it('accepts jpg, jpeg and pdf in any case', () => {
    expect(fileError({ name: 'a.JPG', size: 10 })).toBeNull();
    expect(fileError({ name: 'a.jpeg', size: 10 })).toBeNull();
    expect(fileError({ name: 'a.pdf', size: 10 })).toBeNull();
  });
  it('rejects a 6 MB file', () => {
    expect(fileError({ name: 'big.png', size: 6 * MB })).toMatch(/5 MB/);
  });
  it('rejects an .exe and a file without extension', () => {
    expect(fileError({ name: 'virus.exe', size: 10 })).toMatch(/PNG, JPG or PDF/);
    expect(fileError({ name: 'noext', size: 10 })).toMatch(/PNG, JPG or PDF/);
  });
});

describe('statusChip', () => {
  it('uses amber for open and awaiting_student, green for resolved', () => {
    expect(statusChip('open')).toEqual({ label: 'Open', fg: '#B45309', bg: '#FEF3C7' });
    expect(statusChip('awaiting_student')).toEqual({ label: 'Replied', fg: '#B45309', bg: '#FEF3C7' });
    expect(statusChip('resolved')).toEqual({ label: 'Resolved', fg: '#15803D', bg: '#E7F6EC' });
  });
});

describe('splitTickets', () => {
  it('puts open and awaiting_student under open, keeping order', () => {
    const t = [
      { id: 1, status: 'resolved' as const },
      { id: 2, status: 'open' as const },
      { id: 3, status: 'awaiting_student' as const },
    ];
    const { open, resolved } = splitTickets(t);
    expect(open.map((x) => x.id)).toEqual([2, 3]);
    expect(resolved.map((x) => x.id)).toEqual([1]);
  });
});

describe('formatWhen', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  it('formats recent times', () => {
    expect(formatWhen(ago(10_000), now)).toBe('Just now');
    expect(formatWhen(ago(5 * 60_000), now)).toBe('5 min ago');
    expect(formatWhen(ago(3 * 3_600_000), now)).toBe('3 h ago');
    expect(formatWhen(ago(26 * 3_600_000), now)).toBe('Yesterday');
    expect(formatWhen(ago(4 * 86_400_000), now)).toBe('4 days ago');
  });
  it('falls back to a date after a week, and empty for bad input', () => {
    expect(formatWhen('2026-11-01T12:00:00Z', now)).toBe('1 Nov 2026');
    expect(formatWhen('nope', now)).toBe('');
  });
  it('treats future timestamps (clock skew) as just now', () => {
    expect(formatWhen(new Date(now.getTime() + 60_000).toISOString(), now)).toBe('Just now');
  });
});

describe('labels', () => {
  it('names topics and counts answers', () => {
    expect(topicLabel('resources')).toBe('Study resources');
    expect(topicLabel('general')).toBe('General');
    expect(answerCount(1)).toBe('1 answer');
    expect(answerCount(0)).toBe('0 answers');
  });
});

describe('supportErrorMessage', () => {
  const withStatus = (status: number, message = 'Internal error') =>
    Object.assign(new Error(message), { status });
  it('explains the hourly limit on 429', () => {
    expect(supportErrorMessage(withStatus(429, 'Too many tickets, try again later'), 'x')).toMatch(/last hour/);
  });
  it('explains resolved tickets on 409', () => {
    expect(supportErrorMessage(withStatus(409, 'Ticket is resolved'), 'x')).toMatch(/resolved/);
  });
  it('explains the size limit on 413', () => {
    expect(supportErrorMessage(withStatus(413, 'Attachment is too large (max 5 MB)'), 'x')).toMatch(/5 MB/);
  });
  it('never shows raw server text for 5xx (backend sends "Internal error")', () => {
    expect(supportErrorMessage(withStatus(500, 'Internal error'), 'Could not send')).toBe('Could not send');
    expect(supportErrorMessage(withStatus(500, 'Failed to store attachment'), 'Could not send')).toBe('Could not send');
  });
  it('uses the server message, or the fallback for generic errors', () => {
    expect(supportErrorMessage(withStatus(400, 'subject must be 5-120 characters'), 'x')).toBe(
      'subject must be 5-120 characters',
    );
    expect(supportErrorMessage(withStatus(500), 'Could not send')).toBe('Could not send');
    expect(supportErrorMessage(null, 'Could not send')).toBe('Could not send');
  });
});
