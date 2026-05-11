import type {
  BenefitRealizationStatus,
  BenefitTrendEvidencePosture,
  BenefitTrendPoint,
  BenefitTrendProofPointSupport,
  BenefitTrendReadiness,
  BenefitTrendRollupBreakdown,
  BenefitTrendSeries,
  BenefitTrendSummary,
  BenefitTrendValueDirection,
  BenefitTrendVarianceReason,
  EvidenceSignal,
  IncrementalValueItem,
  Initiative,
  Kpi,
  Program,
  ValueCategory,
  ValueItemContributionClaim,
  ValueSubType,
} from '@value-trak/types';
import { getBriefingReadiness, leadingIndicatorById, unitLabel } from '@value-trak/types';

type BenefitTrendInput = {
  programs: Program[];
  initiatives: Initiative[];
  valueItems: IncrementalValueItem[];
  categories?: ValueCategory[];
  subTypes?: ValueSubType[];
  kpis?: Kpi[];
  now?: string;
};

type TrendLookupContext = {
  categoryById: Map<string, ValueCategory>;
  subTypeById: Map<string, ValueSubType>;
  kpiById: Map<string, Kpi>;
};

type TrendEvidenceRow = {
  program: Program;
  initiative: Initiative;
  valueItem: IncrementalValueItem;
  claim: ValueItemContributionClaim;
  signal: EvidenceSignal;
  metricLabel: string;
  measureId?: string;
  unitOfMeasure: string;
  valueDirection: BenefitTrendValueDirection;
  baselineValue?: number;
  forecastValue?: number;
  actualValue?: number;
  actualEvidenceIssue?: TrendActualEvidenceIssue;
  date: string;
  valueCategoryId: string;
  valueCategoryName: string;
  valueSubTypeId?: string;
  valueSubTypeName?: string;
  kpiIds: string[];
  kpiNames: string[];
};

type TrendActualEvidenceIssue =
  | 'claim_not_achieved'
  | 'unsupported_evidence_type'
  | 'weak_evidence';

const DEFAULT_GENERATED_AT = '2026-05-01T00:00:00.000Z';
const ACTUAL_STATUSES = new Set<BenefitRealizationStatus>(['realized', 'validated']);
const USABLE_ACTUAL_EVIDENCE = new Set<EvidenceSignal['evidenceType']>([
  'measured',
  'observed_outcome_signal',
  'realization_review',
  'control_signal',
]);

export function buildBenefitTrendSummary(input: BenefitTrendInput): BenefitTrendSummary {
  const generatedAt = input.now ?? DEFAULT_GENERATED_AT;
  const programById = new Map(input.programs.map((program) => [program.id, program]));
  const initiativeById = new Map(input.initiatives.map((initiative) => [initiative.id, initiative]));
  const lookups: TrendLookupContext = {
    categoryById: new Map((input.categories ?? []).map((category) => [category.id, category])),
    subTypeById: new Map((input.subTypes ?? []).map((subType) => [subType.id, subType])),
    kpiById: new Map((input.kpis ?? []).map((kpi) => [kpi.id, kpi])),
  };
  const rows = input.valueItems.flatMap((valueItem) => {
    const initiative = initiativeById.get(valueItem.initiativeId);
    const program = initiative ? programById.get(initiative.programId) : undefined;
    if (!initiative || !program) return [];
    return (valueItem.contributionClaims ?? []).flatMap((claim) =>
      (claim.evidenceSignals ?? [])
        .map((signal) => evidenceRow(program, initiative, valueItem, claim, signal, lookups))
        .filter((row): row is TrendEvidenceRow => Boolean(row)),
    );
  });

  const grouped = groupBy(rows, (row) =>
    [row.program.id, normalizeMetricKey(row.metricLabel), row.measureId ?? 'measure'].join('::'),
  );
  const series = [...grouped.values()]
    .map(buildTrendSeries)
    .filter((candidate): candidate is BenefitTrendSeries => Boolean(candidate))
    .sort(
      (a, b) =>
        a.programName.localeCompare(b.programName) ||
        a.metricLabel.localeCompare(b.metricLabel) ||
        a.id.localeCompare(b.id),
    );

  return {
    generatedAt,
    portfolioRollup: buildPortfolioRollup(series),
    series,
  };
}

