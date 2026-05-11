export type PresentationValuePriorityPreset =
  | 'manufacturing'
  | 'supply-chain'
  | 'engineering'
  | 'customer-support'
  | 'all-programs';

export type PresentationValuePriorityRole =
  | 'recent-delivered'
  | 'near-term-upcoming'
  | 'sponsor-attention'
  | 'ready-to-brief'
  | 'needs-validation';

export type PresentationValuePriorityCard = {
  id: string;
  title: string;
  shortDescription: string;
  businessValue: string;
  valueScore: number;
  status: 'delivered' | 'upcoming' | 'atRisk' | 'needsValidation';
  visualState: 'validated' | 'forecast' | 'at-risk' | 'evidence-needed';
  date: string;
  programId: string;
  categoryTags: string[];
  kpiTags: string[];
  evidenceReadinessLabel: string;
  readinessStatusLabel: string;
  selectionRoles: PresentationValuePriorityRole[];
  leadershipAction: string;
  highImpact: boolean;
};

export type PresentationValuePriorityCandidate<T> = {
  item: T;
  card: PresentationValuePriorityCard;
  programId?: string;
  rowId?: string;
};

export type PresentationValuePriorityOptions = {
  todayIso: string;
  portfolioPreset: PresentationValuePriorityPreset;
  maxItems?: number;
  maxItemsPerRow?: number;
  balanceProgramCoverage?: boolean;
};

export type PrioritizedPresentationValueCandidate<T> = PresentationValuePriorityCandidate<T> & {
  priorityScore: number;
  themeKey: string;
};

const HIGH_VALUE_THRESHOLD = 8;

const PRESET_RELEVANCE_TERMS: Record<
  Exclude<PresentationValuePriorityPreset, 'all-programs'>,
  readonly string[]
> = {
  manufacturing: [
    'production',
    'completion',
    'build',
    'inspection',
    'throughput',
    'shop floor',
    'routing',
    'machine',
    'predictive maintenance',
    'inspection closure',
    'quality gate',
    'nonconformance disposition',
    'mrb disposition',
    'rework',
    'first pass yield',
    'fpy',
    'scrap',
    'quality escape',
    'containment',
  ],
  'supply-chain': [
    'material',
    'supplier',
    'shortage',
    'inventory',
    'spare',
    'parts',
    'procurement',
    'working capital',
    'part availability',
  ],
  engineering: [
    'engineering',
    'disposition',
    'mrb',
    'bfe',
    'digital thread',
    'routing',
    'work instruction',
    'change',
    'blocker',
  ],
  'customer-support': [
    'aog',
    'mro',
    'field service',
    'warranty',
    'depot',
    'return to service',
    'return-to-service',
    'support',
    'escalation',
  ],
};

const BUSINESS_COPY_OUTCOME_TERMS = [
  'improved',
  'reduced',
  'faster',
  'earlier',
  'stronger',
  'protected',
  'protects',
  'visibility',
  'confidence',
  'readiness',
  'availability',
  'response',
  'recovery',
  'delay',
  'risk',
];

const GENERIC_OUTPUT_TERMS = [
  'implemented',
  'created',
  'built',
  'deployed',
  'dashboard',
  'screen',
  'report',
  'api',
  'integration',
  'database',
  'workflow',
];

const THEME_STOP_WORDS = new Set([
  'and',
  'the',
  'for',
  'with',
  'into',
  'from',
  'that',
  'this',
  'value',
  'moment',
  'moments',
  'improved',
  'improve',
  'reduced',
  'reduce',
  'faster',
  'better',
  'earlier',
  'stronger',
  'teams',
  'leaders',
  'operations',
  'operating',
  'confidence',
  'visibility',
  'readiness',
]);

// Scores a value item for slide-worthiness. The weights intentionally favor
// executive story value before layout: delivered proof, near-term briefable
// value, sponsor attention, preset relevance, and readable business copy.
export function scorePresentationValueItem(
  card: PresentationValuePriorityCard,
  options: PresentationValuePriorityOptions,
) {
  const roles = new Set(card.selectionRoles);
  const evidenceReady = hasEvidenceReadyLanguage(card);
  const readyToBrief = isReadyToBrief(card);
  const sponsorAttention = isSponsorAttention(card);
  const recentDelivered = roles.has('recent-delivered') && card.status === 'delivered';
  const nearTermUpcoming = roles.has('near-term-upcoming') && card.status !== 'delivered';
  const highValue = card.highImpact || card.valueScore >= HIGH_VALUE_THRESHOLD;
  const timingDistance = Math.abs(dayDistance(card.date, options.todayIso));
  const timingCloseness = Math.max(0, 70 - Math.min(70, Math.floor(timingDistance / 4)));

  return (
    card.valueScore * 22 +
    (highValue ? 48 : 0) +
    (recentDelivered && evidenceReady && highValue ? 260 : 0) +
    (nearTermUpcoming && readyToBrief && highValue ? 230 : 0) +
    (sponsorAttention && highValue ? 205 : 0) +
    (recentDelivered ? 72 : 0) +
    (nearTermUpcoming ? 68 : 0) +
    (sponsorAttention ? 76 : 0) +
    (evidenceReady ? 48 : 0) +
    (readyToBrief ? 42 : 0) +
    (card.status === 'needsValidation' ? 28 : 0) +
    timingCloseness +
    presetRelevanceScore(card, options.portfolioPreset) +
    businessCopyScore(card)
  );
}

