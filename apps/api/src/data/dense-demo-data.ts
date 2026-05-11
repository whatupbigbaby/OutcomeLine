import type {
  BeneficiaryType,
  IncrementalValueItem,
  Initiative,
  Kpi,
  Program,
  QuantificationType,
  UserSummary,
} from '@value-trak/types';
import { createContributionClaimDraft } from '@value-trak/types';
import {
  legacyImpactToNeedleMoverScore,
  NEEDLE_MOVER_HIGH_THRESHOLD,
} from '../common/needle-mover-score';

type DenseValueSeed = Omit<
  IncrementalValueItem,
  'impactLabel' | 'createdBy' | 'updatedAt'
>;
type DenseValueKind =
  | 'supplier'
  | 'inventory'
  | 'manufacturing'
  | 'completion'
  | 'engineering'
  | 'disposition'
  | 'visibility';
type DenseValueTuple = [DenseValueKind, string, number, string, string];
type DenseProgramFamily =
  | 'material_readiness'
  | 'machine_readiness'
  | 'completion_readiness'
  | 'engineering_response';

const jane: UserSummary = {
  id: 'user-jane',
  email: 'jane.value@company.com',
  displayName: 'Jane Value',
  roles: ['admin', 'contributor'],
  isActive: true,
};

const alex: UserSummary = {
  id: 'user-alex',
  email: 'alex.portfolio@company.com',
  displayName: 'Alex Portfolio',
  roles: ['contributor'],
  isActive: true,
};

const valueKindMeta: Record<
  DenseValueKind,
  {
    sourceTemplateId: string;
    valueCategoryId: string;
    valueSubTypeId: string;
    beneficiaryType: BeneficiaryType;
    quantificationType: QuantificationType;
    kpiIds: string[];
  }
> = {
  supplier: {
    sourceTemplateId: 'template-supplier-delays',
    valueCategoryId: 'cat-supply-chain',
    valueSubTypeId: 'sub-supplier-visibility',
    beneficiaryType: 'supply_chain',
    quantificationType: 'directional',
    kpiIds: ['kpi-supplier-otd', 'kpi-supplier-lead-time'],
  },
  inventory: {
    sourceTemplateId: 'template-spare-availability',
    valueCategoryId: 'cat-inventory',
    valueSubTypeId: 'sub-spare-parts-availability',
    beneficiaryType: 'supply_chain',
    quantificationType: 'directional',
    kpiIds: [
      'kpi-stockout-rate',
      'kpi-spare-parts-availability',
      'kpi-material-readiness-rate',
    ],
  },
  manufacturing: {
    sourceTemplateId: 'template-wip-control',
    valueCategoryId: 'cat-manufacturing',
    valueSubTypeId: 'sub-wip-control',
    beneficiaryType: 'manufacturing',
    quantificationType: 'directional',
    kpiIds: [
      'kpi-throughput',
      'kpi-work-in-progress-aging',
      'kpi-schedule-adherence',
    ],
  },
  completion: {
    sourceTemplateId: 'template-completion-blockers',
    valueCategoryId: 'cat-completion',
    valueSubTypeId: 'sub-completion-readiness',
    beneficiaryType: 'manufacturing',
    quantificationType: 'directional',
    kpiIds: [
      'kpi-build-completion',
      'kpi-documentation-closeout',
      'kpi-delivery-commitment-attainment',
    ],
  },
  engineering: {
    sourceTemplateId: 'template-work-instructions',
    valueCategoryId: 'cat-engineering',
    valueSubTypeId: 'sub-work-instruction-quality',
    beneficiaryType: 'manufacturing',
    quantificationType: 'directional',
    kpiIds: [
      'kpi-first-pass-yield',
      'kpi-routing-accuracy',
      'kpi-work-instruction-accuracy-usability',
    ],
  },
  disposition: {
    sourceTemplateId: 'template-disposition-speed',
    valueCategoryId: 'cat-service-engineering',
    valueSubTypeId: 'sub-technical-disposition',
    beneficiaryType: 'field_service',
    quantificationType: 'directional',
    kpiIds: [
      'kpi-disposition-turnaround',
      'kpi-engineering-response-time-to-production-issues',
    ],
  },
  visibility: {
    sourceTemplateId: 'template-operational-view',
    valueCategoryId: 'cat-visibility',
    valueSubTypeId: 'sub-operational-visibility',
    beneficiaryType: 'internal_operations',
    quantificationType: 'qualitative',
    kpiIds: ['kpi-decision-cycle-time', 'kpi-data-accuracy-rate'],
  },
};