function evidenceRow(
  program: Program,
  initiative: Initiative,
  valueItem: IncrementalValueItem,
  claim: ValueItemContributionClaim,
  signal: EvidenceSignal,
  lookups: TrendLookupContext,
): TrendEvidenceRow | undefined {
  const forecastValue = numeric(signal.forecastValue ?? claim.forecastedImpact?.value);
  const actualValue = actualValueFor(claim, signal);
  const actualEvidenceIssue = actualEvidenceIssueFor(claim, signal, actualValue);
  if (forecastValue === undefined && actualValue === undefined) return undefined;
  if (!signal.sourceLabel || !signal.sourceSystem) return undefined;

  const measureId = signal.relatedLeadingIndicatorId ?? claim.leadingIndicatorIds?.[0];
  const indicator = measureId ? leadingIndicatorById(measureId) : undefined;
  const metricLabel = signal.signalName || indicator?.name || claim.claimSummary;
  const unitOfMeasure =
    signal.unitOfMeasure ?? indicator?.unitOfMeasure ?? claim.forecastedImpact?.unitOfMeasure ?? 'count';
  const valueDirection = trendValueDirection(
    indicator?.direction,
    unitOfMeasure,
    metricLabel,
  );

  return {
    program,
    initiative,
    valueItem,
    claim,
    signal,
    metricLabel,
    measureId,
    unitOfMeasure,
    valueDirection,
    baselineValue: numeric(signal.baselineValue),
    forecastValue,
    actualValue,
    actualEvidenceIssue,
    date: dateFromSignal(signal, valueItem),
    valueCategoryId: valueItem.valueCategoryId,
    valueCategoryName: valueCategoryNameFor(valueItem, lookups),
    valueSubTypeId: valueItem.valueSubTypeId,
    valueSubTypeName: valueSubTypeNameFor(valueItem, lookups),
    kpiIds: valueItem.kpiIds,
    kpiNames: kpiNamesFor(valueItem, lookups),
  };
}

function actualValueFor(claim: ValueItemContributionClaim, signal: EvidenceSignal) {
  if (!ACTUAL_STATUSES.has(claim.realizationStatus)) return undefined;
  if (!USABLE_ACTUAL_EVIDENCE.has(signal.evidenceType)) return undefined;
  if (signal.evidenceStrength === 'weak') return undefined;
  return numeric(signal.currentValue);
}

function actualEvidenceIssueFor(
  claim: ValueItemContributionClaim,
  signal: EvidenceSignal,
  actualValue: number | undefined,
): TrendActualEvidenceIssue | undefined {
  if (actualValue !== undefined || numeric(signal.currentValue) === undefined) return undefined;
  if (!ACTUAL_STATUSES.has(claim.realizationStatus)) return 'claim_not_achieved';
  if (!USABLE_ACTUAL_EVIDENCE.has(signal.evidenceType)) return 'unsupported_evidence_type';
  if (signal.evidenceStrength === 'weak') return 'weak_evidence';
  return undefined;
}

function trendValueDirection(
  indicatorDirection: string | undefined,
  unitOfMeasure: string,
  metricLabel: string,
): BenefitTrendValueDirection {
  const context = `${unitOfMeasure} ${metricLabel}`.toLowerCase();
  if (
    /\b(response|recovery|closure|turnaround|cycle|aging|delay|downtime|blocked|blocker|stockout|exception|late)\b/.test(
      context,
    )
  ) {
    return 'decrease';
  }
  return indicatorDirection === 'decrease_good' ? 'decrease' : 'increase';
}

function buildTrendSeries(rows: TrendEvidenceRow[]): BenefitTrendSeries | undefined {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  if (!first) return undefined;
  const points = sorted.map((row) => buildTrendPoint(row));
  const numericPoints = points.filter((point) => point.forecastValue !== undefined);
  if (!numericPoints.length) return undefined;

  const baselineValue =
    sorted.find((row) => row.baselineValue !== undefined)?.baselineValue ??
    first.actualValue ??
    first.forecastValue;
  const forecastFinalValue = lastDefined(sorted.map((row) => row.forecastValue));
  const actualFinalValue = lastDefined(sorted.map((row) => row.actualValue));
  if (baselineValue === undefined || forecastFinalValue === undefined) return undefined;

  const readiness = seriesReadiness(sorted, first.valueDirection);
  const evidencePosture = seriesEvidencePosture(sorted, actualFinalValue);
  const initiativeIds = unique(sorted.map((row) => row.initiative.id));
  const valueItemIds = unique(sorted.map((row) => row.valueItem.id));
  const valueCategoryIds = unique(sorted.map((row) => row.valueCategoryId));
  const valueCategoryNames = unique(sorted.map((row) => row.valueCategoryName));
  const valueSubTypeIds = unique(
    sorted
      .map((row) => row.valueSubTypeId)
      .filter((value): value is string => Boolean(value)),
  );
  const valueSubTypeNames = unique(
    sorted
      .map((row) => row.valueSubTypeName)
      .filter((value): value is string => Boolean(value)),
  );
  const kpiIds = unique(sorted.flatMap((row) => row.kpiIds));
  const kpiNames = unique(sorted.flatMap((row) => row.kpiNames));
  const trust = buildTrustSummary(sorted, readiness, evidencePosture);
  const variance =
    readiness === 'evidence_needed'
      ? 'Evidence needed'
      : varianceLabel({
          actualFinalValue,
          forecastFinalValue,
          valueDirection: first.valueDirection,
          unitOfMeasure: first.unitOfMeasure,
        });
  const operatingReview = buildOperatingReview({
    rows: sorted,
    metricLabel: first.metricLabel,
    baselineValue,
    forecastFinalValue,
    actualFinalValue,
    unitOfMeasure: first.unitOfMeasure,
    readiness,
    evidencePosture,
    varianceLabel: variance,
  });

  return {
    id: `trend-${first.program.id}-${normalizeMetricKey(first.metricLabel)}`,
    programId: first.program.id,
    programName: first.program.name,
    initiativeIds,
    valueItemIds,
    valueCategoryIds,
    valueCategoryNames,
    valueSubTypeIds,
    valueSubTypeNames,
    kpiId: kpiIds[0],
    kpiNames,
    measureId: first.measureId,
    metricLabel: first.metricLabel,
    unitOfMeasure: first.unitOfMeasure,
    valueDirection: first.valueDirection,
    baselineValue,
    forecastFinalValue,
    actualFinalValue,
    varianceLabel: variance,
    readiness,
    evidencePosture,
    trustLabel: trust.trustLabel,
    trustReasons: trust.trustReasons,
    evidenceSummary: trust.evidenceSummary,
    briefableActualPointCount: trust.briefableActualPointCount,
    forecastOnlyPointCount: trust.forecastOnlyPointCount,
    operatingReview,
    points,
  };
}

