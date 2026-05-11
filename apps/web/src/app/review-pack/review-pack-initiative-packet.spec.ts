import { describe, expect, it } from 'vitest';
import type {
  BusinessArea,
  IncrementalValueItem,
  Initiative,
  Program,
  ValueCategory,
} from '@value-trak/types';
import {
  businessArea,
  existingValueItem,
  parentInitiativeBase,
  program,
  valueCategory,
} from '../testing/value-trak-test-fixtures';
import { buildInitiativeReviewPacket } from './review-pack-initiative-packet';

describe('buildInitiativeReviewPacket', () => {
  it('separates material-readiness and engineering-readiness proof gaps in the packet', () => {
    const engineeringArea: BusinessArea = {
      ...businessArea,
      id: 'area-engineering',
      name: 'Manufacturing Engineering',
      code: 'MFG-ENG',
      description: 'Manufacturing engineering response and digital thread support.',
    };
    const engineeringProgram: Program = {
      ...program,
      id: 'program-engineering-response',
      name: 'Manufacturing Engineering Response',
      objective: 'Reduce waiting time for engineering disposition and routing clarification.',
      description: 'Improve PLM-to-MES engineering support before build execution stalls.',
      businessAreaId: engineeringArea.id,
      strategicTheme: 'Engineering response',
    };
    const engineeringCategory: ValueCategory = {
      ...valueCategory,
      id: 'category-engineering-response',
      categoryKey: 'manufacturing-engineering-effectiveness',
      categoryName: 'Manufacturing Engineering Effectiveness',
      description: 'Engineering response, routing quality, and digital thread readiness.',
      colorToken: 'indigo',
    };
    const engineeringInitiative: Initiative = {
      ...parentInitiativeBase,
      id: 'initiative-engineering-response',
      programId: engineeringProgram.id,
      businessAreaId: engineeringArea.id,
      title: 'Engineering response and routing clarity',
      shortTitle: 'Engineering response',
      description:
        'Reduce waiting on engineering response, routing clarification, and PLM-to-MES work-instruction release.',
      beneficiarySummary: 'Final assembly and manufacturing engineering teams',
    };
    const engineeringValueItem: IncrementalValueItem = {
      ...existingValueItem,
      id: 'value-engineering-response',
      initiativeId: engineeringInitiative.id,
      initiative: engineeringInitiative,
      valueCategoryId: engineeringCategory.id,
      valueCategory: engineeringCategory,
      valueSubTypeId: undefined,
      valueSubType: undefined,
      sourceTemplateTitle: 'Engineering response and routing clarity',
      title: 'Faster engineering response to production issues',
      outcomeStatement:
        'Final assembly sees engineering response blockers earlier before routing and work-instruction gaps stall build execution.',
      technicalInputSummary:
        'PLM-to-MES engineering response queue for routing clarification and work-instruction release.',
      evidenceSummary: '',
      notes: '',
      beneficiaryType: 'manufacturing',
      kpiIds: [],
      linkedKPIs: [],
      contributionClaims: [],
    };

    const packet = buildInitiativeReviewPacket({
      initiatives: [parentInitiativeBase, engineeringInitiative],
      valueItems: [existingValueItem, engineeringValueItem],
      programs: [program, engineeringProgram],
      businessAreas: [businessArea, engineeringArea],
      categories: [valueCategory, engineeringCategory],
      repairActions: [],
      filters: {},
      catalogContext: { source: 'initiative-catalog' },
      referenceDate: '2026-05-09',
    });

    const metrics = new Map(packet.metrics.map((metric) => [metric.label, metric.value]));
    expect(metrics.get('Material proof gaps')).toBe('1');
    expect(metrics.get('Engineering proof gaps')).toBe('1');

    const materialSection = packet.sections.find(
      (section) => section.label === 'Material readiness proof gaps',
    );
    expect(materialSection?.count).toBe(1);
    expect(materialSection?.items[0]?.title).toBe(parentInitiativeBase.title);
    expect(materialSection?.items[0]?.label).toContain('Material readiness');
    expect(materialSection?.items[0]?.detail).toContain('Shortage');

    const engineeringSection = packet.sections.find(
      (section) => section.label === 'Engineering readiness proof gaps',
    );
    expect(engineeringSection?.count).toBe(1);
    expect(engineeringSection?.items[0]?.title).toBe(engineeringInitiative.title);
    expect(engineeringSection?.items[0]?.label).toBe(
      'Engineering readiness KPI / Metric link needed',
    );
    expect(engineeringSection?.items[0]?.detail).toContain('Engineering response');
    expect(engineeringSection?.items[0]?.nextStep).toContain('source-owned KPI / Metric');
  });
});