export function prioritizePresentationValueItems<T>(
  candidates: readonly PresentationValuePriorityCandidate<T>[],
  options: PresentationValuePriorityOptions,
): PrioritizedPresentationValueCandidate<T>[] {
  return candidates
    .map((candidate) => ({
      ...candidate,
      priorityScore: scorePresentationValueItem(candidate.card, options),
      themeKey: businessValueThemeKey(candidate.card),
    }))
    .sort((a, b) => comparePrioritizedCandidates(a, b, options));
}

export function selectPresentationValueItems<T>(
  candidates: readonly PresentationValuePriorityCandidate<T>[],
  options: PresentationValuePriorityOptions,
): PrioritizedPresentationValueCandidate<T>[] {
  const maxItems = Math.max(0, options.maxItems ?? candidates.length);
  if (!maxItems || !candidates.length) {
    return [];
  }

  const prioritized = prioritizePresentationValueItems(candidates, options);
  const selected: PrioritizedPresentationValueCandidate<T>[] = [];
  const selectedIds = new Set<string>();
  const selectedRows = new Map<string, number>();

  const canSelect = (candidate: PrioritizedPresentationValueCandidate<T>) => {
    if (selectedIds.has(candidate.card.id)) {
      return false;
    }
    if (!options.maxItemsPerRow || !candidate.rowId) {
      return true;
    }
    return (selectedRows.get(candidate.rowId) ?? 0) < options.maxItemsPerRow;
  };

  const addCandidate = (candidate: PrioritizedPresentationValueCandidate<T>) => {
    selected.push(candidate);
    selectedIds.add(candidate.card.id);
    if (candidate.rowId) {
      selectedRows.set(candidate.rowId, (selectedRows.get(candidate.rowId) ?? 0) + 1);
    }
  };

  if (options.balanceProgramCoverage) {
    const bestByProgram = new Map<string, PrioritizedPresentationValueCandidate<T>>();
    for (const candidate of prioritized) {
      const programId = candidate.programId ?? candidate.card.programId;
      const existing = bestByProgram.get(programId);
      if (!existing || comparePrioritizedCandidates(candidate, existing, options) < 0) {
        bestByProgram.set(programId, candidate);
      }
    }
    for (const candidate of Array.from(bestByProgram.values()).sort((a, b) =>
      comparePrioritizedCandidates(a, b, options),
    )) {
      if (selected.length >= maxItems) {
        break;
      }
      if (canSelect(candidate)) {
        addCandidate(candidate);
      }
    }
  }

  while (selected.length < maxItems) {
    const next = prioritized
      .filter(canSelect)
      .sort(
        (a, b) =>
          adjustedCandidateScore(b, selected, options) -
            adjustedCandidateScore(a, selected, options) ||
          comparePrioritizedCandidates(a, b, options),
      )[0];
    if (!next) {
      break;
    }
    addCandidate(next);
  }

  return selected.sort((a, b) => comparePrioritizedCandidates(a, b, options));
}

export function businessValueThemeKey(card: PresentationValuePriorityCard) {
  const words = normalizeText(`${card.businessValue} ${card.title}`)
    .split(' ')
    .filter((word) => word.length >= 4 && !THEME_STOP_WORDS.has(word));
  const unique = Array.from(new Set(words));
  return unique.slice(0, 6).join('-') || normalizeText(card.title).slice(0, 48) || card.id;
}

function comparePrioritizedCandidates<T>(
  a: PrioritizedPresentationValueCandidate<T>,
  b: PrioritizedPresentationValueCandidate<T>,
  options: PresentationValuePriorityOptions,
) {
  return (
    b.priorityScore - a.priorityScore ||
    roleRank(b.card) - roleRank(a.card) ||
    Math.abs(dayDistance(a.card.date, options.todayIso)) -
      Math.abs(dayDistance(b.card.date, options.todayIso)) ||
    a.card.date.localeCompare(b.card.date) ||
    b.card.valueScore - a.card.valueScore ||
    a.card.title.localeCompare(b.card.title) ||
    a.card.id.localeCompare(b.card.id)
  );
}

