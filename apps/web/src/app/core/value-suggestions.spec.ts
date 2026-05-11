import { describe, expect, it } from 'vitest';
import {
  detectValueSuggestionPatterns,
  generateRulesFirstValueSuggestions,
  type Kpi,
  type ValueCategory,
  type ValueSubType,
} from '@value-trak/types';

const categories: ValueCategory[] = [
  {
    id: 'cat-visibility',
    categoryKey: 'visibility',
    categoryName: 'Visibility and Traceability',
    description: 'Operational visibility and shared status clarity.',
    colorToken: 'green',
  },
  {
    id: 'cat-supply',
    categoryKey: 'supply-chain',
    categoryName: 'Supply Chain Performance',
    description: 'Supplier visibility, material readiness, and shortage risk.',
    colorToken: 'blue',
  },
  {
    id: 'cat-inventory',
    categoryKey: 'inventory-spares',
    categoryName: 'Inventory and Spare Parts Optimization',
    description: 'Inventory visibility, spares readiness, and stockout prevention.',
    colorToken: 'gold',
  },
  {
    id: 'cat-quality',
    categoryKey: 'quality',
    categoryName: 'Quality and Compliance',
    description: 'Quality defects, nonconformance, inspection, and rework control.',
    colorToken: 'olive',
  },
  {
    id: 'cat-engineering',
    categoryKey: 'manufacturing-engineering',
    categoryName: 'Manufacturing Engineering Effectiveness',
    description: 'Engineering response, routings, work instructions, and disposition.',
    colorToken: 'purple',
  },
  {
    id: 'cat-service',
    categoryKey: 'service-mro',
    categoryName: 'Field Service and MRO Support',
    description: 'AOG, field support, repair, and return-to-service readiness.',
    colorToken: 'teal',
  },
  {
    id: 'cat-service-engineering',
    categoryKey: 'service-engineering',
    categoryName: 'Service Engineering Effectiveness',
    description: 'Service engineering, technical disposition, repair guidance, and field support.',
    colorToken: 'cyan',
  },
  {
    id: 'cat-customer-support',
    categoryKey: 'customer-support',
    categoryName: 'Customer Support Effectiveness',
    description:
      'Support responsiveness, escalation control, case visibility, and service confidence.',
    colorToken: 'pink',
  },
  {
    id: 'cat-operations',
    categoryKey: 'operational-efficiency',
    categoryName: 'Operational Efficiency',
    description: 'Manual effort, routing, workflow, and operational follow-through.',
    colorToken: 'cyan',
  },
  {
    id: 'cat-mfg-ops',
    categoryKey: 'manufacturing-operations-execution',
    categoryName: 'Manufacturing Operations Execution',
    description:
      'Shop-floor flow, schedule adherence, constraints, labor coordination, material and asset readiness, and output reliability.',
    colorToken: 'indigo',
  },
  {
    id: 'cat-completion',
    categoryKey: 'production-completion-readiness',
    categoryName: 'Production Completion and Delivery Readiness',
    description:
      'Final build completion, inspection, documentation, release readiness, rework closure, and delivery commitment support.',
    colorToken: 'red',
  },
  {
    id: 'cat-data',
    categoryKey: 'data-quality',
    categoryName: 'Data Quality and Information Reliability',
    description: 'Reliable operational data, integration, and synchronization.',
    colorToken: 'slate',
  },
  {
    id: 'cat-cost',
    categoryKey: 'cost-optimization',
    categoryName: 'Cost Optimization',
    description: 'Inventory cost control, working-capital exposure, and avoided operational waste.',
    colorToken: 'amber',
  },
];