function buildTrendPoint(row: TrendEvidenceRow): BenefitTrendPoint {
  const actualLabel =
    row.actualValue === undefined
      ? undefined
      : `${formatTrendValue(row.actualValue, row.unitOfMeasure)} actual`;
  return {
    period: periodLabel(row.date),
    date: row.date,
    forecastValue: row.forecastValue ?? row.actualValue ?? 0,
    actualValue: row.actualValue,
    valueItemIds: [row.valueItem.id],
    valueItemTitles: [row.valueItem.title],
    initiativeIds: [row.initiative.id],
    evidenceSignalIds: [row.signal.id],
    evidenceSourceLabels: [row.signal.sourceLabel].filter(Boolean) as string[],
    label: row.valueItem.title,
    readiness: pointReadiness(row),
    forecastLabel: `${formatTrendValue(row.forecastValue ?? row.actualValue ?? 0, row.unitOfMeasure)} forecast`,
    actualLabel,
  };
}

function pointReadiness(row: TrendEvidenceRow): BenefitTrendReadiness {
  if (row.actualValue === undefined) {
    return row.actualEvidenceIssue ? 'evidence_needed' : 'forecast_only';
  }
  if (row.claim.realizationStatus === 'validated') return 'ready_to_brief';
  return isBehindForecast(row.actualValue, row.forecastValue, row.valueDirection)
    ? 'behind_forecast'
    : 'validating';
}

function seriesReadiness(
  rows: TrendEvidenceRow[],
  valueDirection: BenefitTrendValueDirection,
): BenefitTrendReadiness {
  const actualRows = rows.filter((row) => row.actualValue !== undefined);
  if (!actualRows.length) {
    return rows.some((row) => row.actualEvidenceIssue) ? 'evidence_needed' : 'forecast_only';
  }
  if (actualRows.some((row) => isBehindForecast(row.actualValue, row.forecastValue, valueDirection))) {
    return 'behind_forecast';
  }
  if (actualRows.some((row) => row.claim.realizationStatus === 'validated')) return 'ready_to_brief';
  return 'validating';
}

function seriesEvidencePosture(
  rows: TrendEvidenceRow[],
  actualFinalValue: number | undefined,
): BenefitTrendEvidencePosture {
  if (actualFinalValue === undefined) {
    if (rows.some((row) => row.actualEvidenceIssue)) return 'evidence_gap';
    return rows.some((row) => row.forecastValue !== undefined) ? 'forecast_only' : 'evidence_gap';
  }
  if (rows.some((row) => row.claim.realizationStatus === 'validated')) return 'validated_actuals';
  if (rows.some((row) => row.signal.evidenceType === 'measured')) return 'measured_actuals';
  return 'evidence_emerging';
}

function buildTrustSummary(
  rows: TrendEvidenceRow[],
  readiness: BenefitTrendReadiness,
  evidencePosture: BenefitTrendEvidencePosture,
): Pick<
  BenefitTrendSeries,
  | 'trustLabel'
  | 'trustReasons'
  | 'evidenceSummary'
  | 'briefableActualPointCount'
  | 'forecastOnlyPointCount'
> {
  const evidenceRows = uniqueBy(rows, (row) => row.signal.id);
  const actualRows = rows.filter((row) => row.actualValue !== undefined);
  const blockedActualRows = rows.filter((row) => row.actualEvidenceIssue);
  const validatedEvidenceRows = uniqueBy(
    actualRows.filter(
      (row) =>
        row.signal.evidenceStrength === 'strong' &&
        row.signal.confidence === 'high' &&
        ACTUAL_STATUSES.has(row.claim.realizationStatus),
    ),
    (row) => row.signal.id,
  );
  const sourceSystems = unique(
    evidenceRows
      .map((row) => row.signal.sourceSystem)
      .filter((value): value is NonNullable<EvidenceSignal['sourceSystem']> => Boolean(value)),
  ).sort((a, b) => a.localeCompare(b));
  const actualSourceLabels = unique(
    (actualRows.length ? actualRows : rows)
      .map((row) => row.signal.sourceLabel)
      .filter((value): value is string => Boolean(value)),
  );
  const lastEvidenceDate = latestDate(evidenceRows.map((row) => row.date));
  const briefableActualPointCount = actualRows.filter((row) => isBriefableActualRow(row)).length;
  const forecastOnlyPointCount = rows.filter((row) => row.actualValue === undefined).length;
  const missingEvidenceReason = missingEvidenceReasonFor(
    rows,
    actualRows,
    blockedActualRows,
    evidencePosture,
  );
  const evidenceSummary = {
    evidenceSignalCount: evidenceRows.length,
    validatedEvidenceCount: validatedEvidenceRows.length,
    sourceSystems,
    missingEvidenceReason,
    lastEvidenceDate,
  };
  const trustLabel = trustLabelFor({
    readiness,
    evidencePosture,
    actualPointCount: actualRows.length,
    blockedActualCount: blockedActualRows.length,
    validatedEvidenceCount: validatedEvidenceRows.length,
  });

  return {
    trustLabel,
    trustReasons: trustReasonsFor({
      trustLabel,
      sourceLabels: actualSourceLabels,
      sourceSystems,
      briefableActualPointCount,
      forecastOnlyPointCount,
      missingEvidenceReason,
    }),
    evidenceSummary,
    briefableActualPointCount,
    forecastOnlyPointCount,
  };
}

