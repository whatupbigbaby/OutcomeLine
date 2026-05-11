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
import { deriveAircraftReleaseReadiness } from './aircraft-release-readiness';

describe('aircraft release readiness lens', () => {
  it('derives shortage and material readiness relevance from existing value proof', () => {
    const rollup = deriveAircraftReleaseReadiness({
      initiative: parentInitiativeBase,
      program,
      area: businessArea,
      valueItems: [existingValueItem],
      categoryById: new Map([[valueCategory.id, valueCategory]]),
      subTypeById: new Map([[valueSubType.id, valueSubType]]),
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.primaryLabel).toBe('Reduces shortage blockers');
    expect(rollup.summary).toContain('aircraft release readiness');
    expect(rollup.topics.map((topic) => topic.key)).toContain('shortageBlockers');
    expect(rollup.topics.map((topic) => topic.key)).toContain('materialReadiness');
    expect(rollup.relatedValueItems[0]).toMatchObject({
      id: existingValueItem.id,
      reason: 'Reduces shortage blockers',
    });
  });

  it('keeps evidence-needed release signals separate from validated proof', () => {
    const releaseItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-release-risk-draft',
      title: 'Aircraft release blocker briefing',
      outcomeStatement:
        'Completion leaders can see release blockers before they affect readiness to ship.',
      technicalInputSummary: 'Draft release risk briefing for late-stage blockers.',
      evidenceSummary: '',
      contributionClaims: [
        createContributionClaimDraft({
          initiativeId: parentInitiativeBase.id,
          outcomeMetricId: 'outcome-completion-readiness',
          leadingIndicatorIds: ['indicator-late-stage-high-risk-blockers'],
          contributionType: 'risk_reduction',
          attributionStrength: 'contributing',
          realizationStatus: 'forecasted',
          confidence: 'medium',
          evidenceSignalIds: [],
        }),
      ],
    };

    const rollup = deriveAircraftReleaseReadiness({
      initiative: parentInitiativeBase,
      program,
      area: businessArea,
      valueItems: [releaseItem],
    });

    expect(rollup.isRelevant).toBe(true);
    expect(rollup.evidenceState).toBe('evidenceNeeded');
    expect(rollup.evidenceLabel).toBe('Evidence needed before release claim');
    expect(rollup.nextProofStep).toContain('Attach source evidence');
  });

  it('does not treat generic working-capital release wording as aircraft release readiness', () => {
    const financeItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-working-capital-release',
      valueCategory: {
        ...valueCategory,
        id: 'category-working-capital',
        categoryKey: 'working-capital',
        categoryName: 'Working Capital',
        description: 'Finance validation and inventory exposure review.',
      },
      valueSubType: {
        ...valueSubType,
        id: 'subtype-inventory-buffer',
        valueCategoryId: 'category-working-capital',
        subtypeKey: 'inventory-buffer',
        subtypeName: 'Inventory Buffer',
        description: 'Inventory buffer review for finance validation.',
      },
      title: 'Forecast working capital release',
      outcomeStatement:
        'Finance can review forecast working capital release once inventory exposure is validated.',
      technicalInputSummary: 'Inventory buffer release hypothesis.',
      evidenceSummary: 'Finance review remains pending.',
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
          evidenceSignalIds: [],
        }),
      ],
    };

    const rollup = deriveAircraftReleaseReadiness({
      initiative: {
        ...parentInitiativeBase,
        title: 'Inventory buffer finance review',
        description: 'Review forecast capital release from excess buffer inventory.',
        beneficiarySummary: 'Finance and inventory review teams',
      },
      valueItems: [financeItem],
    });

    expect(rollup.isRelevant).toBe(false);
  });
});
