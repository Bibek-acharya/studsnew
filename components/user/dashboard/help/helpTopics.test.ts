import { buildFaqModel, filterFaqs, HELP_TOPICS, FAQCategory } from './helpTopics';

const cat = (id: number, name: string, qs: [string, string][]): FAQCategory => ({
  id,
  name,
  description: '',
  order: id,
  items: qs.map(([question, answer], i) => ({
    id: id * 100 + i,
    category_id: id,
    question,
    answer,
    order: i,
  })),
});

const cats = [
  cat(1, 'Password & Login', [['Reset?', 'Use forgot password']]),
  cat(2, 'Mock Tests', [['Retake?', 'Yes'], ['Result?', 'After submit']]),
  cat(3, 'Misc Stuff', [['Other?', 'Something']]),
];

describe('helpTopics', () => {
  it('has 8 topics', () => {
    expect(HELP_TOPICS.map((t) => t.key)).toEqual([
      'account', 'resources', 'mock', 'uploads', 'admissions', 'counselling', 'coins', 'privacy',
    ]);
  });

  it('maps categories by keyword', () => {
    const { items } = buildFaqModel(cats);
    expect(items.find((i) => i.question === 'Reset?')?.topic).toBe('account');
    expect(items.find((i) => i.question === 'Retake?')?.topic).toBe('mock');
  });

  it('unmatched category lands in general and still appears with no filter', () => {
    const { items } = buildFaqModel(cats);
    expect(items.find((i) => i.question === 'Other?')?.topic).toBe('general');
    expect(filterFaqs(items, '', '')).toHaveLength(4);
  });

  it('counts per topic', () => {
    expect(buildFaqModel(cats).counts).toEqual({ account: 1, mock: 2, general: 1 });
  });

  it('filterFaqs combines topic and query', () => {
    const { items } = buildFaqModel(cats);
    expect(filterFaqs(items, 'mock', 'RESULT').map((i) => i.question)).toEqual(['Result?']);
    expect(filterFaqs(items, 'account', 'result')).toEqual([]);
  });

  it('empty query and topic returns everything', () => {
    const { items } = buildFaqModel(cats);
    expect(filterFaqs(items, '', '  ')).toEqual(items);
  });
});