function trustLabelFor(input: {
  readiness: BenefitTrendReadiness;
  evidencePosture: BenefitTrendEvidencePosture;
  actualPointCount: number;
  blockedActualCount: number;
  validatedEvidenceCount: number;
}): BenefitTrendSeries['trustLabel'] {
  if (input.readiness === 'behind_forecast') return 'Behind forecast';
  if (!input.actualPointCount && input.blockedActualCount) return 'Evidence needed';
  if (!input.actualPointCount || input.readiness === 'forecast_only') return 'Forecast only';
  if (input.evidencePosture === 'evidence_gap' || input.validatedEvidenceCount === 0) {
    return 'Evidence needed';
  }
  if (input.readiness === 'ready_to_brief') return 'Ready to brief';
  return 'Validating';
}

function trustReasonsFor(input: {
  trustLabel: BenefitTrendSeries['trustLabel'];
  sourceLabels: string[];
  sourceSystems: string[];
  briefableActualPointCount: number;
  forecastOnlyPointCount: number;
  missingEvidenceReason?: string;
}) {
  const sourcePhrase = input.sourceLabels.length
    ? `${humanList(input.sourceLabels.slice(0, 3))} evidence`
    : input.sourceSystems.length
      ? `${humanList(input.sourceSystems.slice(0, 3))} evidence`
      : 'source-labeled evidence';
  if (input.trustLabel === 'Ready to brief') {
    return [
      `Actual movement is backed by ${sourcePhrase}.`,
      `${input.briefableActualPointCount} actual proof point${input.briefableActualPointCount === 1 ? '' : 's'} can be used in an executive briefing with attribution caveats visible.`,
    ];
  }
  if (input.trustLabel === 'Behind forecast') {
    return [
      `Actual movement is backed by ${sourcePhrase}, but the actual line trails forecast.`,
      'Review the variance story before briefing; behind forecast is a recovery signal, not a failure claim.',
    ];
  }
  if (input.trustLabel === 'Evidence needed') {
    return [
      input.missingEvidenceReason ??
        'Evidence signals are not strong enough to support actual benefit movement.',
      'Keep the trend out of claimed actuals until achieved proof is validated.',
    ];
  }
  if (input.trustLabel === 'Forecast only') {
    return [
      input.missingEvidenceReason ?? 'Forecast movement is not yet backed by achieved proof.',
      `${input.forecastOnlyPointCount} forecast point${input.forecastOnlyPointCount === 1 ? '' : 's'} stay labeled as forecast until usable actual evidence appears.`,
    ];
  }
  return [
    `Actuals exist and are backed by ${sourcePhrase}, but need validation before briefing.`,
    'Keep attribution and evidence caveats visible until the proof package is validated.',
  ];
}

function missingEvidenceReasonFor(
  rows: TrendEvidenceRow[],
  actualRows: TrendEvidenceRow[],
  blockedActualRows: TrendEvidenceRow[],
  evidencePosture: BenefitTrendEvidencePosture,
) {
  if (actualRows.length) return undefined;
  if (blockedActualRows.some((row) => row.actualEvidenceIssue === 'weak_evidence')) {
    return 'Actual movement was entered, but the available proof is too weak to brief as an actual.';
  }
  if (blockedActualRows.some((row) => row.actualEvidenceIssue === 'unsupported_evidence_type')) {
    return 'Actual movement was entered, but the evidence type is not accepted as usable actual proof.';
  }
  if (blockedActualRows.some((row) => row.actualEvidenceIssue === 'claim_not_achieved')) {
    return 'Actual movement was entered, but the linked value item is not realized or validated yet.';
  }
  if (evidencePosture === 'evidence_gap') {
    return 'Evidence signals are incomplete, so the actual line is not populated.';
  }
  if (rows.some((row) => row.forecastValue !== undefined)) {
    return 'Forecast movement is not yet backed by achieved proof.';
  }
  return undefined;
}

