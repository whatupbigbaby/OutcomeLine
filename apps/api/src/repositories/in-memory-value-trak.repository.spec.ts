import { InMemoryValueTrakRepository } from './in-memory-value-trak.repository';
import { ValueTrakService } from '../value-trak.service';
import {
  EVIDENCE_SOURCE_SYSTEMS,
  outcomeMetricById,
  type ValueItemContributionClaim,
} from '@value-trak/types';

describe('InMemoryValueTrakRepository KPI rollups', () => {
  it('seeds major aerospace demo programs with contribution claims and evidence signals', () => {
    const repository = new InMemoryValueTrakRepository();
    const requiredPrograms = [
      'Production Completion Readiness',
      'Material Readiness and Supply Constraints',
      'MRB, BFE, and Working Capital Readiness',
      'Manufacturing Engineering Response',
      'MRO and AOG Service Readiness',
      'Factory Machine Readiness',
    ];

    expect(repository.listPrograms().map((program) => program.name)).toEqual(
      expect.arrayContaining(requiredPrograms),
    );

    for (const programName of requiredPrograms) {
      const program = repository
        .listPrograms()
        .find((candidate) => candidate.name === programName)!;
      const items = repository.listValueItems({ programIds: [program.id] });
      expect(items.length).toBeGreaterThan(0);
      expect(
        items.some((item) => (item.contributionClaims ?? []).length > 0),
      ).toBe(true);
      expect(
        items.some((item) =>
          (item.contributionClaims ?? []).some(
            (claim) => (claim.evidenceSignals ?? []).length > 0,
          ),
        ),
      ).toBe(true);
    }
  });

  it('seeds backdated benefit trend initiatives across canonical and dense demo programs', () => {
    const repository = new InMemoryValueTrakRepository();
    const canonicalPrograms = new Set([
      'Production Completion Readiness',
      'Material Readiness and Supply Constraints',
      'MRB, BFE, and Working Capital Readiness',
      'Manufacturing Engineering Response',
      'MRO and AOG Service Readiness',
      'Factory Machine Readiness',
    ]);

    for (const program of repository.listPrograms()) {
      const historicalInitiatives = repository
        .listInitiatives({ programIds: [program.id] })
        .filter((initiative) => initiative.startDate < '2026-01-01');
      const historicalTrendItems = repository
        .listValueItems({ programIds: [program.id] })
        .filter((item) => item.startDate < '2026-01-01');
      const requiredInitiatives = canonicalPrograms.has(program.name) ? 2 : 1;

      expect(historicalInitiatives.length).toBeGreaterThanOrEqual(
        requiredInitiatives,
      );
      expect(historicalTrendItems.length).toBeGreaterThanOrEqual(
        requiredHistoricalValueItemCount(requiredInitiatives),
      );
      expect(
        historicalTrendItems.every((item) =>
          (item.contributionClaims ?? []).some(
            (claim) =>
              Boolean(claim.attributionStrength) &&
              Boolean(claim.realizationStatus) &&
              Boolean(claim.reviewCadence) &&
              Boolean(claim.reviewOwner) &&
              (claim.evidenceSignals ?? []).some(
                (signal) =>
                  Boolean(signal.sourceLabel) && Boolean(signal.sourceSystem),
              ),
          ),
        ),
      ).toBe(true);
    }
  });

  it('seeds additional backdated contributor proof points for every demo program', () => {
    const repository = new InMemoryValueTrakRepository();
    const additionalHistoricalIds = [
      'value-historical-aog-dispatch-readiness',
      'value-historical-mrb-owner-followup',
      'value-historical-traveler-closure-cadence',
      'value-historical-dock-to-stock-recovery',
      'value-historical-fixture-readiness-response',
      'value-historical-maintenance-dispatch-readiness',
      'value-historical-customer-escalation-recovery',
      'value-historical-wing-receiving-recovery',
      'value-historical-machine-intervention-planning',
      'value-historical-line-two-clearance-readiness',
      'value-historical-structures-planning-clarity',
    ];
    const initiativeProgramIds = new Map(
      repository
        .listInitiatives()
        .map((initiative) => [initiative.id, initiative.programId]),
    );
    const items = repository
      .listValueItems()
      .filter((item) => additionalHistoricalIds.includes(item.id));
    const programIds = new Set(
      items.map((item) => initiativeProgramIds.get(item.initiativeId)),
    );

    expect(items.map((item) => item.id)).toEqual(
      expect.arrayContaining(additionalHistoricalIds),
    );
    expect(items).toHaveLength(additionalHistoricalIds.length);
    expect(programIds.size).toBe(repository.listPrograms().length);
    expect(items.every((item) => item.startDate < '2026-01-01')).toBe(true);
    expect(
      items.every(
        (item) =>
          !/implemented|completed integration|migrated|built api|created report|added screen/i.test(
            item.title,
          ),
      ),
    ).toBe(true);
    expect(
      items.every((item) =>
        (item.contributionClaims ?? []).some(
          (claim) =>
            ['realized', 'validated'].includes(claim.realizationStatus) &&
            Boolean(claim.reviewOwner) &&
            (claim.evidenceSignals ?? []).some(
              (signal) =>
                Boolean(signal.sourceLabel) &&
                Boolean(signal.sourceSystem) &&
                Boolean(signal.currentValue) &&
                signal.evidenceStrength !== 'weak',
            ),
        ),
      ),
    ).toBe(true);
  });

  it('keeps seeded primary KPI stories on real outcome and indicator evidence', () => {
    const repository = new InMemoryValueTrakRepository();
    const items = repository.listValueItems();

    expect(
      items.every((item) =>
        (item.contributionClaims ?? []).every(
          (claim) =>
            Boolean(claim.outcomeMetricId) &&
            (claim.leadingIndicatorIds?.length ?? 0) > 0 &&
            Boolean(claim.attributionStrength) &&
            Boolean(claim.realizationStatus),
        ),
      ),
    ).toBe(true);
    expect(
      items.some((item) =>
        (item.contributionClaims ?? []).some((claim) =>
          (claim.evidenceSignals ?? []).some((signal) =>
            /from \d|improved|reduced|down|increased|forecasted/i.test(
              signal.signalSummary,
            ),
          ),
        ),
      ),
    ).toBe(true);
    expect(JSON.stringify(items)).not.toMatch(/\+\d+\.\d impact/i);
  });

  it('keeps seeded program display names unique and business-facing', () => {
    const repository = new InMemoryValueTrakRepository();
    const names = repository.listPrograms().map((program) => program.name);
    const duplicateNames = names.filter(
      (name, index) => names.indexOf(name) !== index,
    );

    expect(duplicateNames).toEqual([]);
    expect(names).toEqual(
      expect.arrayContaining([
        'Production Completion Readiness - Final Assembly Line 2',
        'Material Readiness - Wing Line Constraint Cell',
        'Manufacturing Engineering Response - Structures',
        'Factory Machine Readiness - Critical Machining Cell',
      ]),
    );
  });

  it('gives every seeded program recent/upcoming value and KPI context', () => {
    const repository = new InMemoryValueTrakRepository();
    const today = '2026-05-09';
    const aerospaceManufacturingLanguage =
      /AOG|aircraft|supplier|material|MRB|BFE|completion|engineering|machine|customer|service|production|maintenance|inventory|quality|release|line|wing|structures/i;

    for (const program of repository.listPrograms()) {
      const initiatives = repository.listInitiatives({
        programIds: [program.id],
      });
      const items = repository.listValueItems({ programIds: [program.id] });

      expect(initiatives.length).toBeGreaterThan(0);
      expect(items.length).toBeGreaterThan(0);
      expect(items.some((item) => item.startDate <= today)).toBe(true);
      expect(items.some((item) => item.startDate > today)).toBe(true);
      expect(
        items.some(
          (item) =>
            item.kpiIds.length > 0 ||
            (item.contributionClaims ?? []).some((claim) =>
              Boolean(claim.outcomeMetricId),
            ),
        ),
      ).toBe(true);

      const visibleNarrative = [
        program.name,
        program.objective,
        program.description,
        ...initiatives.flatMap((initiative) => [
          initiative.title,
          initiative.description,
        ]),
        ...items.flatMap((item) => [item.title, item.outcomeStatement]),
      ].join(' ');

      expect(visibleNarrative).toMatch(aerospaceManufacturingLanguage);
    }
  });

  it('keeps seeded executive copy focused on business value instead of tool delivery', () => {
    const repository = new InMemoryValueTrakRepository();
    const internalDeliveryLanguage =
      /\b(dashboard|integration|migration|migrated|database|api|implemented|control tower|war room|sla|plm-to-mes|telemetry|automation)\b/i;
    const genericDemoLanguage =
      /improved visibility|enhanced tracking|workflow improvement|operational gains|improved operations|implemented dashboard|completed integration|improved tracking/i;
    const visibleCopy = [
      ...repository.listPrograms().flatMap((program) => [
        [`program ${program.id} name`, program.name],
        [`program ${program.id} objective`, program.objective],
        [`program ${program.id} description`, program.description],
      ]),
      ...repository.listInitiatives().flatMap((initiative) => [
        [`initiative ${initiative.id} title`, initiative.title],
        [`initiative ${initiative.id} description`, initiative.description],
      ]),
      ...repository.listValueItems().flatMap((item) => [
        [`value item ${item.id} title`, item.title],
        [`value item ${item.id} outcome`, item.outcomeStatement],
        [`value item ${item.id} input summary`, item.technicalInputSummary],
        [`value item ${item.id} evidence`, item.evidenceSummary],
      ]),
    ];

    expect(
      visibleCopy
        .filter(
          ([, text]) =>
            internalDeliveryLanguage.test(text ?? '') ||
            genericDemoLanguage.test(text ?? ''),
        )
        .map(([label, text]) => `${label}: ${text}`),
    ).toEqual([]);
  });

  it('seeds value items with linked outcome context and reviewable evidence metadata', () => {
    const repository = new InMemoryValueTrakRepository();
    const items = repository.listValueItems();

    expect(
      items.filter(
        (item) =>
          item.kpiIds.length === 0 &&
          (item.contributionClaims ?? []).length === 0,
      ),
    ).toEqual([]);

    const claims = items.flatMap((item) => item.contributionClaims ?? []);
    expect(claims.length).toBeGreaterThan(0);
    expect(
      claims.every(
        (claim) =>
          Boolean(claim.attributionStrength) &&
          Boolean(claim.realizationStatus) &&
          Boolean(claim.reviewCadence) &&
          Boolean(claim.reviewOwner),
      ),
    ).toBe(true);
    expect(
      claims.filter((claim) => claim.forecastedImpact && claim.additiveSafe),
    ).toEqual([]);

    const evidence = claims.flatMap((claim) => claim.evidenceSignals ?? []);
    const allowedSourceSystems = new Set<string>(EVIDENCE_SOURCE_SYSTEMS);
    expect(evidence.length).toBeGreaterThan(0);
    expect(
      evidence.every(
        (signal) =>
          Boolean(signal.sourceLabel) &&
          Boolean(signal.sourceSystem) &&
          allowedSourceSystems.has(signal.sourceSystem ?? '') &&
          Boolean(signal.timeWindow) &&
          Boolean(signal.freshness) &&
          Boolean(signal.reviewOwner) &&
          Boolean(signal.nextProofStep) &&
          Boolean(
            signal.operationalUnit ??
            signal.site ??
            signal.plant ??
            signal.productionLine ??
            signal.manufacturingCell ??
            signal.supplierName ??
            signal.productFamily ??
            signal.customerSegment,
          ) &&
          Boolean(signal.signalName) &&
          Boolean(signal.signalSummary) &&
          Boolean(
            signal.relatedLeadingIndicatorId ??
            signal.relatedOutcomeMetricId ??
            signal.unitOfMeasure,
          ) &&
          !/seeded dense portfolio proof point/i.test(signal.signalSummary),
      ),
    ).toBe(true);
  });

  it('seeds current quality and service-spares stories with source-backed aerospace context', () => {
    const repository = new InMemoryValueTrakRepository();
    const items = repository.listValueItems();
    const qualityStory = items.find(
      (item) => item.id === 'value-quality-escape-prevention-review',
    );
    const serviceSparesStory = items.find(
      (item) => item.id === 'value-service-spares-aog-readiness',
    );
    const qualityEvidence =
      qualityStory?.contributionClaims?.flatMap(
        (claim) => claim.evidenceSignals ?? [],
      ) ?? [];
    const serviceEvidence =
      serviceSparesStory?.contributionClaims?.flatMap(
        (claim) => claim.evidenceSignals ?? [],
      ) ?? [];

    expect(qualityStory).toEqual(
      expect.objectContaining({
        title: expect.stringContaining('Quality escape prevention'),
        kpiIds: expect.arrayContaining([
          'kpi-first-pass-yield',
          'kpi-rework-rate',
          'kpi-inspection-package-readiness',
        ]),
      }),
    );
    expect(qualityStory?.contributionClaims?.[0]).toEqual(
      expect.objectContaining({
        outcomeMetricId: 'outcome-first-pass-yield',
        attributionStrength: 'contributing',
        additiveSafe: false,
      }),
    );
    expect(qualityEvidence.map((signal) => signal.sourceSystem)).toEqual(
      expect.arrayContaining(['QMS', 'Quality Inspection']),
    );
    expect(
      qualityEvidence.every(
        (signal) =>
          signal.operationalUnit === 'Quality inspection and nonconformance' &&
          Boolean(signal.reviewOwner) &&
          Boolean(signal.nextProofStep),
      ),
    ).toBe(true);

    expect(serviceSparesStory).toEqual(
      expect.objectContaining({
        title: expect.stringContaining('AOG critical spares confirmed'),
        kpiIds: expect.arrayContaining([
          'kpi-service-parts-fill-rate',
          'kpi-service-parts-stockout-days',
          'kpi-first-time-fix-readiness',
        ]),
      }),
    );
    expect(serviceSparesStory?.contributionClaims?.[0]).toEqual(
      expect.objectContaining({
        outcomeMetricId: 'outcome-service-parts-fill-rate',
        attributionStrength: 'contributing',
        additiveSafe: false,
      }),
    );
    expect(serviceEvidence.map((signal) => signal.sourceSystem)).toEqual(
      expect.arrayContaining(['Inventory/Spares System', 'AOG Support Desk']),
    );
    expect(
      serviceEvidence.every(
        (signal) =>
          signal.customerSegment === 'Operators with urgent service events' &&
          Boolean(signal.reviewOwner) &&
          Boolean(signal.nextProofStep),
      ),
    ).toBe(true);
  });

  it('keeps dense machine visibility mappings centered on OEE and machine indicators', () => {
    const repository = new InMemoryValueTrakRepository();
    const program = repository
      .listPrograms()
      .find(
        (candidate) =>
          candidate.name ===
          'Factory Machine Readiness - Critical Machining Cell',
      )!;
    const items = repository.listValueItems({ programIds: [program.id] });
    const outcomeNames = new Set(
      items
        .flatMap((item) => item.contributionClaims ?? [])
        .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name),
    );

    expect(outcomeNames).toContain('OEE');
    expect(outcomeNames).not.toContain('Schedule Adherence');
    expect(outcomeNames).not.toContain('Supplier Commitment Performance');
  });

  it('exposes a work-instruction readiness starter in the managed template catalog', () => {
    const repository = new InMemoryValueTrakRepository();
    const template = repository
      .listTemplates()
      .find(
        (candidate) =>
          candidate.defaultTitle ===
          'Clearer work instructions for build execution',
      );

    expect(template).toEqual(
      expect.objectContaining({
        templateName: 'Improved quality and usability of work instructions',
        defaultOutcomeStatement: expect.stringContaining(
          'operator instructions',
        ),
        kpiTags: expect.arrayContaining([
          'Instruction Quality',
          'Routing Quality',
        ]),
      }),
    );
    expect(template?.suggestedKpis?.map((kpi) => kpi.label)).toEqual(
      expect.arrayContaining([
        'Work Instruction Accuracy / Usability',
        'Standard Work Adoption Rate',
        'Routing Accuracy',
      ]),
    );
    expect(template?.suggestedKpiKeywords).toEqual(
      expect.arrayContaining(['operator', 'traveler', 'plm', 'mes']),
    );
  });

  it('suggests contribution claims when creating a value item from a template', () => {
    const repository = new InMemoryValueTrakRepository();
    const template =
      repository
        .listTemplates()
        .find((candidate) =>
          `${candidate.templateName} ${candidate.defaultTitle}`.includes(
            'Material',
          ),
        ) ?? repository.listTemplates()[0];
    const initiative = repository
      .listInitiatives()
      .find((candidate) => candidate.businessAreaId === 'ba-supply')!;

    const item = repository.createValueItemFromTemplate(template.id, {
      initiativeId: initiative.id,
      startDate: '2026-05-01',
    });

    expect(item.contributionClaims?.[0]).toEqual(
      expect.objectContaining({
        outcomeMetricId: expect.any(String),
        attributionStrength: expect.any(String),
        realizationStatus: 'hypothesized',
        reviewCadence: expect.any(String),
      }),
    );
    expect(
      item.contributionClaims?.[0].leadingIndicatorIds?.length,
    ).toBeGreaterThan(0);
  });

  it('preserves embedded value-item claim payloads after normalized evidence persistence', () => {
    const repository = new InMemoryValueTrakRepository();
    const initiative = repository.listInitiatives()[0];
    const category = repository.listCategories()[0];
    const subtype = repository.listSubTypes(category.id)[0];
    const claim: ValueItemContributionClaim = {
      id: 'claim-normalized-payload-test',
      outcomeMetricId: 'outcome-schedule-adherence',
      leadingIndicatorIds: ['indicator-material-availability-start'],
      contributionType: 'risk_reduction',
      attributionStrength: 'contributing',
      claimSummary:
        'Material readiness review supports schedule-risk reduction.',
      valueHypothesis:
        'Earlier shortage context gives operations more time to protect the release plan.',
      leadershipInterpretation:
        'Keep this as contributing evidence until measured release results are reviewed.',
      realizationStatus: 'needs_validation',
      confidence: 'medium',
      reviewCadence: 'monthly',
      reviewOwner: 'Supply readiness lead',
      additiveSafe: false,
      evidenceSignalIds: ['evidence-normalized-payload-test'],
      evidenceSignals: [
        {
          id: 'evidence-normalized-payload-test',
          evidenceType: 'realization_review',
          signalName: 'Readiness review captured',
          signalSummary:
            'Work-release readiness review confirmed the shortage context is being used.',
          sourceLabel: 'Work-release readiness review',
          sourceSystem: 'Manual Review',
          timeWindow: '2026-05-03',
          confidence: 'medium',
          evidenceStrength: 'moderate',
        },
      ],
    };

    const created = repository.createValueItem({
      initiativeId: initiative.id,
      valueCategoryId: category.id,
      valueSubTypeId: subtype.id,
      title: 'Normalized evidence payload test',
      outcomeStatement:
        'Operations leaders can review shortage evidence without losing source context.',
      impactScore: 6,
      quantificationType: 'directional',
      confidenceLevel: 'medium',
      startDate: '2026-05-03',
      isPointInTime: true,
      contributionClaims: [claim],
    });
    const updated = repository.updateValueItem(created.id, {
      notes: 'Edited without resubmitting contribution claims.',
    });
    const listed = repository
      .listValueItems()
      .find((item) => item.id === created.id);

    expect(updated.contributionClaims?.[0].evidenceSignals?.[0]).toEqual(
      expect.objectContaining({
        id: 'evidence-normalized-payload-test',
        sourceLabel: 'Work-release readiness review',
        sourceSystem: 'Manual Review',
      }),
    );
    expect(listed?.contributionClaims?.[0]).toEqual(
      expect.objectContaining({
        id: 'claim-normalized-payload-test',
        evidenceSignalIds: ['evidence-normalized-payload-test'],
      }),
    );
  });

  it('updates program details while preserving rollup enrichment', () => {
    const repository = new InMemoryValueTrakRepository();
    const original = repository.listPrograms()[0];

    const updated = repository.updateProgram(original.id, {
      name: 'Updated portfolio story',
      sponsorName: 'VP Value Delivery',
    });

    expect(updated).toEqual(
      expect.objectContaining({
        id: original.id,
        name: 'Updated portfolio story',
        sponsorName: 'VP Value Delivery',
        valueItemCount: original.valueItemCount,
      }),
    );
    expect(repository.listPrograms()[0].name).toBe('Updated portfolio story');
  });

  it('rolls seeded KPI value measures into the dashboard summary', () => {
    const repository = new InMemoryValueTrakRepository();

    const dashboard = repository.dashboard({
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      programIds: 'program-supply-chain-optimization',
    });

    expect(dashboard.kpiAlignment.length).toBeGreaterThanOrEqual(3);
    expect(dashboard.kpiAlignment).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kpiName: 'Supplier Commitment Performance',
          unitOfMeasure: 'percent',
        }),
        expect.objectContaining({
          kpiName: 'Supplier Lead Time',
          unitOfMeasure: 'days',
        }),
        expect.objectContaining({
          kpiName: 'Material Readiness Rate',
          unitOfMeasure: '% ready',
        }),
      ]),
    );
    expect(
      dashboard.kpiAlignment.every((row) => row.linkedValueItemCount > 0),
    ).toBe(true);
    expect(
      dashboard.kpiAlignment.some((row) => (row.impactTotal ?? 0) > 0),
    ).toBe(true);
  });

  it('keeps confidence-filtered KPI rollups aligned to the visible value scope', () => {
    const repository = new InMemoryValueTrakRepository();

    const dashboard = repository.dashboard({
      startDate: '2026-04-01',
      endDate: '2026-12-31',
      programIds: 'program-supply-chain-optimization',
      confidence: 'medium',
    });
    const visibleItems = repository.listValueItems({
      startDate: '2026-04-01',
      endDate: '2026-12-31',
      programIds: ['program-supply-chain-optimization'],
      confidence: 'medium',
    });

    const visibleKpiIds = new Set(visibleItems.flatMap((item) => item.kpiIds));

    expect(dashboard.totals.valueItemCount).toBe(visibleItems.length);
    expect(
      dashboard.kpiAlignment.every((row) => visibleKpiIds.has(row.kpiId)),
    ).toBe(true);
  });

  it('assembles a program detail value workspace with hierarchy and KPI rollups', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);

    const detail = await service.getProgramDetail('program-mro-readiness');

    expect(detail.program.name).toBe('MRO and AOG Service Readiness');
    expect(detail.rollup.totalInitiatives).toBeGreaterThanOrEqual(2);
    expect(detail.rollup.incrementalValueItems).toBeGreaterThanOrEqual(3);
    expect(detail.rollup.kpiMeasuresImpacted).toBeGreaterThanOrEqual(3);
    expect(detail.program.initiatives[0]).toHaveProperty('valueMarkers');
    expect(detail.kpiRollups[0]).toEqual(
      expect.objectContaining({
        relatedValueItemCount: expect.any(Number),
        averageImpactScore: expect.any(Number),
      }),
    );
  });

  it('resolves every listed program id through the detail payload', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);

    const listedPrograms = repository.listPrograms();
    const details = await Promise.all(
      listedPrograms.map((program) => service.getProgramDetail(program.id)),
    );

    expect(details.map((detail) => detail.program.id)).toEqual(
      listedPrograms.map((program) => program.id),
    );
    expect(
      details.every((detail) =>
        detail.program.initiatives.every(
          (initiative) => initiative.programId === detail.program.id,
        ),
      ),
    ).toBe(true);
  });

  it('refreshes program detail hierarchy after creating a child initiative', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);
    const before = await service.getProgramDetail('program-mro-readiness');
    const parent = before.program.initiatives.find(
      (initiative) => !initiative.parentInitiativeId,
    )!;

    const child = await service.createInitiative({
      programId: before.program.id,
      parentInitiativeId: parent.id,
      title: 'Program-scoped readiness child',
      shortTitle: 'Readiness child',
      description:
        'A nested readiness phase created from the Program Detail workbench.',
      initiativeType: 'enhancement',
      status: 'planned',
      businessAreaId: parent.businessAreaId,
      sponsorName: parent.sponsorName,
      beneficiarySummary: parent.beneficiarySummary,
      startDate: parent.startDate,
      endDate: parent.endDate,
    });
    const after = await service.getProgramDetail(before.program.id);

    expect(after.rollup.childInitiatives).toBe(
      before.rollup.childInitiatives + 1,
    );
    expect(after.program.initiatives).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: child.id,
          programId: before.program.id,
          parentInitiativeId: parent.id,
        }),
      ]),
    );
  });

  it('prevents linking a child initiative to a second parent without unlinking first', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);
    const program = await service.getProgramDetail('program-mro-readiness');
    const [firstParent, secondParent] = program.program.initiatives.filter(
      (initiative) => !initiative.parentInitiativeId,
    );
    const child = await service.createInitiative({
      programId: program.program.id,
      parentInitiativeId: firstParent.id,
      title: 'Connected service readiness phase',
      shortTitle: 'Service readiness phase',
      description:
        'A nested phase that should only belong to one parent at a time.',
      initiativeType: 'enhancement',
      status: 'planned',
      businessAreaId: firstParent.businessAreaId,
      sponsorName: firstParent.sponsorName,
      beneficiarySummary: firstParent.beneficiarySummary,
      startDate: firstParent.startDate,
      endDate: firstParent.endDate,
    });

    await expect(
      service.updateInitiative(child.id, {
        parentInitiativeId: secondParent.id,
      }),
    ).rejects.toThrow(
      'This initiative already has a parent. Remove the current parent link before attaching it elsewhere.',
    );
  });

  it('prevents moving a parent initiative into another program while children still depend on it', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);
    const sourceProgram = await service.getProgramDetail(
      'program-mro-readiness',
    );
    const parent = sourceProgram.program.initiatives.find(
      (initiative) => !initiative.parentInitiativeId,
    )!;
    await service.createInitiative({
      programId: sourceProgram.program.id,
      parentInitiativeId: parent.id,
      title: 'MRO child dependency',
      shortTitle: 'MRO child',
      description:
        'A nested workstream that keeps the parent anchored in the same program.',
      initiativeType: 'enhancement',
      status: 'planned',
      businessAreaId: parent.businessAreaId,
      sponsorName: parent.sponsorName,
      beneficiarySummary: parent.beneficiarySummary,
      startDate: parent.startDate,
      endDate: parent.endDate,
    });
    const destinationProgram = repository
      .listPrograms()
      .find((candidate) => candidate.id !== sourceProgram.program.id)!;

    await expect(
      service.updateInitiative(parent.id, { programId: destinationProgram.id }),
    ).rejects.toThrow(
      'Move or unlink child initiatives before changing this parent initiative to another program.',
    );
  });

  it('refreshes program detail proof points after creating a program-scoped value item', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);
    const before = await service.getProgramDetail('program-mro-readiness');
    const initiative = before.program.initiatives[0];
    const category = repository.listCategories()[0];
    const kpi = repository.listKpis()[0];

    const item = await service.createValueItem({
      initiativeId: initiative.id,
      valueCategoryId: category.id,
      title: 'Program-scoped proof point',
      outcomeStatement:
        'Teams can see program value evidence immediately after saving a proof point.',
      impactScore: 8.4,
      quantificationType: 'qualitative',
      confidenceLevel: 'medium',
      beneficiaryType: 'enterprise_leadership',
      startDate: '2026-06-15',
      isPointInTime: true,
      kpiIds: [kpi.id],
    });
    const after = await service.getProgramDetail(before.program.id);
    const refreshedInitiative = after.program.initiatives.find(
      (candidate) => candidate.id === initiative.id,
    )!;

    expect(after.rollup.incrementalValueItems).toBe(
      before.rollup.incrementalValueItems + 1,
    );
    expect(refreshedInitiative.valueMarkers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: item.id,
          title: 'Program-scoped proof point',
        }),
      ]),
    );
    expect(after.kpiRollups.some((rollup) => rollup.kpiId === kpi.id)).toBe(
      true,
    );
  });

  it('validates contributor value-item references before create', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);
    const initiative = repository.listInitiatives()[0];
    const category = repository.listCategories()[0];
    const unrelatedSubtype = repository
      .listSubTypes()
      .find((subtype) => subtype.valueCategoryId !== category.id)!;

    const baseInput = {
      initiativeId: initiative.id,
      valueCategoryId: category.id,
      title: 'Contributor proof point validation',
      outcomeStatement:
        'Contributors can save business-value proof only against valid roadmap context.',
      impactScore: 6,
      quantificationType: 'qualitative' as const,
      confidenceLevel: 'medium' as const,
      startDate: '2026-07-01',
      isPointInTime: true,
      kpiIds: [] as string[],
    };

    await expect(
      service.createValueItem({
        ...baseInput,
        initiativeId: 'initiative-does-not-exist',
      }),
    ).rejects.toThrow('Initiative initiative-does-not-exist was not found.');
    await expect(
      service.createValueItem({
        ...baseInput,
        valueSubTypeId: unrelatedSubtype.id,
      }),
    ).rejects.toThrow(
      'Value subtype must belong to the selected value category.',
    );
    await expect(
      service.createValueItem({
        ...baseInput,
        kpiIds: ['kpi-does-not-exist'],
      }),
    ).rejects.toThrow('KPI kpi-does-not-exist was not found.');
  });

  it('supports partial value-item updates and clearing optional template context', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);
    const template = repository.listTemplates({ hasSuggestedKpis: true })[0];
    const initiative = repository.listInitiatives()[0];
    const item = repository.createValueItemFromTemplate(template.id, {
      initiativeId: initiative.id,
      startDate: '2026-05-01',
    });

    const updated = await service.updateValueItem(item.id, {
      notes:
        'Contributor edited the proof narrative without changing the core value.',
      sourceTemplateId: null,
      valueSubTypeId: null,
      kpiIds: [],
    });
    const listed = repository
      .listValueItems()
      .find((candidate) => candidate.id === item.id);

    expect(updated).toEqual(
      expect.objectContaining({
        id: item.id,
        title: item.title,
        outcomeStatement: item.outcomeStatement,
        notes:
          'Contributor edited the proof narrative without changing the core value.',
        kpiIds: [],
      }),
    );
    expect(updated.sourceTemplateId).toBeUndefined();
    expect(updated.sourceTemplateTitle).toBeUndefined();
    expect(updated.createdFromTemplateAt).toBeUndefined();
    expect(updated.valueSubTypeId).toBeUndefined();
    expect(listed?.sourceTemplateId).toBeUndefined();
    expect(listed?.valueSubTypeId).toBeUndefined();
  });

  it('rejects value-item date ranges that would confuse forecast and actual timing', async () => {
    const repository = new InMemoryValueTrakRepository();
    const service = new ValueTrakService(repository);
    const initiative = repository.listInitiatives()[0];
    const category = repository.listCategories()[0];

    await expect(
      service.createValueItem({
        initiativeId: initiative.id,
        valueCategoryId: category.id,
        title: 'Invalid timing proof point',
        outcomeStatement:
          'Timing validation keeps the value story aligned to the timeline.',
        impactScore: 6,
        quantificationType: 'qualitative',
        startDate: '2026-08-01',
        endDate: '2026-07-31',
        isPointInTime: false,
      }),
    ).rejects.toThrow(
      'Value item end date must be on or after the start date.',
    );

    await expect(
      service.createValueItem({
        initiativeId: initiative.id,
        valueCategoryId: category.id,
        title: 'Invalid point timing proof point',
        outcomeStatement:
          'Point-in-time proof should not accidentally become a span.',
        impactScore: 6,
        quantificationType: 'qualitative',
        startDate: '2026-08-01',
        endDate: '2026-08-15',
        isPointInTime: true,
      }),
    ).rejects.toThrow(
      'Point-in-time value items can only use the same start and end date.',
    );
  });
});

