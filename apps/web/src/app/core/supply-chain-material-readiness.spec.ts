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
import { deriveSupplyChainMaterialReadiness } from './supply-chain-material-readiness';

describe('supply chain material readiness lens', () => {
  it('derives shortage and supplier relevance from existing material proof', () => {
    const rollup = deriveSupplyChainMaterialReadiness({
      initiative: parentInitiativeBase,
      program,
      area: businessArea,
      valueItems: [existingValueItem],
      categoryById: new Map([[valueCategory.id, valueCategory]]),
      subTypeById: new Map([[valueSubType.id, valueSubType]]),
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.primaryLabel).toBe('Improves shortage advance warning');
    expect(rollup.evidenceLabel).toBe('Forecast: shortage warning improvement');
    expect(rollup.topics.map((topic) => topic.key)).toContain('shortageAdvanceWarning');
    expect(rollup.topics.map((topic) => topic.key)).toContain('supplierConstraintVisibility');
    expect(rollup.relatedValueItems[0]).toMatchObject({
      id: existingValueItem.id,
      reason: 'Improves shortage advance warning',
      evidenceLabel: 'Forecast: shortage warning improvement',
    });
    expect(rollup.topicGroups[0].items[0].id).toBe(existingValueItem.id);
  });

  it('keeps working-capital exposure forecast-labeled until finance validation is present', () => {
    const financeItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-inventory-buffer-forecast',
      title: 'Forecast inventory buffer review',
      outcomeStatement:
        'Finance can review excess inventory exposure before any working capital release is claimed.',
      technicalInputSummary: 'Inventory buffer days and carrying-cost exposure review.',
      evidenceSummary: 'Forecast inventory buffer reduction hypothesis; finance validation pending.',
      notes: 'Working capital exposure stays forecast until Finance validates safe release.',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [
        createContributionClaimDraft({
          initiativeId: parentInitiativeBase.id,
          outcomeMetricId: 'outcome-working-capital-released',
          leadingIndicatorIds: ['indicator-inventory-buffer-days'],
          contributionType: 'working_capital_release',
          attributionStrength: 'contributing',
          realizationStatus: 'forecasted',
          confidence: 'medium',
          reviewCadence: 'monthly',
          nextReviewDate: '2026-08-31',
          evidenceSignalIds: [],
        }),
      ],
    };

    const rollup = deriveSupplyChainMaterialReadiness({
      initiative: {
        ...parentInitiativeBase,
        title: 'Inventory buffer reduction review',
        description: 'Review excess buffer inventory and working capital exposure with Finance.',
        beneficiarySummary: 'Finance, inventory, and material planning teams',
      },
      valueItems: [financeItem],
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.evidenceState).toBe('financeReviewPending');
    expect(rollup.evidenceLabel).toBe('Finance review pending: inventory exposure');
    expect(rollup.nextProofStep).toContain('forecast-labeled until Finance validates');
  });

  it('recognizes finance-validated inventory exposure as operationally evidenced', () => {
    const financeSignal = {
      id: 'evidence-finance-inventory-release',
      evidenceType: 'realization_review',
      signalName: 'Finance validated inventory exposure review',
      signalSummary: 'Finance validation confirmed source evidence for inventory exposure.',
      relatedOutcomeMetricId: 'outcome-working-capital-released',
      relatedLeadingIndicatorId: 'indicator-inventory-buffer-days',
      sourceLabel: 'Finance validation review',
      sourceSystem: 'Finance Validation',
      confidence: 'high',
      evidenceStrength: 'strong',
    } as const;
    const financeItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-finance-validated-inventory',
      title: 'Validated inventory exposure visibility',
      outcomeStatement:
        'Finance and materials teams can see inventory exposure validated for review.',
      technicalInputSummary: 'Finance validated inventory buffer and exposure evidence.',
      evidenceSummary: 'Finance validation confirmed inventory exposure evidence.',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [
        {
          ...createContributionClaimDraft({
            initiativeId: parentInitiativeBase.id,
            outcomeMetricId: 'outcome-working-capital-released',
            leadingIndicatorIds: ['indicator-inventory-buffer-days'],
            contributionType: 'working_capital_release',
            attributionStrength: 'contributing',
            realizationStatus: 'validated',
            confidence: 'high',
            reviewCadence: 'monthly',
            nextReviewDate: '2026-08-31',
            evidenceSignalIds: [financeSignal.id],
          }),
          evidenceSignals: [financeSignal],
        },
      ],
    };

    const rollup = deriveSupplyChainMaterialReadiness({
      initiative: {
        ...parentInitiativeBase,
        title: 'Finance validated inventory exposure review',
        description: 'Confirm validated inventory exposure and working capital review evidence.',
        beneficiarySummary: 'Finance and inventory review teams',
      },
      valueItems: [financeItem],
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.evidenceState).toBe('validated');
    expect(rollup.evidenceLabel).toBe('Operationally evidenced: working capital exposure');
  });

  it('does not treat generic supplier wording without material-risk proof as readiness relevance', () => {
    const genericCategory = {
      ...valueCategory,
      id: 'category-partner-training',
      categoryKey: 'partner-training',
      categoryName: 'Partner Training',
      description: 'Partner onboarding and usability improvements.',
    };
    const genericSubType = {
      ...valueSubType,
      id: 'subtype-onboarding',
      valueCategoryId: genericCategory.id,
      subtypeKey: 'onboarding',
      subtypeName: 'Onboarding',
      description: 'Training and onboarding content.',
    };
    const genericItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-supplier-portal-training',
      valueCategoryId: genericCategory.id,
      valueSubTypeId: genericSubType.id,
      valueCategory: genericCategory,
      valueSubType: genericSubType,
      title: 'Supplier portal training experience',
      outcomeStatement: 'External partners receive a clearer onboarding experience.',
      technicalInputSummary: 'Generic training content and help center improvements.',
      evidenceSummary: 'Survey comments from the onboarding pilot.',
      notes: 'No material, shortage, commitment, or inventory proof attached.',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [],
    };

    const rollup = deriveSupplyChainMaterialReadiness({
      initiative: {
        ...parentInitiativeBase,
        title: 'Partner onboarding refresh',
        description: 'Improve supplier portal usability and training content.',
        beneficiarySummary: 'External partner administrators',
      },
      valueItems: [genericItem],
    });

    expect(rollup.isRelevant).toBe(false);
  });
});
