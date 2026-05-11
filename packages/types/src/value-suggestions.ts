import { suggestOutcomeContributionFromValueItem } from "./operational-impact.js";
import type {
  ConfidenceLevel,
  GenerateValueSuggestionsRequest,
  Kpi,
  QuantificationType,
  ValueCategory,
  ValueSubType,
  ValueSuggestion,
  ValueTemplate,
} from "./index.js";

export type ValueSuggestionPatternKey =
  | "dashboard_visibility"
  | "integration_data_sync"
  | "automation_workflow"
  | "alerts_monitoring"
  | "scheduling_planning"
  | "supplier_delay_visibility"
  | "material_constraint_readiness"
  | "purchase_order_recovery"
  | "inventory_confidence"
  | "kitting_receiving_readiness"
  | "demand_allocation_planning"
  | "supply_spares_availability"
  | "working_capital_blocked_inventory"
  | "shop_floor_execution"
  | "production_completion_readiness"
  | "production_bottleneck"
  | "machine_capacity_downtime"
  | "production_schedule_recovery"
  | "wip_visibility"
  | "yield_rework_improvement"
  | "mrb_nonconformance_aging"
  | "certification_conformity_readiness"
  | "engineering_disposition"
  | "work_instruction_readiness"
  | "routing_planning_quality"
  | "tooling_fixture_readiness"
  | "producibility_process_change"
  | "service_aog_response"
  | "service_repair_guidance"
  | "service_engineering_resolution"
  | "mro_maintenance_turnaround"
  | "service_spares_availability"
  | "customer_support_confidence"
  | "quality_nonconformance"
  | "supplier_material_shortage"
  | "inventory_spares"
  | "field_service_mro"
  | "engineering_response";

export type DetectedValueSuggestionPattern = {
  key: ValueSuggestionPatternKey;
  label: string;
  score: number;
  matchedKeywords: string[];
};

export type RulesFirstValueSuggestionInput = {
  roughText: string;
  programName?: string;
  programObjective?: string;
  programBusinessAreaName?: string;
  initiativeTitle?: string;
  initiativeDescription?: string;
  businessAreaId?: string;
  businessAreaName?: string;
  valueItemTitle?: string;
  valueItemDescription?: string;
  valueCategoryName?: string;
  valueSubTypeName?: string;
  templateName?: string;
  operatingDomain?: string;
  parentOutcomeNames?: string[];
  targetUsers?: string[];
  categories?: readonly ValueCategory[];
  subTypes?: readonly ValueSubType[];
  templates?: readonly ValueTemplate[];
  kpis?: readonly Kpi[];
  maxSuggestions?: number;
};

export type ValueSuggestionTaxonomy = {
  categories: readonly ValueCategory[];
  subTypes: readonly ValueSubType[];
  templates?: readonly ValueTemplate[];
  kpis?: readonly Kpi[];
  maxSuggestions?: number;
};

type PatternRule = {
  key: ValueSuggestionPatternKey;
  label: string;
  keywords: readonly string[];
  categoryKeywords: readonly string[];
  subtypeKeywords: readonly string[];
  kpiKeywords: readonly string[];
  functionalScopes: readonly string[];
  quantificationType: QuantificationType;
  impactHint: number;
  title: (context: SuggestionCopyContext) => string;
  outcome: (context: SuggestionCopyContext) => string;
};

type SuggestionCopyContext = {
  beneficiary: string;
  programName?: string;
  initiativeTitle?: string;
  roughText: string;
  text: string;
};

type CandidateSuggestion = {
  rule: PatternRule | null;
  template?: ValueTemplate;
  score: number;
};

const FINANCE_REVIEW_CAVEAT_TERMS = [
  "finance",
  "financial",
  "finance review",
  "finance validation",
  "working capital",
  "capital review",
  "capital release",
  "cash release",
  "cash tied",
  "released capital",
  "carrying cost",
  "inventory carrying",
  "inventory exposure",
  "forecast savings",
  "forecasted savings",
  "projected savings",
  "estimated savings",
  "savings forecast",
  "benefit forecast",
  "cost avoidance",
] as const;

const TECHNICAL_OUTPUT_CONVERSIONS: readonly {
  ruleKey: ValueSuggestionPatternKey;
  label: string;
  patterns: readonly RegExp[];
}[] = [
  {
    ruleKey: "dashboard_visibility",
    label: "technical visibility output",
    patterns: [
      /\b(implemented|completed|built|created|added|deployed)\b.{0,40}\b(dashboard|report|screen|view|page|workspace|scorecard)\b/,
      /\b(dashboard|report|screen|view|page|workspace|scorecard)\b.{0,40}\b(implemented|completed|built|created|added|deployed)\b/,
    ],
  },
  {
    ruleKey: "integration_data_sync",
    label: "technical data output",
    patterns: [
      /\b(implemented|completed|built|created|added|deployed)\b.{0,40}\b(api|integration|interface|feed|data sync)\b/,
      /\b(api|integration|interface|feed|data sync)\b.{0,40}\b(implemented|completed|built|created|added|deployed)\b/,
      /\b(migrated|migrate)\b.{0,40}\b(database|data)\b/,
      /\b(database|data)\b.{0,40}\b(migrated|migrate|migration)\b/,
    ],
  },
  {
    ruleKey: "automation_workflow",
    label: "technical workflow output",
    patterns: [
      /\b(implemented|completed|built|created|added|deployed)\b.{0,40}\b(workflow|queue|routing|automation)\b/,
      /\b(workflow|queue|routing|automation)\b.{0,40}\b(implemented|completed|built|created|added|deployed)\b/,
    ],
  },
  {
    ruleKey: "certification_conformity_readiness",
    label: "technical certification readiness output",
    patterns: [
      /\b(implemented|completed|built|created|added|deployed)\b.{0,50}\b(dashboard|report|screen|view|workspace|tracker|workflow|package)\b.{0,70}\b(certification|conformity|airworthiness|faa|coc|certificate of conformity)\b/,
      /\b(certification|conformity|airworthiness|faa|coc|certificate of conformity)\b.{0,70}\b(dashboard|report|screen|view|workspace|tracker|workflow|package)\b.{0,50}\b(implemented|completed|built|created|added|deployed)\b/,
    ],
  },
  {
    ruleKey: "machine_capacity_downtime",
    label: "technical machine visibility output",
    patterns: [
      /\b(implemented|completed|built|created|added|deployed)\b.{0,50}\b(dashboard|report|screen|view|workspace|integration|feed)\b.{0,60}\b(machine|asset|equipment|downtime|oee|capacity|telemetry)\b/,
      /\b(machine|asset|equipment|downtime|oee|capacity|telemetry)\b.{0,60}\b(dashboard|report|screen|view|workspace|integration|feed)\b.{0,50}\b(implemented|completed|built|created|added|deployed)\b/,
    ],
  },
  {
    ruleKey: "working_capital_blocked_inventory",
    label: "technical blocked-inventory visibility output",
    patterns: [
      /\b(implemented|completed|built|created|added|deployed)\b.{0,50}\b(dashboard|report|screen|view|workspace|tracker|integration|feed)\b.{0,70}\b(working capital|blocked inventory|aged inventory|inventory exposure|mrb inventory|buffer inventory|excess inventory)\b/,
      /\b(working capital|blocked inventory|aged inventory|inventory exposure|mrb inventory|buffer inventory|excess inventory)\b.{0,70}\b(dashboard|report|screen|view|workspace|tracker|integration|feed)\b.{0,50}\b(implemented|completed|built|created|added|deployed)\b/,
    ],
  },
];