function buildOperatingReview(input: {
  rows: TrendEvidenceRow[];
  metricLabel: string;
  baselineValue: number;
  forecastFinalValue: number;
  actualFinalValue?: number;
  unitOfMeasure: string;
  readiness: BenefitTrendReadiness;
  evidencePosture: BenefitTrendEvidencePosture;
  varianceLabel: string;
}): BenefitTrendSeries['operatingReview'] {
  const varianceReason = varianceReasonFor(
    input.rows,
    input.readiness,
    input.evidencePosture,
    input.actualFinalValue,
  );
  return {
    currentMovement: currentMovementReadout({
      baselineValue: input.baselineValue,
      forecastFinalValue: input.forecastFinalValue,
      actualFinalValue: input.actualFinalValue,
      unitOfMeasure: input.unitOfMeasure,
    }),
    forecastActualPosture: forecastActualPostureFor(input.readiness, input.varianceLabel),
    varianceExplanation: varianceExplanationFor(varianceReason, input.rows, input.metricLabel),
    varianceReason,
    decisionImplication: decisionImplicationFor(varianceReason),
    nextProofStep: nextProofStepFor(varianceReason, input.rows),
    supportingProofPoints: supportingProofPointsFor(input.rows),
  };
}

function currentMovementReadout(input: {
  baselineValue: number;
  forecastFinalValue: number;
  actualFinalValue?: number;
  unitOfMeasure: string;
}) {
  const finalValue = input.actualFinalValue ?? input.forecastFinalValue;
  const path = input.actualFinalValue === undefined ? 'Forecast path' : 'Actual path';
  return `${path}: ${formatTrendValue(input.baselineValue, input.unitOfMeasure)} baseline to ${formatTrendValue(finalValue, input.unitOfMeasure)}`;
}

function forecastActualPostureFor(
  readiness: BenefitTrendReadiness,
  varianceLabel: string,
) {
  if (readiness === 'behind_forecast') {
    return `Actual line is ${varianceLabel}; explain the recovery path before briefing.`;
  }
  if (readiness === 'forecast_only') {
    return 'Forecast contribution only; actual proof is not available yet.';
  }
  if (readiness === 'evidence_needed') {
    return 'Actual movement is withheld until usable evidence is validated.';
  }
  if (readiness === 'ready_to_brief') {
    return `Actual line is ${varianceLabel}; ready to brief with attribution caveats visible.`;
  }
  return `Actual line is visible at ${varianceLabel}; keep the story in validation.`;
}

function varianceReasonFor(
  rows: TrendEvidenceRow[],
  readiness: BenefitTrendReadiness,
  evidencePosture: BenefitTrendEvidencePosture,
  actualFinalValue: number | undefined,
): BenefitTrendVarianceReason {
  if (readiness === 'evidence_needed' || evidencePosture === 'evidence_gap') {
    return 'evidence_gap';
  }
  if (readiness === 'forecast_only' || evidencePosture === 'forecast_only') {
    return hasFinanceContext(rows) ? 'finance_validation_pending' : 'forecast_only_posture';
  }
  if (rows.some((row) => row.signal.freshness === 'stale')) {
    return 'stale_proof';
  }
  if (readiness === 'behind_forecast') {
    return hasOperationalBlockerContext(rows) ? 'operational_blocker' : 'late_value_item';
  }
  if (actualFinalValue !== undefined && evidencePosture === 'validated_actuals') {
    return 'validated_improvement';
  }
  return 'on_track';
}

function varianceExplanationFor(
  reason: BenefitTrendVarianceReason,
  rows: TrendEvidenceRow[],
  metricLabel: string,
) {
  const missingReason = missingEvidenceReasonFor(
    rows,
    rows.filter((row) => row.actualValue !== undefined),
    rows.filter((row) => row.actualEvidenceIssue),
    rows.some((row) => row.actualEvidenceIssue) ? 'evidence_gap' : 'evidence_emerging',
  );
  const source = evidenceSourcePhrase(rows);
  const labels: Record<BenefitTrendVarianceReason, string> = {
    validated_improvement: `Validated improvement: achieved value items and ${source} support the actual movement.`,
    on_track: `On track: actual movement for ${metricLabel} is visible and forecast separation remains clear.`,
    evidence_gap: `Evidence gap: ${missingReason ?? 'usable source-backed proof is not strong enough for an actual benefit claim.'}`,
    late_value_item:
      'Behind forecast because supporting value-item proof is trailing the planned benefit path.',
    forecast_only_posture:
      'Forecast-only posture: achieved value items have not produced a usable actual line yet.',
    stale_proof:
      'Behind the briefing standard because source freshness needs review before leaders rely on the actual line.',
    operational_blocker:
      'Behind forecast because current proof still points to operational blockers in the supporting value items.',
    sponsor_attention_needed:
      'Sponsor attention needed because the benefit movement depends on a recovery or escalation decision.',
    finance_validation_pending:
      'Forecast contribution; finance validation is pending before this can be used as actual value.',
  };
  return labels[reason];
}

function decisionImplicationFor(reason: BenefitTrendVarianceReason) {
  const labels: Record<BenefitTrendVarianceReason, string> = {
    validated_improvement:
      'Ready to brief as delivered proof, with source and attribution caveats visible.',
    on_track:
      'Continue tracking in the operating review; keep forecast and actual labels visible.',
    evidence_gap:
      'Hold out of claimed actuals and ask the review owner for source-backed proof.',
    late_value_item:
      'Sponsor attention may be needed on the delayed value item or forecast reset.',
    forecast_only_posture:
      'Use as forecast contribution, not delivered proof.',
    stale_proof:
      'Refresh the source extract before the next executive briefing.',
    operational_blocker:
      'Sponsor attention needed on the blocker or recovery story before briefing.',
    sponsor_attention_needed:
      'Bring the sponsor decision into the operating review.',
    finance_validation_pending:
      'Keep as forecast contribution until Finance validates actual impact.',
  };
  return labels[reason];
}