const subTypes: ValueSubType[] = [
  {
    id: 'sub-supplier-visibility',
    valueCategoryId: 'cat-supply',
    subtypeKey: 'supplier-visibility',
    subtypeName: 'Supplier Visibility',
    description: 'Supplier delay and material shortage visibility.',
  },
  {
    id: 'sub-supplier-lead-time',
    valueCategoryId: 'cat-supply',
    subtypeKey: 'lead-time-improvement',
    subtypeName: 'Lead Time Improvement',
    description: 'Supplier lead-time predictability and response to timing changes.',
  },
  {
    id: 'sub-vendor-coordination',
    valueCategoryId: 'cat-supply',
    subtypeKey: 'vendor-coordination',
    subtypeName: 'Vendor Coordination',
    description: 'Buyer follow-up, supplier coordination, and recovery actions.',
  },
  {
    id: 'sub-supply-resilience',
    valueCategoryId: 'cat-supply',
    subtypeKey: 'supply-chain-resilience',
    subtypeName: 'Supply Chain Resilience',
    description: 'Prioritization and recovery during supply shortages and disruptions.',
  },
  {
    id: 'sub-inventory-visibility',
    valueCategoryId: 'cat-inventory',
    subtypeKey: 'inventory-visibility',
    subtypeName: 'Inventory Visibility',
    description: 'Inventory and spare-parts readiness.',
  },
  {
    id: 'sub-spare-parts-availability',
    valueCategoryId: 'cat-inventory',
    subtypeKey: 'spare-parts-availability',
    subtypeName: 'Spare Parts Availability',
    description: 'Critical spare parts availability for service and recovery work.',
  },
  {
    id: 'sub-stockout-reduction',
    valueCategoryId: 'cat-inventory',
    subtypeKey: 'stockout-reduction',
    subtypeName: 'Stockout Reduction',
    description: 'Reduced stockout risk for service-impacting parts.',
  },
  {
    id: 'sub-replenishment',
    valueCategoryId: 'cat-inventory',
    subtypeKey: 'forecasting-replenishment',
    subtypeName: 'Forecasting and Replenishment',
    description: 'Inventory planning, demand signals, and replenishment alignment.',
  },
  {
    id: 'sub-quality-defects',
    valueCategoryId: 'cat-quality',
    subtypeKey: 'nonconformance',
    subtypeName: 'Nonconformance / Rework Closure',
    description: 'Defect, quality, and rework closure.',
  },
  {
    id: 'sub-engineering-response',
    valueCategoryId: 'cat-engineering',
    subtypeKey: 'engineering-response',
    subtypeName: 'Engineering Response to Production Issues',
    description: 'Manufacturing engineering response and routing support.',
  },
  {
    id: 'sub-routing-quality',
    valueCategoryId: 'cat-engineering',
    subtypeKey: 'routing-quality',
    subtypeName: 'Process Definition and Routing Quality',
    description: 'Routings, drawing clarification, and manufacturing planning reliability.',
  },
  {
    id: 'sub-work-instruction',
    valueCategoryId: 'cat-engineering',
    subtypeKey: 'work-instruction-quality',
    subtypeName: 'Work Instruction Quality',
    description: 'Work instruction clarity and point-of-execution usability.',
  },
  {
    id: 'sub-process-optimization',
    valueCategoryId: 'cat-engineering',
    subtypeKey: 'process-optimization',
    subtypeName: 'Process Optimization',
    description: 'Producibility, manufacturability, and process improvement support.',
  },
  {
    id: 'sub-tooling-fixture',
    valueCategoryId: 'cat-engineering',
    subtypeKey: 'tooling-fixture-method-readiness',
    subtypeName: 'Tooling, Fixture, and Method Readiness',
    description: 'Production-ready methods, tooling, and fixtures.',
  },
  {
    id: 'sub-change-release',
    valueCategoryId: 'cat-engineering',
    subtypeKey: 'change-incorporation-engineering-release',
    subtypeName: 'Change Incorporation and Engineering Release',
    description: 'Manufacturing-impacting engineering change readiness.',
  },
  {
    id: 'sub-service-aog',
    valueCategoryId: 'cat-service',
    subtypeKey: 'aog-support',
    subtypeName: 'AOG / Urgent Service Engineering Support',
    description: 'AOG, repair, field service, and return-to-service support.',
  },
  {
    id: 'sub-aircraft-on-ground',
    valueCategoryId: 'cat-service',
    subtypeKey: 'aircraft-on-ground-response-support',
    subtypeName: 'Aircraft-on-Ground Response Support',
    description: 'AOG response, return-to-service support, and urgent recovery coordination.',
  },
  {
    id: 'sub-first-time-fix',
    valueCategoryId: 'cat-service',
    subtypeKey: 'first-time-fix-enablement',
    subtypeName: 'First-Time Fix Enablement',
    description: 'Readiness of parts, instructions, and support for successful service execution.',
  },
  {
    id: 'sub-maintenance-turnaround',
    valueCategoryId: 'cat-service',
    subtypeKey: 'maintenance-turnaround-support',
    subtypeName: 'Maintenance Turnaround Support',
    description: 'MRO, depot, and maintenance turnaround coordination.',
  },
  {
    id: 'sub-field-service-coordination',
    valueCategoryId: 'cat-service',
    subtypeKey: 'field-service-coordination',
    subtypeName: 'Field Service Coordination',
    description: 'Coordination between field teams and support functions.',
  },
  {
    id: 'sub-service-disposition',
    valueCategoryId: 'cat-service-engineering',
    subtypeKey: 'technical-disposition-speed',
    subtypeName: 'Technical Disposition Speed',
    description: 'Speed of service engineering disposition for field and maintenance issues.',
  },
  {
    id: 'sub-repair-instructions',
    valueCategoryId: 'cat-service-engineering',
    subtypeKey: 'repair-scheme-instruction-support',
    subtypeName: 'Repair Scheme / Repair Instruction Support',
    description: 'Availability and readiness of repair schemes, instructions, and guidance.',
  },
  {
    id: 'sub-service-documentation',
    valueCategoryId: 'cat-service-engineering',
    subtypeKey: 'service-documentation-quality',
    subtypeName: 'Service Documentation Quality',
    description: 'Clarity and usability of service documentation.',
  },
  {
    id: 'sub-field-issue-resolution',
    valueCategoryId: 'cat-service-engineering',
    subtypeKey: 'field-issue-resolution-support',
    subtypeName: 'Field Issue Resolution Support',
    description: 'Service engineering support for field issue resolution.',
  },
  {
    id: 'sub-service-eng-aog',
    valueCategoryId: 'cat-service-engineering',
    subtypeKey: 'aog-urgent-service-engineering-support',
    subtypeName: 'AOG / Urgent Service Engineering Support',
    description: 'Service engineering support for urgent return-to-service needs.',
  },
  {
    id: 'sub-support-response',
    valueCategoryId: 'cat-customer-support',
    subtypeKey: 'response-time-improvement',
    subtypeName: 'Response Time Improvement',
    description: 'Support responsiveness and triage speed for customer-impacting issues.',
  },
  {
    id: 'sub-escalation-reduction',
    valueCategoryId: 'cat-customer-support',
    subtypeKey: 'escalation-reduction',
    subtypeName: 'Escalation Reduction',
    description: 'Reduction of avoidable service escalations.',
  },
  {
    id: 'sub-case-visibility',
    valueCategoryId: 'cat-customer-support',
    subtypeKey: 'case-visibility',
    subtypeName: 'Case Visibility',
    description: 'Visibility into support case blockers, aging, and stalled issues.',
  },
  {
    id: 'sub-workflow',
    valueCategoryId: 'cat-operations',
    subtypeKey: 'workflow-routing',
    subtypeName: 'Workflow Friction Reduction',
    description: 'Workflow routing, triage, and handoff reduction.',
  },
  {
    id: 'sub-data-reliability',
    valueCategoryId: 'cat-data',
    subtypeKey: 'data-reliability',
    subtypeName: 'Information Reliability',
    description: 'API, integration, feed, and data synchronization reliability.',
  },
  {
    id: 'sub-production-flow',
    valueCategoryId: 'cat-mfg-ops',
    subtypeKey: 'production-flow',
    subtypeName: 'Production Flow Improvement',
    description: 'Improved production flow across critical work centers.',
  },
  {
    id: 'sub-schedule-adherence',
    valueCategoryId: 'cat-mfg-ops',
    subtypeKey: 'schedule-adherence',
    subtypeName: 'Schedule Adherence',
    description: 'Improved ability to keep builds on plan.',
  },
  {
    id: 'sub-bottleneck',
    valueCategoryId: 'cat-mfg-ops',
    subtypeKey: 'bottleneck-reduction',
    subtypeName: 'Bottleneck Reduction',
    description: 'Faster identification and prioritization of constrained operations.',
  },
  {
    id: 'sub-wip-control',
    valueCategoryId: 'cat-mfg-ops',
    subtypeKey: 'work-in-progress-control',
    subtypeName: 'Work-in-Progress Control',
    description: 'Better control of stalled or aging WIP.',
  },
  {
    id: 'sub-material-readiness',
    valueCategoryId: 'cat-mfg-ops',
    subtypeKey: 'material-readiness-for-production',
    subtypeName: 'Material Readiness for Production',
    description: 'Material readiness, kitting, and point-of-use availability for planned work.',
  },
  {
    id: 'sub-asset-readiness',
    valueCategoryId: 'cat-mfg-ops',
    subtypeKey: 'tooling-asset-readiness',
    subtypeName: 'Tooling and Asset Readiness',
    description: 'Critical machine, equipment, and asset readiness for production flow.',
  },
  {
    id: 'sub-build-completion',
    valueCategoryId: 'cat-completion',
    subtypeKey: 'build-completion-readiness',
    subtypeName: 'Build Completion Readiness',
    description: 'Faster closure of remaining completion blockers.',
  },
  {
    id: 'sub-inspection-acceptance',
    valueCategoryId: 'cat-completion',
    subtypeKey: 'inspection-acceptance-readiness',
    subtypeName: 'Inspection and Acceptance Readiness',
    description: 'Faster closure of inspection-related blockers.',
  },
  {
    id: 'sub-delivery-commitment',
    valueCategoryId: 'cat-completion',
    subtypeKey: 'delivery-commitment-support',
    subtypeName: 'Delivery Commitment Support',
    description: 'Reduced risk of missing delivery dates due to completion gaps.',
  },
  {
    id: 'sub-completion-rework',
    valueCategoryId: 'cat-completion',
    subtypeKey: 'nonconformance-rework-closure',
    subtypeName: 'Nonconformance / Rework Closure',
    description: 'Reduced completion delay caused by open rework actions.',
  },
  {
    id: 'sub-yield-rework',
    valueCategoryId: 'cat-engineering',
    subtypeKey: 'yield-rework-improvement-support',
    subtypeName: 'Yield and Rework Improvement Support',
    description: 'Stronger support for first-pass success in production.',
  },
  {
    id: 'sub-visibility',
    valueCategoryId: 'cat-visibility',
    subtypeKey: 'issue-visibility',
    subtypeName: 'Faster Issue Identification',
    description: 'Dashboard, reporting, monitoring, and visibility.',
  },
  {
    id: 'sub-inventory-cost',
    valueCategoryId: 'cat-cost',
    subtypeKey: 'inventory-cost-optimization',
    subtypeName: 'Inventory Cost Optimization',
    description: 'Working-capital exposure from blocked, aged, or excess inventory.',
  },
];