const PATTERN_RULES: readonly PatternRule[] = [
  {
    key: "supplier_delay_visibility",
    label: "Supplier delay visibility",
    keywords: [
      "supplier shortage visibility",
      "supplier shortage",
      "supplier shortages",
      "shortage visibility",
      "shortage early warning",
      "shortage warning",
      "shortage signal",
      "shortage signals",
      "supplier delay",
      "supplier delays",
      "supplier slip",
      "supplier slips",
      "supplier performance",
      "supplier risk",
      "vendor delay",
      "vendor delays",
      "vendor commitment",
      "supplier commitment",
      "supplier quality",
      "asn",
      "asn accuracy",
      "advance shipping notice",
      "lead time",
      "long lead",
      "inbound material",
      "inbound supply",
    ],
    categoryKeywords: [
      "supply chain performance",
      "supplier visibility",
      "supplier performance",
      "supply risk",
    ],
    subtypeKeywords: [
      "supplier visibility",
      "lead time improvement",
      "supply chain resilience",
    ],
    kpiKeywords: [
      "shortage advance warning days",
      "supplier slip warning days",
      "asn accuracy",
      "supplier on-time delivery",
      "supplier lead time",
    ],
    functionalScopes: ["supply_chain", "manufacturing"],
    quantificationType: "directional",
    impactHint: 8.1,
    title: () => "Supplier shortage risk surfaced before line impact",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can connect supplier slips, quality risk, and inbound material issues to committed work earlier, reducing surprise shortages before line or service impact.`,
  },
  {
    key: "material_constraint_readiness",
    label: "Material constraint readiness",
    keywords: [
      "material constraint",
      "material constraints",
      "material shortage",
      "material shortages",
      "missing material",
      "missing materials",
      "part shortage",
      "part shortages",
      "part availability",
      "parts availability",
      "constrained part",
      "constrained parts",
      "material availability",
      "production readiness",
      "material readiness",
      "ready to build",
      "ready-to-build",
      "point of use material",
      "point-of-use material",
    ],
    categoryKeywords: [
      "manufacturing operations execution",
      "material readiness for production",
      "material readiness",
      "production readiness",
    ],
    subtypeKeywords: [
      "material readiness for production",
      "schedule adherence",
      "supply chain resilience",
    ],
    kpiKeywords: [
      "material readiness rate",
      "material availability at start of work",
      "shortage advance warning days",
      "schedule adherence",
      "build completion on time",
    ],
    functionalScopes: ["supply_chain", "manufacturing"],
    quantificationType: "directional",
    impactHint: 8.3,
    title: () => "Reduced schedule risk from material constraints",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can identify material constraints and part-availability gaps earlier, protecting production readiness before scheduled work is released.`,
  },
  {
    key: "purchase_order_recovery",
    label: "Purchase order recovery",
    keywords: [
      "late po",
      "late purchase order",
      "late purchase orders",
      "past due po",
      "past-due po",
      "past due purchase order",
      "past-due purchase order",
      "purchase order",
      "purchase orders",
      "po line",
      "po lines",
      "past due line",
      "past-due line",
      "buyer",
      "buyers",
      "expedite",
      "expediting",
      "recovery date",
      "recovery dates",
      "supplier promise",
      "supplier promises",
      "po confirmation",
    ],
    categoryKeywords: [
      "supply chain performance",
      "vendor coordination",
      "supply chain resilience",
      "supplier visibility",
    ],
    subtypeKeywords: [
      "vendor coordination",
      "supply chain resilience",
      "supplier visibility",
    ],
    kpiKeywords: [
      "expedite rate",
      "past-due po lines",
      "po confirmation cycle time",
      "supplier on-time delivery",
      "supplier lead time",
    ],
    functionalScopes: ["supply_chain"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Faster shortage recovery from supplier commitment gaps",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can prioritize late purchase orders, buyer follow-up, and recovery actions sooner, reducing schedule risk from material constraints.`,
  },
  {
    key: "inventory_confidence",
    label: "Inventory confidence",
    keywords: [
      "inventory",
      "inventory confidence",
      "inventory accuracy",
      "on hand",
      "on-hand",
      "available inventory",
      "inventory visibility",
      "warehouse",
      "stock location",
      "part location",
      "parts location",
      "cycle count",
      "inventory movement",
      "dock stock",
      "dock-to-stock",
      "goods receipt",
      "gi gr",
      "gi/gr",
    ],
    categoryKeywords: [
      "inventory and spare parts optimization",
      "inventory visibility",
      "inventory",
      "asset / material traceability",
    ],
    subtypeKeywords: [
      "inventory visibility",
      "spare parts availability",
      "stockout reduction",
    ],
    kpiKeywords: [
      "inventory accuracy",
      "inventory turns",
      "material readiness rate",
      "material availability at start of work",
      "stockout rate",
    ],
    functionalScopes: ["supply_chain", "mro"],
    quantificationType: "directional",
    impactHint: 7.8,
    title: () => "Better inventory confidence for recovery decisions",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can trust part location, on-hand inventory, and warehouse status sooner, improving recovery decisions when material risk appears.`,
  },
  {
    key: "kitting_receiving_readiness",
    label: "Kitting / receiving readiness",
    keywords: [
      "kitting",
      "kit readiness",
      "kit shortage",
      "kit shortages",
      "parts staged",
      "material staged",
      "staged material",
      "receiving",
      "dock",
      "dock delay",
      "dock delays",
      "receiving delay",
      "receiving delays",
      "receipt readiness",
      "inbound receipt",
      "warehouse receiving",
      "dock to stock",
      "dock-to-stock",
    ],
    categoryKeywords: [
      "manufacturing operations execution",
      "material readiness for production",
      "inventory and spare parts optimization",
      "material readiness",
    ],
    subtypeKeywords: [
      "material readiness for production",
      "inventory visibility",
      "spare parts availability",
    ],
    kpiKeywords: [
      "material readiness rate",
      "material availability at start of work",
      "inventory accuracy",
      "shortage advance warning days",
      "stockout rate",
    ],
    functionalScopes: ["supply_chain", "manufacturing"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "More reliable production readiness from material kitting",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see kitting, receiving, and staged-material gaps earlier, improving production readiness before work reaches the point of use.`,
  },
  {
    key: "demand_allocation_planning",
    label: "Demand signal / allocation planning",
    keywords: [
      "demand signal",
      "demand signals",
      "demand change",
      "demand changes",
      "allocation",
      "allocations",
      "allocated part",
      "allocated parts",
      "replenishment",
      "safety stock",
      "buffer stock",
      "forecast demand",
      "demand forecast",
      "usage signal",
      "usage signals",
      "planning signal",
      "planning signals",
    ],
    categoryKeywords: [
      "inventory and spare parts optimization",
      "forecasting and replenishment",
      "stockout reduction",
      "inventory",
    ],
    subtypeKeywords: [
      "forecasting and replenishment",
      "stockout reduction",
      "inventory visibility",
    ],
    kpiKeywords: [
      "inventory turns",
      "stockout rate",
      "spare parts availability",
      "service parts fill rate",
      "shortage advance warning days",
    ],
    functionalScopes: ["supply_chain", "mro"],
    quantificationType: "directional",
    impactHint: 7.7,
    title: () => "Improved replenishment planning for constrained demand",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can align demand signals, allocations, and safety-stock decisions sooner, improving inventory confidence before shortages affect recovery plans.`,
  },
  {
    key: "supply_spares_availability",
    label: "Supply chain spare-parts availability",
    keywords: [
      "spare part",
      "spare parts",
      "critical spare",
      "critical spares",
      "spares",
      "spares availability",
      "spare availability",
      "service parts",
      "support inventory",
      "stockout",
      "stock out",
      "stockouts",
      "parts stockout",
      "part stockout",
      "service parts stockout",
      "service-parts stockout",
      "part availability",
      "parts availability",
    ],
    categoryKeywords: [
      "inventory and spare parts optimization",
      "spare parts availability",
      "stockout reduction",
      "inventory",
    ],
    subtypeKeywords: [
      "spare parts availability",
      "stockout reduction",
      "forecasting and replenishment",
    ],
    kpiKeywords: [
      "spare parts availability",
      "service parts fill rate",
      "stockout rate",
      "service parts stockout risk",
      "service parts stockout days",
    ],
    functionalScopes: ["supply_chain", "mro"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Improved spare-parts availability for recovery needs",
    outcome: ({ beneficiary, text }) => {
      const financeCaveat = financeReviewCaveatFor(text);
      return `${beneficiary} can identify spare-parts availability and stockout risk sooner, improving recovery confidence for production, service, or support needs.${financeCaveat}`;
    },
  },
  {
    key: "working_capital_blocked_inventory",
    label: "Working capital / blocked inventory exposure",
    keywords: [
      "working capital",
      "working-capital",
      "capital release",
      "working capital release",
      "blocked inventory",
      "trapped inventory",
      "aged inventory",
      "inventory exposure",
      "inventory buffer",
      "buffer inventory",
      "excess inventory",
      "inventory carrying",
      "carrying cost",
      "mrb inventory",
      "mrb value",
      "mrb exposure",
      "aged mrb",
      "mrb over 90",
      "mrb over 180",
      "bfe visibility",
      "bfe status",
      "disposition cycle",
      "finance review",
      "finance validation",
    ],
    categoryKeywords: [
      "working capital",
      "cost optimization",
      "inventory cost optimization",
      "inventory and spare parts optimization",
      "inventory visibility",
      "supply chain performance",
    ],
    subtypeKeywords: [
      "inventory cost optimization",
      "inventory visibility",
      "stockout reduction",
      "supplier visibility",
    ],
    kpiKeywords: [
      "working capital released",
      "inventory carrying cost reduction",
      "mrb inventory reduction",
      "mrb inventory value",
      "aged mrb over 90 days",
      "aged mrb over 180 days",
      "mrb disposition cycle time",
      "inventory buffer days",
      "inventory turns",
      "inventory accuracy",
    ],
    functionalScopes: ["supply_chain", "finance_working_capital", "mro"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Blocked inventory exposure surfaced before capital review",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see aged, blocked, or excess inventory exposure sooner, helping focus MRB, BFE, and buffer reviews before finance validates any capital-release claim.`,
  },
  {
    key: "supplier_material_shortage",
    label: "Supplier / material shortage",
    keywords: [
      "supplier",
      "vendor",
      "shortage",
      "material",
      "part shortage",
      "late part",
      "past due",
      "past-due",
      "asn",
      "constraint",
      "commitment",
      "procurement",
    ],
    categoryKeywords: ["supply chain", "material readiness", "supplier"],
    subtypeKeywords: [
      "supplier visibility",
      "material readiness",
      "shortage",
      "supply risk",
    ],
    kpiKeywords: [
      "shortage",
      "supplier",
      "material availability",
      "past-due",
      "asn",
      "schedule",
    ],
    functionalScopes: ["supply_chain", "manufacturing"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Supplier shortage risk surfaced before line impact",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can identify high-risk shortages and supplier slips earlier, reducing reactive coordination before planned work is blocked.`,
  },
  {
    key: "mrb_nonconformance_aging",
    label: "MRB / nonconformance aging",
    keywords: [
      "mrb",
      "nonconformance",
      "non-conformance",
      "ncr",
      "disposition",
      "mrb aging",
      "aged mrb",
      "mrb age",
      "mrb aging bucket",
      "mrb aging buckets",
      "mrb disposition aging",
      "mrb disposition delay",
      "nonconformance aging",
      "non-conformance aging",
      "aged nonconformance",
      "aged non-conformance",
      "ncr aging",
      "aged ncr",
      "nc aging",
      "aged nc",
      "quality blocker aging",
      "disposition aging",
      "disposition age",
      "waiver aging",
      "deviation aging",
    ],
    categoryKeywords: [
      "production completion and delivery readiness",
      "quality and compliance",
      "manufacturing engineering effectiveness",
      "nonconformance / rework closure",
    ],
    subtypeKeywords: [
      "nonconformance / rework closure",
      "technical disposition speed",
      "engineering response to production issues",
    ],
    kpiKeywords: [
      "open nonconformance aging",
      "nonconformance closure time",
      "mrb disposition cycle time",
      "aged mrb over 90 days",
      "aged mrb over 180 days",
      "rework closure time",
      "technical disposition turnaround time",
    ],
    functionalScopes: ["quality_compliance", "manufacturing", "engineering"],
    quantificationType: "directional",
    impactHint: 8,
    title: ({ text }) =>
      /\b(mrb|aged mrb|mrb aging)\b/.test(text)
        ? "Reduced MRB aging and disposition delay"
        : "Reduced nonconformance aging before completion",
    outcome: ({ beneficiary, text }) =>
      /\b(mrb|aged mrb|mrb aging)\b/.test(text)
        ? `${beneficiary} can see aged MRB and disposition blockers sooner, reducing completion drag while quality and engineering owners close the oldest material review items.`
        : `${beneficiary} can see aged nonconformance and disposition blockers sooner, reducing completion drag while quality and engineering owners close the oldest issues.`,
  },
  {
    key: "engineering_disposition",
    label: "Engineering disposition / MRB support",
    keywords: [
      "engineering disposition",
      "technical disposition",
      "disposition",
      "disposition aging",
      "disposition queue",
      "mrb",
      "mrb disposition",
      "mrb aging",
      "nonconformance disposition",
      "nc disposition",
      "nc closure",
      "deviation",
      "waiver",
      "build break",
      "build breaks",
      "production support",
      "engineering support",
      "engineering response",
      "shop-floor engineering",
      "shop floor engineering",
    ],
    categoryKeywords: [
      "manufacturing engineering effectiveness",
      "engineering response",
      "production support",
      "manufacturing engineering",
    ],
    subtypeKeywords: [
      "engineering response to production issues",
      "technical disposition speed",
      "yield and rework improvement support",
    ],
    kpiKeywords: [
      "technical disposition turnaround time",
      "engineering response time to production issues",
      "engineering response",
      "disposition",
      "nonconformance closure",
      "open nonconformance aging",
    ],
    functionalScopes: ["engineering", "manufacturing", "quality_compliance"],
    quantificationType: "directional",
    impactHint: 8.2,
    title: ({ text }) =>
      /\b(build break|build breaks)\b/.test(text)
        ? "Faster engineering response to build breaks"
        : "Reduced waiting time for engineering dispositions",
    outcome: ({ beneficiary, text }) =>
      /\b(build break|build breaks)\b/.test(text)
        ? `${beneficiary} can get engineering decisions on build breaks sooner, reducing production waiting time while blockers are resolved.`
        : `${beneficiary} can get disposition decisions and engineering support sooner, reducing waiting time for production blockers, deviations, or nonconformance closure.`,
  },
  {
    key: "work_instruction_readiness",
    label: "Work instruction readiness",
    keywords: [
      "work instruction",
      "work instruction update",
      "work instruction updates",
      "work instructions",
      "instruction update",
      "instruction updates",
      "instruction clarity",
      "instruction aging",
      "operator instruction",
      "operator instructions",
      "build instruction",
      "build instructions",
      "build sequence",
      "operator build sequence",
      "standard work",
      "planning instruction",
      "shop instruction",
      "digital work instruction",
      "digital work instructions",
    ],
    categoryKeywords: [
      "manufacturing engineering effectiveness",
      "work instruction quality",
      "production standards",
    ],
    subtypeKeywords: [
      "work instruction quality",
      "standardization across production",
      "process definition",
    ],
    kpiKeywords: [
      "work instruction accuracy",
      "work instruction accuracy / usability",
      "standard work adoption",
      "first pass yield",
      "rework rate",
    ],
    functionalScopes: ["engineering", "manufacturing"],
    quantificationType: "directional",
    impactHint: 7.8,
    title: () => "Clearer work instructions for build execution",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can execute build work with clearer instructions, reducing confusion, repeat questions, and avoidable production blockers.`,
  },
  {
    key: "routing_planning_quality",
    label: "Routing / planning quality",
    keywords: [
      "routing update",
      "routing updates",
      "routing clarification",
      "routing ambiguity",
      "routing quality",
      "production routing",
      "drawing clarification",
      "drawing clarifications",
      "planning issue",
      "planning issues",
      "planning error",
      "planner issue",
      "manufacturing plan",
      "manufacturing plans",
      "process plan",
      "process plans",
      "operation sequence",
      "method sheet",
    ],
    categoryKeywords: [
      "manufacturing engineering effectiveness",
      "process definition and routing quality",
      "routing quality",
      "manufacturing engineering",
    ],
    subtypeKeywords: [
      "process definition and routing quality",
      "routing quality",
      "work instruction quality",
    ],
    kpiKeywords: [
      "routing accuracy",
      "work instruction accuracy",
      "engineering response time",
      "schedule adherence",
    ],
    functionalScopes: ["engineering", "manufacturing"],
    quantificationType: "directional",
    impactHint: 7.6,
    title: () => "Clearer routing guidance for production work",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can resolve drawing, routing, and planning ambiguity earlier, improving readiness for build execution and reducing recurring production blockers.`,
  },
  {
    key: "tooling_fixture_readiness",
    label: "Tooling / fixture readiness",
    keywords: [
      "tooling issue",
      "tooling issues",
      "tooling readiness",
      "tooling delay",
      "fixture",
      "fixtures",
      "fixture readiness",
      "fixture issue",
      "fixture issues",
      "tooling support",
      "method readiness",
      "manufacturing methods support",
      "production-ready methods",
      "engineered tooling",
      "engineered fixture",
    ],
    categoryKeywords: [
      "manufacturing engineering effectiveness",
      "tooling fixture and method readiness",
      "tooling and asset readiness",
      "manufacturing methods",
    ],
    subtypeKeywords: [
      "tooling, fixture, and method readiness",
      "tooling and asset readiness",
      "process optimization",
    ],
    kpiKeywords: [
      "tooling availability",
      "setup / changeover time",
      "engineering response time",
      "schedule adherence",
    ],
    functionalScopes: ["engineering", "manufacturing"],
    quantificationType: "directional",
    impactHint: 7.7,
    title: () => "Improved tooling and fixture readiness for builds",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can identify and resolve tooling, fixture, or method-readiness gaps sooner, reducing avoidable waiting before build execution.`,
  },
  {
    key: "producibility_process_change",
    label: "Producibility / process change",
    keywords: [
      "producibility",
      "manufacturability",
      "design for manufacturing",
      "design-for-manufacturing",
      "dfm",
      "process change",
      "process changes",
      "process optimization",
      "manufacturing process change",
      "manufacturing change",
      "change incorporation",
      "engineering change",
      "manufacturing plan update",
      "build execution readiness",
      "recurring blocker",
      "recurring blockers",
    ],
    categoryKeywords: [
      "manufacturing engineering effectiveness",
      "process optimization",
      "change incorporation and engineering release",
      "producibility",
    ],
    subtypeKeywords: [
      "process optimization",
      "change incorporation and engineering release",
      "yield and rework improvement support",
    ],
    kpiKeywords: [
      "manufacturing change incorporation time",
      "process yield",
      "first pass yield",
      "rework rate",
      "standard work adoption",
    ],
    functionalScopes: ["engineering", "manufacturing"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Improved producibility for build execution",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can turn recurring production blockers into clearer manufacturing plans and process changes, improving producibility and build readiness.`,
  },
  {
    key: "service_aog_response",
    label: "AOG / return-to-service response",
    keywords: [
      "aog",
      "aircraft on ground",
      "aircraft-on-ground",
      "return to service",
      "return-to-service",
      "urgent service",
      "urgent maintenance",
      "fleet readiness",
      "service recovery",
      "field recovery",
      "fleet recovery",
      "grounded aircraft",
      "aog response",
      "aog event",
      "aog case",
      "aog support",
      "aog triage",
      "urgent return to service",
      "sustainment readiness",
      "sustainment support",
      "sustainment planning",
      "aircraft availability",
    ],
    categoryKeywords: [
      "field service and mro support",
      "aircraft-on-ground response support",
      "aog response",
      "mro",
    ],
    subtypeKeywords: [
      "aircraft-on-ground response support",
      "aog response",
      "maintenance turnaround support",
      "field service coordination",
    ],
    kpiKeywords: [
      "aog duration",
      "aog engineering response time",
      "return-to-service time",
      "return to service",
      "service readiness rate",
      "aircraft turnaround time",
      "aircraft availability",
    ],
    functionalScopes: ["mro", "service_engineering", "customer_support"],
    quantificationType: "directional",
    impactHint: 8.4,
    title: ({ roughText, text }) =>
      /\bfleet readiness\b/.test(roughText) &&
      !/\b(aog|aircraft on ground)\b/.test(roughText)
        ? "Improved fleet readiness for return to service"
        : /\b(aog|aircraft on ground)\b/.test(roughText || text)
          ? "Faster AOG response and return-to-service support"
          : "Faster service recovery for return to service",
    outcome: ({ beneficiary, roughText }) =>
      /\bfleet readiness\b/.test(roughText) &&
      !/\b(aog|aircraft on ground)\b/.test(roughText)
        ? `${beneficiary} can coordinate urgent support decisions sooner, improving fleet readiness confidence while return-to-service blockers are resolved.`
        : `${beneficiary} can coordinate urgent service blockers, technical support, and recovery actions sooner, reducing delay while aircraft return-to-service work is completed.`,
  },
  {
    key: "service_repair_guidance",
    label: "Service repair guidance",
    keywords: [
      "service bulletin",
      "service bulletins",
      "repair instruction",
      "repair instructions",
      "repair scheme",
      "repair schemes",
      "approved repair",
      "repair guidance",
      "service documentation",
      "maintenance guidance",
      "troubleshooting",
      "troubleshooting guidance",
      "field-facing instruction",
      "field facing instruction",
      "field technician",
      "field technicians",
      "field technician guidance",
      "operator troubleshooting",
      "operator support guidance",
      "maintenance manual",
      "fault isolation",
      "repair decision",
      "return to service instruction",
      "return-to-service instruction",
      "warranty repair",
    ],
    categoryKeywords: [
      "service engineering effectiveness",
      "repair scheme / repair instruction support",
      "service documentation quality",
      "service engineering",
    ],
    subtypeKeywords: [
      "repair scheme / repair instruction support",
      "service documentation quality",
      "field issue resolution support",
    ],
    kpiKeywords: [
      "repair instruction turnaround time",
      "service documentation accuracy",
      "return-to-service time",
      "field issue resolution time",
    ],
    functionalScopes: ["service_engineering", "mro", "customer_support"],
    quantificationType: "directional",
    impactHint: 7.8,
    title: ({ text }) =>
      /\b(field technician|field technicians|operator troubleshooting|fault isolation)\b/.test(
        text,
      )
        ? "Clearer repair guidance for field technicians"
        : "Clearer repair guidance for service events",
    outcome: ({ beneficiary, text }) =>
      /\b(field technician|field technicians|operator troubleshooting|fault isolation)\b/.test(
        text,
      )
        ? `${beneficiary} can give field technicians clearer troubleshooting and repair guidance sooner, improving readiness for consistent service execution.`
        : `${beneficiary} can access clearer service bulletins, troubleshooting guidance, or approved repair instructions sooner, improving readiness for consistent service execution.`,
  },
  {
    key: "service_engineering_resolution",
    label: "Service engineering issue resolution",
    keywords: [
      "service engineering",
      "field issue",
      "field issues",
      "technical response",
      "technical support",
      "technical resolution",
      "technical disposition",
      "service disposition",
      "field escalation",
      "field escalations",
      "troubleshooting",
      "product support",
      "in-service issue",
      "in service issue",
      "support escalation",
      "return to service decision",
      "return to service decisions",
      "return-to-service decision",
      "return-to-service decisions",
      "service recovery decision",
      "service recovery decisions",
      "warranty issue",
      "warranty issues",
      "warranty support",
      "operator support",
      "operator issue",
      "operator issues",
      "sustainment engineering",
      "field technician support",
      "field technician escalation",
    ],
    categoryKeywords: [
      "service engineering effectiveness",
      "field issue resolution support",
      "technical disposition speed",
      "service engineering",
      "aog / urgent service engineering support",
    ],
    subtypeKeywords: [
      "field issue resolution support",
      "technical disposition speed",
      "aog / urgent service engineering support",
    ],
    kpiKeywords: [
      "field issue resolution time",
      "technical disposition turnaround time",
      "return-to-service time",
      "aog engineering response time",
      "repair instruction turnaround time",
    ],
    functionalScopes: ["service_engineering", "mro", "customer_support"],
    quantificationType: "directional",
    impactHint: 8.1,
    title: ({ text }) =>
      /\b(return to service decision|return to service decisions|return-to-service decision|return-to-service decisions|service recovery decision|service recovery decisions)\b/.test(
        text,
      )
        ? "Faster return-to-service decisions for field issues"
        : "Faster technical support resolution for field issues",
    outcome: ({ beneficiary, text }) =>
      /\b(return to service decision|return to service decisions|return-to-service decision|return-to-service decisions|service recovery decision|service recovery decisions)\b/.test(
        text,
      )
        ? `${beneficiary} can get service engineering decisions and technical disposition sooner, reducing waiting time before return-to-service recovery actions can proceed.`
        : `${beneficiary} can get technical response, disposition, and service engineering support sooner, reducing waiting time during field or customer-impacting issues.`,
  },
  {
    key: "mro_maintenance_turnaround",
    label: "MRO / maintenance turnaround",
    keywords: [
      "mro",
      "maintenance delay",
      "maintenance delays",
      "repair turnaround",
      "maintenance turnaround",
      "maintenance planning",
      "maintenance cycle",
      "mro turnaround",
      "depot",
      "depot maintenance",
      "depot repair",
      "depot repairs",
      "depot repair turnaround",
      "repair depot",
      "repair station",
      "service turn",
      "service turnaround",
      "turnaround recovery",
      "maintenance recovery",
      "service recovery",
      "sustainment",
      "maintenance work order",
      "maintenance event",
    ],
    categoryKeywords: [
      "field service and mro support",
      "maintenance turnaround support",
      "mro",
      "field service",
    ],
    subtypeKeywords: [
      "maintenance turnaround support",
      "field service coordination",
      "first-time fix enablement",
    ],
    kpiKeywords: [
      "maintenance cycle time",
      "aircraft turnaround time",
      "return-to-service time",
      "service readiness rate",
      "field issue resolution time",
    ],
    functionalScopes: ["mro", "service_engineering", "operations"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Reduced maintenance turnaround delays",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see maintenance planning, depot, and repair-turnaround blockers earlier, reducing service delay and improving recovery confidence.`,
  },
  {
    key: "service_spares_availability",
    label: "Service spares availability",
    keywords: [
      "spare part",
      "spare parts",
      "service part",
      "service parts",
      "spares availability",
      "spare availability",
      "service parts stockout",
      "service-parts stockout",
      "support inventory",
      "critical spares",
      "spares readiness",
      "field support",
      "support teams",
      "field support teams",
      "warranty spare",
      "warranty spares",
      "warranty repair support",
      "service recovery spares",
      "sustainment spares",
      "parts substitution",
      "alternate part",
      "alternate parts",
    ],
    categoryKeywords: [
      "inventory and spare parts optimization",
      "spare parts availability",
      "inventory",
      "spare parts",
    ],
    subtypeKeywords: [
      "spare parts availability",
      "stockout reduction",
      "forecasting and replenishment",
      "inventory visibility",
    ],
    kpiKeywords: [
      "spare parts availability",
      "service parts fill rate",
      "service parts stockout risk",
      "service parts stockout days",
      "stockout",
      "return-to-service time",
    ],
    functionalScopes: ["mro", "supply_chain", "customer_support"],
    quantificationType: "directional",
    impactHint: 7.9,
    title: () => "Better spares availability for service recovery",
    outcome: ({ beneficiary, text }) => {
      const financeCaveat = financeReviewCaveatFor(text);
      return `${beneficiary} can identify service-parts readiness and stockout risk sooner, reducing reactive sourcing and improving confidence in service recovery plans.${financeCaveat}`;
    },
  },
  {
    key: "customer_support_confidence",
    label: "Customer support confidence",
    keywords: [
      "customer support",
      "customer support turnaround",
      "support turnaround",
      "customer issue",
      "customer issues",
      "support case",
      "support cases",
      "case turnaround",
      "case turnaround time",
      "case aging",
      "field escalation",
      "field escalations",
      "escalation",
      "escalations",
      "support responsiveness",
      "customer confidence",
      "customer-impacting",
      "customer impacting",
      "service experience",
      "product support case",
      "warranty issue",
      "warranty issues",
      "warranty case",
      "warranty cases",
      "operator support",
      "operator issue",
      "operator issues",
      "operator case",
      "operator cases",
      "field escalation aging",
      "escalation aging",
      "aged escalation",
      "aged escalations",
      "service recovery",
      "support confidence",
    ],
    categoryKeywords: [
      "customer support effectiveness",
      "customer support",
      "service experience",
      "support responsiveness",
    ],
    subtypeKeywords: [
      "response time improvement",
      "escalation reduction",
      "case visibility",
      "service experience improvement",
    ],
    kpiKeywords: [
      "average response time",
      "escalation rate",
      "case aging",
      "field issue resolution time",
      "first-time fix rate",
    ],
    functionalScopes: ["customer_support", "mro", "service_engineering"],
    quantificationType: "directional",
    impactHint: 7.7,
    title: ({ text }) => {
      if (
        /\b(customer support turnaround|support turnaround|case turnaround)\b/.test(
          text,
        )
      ) {
        return "Faster customer support turnaround";
      }
      if (
        /\b(field escalation aging|escalation aging|aged escalation|aged escalations)\b/.test(
          text,
        )
      ) {
        return "Reduced field escalation aging during service recovery";
      }
      if (
        /\b(warranty issue|warranty issues|warranty case|warranty cases|operator support|operator issue|operator issues|operator case|operator cases)\b/.test(
          text,
        )
      ) {
        return "Faster support response for warranty and operator issues";
      }
      return "Improved customer support confidence during service recovery";
    },
    outcome: ({ beneficiary, text }) => {
      if (
        /\b(customer support turnaround|support turnaround|case turnaround)\b/.test(
          text,
        )
      ) {
        return `${beneficiary} can triage customer support cases and ownership handoffs sooner, improving turnaround confidence during service recovery.`;
      }
      if (
        /\b(field escalation aging|escalation aging|aged escalation|aged escalations)\b/.test(
          text,
        )
      ) {
        return `${beneficiary} can see aging field escalations and customer-impacting blockers sooner, reducing escalation aging during service recovery.`;
      }
      if (
        /\b(warranty issue|warranty issues|warranty case|warranty cases|operator support|operator issue|operator issues|operator case|operator cases)\b/.test(
          text,
        )
      ) {
        return `${beneficiary} can triage warranty and operator support issues sooner, improving response confidence during customer-impacting service recovery.`;
      }
      return `${beneficiary} can see aging support cases, field escalations, and customer-impacting blockers sooner, improving response confidence during service recovery.`;
    },
  },
  {
    key: "engineering_response",
    label: "Engineering response",
    keywords: [
      "engineering response",
      "engineering support",
      "technical disposition",
      "disposition",
      "routing",
      "work instruction",
      "plm",
      "shop-floor engineering",
      "shop floor engineering",
      "production issue",
      "repair instruction",
      "manufacturing engineering",
    ],
    categoryKeywords: [
      "engineering",
      "manufacturing engineering",
      "service engineering",
    ],
    subtypeKeywords: [
      "engineering response",
      "technical disposition",
      "work instruction",
      "routing",
    ],
    kpiKeywords: [
      "engineering response",
      "disposition",
      "routing",
      "work instruction",
      "cycle time",
    ],
    functionalScopes: ["engineering", "service_engineering", "manufacturing"],
    quantificationType: "directional",
    impactHint: 8,
    title: ({ text }) =>
      /\b(aog|mro|field|service|repair)\b/.test(text)
        ? "Faster engineering response to urgent service issues"
        : "Faster engineering response to production issues",
    outcome: ({ beneficiary, text }) =>
      /\b(aog|mro|field|service|repair)\b/.test(text)
        ? `${beneficiary} can get engineering disposition and repair guidance sooner, reducing delay in urgent field or MRO recovery work.`
        : `${beneficiary} can get engineering guidance sooner, reducing production delay while blockers are clarified and resolved.`,
  },
  {
    key: "certification_conformity_readiness",
    label: "Certification / conformity readiness",
    keywords: [
      "certification",
      "certification readiness",
      "certification package",
      "cert package",
      "conformity",
      "conformity package",
      "conformity inspection",
      "certificate of conformity",
      "coc",
      "airworthiness",
      "airworthiness release",
      "faa",
      "faa conformity",
      "faa certification",
      "as9100",
      "regulatory release",
      "release certification",
      "release package",
      "quality record package",
      "acceptance package",
    ],
    categoryKeywords: [
      "production completion and delivery readiness",
      "quality and compliance",
      "inspection and acceptance readiness",
      "release readiness",
      "compliance readiness",
    ],
    subtypeKeywords: [
      "inspection and acceptance readiness",
      "build completion readiness",
      "nonconformance / rework closure",
      "compliance readiness",
    ],
    kpiKeywords: [
      "final acceptance cycle time",
      "documentation closeout",
      "build completion on time",
      "inspection",
      "acceptance",
      "release",
    ],
    functionalScopes: ["quality_compliance", "manufacturing", "operations"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Certification readiness surfaced before release risk",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see conformity, certification, and airworthiness release blockers earlier, reducing late review risk before final acceptance.`,
  },
  {
    key: "production_completion_readiness",
    label: "Production completion readiness",
    keywords: [
      "completion blocker",
      "completion blockers",
      "open completion blocker",
      "open completion blockers",
      "completion blocker workflow",
      "completion blocker routing",
      "completion blocker dashboard",
      "open quality item",
      "open quality items",
      "inspection hold",
      "inspection holds",
      "document gap",
      "document gaps",
      "documentation gap",
      "documentation gaps",
      "completion risk",
      "build completion",
      "production completion",
      "production readiness",
      "line clearance",
      "open item",
      "open items",
      "blocked",
      "blocker",
      "late operation",
      "late operations",
      "closeout",
      "release readiness",
      "final acceptance",
      "finished to released",
      "finished-to-released",
      "bfe readiness",
      "bfe release",
      "buyer furnished equipment",
      "missing bfe",
      "late bfe",
      "material release readiness",
    ],
    categoryKeywords: [
      "production completion and delivery readiness",
      "completion readiness",
      "release readiness",
      "delivery readiness",
    ],
    subtypeKeywords: [
      "build completion readiness",
      "inspection and acceptance readiness",
      "release-to-next-step readiness",
      "delivery commitment",
    ],
    kpiKeywords: [
      "build completion on time",
      "final acceptance cycle time",
      "documentation closeout",
      "completion",
      "acceptance",
      "release",
    ],
    functionalScopes: ["manufacturing", "operations"],
    quantificationType: "directional",
    impactHint: 8.1,
    title: ({ text }) =>
      /\b(bfe|buyer furnished equipment|material release)\b/.test(text)
        ? "BFE readiness blockers surfaced before release risk"
        : "Reduced delay caused by open completion blockers",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see open completion blockers and readiness gaps earlier, reducing delay in final build completion and downstream release.`,
  },
  {
    key: "shop_floor_execution",
    label: "Shop-floor production flow",
    keywords: [
      "shop floor",
      "shop-floor",
      "production order",
      "traveler",
      "mes",
      "dispatch",
      "work center",
      "work centre",
      "production operation",
      "shop floor execution",
      "production execution",
      "manufacturing execution",
    ],
    categoryKeywords: [
      "manufacturing operations execution",
      "production flow",
      "manufacturing",
      "throughput",
    ],
    subtypeKeywords: [
      "production flow improvement",
      "schedule adherence",
      "work-in-progress control",
      "completion rate",
    ],
    kpiKeywords: [
      "throughput",
      "schedule adherence",
      "queue time between operations",
      "work-in-progress",
      "completion rate",
    ],
    functionalScopes: ["manufacturing", "operations"],
    quantificationType: "directional",
    impactHint: 7.8,
    title: () => "Improved production flow across shop-floor work",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see priority production work and work-center handoffs more clearly, improving flow and reducing delay during execution.`,
  },
  {
    key: "production_bottleneck",
    label: "Production bottleneck / constraint",
    keywords: [
      "constraint",
      "constraints",
      "constrained",
      "bottleneck",
      "bottlenecks",
      "critical operation",
      "critical operations",
      "work center constraint",
      "work center bottleneck",
      "queue time",
      "wait time",
      "takt",
      "throughput",
      "capacity constraint",
      "line constraint",
      "station constraint",
    ],
    categoryKeywords: [
      "manufacturing operations execution",
      "bottleneck reduction",
      "production flow",
      "throughput",
    ],
    subtypeKeywords: [
      "bottleneck reduction",
      "production flow improvement",
      "work-in-progress control",
    ],
    kpiKeywords: [
      "throughput",
      "queue time between operations",
      "bottleneck",
      "cycle time",
      "schedule adherence",
    ],
    functionalScopes: ["manufacturing", "operations"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Reduced delay through clearer production constraints",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can spot bottlenecks and late operations sooner, improving flow through constrained work centers and protecting schedule commitments.`,
  },
  {
    key: "machine_capacity_downtime",
    label: "Machine capacity / downtime visibility",
    keywords: [
      "machine capacity",
      "machine downtime",
      "machine visibility",
      "machine telemetry",
      "machine health",
      "equipment downtime",
      "equipment capacity",
      "equipment readiness",
      "asset downtime",
      "asset readiness",
      "asset health",
      "critical machine",
      "critical machines",
      "unplanned downtime",
      "planned downtime",
      "oee",
      "mtbf",
      "mttr",
      "predictive maintenance",
      "maintenance alert",
      "maintenance alerts",
      "capacity loss",
      "capacity constraint",
      "capacity constraints",
      "line downtime",
      "cell downtime",
      "machine interruption",
      "production interruption",
    ],
    categoryKeywords: [
      "manufacturing operations execution",
      "manufacturing performance",
      "downtime reduction",
      "tooling and asset readiness",
      "bottleneck reduction",
    ],
    subtypeKeywords: [
      "downtime reduction",
      "tooling and asset readiness",
      "bottleneck reduction",
      "production flow improvement",
    ],
    kpiKeywords: [
      "downtime",
      "unplanned downtime reduction",
      "oee",
      "machine capacity",
      "critical machine connectivity",
      "predictive maintenance alert effectiveness",
      "mtbf",
      "mttr",
      "throughput",
      "queue time between operations",
    ],
    functionalScopes: ["manufacturing", "operations", "operations_technology"],
    quantificationType: "directional",
    impactHint: 8.2,
    title: () => "Machine capacity risk surfaced before downtime impact",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see machine-capacity constraints, downtime risk, and maintenance signals earlier, improving production stability before constrained assets interrupt flow.`,
  },
  {
    key: "production_schedule_recovery",
    label: "Production schedule recovery",
    keywords: [
      "schedule recovery",
      "recovery plan",
      "recover schedule",
      "schedule risk",
      "schedule slip",
      "late operation",
      "late operations",
      "dispatch recovery",
      "line recovery",
      "takt miss",
      "takt risk",
      "production plan",
      "work release",
      "released work",
      "schedule protection",
    ],
    categoryKeywords: [
      "manufacturing operations execution",
      "schedule adherence",
      "production flow",
      "delivery commitment",
    ],
    subtypeKeywords: [
      "schedule adherence",
      "delivery commitment support",
      "production flow improvement",
    ],
    kpiKeywords: [
      "schedule adherence",
      "build completion on time",
      "completion rate",
      "cycle time",
    ],
    functionalScopes: ["manufacturing", "operations"],
    quantificationType: "directional",
    impactHint: 8,
    title: () => "Stronger schedule recovery for late production work",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can focus recovery actions on schedule-impacting work sooner, helping protect planned completion and delivery commitments.`,
  },
  {
    key: "wip_visibility",
    label: "WIP visibility",
    keywords: [
      "wip",
      "work in progress",
      "work-in-progress",
      "aging wip",
      "blocked wip",
      "wip visibility",
      "in process",
      "in-process",
      "stalled work",
      "aging work",
      "aging production order",
      "aging production orders",
      "production order aging",
      "stalled production order",
      "stalled production orders",
      "production order status",
      "traveler status",
      "mes status",
      "shop floor visibility",
    ],
    categoryKeywords: [
      "manufacturing operations execution",
      "work-in-progress control",
      "production flow",
      "visibility",
    ],
    subtypeKeywords: [
      "work-in-progress control",
      "production flow improvement",
      "faster issue identification",
    ],
    kpiKeywords: [
      "work-in-progress aging",
      "queue time between operations",
      "completion rate",
      "cycle time",
    ],
    functionalScopes: ["manufacturing", "operations"],
    quantificationType: "qualitative",
    impactHint: 7.6,
    title: () =>
      "Blocked in-process production work surfaced before schedule risk",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see stalled or aging in-process work earlier, improving completion visibility and reducing status-chasing during execution.`,
  },
  {
    key: "yield_rework_improvement",
    label: "First-pass yield / rework improvement",
    keywords: [
      "first pass yield",
      "first-pass yield",
      "fpy",
      "yield",
      "process yield",
      "rework rate",
      "repeat rework",
      "rework drivers",
      "scrap",
      "defect family",
      "inspection escape",
      "quality escape",
      "first pass success",
      "first-pass success",
    ],
    categoryKeywords: [
      "manufacturing engineering effectiveness",
      "yield and rework",
      "quality",
      "manufacturing",
    ],
    subtypeKeywords: [
      "yield and rework improvement support",
      "nonconformance / rework closure",
      "process optimization",
    ],
    kpiKeywords: [
      "first pass yield",
      "rework rate",
      "process yield",
      "nonconformance",
      "inspection",
      "scrap",
    ],
    functionalScopes: ["manufacturing", "engineering", "quality_compliance"],
    quantificationType: "directional",
    impactHint: 7.7,
    title: () => "Better first-pass success and rework visibility",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can identify repeat quality and rework drivers sooner, improving throughput confidence and supporting stronger first-pass execution.`,
  },
  {
    key: "quality_nonconformance",
    label: "Quality defects / nonconformance",
    keywords: [
      "quality",
      "defect",
      "nonconformance",
      "non-conformance",
      "ncr",
      "mrb",
      "mrb item",
      "mrb items",
      "inspection",
      "inspection hold",
      "inspection holds",
      "rework",
      "scrap",
      "first pass",
      "first-pass",
      "fpy",
      "qms",
      "bfe",
      "bfe readiness",
      "bfe release",
      "buyer furnished equipment",
      "missing bfe",
      "late bfe",
    ],
    categoryKeywords: [
      "production completion and delivery readiness",
      "nonconformance / rework closure",
      "quality",
      "manufacturing",
      "completion",
    ],
    subtypeKeywords: [
      "nonconformance / rework closure",
      "nonconformance",
      "inspection",
      "rework",
      "yield",
      "quality",
    ],
    kpiKeywords: [
      "rework closure time",
      "nonconformance closure time",
      "open nonconformance aging",
      "nonconformance",
      "rework",
      "first-pass",
      "fpy",
      "inspection",
      "yield",
    ],
    functionalScopes: ["quality_compliance", "manufacturing", "engineering"],
    quantificationType: "directional",
    impactHint: 7.4,
    title: ({ text }) =>
      /\b(bfe|buyer furnished equipment)\b/.test(text)
        ? "BFE quality blockers surfaced before release risk"
        : "Faster closure of quality blockers and nonconformance",
    outcome: ({ beneficiary, text }) =>
      /\b(bfe|buyer furnished equipment)\b/.test(text)
        ? `${beneficiary} can see BFE readiness, inspection holds, and quality blockers earlier, reducing release delay caused by unresolved material or acceptance gaps.`
        : `${beneficiary} can see and prioritize quality blockers earlier, reducing completion delay caused by unresolved defects, inspections, or rework actions.`,
  },
  {
    key: "field_service_mro",
    label: "Field service / MRO",
    keywords: [
      "field service",
      "mro",
      "aog",
      "aircraft on ground",
      "return to service",
      "return-to-service",
      "repair",
      "service event",
      "maintenance",
      "dispatch",
      "field dispatch",
      "technician dispatch",
      "field technician",
      "field technicians",
      "field support",
      "operator support",
      "first-time fix",
      "first time fix",
      "service recovery",
      "sustainment",
      "customer support",
    ],
    categoryKeywords: [
      "field service and mro support",
      "mro",
      "field service",
      "service engineering",
      "spare parts",
    ],
    subtypeKeywords: [
      "field service coordination",
      "first-time fix enablement",
      "maintenance turnaround support",
      "aircraft-on-ground response support",
      "field issue",
      "repair",
      "service",
      "spare parts",
    ],
    kpiKeywords: [
      "field issue resolution time",
      "service readiness rate",
      "first-time fix rate",
      "return-to-service time",
      "maintenance cycle time",
      "aog",
      "service",
      "repair",
      "turnaround",
      "spares",
    ],
    functionalScopes: ["mro", "service_engineering", "customer_support"],
    quantificationType: "directional",
    impactHint: 8.2,
    title: ({ text }) =>
      /\b(field technician|field technicians|technician dispatch|field dispatch|operator support|first-time fix|first time fix)\b/.test(
        text,
      )
        ? "Faster field support coordination for service recovery"
        : "Faster service response for field and MRO issues",
    outcome: ({ beneficiary, text }) =>
      /\b(field technician|field technicians|technician dispatch|field dispatch|operator support|first-time fix|first time fix)\b/.test(
        text,
      )
        ? `${beneficiary} can coordinate field technicians, operator support needs, and first-time-fix readiness sooner, reducing delay during service recovery.`
        : `${beneficiary} can coordinate service blockers, repair guidance, and support inventory sooner, reducing delay in field recovery or MRO turnaround work.`,
  },
  {
    key: "inventory_spares",
    label: "Inventory / spares",
    keywords: [
      "inventory",
      "spares",
      "spare parts",
      "stockout",
      "stock out",
      "replenishment",
      "warehouse",
      "buffer",
      "on hand",
      "on-hand",
      "service parts",
      "parts availability",
    ],
    categoryKeywords: ["inventory", "spare parts", "material"],
    subtypeKeywords: [
      "spare parts",
      "stockout",
      "inventory visibility",
      "replenishment",
    ],
    kpiKeywords: [
      "inventory",
      "stockout",
      "spare parts",
      "availability",
      "turns",
      "buffer",
    ],
    functionalScopes: ["mro", "supply_chain"],
    quantificationType: "directional",
    impactHint: 7.6,
    title: () => "Improved spares availability and inventory confidence",
    outcome: ({ beneficiary, text }) => {
      const financeCaveat = financeReviewCaveatFor(text);
      return `${beneficiary} can see high-priority inventory and spare-part readiness sooner, reducing reactive sourcing and service-impacting material risk.${financeCaveat}`;
    },
  },
  {
    key: "scheduling_planning",
    label: "Scheduling / planning",
    keywords: [
      "schedule",
      "scheduling",
      "planning",
      "planner",
      "capacity",
      "sequence",
      "sequencing",
      "dispatch",
      "calendar",
      "readiness assessment",
      "work release",
    ],
    categoryKeywords: ["operational efficiency", "time savings", "cycle time"],
    subtypeKeywords: ["planning", "schedule", "readiness", "turnaround"],
    kpiKeywords: ["schedule", "planning", "cycle", "readiness", "completion"],
    functionalScopes: ["operations", "manufacturing", "supply_chain"],
    quantificationType: "directional",
    impactHint: 7,
    title: () => "Faster planning response to schedule risk",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can spot schedule and readiness risk earlier, improving planning decisions before work release or commitment dates are affected.`,
  },
  {
    key: "alerts_monitoring",
    label: "Alerts / monitoring",
    keywords: [
      "alert",
      "alerts",
      "notification",
      "monitoring",
      "watchlist",
      "threshold",
      "exception",
      "signal",
      "early warning",
      "warning",
    ],
    categoryKeywords: [
      "visibility and traceability",
      "visibility",
      "traceability",
      "risk",
      "resilience",
    ],
    subtypeKeywords: [
      "faster issue identification",
      "risk",
      "visibility",
      "monitoring",
    ],
    kpiKeywords: [
      "warning",
      "risk",
      "response",
      "downtime",
      "shortage",
      "blocked",
    ],
    functionalScopes: [
      "operations",
      "risk_reduction",
      "supply_chain",
      "manufacturing",
    ],
    quantificationType: "directional",
    impactHint: 7.3,
    title: () => "Faster detection of operational risk signals",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can see emerging risk signals sooner, reducing the delay between an exception, ownership, and the next operational response.`,
  },
  {
    key: "automation_workflow",
    label: "Automation / workflow routing",
    keywords: [
      "automation",
      "automated",
      "workflow",
      "routing",
      "triage",
      "handoff",
      "assignment",
      "queue",
      "approval",
      "intake",
      "orchestration",
    ],
    categoryKeywords: ["operational efficiency", "workflow", "time savings"],
    subtypeKeywords: ["workflow", "manual effort", "handoff", "response"],
    kpiKeywords: [
      "cycle",
      "response",
      "backlog",
      "sla",
      "manual effort",
      "closure",
    ],
    functionalScopes: [
      "operations",
      "customer_support",
      "service_engineering",
      "engineering",
    ],
    quantificationType: "directional",
    impactHint: 7.1,
    title: ({ text }) =>
      /\b(completion blocker|completion blockers|open quality item|inspection hold|document gap|documentation gap)\b/.test(
        text,
      )
        ? "Reduced delay caused by open completion blockers"
        : "Reduced manual routing effort across operational workflows",
    outcome: ({ beneficiary, text }) =>
      /\b(completion blocker|completion blockers|open quality item|inspection hold|document gap|documentation gap)\b/.test(
        text,
      )
        ? `${beneficiary} can route ownership for open completion blockers more consistently, reducing avoidable waiting before final build completion and release.`
        : `${beneficiary} can route issues and handoffs more consistently, reducing manual follow-up and delay in operational response.`,
  },
  {
    key: "integration_data_sync",
    label: "Integration / data sync",
    keywords: [
      "integration",
      "integrated",
      "api",
      "data sync",
      "sync",
      "feed",
      "interface",
      "connected",
      "etl",
      "data pipeline",
      "consolidated",
    ],
    categoryKeywords: [
      "data quality and information reliability",
      "data quality",
      "information reliability",
      "visibility",
      "traceability",
    ],
    subtypeKeywords: [
      "reliability",
      "traceability",
      "coordination",
      "visibility",
    ],
    kpiKeywords: [
      "coverage",
      "accuracy",
      "cycle",
      "response",
      "traceability",
      "commitment",
    ],
    functionalScopes: [
      "data_quality",
      "operations",
      "supply_chain",
      "manufacturing",
    ],
    quantificationType: "qualitative",
    impactHint: 6.8,
    title: () => "Improved coordination through more reliable operational data",
    outcome: ({ beneficiary }) =>
      `${beneficiary} can work from more timely and consistent operational data, reducing handoff friction and late follow-up across teams.`,
  },
  {
    key: "dashboard_visibility",
    label: "Dashboard / reporting / visibility",
    keywords: [
      "dashboard",
      "report",
      "reporting",
      "visibility",
      "analytics",
      "view",
      "tracking",
      "status",
      "scorecard",
      "command center",
      "workspace",
    ],
    categoryKeywords: [
      "visibility",
      "traceability",
      "operational efficiency",
      "data quality",
    ],
    subtypeKeywords: [
      "visibility",
      "issue identification",
      "status",
      "traceability",
    ],
    kpiKeywords: [
      "coverage",
      "visibility",
      "response",
      "cycle",
      "blocked",
      "delay",
    ],
    functionalScopes: [
      "operations",
      "data_quality",
      "supply_chain",
      "manufacturing",
    ],
    quantificationType: "qualitative",
    impactHint: 6.6,
    title: ({ text }) => {
      if (/\b(completion|closeout|blocker|blocked|release)\b/.test(text)) {
        return "Reduced delay caused by open completion blockers";
      }
      if (/\b(quality|inspection|nonconformance|defect|rework)\b/.test(text)) {
        return "Quality blockers surfaced before completion delay";
      }
      if (/\b(supplier|vendor|shortage|material|parts?)\b/.test(text)) {
        return "Supplier shortage risk surfaced before line impact";
      }
      return "Operational blockers surfaced before schedule risk";
    },
    outcome: ({ beneficiary, text }) => {
      if (/\b(completion|closeout|blocker|blocked|release)\b/.test(text)) {
        return `${beneficiary} can see open completion blockers earlier, reducing delay caused by unresolved closeout, release, or readiness gaps.`;
      }
      if (/\b(quality|inspection|nonconformance|defect|rework)\b/.test(text)) {
        return `${beneficiary} can see quality blockers earlier, reducing completion delay caused by unresolved defects, inspections, or rework actions.`;
      }
      if (/\b(supplier|vendor|shortage|material|parts?)\b/.test(text)) {
        return `${beneficiary} can see supplier and material risk earlier, reducing reactive coordination before shortages block planned work.`;
      }
      return `${beneficiary} can see operational blockers sooner, improving prioritization and reducing time spent chasing status updates.`;
    },
  },
];

export function generateValueSuggestionsFromRequest(
  request: GenerateValueSuggestionsRequest,
  taxonomy: ValueSuggestionTaxonomy,
): ValueSuggestion[] {
  return generateRulesFirstValueSuggestions({
    roughText: request.technicalInputSummary,
    programName: request.programName,
    programObjective: request.programObjective,
    programBusinessAreaName: request.programBusinessAreaName,
    initiativeTitle: request.initiativeTitle,
    initiativeDescription: request.initiativeDescription,
    businessAreaId: request.businessAreaId,
    valueItemTitle: request.valueItemTitle ?? request.title,
    valueItemDescription: request.valueItemDescription ?? request.description,
    valueCategoryName: request.valueCategoryName,
    valueSubTypeName: request.valueSubTypeName,
    templateName: request.templateName,
    operatingDomain: request.operatingDomain,
    parentOutcomeNames: request.parentOutcomeNames,
    targetUsers: request.targetUsers,
    categories: taxonomy.categories,
    subTypes: taxonomy.subTypes,
    templates: taxonomy.templates,
    kpis: taxonomy.kpis,
    maxSuggestions: taxonomy.maxSuggestions,
  });
}

export function generateRulesFirstValueSuggestions(
  input: RulesFirstValueSuggestionInput,
): ValueSuggestion[] {
  const maxSuggestions = input.maxSuggestions ?? 4;
  const text = aggregateSuggestionText(input);
  const detectedPatterns = detectValueSuggestionPatterns(input);
  const candidates = new Map<string, CandidateSuggestion>();

  for (const detected of detectedPatterns) {
    const rule = patternRuleByKey(detected.key);
    if (!rule) {
      continue;
    }
    const template = bestTemplateForRule(rule, input, text);
    const key = template?.id ?? rule.key;
    const current = candidates.get(key);
    const score =
      detected.score +
      (template ? scoreTemplate(template, text, rule, input) : 0);
    if (!current || score > current.score) {
      candidates.set(key, { rule, template, score });
    }
  }

  for (const template of input.templates ?? []) {
    const bestRule = bestRuleForTemplate(template, detectedPatterns);
    const score = scoreTemplate(template, text, bestRule, input);
    if (score <= 0) {
      continue;
    }
    const current = candidates.get(template.id);
    if (!current || score > current.score) {
      candidates.set(template.id, { rule: bestRule, template, score });
    }
  }

  if (candidates.size === 0) {
    const fallbackRule = lowConfidenceFallbackRuleFor(input, text);
    const fallbackTemplate = fallbackTemplateFor(input);
    candidates.set(fallbackTemplate?.id ?? fallbackRule.key, {
      rule: fallbackRule,
      template: fallbackTemplate,
      score: 1,
    });
  }

  return Array.from(candidates.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSuggestions)
    .map((candidate, index) =>
      toValueSuggestion(candidate, input, text, index + 1),
    )
    .filter(dedupeSuggestionByTitle);
}

export function detectValueSuggestionPatterns(
  input: Pick<RulesFirstValueSuggestionInput, "roughText"> &
    Partial<RulesFirstValueSuggestionInput>,
): DetectedValueSuggestionPattern[] {
  const text = aggregateSuggestionText(input as RulesFirstValueSuggestionInput);
  const roughText = normalizeText(input.roughText);
  return PATTERN_RULES.map((rule) => {
    const roughMatches = rule.keywords.filter((keyword) =>
      phrasePresent(roughText, keyword),
    );
    const technicalMatches = technicalOutputMatchesFor(rule.key, roughText);
    const contextMatches = rule.keywords.filter(
      (keyword) =>
        !roughMatches.includes(keyword) &&
        !technicalMatches.includes(keyword) &&
        phrasePresent(text, keyword),
    );
    const matchedKeywords = uniqueMatches([
      ...roughMatches,
      ...technicalMatches,
      ...contextMatches,
    ]);
    const contextScore = rule.categoryKeywords.some((keyword) =>
      phrasePresent(text, keyword),
    )
      ? 2
      : 0;
    return {
      key: rule.key,
      label: rule.label,
      score:
        roughMatches.length * 4 +
        technicalMatches.length * 5 +
        (contextMatches.length ? 1 : 0) +
        contextScore,
      matchedKeywords,
    };
  })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score);
}

function toValueSuggestion(
  candidate: CandidateSuggestion,
  input: RulesFirstValueSuggestionInput,
  text: string,
  rank: number,
): ValueSuggestion {
  const rule = candidate.rule ?? PATTERN_RULES[0];
  const category =
    categoryFor(candidate.template, rule, input) ??
    input.categories?.[0] ??
    fallbackCategory(rule);
  const subType = subTypeFor(candidate.template, category, rule, input);
  const suggestedKPIs = suggestedKpisFor(rule, candidate.template, input, text);
  const copyContext = copyContextFor(input, text);
  const rawSuggestedTitle = candidate.rule
    ? rule.title(copyContext)
    : (candidate.template?.defaultTitle ?? rule.title(copyContext));
  const rawSuggestedOutcomeStatement = candidate.rule
    ? rule.outcome(copyContext)
    : (candidate.template?.defaultOutcomeStatement ??
      rule.outcome(copyContext));
  const fallbackCopy = businessFacingFallbackCopyFor(
    input,
    text,
    copyContext.beneficiary,
  );
  const suggestedTitle = technicalOutputTitle(rawSuggestedTitle)
    ? fallbackCopy.title
    : rawSuggestedTitle;
  const suggestedOutcomeStatement = technicalOutputOutcome(
    rawSuggestedOutcomeStatement,
  )
    ? fallbackCopy.outcome
    : rawSuggestedOutcomeStatement;
  const confidence = confidenceFor(candidate, rank);
  const outcomeContributionSuggestion = suggestOutcomeContributionFromValueItem(
    {
      title: suggestedTitle,
      description: input.valueItemDescription,
      outcomeStatement: suggestedOutcomeStatement,
      technicalInputSummary: input.roughText,
      valueCategoryName: input.valueCategoryName ?? category.categoryName,
      valueSubTypeName: input.valueSubTypeName ?? subType?.subtypeName,
      templateName: input.templateName ?? candidate.template?.templateName,
      operatingDomain: input.operatingDomain,
      kpiNames: suggestedKPIs.map((kpi) => kpi.kpiName),
      parentOutcomeNames: input.parentOutcomeNames,
    },
    {
      programName: input.programName,
      programObjective: input.programObjective,
      programBusinessAreaName:
        input.programBusinessAreaName ?? input.businessAreaName,
    },
    {
      initiativeTitle: input.initiativeTitle,
      initiativeDescription: input.initiativeDescription,
      parentOutcomeNames: input.parentOutcomeNames,
    },
  );

  return {
    rank,
    suggestedTitle,
    suggestedOutcomeStatement,
    suggestedValueCategory: {
      id: category.id,
      categoryName: category.categoryName,
    },
    suggestedValueSubType: subType
      ? { id: subType.id, subtypeName: subType.subtypeName }
      : undefined,
    suggestedKPIs,
    suggestedQuantificationType:
      candidate.template?.defaultQuantificationType ?? rule.quantificationType,
    suggestedImpactHint:
      rank === 1 ? rule.impactHint : Math.max(5.8, rule.impactHint - 1),
    confidence,
    explanation: explanationFor(candidate, confidence),
    outcomeContributionSuggestion,
  };
}

function aggregateSuggestionText(
  input: Partial<RulesFirstValueSuggestionInput>,
) {
  return normalizeText([
    input.roughText,
    input.programName,
    input.programObjective,
    input.programBusinessAreaName,
    input.businessAreaName,
    input.businessAreaId,
    input.initiativeTitle,
    input.initiativeDescription,
    input.valueItemTitle,
    input.valueItemDescription,
    input.valueCategoryName,
    input.valueSubTypeName,
    input.templateName,
    input.operatingDomain,
    ...(input.parentOutcomeNames ?? []),
    ...(input.targetUsers ?? []),
  ]);
}

function bestTemplateForRule(
  rule: PatternRule,
  input: RulesFirstValueSuggestionInput,
  text: string,
) {
  return (input.templates ?? [])
    .map((template) => ({
      template,
      score: scoreTemplate(template, text, rule, input),
    }))
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.template;
}

function bestRuleForTemplate(
  template: ValueTemplate,
  detectedPatterns: readonly DetectedValueSuggestionPattern[],
) {
  const normalizedScope = normalizeText(template.functionalScope);
  return (
    detectedPatterns
      .map((detected) => patternRuleByKey(detected.key))
      .filter((rule): rule is PatternRule => Boolean(rule))
      .find((rule) =>
        rule.functionalScopes.some((scope) =>
          normalizedScope.includes(normalizeText(scope)),
        ),
      ) ?? null
  );
}

function scoreTemplate(
  template: ValueTemplate,
  text: string,
  rule: PatternRule | null,
  input: RulesFirstValueSuggestionInput,
) {
  const templateText = normalizeText([
    template.templateName,
    template.shortLabel,
    template.defaultTitle,
    template.defaultOutcomeStatement,
    template.functionalScope,
    template.industryScope,
    ...(template.kpiTags ?? []),
    ...(template.suggestedKpiKeywords ?? []),
    ...(template.suggestedKpis ?? []).flatMap((kpi) => [
      kpi.label,
      kpi.description,
    ]),
    categoryNameFor(template.valueCategoryId, input.categories),
    subTypeNameFor(template.valueSubTypeId, input.subTypes),
  ]);
  const keywordScore = (template.suggestedKpiKeywords ?? []).reduce(
    (score, keyword) => score + (phrasePresent(text, keyword) ? 5 : 0),
    0,
  );
  const ruleScore = rule
    ? rule.functionalScopes.some((scope) =>
        phrasePresent(templateText, scope.replace(/_/g, " ")),
      )
      ? 9
      : rule.categoryKeywords.some((keyword) =>
            phrasePresent(templateText, keyword),
          )
        ? 5
        : 0
    : 0;
  const contextScore = [
    input.valueCategoryName,
    input.valueSubTypeName,
    input.templateName,
    input.programBusinessAreaName,
    input.businessAreaName,
    input.operatingDomain,
  ].reduce(
    (score, value) =>
      score + (value && phrasePresent(templateText, value) ? 3 : 0),
    0,
  );
  return (
    keywordScore + ruleScore + contextScore + keywordOverlap(templateText, text)
  );
}

function categoryFor(
  template: ValueTemplate | undefined,
  rule: PatternRule,
  input: RulesFirstValueSuggestionInput,
) {
  if (template) {
    const templateCategory = input.categories?.find(
      (category) => category.id === template.valueCategoryId,
    );
    if (templateCategory) {
      return templateCategory;
    }
  }
  return (
    findByKeywords(input.categories, [input.valueCategoryName], categoryText) ??
    findByKeywords(input.categories, rule.categoryKeywords, categoryText) ??
    findByKeywords(
      input.categories,
      [input.programBusinessAreaName, input.businessAreaName],
      categoryText,
    )
  );
}

function subTypeFor(
  template: ValueTemplate | undefined,
  category: ValueCategory,
  rule: PatternRule,
  input: RulesFirstValueSuggestionInput,
) {
  if (template) {
    const templateSubType = input.subTypes?.find(
      (subType) => subType.id === template.valueSubTypeId,
    );
    if (templateSubType) {
      return templateSubType;
    }
  }
  const scoped = input.subTypes?.filter(
    (subType) => subType.valueCategoryId === category.id,
  );
  return findByKeywords(
    scoped,
    [input.valueSubTypeName, ...rule.subtypeKeywords],
    subtypeText,
  );
}

function suggestedKpisFor(
  rule: PatternRule,
  template: ValueTemplate | undefined,
  input: RulesFirstValueSuggestionInput,
  text: string,
) {
  const keywords = [
    ...rule.kpiKeywords,
    ...(template?.suggestedKpiKeywords ?? []),
    ...(template?.kpiTags ?? []),
    ...(template?.suggestedKpis ?? []).flatMap((kpi) => [
      kpi.label,
      kpi.description,
    ]),
  ].filter(Boolean);
  return (input.kpis ?? [])
    .map((kpi) => {
      const kpiText = normalizeText([
        kpi.kpiName,
        kpi.description,
        kpi.unitOfMeasure,
      ]);
      const score =
        keywords.reduce(
          (total, keyword, index) =>
            total +
            (keyword && phrasePresent(kpiText, keyword)
              ? 10 + Math.max(0, keywords.length - index) * 2
              : 0),
          0,
        ) +
        keywordOverlap(kpiText, normalizeText(input.roughText)) * 2 +
        keywordOverlap(kpiText, text);
      return { kpi, score };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((candidate) => candidate.kpi)
    .slice(0, 3);
}

function fallbackTemplateFor(input: RulesFirstValueSuggestionInput) {
  return (
    input.templates?.find(
      (template) => template.id === "template-operational-view",
    ) ??
    input.templates?.find(
      (template) => template.functionalScope === "operations",
    ) ??
    input.templates?.[0]
  );
}

function lowConfidenceFallbackRuleFor(
  input: RulesFirstValueSuggestionInput,
  text: string,
): PatternRule {
  const categoryKeywords = fallbackCategoryKeywordsFor(text);
  return {
    key: "dashboard_visibility",
    label: "general business-value fallback",
    keywords: [],
    categoryKeywords,
    subtypeKeywords: ["visibility", "response", "risk", "readiness"],
    kpiKeywords: ["response", "cycle", "delay", "visibility", "readiness"],
    functionalScopes: ["operations"],
    quantificationType: "qualitative",
    impactHint: 6.1,
    title: ({ beneficiary }) =>
      businessFacingFallbackCopyFor(input, text, beneficiary).title,
    outcome: ({ beneficiary }) =>
      businessFacingFallbackCopyFor(input, text, beneficiary).outcome,
  };
}

function fallbackCategoryKeywordsFor(text: string) {
  if (
    /\b(database|data|integration|api|interface|feed|migration|cutover|cut over)\b/.test(
      text,
    )
  ) {
    return [
      "data quality and information reliability",
      "visibility",
      "operational efficiency",
    ];
  }
  if (
    /\b(service|customer|field|response|support|questions|case|warranty|operator|technician|sustainment|aog|return to service)\b/.test(
      text,
    )
  ) {
    return [
      "customer support effectiveness",
      "field service and mro support",
      "visibility",
    ];
  }
  if (/\b(material|supplier|inventory|shortage|spare|part)\b/.test(text)) {
    return [
      "supply chain performance",
      "inventory and spare parts optimization",
      "visibility",
    ];
  }
  if (/\b(production|build|shop|work center|line|operation)\b/.test(text)) {
    return [
      "manufacturing operations execution",
      "visibility",
      "operational efficiency",
    ];
  }
  return [
    "visibility and traceability",
    "operational efficiency",
    "data quality",
  ];
}

function businessFacingFallbackCopyFor(
  input: RulesFirstValueSuggestionInput,
  text: string,
  beneficiary: string,
) {
  if (
    /\b(response|support|question|questions|case|issue|issues)\b/.test(text)
  ) {
    const issueType = issueTypeFor(text);
    return {
      title: `Faster response to ${issueType}`,
      outcome: `${beneficiary} can respond to ${issueType} sooner, reducing follow-up time while the specific value evidence is refined.`,
    };
  }

  if (
    /\b(delay|delays|waiting|wait|constraint|constraints|blocker|blockers|stalled|handoff|handoffs)\b/.test(
      text,
    )
  ) {
    const constraint = constraintLabelFor(text);
    return {
      title: `Reduced delay caused by ${constraint}`,
      outcome: `${beneficiary} can see and act on ${constraint} earlier, reducing avoidable waiting while the contributor confirms evidence.`,
    };
  }

  const area = areaLabelFor(input, text);
  return {
    title: `Clearer operating signal for ${area}`,
    outcome: `${beneficiary} can use clearer information about ${area} to make better operating decisions while the value statement is refined.`,
  };
}

function areaLabelFor(input: RulesFirstValueSuggestionInput, text: string) {
  if (
    /\b(database|data|integration|api|interface|feed|migration|cutover|cut over)\b/.test(
      text,
    )
  ) {
    return "operational data readiness";
  }
  if (/\b(material|supplier|shortage|inventory|spare|part)\b/.test(text)) {
    return "material and supply readiness";
  }
  if (
    /\b(service|customer|field|support|case|warranty|operator|technician|sustainment|aog|return to service)\b/.test(
      text,
    )
  ) {
    return "service and support needs";
  }
  if (/\b(production|build|shop|work center|line|operation)\b/.test(text)) {
    return "production readiness";
  }
  if (input.programBusinessAreaName || input.businessAreaName) {
    return normalizeDisplayLabel(
      input.programBusinessAreaName ?? input.businessAreaName,
    );
  }
  return "operational blockers";
}

function constraintLabelFor(text: string) {
  if (/\b(material|supplier|shortage|inventory|spare|part)\b/.test(text)) {
    return "material constraints";
  }
  if (/\b(production|build|shop|work center|line|operation)\b/.test(text)) {
    return "production blockers";
  }
  if (
    /\b(service|customer|field|support|case|warranty|operator|technician|sustainment|aog|return to service)\b/.test(
      text,
    )
  ) {
    return "service blockers";
  }
  if (/\b(data|integration|api|feed|database)\b/.test(text)) {
    return "information handoff gaps";
  }
  return "operational handoffs";
}

function issueTypeFor(text: string) {
  if (
    /\b(service|field|customer|case|warranty|operator|technician|sustainment|aog|return to service)\b/.test(
      text,
    )
  ) {
    return "service issues";
  }
  if (/\b(engineering|technical|mrb|disposition)\b/.test(text)) {
    return "engineering issues";
  }
  if (/\b(production|build|shop|line)\b/.test(text)) {
    return "production issues";
  }
  if (/\b(material|supplier|shortage|inventory|spare|part)\b/.test(text)) {
    return "material issues";
  }
  return "operational issues";
}

function confidenceFor(
  candidate: CandidateSuggestion,
  rank: number,
): ConfidenceLevel {
  if (rank === 1 && candidate.score >= 14) {
    return "high";
  }
  if (candidate.score >= 6) {
    return "medium";
  }
  return "low";
}

function explanationFor(
  candidate: CandidateSuggestion,
  confidence: ConfidenceLevel,
) {
  const templateLabel =
    candidate.template?.shortLabel ?? candidate.template?.templateName;
  const confidenceCopy =
    confidence === "low" ? "Review before applying" : "Editable draft";
  const rationale = `Suggested from ${rationaleLabelFor(candidate.rule)}.`;
  const consequence = `Why it matters: ${whyItMattersFor(candidate.rule)}.`;
  return templateLabel
    ? `${confidenceCopy}: ${rationale} ${consequence} Also matched ${templateLabel.toLowerCase()} value-library language.`
    : `${confidenceCopy}: ${rationale} ${consequence}`;
}

function rationaleLabelFor(rule: PatternRule | null) {
  switch (rule?.key) {
    case "supplier_delay_visibility":
    case "material_constraint_readiness":
    case "purchase_order_recovery":
    case "kitting_receiving_readiness":
    case "supplier_material_shortage":
      return "shortage language";
    case "working_capital_blocked_inventory":
      return "working-capital and blocked-inventory language";
    case "production_completion_readiness":
    case "production_bottleneck":
    case "production_schedule_recovery":
    case "shop_floor_execution":
    case "wip_visibility":
      return "production blocker language";
    case "machine_capacity_downtime":
      return "machine capacity and downtime language";
    case "service_aog_response":
    case "service_engineering_resolution":
    case "mro_maintenance_turnaround":
    case "field_service_mro":
    case "customer_support_confidence":
      return "service response language";
    case "engineering_disposition":
    case "engineering_response":
    case "routing_planning_quality":
    case "work_instruction_readiness":
    case "tooling_fixture_readiness":
    case "producibility_process_change":
      return "engineering response language";
    case "inventory_confidence":
    case "demand_allocation_planning":
    case "supply_spares_availability":
    case "service_spares_availability":
    case "inventory_spares":
      return "inventory and spares language";
    case "quality_nonconformance":
    case "yield_rework_improvement":
    case "mrb_nonconformance_aging":
      return "quality and rework language";
    case "certification_conformity_readiness":
      return "certification and conformity language";
    case "integration_data_sync":
      return "operational data language";
    case "automation_workflow":
      return "workflow handoff language";
    case "alerts_monitoring":
      return "risk signal language";
    case "scheduling_planning":
      return "planning language";
    case "dashboard_visibility":
      return rule.label === "general business-value fallback"
        ? "general business-value language"
        : "visibility language";
    default:
      return "general business-value language";
  }
}

function whyItMattersFor(rule: PatternRule | null) {
  switch (rule?.key) {
    case "supplier_delay_visibility":
    case "supplier_material_shortage":
      return "leaders can see shortage risk before it disrupts committed work";
    case "material_constraint_readiness":
    case "kitting_receiving_readiness":
      return "production teams can confirm material readiness before work is released";
    case "purchase_order_recovery":
      return "buyers can focus recovery action on supplier commitments most likely to block work";
    case "working_capital_blocked_inventory":
      return "operations and finance can focus reviews on trapped inventory without claiming validated savings";
    case "production_completion_readiness":
      return "completion owners can close blockers before they delay downstream release";
    case "production_bottleneck":
    case "production_schedule_recovery":
    case "shop_floor_execution":
    case "wip_visibility":
      return "production leaders can protect flow through constrained work";
    case "machine_capacity_downtime":
      return "manufacturing leaders can act before constrained assets interrupt production flow";
    case "engineering_disposition":
    case "engineering_response":
    case "routing_planning_quality":
    case "work_instruction_readiness":
    case "tooling_fixture_readiness":
    case "producibility_process_change":
      return "manufacturing engineering can reduce waiting time on production blockers";
    case "mrb_nonconformance_aging":
    case "quality_nonconformance":
    case "yield_rework_improvement":
      return "quality and production owners can reduce drag from aging defects and rework";
    case "certification_conformity_readiness":
      return "quality and release owners can clear certification blockers before final acceptance";
    case "service_aog_response":
    case "service_engineering_resolution":
    case "service_repair_guidance":
    case "mro_maintenance_turnaround":
    case "field_service_mro":
      return "service teams can shorten recovery decisions for aircraft and field issues";
    case "customer_support_confidence":
      return "support leaders can reduce case aging and restore customer confidence";
    case "inventory_confidence":
    case "demand_allocation_planning":
    case "supply_spares_availability":
    case "service_spares_availability":
    case "inventory_spares":
      return "teams can place scarce parts where recovery needs are highest";
    case "integration_data_sync":
      return "teams can make decisions from more reliable operational data";
    case "automation_workflow":
      return "owners can reduce delay from manual handoffs";
    case "alerts_monitoring":
      return "teams can respond before risk becomes a late surprise";
    case "scheduling_planning":
      return "planners can adjust earlier when readiness or capacity risk appears";
    case "dashboard_visibility":
      return "leaders get clearer line of sight into the operating constraint";
    default:
      return "contributors can turn technical work into a briefable business consequence";
  }
}

function financeReviewCaveatFor(text: string) {
  return hasFinanceReviewLanguage(text)
    ? " Financial impact stays forecast until Finance validates actual release or savings."
    : "";
}

function hasFinanceReviewLanguage(text: string) {
  return FINANCE_REVIEW_CAVEAT_TERMS.some((term) =>
    phrasePresent(text, term),
  );
}

function copyContextFor(
  input: RulesFirstValueSuggestionInput,
  text: string,
): SuggestionCopyContext {
  return {
    beneficiary: beneficiaryFor(input, text),
    programName: input.programName,
    initiativeTitle: input.initiativeTitle,
    roughText: normalizeText(input.roughText),
    text,
  };
}

function beneficiaryFor(input: RulesFirstValueSuggestionInput, text: string) {
  if (input.targetUsers?.[0]) {
    return sentenceCase(input.targetUsers[0]);
  }
  if (
    /\b(machine|equipment|asset|downtime|oee|mtbf|mttr|predictive maintenance|capacity constraint|machine telemetry)\b/.test(
      text,
    )
  ) {
    return "Production teams";
  }
  if (
    /\b(aog|aircraft on ground|grounded aircraft|mro|field service|field issue|return to service|repair|maintenance|service engineering|service bulletin|customer support|product support|field escalation|technical response|troubleshooting|depot|depot repair|fleet readiness|warranty|operator support|field technician|sustainment|service recovery)\b/.test(
      text,
    )
  ) {
    return "Service, MRO, and customer support teams";
  }
  if (
    /\b(shop floor|shop floor execution|production order|traveler|mes|work center|work centre|wip|work in progress|in process|completion blocker|build completion|production readiness|line clearance|late operation|bottleneck|takt|dispatch|schedule recovery|machine|equipment|asset|downtime|oee|mtbf|mttr|predictive maintenance|capacity constraint)\b/.test(
      text,
    )
  ) {
    return "Production teams";
  }
  if (
    /\b(supplier|shortage|material|inventory|spares|procurement|purchase order|late po|past due po|past due purchase order|buyer|expedite|kitting|receiving|dock|warehouse|stockout|safety stock|demand signal|allocation|part availability|supplier quality)\b/.test(
      text,
    )
  ) {
    return "Supply and material planning teams";
  }
  if (
    /\b(engineering|routing|work instruction|plm|disposition|mrb|deviation|waiver|drawing clarification|planning issue|tooling|fixture|producibility|manufacturability|design for manufacturing|dfm|process change|manufacturing plan|build break)\b/.test(
      text,
    )
  ) {
    return "Manufacturing and engineering teams";
  }
  if (/\b(quality|inspection|nonconformance|rework|defect)\b/.test(text)) {
    return "Quality and production teams";
  }
  if (input.programBusinessAreaName) {
    return `${input.programBusinessAreaName} teams`;
  }
  return "Operational teams";
}

function patternRuleByKey(key: ValueSuggestionPatternKey) {
  return PATTERN_RULES.find((rule) => rule.key === key);
}

function fallbackCategory(rule: PatternRule): ValueCategory {
  const name = sentenceCase(rule.categoryKeywords[0] ?? "Operational value");
  return {
    id: `suggested-${rule.key}`,
    categoryKey: rule.key,
    categoryName: name,
    description: rule.label,
    colorToken: "slate",
  };
}

function technicalOutputMatchesFor(
  ruleKey: ValueSuggestionPatternKey,
  roughText: string,
) {
  return TECHNICAL_OUTPUT_CONVERSIONS.filter(
    (conversion) => conversion.ruleKey === ruleKey,
  )
    .filter((conversion) =>
      conversion.patterns.some((pattern) => pattern.test(roughText)),
    )
    .map((conversion) => conversion.label);
}

function technicalOutputTitle(title: string) {
  return /\b(implemented|completed|migrated|built|created|added|deployed)\b.{0,50}\b(dashboard|integration|database|api|report|screen|system|workflow|queue|feed|view|page)\b/i.test(
    title,
  );
}

function technicalOutputOutcome(outcome: string) {
  return /^\s*(implemented|completed|migrated|built|created|added|deployed)\b/i.test(
    outcome,
  );
}

function uniqueMatches(matches: readonly string[]) {
  return [...new Set(matches)];
}

function findByKeywords<T>(
  items: readonly T[] | undefined,
  keywords: readonly (string | undefined)[],
  toText: (item: T) => string,
) {
  const normalizedKeywords = keywords
    .filter(Boolean)
    .map((keyword) => normalizeText(keyword));
  return items
    ?.map((item) => {
      const itemText = toText(item);
      const score = normalizedKeywords.reduce(
        (total, keyword, index) =>
          total +
          (keyword && phrasePresent(itemText, keyword)
            ? 5 + normalizedKeywords.length - index
            : 0),
        0,
      );
      return { item, score };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.item;
}

function categoryText(category: ValueCategory) {
  return normalizeText([
    category.categoryName,
    category.description,
    category.categoryKey,
  ]);
}

function subtypeText(subType: ValueSubType) {
  return normalizeText([
    subType.subtypeName,
    subType.description,
    subType.subtypeKey,
  ]);
}

function categoryNameFor(
  categoryId: string | undefined,
  categories: readonly ValueCategory[] | undefined,
) {
  return categories?.find((category) => category.id === categoryId)
    ?.categoryName;
}

function subTypeNameFor(
  subTypeId: string | undefined,
  subTypes: readonly ValueSubType[] | undefined,
) {
  return subTypes?.find((subType) => subType.id === subTypeId)?.subtypeName;
}

function dedupeSuggestionByTitle(
  suggestion: ValueSuggestion,
  index: number,
  array: readonly ValueSuggestion[],
) {
  return (
    array.findIndex(
      (candidate) => candidate.suggestedTitle === suggestion.suggestedTitle,
    ) === index
  );
}

function phrasePresent(text: string, phrase: string) {
  const normalized = normalizeText(phrase);
  if (!normalized) {
    return false;
  }
  return text.includes(normalized);
}

function keywordOverlap(source: string, text: string) {
  const words = new Set(
    text.split(/[^a-z0-9]+/).filter((word) => word.length > 3),
  );
  return source
    .split(/[^a-z0-9]+/)
    .reduce((score, word) => score + (words.has(word) ? 1 : 0), 0);
}

function normalizeText(
  value: string | readonly (string | undefined)[] | undefined,
) {
  const raw =
    typeof value === "string"
      ? value
      : Array.isArray(value)
        ? value.filter(Boolean).join(" ")
        : "";
  return raw
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sentenceCase(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Operational teams";
  }
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
}

function normalizeDisplayLabel(value: string | undefined) {
  const normalized = normalizeText(value);
  return normalized || "operational blockers";
}