function nextProofStepFor(reason: BenefitTrendVarianceReason, rows: TrendEvidenceRow[]) {
  const explicit = unique(
    [...rows]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((row) => row.signal.nextProofStep)
      .filter((value): value is string => Boolean(value?.trim())),
  )[0];
  if (explicit) return explicit;

  const labels: Record<BenefitTrendVarianceReason, string> = {
    validated_improvement:
      'Use the current proof point in the briefing and keep the source refresh cadence visible.',
    on_track:
      'Continue the source refresh cadence and keep forecast versus actual posture visible.',
    evidence_gap:
      'Attach measured or review-backed evidence before showing an actual benefit line.',
    late_value_item:
      'Confirm the delayed value item or update the forecast path before briefing.',
    forecast_only_posture:
      'Attach achieved value-item evidence before moving this trend into actuals.',
    stale_proof:
      'Refresh the source evidence and review-owner signoff before the next briefing.',
    operational_blocker:
      'Review blocker recovery evidence and decide whether sponsor attention is needed.',
    sponsor_attention_needed:
      'Record the sponsor decision and refresh the supporting proof trail.',
    finance_validation_pending:
      'Attach Finance-reviewed actual validation before treating the forecast as realized benefit.',
  };
  return labels[reason];
}

function supportingProofPointsFor(rows: TrendEvidenceRow[]): BenefitTrendProofPointSupport[] {
  const groups = groupBy(rows, (row) => row.valueItem.id);
  return [...groups.values()].map((groupRows) => {
    const latest = [...groupRows].sort((a, b) => b.date.localeCompare(a.date))[0] ?? groupRows[0];
    return {
      valueItemId: latest.valueItem.id,
      valueItemTitle: latest.valueItem.title,
      initiativeId: latest.initiative.id,
      initiativeName: latest.initiative.title,
      evidenceSignalIds: unique(groupRows.map((row) => row.signal.id)),
      evidenceSourceLabels: unique(
        groupRows
          .map((row) => row.signal.sourceLabel)
          .filter((value): value is string => Boolean(value)),
      ),
      readiness: pointReadiness(latest),
    };
  });
}

function hasFinanceContext(rows: TrendEvidenceRow[]) {
  return /\bfinance|financial\b/i.test(evidenceContextText(rows));
}

function hasOperationalBlockerContext(rows: TrendEvidenceRow[]) {
  return /\b(blocker|constraint|shortage|aging|downtime|aog|mrb|nonconformance|supplier|delay|late|line|completion|wip)\b/i.test(
    evidenceContextText(rows),
  );
}

function evidenceContextText(rows: TrendEvidenceRow[]) {
  return rows
    .flatMap((row) => [
      row.metricLabel,
      row.program.name,
      row.initiative.title,
      row.valueItem.title,
      row.valueItem.outcomeStatement,
      row.claim.claimSummary,
      row.claim.reviewNotes,
      row.signal.signalName,
      row.signal.signalSummary,
      row.signal.sourceLabel,
      row.signal.sourceSystem,
      row.signal.nextProofStep,
    ])
    .filter(Boolean)
    .join(' ');
}

function evidenceSourcePhrase(rows: TrendEvidenceRow[]) {
  const sources = unique(
    rows
      .map((row) => row.signal.sourceLabel || row.signal.sourceSystem)
      .filter((value): value is string => Boolean(value)),
  );
  if (!sources.length) return 'source-labeled evidence';
  return `${humanList(sources.slice(0, 3))} evidence`;
}

function isBriefableActualRow(row: TrendEvidenceRow) {
  if (row.actualValue === undefined) return false;
  const claimForActualReview = {
    ...row.claim,
    forecastedImpact: undefined,
  };
  return getBriefingReadiness(claimForActualReview, { now: row.date }) === 'ready';
}

