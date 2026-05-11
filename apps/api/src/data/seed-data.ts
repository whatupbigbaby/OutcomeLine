import type {
  AttributionStrength,
  BenefitRealizationStatus,
  BusinessArea,
  ConfidenceLevel,
  ContributionType,
  EvidenceSignal,
  IncrementalValueItem,
  Initiative,
  Program,
  UnitOfMeasure,
  UserSummary,
} from '@value-trak/types';
import {
  contributionClaimForKpi,
  createContributionClaimDraft,
  evidenceSignalsForClaim,
  outcomeMetricById,
} from '@value-trak/types';
import { impactLabel } from '../common/envelope';
import {
  denseInitiatives,
  densePrograms,
  denseValueItemSeeds,
} from './dense-demo-data';
export {
  kpis,
  taxonomyStats,
  valueCategories,
  valueSubTypes,
  valueTemplates,
} from './taxonomy-pack';

export const users: UserSummary[] = [
  {
    id: 'user-jane',
    email: 'jane.value@company.com',
    displayName: 'Jane Value',
    roles: ['admin', 'contributor'],
    isActive: true,
  },
  {
    id: 'user-alex',
    email: 'alex.portfolio@company.com',
    displayName: 'Alex Portfolio',
    roles: ['contributor'],
    isActive: true,
  },
];

export const businessAreas: BusinessArea[] = [
  {
    id: 'ba-mfg',
    name: 'Manufacturing Operations',
    code: 'MFG',
    description: 'Production flow, readiness, and execution control.',
  },
  {
    id: 'ba-supply',
    name: 'Supply Chain',
    code: 'SCM',
    description: 'Supplier performance, materials, and inventory flow.',
  },
  {
    id: 'ba-mro',
    name: 'MRO Services',
    code: 'MRO',
    description:
      'Maintenance, repair, urgent service, and return-to-service support.',
  },
  {
    id: 'ba-eng',
    name: 'Manufacturing and Service Engineering',
    code: 'ENG',
    description: 'Engineering response, guidance, and producibility.',
  },
  {
    id: 'ba-customer',
    name: 'Customer Support',
    code: 'CS',
    description: 'Case response, escalation handling, and operator support.',
  },
  {
    id: 'ba-field',
    name: 'Field Service',
    code: 'FS',
    description: 'Field readiness, diagnostics, and first-time fix enablement.',
  },
];

export const programs: Program[] = [
  {
    id: 'program-mro-readiness',
    name: 'MRO and AOG Service Readiness',
    objective:
      'Protect urgent service commitments by confirming parts, engineering disposition, and field support readiness before AOG recovery stalls.',
    description:
      'Tie service spares, field readiness, and engineering disposition to AOG recovery decisions before operators wait.',
    businessAreaId: 'ba-mro',
    ownerName: 'Dana Program',
    sponsorName: 'VP Service Operations',
    status: 'active',
    strategicTheme: 'Service readiness',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'program-mrb-bfe-working-capital',
    name: 'MRB, BFE, and Working Capital Readiness',
    objective:
      'Reduce aged inventory exposure by accelerating MRB disposition, surfacing BFE exceptions, and focusing buffer reviews before finance validation.',
    description:
      'Focus MRB, BFE, and inventory buffer reviews on the blockers most likely to delay capital release decisions.',
    businessAreaId: 'ba-supply',
    ownerName: 'Finley Capital',
    sponsorName: 'VP Finance and Supply Chain',
    status: 'active',
    strategicTheme: 'Working capital control',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'program-manufacturing-flow',
    name: 'Production Completion Readiness',
    objective:
      'Protect aircraft delivery confidence by closing late-stage completion blockers before release review.',
    description:
      'Make late-stage completion, inspection, documentation, and release readiness easier to govern before aircraft delivery risk grows.',
    businessAreaId: 'ba-mfg',
    ownerName: 'Morgan Flow',
    sponsorName: 'VP Manufacturing',
    status: 'active',
    strategicTheme: 'Completion readiness',
    startDate: '2026-01-15',
    endDate: '2026-12-15',
  },
  {
    id: 'program-material-readiness',
    name: 'Material Readiness and Supply Constraints',
    objective:
      'Reduce production disruption by identifying material constraints earlier and linking shortages to aircraft-level schedule risk.',
    description:
      'Connect supplier commitments, material availability, and shortage aging to aircraft work plans.',
    businessAreaId: 'ba-supply',
    ownerName: 'Avery Supply',
    sponsorName: 'VP Supply Chain',
    status: 'active',
    strategicTheme: 'Material readiness',
    startDate: '2026-01-15',
    endDate: '2026-12-31',
  },
  {
    id: 'program-engineering-digital-thread',
    name: 'Manufacturing Engineering Response',
    objective:
      'Shorten engineering-to-production response loops and reduce avoidable delay caused by unclear routings, aged work instructions, or slow change flow.',
    description:
      'Reduce shop-floor waiting caused by aged engineering questions, released-change gaps, and unclear work instructions.',
    businessAreaId: 'ba-eng',
    ownerName: 'Taylor Methods',
    sponsorName: 'Director Manufacturing Engineering',
    status: 'active',
    strategicTheme: 'Engineering response',
    startDate: '2026-01-01',
    endDate: '2026-11-30',
  },
  {
    id: 'program-ops-tech-machine-visibility',
    name: 'Factory Machine Readiness',
    objective:
      'Protect constrained factory capacity with earlier equipment health and downtime-risk signals.',
    description:
      'Prioritize constrained machines and maintenance response before downtime disrupts production flow.',
    businessAreaId: 'ba-mfg',
    ownerName: 'Jordan OpsTech',
    sponsorName: 'VP Operations Technology',
    status: 'active',
    strategicTheme: 'Machine readiness',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'program-customer-response',
    name: 'Customer Response Excellence',
    objective:
      'Reduce customer-facing delay by triaging aged blockers and escalation ownership before operator follow-up stalls.',
    description:
      'Coordinate support triage, blocker aging, and escalation ownership before operator follow-up stalls.',
    businessAreaId: 'ba-customer',
    ownerName: 'Riley Support',
    sponsorName: 'Head of Customer Support',
    status: 'active',
    strategicTheme: 'Customer responsiveness',
    startDate: '2026-02-01',
    endDate: '2026-11-30',
  },
  ...densePrograms,
];

type BackdatedTrendPointSeed = {
  valueItemId: string;
  title: string;
  date: string;
  forecastValue: number;
  actualValue?: number;
  sourceLabel: string;
  sourceSystem?: NonNullable<EvidenceSignal['sourceSystem']>;
  freshness?: EvidenceSignal['freshness'];
  summary: string;
  status?: BenefitRealizationStatus;
};

type BackdatedTrendPlan = {
  slug: string;
  programId: string;
  initiativeId: string;
  title: string;
  shortTitle: string;
  description: string;
  businessAreaId: string;
  sponsorName: string;
  beneficiarySummary: string;
  startDate: string;
  endDate: string;
  sourceTemplateId: string;
  valueCategoryId: string;
  valueSubTypeId: string;
  kpiIds: string[];
  metricLabel: string;
  unitOfMeasure: UnitOfMeasure;
  baselineValue: number;
  forecastFinalValue: number;
  actualFinalValue?: number;
  outcomeMetricId: string;
  leadingIndicatorId: string;
  contributionType: ContributionType;
  attributionStrength?: AttributionStrength;
  sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>;
  operationalUnit?: string;
  site?: string;
  plant?: string;
  productionLine?: string;
  manufacturingCell?: string;
  supplierName?: string;
  productFamily?: string;
  customerSegment?: string;
  reviewOwner?: string;
  nextProofStep?: string;
  impactScore: number;
  points: BackdatedTrendPointSeed[];
};

