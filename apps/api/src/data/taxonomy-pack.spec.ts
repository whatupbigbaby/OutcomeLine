import {
  taxonomyStats,
  valueCategories,
  valueSubTypes,
  valueTemplates,
} from './taxonomy-pack';

describe('taxonomy seed pack', () => {
  it('contains the full out-of-the-box taxonomy library', () => {
    expect(taxonomyStats).toMatchObject({
      categoryCount: 19,
      subtypeCount: 81,
      templateCount: 405,
    });
  });

  it('keeps templates attached to valid categories and subtypes', () => {
    const categoryIds = new Set(valueCategories.map((category) => category.id));
    const subtypeIds = new Set(valueSubTypes.map((subtype) => subtype.id));

    expect(
      valueTemplates.every((template) =>
        categoryIds.has(template.valueCategoryId),
      ),
    ).toBe(true);
    expect(
      valueTemplates.every((template) =>
        subtypeIds.has(template.valueSubTypeId),
      ),
    ).toBe(true);
  });

  it('uses varied, domain-specific starter outcome language', () => {
    expect(
      valueTemplates.some((template) =>
        template.defaultOutcomeStatement.includes('strengthening'),
      ),
    ).toBe(false);

    const workflowStatements = valueTemplates
      .filter((template) =>
        template.valueSubTypeId.endsWith('workflow-friction-reduction'),
      )
      .map((template) => template.defaultOutcomeStatement);
    const workflowTails = workflowStatements.map(
      (statement) => statement.split(', ')[1],
    );

    expect(new Set(workflowStatements).size).toBe(workflowStatements.length);
    expect(new Set(workflowTails).size).toBeGreaterThanOrEqual(4);
  });

  it('seeds compact display metadata and useful scan chips for the managed catalog', () => {
    expect(valueCategories.every((category) => category.shortName)).toBe(true);
    expect(valueSubTypes.every((subtype) => subtype.shortName)).toBe(true);
    expect(valueTemplates.every((template) => template.shortTitle)).toBe(true);
    expect(valueTemplates.every((template) => template.isSeeded)).toBe(true);
    expect(
      valueTemplates.every((template) => (template.version ?? 0) >= 1),
    ).toBe(true);
    expect(
      valueTemplates.every(
        (template) =>
          (template.impactTypes?.length ?? 0) > 0 &&
          Boolean(template.evidenceType) &&
          Boolean(template.measureStyle) &&
          (template.kpiTags?.length ?? 0) > 0 &&
          (template.suggestedKpis?.length ?? 0) > 0,
      ),
    ).toBe(true);
  });

  it('keeps a searchable work-instruction readiness pattern in the managed catalog', () => {
    const categoryById = new Map(
      valueCategories.map((category) => [category.id, category]),
    );
    const subtypeById = new Map(
      valueSubTypes.map((subtype) => [subtype.id, subtype]),
    );
    const template = valueTemplates.find(
      (candidate) =>
        candidate.defaultTitle ===
        'Clearer work instructions for build execution',
    );

    expect(template).toBeDefined();
    if (!template) {
      throw new Error(
        'Expected work-instruction readiness template to exist.',
      );
    }

    expect(template.templateName).toBe(
      'Improved quality and usability of work instructions',
    );
    expect(categoryById.get(template.valueCategoryId)?.categoryName).toBe(
      'Manufacturing Engineering Effectiveness',
    );
    expect(subtypeById.get(template.valueSubTypeId)?.subtypeName).toBe(
      'Work Instruction Quality',
    );
    expect(template.defaultOutcomeStatement).toContain(
      'operator instructions',
    );
    expect(template.impactTypes).toContain('Quality');
    expect(template.kpiTags).toEqual(
      expect.arrayContaining(['Instruction Quality', 'Routing Quality']),
    );
    expect(template.suggestedKpis?.map((kpi) => kpi.label)).toEqual(
      expect.arrayContaining([
        'Work Instruction Accuracy / Usability',
        'Standard Work Adoption Rate',
        'Routing Accuracy',
      ]),
    );
    expect(template.suggestedKpiKeywords).toEqual(
      expect.arrayContaining([
        'operator',
        'traveler',
        'revision',
        'plm',
        'mes',
      ]),
    );
  });

  it('keeps a searchable certification readiness pattern in the managed catalog', () => {
    const categoryById = new Map(
      valueCategories.map((category) => [category.id, category]),
    );
    const subtypeById = new Map(
      valueSubTypes.map((subtype) => [subtype.id, subtype]),
    );
    const template = valueTemplates.find(
      (candidate) =>
        candidate.defaultTitle ===
        'Certification readiness surfaced before release risk',
    );

    expect(template).toBeDefined();
    if (!template) {
      throw new Error('Expected certification readiness template to exist.');
    }

    expect(categoryById.get(template.valueCategoryId)?.categoryName).toBe(
      'Production Completion and Delivery Readiness',
    );
    expect(subtypeById.get(template.valueSubTypeId)?.subtypeName).toBe(
      'Inspection and Acceptance Readiness',
    );
    expect(template.impactTypes).toEqual(
      expect.arrayContaining(['Compliance', 'Risk']),
    );
    expect(template.kpiTags).toContain('Completion');
    expect(template.suggestedKpis?.map((kpi) => kpi.label)).toContain(
      'Final Acceptance Cycle Time',
    );
    expect(template.suggestedKpiKeywords).toEqual(
      expect.arrayContaining([
        'certification',
        'conformity',
        'faa',
        'as9100',
        'airworthiness',
      ]),
    );
  });

  it('keeps a searchable supplier commitment recovery pattern in the managed catalog', () => {
    const categoryById = new Map(
      valueCategories.map((category) => [category.id, category]),
    );
    const subtypeById = new Map(
      valueSubTypes.map((subtype) => [subtype.id, subtype]),
    );
    const template = valueTemplates.find(
      (candidate) =>
        candidate.defaultTitle ===
        'Faster shortage recovery from supplier commitment gaps',
    );

    expect(template).toBeDefined();
    if (!template) {
      throw new Error(
        'Expected supplier commitment recovery template to exist.',
      );
    }

    expect(template.templateName).toBe(
      'Better visibility into vendor commitments',
    );
    expect(categoryById.get(template.valueCategoryId)?.categoryName).toBe(
      'Supply Chain Performance',
    );
    expect(subtypeById.get(template.valueSubTypeId)?.subtypeName).toBe(
      'Supplier Visibility',
    );
    expect(template.defaultOutcomeStatement).toContain('late purchase orders');
    expect(template.impactTypes).toEqual(
      expect.arrayContaining(['Risk', 'Revenue']),
    );
    expect(template.kpiTags).toContain('On-Time Delivery');
    expect(template.suggestedKpis?.map((kpi) => kpi.label)).toEqual(
      expect.arrayContaining([
        'Past-Due PO Lines',
        'PO Confirmation Cycle Time',
        'ASN Accuracy',
        'Supplier Slip Warning Days',
      ]),
    );
    expect(template.suggestedKpiKeywords).toEqual(
      expect.arrayContaining([
        'asn',
        'buyer',
        'commitment',
        'portal',
        'purchase',
        'recovery',
      ]),
    );
  });

  it('keeps a searchable machine-capacity downtime pattern in the managed catalog', () => {
    const categoryById = new Map(
      valueCategories.map((category) => [category.id, category]),
    );
    const subtypeById = new Map(
      valueSubTypes.map((subtype) => [subtype.id, subtype]),
    );
    const template = valueTemplates.find(
      (candidate) =>
        candidate.defaultTitle ===
        'Machine capacity risk surfaced before downtime impact',
    );

    expect(template).toBeDefined();
    if (!template) {
      throw new Error(
        'Expected machine-capacity downtime template to exist.',
      );
    }

    expect(template.templateName).toBe('Reduced operational downtime risk');
    expect(categoryById.get(template.valueCategoryId)?.categoryName).toBe(
      'Manufacturing Performance',
    );
    expect(subtypeById.get(template.valueSubTypeId)?.subtypeName).toBe(
      'Downtime Reduction',
    );
    expect(template.defaultOutcomeStatement).toContain(
      'constrained-machine capacity risk',
    );
    expect(template.impactTypes).toEqual(
      expect.arrayContaining(['Risk', 'Throughput']),
    );
    expect(template.kpiTags).toContain('Downtime');
    expect(template.suggestedKpis?.map((kpi) => kpi.label)).toEqual(
      expect.arrayContaining([
        'OEE',
        'Unplanned Downtime',
        'Critical Machine Connectivity',
        'Predictive Maintenance Alert Effectiveness',
        'MTTR',
      ]),
    );
    expect(template.suggestedKpiKeywords).toEqual(
      expect.arrayContaining([
        'capacity',
        'cmms',
        'downtime',
        'mttr',
        'oee',
        'telemetry',
      ]),
    );
  });
});