const kpis: Kpi[] = [
  {
    id: 'kpi-shortage-warning',
    kpiKey: 'shortage-warning',
    kpiName: 'Shortage Advance Warning Days',
    description: 'Days of warning before material shortages block planned work.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-supplier-otd',
    kpiKey: 'supplier-on-time-delivery',
    kpiName: 'Supplier On-Time Delivery',
    description: 'Timeliness of critical supplier commitments.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: '% on time',
  },
  {
    id: 'kpi-supplier-lead-time',
    kpiKey: 'supplier-lead-time',
    kpiName: 'Supplier Lead Time',
    description: 'Elapsed time for supplier delivery commitments.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-past-due-po',
    kpiKey: 'past-due-po-lines',
    kpiName: 'Past-Due PO Lines',
    description: 'Count of past-due purchase order lines.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: 'count',
  },
  {
    id: 'kpi-po-confirmation',
    kpiKey: 'po-confirmation-cycle-time',
    kpiName: 'PO Confirmation Cycle Time',
    description: 'Elapsed time from purchase order issue to supplier confirmation.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-asn-accuracy',
    kpiKey: 'asn-accuracy',
    kpiName: 'ASN Accuracy',
    description: 'Accuracy of advance shipping notice data.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: '% accurate',
  },
  {
    id: 'kpi-supplier-slip-warning',
    kpiKey: 'supplier-slip-warning-days',
    kpiName: 'Supplier Slip Warning Days',
    description: 'Average warning days before supplier slips affect committed work.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-stockout-rate',
    kpiKey: 'stockout-rate',
    kpiName: 'Stockout Rate',
    description: 'Frequency of critical part stockout events.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: '% stockout',
  },
  {
    id: 'kpi-inventory-turns',
    kpiKey: 'inventory-turns',
    kpiName: 'Inventory Turns',
    description: 'Rate at which inventory is used and replenished.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: 'turns',
  },
  {
    id: 'kpi-expedite-rate',
    kpiKey: 'expedite-rate',
    kpiName: 'Expedite Rate',
    description: 'Frequency of urgent material expediting activity.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: 'expedites',
  },
  {
    id: 'kpi-material-readiness',
    kpiKey: 'material-readiness-rate',
    kpiName: 'Material Readiness Rate',
    description: 'Share of planned work with required material ready.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: '% ready',
  },
  {
    id: 'kpi-material-availability-start',
    kpiKey: 'material-availability-start',
    kpiName: 'Material Availability at Start of Work',
    description: 'Share of jobs starting with required materials staged and ready.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: '% ready',
  },
  {
    id: 'kpi-inventory-accuracy',
    kpiKey: 'inventory-accuracy',
    kpiName: 'Inventory Accuracy',
    description: 'Accuracy of inventory records against physical or cycle count truth.',
    businessAreaId: 'ba-supply',
    unitOfMeasure: '% accurate',
  },
  {
    id: 'kpi-engineering-response',
    kpiKey: 'engineering-response',
    kpiName: 'Engineering Response Cycle Time',
    description: 'Elapsed time for engineering response to production blockers.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-production-engineering-response',
    kpiKey: 'production-engineering-response',
    kpiName: 'Engineering Response Time to Production Issues',
    description: 'Elapsed time for manufacturing engineering to respond to production blockers.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-technical-disposition',
    kpiKey: 'technical-disposition-turnaround',
    kpiName: 'Technical Disposition Turnaround Time',
    description: 'Elapsed time to provide approved engineering disposition.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-work-instruction',
    kpiKey: 'work-instruction-usability',
    kpiName: 'Work Instruction Accuracy / Usability',
    description: 'Quality and usability of work instructions at the point of execution.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: '% usable',
  },
  {
    id: 'kpi-routing-accuracy',
    kpiKey: 'routing-accuracy',
    kpiName: 'Routing Accuracy',
    description: 'Reliability of routings against actual production needs.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: '% accurate',
  },
  {
    id: 'kpi-tooling-availability',
    kpiKey: 'tooling-availability',
    kpiName: 'Tooling Availability',
    description: 'Availability of required tooling and equipment for planned production.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: '% available',
  },
  {
    id: 'kpi-change-incorporation',
    kpiKey: 'manufacturing-change-incorporation',
    kpiName: 'Manufacturing Change Incorporation Time',
    description: 'Elapsed time to incorporate manufacturing engineering changes.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-process-yield',
    kpiKey: 'process-yield',
    kpiName: 'Process Yield',
    description: 'Yield produced by manufacturing processes.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: '%',
  },
  {
    id: 'kpi-standard-work-adoption',
    kpiKey: 'standard-work-adoption',
    kpiName: 'Standard Work Adoption Rate',
    description: 'Adoption of standard work across teams, cells, or sites.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: '% adoption',
  },
  {
    id: 'kpi-nonconformance',
    kpiKey: 'nonconformance-closure',
    kpiName: 'Nonconformance Closure Time',
    description: 'Elapsed time to close quality nonconformance and rework items.',
    businessAreaId: 'ba-quality',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-aog-response',
    kpiKey: 'aog-response',
    kpiName: 'AOG Engineering Response Time',
    description: 'Elapsed time to provide engineering support for AOG events.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-aog-duration',
    kpiKey: 'aog-duration',
    kpiName: 'AOG Duration',
    description: 'Elapsed aircraft-on-ground downtime for urgent support cases.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-aircraft-turnaround',
    kpiKey: 'aircraft-turnaround-time',
    kpiName: 'Aircraft Turnaround Time',
    description: 'Elapsed turnaround time for aircraft service and recovery work.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-maintenance-cycle',
    kpiKey: 'maintenance-cycle-time',
    kpiName: 'Maintenance Cycle Time',
    description: 'Elapsed maintenance cycle time from work start to completion.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-service-readiness',
    kpiKey: 'service-readiness-rate',
    kpiName: 'Service Readiness Rate',
    description: 'Share of service events with parts, instructions, and support ready before need.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: '% ready',
  },
  {
    id: 'kpi-return-to-service',
    kpiKey: 'return-to-service-time',
    kpiName: 'Return-to-Service Time',
    description: 'Elapsed time to return aircraft or serviced assets to operation.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-field-issue-resolution',
    kpiKey: 'field-issue-resolution-time',
    kpiName: 'Field Issue Resolution Time',
    description: 'Elapsed time to resolve field support and service engineering issues.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-repair-instruction-turnaround',
    kpiKey: 'repair-instruction-turnaround',
    kpiName: 'Repair Instruction Turnaround Time',
    description: 'Elapsed time to provide approved repair instructions or schemes.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-service-documentation',
    kpiKey: 'service-documentation-accuracy',
    kpiName: 'Service Documentation Accuracy',
    description: 'Accuracy and usability of field-facing service documentation.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: '% accurate',
  },
  {
    id: 'kpi-spare-parts-availability',
    kpiKey: 'spare-parts-availability',
    kpiName: 'Spare Parts Availability',
    description: 'Availability of critical spare parts for committed service demand.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: '% available',
  },
  {
    id: 'kpi-service-parts-fill',
    kpiKey: 'service-parts-fill-rate',
    kpiName: 'Service Parts Fill Rate',
    description: 'Share of service demand filled from available service parts inventory.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: '% filled',
  },
  {
    id: 'kpi-average-response',
    kpiKey: 'average-response-time',
    kpiName: 'Average Response Time',
    description: 'Elapsed response time for incoming support issues.',
    businessAreaId: 'ba-support',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-escalation-rate',
    kpiKey: 'escalation-rate',
    kpiName: 'Escalation Rate',
    description: 'Share of support cases requiring escalation.',
    businessAreaId: 'ba-support',
    unitOfMeasure: '% escalated',
  },
  {
    id: 'kpi-case-aging',
    kpiKey: 'case-aging',
    kpiName: 'Case Aging',
    description: 'Age of open customer and field support cases.',
    businessAreaId: 'ba-support',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-inventory',
    kpiKey: 'stockout-risk',
    kpiName: 'Service Parts Stockout Risk',
    description: 'Risk of service-impacting spare-parts stockout.',
    businessAreaId: 'ba-mro',
    unitOfMeasure: 'count',
  },
  {
    id: 'kpi-throughput',
    kpiKey: 'throughput',
    kpiName: 'Throughput',
    description: 'Volume of completed production work through constrained steps.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: 'count',
  },
  {
    id: 'kpi-schedule-adherence',
    kpiKey: 'schedule-adherence',
    kpiName: 'Schedule Adherence',
    description: 'Reliability of execution against the production schedule.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: '% on schedule',
  },
  {
    id: 'kpi-wip-aging',
    kpiKey: 'wip-aging',
    kpiName: 'Work-in-Progress Aging',
    description: 'Age of in-process work before completion or movement.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-queue-time',
    kpiKey: 'queue-time-between-operations',
    kpiName: 'Queue Time Between Operations',
    description: 'Elapsed wait time between production operations.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-build-completion',
    kpiKey: 'build-completion-on-time',
    kpiName: 'Build Completion On Time',
    description: 'Reliability of final build completion against commitment.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: '% on time',
  },
  {
    id: 'kpi-final-acceptance',
    kpiKey: 'final-acceptance-cycle-time',
    kpiName: 'Final Acceptance Cycle Time',
    description: 'Elapsed time through final inspection and acceptance activities.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-rework-closure',
    kpiKey: 'rework-closure-time',
    kpiName: 'Rework Closure Time',
    description: 'Elapsed time to close rework actions.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: 'days',
  },
  {
    id: 'kpi-first-pass-yield',
    kpiKey: 'first-pass-yield',
    kpiName: 'First Pass Yield',
    description: 'Share of work completed without rework.',
    businessAreaId: 'ba-eng',
    unitOfMeasure: '%',
  },
  {
    id: 'kpi-rework-rate',
    kpiKey: 'rework-rate',
    kpiName: 'Rework Rate',
    description: 'Share of work requiring rework after initial execution.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: '% rework',
  },
  {
    id: 'kpi-downtime',
    kpiKey: 'downtime',
    kpiName: 'Downtime',
    description: 'Machine or equipment downtime affecting production capacity.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: 'hours',
  },
  {
    id: 'kpi-oee',
    kpiKey: 'oee',
    kpiName: 'OEE',
    description: 'Overall equipment effectiveness for critical production assets.',
    businessAreaId: 'ba-mfg',
    unitOfMeasure: '% effective',
  },
  {
    id: 'kpi-working-capital-released',
    kpiKey: 'working-capital-released',
    kpiName: 'Working Capital Released',
    description: 'Finance-owned view of capital released from inventory or buffer actions.',
    businessAreaId: 'ba-finance',
    unitOfMeasure: 'source-owned',
  },
  {
    id: 'kpi-mrb-inventory-reduction',
    kpiKey: 'mrb-inventory-reduction',
    kpiName: 'MRB Inventory Reduction',
    description: 'Reduction in material held in MRB status after disposition action.',
    businessAreaId: 'ba-quality',
    unitOfMeasure: 'source-owned',
  },
  {
    id: 'kpi-mrb-disposition-cycle',
    kpiKey: 'mrb-disposition-cycle-time',
    kpiName: 'MRB Disposition Cycle Time',
    description: 'Elapsed time from MRB identification to disposition.',
    businessAreaId: 'ba-quality',
    unitOfMeasure: 'days',
  },
];