function requiredHistoricalValueItemCount(requiredInitiatives: number) {
  return requiredInitiatives * 2;
}

describe('InMemoryValueTrakRepository governance repair actions', () => {
  it('lists and creates persisted repair actions with audit semantics', () => {
    const repository = new InMemoryValueTrakRepository();
    const initial = repository.listRepairActions({ includeResolved: true });

    expect(initial.length).toBeGreaterThan(0);
    expect(initial[0].auditEvents.length).toBeGreaterThan(0);
    expect(initial.every((action) => action.scopeType !== undefined)).toBe(
      true,
    );

    const created = repository.createRepairAction({
      scopeType: 'value_item',
      scopeId: 'value-material-availability-work-release',
      issueType: 'missing_evidence',
      title: 'Evidence needed for work-release material story',
      description:
        'The material readiness story needs governed evidence before the next executive readout.',
      recommendedNextStep:
        'Attach measured material availability proof from the work-release review.',
      priority: 'high',
      ownerName: 'Material evidence owner',
      dueDate: '2026-06-01',
      actorName: 'Test reviewer',
      valueItemId: 'value-material-availability-work-release',
      businessContext: 'Material Readiness / Schedule Adherence',
    });

    expect(
      repository
        .listRepairActions({ includeResolved: true })
        .map((action) => action.id),
    ).toContain(created.id);
    expect(created.status).toBe('assigned');
    expect(created.ownerName).toBe('Material evidence owner');
    expect(created.dueDate).toBe('2026-06-01');
    expect(created.auditEvents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventType: 'created',
          actorName: 'Test reviewer',
        }),
        expect.objectContaining({
          eventType: 'assigned',
          actorName: 'Test reviewer',
        }),
      ]),
    );
  });

  it('assigns, records review, resolves, and reopens repair actions', () => {
    const repository = new InMemoryValueTrakRepository();
    const action = repository.listRepairActions({ includeResolved: true })[0];

    const assigned = repository.updateRepairAction(action.id, {
      ownerName: 'Operations review owner',
      dueDate: '2026-06-20',
      note: 'Assigned owner for evidence validation.',
      actorName: 'Jane Value',
    });
    expect(assigned.status).toBe('assigned');
    expect(assigned.ownerName).toBe('Operations review owner');
    expect(assigned.dueDate).toBe('2026-06-20');
    expect(
      assigned.auditEvents.some((event) => event.eventType === 'assigned'),
    ).toBe(true);

    const nextProofDate = repository.updateRepairAction(action.id, {
      dueDate: '2026-06-25',
      note: 'Next proof step moved to the supplier readiness review.',
      actorName: 'Jane Value',
    });
    expect(nextProofDate.dueDate).toBe('2026-06-25');
    expect(nextProofDate.auditEvents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventType: 'review_recorded',
          note: 'Next proof step moved to the supplier readiness review.',
          actorName: 'Jane Value',
        }),
      ]),
    );

    const reviewed = repository.recordRepairActionReview(action.id, {
      note: 'Review recorded; source evidence is being refreshed.',
      actorName: 'Jane Value',
    });
    expect(reviewed.status).toBe('in_review');
    expect(reviewed.auditEvents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventType: 'review_recorded',
          note: 'Review recorded; source evidence is being refreshed.',
          actorName: 'Jane Value',
        }),
      ]),
    );

    const resolved = repository.updateRepairAction(action.id, {
      status: 'resolved',
      note: 'Resolved with evidence.',
      actorName: 'Jane Value',
    });
    expect(resolved.status).toBe('resolved');
    expect(resolved.resolvedAt).toBeTruthy();
    expect(
      repository.listRepairActions().map((candidate) => candidate.id),
    ).not.toContain(action.id);

    const reopened = repository.updateRepairAction(action.id, {
      status: 'reopened',
      note: 'Reopened for follow-up.',
      actorName: 'Jane Value',
    });
    expect(reopened.status).toBe('reopened');
    expect(reopened.reopenedAt).toBeTruthy();
    expect(reopened.resolvedAt).toBeUndefined();
    expect(
      reopened.auditEvents.some((event) => event.eventType === 'reopened'),
    ).toBe(true);
  });

  it('mutates contribution claim review fields and evidence signals through narrow governance endpoints', () => {
    const repository = new InMemoryValueTrakRepository();
    const action = repository
      .listRepairActions({ includeResolved: true })
      .find(
        (candidate) => candidate.contributionClaimId && candidate.valueItemId,
      )!;

    const claimPatched = repository.patchContributionClaimReview(
      action.valueItemId!,
      action.contributionClaimId!,
      {
        status: 'in_progress',
        attribution: 'contributing',
        confidence: 'high',
        reviewCadence: 'monthly',
        lastReviewedAt: '2026-05-03',
        nextReviewAt: '2026-06-03',
        reviewNotes:
          'Operations review confirmed the claim should remain attribution-safe.',
        actorName: 'Jane Value',
      },
    );
    const patchedClaim = claimPatched.contributionClaims?.find(
      (claim) => claim.id === action.contributionClaimId,
    );

    expect(patchedClaim).toEqual(
      expect.objectContaining({
        realizationStatus: 'in_progress',
        confidence: 'high',
        lastReviewedDate: '2026-05-03',
        nextReviewDate: '2026-06-03',
      }),
    );
    expect(patchedClaim?.revisionHistory?.length).toBeGreaterThan(0);

    const withNewEvidence = repository.addEvidenceSignal(
      action.valueItemId!,
      action.contributionClaimId!,
      {
        signalName: 'Material availability review captured',
        signalSummary:
          'Work-release review captured material availability before release for the pilot line.',
        evidenceType: 'realization_review',
        sourceLabel: 'Work-release readiness review',
        sourceSystem: 'Manual Review',
        freshness: 'current',
        operationalUnit: 'Material readiness control',
        productionLine: 'Final assembly work release',
        reviewOwner: 'Supply readiness lead',
        nextProofStep: 'Attach measured availability after two cycles.',
        evidenceStrength: 'moderate',
        confidence: 'medium',
        displayValue: 'Review evidence captured',
        repairActionId: action.id,
      },
    );
    const claimWithEvidence = withNewEvidence.contributionClaims?.find(
      (claim) => claim.id === action.contributionClaimId,
    );
    const addedEvidence = claimWithEvidence?.evidenceSignals?.find(
      (signal) => signal.signalName === 'Material availability review captured',
    );

    expect(addedEvidence).toEqual(
      expect.objectContaining({
        sourceSystem: 'Manual Review',
        operationalUnit: 'Material readiness control',
        nextProofStep: 'Attach measured availability after two cycles.',
        evidenceStrength: 'moderate',
      }),
    );

    const evidencePatched = repository.patchEvidenceSignal(
      action.valueItemId!,
      action.contributionClaimId!,
      addedEvidence!.id,
      {
        sourceLabel: 'Monthly work-release readiness review',
        sourceSystem: 'Inventory/Spares System',
        freshness: 'current',
        operationalUnit: 'Inventory readiness control',
        reviewOwner: 'Inventory readiness owner',
        nextProofStep:
          'Refresh the inventory readiness extract before briefing.',
        evidenceStrength: 'strong',
        notes: 'Source label refined for executive story audit.',
      },
    );
    const finalSignal = evidencePatched.contributionClaims
      ?.find((claim) => claim.id === action.contributionClaimId)
      ?.evidenceSignals?.find((signal) => signal.id === addedEvidence!.id);

    expect(finalSignal).toEqual(
      expect.objectContaining({
        sourceLabel: 'Monthly work-release readiness review',
        sourceSystem: 'Inventory/Spares System',
        operationalUnit: 'Inventory readiness control',
        reviewOwner: 'Inventory readiness owner',
        nextProofStep:
          'Refresh the inventory readiness extract before briefing.',
        evidenceStrength: 'strong',
      }),
    );
  });
});

