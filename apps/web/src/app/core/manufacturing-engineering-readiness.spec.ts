import { createContributionClaimDraft, type IncrementalValueItem } from '@value-trak/types';
import { describe, expect, it } from 'vitest';
import {
  businessArea,
  existingValueItem,
  parentInitiativeBase,
  program,
  valueCategory,
  valueSubType,
} from '../testing/value-trak-test-fixtures';
import { deriveManufacturingEngineeringReadiness } from './manufacturing-engineering-readiness';

describe('manufacturing engineering readiness lens', () => {
  it('derives engineering response and digital thread relevance from operational proof', () => {
    const responseSignal = {
      id: 'evidence-engineering-response-sla',
      evidenceType: 'measured',
      signalName: 'Engineering response cycle time',
      signalSummary: 'Shop-floor engineering response cycle time is visible by production area.',
      relatedOutcomeMetricId: 'outcome-schedule-adherence',
      relatedLeadingIndicatorId: 'indicator-engineering-response-cycle-time',
      sourceLabel: 'PLM engineering issue queue',
      sourceSystem: 'PLM',
      confidence: 'high',
      evidenceStrength: 'strong',
      nextProofStep: 'Refresh the PLM response aging extract for the next operating review.',
    } as const;
    const responseItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-engineering-response-sla',
      title: 'Engineering response SLA visible by production area',
      outcomeStatement:
        'Production supervisors can see aged engineering constraints before they create avoidable delay.',
      technicalInputSummary:
        'Added manufacturing engineering SLA aging by queue, area, and blocker owner.',
      evidenceSummary: 'PLM engineering response queue shows aging by production area.',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [
        {
          ...createContributionClaimDraft({
            initiativeId: parentInitiativeBase.id,
            outcomeMetricId: 'outcome-schedule-adherence',
            leadingIndicatorIds: [
              'indicator-engineering-response-cycle-time',
              'indicator-shop-floor-engineering-sla',
            ],
            contributionType: 'cycle_time_reduction',
            attributionStrength: 'contributing',
            realizationStatus: 'validated',
            confidence: 'high',
            reviewCadence: 'monthly',
            nextReviewDate: '2026-08-31',
            evidenceSignalIds: [responseSignal.id],
          }),
          evidenceSignals: [responseSignal],
        },
      ],
    };

    const rollup = deriveManufacturingEngineeringReadiness({
      initiative: {
        ...parentInitiativeBase,
        title: 'Shop-floor engineering response and digital thread readiness',
        description: 'Improve engineering response and PLM-to-MES readiness for production teams.',
        beneficiarySummary: 'Production supervisors and manufacturing engineering owners',
      },
      program: {
        ...program,
        name: 'Manufacturing Engineering Response',
        objective:
          'Shorten engineering-to-production response loops and reduce avoidable delay caused by unclear routings.',
      },
      area: { ...businessArea, name: 'Manufacturing Engineering' },
      valueItems: [responseItem],
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.primaryLabel).toBe('Improves engineering response');
    expect(rollup.evidenceLabel).toBe('Operationally evidenced: engineering response');
    expect(rollup.topics.map((topic) => topic.key)).toContain('engineeringResponse');
    expect(rollup.topics.map((topic) => topic.key)).toContain('plmToMesReadiness');
    expect(rollup.relatedValueItems[0]).toMatchObject({
      id: responseItem.id,
      reason: 'Improves engineering response',
      evidenceLabel: 'Operationally evidenced: engineering response',
    });
  });

  it('calls out dependency risk when release-hold evidence is weak', () => {
    const dependencyItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-routing-release-hold',
      title: 'Routing dependency release hold review',
      outcomeStatement:
        'Manufacturing engineering can see routing dependencies before release holds block production.',
      technicalInputSummary:
        'Draft dependency checklist for release holds, blocker owner routing, and configuration dependency risk.',
      evidenceSummary: '',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [
        createContributionClaimDraft({
          initiativeId: parentInitiativeBase.id,
          outcomeMetricId: 'outcome-completion-readiness',
          leadingIndicatorIds: ['indicator-blocked-wip-aging'],
          contributionType: 'risk_reduction',
          attributionStrength: 'contributing',
          realizationStatus: 'forecasted',
          confidence: 'medium',
          evidenceSignalIds: [],
        }),
      ],
    };

    const rollup = deriveManufacturingEngineeringReadiness({
      initiative: {
        ...parentInitiativeBase,
        status: 'on_hold',
        title: 'Routing dependency release hold review',
        description: 'Reduce routing dependency risk before release holds affect work release.',
      },
      valueItems: [dependencyItem],
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.evidenceState).toBe('evidenceNeeded');
    expect(rollup.topics.map((topic) => topic.key)).toEqual(
      expect.arrayContaining(['dependencyRisk', 'releaseHolds']),
    );
    expect(rollup.dependencyRiskCue).toContain('engineering dependency risk is visible');
    expect(rollup.nextProofStep).toContain('Attach source evidence');
  });

  it('recognizes repair instruction availability without turning it into generic status', () => {
    const repairSignal = {
      id: 'evidence-repair-instruction-ready',
      evidenceType: 'control_signal',
      signalName: 'Repair instruction availability',
      signalSummary: 'Repair instruction availability improved before urgent service need.',
      relatedOutcomeMetricId: 'outcome-service-turn-time',
      relatedLeadingIndicatorId: 'indicator-repair-instruction-availability',
      sourceLabel: 'maintenance work order review',
      sourceSystem: 'Maintenance Work Order System',
      confidence: 'medium',
      evidenceStrength: 'moderate',
    } as const;
    const repairItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-repair-instruction-readiness',
      title: 'Faster repair instruction readiness',
      outcomeStatement:
        'MRO teams can access approved repair guidance earlier during urgent maintenance decisions.',
      technicalInputSummary:
        'Published repair instruction readiness queue with disposition and approval status.',
      evidenceSummary: 'Repair instruction availability is visible before need.',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [
        {
          ...createContributionClaimDraft({
            initiativeId: parentInitiativeBase.id,
            outcomeMetricId: 'outcome-service-turn-time',
            leadingIndicatorIds: ['indicator-repair-instruction-availability'],
            contributionType: 'control_improvement',
            attributionStrength: 'contributing',
            realizationStatus: 'forecasted',
            confidence: 'medium',
            reviewCadence: 'monthly',
            nextReviewDate: '2026-08-31',
            evidenceSignalIds: [repairSignal.id],
          }),
          evidenceSignals: [repairSignal],
        },
      ],
    };

    const rollup = deriveManufacturingEngineeringReadiness({
      initiative: {
        ...parentInitiativeBase,
        title: 'Repair instruction readiness',
        description: 'Improve repair instruction availability before urgent service need dates.',
        beneficiarySummary: 'MRO and service engineering teams',
      },
      valueItems: [repairItem],
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.primaryLabel).toBe('Improves repair instruction availability');
    expect(rollup.evidenceLabel).toBe('Forecast: repair instruction availability');
    expect(rollup.relatedValueItems[0].reason).toBe(
      'Improves repair instruction availability',
    );
  });

  it('does not treat source-system-only PLM migration wording as readiness relevance', () => {
    const genericSignal = {
      id: 'evidence-plm-cutover',
      evidenceType: 'control_signal',
      signalName: 'PLM cutover checklist',
      signalSummary: 'System migration checklist completed.',
      sourceLabel: 'PLM platform checklist',
      sourceSystem: 'PLM',
      confidence: 'medium',
      evidenceStrength: 'moderate',
    } as const;
    const genericItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-plm-migration-cutover',
      valueCategory: {
        ...valueCategory,
        id: 'category-platform-migration',
        categoryKey: 'platform-migration',
        categoryName: 'Platform Migration',
        description: 'Technical platform cutover and system migration.',
      },
      valueSubType: {
        ...valueSubType,
        id: 'subtype-system-cutover',
        valueCategoryId: 'category-platform-migration',
        subtypeKey: 'system-cutover',
        subtypeName: 'System Cutover',
        description: 'Migration cutover activity.',
      },
      title: 'PLM platform migration cutover',
      outcomeStatement: 'Engineering users have access to the new platform.',
      technicalInputSummary: 'System migration and account cutover completed.',
      evidenceSummary: 'PLM cutover checklist completed.',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [
        {
          ...createContributionClaimDraft({
            initiativeId: parentInitiativeBase.id,
            outcomeMetricId: 'outcome-schedule-adherence',
            leadingIndicatorIds: [],
            contributionType: 'enabling',
            attributionStrength: 'unknown',
            realizationStatus: 'forecasted',
            confidence: 'medium',
            evidenceSignalIds: [genericSignal.id],
          }),
          evidenceSignals: [genericSignal],
        },
      ],
    };

    const rollup = deriveManufacturingEngineeringReadiness({
      initiative: {
        ...parentInitiativeBase,
        title: 'PLM platform migration',
        description: 'Move records to a new engineering platform without changing shop-floor flow.',
        beneficiarySummary: 'Engineering system administrators',
      },
      valueItems: [genericItem],
    });

    expect(rollup.isRelevant).toBe(false);
  });
});