function buildPortfolioRollup(series: BenefitTrendSeries[]): BenefitTrendSummary['portfolioRollup'] {
  const improvements = series
    .map((item) => ({
      series: item,
      score: improvementScore(item),
    }))
    .filter((item) => item.score > 0);
  const programScores = new Map<string, { programName: string; score: number; count: number }>();
  for (const row of improvements) {
    const current = programScores.get(row.series.programId) ?? {
      programName: row.series.programName,
      score: 0,
      count: 0,
    };
    current.score += row.score;
    current.count += 1;
    programScores.set(row.series.programId, current);
  }
  const strongest = [...programScores.entries()]
    .map(([programId, row]) => ({
      programId,
      programName: row.programName,
      score: row.score / Math.max(row.count, 1),
    }))
    .sort((a, b) => b.score - a.score)[0];
  const largestVariance = series
    .filter((item) => item.actualFinalValue !== undefined)
    .map((item) => ({
      series: item,
      score: Math.abs(item.actualFinalValue! - item.forecastFinalValue),
    }))
    .sort((a, b) => b.score - a.score)[0]?.series;

  return {
    totalSeries: series.length,
    benefitsImproving: improvements.length,
    behindForecast: series.filter((item) => item.readiness === 'behind_forecast').length,
    actualsValidated: series.filter((item) => item.evidencePosture === 'validated_actuals').length,
    evidenceGaps: series.filter((item) =>
      ['evidence_gap', 'forecast_only'].includes(item.evidencePosture),
    ).length,
    forecastOnlyCount: series.filter((item) => item.readiness === 'forecast_only').length,
    readyToBriefCount: series.filter((item) => item.readiness === 'ready_to_brief').length,
    validatingCount: series.filter((item) => item.readiness === 'validating').length,
    programBreakdown: buildRollupBreakdown(series, (item) => [
      { id: item.programId, label: item.programName },
    ]),
    categoryBreakdown: buildRollupBreakdown(series, (item) =>
      rollupKeys(
        item.valueCategoryIds?.length ? item.valueCategoryIds : ['uncategorized'],
        item.valueCategoryNames?.length ? item.valueCategoryNames : ['Uncategorized'],
      ),
    ),
    measureRollups: buildMeasureRollups(series),
    strongestImprovingProgram: strongest
      ? {
          programId: strongest.programId,
          programName: strongest.programName,
          improvementLabel: `${Math.round(strongest.score * 1000) / 10}% improvement from baseline`,
        }
      : undefined,
    largestVariance: largestVariance
      ? {
          seriesId: largestVariance.id,
          metricLabel: largestVariance.metricLabel,
          programName: largestVariance.programName,
          varianceLabel: largestVariance.varianceLabel,
        }
      : undefined,
  };
}

function buildRollupBreakdown(
  series: BenefitTrendSeries[],
  keysFor: (series: BenefitTrendSeries) => Array<{ id: string; label: string }>,
): BenefitTrendRollupBreakdown[] {
  const groups = new Map<string, { id: string; label: string; series: BenefitTrendSeries[] }>();
  for (const item of series) {
    const seenForSeries = new Set<string>();
    for (const key of keysFor(item)) {
      if (!key.id || seenForSeries.has(key.id)) continue;
      seenForSeries.add(key.id);
      const current = groups.get(key.id) ?? { id: key.id, label: key.label, series: [] };
      current.series.push(item);
      groups.set(key.id, current);
    }
  }
  return [...groups.values()]
    .map((group) => rollupBreakdownFor(group.id, group.label, group.series))
    .sort(
      (a, b) =>
        b.actualPointCount - a.actualPointCount ||
        b.sourceValueItemCount - a.sourceValueItemCount ||
        a.label.localeCompare(b.label),
    );
}

function buildMeasureRollups(series: BenefitTrendSeries[]): BenefitTrendSummary['portfolioRollup']['measureRollups'] {
  const groups = new Map<
    string,
    {
      id: string;
      label: string;
      measureId?: string;
      kpiId?: string;
      unitOfMeasure?: BenefitTrendSeries['unitOfMeasure'];
      series: BenefitTrendSeries[];
    }
  >();
  for (const item of series) {
    const id = item.measureId ?? item.kpiId ?? normalizeMetricKey(item.metricLabel);
    const label = item.kpiNames?.[0]
      ? `${item.metricLabel} (${item.kpiNames[0]})`
      : item.metricLabel;
    const current = groups.get(id) ?? {
      id,
      label,
      measureId: item.measureId,
      kpiId: item.kpiId,
      unitOfMeasure: item.unitOfMeasure,
      series: [],
    };
    current.series.push(item);
    groups.set(id, current);
  }
  return [...groups.values()]
    .map((group) => ({
      ...rollupBreakdownFor(group.id, group.label, group.series),
      measureId: group.measureId,
      kpiId: group.kpiId,
      unitOfMeasure: group.unitOfMeasure,
    }))
    .sort(
      (a, b) =>
        b.actualPointCount - a.actualPointCount ||
        b.sourceValueItemCount - a.sourceValueItemCount ||
        a.label.localeCompare(b.label),
    );
}

function rollupBreakdownFor(
  id: string,
  label: string,
  series: BenefitTrendSeries[],
): BenefitTrendRollupBreakdown {
  return {
    id,
    label,
    totalSeries: series.length,
    sourceValueItemCount: unique(series.flatMap((item) => item.valueItemIds)).length,
    actualPointCount: series.reduce(
      (total, item) => total + item.points.filter((point) => point.actualValue !== undefined).length,
      0,
    ),
    forecastPointCount: series.reduce(
      (total, item) => total + item.points.filter((point) => point.actualValue === undefined).length,
      0,
    ),
    readyToBriefCount: series.filter((item) => item.readiness === 'ready_to_brief').length,
    behindForecast: series.filter((item) => item.readiness === 'behind_forecast').length,
    evidenceGaps: series.filter((item) =>
      ['evidence_gap', 'forecast_only'].includes(item.evidencePosture),
    ).length,
    benefitsImproving: series.filter((item) => improvementScore(item) > 0).length,
  };
}

function rollupKeys(ids: string[], labels: string[]) {
  return ids.map((id, index) => ({
    id,
    label: labels[index] ?? humanizeTaxonomyId(id),
  }));
}