describe('InMemoryValueTrakRepository value template catalog', () => {
  it('filters templates by search text, KPI family, evidence, measure style, and source', () => {
    const repository = new InMemoryValueTrakRepository();
    const cycleTimeTemplates = repository.listTemplates({
      search: 'cycle',
      kpiTag: 'Cycle Time',
      evidenceType: 'Estimated',
      measureStyle: 'Partially Quantified',
      onlySeeded: true,
      hasSuggestedKpis: true,
    });

    expect(cycleTimeTemplates.length).toBeGreaterThan(0);
    expect(
      cycleTimeTemplates.every(
        (template) =>
          template.isSeeded !== false &&
          template.evidenceType === 'Estimated' &&
          template.measureStyle === 'Partially Quantified' &&
          (template.kpiTags ?? []).includes('Cycle Time') &&
          (template.suggestedKpis?.length ?? 0) > 0,
      ),
    ).toBe(true);
  });

  it('finds the certification readiness pattern through release and conformity terms', () => {
    const repository = new InMemoryValueTrakRepository();
    const title = 'Certification readiness surfaced before release risk';

    for (const search of [
      'certification',
      'conformity',
      'FAA',
      'AS9100',
      'airworthiness',
    ]) {
      expect(
        repository
          .listTemplates({ search, onlySeeded: true })
          .some((template) => template.defaultTitle === title),
      ).toBe(true);
    }

    const template = repository
      .listTemplates({ search: 'conformity', onlySeeded: true })
      .find((candidate) => candidate.defaultTitle === title);

    expect(template?.valueCategoryId).toBe('cat-completion');
    expect(template?.kpiTags).toContain('Completion');
    expect(template?.suggestedKpis?.map((kpi) => kpi.label)).toContain(
      'Final Acceptance Cycle Time',
    );
  });

  it('finds the supplier commitment recovery pattern through PO and supplier portal terms', () => {
    const repository = new InMemoryValueTrakRepository();
    const title = 'Faster shortage recovery from supplier commitment gaps';

    for (const search of [
      'supplier commitment',
      'purchase order',
      'ASN',
      'Supplier Portal',
    ]) {
      expect(
        repository
          .listTemplates({ search, onlySeeded: true })
          .some((template) => template.defaultTitle === title),
      ).toBe(true);
    }

    const template = repository
      .listTemplates({ search: 'supplier portal', onlySeeded: true })
      .find((candidate) => candidate.defaultTitle === title);

    expect(template?.valueCategoryId).toBe('cat-supply-chain');
    expect(template?.valueSubTypeId).toBe('sub-supplier-visibility');
    expect(template?.suggestedKpis?.map((kpi) => kpi.label)).toEqual(
      expect.arrayContaining([
        'Past-Due PO Lines',
        'PO Confirmation Cycle Time',
        'ASN Accuracy',
        'Supplier Slip Warning Days',
      ]),
    );
  });

  it('creates categories, subtypes, and custom templates with suggested KPI metadata', () => {
    const repository = new InMemoryValueTrakRepository();
    const category = repository.createCategory({
      categoryName: 'Commercial Value Realization',
      shortName: 'Commercial Value',
      description: 'Revenue and customer-facing business value templates.',
    });
    const subtype = repository.createSubType({
      valueCategoryId: category.id,
      subtypeName: 'Renewal Risk Reduction',
      shortName: 'Renewal Risk',
      description: 'Templates for reducing avoidable renewal risk.',
    });
    const template = repository.createTemplate({
      valueCategoryId: category.id,
      valueSubTypeId: subtype.id,
      defaultTitle: 'Reduced renewal escalation risk',
      shortTitle: 'Reduced renewal risk',
      defaultOutcomeStatement:
        'Customer teams can identify renewal risk earlier and coordinate executive intervention before value leakage grows.',
      defaultQuantificationType: 'quantified',
      defaultBeneficiaryType: 'customer_operator',
      impactTypes: ['Revenue', 'Customer', 'Risk'],
      evidenceType: 'Forecast',
      measureStyle: 'Quantified',
      kpiTags: ['SLA', 'Customer'],
      suggestedKpis: [
        {
          key: 'renewal_escalations',
          label: 'Renewal escalation volume',
          unitOfMeasure: 'count',
          direction: 'decrease',
        },
      ],
    });

    expect(category.shortName).toBe('Commercial Value');
    expect(subtype.shortName).toBe('Renewal Risk');
    expect(template).toEqual(
      expect.objectContaining({
        isSeeded: false,
        version: 1,
        shortTitle: 'Reduced renewal risk',
        kpiTags: ['SLA', 'Customer'],
      }),
    );
    expect(template.suggestedKpis?.[0].label).toBe('Renewal escalation volume');
  });

  it('increments template versions on edit and duplicates seeded templates into custom templates', () => {
    const repository = new InMemoryValueTrakRepository();
    const seeded = repository.listTemplates({ onlySeeded: true })[0];
    const duplicate = repository.duplicateTemplate(seeded.id);
    const updated = repository.updateTemplate(duplicate.id, {
      defaultTitle: 'Reduced manual reconciliation time',
      shortTitle: 'Reduced reconciliation time',
    });

    expect(duplicate.isSeeded).toBe(false);
    expect(duplicate.version).toBe(1);
    expect(updated.version).toBe(2);
    expect(updated.defaultTitle).toBe('Reduced manual reconciliation time');
    expect(updated.shortTitle).toBe('Reduced reconciliation time');
  });

  it('creates value item snapshots that do not change after template edits', () => {
    const repository = new InMemoryValueTrakRepository();
    const template = repository.listTemplates({ hasSuggestedKpis: true })[0];
    const initiative = repository.listInitiatives()[0];
    const item = repository.createValueItemFromTemplate(template.id, {
      initiativeId: initiative.id,
      startDate: '2026-05-01',
    });

    const edited = repository.updateTemplate(template.id, {
      defaultTitle: 'A newer future-use template title',
      defaultOutcomeStatement:
        'A newer outcome statement for future snapshots only.',
    });
    const currentItem = repository
      .listValueItems()
      .find((candidate) => candidate.id === item.id);

    expect(edited.version).toBe((template.version ?? 1) + 1);
    expect(currentItem).toEqual(
      expect.objectContaining({
        title: template.shortTitle ?? template.defaultTitle,
        outcomeStatement: template.defaultOutcomeStatement,
        sourceTemplateId: template.id,
        sourceTemplateVersion: template.version ?? 1,
        sourceTemplateTitle: template.shortTitle ?? template.defaultTitle,
        createdFromTemplateAt: expect.any(String),
      }),
    );
  });
});