function suggest(roughText: string, overrides = {}) {
  return generateRulesFirstValueSuggestions({
    roughText,
    programName: 'Material Readiness and Supply Constraints',
    programBusinessAreaName: 'Supply Chain',
    initiativeTitle: 'Supplier constraint visibility',
    initiativeDescription: 'Improve shortage warning before production start.',
    categories,
    subTypes,
    kpis,
    ...overrides,
  })[0];
}

function suggestManufacturing(roughText: string, overrides = {}) {
  return suggest(roughText, {
    programName: 'Production Completion Readiness',
    programBusinessAreaName: 'Manufacturing Operations',
    initiativeTitle: 'Final assembly completion readiness',
    initiativeDescription:
      'Improve shop-floor flow, completion visibility, and recovery action before delivery commitments are affected.',
    ...overrides,
  });
}

function suggestManufacturingEngineering(roughText: string, overrides = {}) {
  return suggest(roughText, {
    programName: 'Manufacturing Engineering Response',
    programBusinessAreaName: 'Manufacturing Engineering',
    initiativeTitle: 'Production support response and producibility',
    initiativeDescription:
      'Improve engineering response, production readiness, work instruction clarity, and recurring blocker prevention.',
    ...overrides,
  });
}

function suggestServiceSupport(roughText: string, overrides = {}) {
  return suggest(roughText, {
    programName: 'MRO and AOG Service Readiness',
    programBusinessAreaName: 'Customer Support / MRO',
    initiativeTitle: 'AOG response and service recovery readiness',
    initiativeDescription:
      'Improve urgent technical response, service recovery, spares readiness, and customer support confidence.',
    ...overrides,
  });
}

function suggestSupplyChain(roughText: string, overrides = {}) {
  return suggest(roughText, {
    programName: 'Material Readiness and Supply Constraints',
    programBusinessAreaName: 'Supply Chain',
    initiativeTitle: 'Supplier constraint and inventory recovery readiness',
    initiativeDescription:
      'Improve shortage visibility, supplier recovery decisions, inventory confidence, and production material readiness.',
    ...overrides,
  });
}

function suggestNeutral(roughText: string, overrides = {}) {
  return generateRulesFirstValueSuggestions({
    roughText,
    categories,
    subTypes,
    kpis,
    ...overrides,
  })[0];
}

const technicalOutputTitlePattern =
  /\b(implemented|completed|migrated|built|created|added|deployed)\b.{0,50}\b(dashboard|integration|database|api|report|screen|system|workflow|queue|feed|view|page)\b/i;

