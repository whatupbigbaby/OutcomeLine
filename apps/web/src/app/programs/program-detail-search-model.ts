import {
  attributionStrengthLabel,
  businessOutcomeMetricForKpi,
  businessCapabilityLabel,
  contributionTypeLabel,
  evidenceTypeLabel,
  leadingIndicatorById,
  leadingOperationalIndicatorForKpi,
  outcomeMetricById,
  realizationStatusLabel,
  type Kpi,
  type ProgramDetailResponse,
  type TimelineInitiative,
  type TimelineMarker,
} from '@value-trak/types';
import { type LocalSearchDocument } from '../core/search/local-search';
import { type ProgramProofPointTiming } from './program-proof-point-row.component';

export type ProgramDetailSearchLabels = {
  areaName: (areaId: string) => string;
  statusLabel: (status?: string) => string;
  typeLabel: (type: TimelineInitiative['initiativeType']) => string;
  proofTimingLabel: (marker: TimelineMarker, initiative: TimelineInitiative) => string;
  markerTiming: (
    marker: TimelineMarker,
    initiative: TimelineInitiative,
  ) => ProgramProofPointTiming;
  markerEvidenceLabel: (marker: TimelineMarker) => string;
  parentForInitiative: (initiativeId: string) => TimelineInitiative | undefined;
  childrenOf: (initiativeId: string) => TimelineInitiative[];
  markersForInitiativeTree: (
    initiative: TimelineInitiative,
    applyFilters: boolean,
  ) => TimelineMarker[];
  markerNeedsAttention: (marker: TimelineMarker, initiative: TimelineInitiative) => boolean;
};

export function buildProgramDetailInitiativeSearchDocument(
  initiative: TimelineInitiative,
  detail: ProgramDetailResponse | null,
  labels: ProgramDetailSearchLabels,
): LocalSearchDocument {
  const parent = labels.parentForInitiative(initiative.id);
  const children = labels.childrenOf(initiative.id);
  return {
    title: initiative.title,
    fields: [
      { role: 'metadata', value: initiative.shortTitle },
      { role: 'metadata', value: initiative.initiativeType },
      { role: 'metadata', value: labels.typeLabel(initiative.initiativeType) },
      { role: 'metadata', value: initiative.status },
      { role: 'metadata', value: labels.statusLabel(initiative.status) },
      { role: 'metadata', value: initiative.sponsorName },
      { role: 'metadata', value: initiative.beneficiarySummary },
      { role: 'metadata', value: labels.areaName(initiative.businessAreaId) },
      { role: 'metadata', value: detail?.program.name },
      { role: 'metadata', value: detail?.program.objective },
      { role: 'metadata', value: detail?.program.strategicTheme },
      { role: 'metadata', value: initiative.owner?.displayName },
      { role: 'metadata', value: initiativeReadinessSearchText(initiative, labels) },
      { role: 'metadata', value: manufacturingDomainSearchText(initiative.valueMarkers) },
      {
        role: 'metadata',
        value: parent ? `Parent initiative ${parent.title}` : 'Top-level workstream',
      },
      {
        role: 'metadata',
        value: children
          .map((child) => `Child initiative ${child.title} ${child.shortTitle}`)
          .join(' '),
      },
      {
        role: 'metadata',
        value: initiative.valueMarkers
          .flatMap((marker) => [
            marker.title,
            marker.valueCategoryName,
            marker.sourceTemplateTitle,
            labels.markerEvidenceLabel(marker),
            labels.proofTimingLabel(marker, initiative),
            ...marker.kpis.map((kpi) => kpi.kpiName),
            ...marker.kpis.map((kpi) => kpiSearchText(kpi)),
            ...markerContributionOutcomeNames(marker),
          ])
          .join(' '),
      },
      { role: 'body', value: initiative.description },
      {
        role: 'body',
        value: initiative.valueMarkers
          .map((marker) =>
            [
              marker.outcomeStatement,
              marker.evidenceSummary,
              marker.notes,
              marker.technicalInputSummary,
              markerContributionSearchText(marker),
            ].join(' '),
          )
          .join(' '),
      },
    ],
  };
}

