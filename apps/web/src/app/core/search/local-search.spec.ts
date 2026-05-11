import { describe, expect, it } from 'vitest';
import {
  highlightSearchSegments,
  normalizeSearchText,
  rankSearchDocuments,
  scoreSearchDocument,
  tokenizeSearchQuery,
} from './local-search';

describe('local search utilities', () => {
  it('normalizes punctuation, casing, accents, and repeated whitespace', () => {
    expect(normalizeSearchText('  MRO / AOG R\u00e9sponse!!  ')).toBe('mro aog response');
    expect(tokenizeSearchQuery('AOG aog shortage')).toEqual(['aog', 'shortage']);
  });

  it('returns original order for an empty query', () => {
    const items = ['third', 'first', 'second'];

    expect(rankSearchDocuments('', items, (item) => ({ title: item })).map((result) => result.item)).toEqual(items);
  });

  it('matches case-insensitively across business and manufacturing terms', () => {
    const ranked = rankSearchDocuments(
      'mEs SHORTAGE',
      [
        { title: 'Completion command center', source: 'MES shortage dashboard' },
        { title: 'Cabin refresh', source: 'Cabin quality note' },
      ],
      (item) => ({
        title: item.title,
        fields: [{ role: 'metadata', value: item.source }],
      }),
    );

    expect(ranked.map((result) => result.item.title)).toEqual(['Completion command center']);
  });

  it('requires every query token to appear somewhere in the document', () => {
    const ranked = rankSearchDocuments(
      'supplier shortage',
      [
        { title: 'Supplier readiness', detail: 'Shortage warning from ERP' },
        { title: 'Supplier readiness', detail: 'General supplier scorecard' },
        { title: 'Material shortage', detail: 'Missing owner review' },
      ],
      (item) => ({
        title: item.title,
        fields: [{ role: 'body', value: item.detail }],
      }),
    );

    expect(ranked.map((result) => result.item.detail)).toEqual(['Shortage warning from ERP']);
  });

  it('does not satisfy short source-system tokens from the middle of unrelated words', () => {
    expect(scoreSearchDocument('ERP actual', {
      title: 'Forecast buffer days',
      fields: [
        { role: 'body', value: 'Actual movement needs leadership interpretation.' },
        { role: 'metadata', value: 'Finance source system' },
      ],
    })).toBe(0);
    expect(scoreSearchDocument('ERP actual', {
      title: 'Pre-build kit readiness',
      fields: [
        { role: 'body', value: 'Actual movement is backed by evidence.' },
        { role: 'metadata', value: 'ERP source system' },
      ],
    })).toBeGreaterThan(0);
  });

  it('matches nested field values without leaking object formatting into the index', () => {
    const score = scoreSearchDocument('ERP shortage', {
      title: 'Material readiness',
      fields: [
        {
          role: 'metadata',
          value: {
            sourceSystem: 'ERP',
            evidence: ['Shortage warning extract'],
          },
        },
      ],
    });

    expect(score).toBeGreaterThan(0);
    expect(scoreSearchDocument('object shortage', {
      title: 'Material readiness',
      fields: [{ role: 'metadata', value: { evidence: ['Shortage warning extract'] } }],
    })).toBe(0);
  });

  it('ranks title and name matches above description-only matches', () => {
    const titleMatch = scoreSearchDocument('shortage warning', {
      title: 'Shortage warning',
      fields: [{ role: 'body', value: 'General material readiness copy' }],
    });
    const descriptionOnly = scoreSearchDocument('shortage warning', {
      title: 'Material readiness',
      fields: [{ role: 'body', value: 'Creates earlier shortage warning for planners' }],
    });

    expect(titleMatch).toBeGreaterThan(descriptionOnly);
  });

  it('ranks prefix title matches above metadata token matches and keeps source order on ties', () => {
    const ranked = rankSearchDocuments(
      'mat',
      [
        { title: 'Schedule adherence', metadata: 'Material readiness' },
        { title: 'Material visibility', metadata: 'Supply chain' },
        { title: 'MRB closeout', metadata: 'Material readiness' },
      ],
      (item) => ({
        title: item.title,
        fields: [{ role: 'metadata', value: item.metadata }],
      }),
    );

    expect(ranked.map((result) => result.item.title)).toEqual([
      'Material visibility',
      'Schedule adherence',
      'MRB closeout',
    ]);
  });

  it('keeps equal-score matches in source order', () => {
    const ranked = rankSearchDocuments(
      'evidence needed',
      [
        { title: 'First governance gap', detail: 'Evidence needed before briefing' },
        { title: 'Second governance gap', detail: 'Evidence needed before briefing' },
        { title: 'Third governance gap', detail: 'Evidence needed before briefing' },
      ],
      (item) => ({
        title: item.title,
        fields: [{ role: 'body', value: item.detail }],
      }),
    );

    expect(ranked.map((result) => result.item.title)).toEqual([
      'First governance gap',
      'Second governance gap',
      'Third governance gap',
    ]);
  });

  it('creates structured highlight segments without raw HTML', () => {
    expect(highlightSearchSegments('Earlier supplier shortage warning', 'shortage')).toEqual([
      { text: 'Earlier supplier ', match: false },
      { text: 'shortage', match: true },
      { text: ' warning', match: false },
    ]);
  });

  it('highlights matches with the same accent-insensitive normalization used for scoring', () => {
    expect(highlightSearchSegments('MRO / AOG R\u00e9sponse', 'response')).toEqual([
      { text: 'MRO / AOG ', match: false },
      { text: 'R\u00e9sponse', match: true },
    ]);
  });

  it('keeps highlight segments stable and safe for Angular text binding', () => {
    expect(highlightSearchSegments('<script>Supplier shortage</script>', 'supplier shortage')).toEqual([
      { text: '<script>', match: false },
      { text: 'Supplier', match: true },
      { text: ' ', match: false },
      { text: 'shortage', match: true },
      { text: '</script>', match: false },
    ]);
  });
});
