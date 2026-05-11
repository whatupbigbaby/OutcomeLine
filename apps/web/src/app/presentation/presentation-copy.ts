import type { TimelineMarker } from '@value-trak/types';
import type { TimelineMarkerDecision } from '../timeline/timeline-decision-instrument';

export type PresentationValueCopyInput = {
  marker: Pick<
    TimelineMarker,
    'title' | 'outcomeStatement' | 'technicalInputSummary' | 'valueCategoryName'
  >;
  decision?: Pick<TimelineMarkerDecision, 'whyOutcomeChanges'>;
  maxTitleLength?: number;
  maxBusinessValueLength?: number;
  preferBusinessOutcomeTitle?: boolean;
};

export type PresentationBusinessOutcomeFallbackInput = {
  title?: string | null;
  valueCategoryName?: string | null;
  technicalInputSummary?: string | null;
};

const DEFAULT_TITLE_MAX = 55;
const DEFAULT_BUSINESS_VALUE_MAX = 78;

export function getPresentationValueTitle(input: PresentationValueCopyInput) {
  const maxLength = Math.min(input.maxTitleLength ?? DEFAULT_TITLE_MAX, DEFAULT_TITLE_MAX);
  const source = presentationBusinessValueSource(input);
  const rawTitle = readableText(input.marker.title);
  const implementationTitle =
    isImplementationOutputCopy(rawTitle) ||
    hasImplementationArtifact(normalizeSearchText(rawTitle));
  const shouldUseOutcome =
    !rawTitle || implementationTitle || (input.preferBusinessOutcomeTitle && !rawTitle);
  const title = shouldUseOutcome ? titleFromBusinessValue(source) : businessTitleFromText(rawTitle);
  return truncateAtWord(title || 'Roadmap value moment', maxLength);
}

export function getPresentationBusinessValue(input: PresentationValueCopyInput) {
  const maxLength = Math.min(
    input.maxBusinessValueLength ?? DEFAULT_BUSINESS_VALUE_MAX,
    DEFAULT_BUSINESS_VALUE_MAX,
  );
  return compressBusinessValueStatement(presentationBusinessValueSource(input), maxLength);
}

export function compressBusinessValueStatement(
  value: string | null | undefined,
  maxLength = DEFAULT_BUSINESS_VALUE_MAX,
) {
  const source = readableText(value);
  const translated = implementationOutcomeCopy(source) ?? source;
  const compressed = stripFillerPhrases(translated);
  const fallback = compressed || 'Clarifies the business value story before review';
  return sentenceCase(truncateAtWord(fallback, Math.min(maxLength, DEFAULT_BUSINESS_VALUE_MAX)));
}

export function fallbackBusinessOutcomeCopy(input: PresentationBusinessOutcomeFallbackInput) {
  const context = normalizeSearchText(
    `${input.title ?? ''} ${input.valueCategoryName ?? ''} ${input.technicalInputSummary ?? ''}`,
  );
  return (
    domainOutcomeCopy(context) ??
    implementationOutcomeCopy(`${input.title ?? ''} ${input.technicalInputSummary ?? ''}`) ??
    fallbackFromTitle(input.title)
  );
}

function presentationBusinessValueSource(input: PresentationValueCopyInput) {
  return (
    readableText(input.marker.outcomeStatement) ||
    readableText(input.decision?.whyOutcomeChanges) ||
    fallbackBusinessOutcomeCopy({
      title: input.marker.title,
      valueCategoryName: input.marker.valueCategoryName,
      technicalInputSummary: input.marker.technicalInputSummary,
    })
  );
}

function businessTitleFromText(value: string) {
  return stripFillerPhrases(value)
    .replace(/^value from /i, '')
    .replace(/^business value from /i, '')
    .replace(/[.!?]+$/g, '')
    .trim();
}

function titleFromBusinessValue(value: string) {
  return businessTitleFromText(compressBusinessValueStatement(value))
    .replace(/\bso leaders can\b.*$/i, '')
    .replace(/\bso teams can\b.*$/i, '')
    .replace(/\bbefore leadership review\b.*$/i, '')
    .trim();
}

function implementationOutcomeCopy(value: string) {
  const context = normalizeSearchText(value);
  if (!isImplementationOutputCopy(value) && !hasImplementationArtifact(context)) {
    return null;
  }
  return domainOutcomeCopy(context) ?? 'Clarified the business value story';
}