function adjustedCandidateScore<T>(
  candidate: PrioritizedPresentationValueCandidate<T>,
  selected: readonly PrioritizedPresentationValueCandidate<T>[],
  options: PresentationValuePriorityOptions,
) {
  const programId = candidate.programId ?? candidate.card.programId;
  const sameProgramCount = selected.filter(
    (item) => (item.programId ?? item.card.programId) === programId,
  ).length;
  const duplicateThemeCount = selected.filter(
    (item) => item.themeKey === candidate.themeKey,
  ).length;
  const sameRoleCount = selected.filter(
    (item) => primaryRole(item.card) === primaryRole(candidate.card),
  ).length;

  return (
    candidate.priorityScore -
    duplicateThemeCount * 165 -
    (options.balanceProgramCoverage ? sameProgramCount * 38 : sameProgramCount * 14) -
    sameRoleCount * 18
  );
}

function roleRank(card: PresentationValuePriorityCard) {
  const roles = new Set(card.selectionRoles);
  if (
    roles.has('recent-delivered') &&
    card.status === 'delivered' &&
    hasEvidenceReadyLanguage(card)
  ) {
    return 5;
  }
  if (roles.has('near-term-upcoming') && isReadyToBrief(card)) {
    return 4;
  }
  if (isSponsorAttention(card)) {
    return 3;
  }
  if (roles.has('ready-to-brief')) {
    return 2;
  }
  if (roles.has('near-term-upcoming') || roles.has('recent-delivered')) {
    return 1;
  }
  return 0;
}

function primaryRole(card: PresentationValuePriorityCard) {
  if (card.selectionRoles.includes('recent-delivered')) {
    return 'recent-delivered';
  }
  if (card.selectionRoles.includes('near-term-upcoming')) {
    return 'near-term-upcoming';
  }
  if (card.selectionRoles.includes('sponsor-attention')) {
    return 'sponsor-attention';
  }
  if (card.selectionRoles.includes('ready-to-brief')) {
    return 'ready-to-brief';
  }
  if (card.selectionRoles.includes('needs-validation')) {
    return 'needs-validation';
  }
  return 'none';
}

function isReadyToBrief(card: PresentationValuePriorityCard) {
  return (
    hasEvidenceReadyLanguage(card) &&
    (card.selectionRoles.includes('ready-to-brief') ||
      card.leadershipAction === 'Confirm review' ||
      card.leadershipAction === 'Accelerate' ||
      card.visualState === 'validated')
  );
}

function isSponsorAttention(card: PresentationValuePriorityCard) {
  return (
    card.selectionRoles.includes('sponsor-attention') ||
    card.status === 'atRisk' ||
    card.status === 'needsValidation' ||
    card.visualState === 'at-risk' ||
    card.visualState === 'evidence-needed' ||
    !['Confirm review', 'Accelerate'].includes(card.leadershipAction)
  );
}

function hasEvidenceReadyLanguage(card: PresentationValuePriorityCard) {
  return /evidence ready|validated|reviewed|delivered/i.test(
    `${card.evidenceReadinessLabel} ${card.readinessStatusLabel}`,
  );
}

function presetRelevanceScore(
  card: PresentationValuePriorityCard,
  preset: PresentationValuePriorityPreset,
) {
  if (preset === 'all-programs') {
    return 0;
  }
  const text = normalizeText(
    [
      card.title,
      card.shortDescription,
      card.businessValue,
      ...card.categoryTags,
      ...card.kpiTags,
    ].join(' '),
  );
  return PRESET_RELEVANCE_TERMS[preset].reduce(
    (score, term) => score + (text.includes(normalizeText(term)) ? 16 : 0),
    0,
  );
}

function businessCopyScore(card: PresentationValuePriorityCard) {
  const businessValue = normalizeText(card.businessValue);
  const title = normalizeText(card.title);
  const strongCopy =
    businessValue.length >= 36 &&
    BUSINESS_COPY_OUTCOME_TERMS.some((term) => businessValue.includes(term));
  const thinCopy =
    businessValue.length < 24 || /pending|clarified the business value story/.test(businessValue);
  const genericTitle = GENERIC_OUTPUT_TERMS.some((term) => title.includes(term));
  return (strongCopy ? 34 : 0) - (thinCopy ? 34 : 0) - (genericTitle ? 22 : 0);
}

function dayDistance(date: string, todayIso: string) {
  const current = Date.parse(`${date}T00:00:00Z`);
  const today = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(current) || !Number.isFinite(today)) {
    return 0;
  }
  return Math.round((current - today) / 86_400_000);
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