describe('rules-first value suggestions', () => {
  it('detects all supported technical-input pattern families', () => {
    const patterns = detectValueSuggestionPatterns({
      roughText:
        'Dashboard reporting, API data sync, workflow automation, alerts, scheduling, supplier delay supplier performance supplier quality lead time, material constraint shortage part availability, late PO purchase order buyer expedite recovery date, inventory warehouse on-hand dock stock, kitting receiving dock staged material, demand signal allocation safety stock replenishment, spare parts stockout support inventory, working capital blocked inventory aged MRB, shop floor MES traveler production order, completion blockers, bottleneck constraints, machine capacity downtime OEE, schedule recovery, WIP visibility, first-pass yield, MRB aging nonconformance disposition aging, MRB engineering disposition, work instructions, drawing clarification, tooling fixture readiness, producibility process change, AOG aircraft on ground service bulletin field issue maintenance delay MRO repair turnaround spare part service engineering customer support field escalation technical response troubleshooting maintenance planning product support depot fleet readiness return to service, certification package FAA conformity airworthiness release, quality nonconformance, supplier shortages, spares inventory, MRO field service, and engineering response.',
    }).map((pattern) => pattern.key);

    expect(patterns).toEqual(
      expect.arrayContaining([
        'dashboard_visibility',
        'integration_data_sync',
        'automation_workflow',
        'alerts_monitoring',
        'scheduling_planning',
        'supplier_delay_visibility',
        'material_constraint_readiness',
        'purchase_order_recovery',
        'inventory_confidence',
        'kitting_receiving_readiness',
        'demand_allocation_planning',
        'supply_spares_availability',
        'working_capital_blocked_inventory',
        'shop_floor_execution',
        'production_completion_readiness',
        'production_bottleneck',
        'machine_capacity_downtime',
        'production_schedule_recovery',
        'wip_visibility',
        'yield_rework_improvement',
        'mrb_nonconformance_aging',
        'certification_conformity_readiness',
        'engineering_disposition',
        'work_instruction_readiness',
        'routing_planning_quality',
        'tooling_fixture_readiness',
        'producibility_process_change',
        'service_aog_response',
        'service_repair_guidance',
        'service_engineering_resolution',
        'mro_maintenance_turnaround',
        'service_spares_availability',
        'customer_support_confidence',
        'quality_nonconformance',
        'supplier_material_shortage',
        'inventory_spares',
        'field_service_mro',
        'engineering_response',
      ]),
    );
  });

  it('translates dashboard and supplier-shortage wording into business-value language', () => {
    const suggestion = suggest(
      'Implemented dashboard and supplier feed integration for planners to track late parts and shortages.',
    );

    expect(suggestion.suggestedTitle).toBe('Supplier shortage risk surfaced before line impact');
    expect(suggestion.suggestedOutcomeStatement).toContain('supplier slips');
    expect(suggestion.suggestedValueCategory.categoryName).toBe('Supply Chain Performance');
    expect(suggestion.suggestedValueSubType?.subtypeName).toBe('Supplier Visibility');
    expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(
      'Shortage Advance Warning Days',
    );
    expect(suggestion.suggestedTitle).not.toMatch(/implemented|dashboard|integration/i);
  });

  it.each([
    [
      'API integration and data sync for MES and ERP status handoffs.',
      'Improved coordination through more reliable operational data',
      'Data Quality and Information Reliability',
    ],
    [
      'Automated workflow routing and triage for open completion blockers.',
      'Reduced delay caused by open completion blockers',
      'Production Completion and Delivery Readiness',
    ],
    [
      'Alerts and monitoring for exception signals when work release risk rises.',
      'Faster detection of operational risk signals',
      'Visibility and Traceability',
    ],
    [
      'Scheduling and planning view for capacity and work release readiness.',
      'Faster planning response to schedule risk',
      'Operational Efficiency',
    ],
    [
      'Quality defect nonconformance queue for inspection holds and rework closure.',
      'Faster closure of quality blockers and nonconformance',
      'Production Completion and Delivery Readiness',
    ],
    [
      'Inventory and spare parts replenishment view for service stockout risk.',
      'Improved spares availability and inventory confidence',
      'Inventory and Spare Parts Optimization',
    ],
    [
      'Field service MRO AOG repair workflow for return-to-service blockers.',
      'Faster service response for field and MRO issues',
      'Field Service and MRO Support',
    ],
    [
      'Engineering response queue for shop-floor routing and production issues.',
      'Faster engineering response to production issues',
      'Manufacturing Engineering Effectiveness',
    ],
  ])('translates %s', (roughText, expectedTitle, expectedCategory) => {
    const suggestion = suggest(roughText);

    expect(suggestion.suggestedTitle).toBe(expectedTitle);
    expect(suggestion.suggestedValueCategory.categoryName).toBe(expectedCategory);
    expect(suggestion.suggestedTitle).not.toMatch(/implemented|api|dashboard|sync|queue/i);
  });

  it('keeps vague implementation language conservative and free of ROI claims', () => {
    const suggestion = suggest('Completed system migration and database cutover for the team.');

    expect(suggestion.confidence).toBe('low');
    expect(suggestion.suggestedTitle).not.toMatch(technicalOutputTitlePattern);
    expect(JSON.stringify(suggestion)).not.toMatch(/roi|return on investment|\\$[0-9]|[+-]\\d+%/i);
  });

  it.each([
    [
      'Implemented completion dashboard for open quality items, inspection holds, and document gaps.',
      'Reduced delay caused by open completion blockers',
      'Production Completion and Delivery Readiness',
      'Build Completion Readiness',
      'Build Completion On Time',
    ],
    [
      'Completed supplier portal integration for supplier delays, part shortages, and ASN misses.',
      'Supplier shortage risk surfaced before line impact',
      'Supply Chain Performance',
      'Supplier Visibility',
      'Supplier On-Time Delivery',
    ],
    [
      'Built MES screen for material readiness, missing parts, and ready-to-build gaps.',
      'Reduced schedule risk from material constraints',
      'Manufacturing Operations Execution',
      'Material Readiness for Production',
      'Material Readiness Rate',
    ],
    [
      'Created engineering response queue for production issues and shop-floor blockers.',
      'Faster engineering response to production issues',
      'Manufacturing Engineering Effectiveness',
      'Engineering Response to Production Issues',
      'Engineering Response Time to Production Issues',
    ],
    [
      'Deployed AOG workflow for grounded aircraft return to service and urgent technical support.',
      'Faster AOG response and return-to-service support',
      'Field Service and MRO Support',
      'Aircraft-on-Ground Response Support',
      'AOG Duration',
    ],
    [
      'Added inventory report for spares availability, service parts fill, and stockout risk.',
      'Improved spare-parts availability for recovery needs',
      'Inventory and Spare Parts Optimization',
      'Spare Parts Availability',
      'Spare Parts Availability',
    ],
    [
      'Migrated warehouse database for inventory accuracy and on-hand confidence.',
      'Better inventory confidence for recovery decisions',
      'Inventory and Spare Parts Optimization',
      'Inventory Visibility',
      'Inventory Accuracy',
    ],
    [
      'Implemented MRB dashboard for aged nonconformance disposition and quality blockers.',
      'Reduced MRB aging and disposition delay',
      'Production Completion and Delivery Readiness',
      'Nonconformance / Rework Closure',
      'MRB Disposition Cycle Time',
    ],
    [
      'Completed BFE status tracker for missing BFE, inspection holds, and release readiness.',
      'BFE quality blockers surfaced before release risk',
      'Production Completion and Delivery Readiness',
      'Nonconformance / Rework Closure',
      'Rework Closure Time',
    ],
    [
      'Built service engineering integration for warranty issue technical response and operator support.',
      'Faster technical support resolution for field issues',
      'Service Engineering Effectiveness',
      'Field Issue Resolution Support',
      'Field Issue Resolution Time',
    ],
  ])(
    'translates rough technical input into concise manufacturing value: %s',
    (roughText, expectedTitle, expectedCategory, expectedSubtype, expectedKpi) => {
      const suggestion = suggestNeutral(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedValueCategory.categoryName).toBe(expectedCategory);
      expect(suggestion.suggestedValueSubType?.subtypeName).toBe(expectedSubtype);
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(expectedKpi);
      expect(suggestion.suggestedTitle).not.toMatch(technicalOutputTitlePattern);
      expect(suggestion.suggestedOutcomeStatement).not.toMatch(
        /^(implemented|completed|migrated|built|created|added|deployed)\b/i,
      );
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );

  it.each([
    [
      'Implemented dashboard',
      'Operational blockers surfaced before schedule risk',
      'visibility language',
    ],
    [
      'Completed integration',
      'Improved coordination through more reliable operational data',
      'operational data language',
    ],
    [
      'Migrated database',
      'Improved coordination through more reliable operational data',
      'operational data language',
    ],
    [
      'Built API',
      'Improved coordination through more reliable operational data',
      'operational data language',
    ],
    ['Created report', 'Operational blockers surfaced before schedule risk', 'visibility language'],
    ['Added screen', 'Operational blockers surfaced before schedule risk', 'visibility language'],
  ])(
    'keeps technical milestone phrasing out of primary suggestions: %s',
    (roughText, expectedTitle, expectedRationale) => {
      const suggestion = suggestNeutral(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedTitle).not.toMatch(technicalOutputTitlePattern);
      expect(suggestion.suggestedOutcomeStatement).not.toMatch(
        /^(implemented|completed|migrated|built|created|added|deployed)\b/i,
      );
      expect(suggestion.explanation).toContain(`Suggested from ${expectedRationale}`);
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );

  it.each([
    [
      'Completed system migration and database cutover for the team.',
      'Clearer operating signal for operational data readiness',
    ],
    ['Finished cleanup for waiting between teams.', 'Reduced delay caused by operational handoffs'],
    ['Completed cleanup for response to customer questions.', 'Faster response to service issues'],
  ])(
    'keeps low-confidence fallback suggestions business-facing: %s',
    (roughText, expectedTitle) => {
      const suggestion = suggestNeutral(roughText);

      expect(suggestion.confidence).toBe('low');
      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedTitle).toMatch(
        /^(Clearer operating signal|Reduced delay|Faster response)/,
      );
      expect(suggestion.suggestedTitle).not.toMatch(technicalOutputTitlePattern);
      expect(suggestion.suggestedOutcomeStatement).toMatch(
        /clearer information|reducing avoidable waiting|respond/i,
      );
    },
  );

  it('explains suggestion rationale in contributor-friendly language', () => {
    expect(
      suggestSupplyChain('Supplier shortage risk for constrained material.').explanation,
    ).toContain('Suggested from shortage language');
    expect(
      suggestManufacturing('Completion blocker view for line clearance.').explanation,
    ).toContain('Suggested from production blocker language');
    expect(suggestServiceSupport('AOG technical response for field issues.').explanation).toContain(
      'Suggested from service response language',
    );
  });

  it.each([
    [
      'Production completion blocker dashboard for inspection holds and document gaps.',
      'Reduced delay caused by open completion blockers',
      'Production Completion and Delivery Readiness',
      'Build Completion Readiness',
      'Build Completion On Time',
      /completion owners can close blockers/i,
    ],
    [
      'Built conformity package tracker for FAA certification and airworthiness release blockers.',
      'Certification readiness surfaced before release risk',
      'Production Completion and Delivery Readiness',
      'Inspection and Acceptance Readiness',
      'Final Acceptance Cycle Time',
      /certification blockers before final acceptance/i,
    ],
    [
      'Supplier shortage visibility feed for constrained parts and shortage warning signals.',
      'Supplier shortage risk surfaced before line impact',
      'Supply Chain Performance',
      'Supplier Visibility',
      'Shortage Advance Warning Days',
      /shortage risk before it disrupts committed work/i,
    ],
    [
      'Material readiness screen for ready-to-build gaps and missing point-of-use material.',
      'Reduced schedule risk from material constraints',
      'Manufacturing Operations Execution',
      'Material Readiness for Production',
      'Material Readiness Rate',
      /material readiness before work is released/i,
    ],
    [
      'MRB aging tracker for aged nonconformance disposition and oldest NCR blockers.',
      'Reduced MRB aging and disposition delay',
      'Production Completion and Delivery Readiness',
      'Nonconformance / Rework Closure',
      'MRB Disposition Cycle Time',
      /aging defects and rework/i,
    ],
    [
      'Manufacturing engineering response queue for shop-floor production issues.',
      'Faster engineering response to production issues',
      'Manufacturing Engineering Effectiveness',
      'Engineering Response to Production Issues',
      'Engineering Response Time to Production Issues',
      /reduce waiting time on production blockers/i,
    ],
    [
      'AOG recovery workflow for return-to-service blockers and grounded aircraft technical support.',
      'Faster AOG response and return-to-service support',
      'Field Service and MRO Support',
      'Aircraft-on-Ground Response Support',
      'AOG Duration',
      /shorten recovery decisions/i,
    ],
    [
      'Spare parts availability report for service parts fill and support inventory stockout risk.',
      'Improved spare-parts availability for recovery needs',
      'Inventory and Spare Parts Optimization',
      'Spare Parts Availability',
      'Spare Parts Availability',
      /scarce parts where recovery needs are highest/i,
    ],
    [
      'Field escalation aging queue for product support service recovery cases.',
      'Reduced field escalation aging during service recovery',
      'Customer Support Effectiveness',
      'Response Time Improvement',
      'Case Aging',
      /reduce case aging/i,
    ],
    [
      'Machine capacity and downtime dashboard for OEE and predictive maintenance alerts.',
      'Machine capacity risk surfaced before downtime impact',
      'Manufacturing Operations Execution',
      'Tooling and Asset Readiness',
      'Downtime',
      /constrained assets interrupt production flow/i,
    ],
    [
      'Working capital report for blocked inventory, aged MRB, and excess buffer exposure.',
      'Blocked inventory exposure surfaced before capital review',
      'Cost Optimization',
      'Inventory Cost Optimization',
      'Working Capital Released',
      /without claiming validated savings/i,
    ],
    [
      'Customer support turnaround view for support cases and ownership handoffs.',
      'Faster customer support turnaround',
      'Customer Support Effectiveness',
      'Response Time Improvement',
      'Average Response Time',
      /restore customer confidence|reduce case aging|service recovery/i,
    ],
  ])(
    'produces aerospace-specific executive suggestion output for %s',
    (roughText, expectedTitle, expectedCategory, expectedSubtype, expectedKpi, whyItMatters) => {
      const suggestion = suggestNeutral(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedOutcomeStatement).toMatch(
        /can\b.*\b(see|identify|connect|coordinate|get|triage|respond|confirm|focus|route|act)/i,
      );
      expect(suggestion.suggestedValueCategory.categoryName).toBe(expectedCategory);
      expect(suggestion.suggestedValueSubType?.subtypeName).toBe(expectedSubtype);
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(expectedKpi);
      expect(suggestion.explanation).toContain('Why it matters:');
      expect(suggestion.explanation).toMatch(whyItMatters);
      expect(suggestion.suggestedTitle).not.toMatch(technicalOutputTitlePattern);
      expect(suggestion.suggestedOutcomeStatement).not.toMatch(
        /implemented dashboard|completed integration|improved tracking/i,
      );
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );

  it.each([
    [
      'Supplier delay and supplier performance risk for late inbound material.',
      'Supplier shortage risk surfaced before line impact',
      'Supply Chain Performance',
      'Supplier Visibility',
      'Supplier On-Time Delivery',
    ],
    [
      'Supplier quality and ASN accuracy issues are hiding inbound material risk.',
      'Supplier shortage risk surfaced before line impact',
      'Supply Chain Performance',
      'Supplier Visibility',
      'ASN Accuracy',
    ],
    [
      'Material constraint and part availability gaps are creating schedule risk before production start.',
      'Reduced schedule risk from material constraints',
      'Manufacturing Operations Execution',
      'Material Readiness for Production',
      'Material Readiness Rate',
    ],
    [
      'Late PO lines and purchase order confirmation gaps need buyer recovery action.',
      'Faster shortage recovery from supplier commitment gaps',
      'Supply Chain Performance',
      'Vendor Coordination',
      'Past-Due PO Lines',
    ],
    [
      'Buyer expedite workflow for supplier promises and recovery dates.',
      'Faster shortage recovery from supplier commitment gaps',
      'Supply Chain Performance',
      'Vendor Coordination',
      'Expedite Rate',
    ],
    [
      'Warehouse inventory accuracy and on-hand confidence for constrained parts.',
      'Better inventory confidence for recovery decisions',
      'Inventory and Spare Parts Optimization',
      'Inventory Visibility',
      'Inventory Accuracy',
    ],
    [
      'Safety stock and demand signal planning for constrained part allocation.',
      'Improved replenishment planning for constrained demand',
      'Inventory and Spare Parts Optimization',
      'Forecasting and Replenishment',
      'Inventory Turns',
    ],
    [
      'Kitting and parts staged readiness before point-of-use production release.',
      'More reliable production readiness from material kitting',
      'Manufacturing Operations Execution',
      'Material Readiness for Production',
      'Material Readiness Rate',
    ],
    [
      'Receiving dock delays and dock-to-stock status for inbound material.',
      'More reliable production readiness from material kitting',
      'Manufacturing Operations Execution',
      'Material Readiness for Production',
      'Material Readiness Rate',
    ],
    [
      'Spare parts availability and service parts stockout risk for support inventory.',
      'Improved spare-parts availability for recovery needs',
      'Inventory and Spare Parts Optimization',
      'Spare Parts Availability',
      'Spare Parts Availability',
    ],
  ])(
    'translates supply chain and inventory input: %s',
    (roughText, expectedTitle, expectedCategory, expectedSubtype, expectedKpi) => {
      const suggestion = suggestSupplyChain(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedOutcomeStatement).toMatch(
        /shortage|schedule|material|inventory|spare|recovery|readiness|supplier|production|stockout/i,
      );
      expect(suggestion.suggestedValueCategory.categoryName).toBe(expectedCategory);
      expect(suggestion.suggestedValueSubType?.subtypeName).toBe(expectedSubtype);
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(expectedKpi);
      expect(suggestion.suggestedTitle).not.toMatch(
        /implemented|dashboard|workflow|late po|purchase order|buyer|dock|warehouse|asn|expedite/i,
      );
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );

  it.each([
    [
      'Shop floor dispatch for production orders and travelers in MES.',
      'Improved production flow across shop-floor work',
      'Manufacturing Operations Execution',
      'Production Flow Improvement',
      'Throughput',
    ],
    [
      'MES WIP visibility for aging production orders across work centers.',
      'Blocked in-process production work surfaced before schedule risk',
      'Manufacturing Operations Execution',
      'Work-in-Progress Control',
      'Work-in-Progress Aging',
    ],
    [
      'Completion blocker view for open items, line clearance, and final acceptance.',
      'Reduced delay caused by open completion blockers',
      'Production Completion and Delivery Readiness',
      'Build Completion Readiness',
      'Build Completion On Time',
    ],
    [
      'Late operation schedule recovery dispatch for work release risk.',
      'Stronger schedule recovery for late production work',
      'Manufacturing Operations Execution',
      'Schedule Adherence',
      'Schedule Adherence',
    ],
    [
      'Constraint bottleneck at a critical work center causing takt misses.',
      'Reduced delay through clearer production constraints',
      'Manufacturing Operations Execution',
      'Bottleneck Reduction',
      'Throughput',
    ],
    [
      'Traveler status and production order handoff visibility between work centers.',
      'Improved production flow across shop-floor work',
      'Manufacturing Operations Execution',
      'Production Flow Improvement',
      'Throughput',
    ],
    [
      'Nonconformance and rework closure for inspection holds before final completion.',
      'Faster closure of quality blockers and nonconformance',
      'Production Completion and Delivery Readiness',
      'Nonconformance / Rework Closure',
      'Rework Closure Time',
    ],
    [
      'First-pass yield and repeat rework drivers for composite assembly.',
      'Better first-pass success and rework visibility',
      'Manufacturing Engineering Effectiveness',
      'Yield and Rework Improvement Support',
      'First Pass Yield',
    ],
    [
      'Production readiness view for line clearance and late completion blockers.',
      'Reduced delay caused by open completion blockers',
      'Production Completion and Delivery Readiness',
      'Build Completion Readiness',
      'Build Completion On Time',
    ],
    [
      'Takt and queue time view for constrained work centers.',
      'Reduced delay through clearer production constraints',
      'Manufacturing Operations Execution',
      'Bottleneck Reduction',
      'Queue Time Between Operations',
    ],
  ])(
    'translates manufacturing operations input: %s',
    (roughText, expectedTitle, expectedCategory, expectedSubtype, expectedKpi) => {
      const suggestion = suggestManufacturing(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedOutcomeStatement).toMatch(
        /schedule|flow|blocker|delay|completion|throughput|first-pass|rework/i,
      );
      expect(suggestion.suggestedValueCategory.categoryName).toBe(expectedCategory);
      expect(suggestion.suggestedValueSubType?.subtypeName).toBe(expectedSubtype);
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(expectedKpi);
      expect(suggestion.suggestedTitle).not.toMatch(
        /implemented|dashboard|mes|traveler|production order|api|sync|workflow/i,
      );
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );

  it.each([
    [
      'Engineering disposition queue for MRB items blocking production.',
      'Reduced waiting time for engineering dispositions',
      'Engineering Response to Production Issues',
      'Technical Disposition Turnaround Time',
    ],
    [
      'Deviation and waiver decisions need faster engineering disposition for NC closure.',
      'Reduced waiting time for engineering dispositions',
      'Engineering Response to Production Issues',
      'Technical Disposition Turnaround Time',
    ],
    [
      'Build break production support needs faster engineering response.',
      'Faster engineering response to build breaks',
      'Engineering Response to Production Issues',
      'Engineering Response Time to Production Issues',
    ],
    [
      'Drawing clarification and routing update for a recurring planning issue.',
      'Clearer routing guidance for production work',
      'Process Definition and Routing Quality',
      'Routing Accuracy',
    ],
    [
      'Work instruction updates for operator build sequence confusion.',
      'Clearer work instructions for build execution',
      'Work Instruction Quality',
      'Work Instruction Accuracy / Usability',
    ],
    [
      'Tooling issue and fixture readiness gaps are delaying the next build.',
      'Improved tooling and fixture readiness for builds',
      'Tooling, Fixture, and Method Readiness',
      'Tooling Availability',
    ],
    [
      'Fixture method readiness support for late production start.',
      'Improved tooling and fixture readiness for builds',
      'Tooling, Fixture, and Method Readiness',
      'Tooling Availability',
    ],
    [
      'Producibility review and design-for-manufacturing changes for recurring blockers.',
      'Improved producibility for build execution',
      'Process Optimization',
      'Process Yield',
    ],
    [
      'Manufacturing plan update and process change to prevent repeat build blockers.',
      'Improved producibility for build execution',
      'Process Optimization',
      'Manufacturing Change Incorporation Time',
    ],
    [
      'Routing ambiguity in the manufacturing plan is creating repeated shop-floor questions.',
      'Clearer routing guidance for production work',
      'Process Definition and Routing Quality',
      'Routing Accuracy',
    ],
  ])(
    'translates manufacturing engineering input: %s',
    (roughText, expectedTitle, expectedSubtype, expectedKpi) => {
      const suggestion = suggestManufacturingEngineering(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedOutcomeStatement).toMatch(
        /engineering|waiting|readiness|clearer|recurring|producibility|build|blocker/i,
      );
      expect(suggestion.suggestedValueCategory.categoryName).toBe(
        'Manufacturing Engineering Effectiveness',
      );
      expect(suggestion.suggestedValueSubType?.subtypeName).toBe(expectedSubtype);
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(expectedKpi);
      expect(suggestion.suggestedTitle).not.toMatch(
        /implemented|mrb|nc\b|deviation|waiver|drawing|routing update|planning issue|tooling issue|fixture issue|dfm|design-for-manufacturing|process change/i,
      );
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );

  it.each([
    [
      'AOG aircraft on ground event needs faster return to service technical support.',
      'Faster AOG response and return-to-service support',
      'Field Service and MRO Support',
      'Aircraft-on-Ground Response Support',
      'AOG Duration',
    ],
    [
      'Aircraft on ground field recovery for fleet readiness and return to service blockers.',
      'Faster AOG response and return-to-service support',
      'Field Service and MRO Support',
      'Aircraft-on-Ground Response Support',
      'AOG Duration',
    ],
    [
      'Fleet readiness support for return to service maintenance events.',
      'Improved fleet readiness for return to service',
      'Field Service and MRO Support',
      'Aircraft-on-Ground Response Support',
      'Return-to-Service Time',
    ],
    [
      'Service bulletin troubleshooting guidance for recurring field issue.',
      'Clearer repair guidance for service events',
      'Service Engineering Effectiveness',
      'Repair Scheme / Repair Instruction Support',
      'Repair Instruction Turnaround Time',
    ],
    [
      'Service engineering technical response for urgent field issue escalation.',
      'Faster technical support resolution for field issues',
      'Service Engineering Effectiveness',
      'Field Issue Resolution Support',
      'Field Issue Resolution Time',
    ],
    [
      'Service engineering technical disposition for field issue repair support.',
      'Faster technical support resolution for field issues',
      'Service Engineering Effectiveness',
      'Field Issue Resolution Support',
      'Technical Disposition Turnaround Time',
    ],
    [
      'MRO repair turnaround and depot maintenance delay recovery.',
      'Reduced maintenance turnaround delays',
      'Field Service and MRO Support',
      'Maintenance Turnaround Support',
      'Maintenance Cycle Time',
    ],
    [
      'Maintenance planning for depot MRO work is creating service delay.',
      'Reduced maintenance turnaround delays',
      'Field Service and MRO Support',
      'Maintenance Turnaround Support',
      'Maintenance Cycle Time',
    ],
    [
      'Spare part availability and service parts stockout risk for field support teams.',
      'Better spares availability for service recovery',
      'Inventory and Spare Parts Optimization',
      'Spare Parts Availability',
      'Spare Parts Availability',
    ],
    [
      'Customer support case aging and field escalation visibility for product support issues.',
      'Improved customer support confidence during service recovery',
      'Customer Support Effectiveness',
      'Response Time Improvement',
      'Average Response Time',
    ],
  ])(
    'translates service and MRO support input: %s',
    (roughText, expectedTitle, expectedCategory, expectedSubtype, expectedKpi) => {
      const suggestion = suggestServiceSupport(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedOutcomeStatement).toMatch(
        /aog|service|field|maintenance|return-to-service|return to service|support|spares|customer|fleet|recovery|delay|readiness/i,
      );
      expect(suggestion.suggestedValueCategory.categoryName).toBe(expectedCategory);
      expect(suggestion.suggestedValueSubType?.subtypeName).toBe(expectedSubtype);
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(expectedKpi);
      expect(suggestion.suggestedTitle).not.toMatch(
        /implemented|service bulletin|field escalation|troubleshooting|depot|workflow|queue/i,
      );
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );

  it('keeps forecast financial spares suggestions in Finance validation posture', () => {
    const supplySuggestion = suggestSupplyChain(
      'Forecast savings from spare parts availability and service parts stockout risk for support inventory.',
    );
    const serviceSuggestion = suggestServiceSupport(
      'Forecast savings from spare part availability and service parts fill rate for warranty repair support.',
    );

    expect(supplySuggestion.suggestedTitle).toBe(
      'Improved spare-parts availability for recovery needs',
    );
    expect(serviceSuggestion.suggestedTitle).toBe(
      'Better spares availability for service recovery',
    );

    for (const suggestion of [supplySuggestion, serviceSuggestion]) {
      expect(suggestion.suggestedOutcomeStatement).toContain(
        'Financial impact stays forecast until Finance validates actual release or savings.',
      );
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(
        'Spare Parts Availability',
      );
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\$[0-9]|[+-]\d+%/i,
      );
    }
  });

  it.each([
    [
      'Warranty issue response for operator support cases during service recovery.',
      'Faster support response for warranty and operator issues',
      'Customer Support Effectiveness',
      'Response Time Improvement',
      'Average Response Time',
    ],
    [
      'Field escalation aging is stalling customer support decisions for product support.',
      'Reduced field escalation aging during service recovery',
      'Customer Support Effectiveness',
      'Response Time Improvement',
      'Case Aging',
    ],
    [
      'Field technician troubleshooting guidance for a service bulletin repair decision.',
      'Clearer repair guidance for field technicians',
      'Service Engineering Effectiveness',
      'Repair Scheme / Repair Instruction Support',
      'Repair Instruction Turnaround Time',
    ],
    [
      'Depot repair turnaround recovery for sustainment maintenance delay.',
      'Reduced maintenance turnaround delays',
      'Field Service and MRO Support',
      'Maintenance Turnaround Support',
      'Maintenance Cycle Time',
    ],
    [
      'Return-to-service decision support for service engineering disposition.',
      'Faster return-to-service decisions for field issues',
      'Service Engineering Effectiveness',
      'Field Issue Resolution Support',
      'Return-to-Service Time',
    ],
    [
      'Sustainment planning for fleet readiness and service recovery across MRO events.',
      'Improved fleet readiness for return to service',
      'Field Service and MRO Support',
      'Aircraft-on-Ground Response Support',
      'Return-to-Service Time',
    ],
    [
      'Operator support field technician dispatch for first-time fix readiness on a service event.',
      'Faster field support coordination for service recovery',
      'Field Service and MRO Support',
      'Field Service Coordination',
      'Field Issue Resolution Time',
    ],
    [
      'Product support warranty issue needs faster technical response for operator confidence.',
      'Faster technical support resolution for field issues',
      'Service Engineering Effectiveness',
      'Field Issue Resolution Support',
      'Field Issue Resolution Time',
    ],
    [
      'Spare part availability and service parts fill rate for warranty repair support.',
      'Better spares availability for service recovery',
      'Inventory and Spare Parts Optimization',
      'Spare Parts Availability',
      'Spare Parts Availability',
    ],
    [
      'Service recovery queue for customer support and field escalation aging.',
      'Reduced field escalation aging during service recovery',
      'Customer Support Effectiveness',
      'Response Time Improvement',
      'Case Aging',
    ],
  ])(
    'translates expanded service support language: %s',
    (roughText, expectedTitle, expectedCategory, expectedSubtype, expectedKpi) => {
      const suggestion = suggestServiceSupport(roughText);

      expect(suggestion.suggestedTitle).toBe(expectedTitle);
      expect(suggestion.suggestedOutcomeStatement).toMatch(
        /service|field|maintenance|return-to-service|return to service|support|spares|customer|fleet|recovery|delay|readiness|warranty|operator|technician|escalation/i,
      );
      expect(suggestion.suggestedValueCategory.categoryName).toBe(expectedCategory);
      expect(suggestion.suggestedValueSubType?.subtypeName).toBe(expectedSubtype);
      expect(suggestion.suggestedKPIs.map((kpi) => kpi.kpiName)).toContain(expectedKpi);
      expect(suggestion.suggestedTitle).not.toMatch(technicalOutputTitlePattern);
      expect(JSON.stringify(suggestion)).not.toMatch(
        /roi|return on investment|\\$[0-9]|[+-]\\d+%/i,
      );
    },
  );
});
