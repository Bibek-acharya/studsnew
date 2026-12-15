export type TopicKey =
  | 'account'
  | 'resources'
  | 'mock'
  | 'uploads'
  | 'admissions'
  | 'counselling'
  | 'coins'
  | 'privacy';

export interface FAQItem {
  id: number;
  category_id: number;
  question: string;
  answer: string;
  order: number;
}

export interface FAQCategory {
  id: number;
  name: string;
  description: string;
  order: number;
  items: FAQItem[];
}

export interface HelpTopic {
  key: TopicKey;
  label: string;
  desc: string;
  icon: string;
}

export const HELP_TOPICS: HelpTopic[] = [
  { key: 'account', label: 'Account & login', desc: 'Passwords, email and your class', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 7 0 0 1 14 0' },
  { key: 'resources', label: 'Study resources', desc: 'Notes, papers, syllabus and videos', icon: 'M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM8 4v16' },
  { key: 'mock', label: 'Mock tests', desc: 'Timers, results and retakes', icon: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2 2M10 2h4' },
  { key: 'uploads', label: 'Uploads & reviews', desc: 'Sharing files and ratings', icon: 'M12 16V4m-5 5 5-5 5 5M5 20h14' },
  { key: 'admissions', label: 'Applications & colleges', desc: 'Inquiries and applications', icon: 'M4 21V8l8-5 8 5v13M9 21v-6h6v6' },
  { key: 'counselling', label: 'Counselling', desc: 'Booking and talking to a counsellor', icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M17 11a3 3 0 1 0 0-6' },
  { key: 'coins', label: 'Coins & invites', desc: 'Earning and using coins', icon: 'M15 9a6 6 0 1 1-6-6M15 9a6 6 0 0 0-6-6M9 15a6 6 0 1 0 6-6' },
  { key: 'privacy', label: 'Privacy & safety', desc: 'Who sees your details, reporting', icon: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4' },
];

export type FaqTopic = TopicKey | 'general';

export interface FaqViewItem {
  id: number;
  topic: FaqTopic;
  question: string;
  answer: string;
}

export interface FaqModel {
  items: FaqViewItem[];
  counts: Record<string, number>;
}

const KEYWORDS: [TopicKey, RegExp][] = [
  ['account', /password|login|account/i],
  ['resources', /note|paper|syllabus|video|resource/i],
  ['mock', /mock|test/i],
  ['uploads', /upload|review/i],
  ['admissions', /college|admission|application/i],
  ['counselling', /counsel/i],
  ['coins', /coin|invite|referral/i],
  ['privacy', /privacy|safety|report/i],
];

export function topicForCategory(name: string): FaqTopic {
  for (const [key, re] of KEYWORDS) {
    if (re.test(name)) return key;
  }
  return 'general';
}

export function buildFaqModel(categories: FAQCategory[]): FaqModel {
  const items: FaqViewItem[] = [];
  const counts: Record<string, number> = {};
  for (const category of categories) {
    const topic = topicForCategory(category.name);
    for (const item of category.items ?? []) {
      items.push({ id: item.id, topic, question: item.question, answer: item.answer });
      counts[topic] = (counts[topic] ?? 0) + 1;
    }
  }
  return { items, counts };
}

export function filterFaqs(items: FaqViewItem[], topic: FaqTopic | '', query: string): FaqViewItem[] {
  const q = query.trim().toLowerCase();
  return items.filter(
    (i) =>
      (!topic || i.topic === topic) &&
      (!q || i.question.toLowerCase().includes(q) || i.answer.toLowerCase().includes(q)),
  );
}