export const densePrograms: Program[] = [
  {
    id: 'program-supply-chain-optimization',
    name: 'Material Readiness - Wing Line Constraint Cell',
    objective:
      'Stabilize delivery-critical material flow by surfacing supplier commitments, shortage risk, and escalation owners before line impact.',
    description:
      'Focus supplier commitments, shortage recovery, and material escalation on constrained wing-line and service demand.',
    businessAreaId: 'ba-supply',
    ownerName: 'Alex Portfolio',
    sponsorName: 'SVP Supply Chain',
    status: 'active',
    strategicTheme: 'Material readiness',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'program-smart-factory',
    name: 'Factory Machine Readiness - Critical Machining Cell',
    objective:
      'Protect constrained machining capacity by surfacing equipment health and maintenance response needs before downtime disrupts flow.',
    description:
      'Prioritize critical equipment, downtime detection, and maintenance warning quality across constrained production assets.',
    businessAreaId: 'ba-mfg',
    ownerName: 'Jane Value',
    sponsorName: 'VP Manufacturing Systems',
    status: 'active',
    strategicTheme: 'Machine readiness',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  {
    id: 'program-delivery-readiness',
    name: 'Production Completion Readiness - Final Assembly Line 2',
    objective:
      'Protect committed deliveries by accelerating final assembly, inspection, record closeout, and release readiness.',
    description:
      'Accelerate final assembly, inspection, record closeout, and release readiness for committed deliveries.',
    businessAreaId: 'ba-mfg',
    ownerName: 'Casey Delivery',
    sponsorName: 'VP Delivery Operations',
    status: 'at_risk',
    strategicTheme: 'Delivery readiness',
    startDate: '2026-01-15',
    endDate: '2026-12-31',
  },
  {
    id: 'program-manufacturing-engineering-effectiveness',
    name: 'Manufacturing Engineering Response - Structures',
    objective:
      'Strengthen production support by reducing delay from aged engineering questions, routing gaps, and released-change readiness.',
    description:
      'Keep structures production moving with clearer routings, usable instructions, and faster engineering response.',
    businessAreaId: 'ba-eng',
    ownerName: 'Taylor Engineering',
    sponsorName: 'VP Manufacturing Engineering',
    status: 'active',
    strategicTheme: 'Engineering effectiveness',
    startDate: '2026-01-01',
    endDate: '2026-12-15',
  },
];

const denseInitiativeFamilies: Record<string, DenseProgramFamily> = {
  'initiative-supplier-commitment-control': 'material_readiness',
  'initiative-critical-parts-readiness': 'material_readiness',
  'initiative-material-flow-escalation': 'material_readiness',
  'initiative-cell-visibility': 'machine_readiness',
  'initiative-equipment-readiness': 'machine_readiness',
  'initiative-wip-priority-hub': 'machine_readiness',
  'initiative-final-assembly-control': 'completion_readiness',
  'initiative-inspection-record-closeout': 'completion_readiness',
  'initiative-release-readiness-room': 'completion_readiness',
  'initiative-routing-quality': 'engineering_response',
  'initiative-engineering-response-cell': 'engineering_response',
  'initiative-tooling-method-readiness': 'engineering_response',
};

const denseFamilyKpiIds: Record<
  DenseProgramFamily,
  Partial<Record<DenseValueKind, string[]>>
> = {
  material_readiness: {
    supplier: ['kpi-supplier-commitment-performance', 'kpi-supplier-lead-time'],
    inventory: ['kpi-material-readiness-rate', 'kpi-inventory-accuracy'],
    visibility: ['kpi-material-readiness-rate', 'kpi-supplier-lead-time'],
  },
  machine_readiness: {
    manufacturing: ['kpi-oee', 'kpi-critical-machine-connectivity', 'kpi-mttr'],
    visibility: [
      'kpi-critical-machine-connectivity',
      'kpi-predictive-maintenance-alert-effectiveness',
      'kpi-oee',
    ],
    completion: [
      'kpi-predictive-maintenance-alert-effectiveness',
      'kpi-mttr',
      'kpi-oee',
    ],
  },
  completion_readiness: {
    completion: [
      'kpi-build-completion',
      'kpi-documentation-closeout',
      'kpi-delivery-commitment-attainment',
    ],
    manufacturing: [
      'kpi-work-in-progress-aging',
      'kpi-build-completion',
      'kpi-schedule-adherence',
    ],
    visibility: [
      'kpi-delivery-commitment-attainment',
      'kpi-finished-to-released-cycle-time',
      'kpi-inspection-package-readiness',
    ],
  },
  engineering_response: {
    engineering: [
      'kpi-work-instruction-accuracy-usability',
      'kpi-routing-accuracy',
      'kpi-rework-rate',
    ],
    disposition: [
      'kpi-engineering-response-time-to-production-issues',
      'kpi-plm-to-mes-change-flow-time',
      'kpi-engineering-change-incorporation-lag',
    ],
    manufacturing: [
      'kpi-engineering-response-time-to-production-issues',
      'kpi-routing-accuracy',
      'kpi-rework-rate',
    ],
    visibility: [
      'kpi-plm-to-mes-change-flow-time',
      'kpi-engineering-change-incorporation-lag',
      'kpi-work-instruction-accuracy-usability',
    ],
  },
};

export const denseInitiatives: Initiative[] = [
  {
    id: 'initiative-supplier-commitment-control',
    programId: 'program-supply-chain-optimization',
    title: 'Supplier Commitment Recovery Cell',
    shortTitle: 'Supplier Control',
    description:
      'Surface late supplier commitments and escalation owners before wing-line shortages affect build plans.',
    initiativeType: 'transformation',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: alex,
    sponsorName: 'SVP Supply Chain',
    beneficiarySummary:
      'Supply planners, program control, and material escalation teams',
    startDate: '2026-01-20',
    endDate: '2026-10-31',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-critical-parts-readiness',
    programId: 'program-supply-chain-optimization',
    title: 'Critical Parts Readiness Model',
    shortTitle: 'Parts Readiness',
    description:
      'Prioritize constrained parts and shortage risk by program, aircraft, and delivery impact.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: alex,
    sponsorName: 'Director Materials',
    beneficiarySummary:
      'Material planners, service readiness leaders, and production control',
    startDate: '2026-01-15',
    endDate: '2026-11-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-material-flow-escalation',
    programId: 'program-supply-chain-optimization',
    title: 'Material Flow Escalation',
    shortTitle: 'Flow Escalation',
    description:
      'Route material risks and shortage blockers to the right escalation owners before recovery time is lost.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'ba-supply',
    owner: jane,
    sponsorName: 'Director Supply Chain Execution',
    beneficiarySummary:
      'Material control, supplier management, and production leadership',
    startDate: '2026-02-10',
    endDate: '2026-12-10',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-cell-visibility',
    programId: 'program-smart-factory',
    title: 'Critical Machine Readiness',
    shortTitle: 'Machine Readiness',
    description:
      'Surface usable equipment health and downtime-risk signals for priority production assets.',
    initiativeType: 'transformation',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: jane,
    sponsorName: 'VP Manufacturing Systems',
    beneficiarySummary:
      'Production supervisors, cell leaders, and operations control',
    startDate: '2026-01-10',
    endDate: '2026-12-01',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-equipment-readiness',
    programId: 'program-smart-factory',
    title: 'Maintenance Warning Quality',
    shortTitle: 'Warning Quality',
    description:
      'Make machine-health warnings useful before equipment failures interrupt production flow.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: alex,
    sponsorName: 'Director Operations Readiness',
    beneficiarySummary: 'Production maintenance, tooling, and shift leadership',
    startDate: '2026-02-01',
    endDate: '2026-10-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-wip-priority-hub',
    programId: 'program-smart-factory',
    title: 'Production Priority Flow',
    shortTitle: 'Priority Flow',
    description:
      'Surface blocked work, downtime risk, and priority queues across constrained production assets.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: alex,
    sponsorName: 'VP Manufacturing',
    beneficiarySummary:
      'Production control, supervisors, and manufacturing leadership',
    startDate: '2026-01-25',
    endDate: '2026-09-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-final-assembly-control',
    programId: 'program-delivery-readiness',
    title: 'Late-Stage Completion Blockers',
    shortTitle: 'Completion Blockers',
    description:
      'Surface completion blockers across late-stage assembly, inspection, and release gates before delivery risk grows.',
    initiativeType: 'transformation',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: jane,
    sponsorName: 'VP Delivery Operations',
    beneficiarySummary:
      'Final assembly, inspection, quality, and delivery readiness leaders',
    startDate: '2026-02-01',
    endDate: '2026-12-20',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-inspection-record-closeout',
    programId: 'program-delivery-readiness',
    title: 'Inspection Readiness Control',
    shortTitle: 'Inspection Readiness',
    description:
      'Surface inspection holds, record gaps, and acceptance blockers before release review.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-mfg',
    owner: alex,
    sponsorName: 'Director Quality Operations',
    beneficiarySummary:
      'Quality teams, production completion teams, and delivery commitments',
    startDate: '2026-01-15',
    endDate: '2026-11-30',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-release-readiness-room',
    programId: 'program-delivery-readiness',
    title: 'Release Readiness Handoff',
    shortTitle: 'Release Readiness',
    description:
      'Coordinate final blockers and handoffs that determine release-to-next-step readiness.',
    initiativeType: 'project',
    status: 'planned',
    businessAreaId: 'ba-mfg',
    owner: jane,
    sponsorName: 'VP Delivery Operations',
    beneficiarySummary:
      'Delivery managers, completion leaders, and program sponsors',
    startDate: '2026-03-01',
    endDate: '2026-12-31',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-routing-quality',
    programId: 'program-manufacturing-engineering-effectiveness',
    title: 'Routing Accuracy Improvement',
    shortTitle: 'Routing Quality',
    description:
      'Clarify routings and process definitions where unclear instructions create execution friction.',
    initiativeType: 'enhancement',
    status: 'in_progress',
    businessAreaId: 'ba-eng',
    owner: jane,
    sponsorName: 'VP Manufacturing Engineering',
    beneficiarySummary:
      'Operators, manufacturing engineers, and quality partners',
    startDate: '2026-01-05',
    endDate: '2026-10-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-engineering-response-cell',
    programId: 'program-manufacturing-engineering-effectiveness',
    title: 'Shop-Floor Engineering Response',
    shortTitle: 'Engineering Response',
    description:
      'Create a faster operating rhythm for production engineering support and urgent dispositions.',
    initiativeType: 'project',
    status: 'in_progress',
    businessAreaId: 'ba-eng',
    owner: alex,
    sponsorName: 'Director Manufacturing Engineering',
    beneficiarySummary:
      'Production teams waiting on engineering guidance and disposition',
    startDate: '2026-01-15',
    endDate: '2026-09-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
  {
    id: 'initiative-tooling-method-readiness',
    programId: 'program-manufacturing-engineering-effectiveness',
    title: 'Fixture and Method Readiness',
    shortTitle: 'Method Readiness',
    description:
      'Confirm engineering releases translate into shop-floor instructions, routings, and methods before production need dates.',
    initiativeType: 'enhancement',
    status: 'planned',
    businessAreaId: 'ba-eng',
    owner: jane,
    sponsorName: 'Director Methods Engineering',
    beneficiarySummary:
      'Production cells, tooling teams, and manufacturing engineering',
    startDate: '2026-02-01',
    endDate: '2026-11-15',
    valueItemCount: 0,
    averageImpactScore: 0,
  },
];

const densePlans: Array<{ initiativeId: string; items: DenseValueTuple[] }> = [
  {
    initiativeId: 'initiative-supplier-commitment-control',
    items: [
      [
        'supplier',
        '2026-02-18',
        3,
        'Earlier supplier slip detection',
        'Supply planners can see late supplier signals sooner, reducing surprise material shortages in weekly commit reviews.',
      ],
      [
        'supplier',
        '2026-03-18',
        4,
        'Supplier recovery dates surfaced before line impact',
        'Program teams can compare supplier recovery dates by aircraft impact and focus escalation on the highest-risk commitments.',
      ],
      [
        'supplier',
        '2026-03-20',
        5,
        'Priority supplier risk surfaced sooner',
        'Leadership can identify supplier commitments that threaten customer delivery earlier and intervene before schedule impact grows.',
      ],
      [
        'visibility',
        '2026-04-09',
        4,
        'Constrained supplier commits prioritized by delivery risk',
        'Supply chain leaders can review constrained supplier commitments without reconciling separate status files.',
      ],
      [
        'supplier',
        '2026-06-18',
        4,
        'Faster escalation of late supplier promises',
        'Escalation owners can act on late supplier promises faster because risk is routed with ownership and delivery context.',
      ],
      [
        'supplier',
        '2026-09-10',
        3,
        'Supplier follow-up cadence tightened before commitment slips',
        'Buyers and planners have a consistent supplier follow-up cadence, reducing time spent chasing commitment updates.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-critical-parts-readiness',
    items: [
      [
        'inventory',
        '2026-01-30',
        3,
        'High-risk parts surfaced before line impact',
        'Material teams can distinguish high-risk parts from routine shortages and focus attention on delivery-critical constraints.',
      ],
      [
        'inventory',
        '2026-03-19',
        4,
        'Critical shortage priorities aligned sooner',
        'Production and service leaders can agree on shortage priorities before constraints disrupt committed work.',
      ],
      [
        'inventory',
        '2026-03-22',
        4,
        'Earlier awareness of alternate stock paths',
        'Planners can identify alternate inventory paths earlier, reducing reactive searches for constrained parts.',
      ],
      [
        'inventory',
        '2026-06-20',
        5,
        'Critical spare parts confirmed before recovery demand',
        'MRO and production teams can protect high-priority support needs by seeing shortage risk and available inventory together.',
      ],
      [
        'inventory',
        '2026-07-02',
        4,
        'Reduced delay risk from missing materials',
        'Material readiness teams can act on missing production materials before they create delivery risk.',
      ],
      [
        'inventory',
        '2026-10-01',
        3,
        'Replenishment actions prioritized by recovery impact',
        'Inventory planners can prioritize replenishment by operational impact instead of age alone.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-material-flow-escalation',
    items: [
      [
        'visibility',
        '2026-02-24',
        3,
        'Material blockers routed with owner context',
        'Escalation teams can see blocker ownership and next action without reassembling status from meetings.',
      ],
      [
        'supplier',
        '2026-04-10',
        4,
        'Faster supplier escalation handoffs',
        'Supplier management and material control can transfer escalation context faster for late material commitments.',
      ],
      [
        'inventory',
        '2026-04-11',
        4,
        'Material risk triaged by build and service priority',
        'Operations can triage material risks by affected build and service priority, reducing unstructured escalation noise.',
      ],
      [
        'supplier',
        '2026-06-21',
        5,
        'Earlier intervention on delivery-critical shortages',
        'Leadership can intervene sooner on material shortages most likely to affect committed delivery dates.',
      ],
      [
        'visibility',
        '2026-08-18',
        3,
        'Reduced status reconciliation in material reviews',
        'Material review teams spend less time reconciling updates and more time resolving blockers.',
      ],
      [
        'inventory',
        '2026-10-08',
        4,
        'Shortage recovery coordinated across handoffs',
        'Material control can coordinate recovery actions across buying, receiving, and production teams from one queue.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-cell-visibility',
    items: [
      [
        'visibility',
        '2026-02-05',
        3,
        'Cell blockers surfaced before queue impact',
        'Cell leaders can see blockers by work center and act before queues become schedule risk.',
      ],
      [
        'manufacturing',
        '2026-03-24',
        4,
        'Faster identification of production bottlenecks',
        'Production supervisors can identify bottlenecks earlier and shift resources toward constrained operations.',
      ],
      [
        'manufacturing',
        '2026-03-26',
        4,
        'Constrained work prioritized before queues age',
        'Manufacturing leaders can prioritize constrained work using live queue and blocker signals.',
      ],
      [
        'visibility',
        '2026-05-14',
        5,
        'Factory execution risk surfaced across priority cells',
        'Operations leadership can review production execution risk across priority cells before queues age.',
      ],
      [
        'manufacturing',
        '2026-07-16',
        4,
        'Reduced uncertainty around work-in-progress status',
        'Teams can identify stalled in-process work faster, improving confidence in daily production commitments.',
      ],
      [
        'manufacturing',
        '2026-09-18',
        3,
        'Shift handoff blockers clarified before queue aging',
        'Shift teams can hand off blocker context with less manual explanation and fewer lost follow-ups.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-equipment-readiness',
    items: [
      [
        'manufacturing',
        '2026-02-26',
        3,
        'Earlier awareness of tooling constraints',
        'Production teams can see tooling constraints earlier and adjust schedules before work reaches the cell.',
      ],
      [
        'visibility',
        '2026-04-08',
        4,
        'Equipment readiness risk flagged before downtime',
        'Maintenance and production teams can identify equipment readiness gaps before they interrupt priority operations.',
      ],
      [
        'manufacturing',
        '2026-04-12',
        4,
        'Reduced downtime risk from unavailable assets',
        'Cell leaders can act on equipment readiness issues earlier, lowering the risk of avoidable downtime.',
      ],
      [
        'manufacturing',
        '2026-06-19',
        5,
        'Critical manufacturing assets ready before constraint risk',
        'Operations can protect constrained production steps by monitoring readiness of critical equipment and tooling.',
      ],
      [
        'manufacturing',
        '2026-08-12',
        3,
        'Maintenance interventions planned before downtime risk',
        'Maintenance teams can plan interventions against production priority instead of reacting to late surprises.',
      ],
      [
        'visibility',
        '2026-10-06',
        4,
        'Recurring asset constraints flagged before downtime risk',
        'Leaders can see recurring tooling and equipment constraints and focus corrective action on repeat disruptors.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-wip-priority-hub',
    items: [
      [
        'manufacturing',
        '2026-01-29',
        3,
        'WIP aging surfaced by priority line',
        'Production control can see aging WIP by priority line and focus action on work that affects commitments.',
      ],
      [
        'manufacturing',
        '2026-03-23',
        4,
        'Stalled production work prioritized before schedule risk',
        'Manufacturing teams can identify blocked in-process work faster and prioritize action before schedule risk grows.',
      ],
      [
        'visibility',
        '2026-03-24',
        4,
        'Blocked WIP decisions prioritized before schedule risk',
        'Supervisors and production control can use one prioritized queue for blocked WIP decisions.',
      ],
      [
        'manufacturing',
        '2026-06-24',
        5,
        'Reduced impact of aging WIP on delivery flow',
        'Leaders can intervene on aging WIP that threatens delivery flow before it becomes a late-stage recovery effort.',
      ],
      [
        'manufacturing',
        '2026-07-15',
        4,
        'Labor aligned to production priorities before queue growth',
        'Shift leaders can align labor to the highest-value blocked work rather than reacting to the loudest escalation.',
      ],
      [
        'manufacturing',
        '2026-09-02',
        3,
        'Blocked-work owners held through closure',
        'Teams can track blocker follow-through more consistently, reducing repeated status checks.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-final-assembly-control',
    items: [
      [
        'completion',
        '2026-02-28',
        3,
        'Final assembly blockers flagged before release risk',
        'Delivery teams can identify late-stage completion blockers before they threaten release milestones.',
      ],
      [
        'completion',
        '2026-04-07',
        4,
        'Priority build blockers cleared before completion risk',
        'Production leaders can see open completion work by build and act before final assembly dates are missed.',
      ],
      [
        'completion',
        '2026-04-09',
        4,
        'Faster closure of remaining completion blockers',
        'Completion teams can focus on the blockers that most directly affect committed delivery timing.',
      ],
      [
        'completion',
        '2026-06-20',
        5,
        'Stronger confidence in build completion timing',
        'Executives can review completion risk with clearer evidence and fewer late surprises.',
      ],
      [
        'completion',
        '2026-08-14',
        4,
        'Reduced delay moving finished work downstream',
        'Delivery readiness teams can resolve handoff blockers sooner and protect release-to-next-step timing.',
      ],
      [
        'completion',
        '2026-10-21',
        3,
        'Final open-item ownership clarified before release',
        'Quality, inspection, and production teams can coordinate open items with clearer ownership.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-inspection-record-closeout',
    items: [
      [
        'completion',
        '2026-01-27',
        3,
        'Inspection holds surfaced before release review',
        'Quality leaders can review inspection holds before release review and reduce surprise delays near completion.',
      ],
      [
        'completion',
        '2026-03-17',
        4,
        'Faster preparation of closeout records',
        'Completion teams can prepare required records faster because gaps are surfaced before final release review.',
      ],
      [
        'completion',
        '2026-03-21',
        5,
        'Reduced delay from missing completion records',
        'Delivery teams can address missing records earlier, lowering the risk of late release disruption.',
      ],
      [
        'visibility',
        '2026-06-18',
        4,
        'Inspection readiness gates surfaced before release review',
        'Inspection and acceptance teams can see readiness gates in one place and focus on the highest-risk builds.',
      ],
      [
        'completion',
        '2026-07-19',
        4,
        'Release documentation gaps closed before handoff risk',
        'Documentation owners can close release gaps sooner with clearer aging and ownership signals.',
      ],
      [
        'completion',
        '2026-09-24',
        3,
        'Record aging follow-up tightened before release delay',
        'Teams can prevent closeout records from aging unnoticed across shifts and functional handoffs.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-release-readiness-room',
    items: [
      [
        'visibility',
        '2026-03-10',
        3,
        'Release risk surfaced in leadership cadence',
        'Program leaders can review release risk with consistent scope and fewer manual status packets.',
      ],
      [
        'completion',
        '2026-04-14',
        4,
        'Delivery blockers coordinated by commitment date',
        'Delivery leaders can coordinate blockers by commitment date and reduce late-stage recovery churn.',
      ],
      [
        'completion',
        '2026-04-16',
        4,
        'Faster handoff from finished work to aircraft release',
        'Teams can remove handoff blockers faster when release readiness is managed through one coordinated cadence.',
      ],
      [
        'completion',
        '2026-06-25',
        5,
        'Stronger confidence in release readiness',
        'Executives can see whether final blockers are clearing fast enough to protect committed delivery windows.',
      ],
      [
        'completion',
        '2026-08-20',
        4,
        'Downstream handoff readiness protected before release',
        'Operations can prepare downstream teams sooner with clearer release timing and blocker context.',
      ],
      [
        'completion',
        '2026-11-06',
        3,
        'Reduced ambiguity around release ownership',
        'Final release owners can see who is accountable for each blocker and reduce handoff confusion.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-routing-quality',
    items: [
      [
        'engineering',
        '2026-01-22',
        3,
        'Routing gaps prioritized by production impact',
        'Manufacturing engineering can prioritize routing gaps that create the most production friction.',
      ],
      [
        'engineering',
        '2026-03-19',
        4,
        'Production process definitions clarified before rework risk',
        'Operators and support engineers can rely on clearer process definitions, reducing confusion at the point of work.',
      ],
      [
        'engineering',
        '2026-03-20',
        4,
        'Reduced execution friction from unclear routings',
        'Production teams can execute work with fewer routing-related questions and handoff delays.',
      ],
      [
        'engineering',
        '2026-05-28',
        5,
        'Stronger production support through better routing quality',
        'Manufacturing engineering can reduce first-pass execution risk by aligning routings to actual production needs.',
      ],
      [
        'engineering',
        '2026-07-12',
        4,
        'Production execution variation reduced before repeat rework',
        'Operators can follow more standardized instructions, reducing variation and rework risk.',
      ],
      [
        'engineering',
        '2026-10-03',
        3,
        'Production cells compared before recurring variation spreads',
        'Engineering leaders can compare process adoption across cells and focus coaching where variation remains.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-engineering-response-cell',
    items: [
      [
        'disposition',
        '2026-02-11',
        3,
        'Engineering support blockers surfaced before production waits',
        'Production leaders can see engineering support queues before unresolved questions stall priority work.',
      ],
      [
        'disposition',
        '2026-03-25',
        4,
        'Faster manufacturing engineering response',
        'Production teams receive engineering guidance sooner for blockers affecting active work.',
      ],
      [
        'visibility',
        '2026-03-27',
        4,
        'Engineering support prioritized by aircraft impact',
        'Manufacturing engineering can prioritize support requests by production impact rather than arrival order.',
      ],
      [
        'disposition',
        '2026-06-19',
        5,
        'Reduced production delay awaiting engineering guidance',
        'Teams can reduce production delay by routing urgent engineering blockers to the right response cell faster.',
      ],
      [
        'disposition',
        '2026-07-21',
        4,
        'Production and engineering handoffs clarified before delay grows',
        'Production and engineering teams share blocker context, reducing repeated clarification cycles.',
      ],
      [
        'engineering',
        '2026-09-08',
        3,
        'Engineering actions followed through before blockers age',
        'Engineering owners can track action follow-through more consistently for recurring production blockers.',
      ],
    ],
  },
  {
    initiativeId: 'initiative-tooling-method-readiness',
    items: [
      [
        'engineering',
        '2026-02-20',
        3,
        'Tooling readiness gaps surfaced before build demand',
        'Manufacturing engineering can review tooling readiness gaps before production need dates.',
      ],
      [
        'engineering',
        '2026-04-06',
        4,
        'Engineered fixture readiness confirmed before build demand',
        'Production teams can prepare priority work with greater confidence that required fixtures are ready.',
      ],
      [
        'manufacturing',
        '2026-04-13',
        4,
        'Reduced disruption from late method readiness',
        'Operations can avoid late disruption by seeing method readiness gaps before work reaches constrained cells.',
      ],
      [
        'engineering',
        '2026-06-21',
        5,
        'Production methods ready before inefficient execution spreads',
        'Engineered tools and methods are ready earlier, helping teams protect critical production flow.',
      ],
      [
        'visibility',
        '2026-08-11',
        4,
        'Method readiness risk surfaced before build release',
        'Leaders can see which methods or fixtures need attention before they become schedule blockers.',
      ],
      [
        'engineering',
        '2026-11-04',
        3,
        'Production-ready methods coordinated before release risk',
        'Methods, tooling, and production teams can coordinate readiness with less manual status chasing.',
      ],
    ],
  },
];

const generatedDenseValueItemSeeds: DenseValueSeed[] = densePlans.flatMap(
  (plan, planIndex) =>
    plan.items.map(
      ([kind, startDate, impactScore, title, outcomeStatement], itemIndex) =>
        denseValue(
          `value-dense-${String(planIndex + 1).padStart(2, '0')}-${String(itemIndex + 1).padStart(2, '0')}`,
          plan.initiativeId,
          kind,
          startDate,
          impactScore,
          title,
          outcomeStatement,
        ),
    ),
);

const denseQualityReworkValueSeeds: DenseValueSeed[] = [
  {
    id: 'value-dense-inspection-closure-readiness',
    initiativeId: 'initiative-inspection-record-closeout',
    sourceTemplateId:
      'template-production-completion-and-delivery-readiness-inspection-and-acceptance-readiness-04',
    valueCategoryId: 'cat-completion',
    valueSubTypeId:
      'sub-production-completion-and-delivery-readiness-inspection-and-acceptance-readiness',
    title: 'Inspection closure readiness before release review',
    outcomeStatement:
      'Final assembly and quality leaders can review inspection holds and closure blockers before aircraft release reviews, reducing release-readiness surprise risk.',
    technicalInputSummary:
      'Connected QMS inspection hold extract, owner aging, and closure status into the release-readiness cadence.',
    impactScore: 8.2,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-05-06',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'QMS inspection hold extract is attached with owner aging and current freshness for the release-readiness review.',
    notes:
      'Supports inspection closure readiness; do not treat as proof of aircraft delivery-rate movement.',
    kpiIds: [
      'kpi-inspection-package-readiness',
      'kpi-finished-to-released-cycle-time',
      'kpi-build-completion',
    ],
    contributionClaims: [
      {
        ...createContributionClaimDraft({
          valueItemId: 'value-dense-inspection-closure-readiness',
          programId: 'program-delivery-readiness',
          initiativeId: 'initiative-inspection-record-closeout',
          outcomeMetricId: 'outcome-completion-readiness',
          leadingIndicatorIds: [
            'indicator-inspection-package-readiness',
            'indicator-late-stage-high-risk-blockers',
          ],
          contributionType: 'risk_reduction',
          attributionStrength: 'contributing',
          realizationStatus: 'in_progress',
          confidence: 'medium',
          reviewCadence: 'monthly',
          lastReviewedDate: '2026-04-23',
          nextReviewDate: '2026-05-23',
          reviewOwner: 'Quality operations lead',
          reviewNotes:
            'Confirm inspection closure status in the release-readiness meeting before briefing as ready to close.',
          evidenceSignalIds: ['evidence-dense-qms-inspection-hold-extract'],
          claimSummary:
            'Inspection hold closure readiness supports release-readiness review by showing open quality gates before aircraft release decisions.',
          valueHypothesis:
            'Earlier inspection hold review helps reduce risk around late release-readiness surprises.',
          leadershipInterpretation:
            'Use this as operational readiness evidence; it does not claim aircraft delivery-rate movement.',
        }),
        id: 'claim-dense-inspection-closure-readiness',
        additiveSafe: false,
        additiveWarning:
          'Inspection closure readiness is operational evidence and should not be added to financial or delivery-rate totals.',
        evidenceSignalIds: ['evidence-dense-qms-inspection-hold-extract'],
        evidenceSignals: [
          {
            id: 'evidence-dense-qms-inspection-hold-extract',
            contributionClaimId: 'claim-dense-inspection-closure-readiness',
            programId: 'program-delivery-readiness',
            initiativeId: 'initiative-inspection-record-closeout',
            valueItemId: 'value-dense-inspection-closure-readiness',
            evidenceType: 'control_signal',
            signalName: 'QMS inspection hold extract',
            signalSummary:
              'QMS extract shows 14 open inspection holds with owner aging reviewed before the Line 2 release-readiness meeting.',
            relatedOutcomeMetricId: 'outcome-completion-readiness',
            relatedLeadingIndicatorId: 'indicator-inspection-package-readiness',
            unitOfMeasure: 'count',
            baselineValue: 19,
            currentValue: 14,
            displayValue: '14 open inspection holds under review',
            displayDelta: '-5 from prior release-readiness review',
            timeWindow: '2026-04-23',
            sourceLabel: 'QMS inspection hold extract',
            sourceSystem: 'QMS',
            freshness: 'current',
            operationalUnit: 'Final assembly inspection closure',
            plant: 'Everett final assembly',
            productionLine: 'Final Assembly Line 2',
            manufacturingCell: 'Final inspection gate',
            productFamily: 'Commercial aircraft final assembly',
            reviewOwner: 'Quality operations lead',
            nextProofStep:
              'Confirm hold closure status in the next aircraft release-readiness review before briefing as ready to close.',
            confidence: 'medium',
            evidenceStrength: 'moderate',
          },
        ],
      },
    ],
  },
  {
    id: 'value-dense-ncr-mrb-disposition-flow',
    initiativeId: 'initiative-engineering-response-cell',
    sourceTemplateId:
      'template-production-completion-and-delivery-readiness-nonconformance-rework-closure-01',
    valueCategoryId: 'cat-completion',
    valueSubTypeId:
      'sub-production-completion-and-delivery-readiness-nonconformance-rework-closure',
    title: 'NCR/MRB disposition blockers surfaced before production-flow risk',
    outcomeStatement:
      'Manufacturing engineering and quality leaders can review NCR and MRB disposition blockers earlier, reducing production-flow risk before rework queues disrupt build plans.',
    technicalInputSummary:
      'Connected MRB System disposition aging, NCR owner status, and engineering response queue context.',
    impactScore: 8.4,
    quantificationType: 'directional',
    confidenceLevel: 'medium',
    beneficiaryType: 'manufacturing',
    startDate: '2026-06-14',
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'MRB System disposition aging report is attached with review owner and next proof step for production blockers.',
    notes:
      'Supports nonconformance disposition readiness; no scrap, FPY, or cost movement is claimed.',
    kpiIds: [
      'kpi-nonconformance-closure-time',
      'kpi-open-nonconformance-aging',
      'kpi-rework-rate',
      'kpi-engineering-response-time-to-production-issues',
    ],
    contributionClaims: [
      {
        ...createContributionClaimDraft({
          valueItemId: 'value-dense-ncr-mrb-disposition-flow',
          programId: 'program-manufacturing-engineering-effectiveness',
          initiativeId: 'initiative-engineering-response-cell',
          outcomeMetricId: 'outcome-rework-scrap-reduction',
          leadingIndicatorIds: [
            'indicator-mrb-disposition-cycle-time',
            'indicator-repeat-process-error-count',
          ],
          contributionType: 'quality_improvement',
          attributionStrength: 'contributing',
          realizationStatus: 'in_progress',
          confidence: 'medium',
          reviewCadence: 'monthly',
          lastReviewedDate: '2026-04-24',
          nextReviewDate: '2026-05-24',
          reviewOwner: 'MRB disposition owner',
          reviewNotes:
            'Use as nonconformance disposition readiness until closure aging and production-flow impact are reviewed.',
          evidenceSignalIds: ['evidence-dense-mrb-disposition-aging-report'],
          claimSummary:
            'NCR/MRB disposition readiness supports rework-risk review by showing aged nonconformance blockers before production flow is disrupted.',
          valueHypothesis:
            'Earlier disposition aging review helps reduce risk around rework queues and quality blockers that interrupt build flow.',
          leadershipInterpretation:
            'Use this as contributing operational evidence; it does not claim scrap, FPY, or cost improvement.',
        }),
        id: 'claim-dense-ncr-mrb-disposition-flow',
        additiveSafe: false,
        additiveWarning:
          'NCR/MRB disposition readiness is not additive financial value and should not be presented as validated scrap or cost movement.',
        evidenceSignalIds: ['evidence-dense-mrb-disposition-aging-report'],
        evidenceSignals: [
          {
            id: 'evidence-dense-mrb-disposition-aging-report',
            contributionClaimId: 'claim-dense-ncr-mrb-disposition-flow',
            programId: 'program-manufacturing-engineering-effectiveness',
            initiativeId: 'initiative-engineering-response-cell',
            valueItemId: 'value-dense-ncr-mrb-disposition-flow',
            evidenceType: 'control_signal',
            signalName: 'MRB disposition aging report',
            signalSummary:
              'MRB System report shows 11 aged NCR/MRB dispositions over seven days with owners assigned for production-flow review.',
            relatedOutcomeMetricId: 'outcome-rework-scrap-reduction',
            relatedLeadingIndicatorId: 'indicator-mrb-disposition-cycle-time',
            unitOfMeasure: 'count',
            currentValue: 11,
            displayValue: '11 aged NCR/MRB dispositions under review',
            timeWindow: '2026-04-24',
            sourceLabel: 'MRB disposition aging report',
            sourceSystem: 'MRB System',
            freshness: 'current',
            operationalUnit: 'Manufacturing engineering NCR disposition',
            plant: 'Structures manufacturing',
            manufacturingCell: 'Composite assembly cell',
            productFamily: 'Composite structures',
            reviewOwner: 'MRB disposition owner',
            nextProofStep:
              'Confirm disposition closure and rework queue impact before briefing as operationally evidenced.',
            confidence: 'medium',
            evidenceStrength: 'moderate',
          },
        ],
      },
    ],
  },
];

export const denseValueItemSeeds: DenseValueSeed[] = [
  ...generatedDenseValueItemSeeds,
  ...denseQualityReworkValueSeeds,
];

function denseValue(
  id: string,
  initiativeId: string,
  kind: DenseValueKind,
  startDate: string,
  impactScore: number,
  title: string,
  outcomeStatement: string,
): DenseValueSeed {
  const meta = valueKindMeta[kind];
  const kpiIds = denseKpiIdsFor(initiativeId, kind);
  const needleMoverScore = legacyImpactToNeedleMoverScore(impactScore);
  return {
    id,
    initiativeId,
    sourceTemplateId: meta.sourceTemplateId,
    valueCategoryId: meta.valueCategoryId,
    valueSubTypeId: meta.valueSubTypeId,
    title,
    outcomeStatement,
    technicalInputSummary: `Dense demo scenario: ${title.toLowerCase()}.`,
    impactScore: needleMoverScore,
    quantificationType: meta.quantificationType,
    confidenceLevel:
      needleMoverScore >= NEEDLE_MOVER_HIGH_THRESHOLD ? 'high' : 'medium',
    beneficiaryType: meta.beneficiaryType,
    startDate,
    endDate: null,
    isPointInTime: true,
    evidenceSummary:
      'Seeded dense portfolio proof point for timeline readability and LT demo validation.',
    notes: 'Dense scenario value item.',
    kpiIds,
  };
}

function denseKpiIdsFor(initiativeId: string, kind: DenseValueKind) {
  const family = denseInitiativeFamilies[initiativeId];
  return family
    ? (denseFamilyKpiIds[family][kind] ?? valueKindMeta[kind].kpiIds)
    : valueKindMeta[kind].kpiIds;
}