function isBehindForecast(
  actualValue: number | undefined,
  forecastValue: number | undefined,
  valueDirection: BenefitTrendValueDirection,
) {
  if (actualValue === undefined || forecastValue === undefined) return false;
  return valueDirection === 'decrease'
    ? actualValue > forecastValue
    : actualValue < forecastValue;
}

function improvementScore(series: BenefitTrendSeries) {
  if (series.actualFinalValue === undefined || series.baselineValue === 0) return 0;
  const delta =
    series.valueDirection === 'decrease'
      ? series.baselineValue - series.actualFinalValue
      : series.actualFinalValue - series.baselineValue;
  return delta / Math.abs(series.baselineValue);
}

function varianceLabel(input: {
  actualFinalValue?: number;
  forecastFinalValue: number;
  valueDirection: BenefitTrendValueDirection;
  unitOfMeasure: string;
}) {
  if (input.actualFinalValue === undefined) return 'Forecast only';
  const behind = isBehindForecast(
    input.actualFinalValue,
    input.forecastFinalValue,
    input.valueDirection,
  );
  const delta = Math.abs(input.actualFinalValue - input.forecastFinalValue);
  const value = formatTrendValue(delta, input.unitOfMeasure);
  return behind ? `${value} behind forecast` : `${value} better than forecast`;
}

function formatTrendValue(value: number, unitOfMeasure: string) {
  const rounded = Math.round(value * 10) / 10;
  if (
    unitOfMeasure === 'percent' ||
    unitOfMeasure === 'availability_percent' ||
    unitOfMeasure === 'performance_percent' ||
    unitOfMeasure === 'quality_percent' ||
    unitOfMeasure === 'oee_percent' ||
    unitOfMeasure === 'first_pass_yield_percent'
  ) {
    return `${rounded}%`;
  }
  if (unitOfMeasure === 'percentage_point_change') return `${rounded} pts`;
  if (unitOfMeasure.includes('hours') || unitOfMeasure === 'median_hours') return `${rounded} hrs`;
  if (unitOfMeasure.includes('days') || unitOfMeasure === 'median_days') return `${rounded} days`;
  if (unitOfMeasure === 'downtime_minutes' || unitOfMeasure === 'minutes') return `${rounded} min`;
  const label = unitLabel(unitOfMeasure as never);
  return label && !['Count', 'Qualitative proof'].includes(label) ? `${rounded} ${label}` : `${rounded}`;
}

function dateFromSignal(signal: EvidenceSignal, valueItem: IncrementalValueItem) {
  const value = signal.timeWindow ?? valueItem.startDate;
  const match = value.match(/\d{4}-\d{2}-\d{2}/);
  if (match) return match[0];
  if (/^\d{4} Q[1-4]$/i.test(value)) {
    const [year, quarter] = value.split(/\s+Q/i);
    const month = ['01', '04', '07', '10'][Number(quarter) - 1] ?? '01';
    return `${year}-${month}-01`;
  }
  return valueItem.startDate;
}

function periodLabel(date: string) {
  const [year, month] = date.split('-').map(Number);
  if (!year || !month) return date;
  return `${year} Q${Math.floor((month - 1) / 3) + 1}`;
}

function numeric(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function lastDefined(values: Array<number | undefined>) {
  return [...values].reverse().find((value) => value !== undefined);
}

function normalizeMetricKey(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function groupBy<T>(items: T[], keyFor: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFor(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))];
}

function uniqueBy<T>(values: T[], keyFor: (value: T) => string) {
  const seen = new Set<string>();
  const uniqueValues: T[] = [];
  for (const value of values) {
    const key = keyFor(value);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueValues.push(value);
  }
  return uniqueValues;
}

function latestDate(values: string[]) {
  return values
    .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
    .sort((a, b) => b.localeCompare(a))[0];
}

function humanList(values: string[]) {
  if (values.length <= 1) return values[0] ?? '';
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(', ')}, and ${values[values.length - 1]}`;
}

function valueCategoryNameFor(
  valueItem: IncrementalValueItem,
  lookups: TrendLookupContext,
) {
  const category = valueItem.valueCategory ?? lookups.categoryById.get(valueItem.valueCategoryId);
  return (
    category?.categoryName ??
    category?.displayName ??
    humanizeTaxonomyId(valueItem.valueCategoryId)
  );
}

function valueSubTypeNameFor(
  valueItem: IncrementalValueItem,
  lookups: TrendLookupContext,
) {
  const subTypeId = valueItem.valueSubTypeId;
  if (!subTypeId) return undefined;
  const subType = valueItem.valueSubType ?? lookups.subTypeById.get(subTypeId);
  return (
    subType?.subtypeName ??
    subType?.displayName ??
    humanizeTaxonomyId(subTypeId)
  );
}

function kpiNamesFor(valueItem: IncrementalValueItem, lookups: TrendLookupContext) {
  const linkedNames = valueItem.linkedKPIs?.map((kpi) => kpi.kpiName).filter(Boolean) ?? [];
  if (linkedNames.length) return linkedNames;
  return valueItem.kpiIds.map((kpiId) => lookups.kpiById.get(kpiId)?.kpiName ?? humanizeTaxonomyId(kpiId));
}

function humanizeTaxonomyId(value: string) {
  return value
    .replace(/^(cat|sub|kpi|indicator|outcome)-/, '')
    .split('-')
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(' ');
}