export function buildProgramDetailMarkerSearchDocument(
  marker: TimelineMarker,
  initiative: TimelineInitiative,
  labels: ProgramDetailSearchLabels,
): LocalSearchDocument {
  const parent = labels.parentForInitiative(initiative.id);
  return {
    title: marker.title,
    fields: [
      { role: 'metadata', value: initiative.title },
      { role: 'metadata', value: initiative.shortTitle },
      {
        role: 'metadata',
        value: parent ? `Parent initiative ${parent.title}` : 'Top-level workstream',
      },
      { role: 'metadata', value: initiative.initiativeType },
      { role: 'metadata', value: labels.typeLabel(initiative.initiativeType) },
      { role: 'metadata', value: marker.valueCategoryName },
      { role: 'metadata', value: marker.sourceTemplateTitle },
      { role: 'metadata', value: labels.markerEvidenceLabel(marker) },
      { role: 'metadata', value: labels.proofTimingLabel(marker, initiative) },
      { role: 'metadata', value: labels.markerTiming(marker, initiative) },
      { role: 'metadata', value: manufacturingDomainSearchText([marker]) },
      { role: 'metadata', value: marker.kpis.map((kpi) => kpiSearchText(kpi)).join(' ') },
      { role: 'metadata', value: markerContributionOutcomeNames(marker).join(' ') },
      { role: 'body', value: marker.outcomeStatement },
      { role: 'body', value: marker.evidenceSummary },
      { role: 'body', value: marker.notes },
      { role: 'body', value: marker.technicalInputSummary },
      { role: 'body', value: markerContributionSearchText(marker) },
    ],
  };
}

export function markerContributionOutcomeNames(marker: TimelineMarker) {
  return (marker.contributionClaims ?? [])
    .flatMap((claim) => [
      outcomeMetricById(claim.outcomeMetricId)?.name,
      ...(claim.leadingIndicatorIds ?? []).map((id) => leadingIndicatorById(id)?.name),
    ])
    .filter((value): value is string => Boolean(value));
}

export function markerContributionSearchText(marker: TimelineMarker) {
  return (marker.contributionClaims ?? [])
    .map((claim) =>
      [
        claim.claimSummary,
        claim.valueHypothesis,
        claim.leadershipInterpretation,
        contributionTypeLabel(claim.contributionType),
        attributionStrengthLabel(claim.attributionStrength),
        realizationStatusLabel(claim.realizationStatus),
        ...markerContributionOutcomeNames(marker),
        ...(claim.evidenceSignals ?? []).map((signal) =>
          [
            evidenceTypeLabel(signal.evidenceType),
            signal.signalName,
            signal.signalSummary,
            signal.sourceLabel,
            signal.sourceSystem,
            signal.displayValue,
          ].join(' '),
        ),
      ].join(' '),
    )
    .join(' ');
}

export function initiativeReadinessSearchText(
  initiative: TimelineInitiative,
  labels: Pick<
    ProgramDetailSearchLabels,
    | 'statusLabel'
    | 'typeLabel'
    | 'markersForInitiativeTree'
    | 'markerNeedsAttention'
  >,
) {
  const markers = labels.markersForInitiativeTree(initiative, false);
  const attention = markers.some((marker) => labels.markerNeedsAttention(marker, initiative));
  return [
    labels.statusLabel(initiative.status),
    labels.typeLabel(initiative.initiativeType),
    markers.length ? 'value proof attached' : 'proof needed no value proof yet',
    markers.some((marker) => marker.timing === 'recent') ? 'delivered proof ready to brief' : '',
    markers.some((marker) => marker.timing === 'upcoming') ? 'forecast tracking upcoming proof' : '',
    attention ? 'needs evidence needs validation sponsor attention review readiness gap' : '',
    'proof-first trend-source benefit movement proof package outcome readiness',
  ].join(' ');
}

export function manufacturingDomainSearchText(markers: readonly TimelineMarker[]) {
  return [
    ...markers.flatMap((marker) => [
      marker.title,
      marker.outcomeStatement,
      marker.technicalInputSummary,
      marker.evidenceSummary,
      marker.valueCategoryName,
      ...marker.kpis.map((kpi) => `${kpi.kpiName} ${kpi.description} ${kpi.operationalDomain ?? ''}`),
    ]),
    'manufacturing production final assembly line supplier material shortage MRB BFE AOG MRO OEE FPY forecast finance evidence aircraft delivery quality operations supply chain',
  ].join(' ');
}

export function kpiSearchText(kpi: Kpi) {
  const outcome = businessOutcomeMetricForKpi(kpi);
  const indicator = leadingOperationalIndicatorForKpi(kpi);
  return [
    kpi.kpiName,
    kpi.description,
    kpi.executiveFamily,
    kpi.operationalDomain,
    kpi.primaryMeasureName,
    outcome?.name,
    outcome ? businessCapabilityLabel(outcome.businessCapability) : '',
    indicator?.name,
    indicator?.description,
  ].join(' ');
}