const backdatedTrendPlans: BackdatedTrendPlan[] = [
  {
    slug: 'line-constraint-aging',
    programId: 'program-manufacturing-flow',
    initiativeId: 'initiative-line-constraint-aging-control',
    title: 'Line Constraint Aging Control Pilot',
    shortTitle: 'Constraint Aging',
    description:
      'Backdated pilot that surfaced aged completion blockers by aircraft, owner, and recovery path before the 2026 command-center roadmap.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Manufacturing',
    beneficiarySummary: 'Final assembly supervisors and production control',
    startDate: '2024-02-05',
    endDate: '2025-05-30',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-completion-readiness',
    kpiIds: ['kpi-work-in-progress-aging', 'kpi-build-completion'],
    metricLabel: 'Aged completion blockers',
    unitOfMeasure: 'count',
    baselineValue: 200,
    forecastFinalValue: 164,
    actualFinalValue: 169,
    outcomeMetricId: 'outcome-completion-readiness',
    leadingIndicatorId: 'indicator-late-stage-high-risk-blockers',
    contributionType: 'risk_reduction',
    sourceSystem: 'MES',
    impactScore: 8.4,
    points: [
      {
        valueItemId: 'value-aged-blocker-heat-map',
        title: 'Aging blocker heat map released',
        date: '2024-05-15',
        forecastValue: 190,
        actualValue: 188,
        sourceLabel: 'MES completion aging snapshot',
        summary:
          'Heat-map release reduced open aged completion blockers from the 200-count baseline to 188.',
        status: 'realized',
      },
      {
        valueItemId: 'value-daily-constraint-aging-review',
        title: 'Daily constraint aging review adopted',
        date: '2024-11-20',
        forecastValue: 177,
        actualValue: 180,
        sourceLabel: 'blocked WIP aging report',
        summary:
          'Daily review adoption held aged blockers to 180 while the forecast expected 177.',
        status: 'realized',
      },
      {
        valueItemId: 'value-blocker-escalation-alerts',
        title: 'Blocker escalation alerts rolled out',
        date: '2025-04-18',
        forecastValue: 164,
        actualValue: 169,
        sourceLabel: 'supervisor recovery board extract',
        summary:
          'Escalation alerts delivered a 15.5% aged-blocker reduction against an 18% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'final-assembly-recovery',
    programId: 'program-manufacturing-flow',
    initiativeId: 'initiative-final-assembly-recovery-rhythm',
    title: 'Final Assembly Recovery Rhythm',
    shortTitle: 'Recovery Rhythm',
    description:
      'Backdated recovery cadence for missed completion gates, late travelers, and supervisor exception review.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Manufacturing',
    beneficiarySummary: 'Final assembly recovery leads and supervisors',
    startDate: '2024-06-03',
    endDate: '2025-09-26',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-delivery-commitment-support',
    kpiIds: ['kpi-finished-to-released-cycle-time', 'kpi-build-completion'],
    metricLabel: 'Completion recovery cycle time',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 10,
    forecastFinalValue: 8.8,
    actualFinalValue: 8.7,
    outcomeMetricId: 'outcome-aircraft-delivery-performance',
    leadingIndicatorId: 'indicator-finished-to-released-cycle-time',
    contributionType: 'cycle_time_reduction',
    sourceSystem: 'MES',
    impactScore: 8.1,
    points: [
      {
        valueItemId: 'value-recovery-board-missed-gates',
        title: 'Recovery board for missed completion gates',
        date: '2024-08-16',
        forecastValue: 9.6,
        actualValue: 9.5,
        sourceLabel: 'completion gate exception log',
        summary:
          'Recovery board brought missed-gate recovery cycle time down to 9.5 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-late-traveler-visibility',
        title: 'Late travelers surfaced before recovery delay',
        date: '2025-01-24',
        forecastValue: 9.2,
        actualValue: 9,
        sourceLabel: 'completion gate exception log',
        summary:
          'Late-traveler review reduced recovery timing to 9.0 days against a 9.2-day forecast.',
        status: 'realized',
      },
      {
        valueItemId: 'value-supervisor-exception-review',
        title: 'Supervisor exception review',
        date: '2025-07-11',
        forecastValue: 8.8,
        actualValue: 8.7,
        sourceLabel: 'recovery board extract',
        summary:
          'Supervisor exception review delivered a 13.2% recovery-cycle improvement against a 12% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'shortage-risk-signal',
    programId: 'program-material-readiness',
    initiativeId: 'initiative-shortage-risk-signal-pilot',
    title: 'Shortage Risk Signal Pilot',
    shortTitle: 'Shortage Signals',
    description:
      'Backdated material-readiness pilot for supplier delay watchlists, shortage-risk early warning, and buyer escalation queues.',
    businessAreaId: 'ba-supply',
    sponsorName: 'VP Supply Chain',
    beneficiarySummary: 'Material planners, buyers, and supplier recovery leads',
    startDate: '2024-01-22',
    endDate: '2025-06-27',
    sourceTemplateId: 'template-supplier-delays',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    kpiIds: ['kpi-decision-cycle-time', 'kpi-material-readiness-rate'],
    metricLabel: 'Material risk warning lead time',
    unitOfMeasure: 'days',
    baselineValue: 4,
    forecastFinalValue: 7,
    actualFinalValue: 6.6,
    outcomeMetricId: 'outcome-schedule-adherence',
    leadingIndicatorId: 'indicator-shortage-warning-days',
    contributionType: 'risk_reduction',
    sourceSystem: 'ERP',
    impactScore: 8.3,
    points: [
      {
        valueItemId: 'value-supplier-delay-watchlist',
        title: 'Supplier delay watchlist',
        date: '2024-04-05',
        forecastValue: 5,
        actualValue: 4.9,
        sourceLabel: 'ERP shortage snapshot',
        summary:
          'Supplier delay watchlist moved material risk warning to 4.9 days before impact.',
        status: 'realized',
      },
      {
        valueItemId: 'value-shortage-risk-early-warning',
        title: 'Shortage-risk early warning',
        date: '2024-10-18',
        forecastValue: 6.2,
        actualValue: 5.9,
        sourceLabel: 'supplier recovery log',
        summary:
          'Early-warning logic increased warning lead time to 5.9 days against a 6.2-day forecast.',
        status: 'realized',
      },
      {
        valueItemId: 'value-buyer-escalation-queue',
        title: 'Buyer escalation queue',
        date: '2025-05-09',
        forecastValue: 7,
        actualValue: 6.6,
        sourceLabel: 'buyer escalation queue aging',
        summary:
          'Buyer escalation queue delivered 2.6 days earlier warning against a 3.0-day forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'kitting-exception-closure',
    programId: 'program-material-readiness',
    initiativeId: 'initiative-kitting-exception-closure-cell',
    title: 'Kitting Exception Closure Cell',
    shortTitle: 'Kit Closure',
    description:
      'Backdated kitting cell focused on reason codes, part-substitution review, and pre-build kit readiness checks.',
    businessAreaId: 'ba-supply',
    sponsorName: 'VP Supply Chain',
    beneficiarySummary: 'Kitting, production control, and materials teams',
    startDate: '2024-07-01',
    endDate: '2025-12-12',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    kpiIds: ['kpi-material-readiness-rate', 'kpi-inventory-accuracy'],
    metricLabel: 'Pre-build kit readiness',
    unitOfMeasure: 'percent',
    baselineValue: 72,
    forecastFinalValue: 82,
    actualFinalValue: 83.4,
    outcomeMetricId: 'outcome-production-stability',
    leadingIndicatorId: 'indicator-material-availability-start',
    contributionType: 'control_improvement',
    sourceSystem: 'ERP',
    impactScore: 8,
    points: [
      {
        valueItemId: 'value-kit-shortage-reason-codes',
        title: 'Kit shortage reason codes',
        date: '2024-09-13',
        forecastValue: 76,
        actualValue: 76.5,
        sourceLabel: 'kit readiness review export',
        summary:
          'Reason-code adoption improved pre-build kit readiness to 76.5%.',
        status: 'realized',
      },
      {
        valueItemId: 'value-part-substitution-review',
        title: 'Part-substitution review path',
        date: '2025-03-07',
        forecastValue: 79,
        actualValue: 80.2,
        sourceLabel: 'part shortage exception report',
        summary:
          'Part-substitution review moved readiness to 80.2% before build release.',
        status: 'realized',
      },
      {
        valueItemId: 'value-pre-build-kit-readiness-check',
        title: 'Pre-build kit readiness check',
        date: '2025-10-03',
        forecastValue: 82,
        actualValue: 83.4,
        sourceLabel: 'kit readiness review export',
        summary:
          'Pre-build readiness checks delivered 11.4% improvement against a 10% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'mrb-aging-visibility',
    programId: 'program-mrb-bfe-working-capital',
    initiativeId: 'initiative-mrb-aging-visibility-board',
    title: 'MRB Aging Visibility Board',
    shortTitle: 'MRB Aging',
    description:
      'Backdated MRB aging board with age buckets, disposition owner assignment, and aging exception review.',
    businessAreaId: 'ba-supply',
    sponsorName: 'VP Finance and Supply Chain',
    beneficiarySummary: 'MRB owners, quality, supply chain, and finance',
    startDate: '2024-03-04',
    endDate: '2025-07-25',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    kpiIds: ['kpi-mrb-inventory-reduction', 'kpi-disposition-turnaround'],
    metricLabel: 'MRB aging days',
    unitOfMeasure: 'aging_days',
    baselineValue: 34,
    forecastFinalValue: 29.2,
    actualFinalValue: 30,
    outcomeMetricId: 'outcome-mrb-inventory-reduction',
    leadingIndicatorId: 'indicator-mrb-disposition-cycle-time',
    contributionType: 'working_capital_release',
    attributionStrength: 'contributing',
    sourceSystem: 'MRB System',
    impactScore: 8.2,
    points: [
      {
        valueItemId: 'value-mrb-age-buckets',
        title: 'MRB age buckets',
        date: '2024-06-21',
        forecastValue: 32,
        actualValue: 32.3,
        sourceLabel: 'MRB aging ledger',
        summary:
          'MRB age buckets reduced average aging to 32.3 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-disposition-owner-assignment',
        title: 'Disposition owner assignment',
        date: '2024-12-06',
        forecastValue: 30.8,
        actualValue: 31.1,
        sourceLabel: 'disposition queue extract',
        summary:
          'Owner assignment moved average MRB aging to 31.1 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-aging-exception-review',
        title: 'Aging exception review',
        date: '2025-06-20',
        forecastValue: 29.2,
        actualValue: 30,
        sourceLabel: 'quality review log',
        summary:
          'Aging exception review delivered an 11.8% reduction against a 14% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'bfe-receipt-readiness',
    programId: 'program-mrb-bfe-working-capital',
    initiativeId: 'initiative-bfe-receipt-readiness-tracker',
    title: 'BFE Receipt Readiness Tracker',
    shortTitle: 'BFE Readiness',
    description:
      'Backdated tracker for receipt milestones, missing-document flags, and late BFE escalation summaries.',
    businessAreaId: 'ba-supply',
    sponsorName: 'VP Finance and Supply Chain',
    beneficiarySummary: 'Program control, receiving, and supply chain teams',
    startDate: '2024-08-05',
    endDate: '2025-11-21',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-visibility',
    valueSubTypeId: 'sub-operational-visibility',
    kpiIds: ['kpi-bfe-visibility-control', 'kpi-working-capital-released'],
    metricLabel: 'Late BFE discovery',
    unitOfMeasure: 'count',
    baselineValue: 40,
    forecastFinalValue: 32,
    actualFinalValue: 32.6,
    outcomeMetricId: 'outcome-bfe-visibility-control',
    leadingIndicatorId: 'indicator-bfe-status-visibility',
    contributionType: 'control_improvement',
    sourceSystem: 'Inventory/Spares System',
    impactScore: 7.7,
    points: [
      {
        valueItemId: 'value-bfe-receipt-milestone-view',
        title: 'BFE receipt milestones surfaced before exception risk',
        date: '2024-10-11',
        forecastValue: 37,
        actualValue: 36.8,
        sourceLabel: 'BFE receiving log',
        summary:
          'Receipt milestone review reduced late BFE discovery to 36.8 exceptions.',
        status: 'realized',
      },
      {
        valueItemId: 'value-missing-document-flag',
        title: 'Missing-document flag',
        date: '2025-04-25',
        forecastValue: 34,
        actualValue: 34.4,
        sourceLabel: 'supplier furnished equipment exception report',
        summary:
          'Missing-document flags held late BFE discovery to 34.4 exceptions.',
        status: 'realized',
      },
      {
        valueItemId: 'value-late-bfe-escalation-summary',
        title: 'Late BFE escalation summary',
        date: '2025-09-19',
        forecastValue: 32,
        actualValue: 32.6,
        sourceLabel: 'BFE receiving log',
        summary:
          'Late BFE escalation summaries delivered an 18.5% reduction against a 20% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'engineering-response-triage',
    programId: 'program-engineering-digital-thread',
    initiativeId: 'initiative-engineering-response-triage-pilot',
    title: 'Engineering Response Triage Pilot',
    shortTitle: 'Response Triage',
    description:
      'Backdated triage pilot for production issue intake rules, owner routing, and response-aging review.',
    businessAreaId: 'ba-eng',
    sponsorName: 'Director Manufacturing Engineering',
    beneficiarySummary: 'Production supervisors and manufacturing engineering owners',
    startDate: '2024-02-12',
    endDate: '2025-08-29',
    sourceTemplateId: 'template-work-instructions',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId:
      'sub-manufacturing-engineering-effectiveness-engineering-response-to-production-issues',
    kpiIds: ['kpi-engineering-response-time-to-production-issues', 'kpi-schedule-adherence'],
    metricLabel: 'Engineering response aging',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 9,
    forecastFinalValue: 7,
    actualFinalValue: 7.2,
    outcomeMetricId: 'outcome-schedule-adherence',
    leadingIndicatorId: 'indicator-engineering-response-cycle-time',
    contributionType: 'cycle_time_reduction',
    sourceSystem: 'PLM',
    impactScore: 8.5,
    points: [
      {
        valueItemId: 'value-production-issue-intake-rules',
        title: 'Production issue intake rules',
        date: '2024-05-03',
        forecastValue: 8.4,
        actualValue: 8.3,
        sourceLabel: 'engineering issue queue',
        summary:
          'Issue intake rules reduced engineering response aging to 8.3 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-engineering-owner-routing',
        title: 'Engineering owner routing',
        date: '2024-12-13',
        forecastValue: 7.7,
        actualValue: 7.6,
        sourceLabel: 'engineering response review export',
        summary:
          'Owner routing moved response aging to 7.6 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-sla-aging-visibility',
        title: 'Engineering response aging surfaced',
        date: '2025-07-18',
        forecastValue: 7,
        actualValue: 7.2,
        sourceLabel: 'production support ticket extract',
        summary:
          'Response-aging review delivered a 20.1% reduction against a 22% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'disposition-reuse-library',
    programId: 'program-engineering-digital-thread',
    initiativeId: 'initiative-disposition-reuse-library',
    title: 'Disposition Reuse Library',
    shortTitle: 'Disposition Reuse',
    description:
      'Backdated library for repeat nonconformance search, reusable disposition patterns, and engineering knowledge tags.',
    businessAreaId: 'ba-eng',
    sponsorName: 'Director Manufacturing Engineering',
    beneficiarySummary: 'Quality engineers, manufacturing engineering, and production support',
    startDate: '2024-09-02',
    endDate: '2025-12-05',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service-engineering',
    valueSubTypeId: 'sub-technical-disposition',
    kpiIds: ['kpi-disposition-turnaround', 'kpi-engineering-response-time-to-production-issues'],
    metricLabel: 'Repeat issue closure time',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 12,
    forecastFinalValue: 10.2,
    actualFinalValue: 10,
    outcomeMetricId: 'outcome-rework-scrap-reduction',
    leadingIndicatorId: 'indicator-repeat-process-error-count',
    contributionType: 'quality_improvement',
    sourceSystem: 'QMS',
    impactScore: 7.9,
    points: [
      {
        valueItemId: 'value-repeat-nonconformance-search',
        title: 'Repeat nonconformance search',
        date: '2024-11-08',
        forecastValue: 11.4,
        actualValue: 11.3,
        sourceLabel: 'NCR disposition history',
        summary:
          'Repeat nonconformance search shortened closure time to 11.3 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-reusable-disposition-patterns',
        title: 'Reusable disposition patterns',
        date: '2025-05-23',
        forecastValue: 10.8,
        actualValue: 10.6,
        sourceLabel: 'reusable disposition log',
        summary:
          'Reusable disposition patterns moved repeat closure time to 10.6 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-engineering-knowledge-tags',
        title: 'Engineering knowledge tags',
        date: '2025-10-17',
        forecastValue: 10.2,
        actualValue: 10,
        sourceLabel: 'NCR disposition history',
        summary:
          'Engineering knowledge tags delivered a 16.7% closure-time improvement against a 15% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'inspection-escape-prevention',
    programId: 'program-manufacturing-flow',
    initiativeId: 'initiative-inspection-escape-prevention-loop',
    title: 'Inspection Escape Prevention Loop',
    shortTitle: 'Escape Prevention',
    description:
      'Backdated quality loop for inspection defect families, repeat-process error review, and escape-prevention huddles tied to final assembly readiness.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Manufacturing',
    beneficiarySummary: 'Inspection, quality engineering, and final assembly leaders',
    startDate: '2024-04-08',
    endDate: '2025-10-31',
    sourceTemplateId:
      'template-manufacturing-performance-yield-and-quality-support-03',
    valueCategoryId: 'cat-manufacturing-performance',
    valueSubTypeId:
      'sub-manufacturing-performance-yield-and-quality-support',
    kpiIds: ['kpi-first-pass-yield', 'kpi-rework-rate'],
    metricLabel: 'First-pass yield',
    unitOfMeasure: 'first_pass_yield_percent',
    baselineValue: 86,
    forecastFinalValue: 90,
    actualFinalValue: 89.2,
    outcomeMetricId: 'outcome-first-pass-yield',
    leadingIndicatorId: 'indicator-inspection-package-readiness',
    contributionType: 'quality_improvement',
    attributionStrength: 'contributing',
    sourceSystem: 'Quality Inspection',
    operationalUnit: 'Quality inspection and nonconformance',
    plant: 'Everett final assembly',
    productionLine: 'Final Assembly Line 2',
    manufacturingCell: 'Final inspection gate',
    productFamily: 'Commercial aircraft final assembly',
    reviewOwner: 'Quality execution review owner',
    nextProofStep:
      'Refresh QMS and inspection-gate evidence before briefing sustained FPY movement.',
    impactScore: 8.3,
    points: [
      {
        valueItemId: 'value-inspection-defect-family-tags',
        title: 'Inspection defect family tags',
        date: '2024-07-26',
        forecastValue: 87.2,
        actualValue: 87.1,
        sourceLabel: 'inspection defect family log',
        summary:
          'Inspection defect-family tags moved first-pass yield to 87.1% against an 87.2% forecast.',
        status: 'realized',
      },
      {
        valueItemId: 'value-repeat-process-error-review',
        title: 'Repeat process error review',
        date: '2025-02-21',
        forecastValue: 88.8,
        actualValue: 88.3,
        sourceLabel: 'QMS repeat-error review',
        sourceSystem: 'QMS',
        summary:
          'Repeat-process error review moved first-pass yield to 88.3% while showing remaining recurring defect families.',
        status: 'realized',
      },
      {
        valueItemId: 'value-escape-prevention-huddle',
        title: 'Escape-prevention huddle',
        date: '2025-09-26',
        forecastValue: 90,
        actualValue: 89.2,
        sourceLabel: 'inspection escape prevention review',
        summary:
          'Escape-prevention huddles delivered 89.2% first-pass yield against a 90% forecast; the story remains operationally credible but not a sole-source FPY claim.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'aog-triage-visibility',
    programId: 'program-mro-readiness',
    initiativeId: 'initiative-aog-triage-visibility-pilot',
    title: 'AOG Triage Visibility Pilot',
    shortTitle: 'AOG Triage',
    description:
      'Backdated urgent-service triage pilot for severity boards, owner mapping, and response aging review.',
    businessAreaId: 'ba-mro',
    sponsorName: 'VP Service Operations',
    beneficiarySummary: 'AOG service desk, parts owners, and service engineering',
    startDate: '2024-03-11',
    endDate: '2025-08-15',
    sourceTemplateId: 'template-support-triage',
    valueCategoryId: 'cat-service',
    valueSubTypeId: 'sub-aog-response',
    kpiIds: ['kpi-aog-response', 'kpi-support-response'],
    metricLabel: 'AOG first-response delay',
    unitOfMeasure: 'median_hours',
    baselineValue: 7.5,
    forecastFinalValue: 6.2,
    actualFinalValue: 6.3,
    outcomeMetricId: 'outcome-aog-downtime',
    leadingIndicatorId: 'indicator-aog-engineering-response-time',
    contributionType: 'cycle_time_reduction',
    sourceSystem: 'AOG Support Desk',
    impactScore: 8.4,
    points: [
      {
        valueItemId: 'value-aog-case-severity-board',
        title: 'AOG case severity board',
        date: '2024-06-14',
        forecastValue: 7,
        actualValue: 6.9,
        sourceLabel: 'AOG ticket queue',
        summary:
          'Case severity board reduced first-response delay to 6.9 hours.',
        status: 'realized',
      },
      {
        valueItemId: 'value-parts-service-owner-mapping',
        title: 'Parts/service owner mapping',
        date: '2025-01-17',
        forecastValue: 6.6,
        actualValue: 6.5,
        sourceLabel: 'service response timestamp extract',
        summary:
          'Owner mapping moved first-response delay to 6.5 hours.',
        status: 'realized',
      },
      {
        valueItemId: 'value-aog-response-aging-view',
        title: 'Response aging view',
        date: '2025-07-25',
        forecastValue: 6.2,
        actualValue: 6.3,
        sourceLabel: 'parts escalation log',
        summary:
          'Response aging view delivered a 15.9% delay reduction against an 18% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'mro-spares-readiness',
    programId: 'program-mro-readiness',
    initiativeId: 'initiative-service-spares-readiness-review',
    title: 'MRO Service Spares Readiness Review',
    shortTitle: 'Spares Readiness',
    description:
      'Backdated service-parts operating review for AOG constraint boards, replenishment exceptions, and stockout recovery cadence.',
    businessAreaId: 'ba-mro',
    sponsorName: 'VP Service Operations',
    beneficiarySummary: 'MRO planners, AOG support desk, and field-service leaders',
    startDate: '2024-05-13',
    endDate: '2025-11-07',
    sourceTemplateId:
      'template-inventory-and-spare-parts-optimization-spare-parts-availability-04',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    kpiIds: [
      'kpi-service-parts-fill-rate',
      'kpi-service-parts-stockout-days',
      'kpi-first-time-fix-readiness',
    ],
    metricLabel: 'Service parts stockout days',
    unitOfMeasure: 'days',
    baselineValue: 15,
    forecastFinalValue: 9.5,
    actualFinalValue: 10.4,
    outcomeMetricId: 'outcome-service-parts-fill-rate',
    leadingIndicatorId: 'indicator-service-parts-stockout-days',
    contributionType: 'risk_reduction',
    attributionStrength: 'contributing',
    sourceSystem: 'Inventory/Spares System',
    operationalUnit: 'MRO service parts readiness',
    customerSegment: 'Operators with urgent service events',
    productFamily: 'In-service fleet spares',
    reviewOwner: 'Service parts readiness owner',
    nextProofStep:
      'Confirm stockout recovery evidence with AOG support leadership before treating service-fill movement as realized benefit.',
    impactScore: 8.1,
    points: [
      {
        valueItemId: 'value-aog-spare-constraint-board',
        title: 'AOG spare constraint board',
        date: '2024-08-30',
        forecastValue: 13.2,
        actualValue: 13,
        sourceLabel: 'AOG spare constraint board',
        sourceSystem: 'AOG Support Desk',
        summary:
          'AOG spare constraint board reduced service-parts stockout exposure to 13.0 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-replenishment-exception-review',
        title: 'Replenishment exception review',
        date: '2025-04-11',
        forecastValue: 11.1,
        actualValue: 11.4,
        sourceLabel: 'spares replenishment exception report',
        summary:
          'Replenishment exception review reduced stockout exposure to 11.4 days, slightly behind the 11.1-day forecast.',
        status: 'realized',
      },
      {
        valueItemId: 'value-mro-stockout-recovery-cadence',
        title: 'MRO stockout recovery cadence',
        date: '2025-10-03',
        forecastValue: 9.5,
        actualValue: 10.4,
        sourceLabel: 'MRO service-parts readiness review',
        summary:
          'Stockout recovery cadence delivered 4.6 fewer stockout days against a 5.5-day forecast; sponsor attention remains on constrained spares recovery.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'service-bulletin-readiness',
    programId: 'program-mro-readiness',
    initiativeId: 'initiative-service-bulletin-readiness-tracker',
    title: 'Service Bulletin Readiness Tracker',
    shortTitle: 'SB Readiness',
    description:
      'Backdated service bulletin tracker for dependency checklists, customer-impact readiness, and support-document gates.',
    businessAreaId: 'ba-mro',
    sponsorName: 'VP Service Operations',
    beneficiarySummary: 'Service bulletin owners, customer support, and MRO teams',
    startDate: '2024-08-19',
    endDate: '2025-12-19',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service-engineering',
    valueSubTypeId:
      'sub-service-engineering-effectiveness-repair-scheme-repair-instruction-support',
    kpiIds: ['kpi-service-turn-time', 'kpi-return-to-service-time'],
    metricLabel: 'Late service bulletin readiness blockers',
    unitOfMeasure: 'count',
    baselineValue: 50,
    forecastFinalValue: 42,
    actualFinalValue: 41.4,
    outcomeMetricId: 'outcome-service-turn-time',
    leadingIndicatorId: 'indicator-repair-instruction-availability',
    contributionType: 'control_improvement',
    sourceSystem: 'Maintenance Work Order System',
    impactScore: 7.8,
    points: [
      {
        valueItemId: 'value-sb-dependency-checklist',
        title: 'SB dependency checklist',
        date: '2024-11-22',
        forecastValue: 47,
        actualValue: 46.8,
        sourceLabel: 'support readiness checklist',
        summary:
          'Dependency checklist reduced late service bulletin blockers to 46.8.',
        status: 'realized',
      },
      {
        valueItemId: 'value-customer-impact-readiness-view',
        title: 'Customer-impact readiness view',
        date: '2025-05-30',
        forecastValue: 44,
        actualValue: 43.5,
        sourceLabel: 'customer-impact review log',
        summary:
          'Customer-impact readiness view reduced late blockers to 43.5.',
        status: 'realized',
      },
      {
        valueItemId: 'value-support-document-gate',
        title: 'Support-document gate',
        date: '2025-10-24',
        forecastValue: 42,
        actualValue: 41.4,
        sourceLabel: 'service bulletin release gate extract',
        summary:
          'Support-document gate delivered a 17.3% blocker reduction against a 16% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'machine-availability-signal',
    programId: 'program-ops-tech-machine-visibility',
    initiativeId: 'initiative-machine-availability-signal-pilot',
    title: 'Machine Availability Signal Pilot',
    shortTitle: 'Machine Signals',
    description:
      'Backdated machine-availability pilot using MTConnect uptime, downtime reason summaries, and production-cell availability views.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Operations Technology',
    beneficiarySummary: 'Maintenance, production control, and cell leaders',
    startDate: '2024-01-29',
    endDate: '2025-07-18',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId:
      'sub-manufacturing-operations-execution-tooling-and-asset-readiness',
    kpiIds: ['kpi-critical-machine-connectivity', 'kpi-mttr'],
    metricLabel: 'Unplanned downtime',
    unitOfMeasure: 'downtime_minutes',
    baselineValue: 870,
    forecastFinalValue: 800.4,
    actualFinalValue: 810,
    outcomeMetricId: 'outcome-unplanned-downtime-reduction',
    leadingIndicatorId: 'indicator-unplanned-downtime',
    contributionType: 'risk_reduction',
    sourceSystem: 'Machine Telemetry',
    impactScore: 8.1,
    points: [
      {
        valueItemId: 'value-mtconnect-uptime-feed',
        title: 'MTConnect uptime feed',
        date: '2024-04-26',
        forecastValue: 845,
        actualValue: 848,
        sourceLabel: 'MTConnect machine state history',
        freshness: 'stale',
        summary:
          'MTConnect uptime feed reduced monthly unplanned downtime to 848 minutes.',
        status: 'realized',
      },
      {
        valueItemId: 'value-downtime-reason-summary',
        title: 'Downtime reason summary',
        date: '2024-12-20',
        forecastValue: 825,
        actualValue: 828,
        sourceLabel: 'downtime reason log',
        freshness: 'stale',
        summary:
          'Downtime reason summaries reduced monthly downtime to 828 minutes.',
        status: 'realized',
      },
      {
        valueItemId: 'value-production-cell-availability-view',
        title: 'Production cell availability view',
        date: '2025-06-13',
        forecastValue: 800.4,
        actualValue: 810,
        sourceLabel: 'production cell availability export',
        freshness: 'stale',
        summary:
          'Cell availability view delivered a 6.9% downtime reduction against an 8% forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'critical-tool-health',
    programId: 'program-ops-tech-machine-visibility',
    initiativeId: 'initiative-critical-tool-health-forecast',
    title: 'Critical Tool Health Forecast',
    shortTitle: 'Tool Health',
    description:
      'Backdated forecast for spindle health trends, early warning thresholds, and maintenance review queues.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Operations Technology',
    beneficiarySummary: 'Maintenance teams, tooling owners, and production leaders',
    startDate: '2024-07-08',
    endDate: '2025-11-14',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId:
      'sub-manufacturing-operations-execution-tooling-and-asset-readiness',
    kpiIds: ['kpi-predictive-maintenance-alert-effectiveness', 'kpi-mttr'],
    metricLabel: 'Maintenance warning lead time',
    unitOfMeasure: 'days',
    baselineValue: 1.2,
    forecastFinalValue: 3.2,
    actualFinalValue: 2.9,
    outcomeMetricId: 'outcome-oee',
    leadingIndicatorId: 'indicator-predictive-maintenance-alert-effectiveness',
    contributionType: 'risk_reduction',
    attributionStrength: 'enabling',
    sourceSystem: 'CMMS',
    impactScore: 7.9,
    points: [
      {
        valueItemId: 'value-spindle-health-trend',
        title: 'Spindle health trend',
        date: '2024-09-27',
        forecastValue: 2,
        actualValue: 1.9,
        sourceLabel: 'maintenance work order extract',
        freshness: 'stale',
        summary:
          'Spindle health trend increased maintenance warning lead time to 1.9 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-early-warning-thresholds',
        title: 'Early warning thresholds',
        date: '2025-03-21',
        forecastValue: 2.7,
        actualValue: 2.5,
        sourceLabel: 'condition-monitoring threshold report',
        freshness: 'stale',
        summary:
          'Early warning thresholds increased warning lead time to 2.5 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-maintenance-review-queue',
        title: 'Maintenance review queue',
        date: '2025-09-05',
        forecastValue: 3.2,
        actualValue: 2.9,
        sourceLabel: 'tool health review log',
        freshness: 'stale',
        summary:
          'Maintenance review queue delivered 1.7 days earlier warning against a 2.0-day forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'line-two-station-recovery',
    programId: 'program-delivery-readiness',
    initiativeId: 'initiative-line-two-station-recovery-signal',
    title: 'Station Recovery Signal Pilot',
    shortTitle: 'Station Recovery',
    description:
      'Lighter backdated final-assembly trend for station recovery signals and supervisor action queues.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Delivery Operations',
    beneficiarySummary: 'Final Assembly Line 2 supervisors',
    startDate: '2024-05-06',
    endDate: '2025-03-28',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-completion-readiness',
    kpiIds: ['kpi-build-completion', 'kpi-work-in-progress-aging'],
    metricLabel: 'Station recovery blockers',
    unitOfMeasure: 'count',
    baselineValue: 140,
    forecastFinalValue: 128,
    actualFinalValue: 130,
    outcomeMetricId: 'outcome-completion-readiness',
    leadingIndicatorId: 'indicator-late-stage-high-risk-blockers',
    contributionType: 'risk_reduction',
    sourceSystem: 'MES',
    impactScore: 6.9,
    points: [
      {
        valueItemId: 'value-line-two-station-aging-view',
        title: 'Station aging view released',
        date: '2024-08-09',
        forecastValue: 134,
        actualValue: 133,
        sourceLabel: 'Line 2 station recovery board',
        summary:
          'Station aging view reduced station recovery blockers to 133.',
        status: 'realized',
      },
      {
        valueItemId: 'value-line-two-supervisor-action-queue',
        title: 'Supervisor action queue adopted',
        date: '2025-02-14',
        forecastValue: 128,
        actualValue: 130,
        sourceLabel: 'Line 2 supervisor exception extract',
        summary:
          'Supervisor action queue reduced blockers to 130, slightly behind the 128 forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'wing-shortage-aging',
    programId: 'program-supply-chain-optimization',
    initiativeId: 'initiative-wing-shortage-aging-review',
    title: 'Wing Shortage Aging Review',
    shortTitle: 'Wing Shortages',
    description:
      'Lighter backdated wing-line shortage trend for shortage aging and escalation readiness.',
    businessAreaId: 'ba-supply',
    sponsorName: 'SVP Supply Chain',
    beneficiarySummary: 'Wing line materials and supplier recovery teams',
    startDate: '2024-04-01',
    endDate: '2025-02-28',
    sourceTemplateId: 'template-supplier-delays',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    kpiIds: ['kpi-decision-cycle-time', 'kpi-supplier-lead-time'],
    metricLabel: 'Wing shortage aging',
    unitOfMeasure: 'aging_days',
    baselineValue: 9,
    forecastFinalValue: 8,
    actualFinalValue: 8.3,
    outcomeMetricId: 'outcome-supplier-commitment-performance',
    leadingIndicatorId: 'indicator-supplier-slip-warning-days',
    contributionType: 'risk_reduction',
    sourceSystem: 'Supplier Portal',
    impactScore: 6.8,
    points: [
      {
        valueItemId: 'value-wing-shortage-age-buckets',
        title: 'Wing shortage age buckets',
        date: '2024-07-12',
        forecastValue: 8.6,
        actualValue: 8.5,
        sourceLabel: 'wing shortage aging review',
        summary:
          'Age buckets reduced wing shortage aging to 8.5 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-wing-buyer-escalation-readout',
        title: 'Wing buyer escalation readout',
        date: '2025-01-17',
        forecastValue: 8,
        actualValue: 8.3,
        sourceLabel: 'supplier recovery action log',
        summary:
          'Buyer escalation readout reduced wing shortage aging to 8.3 days.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'structures-ncr-response',
    programId: 'program-manufacturing-engineering-effectiveness',
    initiativeId: 'initiative-structures-ncr-response-pilot',
    title: 'Structures NCR Response Pilot',
    shortTitle: 'Structures NCR',
    description:
      'Lighter backdated structures digital-thread trend for NCR triage and reusable response patterns.',
    businessAreaId: 'ba-eng',
    sponsorName: 'VP Manufacturing Engineering',
    beneficiarySummary: 'Structures manufacturing engineers and quality teams',
    startDate: '2024-06-03',
    endDate: '2025-04-25',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service-engineering',
    valueSubTypeId: 'sub-technical-disposition',
    kpiIds: ['kpi-disposition-turnaround', 'kpi-engineering-response-time-to-production-issues'],
    metricLabel: 'Structures NCR response time',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 6,
    forecastFinalValue: 5.4,
    actualFinalValue: 5.2,
    outcomeMetricId: 'outcome-rework-scrap-reduction',
    leadingIndicatorId: 'indicator-engineering-response-cycle-time',
    contributionType: 'quality_improvement',
    sourceSystem: 'MRB System',
    impactScore: 7,
    points: [
      {
        valueItemId: 'value-structures-ncr-triage-rules',
        title: 'Structures NCR triage rules',
        date: '2024-09-06',
        forecastValue: 5.7,
        actualValue: 5.6,
        sourceLabel: 'structures NCR response log',
        summary:
          'NCR triage rules reduced structures response time to 5.6 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-structures-reuse-response-tags',
        title: 'Reusable response tags',
        date: '2025-03-14',
        forecastValue: 5.4,
        actualValue: 5.2,
        sourceLabel: 'structures disposition history',
        summary:
          'Reusable response tags reduced NCR response time to 5.2 days.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'critical-machining-tool-health',
    programId: 'program-smart-factory',
    initiativeId: 'initiative-critical-machining-tool-health-warning',
    title: 'Tool Health Warning Pilot',
    shortTitle: 'Tool Health',
    description:
      'Lighter backdated critical machining trend for warning thresholds and tool-health reviews.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Manufacturing Systems',
    beneficiarySummary: 'Critical machining maintenance and cell leaders',
    startDate: '2024-04-15',
    endDate: '2025-03-21',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId:
      'sub-manufacturing-operations-execution-tooling-and-asset-readiness',
    kpiIds: ['kpi-predictive-maintenance-alert-effectiveness', 'kpi-mttr'],
    metricLabel: 'Critical tool warning lead time',
    unitOfMeasure: 'days',
    baselineValue: 1,
    forecastFinalValue: 2.1,
    actualFinalValue: 1.9,
    outcomeMetricId: 'outcome-oee',
    leadingIndicatorId: 'indicator-predictive-maintenance-alert-effectiveness',
    contributionType: 'risk_reduction',
    attributionStrength: 'enabling',
    sourceSystem: 'Machine Telemetry',
    impactScore: 6.9,
    points: [
      {
        valueItemId: 'value-critical-tool-thresholds',
        title: 'Critical tool thresholds',
        date: '2024-07-19',
        forecastValue: 1.6,
        actualValue: 1.5,
        sourceLabel: 'critical machining threshold report',
        summary:
          'Tool thresholds improved warning lead time to 1.5 days.',
        status: 'realized',
      },
      {
        valueItemId: 'value-critical-tool-review-queue',
        title: 'Tool health review queue',
        date: '2025-02-07',
        forecastValue: 2.1,
        actualValue: 1.9,
        sourceLabel: 'machining tool health review log',
        summary:
          'Tool review queue improved warning lead time to 1.9 days.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'customer-escalation-aging',
    programId: 'program-customer-response',
    initiativeId: 'initiative-customer-escalation-aging-review',
    title: 'Customer Escalation Aging Review',
    shortTitle: 'Escalation Aging',
    description:
      'Lighter backdated customer response trend for escalation aging and owner follow-through.',
    businessAreaId: 'ba-customer',
    sponsorName: 'Head of Customer Support',
    beneficiarySummary: 'Customer support supervisors and escalation owners',
    startDate: '2024-05-20',
    endDate: '2025-04-18',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-customer-support',
    valueSubTypeId: 'sub-support-triage',
    kpiIds: ['kpi-support-response', 'kpi-case-aging'],
    metricLabel: 'Escalation response aging',
    unitOfMeasure: 'median_hours',
    baselineValue: 36,
    forecastFinalValue: 30,
    actualFinalValue: 31.2,
    outcomeMetricId: 'outcome-case-resolution-time',
    leadingIndicatorId: 'indicator-technical-disposition-cycle-time',
    contributionType: 'cycle_time_reduction',
    sourceSystem: 'CRM',
    impactScore: 6.7,
    points: [
      {
        valueItemId: 'value-customer-aging-severity-board',
        title: 'Customer aging severity board',
        date: '2024-08-23',
        forecastValue: 33,
        actualValue: 32.8,
        sourceLabel: 'customer support aging extract',
        summary:
          'Severity board reduced escalation response aging to 32.8 hours.',
        status: 'realized',
      },
      {
        valueItemId: 'value-customer-owner-follow-through',
        title: 'Owner follow-through review',
        date: '2025-03-28',
        forecastValue: 30,
        actualValue: 31.2,
        sourceLabel: 'customer escalation review log',
        summary:
          'Owner follow-through reduced aging to 31.2 hours, behind the 30-hour forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'aog-dispatch-readiness-history',
    programId: 'program-mro-readiness',
    initiativeId: 'initiative-aog-dispatch-readiness-history',
    title: 'AOG Dispatch Readiness History',
    shortTitle: 'AOG Dispatch',
    description:
      'Backdated service-readiness proof for AOG dispatch planning, spare-part ownership, and field technical response before the current roadmap year.',
    businessAreaId: 'ba-mro',
    sponsorName: 'VP Service Operations',
    beneficiarySummary: 'AOG planners, field-service leads, and service engineering',
    startDate: '2024-10-07',
    endDate: '2025-07-25',
    sourceTemplateId:
      'template-field-service-and-mro-support-aircraft-on-ground-response-support-03',
    valueCategoryId: 'cat-service',
    valueSubTypeId: 'sub-aog-response',
    kpiIds: ['kpi-aog-response', 'kpi-aog-engineering-response-time'],
    metricLabel: 'AOG dispatch response time',
    unitOfMeasure: 'median_hours',
    baselineValue: 8.2,
    forecastFinalValue: 7.1,
    actualFinalValue: 7.3,
    outcomeMetricId: 'outcome-aog-downtime',
    leadingIndicatorId: 'indicator-aog-engineering-response-time',
    contributionType: 'cycle_time_reduction',
    attributionStrength: 'contributing',
    sourceSystem: 'AOG Support Desk',
    operationalUnit: 'AOG and service engineering response',
    customerSegment: 'Operators with urgent dispatch events',
    productFamily: 'In-service fleet',
    impactScore: 7.4,
    points: [
      {
        valueItemId: 'value-historical-aog-dispatch-readiness',
        title: 'AOG dispatch readiness review',
        date: '2025-06-06',
        forecastValue: 7.1,
        actualValue: 7.3,
        sourceLabel: 'AOG dispatch response log',
        summary:
          'Dispatch readiness reviews reduced AOG technical response time to 7.3 hours against a 7.1-hour forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'mrb-owner-followup-history',
    programId: 'program-mrb-bfe-working-capital',
    initiativeId: 'initiative-mrb-owner-followup-history',
    title: 'MRB Owner Follow-Up History',
    shortTitle: 'MRB Follow-Up',
    description:
      'Backdated MRB operating-review proof for disposition-owner follow-up and aged nonconformance review.',
    businessAreaId: 'ba-supply',
    sponsorName: 'VP Finance and Supply Chain',
    beneficiarySummary: 'MRB owners, quality leaders, and inventory control',
    startDate: '2024-11-04',
    endDate: '2025-08-22',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service-engineering',
    valueSubTypeId: 'sub-technical-disposition',
    kpiIds: ['kpi-mrb-disposition-cycle-time', 'kpi-disposition-turnaround'],
    metricLabel: 'MRB owner follow-up aging',
    unitOfMeasure: 'aging_days',
    baselineValue: 28,
    forecastFinalValue: 24.5,
    actualFinalValue: 25,
    outcomeMetricId: 'outcome-mrb-inventory-reduction',
    leadingIndicatorId: 'indicator-mrb-disposition-cycle-time',
    contributionType: 'control_improvement',
    attributionStrength: 'contributing',
    sourceSystem: 'MRB System',
    operationalUnit: 'MRB disposition and inventory readiness',
    productFamily: 'Constrained structures material',
    impactScore: 7.1,
    points: [
      {
        valueItemId: 'value-historical-mrb-owner-followup',
        title: 'MRB owner follow-up cadence',
        date: '2025-07-18',
        forecastValue: 24.5,
        actualValue: 25,
        sourceLabel: 'MRB owner follow-up log',
        summary:
          'Owner follow-up cadence reduced MRB aging to 25.0 days, slightly behind the 24.5-day forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'traveler-closure-cadence-history',
    programId: 'program-manufacturing-flow',
    initiativeId: 'initiative-traveler-closure-cadence-history',
    title: 'Traveler Closure Cadence History',
    shortTitle: 'Traveler Closure',
    description:
      'Backdated production-completion proof for late traveler closure, line clearance, and schedule-recovery confidence.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Manufacturing',
    beneficiarySummary: 'Final assembly supervisors, inspectors, and production control',
    startDate: '2024-09-09',
    endDate: '2025-07-11',
    sourceTemplateId:
      'template-production-completion-and-delivery-readiness-documentation-and-record-completion-03',
    valueCategoryId: 'cat-completion',
    valueSubTypeId:
      'sub-production-completion-and-delivery-readiness-documentation-and-record-completion',
    kpiIds: ['kpi-documentation-closeout', 'kpi-build-completion'],
    metricLabel: 'Late traveler closure time',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 7.2,
    forecastFinalValue: 6.1,
    actualFinalValue: 6,
    outcomeMetricId: 'outcome-completion-readiness',
    leadingIndicatorId: 'indicator-closeout-record-completeness',
    contributionType: 'cycle_time_reduction',
    attributionStrength: 'contributing',
    sourceSystem: 'MES',
    operationalUnit: 'Final assembly traveler closeout',
    plant: 'Everett final assembly',
    productionLine: 'Final Assembly',
    impactScore: 7.6,
    points: [
      {
        valueItemId: 'value-historical-traveler-closure-cadence',
        title: 'Late traveler closure cadence',
        date: '2025-06-13',
        forecastValue: 6.1,
        actualValue: 6,
        sourceLabel: 'traveler closeout aging report',
        summary:
          'Closure cadence shortened late traveler closure time to 6.0 days against a 6.1-day forecast.',
        status: 'validated',
      },
    ],
  },
  {
    slug: 'dock-to-stock-recovery-history',
    programId: 'program-material-readiness',
    initiativeId: 'initiative-dock-to-stock-recovery-history',
    title: 'Dock-to-Stock Recovery History',
    shortTitle: 'Dock Recovery',
    description:
      'Backdated material-readiness proof for receiving recovery, dock exceptions, and shortage-risk decisions before work release.',
    businessAreaId: 'ba-supply',
    sponsorName: 'VP Supply Chain',
    beneficiarySummary: 'Receiving, buyers, material planners, and production control',
    startDate: '2024-10-14',
    endDate: '2025-08-29',
    sourceTemplateId:
      'template-supply-chain-performance-supplier-visibility-03',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    kpiIds: ['kpi-past-due-po-lines', 'kpi-material-availability-start'],
    metricLabel: 'Dock-to-stock recovery time',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 5.6,
    forecastFinalValue: 4.7,
    actualFinalValue: 4.8,
    outcomeMetricId: 'outcome-production-stability',
    leadingIndicatorId: 'indicator-material-availability-start',
    contributionType: 'control_improvement',
    attributionStrength: 'contributing',
    sourceSystem: 'ERP',
    operationalUnit: 'Receiving and material readiness',
    supplierName: 'Constrained supplier group',
    productFamily: 'Production-critical purchased parts',
    impactScore: 7.2,
    points: [
      {
        valueItemId: 'value-historical-dock-to-stock-recovery',
        title: 'Dock-to-stock recovery review',
        date: '2025-07-25',
        forecastValue: 4.7,
        actualValue: 4.8,
        sourceLabel: 'ERP receiving exception extract',
        summary:
          'Dock-to-stock recovery reviews reduced receiving exception recovery time to 4.8 days.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'fixture-readiness-response-history',
    programId: 'program-engineering-digital-thread',
    initiativeId: 'initiative-fixture-readiness-response-history',
    title: 'Fixture Readiness Response History',
    shortTitle: 'Fixture Response',
    description:
      'Backdated manufacturing-engineering proof for fixture readiness, tooling issue response, and clearer build execution guidance.',
    businessAreaId: 'ba-eng',
    sponsorName: 'Director Manufacturing Engineering',
    beneficiarySummary: 'Manufacturing engineers, tooling owners, and production supervisors',
    startDate: '2024-08-05',
    endDate: '2025-08-15',
    sourceTemplateId:
      'template-manufacturing-engineering-effectiveness-tooling-fixture-and-method-readiness-02',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId:
      'sub-manufacturing-engineering-effectiveness-tooling-fixture-and-method-readiness',
    kpiIds: ['kpi-tooling-availability', 'kpi-engineering-response-time-to-production-issues'],
    metricLabel: 'Fixture issue response time',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 6.4,
    forecastFinalValue: 5.2,
    actualFinalValue: 5.4,
    outcomeMetricId: 'outcome-schedule-adherence',
    leadingIndicatorId: 'indicator-engineering-response-cycle-time',
    contributionType: 'risk_reduction',
    attributionStrength: 'enabling',
    sourceSystem: 'PLM',
    operationalUnit: 'Manufacturing engineering production support',
    manufacturingCell: 'Tooling and fixture readiness',
    impactScore: 7.3,
    points: [
      {
        valueItemId: 'value-historical-fixture-readiness-response',
        title: 'Fixture readiness response review',
        date: '2025-07-11',
        forecastValue: 5.2,
        actualValue: 5.4,
        sourceLabel: 'tooling readiness response log',
        summary:
          'Fixture readiness reviews reduced tooling issue response time to 5.4 days against a 5.2-day forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'maintenance-dispatch-readiness-history',
    programId: 'program-ops-tech-machine-visibility',
    initiativeId: 'initiative-maintenance-dispatch-readiness-history',
    title: 'Maintenance Dispatch Readiness History',
    shortTitle: 'Dispatch Readiness',
    description:
      'Backdated operations-technology proof for maintenance dispatch, machine-health warnings, and production-stability confidence.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Operations Technology',
    beneficiarySummary: 'Maintenance dispatchers, cell leaders, and production control',
    startDate: '2024-09-16',
    endDate: '2025-08-08',
    sourceTemplateId:
      'template-manufacturing-operations-execution-tooling-and-asset-readiness-02',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId:
      'sub-manufacturing-operations-execution-tooling-and-asset-readiness',
    kpiIds: ['kpi-maintenance-cycle-time', 'kpi-mttr'],
    metricLabel: 'Maintenance dispatch response time',
    unitOfMeasure: 'cycle_time_hours',
    baselineValue: 12,
    forecastFinalValue: 10.2,
    actualFinalValue: 10.7,
    outcomeMetricId: 'outcome-unplanned-downtime-reduction',
    leadingIndicatorId: 'indicator-mttr',
    contributionType: 'risk_reduction',
    attributionStrength: 'contributing',
    sourceSystem: 'CMMS',
    operationalUnit: 'Critical machine reliability',
    plant: 'Machining operations',
    manufacturingCell: 'Critical machining cell',
    impactScore: 7,
    points: [
      {
        valueItemId: 'value-historical-maintenance-dispatch-readiness',
        title: 'Maintenance dispatch readiness review',
        date: '2025-07-18',
        forecastValue: 10.2,
        actualValue: 10.7,
        sourceLabel: 'CMMS dispatch response extract',
        summary:
          'Maintenance dispatch readiness reviews reduced response time to 10.7 hours, behind the 10.2-hour forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'customer-escalation-recovery-history',
    programId: 'program-customer-response',
    initiativeId: 'initiative-customer-escalation-recovery-history',
    title: 'Customer Escalation Recovery History',
    shortTitle: 'Escalation Recovery',
    description:
      'Backdated customer-support proof for field escalation follow-through, customer blocker ownership, and service-recovery confidence.',
    businessAreaId: 'ba-customer',
    sponsorName: 'Head of Customer Support',
    beneficiarySummary: 'Customer support supervisors, field escalations, and account teams',
    startDate: '2024-10-21',
    endDate: '2025-08-01',
    sourceTemplateId:
      'template-customer-support-effectiveness-escalation-reduction-03',
    valueCategoryId: 'cat-customer-support',
    valueSubTypeId: 'sub-customer-support-effectiveness-escalation-reduction',
    kpiIds: ['kpi-case-aging', 'kpi-support-response'],
    metricLabel: 'Customer escalation recovery time',
    unitOfMeasure: 'median_hours',
    baselineValue: 34,
    forecastFinalValue: 29,
    actualFinalValue: 29.8,
    outcomeMetricId: 'outcome-case-resolution-time',
    leadingIndicatorId: 'indicator-technical-disposition-cycle-time',
    contributionType: 'cycle_time_reduction',
    attributionStrength: 'contributing',
    sourceSystem: 'Manual Review',
    operationalUnit: 'Customer escalation recovery',
    customerSegment: 'Operators with active support escalations',
    impactScore: 6.8,
    points: [
      {
        valueItemId: 'value-historical-customer-escalation-recovery',
        title: 'Customer escalation recovery review',
        date: '2025-07-11',
        forecastValue: 29,
        actualValue: 29.8,
        sourceLabel: 'customer escalation recovery review',
        summary:
          'Escalation recovery review reduced customer response aging to 29.8 hours against a 29-hour forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'wing-receiving-recovery-history',
    programId: 'program-supply-chain-optimization',
    initiativeId: 'initiative-wing-receiving-recovery-history',
    title: 'Wing Receiving Recovery History',
    shortTitle: 'Wing Receiving',
    description:
      'Backdated wing-line proof for receiving constraint recovery, supplier commitment follow-up, and shortage escalation decisions.',
    businessAreaId: 'ba-supply',
    sponsorName: 'SVP Supply Chain',
    beneficiarySummary: 'Wing line material planners, buyers, and receiving teams',
    startDate: '2024-09-23',
    endDate: '2025-07-18',
    sourceTemplateId: 'template-supplier-delays',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    kpiIds: ['kpi-supplier-commitment-performance', 'kpi-past-due-po-lines'],
    metricLabel: 'Wing receiving recovery time',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 6.2,
    forecastFinalValue: 5.3,
    actualFinalValue: 5.5,
    outcomeMetricId: 'outcome-supplier-commitment-performance',
    leadingIndicatorId: 'indicator-past-due-po-lines',
    contributionType: 'risk_reduction',
    attributionStrength: 'contributing',
    sourceSystem: 'Supplier Portal',
    operationalUnit: 'Wing line material readiness',
    supplierName: 'Wing line constrained supplier set',
    productFamily: 'Wing structures',
    impactScore: 6.9,
    points: [
      {
        valueItemId: 'value-historical-wing-receiving-recovery',
        title: 'Wing receiving recovery review',
        date: '2025-06-27',
        forecastValue: 5.3,
        actualValue: 5.5,
        sourceLabel: 'wing receiving recovery log',
        summary:
          'Receiving recovery review reduced wing-line material recovery time to 5.5 days.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'machine-intervention-planning-history',
    programId: 'program-smart-factory',
    initiativeId: 'initiative-machine-intervention-planning-history',
    title: 'Machine Intervention Planning History',
    shortTitle: 'Machine Planning',
    description:
      'Backdated critical-machining proof for machine-health intervention planning and maintenance readiness.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Manufacturing Systems',
    beneficiarySummary: 'Critical machining maintenance planners and cell leaders',
    startDate: '2024-10-07',
    endDate: '2025-06-20',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId:
      'sub-manufacturing-operations-execution-tooling-and-asset-readiness',
    kpiIds: ['kpi-critical-machine-connectivity', 'kpi-predictive-maintenance-alert-effectiveness'],
    metricLabel: 'Machine intervention planning lead time',
    unitOfMeasure: 'days',
    baselineValue: 1.4,
    forecastFinalValue: 2.3,
    actualFinalValue: 2.1,
    outcomeMetricId: 'outcome-oee',
    leadingIndicatorId: 'indicator-predictive-maintenance-alert-effectiveness',
    contributionType: 'risk_reduction',
    attributionStrength: 'enabling',
    sourceSystem: 'Machine Telemetry',
    operationalUnit: 'Critical machining readiness',
    plant: 'Machining operations',
    manufacturingCell: 'Critical machining cell',
    productFamily: 'Machined structures',
    impactScore: 6.8,
    points: [
      {
        valueItemId: 'value-historical-machine-intervention-planning',
        title: 'Machine intervention planning review',
        date: '2025-05-30',
        forecastValue: 2.3,
        actualValue: 2.1,
        sourceLabel: 'machine intervention planning log',
        summary:
          'Intervention planning review improved machine warning lead time to 2.1 days against a 2.3-day forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'line-two-clearance-readiness-history',
    programId: 'program-delivery-readiness',
    initiativeId: 'initiative-line-two-clearance-readiness-history',
    title: 'Line 2 Clearance Readiness History',
    shortTitle: 'Line Clearance',
    description:
      'Backdated Final Assembly Line 2 proof for line clearance, open-item recovery, and completion-readiness confidence.',
    businessAreaId: 'ba-mfg',
    sponsorName: 'VP Delivery Operations',
    beneficiarySummary: 'Line 2 production, inspection, and delivery-readiness leaders',
    startDate: '2024-10-14',
    endDate: '2025-07-25',
    sourceTemplateId:
      'template-production-completion-and-delivery-readiness-build-completion-readiness-04',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-completion-readiness',
    kpiIds: ['kpi-build-completion', 'kpi-finished-to-released-cycle-time'],
    metricLabel: 'Line clearance blocker count',
    unitOfMeasure: 'count',
    baselineValue: 58,
    forecastFinalValue: 48,
    actualFinalValue: 50,
    outcomeMetricId: 'outcome-completion-readiness',
    leadingIndicatorId: 'indicator-late-stage-high-risk-blockers',
    contributionType: 'risk_reduction',
    attributionStrength: 'contributing',
    sourceSystem: 'MES',
    operationalUnit: 'Final Assembly Line 2 clearance',
    plant: 'Everett final assembly',
    productionLine: 'Final Assembly Line 2',
    impactScore: 7.1,
    points: [
      {
        valueItemId: 'value-historical-line-two-clearance-readiness',
        title: 'Line clearance readiness review',
        date: '2025-06-20',
        forecastValue: 48,
        actualValue: 50,
        sourceLabel: 'Line 2 clearance blocker review',
        summary:
          'Line clearance readiness review reduced open blockers to 50 against a 48-blocker forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'structures-planning-clarity-history',
    programId: 'program-manufacturing-engineering-effectiveness',
    initiativeId: 'initiative-structures-planning-clarity-history',
    title: 'Structures Planning Clarity History',
    shortTitle: 'Planning Clarity',
    description:
      'Backdated structures-production proof for planning issue clarification, routing updates, and faster engineering response.',
    businessAreaId: 'ba-eng',
    sponsorName: 'VP Manufacturing Engineering',
    beneficiarySummary: 'Structures operators, planners, and manufacturing engineers',
    startDate: '2024-09-30',
    endDate: '2025-07-18',
    sourceTemplateId:
      'template-manufacturing-engineering-effectiveness-process-definition-and-routing-quality-03',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId:
      'sub-manufacturing-engineering-effectiveness-process-definition-and-routing-quality',
    kpiIds: ['kpi-routing-accuracy', 'kpi-engineering-response-time-to-production-issues'],
    metricLabel: 'Planning clarification turnaround',
    unitOfMeasure: 'cycle_time_days',
    baselineValue: 5.5,
    forecastFinalValue: 4.6,
    actualFinalValue: 4.7,
    outcomeMetricId: 'outcome-schedule-adherence',
    leadingIndicatorId: 'indicator-routing-clarification-issue-rate',
    contributionType: 'control_improvement',
    attributionStrength: 'contributing',
    sourceSystem: 'PLM',
    operationalUnit: 'Structures planning and routing support',
    manufacturingCell: 'Structures assembly',
    productFamily: 'Structures work packages',
    impactScore: 7,
    points: [
      {
        valueItemId: 'value-historical-structures-planning-clarity',
        title: 'Structures planning clarification review',
        date: '2025-06-06',
        forecastValue: 4.6,
        actualValue: 4.7,
        sourceLabel: 'structures planning clarification log',
        summary:
          'Planning clarification review reduced routing turnaround to 4.7 days against a 4.6-day forecast.',
        status: 'realized',
      },
    ],
  },
  {
    slug: 'forecast-validation-gap',
    programId: 'program-mrb-bfe-working-capital',
    initiativeId: 'initiative-forecast-benefit-validation-gap',
    title: 'Forecast Benefit Validation Gap',
    shortTitle: 'Forecast Gap',
    description:
      'Backdated forecast-only working-capital review kept explicit so trends can show evidence gaps without turning forecast into actual.',
    businessAreaId: 'ba-supply',
    sponsorName: 'VP Finance and Supply Chain',
    beneficiarySummary: 'Finance, supply chain, and program control',
    startDate: '2025-01-06',
    endDate: '2025-12-19',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    kpiIds: ['kpi-working-capital-released'],
    metricLabel: 'Forecast inventory buffer days',
    unitOfMeasure: 'inventory_buffer_days',
    baselineValue: 18,
    forecastFinalValue: 15.5,
    outcomeMetricId: 'outcome-working-capital-released',
    leadingIndicatorId: 'indicator-inventory-buffer-days',
    contributionType: 'working_capital_release',
    attributionStrength: 'enabling',
    sourceSystem: 'Finance Validation',
    impactScore: 6.5,
    points: [
      {
        valueItemId: 'value-forecast-buffer-hypothesis',
        title: 'Inventory buffer release hypothesis',
        date: '2025-04-04',
        forecastValue: 16.8,
        sourceLabel: 'finance forecast review',
        summary:
          'Finance review captured a forecast inventory buffer reduction hypothesis; no actual release was validated.',
        status: 'forecasted',
      },
      {
        valueItemId: 'value-forecast-buffer-validation-needed',
        title: 'Buffer validation evidence needed',
        date: '2025-09-12',
        forecastValue: 15.5,
        sourceLabel: 'inventory buffer forecast worksheet',
        summary:
          'Forecast remained at 15.5 buffer days, but actual evidence was not yet available.',
        status: 'forecasted',
      },
    ],
  },
];

const backdatedTrendInitiatives: Initiative[] = backdatedTrendPlans.map((plan) => ({
  id: plan.initiativeId,
  programId: plan.programId,
  title: plan.title,
  shortTitle: plan.shortTitle,
  description: plan.description,
  initiativeType: 'pilot',
  status: plan.actualFinalValue === undefined ? 'in_progress' : 'completed',
  businessAreaId: plan.businessAreaId,
  owner: users[0],
  sponsorName: plan.sponsorName,
  beneficiarySummary: plan.beneficiarySummary,
  startDate: plan.startDate,
  endDate: plan.endDate,
  valueItemCount: 0,
  averageImpactScore: 0,
}));

const backdatedTrendValueItems: Omit<
  IncrementalValueItem,
  'impactLabel' | 'createdBy' | 'updatedAt'
>[] = backdatedTrendPlans.flatMap((plan) =>
  plan.points.map((point, index) => trendValueItem(plan, point, index)),
);

export const initiatives: Initiative[] = [
  {
    id: 'initiative-parts-visibility',
    programId: 'program-mro-readiness',
    title: 'Supplier and Parts Readiness',
    shortTitle: 'Parts Readiness',
    description:
      'Surface supplier and parts risk before AOG recovery or service plans stall.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: users[1],
    sponsorName: 'VP Supply Chain',
    beneficiarySummary: 'MRO planners and field support teams',
    startDate: '2026-02-01',
    endDate: '2026-10-31',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-aog-disposition',
    programId: 'program-mro-readiness',
    title: 'AOG Engineering Response',
    shortTitle: 'AOG Response',
    description:
      'Route urgent field repair questions to the right service engineering owner before return-to-service delay grows.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'ba-eng',
    owner: users[0],
    sponsorName: 'VP Engineering',
    beneficiarySummary: 'Field service, operators, and service engineering',
    startDate: '2026-01-15',
    endDate: '2026-08-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-repair-instruction-readiness',
    programId: 'program-mro-readiness',
    title: 'Repair Instruction Readiness',
    shortTitle: 'Repair Instructions',
    description:
      'Make approved repair guidance ready before urgent service need dates.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-eng',
    owner: users[0],
    sponsorName: 'VP Service Engineering',
    beneficiarySummary: 'MRO teams, field service, and operators',
    startDate: '2026-02-01',
    endDate: '2026-09-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-first-time-fix-enablement',
    programId: 'program-mro-readiness',
    title: 'First-Time Fix Enablement',
    shortTitle: 'First-Time Fix',
    description:
      'Coordinate parts, instructions, and technical disposition readiness for urgent field work.',
    initiativeType: 'project',
    status: 'planned',
    businessAreaId: 'ba-field',
    owner: users[1],
    sponsorName: 'Head of Field Service',
    beneficiarySummary: 'Field service teams and customer operators',
    startDate: '2026-03-01',
    endDate: '2026-11-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-mrb-disposition-visibility',
    programId: 'program-mrb-bfe-working-capital',
    title: 'MRB Disposition Visibility',
    shortTitle: 'MRB Visibility',
    description:
      'Prioritize aged MRB material by owner and disposition path so finance reviews focus on releaseable exposure.',
    initiativeType: 'transformation',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: users[1],
    sponsorName: 'VP Finance and Supply Chain',
    beneficiarySummary: 'MRB owners, supply chain, quality, and finance',
    startDate: '2026-01-20',
    endDate: '2026-10-31',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-bfe-real-time-status',
    programId: 'program-mrb-bfe-working-capital',
    title: 'BFE Real-Time Status Control',
    shortTitle: 'BFE Status',
    description:
      'Surface BFE receipt, document, and acceptance exceptions before they create release or inventory risk.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: users[0],
    sponsorName: 'Director Inventory Control',
    beneficiarySummary: 'Program control, supply chain, and finance teams',
    startDate: '2026-02-15',
    endDate: '2026-11-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-inventory-buffer-reduction',
    programId: 'program-mrb-bfe-working-capital',
    title: 'Inventory Buffer Reduction',
    shortTitle: 'Buffer Reduction',
    description:
      'Review excess buffer inventory and release value only where operations and finance validate it is safe.',
    initiativeType: 'project',
    status: 'planned',
    businessAreaId: 'ba-supply',
    owner: users[1],
    sponsorName: 'VP Finance and Supply Chain',
    beneficiarySummary: 'Supply chain, production control, and finance',
    startDate: '2026-03-01',
    endDate: '2026-12-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-completion-control',
    programId: 'program-manufacturing-flow',
    title: 'Build Completion Readiness',
    shortTitle: 'Completion Control',
    description:
      'Surface late-stage quality, inspection, and documentation blockers before release review.',
    initiativeType: 'transformation',
    status: 'planned',
    businessAreaId: 'ba-mfg',
    owner: users[1],
    sponsorName: 'VP Manufacturing',
    beneficiarySummary:
      'Production leaders, quality teams, and delivery readiness teams',
    startDate: '2026-03-01',
    endDate: '2026-12-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-inspection-readiness',
    programId: 'program-manufacturing-flow',
    title: 'Inspection and Closeout Readiness',
    shortTitle: 'Inspection Readiness',
    description:
      'Show inspection package gaps, closeout records, and release blockers by aircraft line before final acceptance.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: users[0],
    sponsorName: 'VP Manufacturing',
    beneficiarySummary: 'Inspection, production control, and delivery readiness teams',
    startDate: '2026-02-01',
    endDate: '2026-10-31',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-release-risk-briefing',
    programId: 'program-manufacturing-flow',
    title: 'Aircraft Release Risk Briefing',
    shortTitle: 'Release Risk',
    description:
      'Create a weekly aircraft release readiness story across blockers, records, and late-stage quality holds.',
    initiativeType: 'project',
    status: 'planned',
    businessAreaId: 'ba-mfg',
    owner: users[1],
    sponsorName: 'VP Manufacturing',
    beneficiarySummary: 'Program leadership and production control',
    startDate: '2026-04-01',
    endDate: '2026-12-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-work-instructions',
    programId: 'program-engineering-digital-thread',
    title: 'Work Instruction and Routing Quality',
    shortTitle: 'Work Instructions',
    description:
      'Align composite-assembly instructions and routings to reduce rework risk at the point of execution.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-eng',
    owner: users[0],
    sponsorName: 'Director Manufacturing Engineering',
    beneficiarySummary:
      'Operators, manufacturing engineering, and quality teams',
    startDate: '2026-01-10',
    endDate: '2026-09-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-shop-floor-engineering-sla',
    programId: 'program-engineering-digital-thread',
    title: 'Shop-Floor Engineering Response',
    shortTitle: 'Engineering Response',
    description:
      'Surface aged manufacturing engineering blockers by production area, issue type, and aircraft impact.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'ba-eng',
    owner: users[0],
    sponsorName: 'Director Manufacturing Engineering',
    beneficiarySummary: 'Production supervisors, operators, and manufacturing engineering',
    startDate: '2026-01-15',
    endDate: '2026-09-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-plm-mes-change-flow',
    programId: 'program-engineering-digital-thread',
    title: 'Released Change Readiness',
    shortTitle: 'Change Readiness',
    description:
      'Show which released engineering changes are not build-ready before outdated instructions reach the floor.',
    initiativeType: 'enhancement',
    status: 'planned',
    businessAreaId: 'ba-eng',
    owner: users[1],
    sponsorName: 'Director Manufacturing Engineering',
    beneficiarySummary: 'Manufacturing engineering, production control, and quality',
    startDate: '2026-03-01',
    endDate: '2026-11-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-material-constraints',
    programId: 'program-material-readiness',
    title: 'Aircraft-Level Material Constraint Visibility',
    shortTitle: 'Material Constraints',
    description:
      'Surface material availability, shortage warning days, and part constraint aging before work release.',
    initiativeType: 'transformation',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: users[1],
    sponsorName: 'VP Supply Chain',
    beneficiarySummary: 'Production control, supply chain, and aircraft line leaders',
    startDate: '2026-01-20',
    endDate: '2026-11-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-supplier-commitment-risk',
    programId: 'program-material-readiness',
    title: 'Supplier Commitment Risk Review',
    shortTitle: 'Supplier Risk',
    description:
      'Tie past-due PO lines, ASN accuracy, and supplier slips to aircraft-level schedule impact.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: users[0],
    sponsorName: 'VP Supply Chain',
    beneficiarySummary: 'Procurement, supplier management, and production control',
    startDate: '2026-02-01',
    endDate: '2026-10-31',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-inventory-accuracy-before-release',
    programId: 'program-material-readiness',
    title: 'Inventory Accuracy Before Work Release',
    shortTitle: 'Inventory Accuracy',
    description:
      'Confirm inventory and kit readiness before aircraft-level work packages are released.',
    initiativeType: 'project',
    status: 'planned',
    businessAreaId: 'ba-supply',
    owner: users[1],
    sponsorName: 'VP Supply Chain',
    beneficiarySummary: 'WMS, stores, production control, and line leaders',
    startDate: '2026-03-01',
    endDate: '2026-12-01',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-critical-machine-connectivity',
    programId: 'program-ops-tech-machine-visibility',
    title: 'Critical Machine Readiness',
    shortTitle: 'Machine Readiness',
    description:
      'Surface critical equipment health and operating signals before constrained assets threaten production stability.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: users[0],
    sponsorName: 'VP Operations Technology',
    beneficiarySummary: 'Maintenance, production control, and operations technology',
    startDate: '2026-01-10',
    endDate: '2026-09-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-predictive-maintenance-alerts',
    programId: 'program-ops-tech-machine-visibility',
    title: 'Maintenance Warning Validation',
    shortTitle: 'Maintenance Warnings',
    description:
      'Compare predictive alerts with downtime events, MTTR, and maintenance response before trust in alerts erodes.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: users[1],
    sponsorName: 'VP Operations Technology',
    beneficiarySummary: 'Maintenance teams and production leaders',
    startDate: '2026-02-01',
    endDate: '2026-11-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-support-triage',
    programId: 'program-customer-response',
    title: 'Customer Support Triage',
    shortTitle: 'Support Triage',
    description:
      'Route urgent support cases by impact, owner, and escalation need.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'ba-customer',
    owner: users[1],
    sponsorName: 'Head of Customer Support',
    beneficiarySummary: 'Support agents, operators, and escalation leaders',
    startDate: '2026-02-15',
    endDate: '2026-11-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  ...backdatedTrendInitiatives,
  ...denseInitiatives,
];

const baseValueItems: Omit<
  IncrementalValueItem,
  'impactLabel' | 'createdBy' | 'updatedAt'
>[] = [
  {
    id: 'value-supplier-delay-awareness',
    initiativeId: 'initiative-parts-visibility',
    sourceTemplateId: 'template-supplier-delays',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    title: 'Supplier shortage risk surfaced before line impact',
    outcomeStatement:
      'Material planners can connect supplier slips to aircraft work before shortages disrupt line or service commitments.',
    technicalInputSummary:
      'Added supplier commitment readiness to planner shortage review.',
    impactScore: 8,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'supply_chain',
    startDate: '2026-04-10',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Supplier status is now tied to one shortage-risk planning review.',
    notes: 'Initial release covers high-priority suppliers.',
    kpiIds: ['kpi-supplier-otd', 'kpi-supplier-lead-time'],
  },
  {
    id: 'value-parts-shortage-readiness',
    initiativeId: 'initiative-parts-visibility',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    title: 'Critical part shortages flagged before AOG or service delay',
    outcomeStatement:
      'MRO teams can identify constrained parts before dispatch or return-to-service work is delayed.',
    technicalInputSummary:
      'Added part shortage risk indicators to the MRO planning view.',
    impactScore: 9.5,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'supply_chain',
    startDate: '2026-06-20',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Pilot planners reported faster shortage review in weekly readiness meetings.',
    notes: '',
    kpiIds: ['kpi-stockout-rate', 'kpi-spare-parts-availability', 'kpi-material-readiness-rate'],
  },
  {
    id: 'value-aog-guidance',
    initiativeId: 'initiative-aog-disposition',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service-engineering',
    valueSubTypeId: 'sub-technical-disposition',
    title: 'AOG engineering dispositions routed before return-to-service delay',
    outcomeStatement:
      'Service teams receive approved technical guidance sooner, reducing delay on field-driven blockers that hold recovery work.',
    technicalInputSummary:
      'Routed urgent repair disposition and engineering review.',
    impactScore: 9.5,
    quantificationType: 'directional',
    confidenceLevel: 'high',
    beneficiaryType: 'field_service',
    startDate: '2026-05-01',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Urgent cases now route directly to service engineering review queue.',
    notes: '',
    kpiIds: ['kpi-aog-response', 'kpi-disposition-turnaround', 'kpi-return-to-service-time'],
  },
  {
    id: 'value-repair-instruction-readiness',
    initiativeId: 'initiative-repair-instruction-readiness',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service-engineering',
    valueSubTypeId: 'sub-technical-disposition',
    title: 'Repair instructions ready before urgent maintenance decisions',
    outcomeStatement:
      'MRO teams can access approved repair guidance earlier, reducing waiting time during urgent maintenance decisions.',
    technicalInputSummary:
      'Published repair instruction readiness queue with disposition and approval status.',
    impactScore: 8,
    quantificationType: 'directional',
    confidenceLevel: 'high',
    beneficiaryType: 'field_service',
    startDate: '2026-05-20',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Repair instruction availability improved to 88% before need.',
    notes: '',
    kpiIds: ['kpi-disposition-turnaround', 'kpi-return-to-service-time'],
  },
  {
    id: 'value-first-time-fix-readiness',
    initiativeId: 'initiative-first-time-fix-enablement',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service',
    valueSubTypeId: 'sub-aog-response',
    title: 'First-time fix prerequisites confirmed before dispatch',
    outcomeStatement:
      'Field teams can confirm parts, instructions, and technical readiness before urgent work starts, improving support for first-time fix performance.',
    technicalInputSummary:
      'Added first-time fix readiness checklist tied to service parts and repair instruction status.',
    impactScore: 7.5,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'field_service',
    startDate: '2026-07-10',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'First-time fix readiness improved from 68% to 76% in the pilot region.',
    notes: '',
    kpiIds: ['kpi-first-contact-resolution', 'kpi-spare-parts-availability'],
  },
  {
    id: 'value-service-spares-aog-readiness',
    initiativeId: 'initiative-first-time-fix-enablement',
    sourceTemplateId:
      'template-inventory-and-spare-parts-optimization-spare-parts-availability-04',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    title: 'AOG critical spares confirmed before field dispatch',
    outcomeStatement:
      'Field service teams can confirm critical spares, substitute paths, and support constraints before dispatch, reducing part-driven delay risk during urgent service work.',
    technicalInputSummary:
      'Connected service-parts readiness, AOG constraint review, and replenishment exceptions for dispatch planning.',
    impactScore: 8.2,
    quantificationType: 'measured_numeric',
    confidenceLevel: 'medium',
    beneficiaryType: 'field_service',
    startDate: '2026-09-03',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'AOG-critical spares stockout exposure reduced in the pilot family; service-fill attribution remains contributing.',
    notes:
      'Operational evidence supports spares readiness; do not convert to financial or customer downtime benefit without downstream validation.',
    kpiIds: [
      'kpi-service-parts-fill-rate',
      'kpi-service-parts-stockout-days',
      'kpi-first-time-fix-readiness',
    ],
    contributionClaims: [
      {
        ...createContributionClaimDraft({
          valueItemId: 'value-service-spares-aog-readiness',
          programId: 'program-mro-readiness',
          initiativeId: 'initiative-first-time-fix-enablement',
          outcomeMetricId: 'outcome-service-parts-fill-rate',
          leadingIndicatorIds: [
            'indicator-service-parts-stockout-days',
            'indicator-first-time-fix-readiness',
          ],
          contributionType: 'risk_reduction',
          attributionStrength: 'contributing',
          realizationStatus: 'in_progress',
          confidence: 'medium',
          reviewCadence: 'monthly',
          lastReviewedDate: '2026-04-22',
          nextReviewDate: '2026-05-22',
          reviewOwner: 'Service parts readiness owner',
          reviewNotes:
            'Confirm AOG dispatch readiness against service-fill outcomes before briefing as realized benefit.',
          evidenceSignalIds: [
            'evidence-service-spares-stockout-review',
            'evidence-aog-spares-dispatch-readiness',
          ],
          claimSummary:
            'AOG spares readiness contributes to service-parts fill performance by reducing part-driven stockout exposure before urgent field dispatch.',
          valueHypothesis:
            'Earlier review of constrained spares and approved substitute paths should reduce service-parts stockout days for urgent support events.',
          leadershipInterpretation:
            'This is contributing operational evidence for service-parts readiness; Inventory/Spares and AOG support systems remain the sources of record for realized fill-rate movement.',
        }),
        id: 'claim-service-spares-aog-readiness',
        additiveSafe: false,
        additiveWarning:
          'Service-parts readiness reduces operational risk; do not convert it to additive financial or downtime benefit.',
        evidenceSignalIds: [
          'evidence-service-spares-stockout-review',
          'evidence-aog-spares-dispatch-readiness',
        ],
        evidenceSignals: [
          {
            id: 'evidence-service-spares-stockout-review',
            contributionClaimId: 'claim-service-spares-aog-readiness',
            programId: 'program-mro-readiness',
            initiativeId: 'initiative-first-time-fix-enablement',
            valueItemId: 'value-service-spares-aog-readiness',
            evidenceType: 'measured',
            signalName: 'Service parts stockout days',
            signalSummary:
              'AOG-critical spare stockout exposure reduced from 12.8 to 9.7 days across the pilot family.',
            relatedOutcomeMetricId: 'outcome-service-parts-fill-rate',
            relatedLeadingIndicatorId: 'indicator-service-parts-stockout-days',
            unitOfMeasure: 'days',
            baselineValue: 12.8,
            currentValue: 9.7,
            forecastValue: 9.2,
            displayValue: '9.7 stockout days',
            displayDelta: '-3.1 days from baseline',
            timeWindow: '2026-04-22',
            sourceLabel: 'service spares readiness review',
            sourceSystem: 'Inventory/Spares System',
            freshness: 'current',
            operationalUnit: 'MRO service parts readiness',
            customerSegment: 'Operators with urgent service events',
            productFamily: 'In-service fleet spares',
            reviewOwner: 'Service parts readiness owner',
            nextProofStep:
              'Confirm stockout recovery evidence with AOG support leadership before treating service-fill movement as realized benefit.',
            confidence: 'medium',
            evidenceStrength: 'moderate',
          },
          {
            id: 'evidence-aog-spares-dispatch-readiness',
            contributionClaimId: 'claim-service-spares-aog-readiness',
            programId: 'program-mro-readiness',
            initiativeId: 'initiative-first-time-fix-enablement',
            valueItemId: 'value-service-spares-aog-readiness',
            evidenceType: 'control_signal',
            signalName: 'AOG dispatch readiness',
            signalSummary:
              'AOG support desk review shows critical spares and approved substitute paths confirmed before dispatch for 78% of pilot events.',
            relatedOutcomeMetricId: 'outcome-service-parts-fill-rate',
            relatedLeadingIndicatorId: 'indicator-first-time-fix-readiness',
            unitOfMeasure: 'percent',
            baselineValue: 68,
            currentValue: 78,
            forecastValue: 82,
            displayValue: '78% dispatch readiness',
            displayDelta: '+10 percentage points from baseline',
            timeWindow: '2026-04-22',
            sourceLabel: 'AOG support desk dispatch review',
            sourceSystem: 'AOG Support Desk',
            freshness: 'current',
            operationalUnit: 'AOG and service response',
            customerSegment: 'Operators with urgent service events',
            productFamily: 'In-service fleet spares',
            reviewOwner: 'AOG support desk lead',
            nextProofStep:
              'Compare dispatch readiness against first-time fix and service-fill outcomes after the next operating cycle.',
            confidence: 'medium',
            evidenceStrength: 'moderate',
          },
        ],
      },
    ],
  },
  {
    id: 'value-mrb-aged-inventory-visibility',
    initiativeId: 'initiative-mrb-disposition-visibility',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    title: 'Aged MRB inventory prioritized before finance review',
    outcomeStatement:
      'MRB owners and finance can focus aged material reviews on inventory most likely to support validated capital release.',
    technicalInputSummary:
      'Prioritized aged MRB inventory by disposition owner and finance-review path.',
    impactScore: 8,
    quantificationType: 'estimated_numeric',
    confidenceLevel: 'medium',
    beneficiaryType: 'supply_chain',
    startDate: '2026-04-18',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Aged MRB over 90 days reduced by $380K; finance validation remains pending.',
    notes: '',
    kpiIds: ['kpi-mrb-inventory-reduction', 'kpi-working-capital-released'],
  },
  {
    id: 'value-mrb-disposition-cycle',
    initiativeId: 'initiative-mrb-disposition-visibility',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    title: 'Faster MRB disposition cycle time',
    outcomeStatement:
      'Quality and supply chain teams can move MRB items to disposition faster, reducing aged inventory exposure.',
    technicalInputSummary:
      'Added MRB disposition aging, owner, and next-action queue.',
    impactScore: 7.5,
    quantificationType: 'measured_numeric',
    confidenceLevel: 'medium',
    beneficiaryType: 'supply_chain',
    startDate: '2026-05-05',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'MRB disposition cycle time down from 28 days to 17 days.',
    notes: '',
    kpiIds: ['kpi-mrb-inventory-reduction', 'kpi-working-capital-released'],
  },
  {
    id: 'value-bfe-status-visibility',
    initiativeId: 'initiative-bfe-real-time-status',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-visibility',
    valueSubTypeId: 'sub-operational-visibility',
    title: 'BFE exceptions surfaced before receipt risk',
    outcomeStatement:
      'Program and supply chain teams can see current BFE status and exceptions sooner, improving control over delivery and inventory risk.',
    technicalInputSummary:
      'Connected BFE supplier status, exception, and receiving signals.',
    impactScore: 7,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'supply_chain',
    startDate: '2026-06-12',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'BFE exception status reached 82% review coverage.',
    notes: '',
    kpiIds: ['kpi-bfe-visibility-control', 'kpi-working-capital-released'],
  },
  {
    id: 'value-bfe-acceptance-document-readiness',
    initiativeId: 'initiative-bfe-real-time-status',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-visibility',
    valueSubTypeId: 'sub-operational-visibility',
    title: 'BFE acceptance document gaps surfaced before receipt',
    outcomeStatement:
      'Receiving, quality, and program teams can see missing BFE acceptance documents before material is needed, reducing late exception handling and avoidable release risk.',
    technicalInputSummary:
      'Linked BFE receiving milestones, document status, and quality acceptance flags into the readiness review.',
    impactScore: 7.6,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'supply_chain',
    startDate: '2026-09-10',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'BFE receipt readiness now includes quality acceptance and missing-document exceptions; financial release impact remains contribution-only.',
    notes:
      'Use as BFE and quality readiness evidence, not as validated working-capital ownership.',
    kpiIds: ['kpi-bfe-visibility-control', 'kpi-inventory-accuracy'],
  },
  {
    id: 'value-working-capital-forecast',
    initiativeId: 'initiative-inventory-buffer-reduction',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    title: 'Excess buffer candidates ready for finance review',
    outcomeStatement:
      'Supply chain and finance can identify excess buffer inventory candidates with clearer operational risk context before capital release decisions.',
    technicalInputSummary:
      'Prioritized inventory buffer candidates with finance validation context.',
    impactScore: 8.5,
    quantificationType: 'estimated_numeric',
    confidenceLevel: 'medium',
    beneficiaryType: 'enterprise_leadership',
    startDate: '2026-08-22',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Forecasted $1.2M working capital release; finance validation pending.',
    notes: '',
    kpiIds: ['kpi-working-capital-released', 'kpi-inventory-carrying-cost-reduction'],
  },
  {
    id: 'value-completion-blockers',
    initiativeId: 'initiative-completion-control',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-completion-readiness',
    title: 'Reduced delay caused by open completion blockers',
    outcomeStatement:
      'Production leaders can see open quality, inspection, and documentation blockers sooner, improving readiness to complete and release work on schedule.',
    technicalInputSummary:
      'Added completion blocker review for open quality items and document gaps.',
    impactScore: 8,
    quantificationType: 'qualitative',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-07-15',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Readiness review now uses a single blocker view.',
    notes: '',
    kpiIds: ['kpi-build-completion', 'kpi-documentation-closeout', 'kpi-delivery-commitment-attainment'],
  },
  {
    id: 'value-wip-control',
    initiativeId: 'initiative-completion-control',
    sourceTemplateId: 'template-wip-control',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId: 'sub-wip-control',
    title: 'Blocked in-process work surfaced before schedule risk',
    outcomeStatement:
      'Manufacturing teams can identify blocked in-process work faster and prioritize action before schedule risk grows.',
    technicalInputSummary:
      'Consolidated WIP blocker reporting across production cells.',
    impactScore: 6,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-09-05',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: '',
    notes: '',
    kpiIds: ['kpi-throughput', 'kpi-work-in-progress-aging'],
  },
  {
    id: 'value-completion-blockers-closed',
    initiativeId: 'initiative-completion-control',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-completion-readiness',
    title: 'Completion blockers closed before release risk',
    outcomeStatement:
      'Production control can see and close late-stage blockers before they threaten aircraft release timing.',
    technicalInputSummary:
      'Prioritized weekly completion blocker closure by aircraft line and owner.',
    impactScore: 8.5,
    quantificationType: 'measured_numeric',
    confidenceLevel: 'high',
    beneficiaryType: 'manufacturing',
    startDate: '2026-04-22',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: '23 late-stage blockers closed this month.',
    notes: '',
    kpiIds: ['kpi-build-completion', 'kpi-schedule-adherence'],
  },
  {
    id: 'value-inspection-package-readiness',
    initiativeId: 'initiative-inspection-readiness',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-inspection-readiness',
    title: 'Inspection package readiness tracked before release',
    outcomeStatement:
      'Inspection teams can see readiness gaps earlier, reducing surprise holds at final completion.',
    technicalInputSummary:
      'Connected inspection package readiness to aircraft completion review.',
    impactScore: 7.5,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-05-18',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Inspection package readiness moved from untracked estimates to reviewed release-gate coverage.',
    notes: '',
    kpiIds: ['kpi-build-completion', 'kpi-delivery-commitment-attainment'],
  },
  {
    id: 'value-closeout-record-completeness',
    initiativeId: 'initiative-inspection-readiness',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-documentation-record-completion',
    title: 'Closeout record gaps surfaced by aircraft',
    outcomeStatement:
      'Delivery readiness teams can identify missing closeout records before they delay release-to-next-step timing.',
    technicalInputSummary:
      'Added closeout record completeness checks to the release-readiness review.',
    impactScore: 7,
    quantificationType: 'qualitative',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-06-06',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Closeout record gaps now reviewed by owner in the weekly release huddle.',
    notes: '',
    kpiIds: ['kpi-documentation-closeout', 'kpi-delivery-commitment-attainment'],
  },
  {
    id: 'value-quality-escape-prevention-review',
    initiativeId: 'initiative-inspection-readiness',
    sourceTemplateId: 'template-quality-and-compliance-quality-visibility-04',
    valueCategoryId: 'cat-quality-and-compliance',
    valueSubTypeId: 'sub-quality-and-compliance-quality-visibility',
    title: 'Quality escape prevention review tied to final inspection',
    outcomeStatement:
      'Quality and final assembly leaders can see repeat defect families, inspection-gate evidence, and escape-risk owners before unresolved issues become release risk.',
    technicalInputSummary:
      'Connected QMS repeat-error history and inspection escape review into the final inspection readiness cadence.',
    impactScore: 8.4,
    quantificationType: 'measured_numeric',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-08-28',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Repeat defect-family evidence and inspection-gate review are now tied to the final assembly readiness story.',
    notes:
      'Evidence supports quality execution and escape-risk readiness; FPY ownership remains with QMS/MES and quality leaders.',
    kpiIds: [
      'kpi-first-pass-yield',
      'kpi-rework-rate',
      'kpi-inspection-package-readiness',
    ],
    contributionClaims: [
      {
        ...createContributionClaimDraft({
          valueItemId: 'value-quality-escape-prevention-review',
          programId: 'program-manufacturing-flow',
          initiativeId: 'initiative-inspection-readiness',
          outcomeMetricId: 'outcome-first-pass-yield',
          leadingIndicatorIds: [
            'indicator-repeat-process-error-count',
            'indicator-inspection-package-readiness',
          ],
          contributionType: 'quality_improvement',
          attributionStrength: 'contributing',
          realizationStatus: 'partially_realized',
          confidence: 'medium',
          reviewCadence: 'monthly',
          lastReviewedDate: '2026-04-18',
          nextReviewDate: '2026-05-18',
          reviewOwner: 'Quality execution review owner',
          reviewNotes:
            'Keep first-pass yield language contribution-safe until QMS/MES confirms sustained movement across the next release cycle.',
          evidenceSignalIds: [
            'evidence-repeat-defect-family-review',
            'evidence-inspection-escape-risk-huddle',
          ],
          claimSummary:
            'Quality escape prevention contributes to first-pass yield by surfacing repeat process errors and inspection-gate readiness before final release risk grows.',
          valueHypothesis:
            'Reducing repeat defect-family recurrence and acting earlier at inspection gates should improve first-pass execution over the review horizon.',
          leadershipInterpretation:
            'Use this as contribution evidence for quality execution; it does not imply OutcomeLine owns FPY baselines or final quality outcomes.',
        }),
        id: 'claim-quality-escape-prevention-fpy',
        additiveSafe: false,
        additiveWarning:
          'Quality execution evidence is not additive financial value and should not be summed into benefit totals.',
        evidenceSignalIds: [
          'evidence-repeat-defect-family-review',
          'evidence-inspection-escape-risk-huddle',
        ],
        evidenceSignals: [
          {
            id: 'evidence-repeat-defect-family-review',
            contributionClaimId: 'claim-quality-escape-prevention-fpy',
            programId: 'program-manufacturing-flow',
            initiativeId: 'initiative-inspection-readiness',
            valueItemId: 'value-quality-escape-prevention-review',
            evidenceType: 'measured',
            signalName: 'Repeat defect family count',
            signalSummary:
              'QMS repeat-defect families under active review moved from 42 to 31 in the pilot inspection gate.',
            relatedOutcomeMetricId: 'outcome-first-pass-yield',
            relatedLeadingIndicatorId: 'indicator-repeat-process-error-count',
            unitOfMeasure: 'count',
            baselineValue: 42,
            currentValue: 31,
            forecastValue: 28,
            displayValue: '31 repeat defect families under review',
            displayDelta: '-11 from baseline',
            timeWindow: '2026-04-18',
            sourceLabel: 'QMS repeat-error review',
            sourceSystem: 'QMS',
            freshness: 'current',
            operationalUnit: 'Quality inspection and nonconformance',
            plant: 'Everett final assembly',
            productionLine: 'Final Assembly Line 2',
            manufacturingCell: 'Final inspection gate',
            productFamily: 'Commercial aircraft final assembly',
            reviewOwner: 'Quality execution review owner',
            nextProofStep:
              'Refresh repeat-defect evidence and compare against next-cycle FPY before briefing sustained quality movement.',
            confidence: 'medium',
            evidenceStrength: 'moderate',
          },
          {
            id: 'evidence-inspection-escape-risk-huddle',
            contributionClaimId: 'claim-quality-escape-prevention-fpy',
            programId: 'program-manufacturing-flow',
            initiativeId: 'initiative-inspection-readiness',
            valueItemId: 'value-quality-escape-prevention-review',
            evidenceType: 'realization_review',
            signalName: 'Inspection escape-risk huddle',
            signalSummary:
              'Inspection-gate huddle reviewed escape-risk owners and showed 89% package readiness for the pilot gate.',
            relatedOutcomeMetricId: 'outcome-first-pass-yield',
            relatedLeadingIndicatorId: 'indicator-inspection-package-readiness',
            unitOfMeasure: 'percent',
            baselineValue: 82,
            currentValue: 89,
            forecastValue: 91,
            displayValue: '89% inspection package readiness',
            displayDelta: '+7 percentage points from baseline',
            timeWindow: '2026-04-18',
            sourceLabel: 'inspection escape prevention review',
            sourceSystem: 'Quality Inspection',
            freshness: 'current',
            operationalUnit: 'Quality inspection and nonconformance',
            plant: 'Everett final assembly',
            productionLine: 'Final Assembly Line 2',
            manufacturingCell: 'Final inspection gate',
            productFamily: 'Commercial aircraft final assembly',
            reviewOwner: 'Quality execution review owner',
            nextProofStep:
              'Attach next-cycle QMS acceptance evidence before calling the FPY story ready to brief.',
            confidence: 'medium',
            evidenceStrength: 'moderate',
          },
        ],
      },
    ],
  },
  {
    id: 'value-release-risk-unmapped',
    initiativeId: 'initiative-release-risk-briefing',
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-delivery-commitment-support',
    title: 'Release-risk brief prepared before weekly aircraft review',
    outcomeStatement:
      'Program leaders can review late-stage release risks in one concise aircraft-level briefing.',
    technicalInputSummary:
      'Created first-pass release risk briefing view for completion leadership.',
    impactScore: 6.5,
    quantificationType: 'qualitative',
    confidenceLevel: 'low',
    beneficiaryType: 'enterprise_leadership',
    startDate: '2026-09-18',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Release risk briefing draft created with blocker summary and delivery-readiness narrative for weekly review.',
    notes:
      'Forecasted readiness claim; delivery performance attribution remains enabling until release review evidence matures.',
    kpiIds: ['kpi-delivery-commitment-attainment'],
    contributionClaims: [
      {
        ...createContributionClaimDraft({
          valueItemId: 'value-release-risk-unmapped',
          initiativeId: 'initiative-release-risk-briefing',
          outcomeMetricId: 'outcome-aircraft-delivery-performance',
          leadingIndicatorIds: [
            'indicator-late-stage-high-risk-blockers',
            'indicator-finished-to-released-cycle-time',
          ],
          contributionType: 'risk_reduction',
          attributionStrength: 'enabling',
          realizationStatus: 'forecasted',
          confidence: 'low',
          reviewCadence: 'weekly',
          lastReviewedDate: '2026-04-15',
          nextReviewDate: '2026-05-08',
          reviewOwner: 'Delivery readiness lead',
          reviewNotes:
            'Review whether the briefing is being used in the weekly aircraft release cadence before strengthening attribution.',
          evidenceSignalIds: [
            'evidence-release-risk-briefing-draft',
            'evidence-release-open-blocker-summary',
          ],
          claimSummary:
            'The release risk briefing is expected to reduce delivery-readiness risk by putting late-stage blockers and release narrative into one executive review package.',
          valueHypothesis:
            'A clearer release-risk narrative should improve leadership readiness to act on blockers before they threaten aircraft delivery commitments.',
          leadershipInterpretation:
            'This is enabling readiness evidence for Aircraft Delivery Performance, not proof that OutcomeLine owns delivery KPI movement.',
        }),
        evidenceSignalIds: [
          'evidence-release-risk-briefing-draft',
          'evidence-release-open-blocker-summary',
        ],
        evidenceSignals: [
          {
            id: 'evidence-release-risk-briefing-draft',
            contributionClaimId:
              'claim-value-release-risk-unmapped-outcome-aircraft-delivery-performance-indicator-late-stage-high-risk',
            valueItemId: 'value-release-risk-unmapped',
            initiativeId: 'initiative-release-risk-briefing',
            evidenceType: 'qualitative_proof',
            signalName: 'Release risk briefing draft created',
            signalSummary:
              'Delivery readiness risk narrative prepared for the weekly aircraft release review.',
            relatedOutcomeMetricId: 'outcome-aircraft-delivery-performance',
            relatedLeadingIndicatorId: 'indicator-late-stage-high-risk-blockers',
            unitOfMeasure: 'qualitative_proof',
            displayValue: 'Release risk briefing ready for weekly review',
            timeWindow: '2026-04-15',
            sourceLabel: 'Weekly release review package',
            sourceSystem: 'Manual Review',
            freshness: 'current',
            operationalUnit: 'Final assembly release readiness',
            plant: 'Everett final assembly',
            productionLine: 'Final Assembly Line 2',
            productFamily: 'Aircraft release package',
            reviewOwner: 'Delivery readiness lead',
            nextProofStep:
              'Confirm weekly review use and attach blocker closure evidence before briefing.',
            confidence: 'low',
            evidenceStrength: 'weak',
          },
          {
            id: 'evidence-release-open-blocker-summary',
            contributionClaimId:
              'claim-value-release-risk-unmapped-outcome-aircraft-delivery-performance-indicator-late-stage-high-risk',
            valueItemId: 'value-release-risk-unmapped',
            initiativeId: 'initiative-release-risk-briefing',
            evidenceType: 'control_signal',
            signalName: 'Open blocker summary included',
            signalSummary:
              'Open blocker summary included in the aircraft release review package for leadership discussion.',
            relatedOutcomeMetricId: 'outcome-aircraft-delivery-performance',
            relatedLeadingIndicatorId: 'indicator-late-stage-high-risk-blockers',
            unitOfMeasure: 'count',
            displayValue: 'Open blocker summary included',
            timeWindow: '2026-04-15',
            sourceLabel: 'Release readiness huddle',
            sourceSystem: 'Manual Review',
            freshness: 'current',
            operationalUnit: 'Final assembly release readiness',
            plant: 'Everett final assembly',
            productionLine: 'Final Assembly Line 2',
            productFamily: 'Aircraft release package',
            reviewOwner: 'Delivery readiness lead',
            nextProofStep:
              'Attach measured blocker closure evidence before treating the briefing as realized proof.',
            confidence: 'medium',
            evidenceStrength: 'moderate',
          },
        ],
      },
    ],
  },
  {
    id: 'value-work-instruction-clarity',
    initiativeId: 'initiative-work-instructions',
    sourceTemplateId: 'template-work-instructions',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId: 'sub-work-instruction-quality',
    title: 'Work-instruction gaps reduced before composite assembly',
    outcomeStatement:
      'Operators can follow clearer, more standardized instructions, reducing variation and rework risk at the point of execution.',
    technicalInputSummary:
      'Created clearer work instructions and standardized routings for composite assembly.',
    impactScore: 8,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-03-25',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'New instruction package released for pilot assembly cell.',
    notes: '',
    kpiIds: ['kpi-first-pass-yield', 'kpi-work-instruction-accuracy-usability'],
  },
  {
    id: 'value-engineering-response-sla',
    initiativeId: 'initiative-shop-floor-engineering-sla',
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId: 'sub-engineering-response',
    title: 'Aged engineering blockers surfaced by aircraft impact',
    outcomeStatement:
      'Production supervisors can see aged engineering constraints by aircraft impact, reducing avoidable delay while blockers are still recoverable.',
    technicalInputSummary:
      'Added manufacturing engineering response aging by area and blocker owner.',
    impactScore: 8,
    quantificationType: 'measured_numeric',
    confidenceLevel: 'high',
    beneficiaryType: 'manufacturing',
    startDate: '2026-04-12',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Engineering response aging is now reviewed by production area.',
    notes: '',
    kpiIds: ['kpi-engineering-response-time', 'kpi-schedule-adherence'],
  },
  {
    id: 'value-plm-mes-change-aging',
    initiativeId: 'initiative-plm-mes-change-flow',
    sourceTemplateId: 'template-work-instructions',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId: 'sub-change-incorporation',
    title: 'Released-change aging surfaced before build',
    outcomeStatement:
      'Manufacturing engineering can track released changes before outdated instructions create shop-floor execution risk.',
    technicalInputSummary:
      'Tracked engineering release readiness, instruction updates, and owner handoffs.',
    impactScore: 7,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-07-16',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Released change aging is now reviewed by program and owning function.',
    notes: '',
    kpiIds: ['kpi-engineering-change-cycle-time', 'kpi-work-instruction-accuracy-usability'],
  },
  {
    id: 'value-change-incorporation-readiness',
    initiativeId: 'initiative-plm-mes-change-flow',
    sourceTemplateId: 'template-work-instructions',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId: 'sub-change-incorporation',
    title: 'Engineering changes checked for MES-ready instructions before build',
    outcomeStatement:
      'Manufacturing engineering and production supervisors can see which released changes are not yet reflected in MES-ready instructions, reducing execution risk before build starts.',
    technicalInputSummary:
      'Connected PLM release status, MES instruction readiness, and owner handoff aging for shop-floor change incorporation.',
    impactScore: 7.8,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-09-02',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Change incorporation readiness is now reviewed before build release; sustained cycle-time movement still needs PLM/MES evidence.',
    notes:
      'Keep the value story focused on manufacturing-engineering readiness until measured change-flow evidence matures.',
    kpiIds: [
      'kpi-engineering-change-incorporation-lag',
      'kpi-work-instruction-accuracy-usability',
    ],
  },
  {
    id: 'value-routing-clarification-issues',
    initiativeId: 'initiative-work-instructions',
    sourceTemplateId: 'template-work-instructions',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId: 'sub-routing-quality',
    title: 'Routing clarification issue patterns grouped by root cause',
    outcomeStatement:
      'Manufacturing engineering can prioritize recurring routing clarification issues, reducing avoidable rework and execution variation.',
    technicalInputSummary:
      'Grouped routing clarification tickets by area, root cause, and aircraft impact.',
    impactScore: 7.5,
    quantificationType: 'qualitative',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-08-04',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Routing clarification patterns are now reviewed with repeat issue families.',
    notes: '',
    kpiIds: ['kpi-first-pass-yield', 'kpi-rework-rate'],
  },
  {
    id: 'value-material-warning-days',
    initiativeId: 'initiative-material-constraints',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    title: 'Shortage risk flagged 14 days before line impact',
    outcomeStatement:
      'Production control can see shortage risk earlier and connect material constraints to aircraft-level work plans before release.',
    technicalInputSummary:
      'Added shortage advance warning days and aircraft impact to material readiness review.',
    impactScore: 9,
    quantificationType: 'measured_numeric',
    confidenceLevel: 'high',
    beneficiaryType: 'supply_chain',
    startDate: '2026-04-05',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Shortage risk flagged 14 days before line impact.',
    notes: '',
    kpiIds: ['kpi-material-readiness-rate', 'kpi-schedule-adherence'],
  },
  {
    id: 'value-past-due-po-aircraft-impact',
    initiativeId: 'initiative-supplier-commitment-risk',
    sourceTemplateId: 'template-supplier-delays',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    title: 'Past-due PO lines grouped by aircraft impact',
    outcomeStatement:
      'Procurement and production control can prioritize supplier recovery actions by aircraft schedule impact instead of raw past-due counts.',
    technicalInputSummary:
      'Grouped past-due PO lines by supplier, aircraft, and work package risk.',
    impactScore: 8,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'supply_chain',
    startDate: '2026-05-25',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Past-due PO lines grouped by aircraft impact in the supplier review.',
    notes: '',
    kpiIds: ['kpi-supplier-otd', 'kpi-supplier-commitment-performance'],
  },
  {
    id: 'value-point-of-use-kit-readiness',
    initiativeId: 'initiative-inventory-accuracy-before-release',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    title: 'Point-of-use kit gaps surfaced before work release',
    outcomeStatement:
      'Kitting and production-control teams can see staged material, substitutes, and shortage exceptions before work release, reducing late material surprises on the line.',
    technicalInputSummary:
      'Added point-of-use kit readiness and shortage exception review to the release planning cadence.',
    impactScore: 8,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-09-24',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Kit readiness review now combines ERP material status and production-control release context; actual readiness evidence is still being gathered.',
    notes:
      'Forecast/readiness story only; do not imply OutcomeLine owns schedule or delivery KPI movement.',
    kpiIds: ['kpi-material-readiness-rate', 'kpi-inventory-accuracy'],
  },
  {
    id: 'value-material-availability-work-release',
    initiativeId: 'initiative-inventory-accuracy-before-release',
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    title: 'Material availability confirmed before work release',
    outcomeStatement:
      'Line leaders can confirm material availability before work release, reducing avoidable schedule disruption from missing parts.',
    technicalInputSummary:
      'Added pre-release material availability check using inventory and WMS signals.',
    impactScore: 7.5,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-08-15',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Pre-release material readiness check is available in the work-release review; measured availability evidence expected after two cycles.',
    notes: 'Measured availability evidence expected after first two release cycles.',
    kpiIds: ['kpi-material-readiness-rate', 'kpi-inventory-accuracy'],
    contributionClaims: [
      {
        ...createContributionClaimDraft({
          valueItemId: 'value-material-availability-work-release',
          initiativeId: 'initiative-inventory-accuracy-before-release',
          outcomeMetricId: 'outcome-schedule-adherence',
          leadingIndicatorIds: ['indicator-material-availability-start'],
          contributionType: 'risk_reduction',
          attributionStrength: 'contributing',
          realizationStatus: 'forecasted',
          confidence: 'medium',
          reviewCadence: 'monthly',
          nextReviewDate: '2026-05-30',
          reviewOwner: 'Supply readiness lead',
          evidenceSignalIds: ['evidence-material-release-check-ready'],
          claimSummary:
            'Pre-release material availability checks are expected to reduce schedule risk by surfacing missing-part blockers before work starts.',
          valueHypothesis:
            'Improving material availability at start of work should support schedule adherence over the next two release cycles.',
          leadershipInterpretation:
            'This is a forecasted risk-reduction claim until observed material availability evidence is added.',
        }),
        evidenceSignalIds: ['evidence-material-release-check-ready'],
        evidenceSignals: [
          {
            id: 'evidence-material-release-check-ready',
            contributionClaimId:
              'claim-value-material-availability-work-release-outcome-schedule-adherence-indicator-material-availabil',
            valueItemId: 'value-material-availability-work-release',
            initiativeId: 'initiative-inventory-accuracy-before-release',
            evidenceType: 'control_signal',
            signalName: 'Pre-release material readiness check available',
            signalSummary:
              'Material availability check added to the work-release review so line leaders can review missing-part risk before work starts.',
            relatedOutcomeMetricId: 'outcome-schedule-adherence',
            relatedLeadingIndicatorId: 'indicator-material-availability-start',
            unitOfMeasure: 'qualitative_proof',
            displayValue: 'Material readiness check available before release',
            timeWindow: '2026-04-15',
            sourceLabel: 'Work-release readiness review',
            sourceSystem: 'Manual Review',
            freshness: 'current',
            operationalUnit: 'Material readiness control',
            productionLine: 'Final assembly work release',
            supplierName: 'Constrained supplier set',
            productFamily: 'Commercial aircraft final assembly',
            reviewOwner: 'Supply readiness lead',
            nextProofStep:
              'Attach measured material availability or shortage-warning evidence from ERP or MES before briefing.',
            confidence: 'medium',
            evidenceStrength: 'weak',
          },
        ],
      },
    ],
  },
  {
    id: 'value-critical-machine-telemetry',
    initiativeId: 'initiative-critical-machine-connectivity',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId: 'sub-downtime-reduction',
    title: 'Critical machine readiness signals surfaced before downtime risk',
    outcomeStatement:
      'Maintenance and production teams can see usable critical-equipment signals before downtime risk escalates.',
    technicalInputSummary:
      'Connected critical equipment and validated usable health signals.',
    impactScore: 8,
    quantificationType: 'measured_numeric',
    confidenceLevel: 'high',
    beneficiaryType: 'manufacturing',
    startDate: '2026-03-14',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Critical machine readiness signals are tied to constrained-asset review.',
    notes: '',
    kpiIds: ['kpi-oee', 'kpi-critical-machine-connectivity'],
  },
  {
    id: 'value-mttr-visible-asset-family',
    initiativeId: 'initiative-critical-machine-connectivity',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId: 'sub-downtime-reduction',
    title: 'MTTR patterns surfaced by asset family',
    outcomeStatement:
      'Maintenance leaders can compare MTTR by asset family, improving focus on downtime response patterns that threaten production stability.',
    technicalInputSummary:
      'Added MTTR by asset family and cell to the maintenance reliability view.',
    impactScore: 7.5,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-05-08',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'MTTR patterns reviewed by asset family.',
    notes: '',
    kpiIds: ['kpi-mttr', 'kpi-oee'],
  },
  {
    id: 'value-predictive-alert-validation',
    initiativeId: 'initiative-predictive-maintenance-alerts',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId: 'sub-downtime-reduction',
    title: 'Predictive alerts validated against downtime events',
    outcomeStatement:
      'Maintenance teams can validate predictive alerts against actual downtime events, improving trust in alerts before production disruption.',
    technicalInputSummary:
      'Matched predictive maintenance alert history to CMMS downtime work orders.',
    impactScore: 7,
    quantificationType: 'qualitative',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-07-22',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: 'Predictive alerts reviewed against actual downtime events.',
    notes: '',
    kpiIds: ['kpi-predictive-maintenance-alert-effectiveness', 'kpi-oee'],
  },
  {
    id: 'value-predictive-work-order-review',
    initiativeId: 'initiative-predictive-maintenance-alerts',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId: 'sub-downtime-reduction',
    title: 'Maintenance warnings linked to work-order response',
    outcomeStatement:
      'Maintenance and production teams can compare equipment warnings with work orders, improving trust in which warnings deserve action before downtime risk grows.',
    technicalInputSummary:
      'Matched machine health warnings to maintenance work-order outcomes for the critical machining cell.',
    impactScore: 7.4,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-09-16',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Predictive-alert review now includes CMMS work-order follow-up; downtime reduction remains a contribution hypothesis until refreshed reliability evidence is reviewed.',
    notes:
      'Use as alert-trust and maintenance-readiness evidence, not as proof of OEE ownership.',
    kpiIds: ['kpi-predictive-maintenance-alert-effectiveness', 'kpi-mttr'],
  },
  {
    id: 'value-support-triage',
    initiativeId: 'initiative-support-triage',
    sourceTemplateId: 'template-support-triage',
    valueCategoryId: 'cat-customer-support',
    valueSubTypeId: 'sub-support-triage',
    title: 'Urgent support cases routed before operator follow-up stalls',
    outcomeStatement:
      'Support teams can route urgent cases sooner, improving responsiveness and reducing escalation delay.',
    technicalInputSummary: 'Automated routing and triage for support tickets.',
    impactScore: 6,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'customer_support',
    startDate: '2026-04-28',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Priority case routing now includes urgency and operator impact.',
    notes: '',
    kpiIds: ['kpi-support-response', 'kpi-first-contact-resolution'],
  },
  {
    id: 'value-case-blocker-view',
    initiativeId: 'initiative-support-triage',
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-visibility',
    valueSubTypeId: 'sub-operational-visibility',
    title: 'Customer case blockers surfaced before escalation aging',
    outcomeStatement:
      'Support leaders can see blocker patterns sooner, improving prioritization and reducing delay in follow-up coordination.',
    technicalInputSummary:
      'Added aged and escalated case blockers to support triage review.',
    impactScore: 8,
    quantificationType: 'qualitative',
    confidenceLevel: 'medium',
    beneficiaryType: 'customer_support',
    startDate: '2026-08-12',
    endDate: null,
    isPointInTime: true,
    evidenceSummary: '',
    notes: '',
    kpiIds: ['kpi-support-response', 'kpi-case-aging'],
  },
];

export const valueItems: IncrementalValueItem[] = [
  ...baseValueItems,
  ...backdatedTrendValueItems,
  ...denseValueItemSeeds,
].map((item) => ({
  ...item,
  contributionClaims: item.contributionClaims ?? seededContributionClaims(item),
  impactLabel: impactLabel(item.impactScore),
  createdBy: users[0],
  updatedAt: new Date('2026-04-17T04:00:00.000Z').toISOString(),
}));

function trendValueItem(
  plan: BackdatedTrendPlan,
  point: BackdatedTrendPointSeed,
  index: number,
): Omit<IncrementalValueItem, 'impactLabel' | 'createdBy' | 'updatedAt'> {
  const status =
    point.status ?? (point.actualValue === undefined ? 'forecasted' : index === plan.points.length - 1 ? 'validated' : 'realized');
  const sourceSystem = point.sourceSystem ?? plan.sourceSystem;
  const evidenceMetadata = trendEvidenceMetadata(plan, point, status, sourceSystem);
  const claimId = `claim-${point.valueItemId}-${plan.slug}`;
  const evidenceId = `evidence-${point.valueItemId}-${plan.slug}`;
  const forecastDisplay = formatTrendSeedValue(point.forecastValue, plan.unitOfMeasure);
  const actualDisplay =
    point.actualValue === undefined
      ? undefined
      : formatTrendSeedValue(point.actualValue, plan.unitOfMeasure);
  const claim = createContributionClaimDraft({
    valueItemId: point.valueItemId,
    initiativeId: plan.initiativeId,
    outcomeMetricId: plan.outcomeMetricId,
    leadingIndicatorIds: [plan.leadingIndicatorId],
    contributionType: plan.contributionType,
    attributionStrength: plan.attributionStrength ?? 'contributing',
    realizationStatus: status,
    confidence: status === 'forecasted' ? 'medium' : 'high',
    reviewCadence: 'monthly',
    lastReviewedDate: point.date,
    nextReviewDate: nextMonthlyReview(point.date),
    reviewOwner: `${plan.sponsorName} value review`,
    reviewNotes:
      status === 'forecasted'
        ? 'Forecast retained without actual evidence; keep out of realized benefit language.'
        : 'Backdated actual evidence reviewed for the benefit trend story.',
    evidenceSignalIds: [evidenceId],
    claimSummary: `${point.title} contributes to ${plan.metricLabel.toLowerCase()} movement with forecast and actual evidence tracked over time.`,
    valueHypothesis: `${plan.title} was expected to move ${plan.metricLabel.toLowerCase()} from ${formatTrendSeedValue(plan.baselineValue, plan.unitOfMeasure)} toward ${formatTrendSeedValue(plan.forecastFinalValue, plan.unitOfMeasure)}.`,
    leadershipInterpretation:
      status === 'forecasted'
        ? `${point.title} remains a forecast signal until operational or finance evidence validates actual movement.`
        : `${point.title} provides scoped operational evidence for the ${plan.title} benefit trend; attribution remains bounded to the linked roadmap work.`,
    forecastedImpact: {
      value: point.forecastValue,
      unitOfMeasure: plan.unitOfMeasure,
      displayValue: `${forecastDisplay} forecast`,
      timeHorizon: periodFromDate(point.date),
      estimateType: status === 'forecasted' ? 'owner_estimate' : 'business_case',
      assumption: 'Seeded forecast captured from the operating review plan before actual evidence was recorded.',
      confidence: 'medium',
    },
  });
  return {
    id: point.valueItemId,
    initiativeId: plan.initiativeId,
    sourceTemplateId: plan.sourceTemplateId,
    valueCategoryId: plan.valueCategoryId,
    valueSubTypeId: plan.valueSubTypeId,
    title: point.title,
    outcomeStatement:
      point.actualValue === undefined
        ? `${plan.beneficiarySummary} have a forecast for ${plan.metricLabel.toLowerCase()}, but actual evidence still needs validation.`
        : `${plan.beneficiarySummary} can see ${plan.metricLabel.toLowerCase()} move from the baseline toward the promised benefit, backed by ${point.sourceLabel}.`,
    technicalInputSummary: point.summary,
    impactScore: plan.impactScore,
    quantificationType:
      point.actualValue === undefined ? 'estimated_numeric' : 'measured_numeric',
    confidenceLevel: status === 'forecasted' ? 'medium' : 'high',
    beneficiaryType:
      plan.businessAreaId === 'ba-supply'
        ? 'supply_chain'
        : plan.businessAreaId === 'ba-mro'
          ? 'field_service'
          : plan.businessAreaId === 'ba-customer'
            ? 'customer_support'
            : 'manufacturing',
    startDate: point.date,
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      actualDisplay === undefined
        ? `${forecastDisplay} forecast; no actual evidence has been validated.`
        : `${actualDisplay} actual versus ${forecastDisplay} forecast from ${point.sourceLabel}.`,
    notes:
      status === 'forecasted'
        ? 'Forecast-only seed point for honest evidence-gap handling.'
        : 'Backdated achieved trend seed point backed by source evidence.',
    kpiIds: plan.kpiIds,
    contributionClaims: [
      {
        ...claim,
        id: claimId,
        realizationStatus: status,
        additiveSafe: false,
        additiveWarning:
          'Trend evidence supports movement storytelling only; do not sum as financial benefit.',
        evidenceSignalIds: [evidenceId],
        evidenceSignals: [
          {
            id: evidenceId,
            contributionClaimId: claimId,
            programId: plan.programId,
            initiativeId: plan.initiativeId,
            valueItemId: point.valueItemId,
            evidenceType:
              point.actualValue === undefined ? 'estimated' : 'measured',
            signalName: plan.metricLabel,
            signalSummary: point.summary,
            relatedOutcomeMetricId: plan.outcomeMetricId,
            relatedLeadingIndicatorId: plan.leadingIndicatorId,
            unitOfMeasure: plan.unitOfMeasure,
            baselineValue: plan.baselineValue,
            currentValue: point.actualValue,
            forecastValue: point.forecastValue,
            targetValue: plan.forecastFinalValue,
            displayValue: actualDisplay ?? `${forecastDisplay} forecast`,
            displayDelta:
              actualDisplay === undefined
                ? 'Forecast only'
                : trendDeltaLabel(plan.baselineValue, point.actualValue!, plan.unitOfMeasure),
            timeWindow: point.date,
            sourceLabel: point.sourceLabel,
            sourceSystem,
            ...evidenceMetadata,
            confidence: status === 'forecasted' ? 'medium' : 'high',
            evidenceStrength: point.actualValue === undefined ? 'moderate' : 'strong',
            notes: point.summary,
          },
        ],
        revisionHistory: [],
      },
    ],
  };
}

function formatTrendSeedValue(value: number, unit: UnitOfMeasure) {
  const rounded = Math.round(value * 10) / 10;
  if (
    unit === 'percent' ||
    unit === 'availability_percent' ||
    unit === 'performance_percent' ||
    unit === 'quality_percent' ||
    unit === 'oee_percent' ||
    unit === 'first_pass_yield_percent'
  ) {
    return `${rounded}%`;
  }
  if (unit === 'median_hours' || unit === 'cycle_time_hours' || unit === 'hours') {
    return `${rounded} hrs`;
  }
  if (unit === 'cycle_time_days' || unit === 'aging_days' || unit === 'days' || unit === 'inventory_buffer_days') {
    return `${rounded} days`;
  }
  if (unit === 'downtime_minutes' || unit === 'minutes') return `${rounded} min`;
  return `${rounded}`;
}

function trendDeltaLabel(baseline: number, current: number, unit: UnitOfMeasure) {
  const delta = Math.round(Math.abs(current - baseline) * 10) / 10;
  return `${formatTrendSeedValue(delta, unit)} from baseline`;
}

function periodFromDate(date: string) {
  const [year, month] = date.split('-').map(Number);
  return `${year} Q${Math.floor((month - 1) / 3) + 1}`;
}

function nextMonthlyReview(date: string) {
  const reviewDate = new Date(`${date}T00:00:00.000Z`);
  reviewDate.setUTCDate(reviewDate.getUTCDate() + 31);
  return reviewDate.toISOString().slice(0, 10);
}

function trendEvidenceMetadata(
  plan: BackdatedTrendPlan,
  point: BackdatedTrendPointSeed,
  status: BenefitRealizationStatus,
  sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>,
): Partial<EvidenceSignal> {
  const base = {
    freshness:
      point.freshness ?? (status === 'forecasted' ? 'unknown' : 'current'),
    reviewOwner: plan.reviewOwner ?? reviewOwnerForTrendSource(plan, sourceSystem),
    nextProofStep:
      plan.nextProofStep ??
      nextProofStepForTrendSource(plan, status, sourceSystem),
    operationalUnit: plan.operationalUnit,
    site: plan.site,
    plant: plan.plant,
    productionLine: plan.productionLine,
    manufacturingCell: plan.manufacturingCell,
    supplierName: plan.supplierName,
    productFamily: plan.productFamily,
    customerSegment: plan.customerSegment,
  } satisfies Partial<EvidenceSignal>;

  if (base.operationalUnit || base.productionLine || base.manufacturingCell) {
    return base;
  }

  if (plan.slug.includes('mrb') || plan.slug.includes('bfe') || plan.slug.includes('inventory')) {
    return {
      ...base,
      operationalUnit: 'MRB, BFE, and inventory readiness',
      supplierName: 'Constrained supplier and buyer-furnished equipment set',
      productFamily: 'High-value constrained material',
    };
  }
  if (plan.slug.includes('aog') || plan.slug.includes('service') || plan.slug.includes('escalation')) {
    return {
      ...base,
      operationalUnit: 'AOG and service response',
      customerSegment: 'Operators with urgent service events',
      productFamily: 'In-service fleet',
    };
  }
  if (plan.slug.includes('machine') || plan.slug.includes('tool')) {
    return {
      ...base,
      operationalUnit: 'Critical machine reliability',
      plant: 'Machining operations',
      manufacturingCell: 'Critical machining cell',
      productFamily: 'Machined structures',
    };
  }
  if (plan.slug.includes('shortage') || plan.slug.includes('kit') || plan.slug.includes('supplier')) {
    return {
      ...base,
      operationalUnit: 'Material readiness control',
      productionLine: 'Wing line constraint cell',
      supplierName: 'Constrained tier-one supplier set',
      productFamily: 'Wing structures and long-lead material',
    };
  }
  if (plan.slug.includes('engineering') || plan.slug.includes('disposition') || plan.slug.includes('ncr')) {
    return {
      ...base,
      operationalUnit: 'Manufacturing engineering response',
      plant: 'Structures manufacturing',
      manufacturingCell: 'Composite assembly cell',
      productFamily: 'Composite structures',
    };
  }
  return {
    ...base,
    operationalUnit: 'Final assembly completion',
    plant: 'Everett final assembly',
    productionLine: 'Final Assembly Line 2',
    productFamily: 'Commercial aircraft final assembly',
  };
}

function reviewOwnerForTrendSource(
  plan: BackdatedTrendPlan,
  sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>,
) {
  if (sourceSystem === 'Finance Validation') return 'Finance validation owner';
  if (sourceSystem === 'MRB System') return 'MRB review owner';
  if (sourceSystem === 'AOG Support Desk') return 'AOG support desk lead';
  if (sourceSystem === 'Machine Telemetry' || sourceSystem === 'CMMS') {
    return 'Operations technology reliability lead';
  }
  if (sourceSystem === 'Supplier Portal') return 'Supplier recovery lead';
  if (sourceSystem === 'Inventory/Spares System') return 'Inventory readiness owner';
  if (plan.businessAreaId === 'ba-eng') return 'Manufacturing engineering lead';
  if (plan.businessAreaId === 'ba-supply') return 'Supply readiness lead';
  return `${plan.sponsorName} value review`;
}

function nextProofStepForTrendSource(
  plan: BackdatedTrendPlan,
  status: BenefitRealizationStatus,
  sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>,
) {
  if (status === 'forecasted') {
    return sourceSystem === 'Finance Validation'
      ? 'Attach finance-reviewed actual inventory exposure before briefing as realized benefit.'
      : 'Attach measured operational evidence before showing an actual benefit line.';
  }
  if (sourceSystem === 'Machine Telemetry' || sourceSystem === 'CMMS') {
    return 'Refresh machine-health evidence against the next reliability review.';
  }
  if (sourceSystem === 'AOG Support Desk') {
    return 'Confirm urgent-service timestamps with the support desk before the next operating review.';
  }
  if (sourceSystem === 'MRB System') {
    return 'Reconcile MRB disposition evidence with inventory exposure before finance review.';
  }
  return `Refresh ${plan.metricLabel.toLowerCase()} evidence in the next monthly value review.`;
}

function seededContributionClaims(item: {
  id: string;
  initiativeId: string;
  kpiIds: string[];
  confidenceLevel?: ConfidenceLevel;
}) {
  const claim = item.kpiIds
    .map((kpiId) => contributionClaimForKpi({ id: kpiId }))
    .find(Boolean);
  if (!claim) {
    return [];
  }
  const reviewProfile = seededReviewProfile(item.id, claim.id);
  const evidenceSignals = evidenceSignalsForClaim(claim.id)
    .filter(() => !reviewProfile.withholdEvidence)
    .map((signal, index) => ({
    ...signal,
    id: `${signal.id}-${item.id}`,
    contributionClaimId: `${claim.id}-${item.id}`,
    valueItemId: item.id,
    timeWindow: reviewProfile.evidenceDates[index] ?? reviewProfile.lastReviewedDate,
    ...seededSignalMetadata(signal, reviewProfile),
  }));
  const outcome = outcomeMetricById(claim.outcomeMetricId);
  return [
    createContributionClaimDraft({
      valueItemId: item.id,
      initiativeId: item.initiativeId,
      outcomeMetricId: claim.outcomeMetricId,
      leadingIndicatorIds: claim.leadingIndicatorIds ?? [],
      contributionType: claim.contributionType,
      attributionStrength: claim.attributionStrength,
      realizationStatus: claim.realizationStatus,
      confidence: item.confidenceLevel ?? claim.confidence,
      claimSummary: claim.claimSummary,
      valueHypothesis: claim.valueHypothesis,
      leadershipInterpretation:
        claim.leadershipInterpretation ??
        `This value item is expected to influence ${outcome?.name ?? 'the linked outcome'} through leading operational evidence.`,
      forecastedImpact: claim.forecastedImpact,
      reviewCadence: reviewProfile.reviewCadence,
      lastReviewedDate: reviewProfile.lastReviewedDate,
      nextReviewDate: reviewProfile.nextReviewDate,
      reviewOwner: reviewProfile.reviewOwner,
      reviewNotes: reviewProfile.reviewNotes,
      evidenceSignalIds: evidenceSignals.map((signal) => signal.id),
    }),
  ].map((draft) => ({
    ...draft,
    id: `${claim.id}-${item.id}`,
    realizationStatus: reviewProfile.realizationStatus ?? draft.realizationStatus,
    confidence: reviewProfile.confidence ?? draft.confidence,
    evidenceSignals,
    revisionHistory: reviewProfile.revisionHistory ?? [],
  }));
}

function seededSignalMetadata(
  signal: EvidenceSignal,
  reviewProfile: ReturnType<typeof seededReviewProfile>,
): Partial<EvidenceSignal> {
  const sourceSystem = signal.sourceSystem;
  return {
    freshness:
      reviewProfile.realizationStatus === 'forecasted'
        ? 'unknown'
        : reviewProfile.nextReviewDate < '2026-05-03'
          ? 'stale'
          : signal.freshness ?? 'current',
    reviewOwner: signal.reviewOwner ?? reviewProfile.reviewOwner,
    nextProofStep:
      signal.nextProofStep ??
      nextProofStepForSeededSignal(signal, reviewProfile),
    operationalUnit: signal.operationalUnit,
    site: signal.site,
    plant: signal.plant,
    productionLine: signal.productionLine,
    manufacturingCell: signal.manufacturingCell,
    supplierName: signal.supplierName,
    productFamily: signal.productFamily,
    customerSegment: signal.customerSegment,
    ...(signal.operationalUnit
      ? {}
      : fallbackEvidenceContext(signal.relatedLeadingIndicatorId, sourceSystem)),
  };
}

function fallbackEvidenceContext(
  indicatorId?: string,
  sourceSystem?: EvidenceSignal['sourceSystem'],
): Partial<EvidenceSignal> {
  if (sourceSystem === 'Finance Validation' || sourceSystem === 'Finance') {
    return {
      operationalUnit: 'Finance validation review',
      productFamily: 'Working capital exposure',
    };
  }
  if (indicatorId?.includes('mrb') || sourceSystem === 'MRB System') {
    return {
      operationalUnit: 'MRB, BFE, and inventory readiness',
      productFamily: 'High-value constrained material',
    };
  }
  if (indicatorId?.includes('aog') || sourceSystem === 'AOG Support Desk') {
    return {
      operationalUnit: 'AOG and service engineering response',
      customerSegment: 'Operators with urgent service events',
      productFamily: 'In-service fleet',
    };
  }
  if (sourceSystem === 'Machine Telemetry' || sourceSystem === 'CMMS') {
    return {
      operationalUnit: 'Critical machine reliability',
      plant: 'Machining operations',
      manufacturingCell: 'Critical machining cell',
      productFamily: 'Machined structures',
    };
  }
  return {
    operationalUnit: 'Value realization review',
  };
}

function nextProofStepForSeededSignal(
  signal: EvidenceSignal,
  reviewProfile: ReturnType<typeof seededReviewProfile>,
) {
  if (signal.sourceSystem === 'Finance Validation' || signal.sourceSystem === 'Finance') {
    return 'Confirm finance-reviewed actuals before using this as validated financial benefit.';
  }
  if (reviewProfile.withholdEvidence || reviewProfile.realizationStatus === 'forecasted') {
    return 'Attach measured or observed source evidence before executive briefing.';
  }
  if (signal.evidenceStrength === 'weak') {
    return 'Add a stronger measured or reviewed evidence signal before briefing.';
  }
  return 'Refresh source evidence before the next executive value review.';
}

function seededReviewProfile(itemId: string, claimId: string) {
  const base = {
    reviewCadence: 'monthly' as const,
    lastReviewedDate: '2026-04-15',
    nextReviewDate: '2026-05-15',
    reviewOwner: 'Value realization lead',
    reviewNotes: 'Review evidence before the next executive value realization briefing.',
    evidenceDates: ['2026-04-01', '2026-04-08', '2026-04-15', '2026-04-15'],
    withholdEvidence: false,
    realizationStatus: undefined as BenefitRealizationStatus | undefined,
    confidence: undefined as ConfidenceLevel | undefined,
    revisionHistory: undefined as ReturnType<typeof createContributionClaimDraft>['revisionHistory'],
  };
  if (claimId.includes('mrb-bfe') || itemId.includes('inventory') || itemId.includes('capital')) {
    return {
      ...base,
      realizationStatus: 'forecasted' as const,
      reviewNotes: 'Finance validation is pending before this forecast can be treated as realized value.',
      nextReviewDate: '2026-05-24',
      revisionHistory: [
        {
          id: `revision-${itemId}-working-capital-forecast`,
          revisedAt: '2026-04-20T12:00:00.000Z',
          previousRealizationStatus: 'planned' as const,
          revisedRealizationStatus: 'forecasted' as const,
          revisedForecastedImpact: {
            value: 1200000,
            unitOfMeasure: 'dollars_released' as const,
            displayValue: '$1.2M forecasted working capital release',
            timeHorizon: 'next two quarters',
            estimateType: 'owner_estimate' as const,
            assumption: 'Finance review pending.',
            confidence: 'medium' as const,
          },
          revisionSummary: 'Forecast revised after MRB aging and BFE visibility evidence emerged.',
          revisedBy: 'Finance review owner',
        },
      ],
    };
  }
  if (claimId.includes('schedule')) {
    return {
      ...base,
      realizationStatus: 'partially_realized' as const,
      reviewNotes: 'Measured blocked WIP and blocker closure signals are strong enough for the monthly review.',
    };
  }
  if (claimId.includes('aog')) {
    return {
      ...base,
      realizationStatus: 'partially_realized' as const,
      confidence: 'high' as const,
      reviewNotes: 'AOG response-time evidence is emerging; keep downtime attribution contributing until support metrics validate the outcome.',
      nextReviewDate: '2026-05-08',
    };
  }
  if (claimId.includes('work-instruction')) {
    return {
      ...base,
      realizationStatus: 'in_progress' as const,
      reviewNotes: 'Instruction aging and qualitative manufacturing engineering proof support an enabling FPY story.',
    };
  }
  if (claimId.includes('predictive-maintenance')) {
    return {
      ...base,
      realizationStatus: 'in_progress' as const,
      reviewNotes: 'Connectivity and downtime evidence are improving; validate OEE contribution after the next operations review.',
      evidenceDates: ['2026-01-10', '2026-01-12', '2026-01-20', '2026-01-22'],
      nextReviewDate: '2026-04-15',
    };
  }
  if (itemId.includes('supplier') || itemId.includes('shortage')) {
    return {
      ...base,
      realizationStatus: 'in_progress' as const,
      reviewNotes: 'Material and supplier readiness evidence is emerging; keep attribution as contributing or risk reduction until schedule movement is validated.',
      evidenceDates: ['2026-04-01', '2026-04-15'],
      nextReviewDate: '2026-05-15',
    };
  }
  if (itemId.includes('support-triage')) {
    return {
      ...base,
      realizationStatus: 'validated' as const,
      reviewNotes: 'Support review validated the response-time contribution for the pilot population.',
      nextReviewDate: '2026-06-01',
    };
  }
  if (itemId.includes('case-blocker')) {
    return {
      ...base,
      realizationStatus: 'forecasted' as const,
      withholdEvidence: true,
      reviewNotes: 'Forecast needs first evidence signal after support leaders complete the review.',
      nextReviewDate: '2026-05-10',
    };
  }
  return base;
}