function domainOutcomeCopy(context: string) {
  if (
    /aog|aircraft on ground|mro|field service|return to service|return-to-service|field repair|service engineering|urgent service|depot|warranty|operator support/.test(
      context,
    )
  ) {
    return 'Faster engineering disposition for urgent service work';
  }
  if (
    /routing|route quality|work instruction|instruction quality|traveler|planning issue/.test(
      context,
    )
  ) {
    return 'Improved confidence in production routing quality';
  }
  if (
    /certification|conformity|certificate of conformity|airworthiness|faa|as9100|regulatory release|release package|quality record package/.test(
      context,
    )
  ) {
    return 'Certification readiness surfaced before release risk';
  }
  if (
    /completion|closeout|record|document gap|inspection hold|inspection readiness|build readiness|blocker closure|release readiness/.test(
      context,
    )
  ) {
    return 'Reduced delay from missing completion records';
  }
  if (/supplier commitment|asn|supplier promise|supplier recovery|supplier delay/.test(context)) {
    return 'Supplier shortage signals before line impact';
  }
  if (
    /shortage|supplier|material|procurement|purchase order|part availability|spare|spares|stockout|kitting/.test(
      context,
    )
  ) {
    return 'Earlier material shortage signals before line impact';
  }
  if (/mrb|bfe|working capital|inventory exposure|aged inventory|disposition/.test(context)) {
    return 'Reduced working-capital exposure from MRB and BFE blockers';
  }
  if (
    /engineering response|technical disposition|shop floor engineering|digital thread|plm|engineering change/.test(
      context,
    )
  ) {
    return 'Faster engineering disposition for production blockers';
  }
  if (/machine|predictive|maintenance|downtime|oee|telemetry|asset readiness/.test(context)) {
    return 'Earlier machine readiness signals before downtime risk';
  }
  if (
    /production|shop floor|shop-floor|throughput|wip|build flow|factory execution/.test(context)
  ) {
    return 'Earlier warning of blocked in-process production work';
  }
  return null;
}

function fallbackFromTitle(value: string | null | undefined) {
  const title = readableText(value);
  if (!title) {
    return 'Clarified the business value story for this roadmap value moment';
  }
  return `Improved operating confidence for ${sentenceFragment(title)}`;
}

function stripFillerPhrases(value: string) {
  return value
    .replace(/\s+/g, ' ')
    .replace(
      /^this (value moment|work|capability|initiative|item) (helps|allows|enables|lets) /i,
      '',
    )
    .replace(/^this (value moment|work|capability|initiative|item) /i, '')
    .replace(/^teams can /i, '')
    .replace(/^leaders can /i, '')
    .replace(/\bby providing\b/gi, 'with')
    .replace(/\bthrough the use of\b/gi, 'through')
    .replace(/\bin order to\b/gi, 'to')
    .replace(/\bfor the purpose of\b/gi, 'for')
    .replace(/\bimplemented dashboard for\b/gi, 'surfaced')
    .replace(/\bcompleted integration for\b/gi, 'surfaced')
    .replace(/\bmigrated database for\b/gi, 'improved confidence in')
    .replace(/\bbuilt workflow for\b/gi, 'faster')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasImplementationArtifact(context: string) {
  return /dashboard|screen|portal|report|view|integration|feed|api|database|migration|workflow|sync/.test(
    context,
  );
}

function isImplementationOutputCopy(value: string) {
  return /^(implemented|created|built|added|updated|published|connected|exposed|automated|migrated|released|completed)\b/i.test(
    value.trim(),
  );
}

function sentenceFragment(value: string) {
  return value.trim().replace(/[.!?]+$/g, '') || 'not available';
}

function sentenceCase(value: string) {
  const text = value.trim().replace(/[.!?]+$/g, '');
  if (!text) {
    return text;
  }
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function truncateAtWord(value: string, maxLength: number) {
  const text = value.trim();
  if (text.length <= maxLength) {
    return text;
  }
  if (maxLength <= 3) {
    return text.slice(0, Math.max(0, maxLength));
  }
  const slice = text.slice(0, maxLength - 3).trimEnd();
  const wordBoundary = slice.lastIndexOf(' ');
  const truncated = wordBoundary > maxLength * 0.6 ? slice.slice(0, wordBoundary) : slice;
  return `${truncated.trimEnd()}...`;
}

function readableText(value: string | null | undefined) {
  return (value ?? '').trim();
}

function normalizeSearchText(value: string | null | undefined) {
  return (value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[/_-]+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
