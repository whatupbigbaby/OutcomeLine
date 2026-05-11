export const LOCAL_SEARCH_DEBOUNCE_MS = 110;

export type LocalSearchFieldRole = 'title' | 'metadata' | 'body';

export type LocalSearchField = {
  value: unknown;
  role?: LocalSearchFieldRole;
  weight?: number;
};

export type LocalSearchDocument = {
  title?: unknown;
  fields?: Array<unknown | LocalSearchField>;
};

export type RankedSearchResult<T> = {
  item: T;
  score: number;
  sourceIndex: number;
};

export type HighlightSegment = {
  text: string;
  match: boolean;
};

type NormalizedTextIndex = {
  text: string;
  sourceIndexes: number[];
};

export function normalizeSearchText(input: unknown): string {
  return searchValueToText(input)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSearchQuery(query: unknown): string[] {
  const seen = new Set<string>();
  return normalizeSearchText(query)
    .split(' ')
    .filter(Boolean)
    .filter((token) => {
      if (seen.has(token)) {
        return false;
      }
      seen.add(token);
      return true;
    });
}

export function scoreSearchDocument(query: unknown, document: LocalSearchDocument): number {
  const normalizedQuery = normalizeSearchText(query);
  const tokens = tokenizeSearchQuery(normalizedQuery);
  if (!tokens.length) {
    return 0;
  }

  const fields: LocalSearchField[] = [
    ...(document.title != null ? [{ value: document.title, role: 'title' as const }] : []),
    ...(document.fields ?? []).map((field) =>
      isSearchField(field) ? field : { value: field, role: 'metadata' as const },
    ),
  ];
  const normalizedFields = fields
    .map((field) => ({ field, text: normalizeSearchText(field.value) }))
    .filter((field) => field.text);
  const combinedText = normalizedFields.map((field) => field.text).join(' ');

  if (!tokens.every((token) => normalizedTextMatchesToken(combinedText, token))) {
    return 0;
  }

  const title = normalizeSearchText(document.title);
  let score = titleScore(normalizedQuery, tokens, title);

  normalizedFields.forEach(({ field, text }) => {
    score += fieldScore(normalizedQuery, tokens, text, fieldWeight(field));
  });

  return score;
}

export function rankSearchDocuments<T>(
  query: unknown,
  items: readonly T[],
  toDocument: (item: T, sourceIndex: number) => LocalSearchDocument,
): RankedSearchResult<T>[] {
  const tokens = tokenizeSearchQuery(query);
  if (!tokens.length) {
    return items.map((item, sourceIndex) => ({ item, sourceIndex, score: 0 }));
  }

  return items
    .map((item, sourceIndex) => ({
      item,
      sourceIndex,
      score: scoreSearchDocument(query, toDocument(item, sourceIndex)),
    }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.sourceIndex - b.sourceIndex);
}

export function highlightSearchSegments(input: unknown, query: unknown): HighlightSegment[] {
  const text = String(input ?? '');
  if (!text) {
    return [];
  }

  const tokens = tokenizeSearchQuery(query).sort((a, b) => b.length - a.length);
  if (!tokens.length) {
    return [{ text, match: false }];
  }

  const indexedText = normalizeSearchTextWithIndex(text);
  const segments: HighlightSegment[] = [];
  let normalizedCursor = 0;
  let sourceCursor = 0;

  while (normalizedCursor < indexedText.text.length) {
    let nextStart = -1;
    let nextToken = '';
    for (const token of tokens) {
      const index = indexedText.text.indexOf(token, normalizedCursor);
      if (index === -1) {
        continue;
      }
      if (nextStart === -1 || index < nextStart || (index === nextStart && token.length > nextToken.length)) {
        nextStart = index;
        nextToken = token;
      }
    }

    if (nextStart === -1) {
      break;
    }

    const sourceStart = indexedText.sourceIndexes[nextStart];
    if (sourceStart > sourceCursor) {
      segments.push({ text: text.slice(sourceCursor, sourceStart), match: false });
    }

    const end = nextStart + nextToken.length;
    const sourceEnd = extendSourceEndForCombiningMarks(text, indexedText.sourceIndexes[end - 1] + 1);
    segments.push({ text: text.slice(sourceStart, sourceEnd), match: true });
    normalizedCursor = end;
    sourceCursor = sourceEnd;
  }

  if (sourceCursor < text.length) {
    segments.push({ text: text.slice(sourceCursor), match: false });
  }

  return mergeAdjacentSegments(segments);
}

function titleScore(query: string, tokens: string[], title: string) {
  if (!title) {
    return 0;
  }
  if (title === query) {
    return 1000;
  }
  if (title.startsWith(query)) {
    return 780;
  }
  if (title.includes(query)) {
    return 520;
  }

  const words = title.split(' ');
  let score = 0;
  for (const token of tokens) {
    if (words.some((word) => word === token)) {
      score += 130;
    } else if (words.some((word) => word.startsWith(token))) {
      score += 94;
    } else if (title.includes(token)) {
      score += 36;
    }
  }
  return score;
}

function fieldScore(query: string, tokens: string[], field: string, weight: number) {
  const words = field.split(' ');
  let score = 0;
  if (field === query) {
    score += 120 * weight;
  } else if (field.startsWith(query)) {
    score += 84 * weight;
  } else if (field.includes(query)) {
    score += 58 * weight;
  }

  for (const token of tokens) {
    if (words.some((word) => word === token)) {
      score += 28 * weight;
    } else if (words.some((word) => word.startsWith(token))) {
      score += 18 * weight;
    } else if (field.includes(token)) {
      score += 7 * weight;
    }
  }
  return score;
}

function normalizedTextMatchesToken(text: string, token: string) {
  const words = text.split(' ');
  return (
    words.some((word) => word === token || word.startsWith(token)) ||
    (token.length >= 4 && text.includes(token))
  );
}

function fieldWeight(field: LocalSearchField) {
  if (field.weight != null) {
    return field.weight;
  }
  if (field.role === 'title') {
    return 5;
  }
  if (field.role === 'body') {
    return 1.1;
  }
  return 2.4;
}

function isSearchField(field: unknown): field is LocalSearchField {
  if (field === null || typeof field !== 'object') {
    return false;
  }
  return 'value' in field;
}

function searchValueToText(input: unknown): string {
  if (input == null) {
    return '';
  }
  if (Array.isArray(input)) {
    return input.map((value) => searchValueToText(value)).filter(Boolean).join(' ');
  }
  if (typeof input === 'object') {
    return Object.values(input)
      .map((value) => searchValueToText(value))
      .filter(Boolean)
      .join(' ');
  }
  return String(input);
}

function normalizeSearchTextWithIndex(input: string): NormalizedTextIndex {
  let text = '';
  const sourceIndexes: number[] = [];
  let pendingSpaceIndex: number | null = null;

  for (let sourceIndex = 0; sourceIndex < input.length; sourceIndex += 1) {
    const folded = input[sourceIndex]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    for (const char of folded) {
      if (isSearchCharacter(char)) {
        if (pendingSpaceIndex !== null && text) {
          text += ' ';
          sourceIndexes.push(pendingSpaceIndex);
        }
        pendingSpaceIndex = null;
        text += char;
        sourceIndexes.push(sourceIndex);
      } else if (text) {
        pendingSpaceIndex = sourceIndex;
      }
    }
  }

  return { text, sourceIndexes };
}

function isSearchCharacter(char: string) {
  return (char >= 'a' && char <= 'z') || (char >= '0' && char <= '9');
}

function extendSourceEndForCombiningMarks(text: string, sourceEnd: number) {
  let end = sourceEnd;
  while (end < text.length && /[\u0300-\u036f]/.test(text[end])) {
    end += 1;
  }
  return end;
}

function mergeAdjacentSegments(segments: HighlightSegment[]) {
  const merged: HighlightSegment[] = [];
  for (const segment of segments) {
    const previous = merged[merged.length - 1];
    if (previous && previous.match === segment.match) {
      previous.text += segment.text;
    } else if (segment.text) {
      merged.push({ ...segment });
    }
  }
  return merged;
}
