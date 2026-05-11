import { describe, expect, it } from 'vitest';
import {
  existingValueItem,
  parentInitiative,
  program,
  scheduleContributionClaim,
  shortageWarningKpi,
  valueCategory,
  valueSubType,
  valueTemplate,
} from '../testing/value-trak-test-fixtures';
import {
  buildValueEntryDraftQualitySignals,
  buildOutcomeContributionSuggestionInput,
  buildValueEntryCaptureViewModel,
  buildValueEntryDrawerLookups,
  buildValueEntrySaveFeedback,
  buildValueEntrySuggestionRequest,
  createBlankValueEntryDraft,
  resolveValueEntryDrawerMode,
  summarizeValueEntryReadiness,
  valueEntryDraftFromValueItem,
} from './value-entry-drawer-view-model';

describe('value entry drawer view model', () => {
  const lookups = buildValueEntryDrawerLookups({
    programs: [program],
    initiatives: [parentInitiative],
    categories: [valueCategory],
    subTypes: [valueSubType],
    templates: [valueTemplate],
    kpis: [shortageWarningKpi],
  });

  it('projects the contributor capture draft into business-facing context', () => {
    const draft = valueEntryDraftFromValueItem(existingValueItem);
    const viewModel = buildValueEntryCaptureViewModel(draft, lookups, 'edit');

    expect(viewModel.drawerMode).toBe('edit');
    expect(viewModel.selectedProgram?.id).toBe(program.id);
    expect(viewModel.selectedInitiative?.id).toBe(parentInitiative.id);
    expect(viewModel.businessOutcomeStatement).toBe(existingValueItem.outcomeStatement);
    expect(viewModel.category?.categoryName).toBe(valueCategory.categoryName);
    expect(viewModel.subType?.subtypeName).toBe(valueSubType.subtypeName);
    expect(viewModel.selectedTemplate?.id).toBe(valueTemplate.id);
    expect(viewModel.kpiValueTags.map((kpi) => kpi.id)).toEqual([shortageWarningKpi.id]);
    expect(viewModel.timing).toEqual({
      startDate: existingValueItem.startDate,
      endDate: null,
      isPointInTime: true,
    });
    expect(viewModel.forecastActualValidation.realizationStatuses).toContain(
      scheduleContributionClaim.realizationStatus,
    );
    expect(viewModel.forecastActualValidation.hasForecastPosture).toBe(true);
    expect(viewModel.evidenceReadiness.contributionClaimCount).toBe(1);
    expect(viewModel.evidenceReadiness.evidenceSignalCount).toBe(1);
  });

  it('builds suggestion requests from selected program, initiative, taxonomy, and tags', () => {
    const draft = {
      ...createBlankValueEntryDraft(),
      initiativeId: parentInitiative.id,
      sourceTemplateId: valueTemplate.id,
      valueCategoryId: valueCategory.id,
      valueSubTypeId: valueSubType.id,
      title: 'Supplier shortage warning',
      outcomeStatement: 'Supply teams see shortage risk earlier.',
      technicalInputSummary: 'Added supplier shortage warning workspace.',
      kpiIds: [shortageWarningKpi.id],
    };
    const viewModel = buildValueEntryCaptureViewModel(draft, lookups, 'contextual-add');

    expect(buildValueEntrySuggestionRequest(draft, viewModel)).toMatchObject({
      initiativeTitle: parentInitiative.title,
      initiativeDescription: parentInitiative.description,
      businessAreaId: parentInitiative.businessAreaId,
      valueCategoryName: valueCategory.categoryName,
      valueSubTypeName: valueSubType.subtypeName,
      templateName: valueTemplate.templateName,
      programName: program.name,
      programObjective: program.objective,
      targetUsers: [parentInitiative.beneficiarySummary],
      technicalInputSummary: draft.technicalInputSummary,
    });
    expect(buildOutcomeContributionSuggestionInput(draft, viewModel)).toMatchObject({
      programId: program.id,
      initiativeId: parentInitiative.id,
      title: draft.title,
      valueCategoryName: valueCategory.categoryName,
      valueSubTypeName: valueSubType.subtypeName,
      templateName: valueTemplate.templateName,
      kpiNames: [shortageWarningKpi.kpiName],
      initiativeTitle: parentInitiative.title,
      initiativeDescription: parentInitiative.description,
    });
  });

  it('keeps explicit outcome context ahead of program fallback values', () => {
    const draft = {
      ...createBlankValueEntryDraft(),
      initiativeId: parentInitiative.id,
      technicalInputSummary: 'Added supplier shortage warning workspace.',
    };
    const viewModel = buildValueEntryCaptureViewModel(draft, lookups, 'quick-add');

    expect(
      buildValueEntrySuggestionRequest(draft, viewModel, {
        programName: 'Scoped capture program',
        programObjective: 'Scoped objective',
        parentOutcomeNames: ['Completion Readiness'],
      }),
    ).toMatchObject({
      programName: 'Scoped capture program',
      programObjective: 'Scoped objective',
      parentOutcomeNames: ['Completion Readiness'],
    });
  });

  it('resolves create, edit, quick-add, and contextual-add drawer modes', () => {
    expect(resolveValueEntryDrawerMode({})).toBe('create');
    expect(resolveValueEntryDrawerMode({ selectedDate: '2026-06-30' })).toBe('quick-add');
    expect(resolveValueEntryDrawerMode({ selectedInitiativeId: parentInitiative.id })).toBe(
      'quick-add',
    );
    expect(
      resolveValueEntryDrawerMode({
        selectedInitiativeId: parentInitiative.id,
        contextLabel: 'Program Detail',
      }),
    ).toBe('contextual-add');
    expect(resolveValueEntryDrawerMode({ valueItem: existingValueItem })).toBe('edit');
  });

  it('builds helpful quality signals without making optional gaps blockers', () => {
    const draft = {
      ...createBlankValueEntryDraft(),
      initiativeId: '',
      outcomeStatement: '',
      startDate: '',
      kpiIds: [],
    };
    const viewModel = buildValueEntryCaptureViewModel(draft, lookups, 'create');

    expect(buildValueEntryDraftQualitySignals(draft, viewModel)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'missing-initiative', tone: 'attention' }),
        expect.objectContaining({ id: 'missing-outcome', tone: 'attention' }),
        expect.objectContaining({ id: 'missing-timing', tone: 'attention' }),
        expect.objectContaining({ id: 'missing-kpi-tags', tone: 'upcoming' }),
      ]),
    );
  });

  it('summarizes saved proof point feedback with attachment and readiness language', () => {
    const draft = valueEntryDraftFromValueItem(existingValueItem);
    const viewModel = buildValueEntryCaptureViewModel(draft, lookups, 'edit');
    const feedback = buildValueEntrySaveFeedback({
      action: 'updated',
      draft,
      viewModel,
    });

    expect(feedback).toMatchObject({
      action: 'updated',
      title: existingValueItem.title,
      attachmentLabel: expect.stringContaining(parentInitiative.shortTitle),
    });
    expect(feedback.summary).toContain('Updated');
    expect(feedback.summary).toContain(existingValueItem.title);
    expect([
      'Delivered',
      'Upcoming',
      'Missing value link',
      'Watch',
      'On track',
    ]).toContain(feedback.readinessLabel);
  });

  it('keeps actual-value drafts evidence-aware before executive briefing', () => {
    const draft = {
      ...createBlankValueEntryDraft(),
      initiativeId: parentInitiative.id,
      title: 'Validated shortage response',
      outcomeStatement: 'Supply teams closed shortage response faster.',
      valueCategoryId: valueCategory.id,
      startDate: '2026-06-01',
      kpiIds: [shortageWarningKpi.id],
      quantificationType: 'measured_numeric' as const,
    };
    const viewModel = buildValueEntryCaptureViewModel(draft, lookups, 'contextual-add');

    expect(buildValueEntryDraftQualitySignals(draft, viewModel)).toContainEqual(
      expect.objectContaining({ id: 'actual-needs-evidence', tone: 'attention' }),
    );
    expect(summarizeValueEntryReadiness(viewModel)).toMatchObject({
      readinessLabel: 'Missing value link',
      tone: 'attention',
    });
  });
});
