import { expect, test } from "@playwright/test";

test.describe("Outcome Mapping workbench", () => {
  test("renders route, navigation, tabs, cards, gaps, rules, coverage, ledger, Program Gallery, and Review Pack readiness contexts", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("ivt.darkMode", "true");
    });
    await page.route("**/api/v1/outcome-mapping", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            summary: {
              businessOutcomeCount: 6,
              activeContributionClaimCount: 12,
              leadingIndicatorCount: 18,
              evidenceSignalCount: 25,
              claimsNeedingReviewCount: 3,
              briefingReadyClaimCount: 4,
              outcomesWithoutContributorsCount: 1,
              staleEvidenceCount: 2,
            },
            outcomes: [
              {
                outcomeId: "outcome-schedule-adherence",
                outcomeName: "Schedule Adherence",
                operatingDomain: "Production",
                businessCapability: "Production",
                systemOfRecord: "MES / Operations BI",
                unitOfMeasure: "percent",
                unitLabel: "Percent",
                lagType: "lagging",
                updateCadence: "Monthly",
                influencedByProgramCount: 1,
                influencedByInitiativeCount: 1,
                influencedByValueItemCount: 1,
                uniqueProgramCount: 1,
                uniqueInitiativeCount: 1,
                uniqueValueItemCount: 1,
                uniqueContributionClaimCount: 1,
                uniqueEvidenceSignalCount: 1,
                primaryReviewReadiness: "Ready for Briefing",
                reviewWarnings: [],
                isBriefingReady: true,
                isMapped: true,
                hasActiveContributors: true,
                hasStaleEvidence: false,
                hasForecastWithoutObservedSignal: false,
                hasValidationNeeded: false,
                hasEvidenceNeeded: false,
                leadingIndicators: [
                  {
                    id: "indicator-material-availability-start",
                    name: "Material Availability at Start of Work",
                    unitOfMeasure: "percent",
                    unitLabel: "Percent",
                    sourceSystem: "MES",
                  },
                ],
                evidenceMix: [{ label: "Measured", count: 1 }],
                evidenceTypeMix: [{ label: "Measured", count: 1 }],
                signalRoleMix: [{ label: "Readiness Signal", count: 1 }],
                attributionMix: [{ label: "Contributing", count: 1 }],
                attributionStrengthMix: [{ label: "Contributing", count: 1 }],
                contributionTypeMix: [{ label: "Risk Reduction", count: 1 }],
                realizationStatusMix: [
                  { label: "Partially Realized", count: 1 },
                ],
                reviewFlags: [],
                topLinkedPrograms: [
                  {
                    id: "program-material-readiness",
                    name: "Material Readiness and Supply Constraints",
                    subtitle: "Reduce production disruption.",
                    status: "active",
                  },
                ],
                topLinkedInitiatives: [
                  {
                    id: "initiative-material-constraints",
                    name: "Aircraft-Level Material Constraint Visibility",
                    subtitle: "Expose shortage risk.",
                    status: "in_progress",
                  },
                ],
                topLinkedValueItems: [
                  {
                    id: "value-material-warning-days",
                    name: "Shortage risk flagged 14 days before line impact",
                    subtitle:
                      "Production control can see shortage risk earlier.",
                    status: "high",
                  },
                ],
                allLinkedPrograms: [
                  {
                    id: "program-material-readiness",
                    name: "Material Readiness and Supply Constraints",
                    subtitle: "Reduce production disruption.",
                    status: "active",
                  },
                ],
                allLinkedInitiatives: [
                  {
                    id: "initiative-material-constraints",
                    name: "Aircraft-Level Material Constraint Visibility",
                    subtitle: "Expose shortage risk.",
                    status: "in_progress",
                  },
                ],
                allLinkedValueItems: [
                  {
                    id: "value-material-warning-days",
                    name: "Shortage risk flagged 14 days before line impact",
                    subtitle:
                      "Production control can see shortage risk earlier.",
                    status: "high",
                  },
                ],
                linkedPrograms: [
                  {
                    id: "program-material-readiness",
                    name: "Material Readiness and Supply Constraints",
                    subtitle: "Reduce production disruption.",
                    status: "active",
                  },
                ],
                linkedInitiatives: [
                  {
                    id: "initiative-material-constraints",
                    name: "Aircraft-Level Material Constraint Visibility",
                    subtitle: "Expose shortage risk.",
                    status: "in_progress",
                  },
                ],
                linkedValueItems: [
                  {
                    id: "value-material-warning-days",
                    name: "Shortage risk flagged 14 days before line impact",
                    subtitle:
                      "Production control can see shortage risk earlier.",
                    status: "high",
                  },
                ],
                contributionClaims: [
                  {
                    id: "claim-material",
                    outcomeMetricId: "outcome-schedule-adherence",
                    outcomeName: "Schedule Adherence",
                    programName:
                      "Material Readiness and Supply Constraints",
                    initiativeName:
                      "Aircraft-Level Material Constraint Visibility",
                    valueItemTitle: "Shortage risk flagged 14 days before line impact",
                    linkedLeadingIndicatorNames: [
                      "Shortage Advance Warning Days",
                    ],
                    contributionType: "risk_reduction",
                    contributionTypeLabel: "Risk Reduction",
                    attributionStrength: "contributing",
                    attributionStrengthLabel: "Contributing",
                    realizationStatus: "partially_realized",
                    realizationStatusLabel: "Partially Realized",
                    confidence: "high",
                    reviewCadence: "monthly",
                    reviewCadenceLabel: "Monthly",
                    evidenceCount: 1,
                    evidenceMix: [{ label: "Measured", count: 1 }],
                    reviewFlags: ["Review Needed"],
                    briefingReadiness: "Ready for Briefing",
                    recommendedExecutiveInterpretation:
                      "Measured evidence shows shortage risk is visible earlier, and the work is contributing to Schedule Adherence.",
                  },
                ],
                strongestEvidenceSignals: [
                  {
                    evidenceId: "evidence-material-warning",
                    id: "evidence-material-warning",
                    label: "Shortage warning days",
                    signalName: "Shortage warning days",
                    signalSummary: "Shortage risk flagged 14 days before line impact.",
                    evidenceType: "measured",
                    evidenceTypeLabel: "Measured",
                    evidenceTypeDisplay: "Measured",
                    signalRole: "Readiness Signal",
                    linkedClaimCount: 1,
                    isStale: false,
                    displayValue: "14 days earlier",
                    unitOfMeasure: "days",
                    timeWindow: "2026-04-15",
                    sourceLabel: "ERP readiness review",
                    sourceSystem: "ERP",
                    confidence: "high",
                    evidenceStrength: "strong",
                    freshness: "current",
                  },
                ],
                executiveSummary:
                  "Measured shortage and blocker signals show roadmap work is improving schedule protection through earlier material visibility and completion-risk control.",
                primaryOutcomeChain: {
                  roadmapWorkLabel: "Shortage risk flagged 14 days before line impact",
                  leadingIndicatorLabel:
                    "Material Availability at Start of Work",
                  outcomeLabel: "Schedule Adherence",
                },
                executiveInterpretation:
                  "This work reduces schedule disruption by exposing material constraints earlier and connecting shortage risk to aircraft-level work plans.",
              },
              {
                outcomeId: "outcome-oee",
                outcomeName: "OEE",
                operatingDomain: "Operations Technology",
                businessCapability: "Operations Technology",
                systemOfRecord: "IoT Platform / Operations BI",
                unitOfMeasure: "oee_percent",
                unitLabel: "OEE Percent",
                lagType: "lagging",
                updateCadence: "Weekly",
                influencedByProgramCount: 0,
                influencedByInitiativeCount: 0,
                influencedByValueItemCount: 0,
                uniqueProgramCount: 0,
                uniqueInitiativeCount: 0,
                uniqueValueItemCount: 0,
                uniqueContributionClaimCount: 0,
                uniqueEvidenceSignalCount: 0,
                primaryReviewReadiness: "No Active Contributor",
                reviewWarnings: [],
                isBriefingReady: false,
                isMapped: false,
                hasActiveContributors: false,
                hasStaleEvidence: false,
                hasForecastWithoutObservedSignal: false,
                hasValidationNeeded: false,
                hasEvidenceNeeded: true,
                leadingIndicators: [],
                evidenceMix: [],
                evidenceTypeMix: [],
                signalRoleMix: [],
                attributionMix: [],
                attributionStrengthMix: [],
                contributionTypeMix: [],
                realizationStatusMix: [],
                reviewFlags: [],
                topLinkedPrograms: [],
                topLinkedInitiatives: [],
                topLinkedValueItems: [],
                allLinkedPrograms: [],
                allLinkedInitiatives: [],
                allLinkedValueItems: [],
                linkedPrograms: [],
                linkedInitiatives: [],
                linkedValueItems: [],
                contributionClaims: [],
                strongestEvidenceSignals: [],
                executiveSummary:
                  "No active roadmap contribution has been mapped yet. Treat this as an available outcome area, not an OutcomeLine-owned enterprise measure baseline.",
                executiveInterpretation:
                  "No active roadmap contribution has been mapped yet. Treat this as an available outcome area, not an OutcomeLine-owned enterprise measure baseline.",
              },
            ],
            gaps: [
              {
                gapId: "gap-claims-without-evidence",
                gapType: "claims_without_evidence",
                title: "Claims Without Evidence",
                severity: "high",
                count: 9,
                affectedProgramNames: ["Production Completion Readiness"],
                affectedOutcomeNames: ["Aircraft Delivery Performance"],
                affectedRecordSamples: ["Draft aircraft release risk briefing"],
                recommendedAction:
                  "Add measured, estimated, observed, or qualitative evidence before briefing.",
                actionLabel: "Add evidence",
                isActionEnabled: false,
              },
            ],
            templateRules: [
              {
                ruleId: "rule-material-readiness",
                templateName: "Material Readiness",
                valueCategory: "Supply Chain / Material Readiness",
                templateFamily: "Supply constraint visibility",
                operatingDomain: "Production",
                domainDescription:
                  "Rules for supplier commitments, shortages, material availability, and aircraft-level schedule risk.",
                usedWhen:
                  "Used when value language references part shortages, material availability before work release, ASN accuracy, past-due PO lines, or shortage warning.",
                likelyOutcomeNames: [
                  "Schedule Adherence",
                  "Aircraft Delivery Performance",
                ],
                primaryOutcomeName: "Schedule Adherence",
                likelyLeadingIndicatorNames: [
                  "Material Availability at Start of Work",
                ],
                primaryLeadingIndicatorNames: [
                  "Material Availability at Start of Work",
                ],
                defaultContributionType: "Risk Reduction",
                defaultAttributionStrength: "Contributing",
                defaultEvidenceTypes: [
                  "Measured",
                  "Risk Signal",
                  "Observed Outcome Signal",
                ],
                unitOptions: ["Percent"],
                suggestedSourceSystems: ["ERP", "MES"],
                leadershipInterpretationTemplate:
                  "Reduces schedule disruption by surfacing part shortages earlier and tying material availability to aircraft-level work execution.",
                ruleExplanation:
                  "Recommended because this template commonly supports Schedule Adherence through material availability, shortage warning, past-due PO, ASN accuracy, and inventory accuracy signals.",
                reviewCadence: "Monthly",
                confidence: "high",
                ruleHealth: "strong",
                proofExamples: [
                  "Shortage risk flagged 14 days before line impact",
                  "Material availability shown before work release",
                ],
                suggestionPreview: {
                  suggestedOutcome: "Schedule Adherence",
                  suggestedLeadingIndicator:
                    "Material Availability at Start of Work",
                  suggestedContributionType: "Risk Reduction",
                  suggestedAttributionStrength: "Contributing",
                  suggestedEvidenceType: "Measured",
                  suggestedUnit: "Percent",
                  suggestedLeadershipWording:
                    "Reduces schedule disruption by surfacing part shortages earlier and tying material availability to aircraft-level work execution.",
                },
                explanation: "Conservative outcome influence defaults.",
              },
              {
                ruleId: "rule-aog-response",
                templateName: "AOG Response / AOG Engineering",
                valueCategory: "Product Support / MRO",
                templateFamily: "Product support response",
                operatingDomain: "Product Support / MRO",
                domainDescription:
                  "Rules for AOG response, technical disposition, repair instruction readiness, and service parts support.",
                usedWhen:
                  "Used when value language references AOG response, engineering disposition, repair instruction readiness, service parts, or field support speed.",
                likelyOutcomeNames: ["AOG Downtime", "Aircraft Availability"],
                primaryOutcomeName: "AOG Downtime",
                likelyLeadingIndicatorNames: ["AOG Engineering Response Time"],
                primaryLeadingIndicatorNames: ["AOG Engineering Response Time"],
                defaultContributionType: "Direct",
                defaultAttributionStrength: "Contributing",
                defaultEvidenceTypes: [
                  "Measured",
                  "Observed Outcome Signal",
                  "Realization Review",
                ],
                unitOptions: ["Median Hours"],
                suggestedSourceSystems: ["MRO", "PLM", "CRM"],
                leadershipInterpretationTemplate:
                  "Improves aircraft availability by reducing response friction across engineering disposition, repair instructions, service parts readiness, and field support.",
                ruleExplanation:
                  "Recommended because AOG response work usually contributes to Aircraft Availability through engineering response time and technical disposition cycle time.",
                reviewCadence: "Monthly",
                confidence: "high",
                ruleHealth: "evidenceSensitive",
                proofExamples: ["4.5 hr median AOG engineering response"],
                suggestionPreview: {
                  suggestedOutcome: "AOG Downtime",
                  suggestedLeadingIndicator: "AOG Engineering Response Time",
                  suggestedContributionType: "Direct",
                  suggestedAttributionStrength: "Contributing",
                  suggestedEvidenceType: "Measured",
                  suggestedUnit: "Median Hours",
                  suggestedLeadershipWording:
                    "Improves aircraft availability by reducing response friction across engineering disposition, repair instructions, service parts readiness, and field support.",
                },
                explanation: "Conservative outcome influence defaults.",
              },
            ],
            coverageMatrix: {
              outcomeColumns: [
                {
                  outcomeId: "outcome-schedule-adherence",
                  outcomeName: "Schedule Adherence",
                  fullName: "Schedule Adherence",
                  shortName: "Schedule",
                  operatingDomain: "Production",
                  businessCapability: "Production",
                  strategicGroup: "Production Performance",
                  unitOfMeasure: "percent",
                  lagType: "intermediate",
                  claimCount: 1,
                  evidenceCount: 1,
                },
                {
                  outcomeId: "outcome-aircraft-delivery-performance",
                  outcomeName: "Aircraft Delivery Performance",
                  fullName: "Aircraft Delivery Performance",
                  shortName: "Delivery",
                  operatingDomain: "Production",
                  businessCapability: "Production",
                  strategicGroup: "Production Performance",
                  unitOfMeasure: "aircraft_per_month",
                  lagType: "lagging",
                  claimCount: 0,
                  evidenceCount: 0,
                },
              ],
              rows: [
                {
                  programId: "program-material-readiness",
                  programName:
                    "Material Readiness and Supply Constraints",
                  programObjective: "Reduce production disruption.",
                  programThesis:
                    "Reduce production disruption by identifying material constraints earlier and linking shortages to aircraft-level schedule risk.",
                  operatingDomain: "Supply Chain",
                  overallCoverageStatus: "strong",
                  totalClaimCount: 1,
                  totalEvidenceSignalCount: 1,
                  mappedOutcomeCount: 1,
                  gapOutcomeCount: 1,
                  strongCount: 1,
                  emergingCount: 0,
                  weakCount: 0,
                  gapCount: 1,
                  executiveReadyCount: 1,
                  needsEvidenceCount: 0,
                  coverageHealth: "strong",
                  outcomeCoverage: [
                    {
                      rowId: "program-material-readiness",
                      columnOutcomeId: "outcome-schedule-adherence",
                      outcomeId: "outcome-schedule-adherence",
                      outcomeName: "Schedule Adherence",
                      status: "strong",
                      claimCount: 1,
                      evidenceSignalCount: 1,
                      evidenceCount: 1,
                      measuredEvidenceCount: 1,
                      observedEvidenceCount: 0,
                      qualitativeEvidenceCount: 0,
                      briefingReadyClaimCount: 1,
                      needsReviewCount: 0,
                      latestEvidenceLabel: "Shortage warning days",
                      latestEvidenceDisplayValue: "14 days earlier",
                      strongestEvidenceLabel: "Shortage warning days",
                      strongestEvidence: {
                        id: "evidence-material-warning",
                        signalName: "Shortage warning days",
                        signalSummary: "Shortage risk flagged 14 days before line impact.",
                        evidenceType: "measured",
                        evidenceTypeLabel: "Measured",
                        displayValue: "14 days earlier",
                        unitOfMeasure: "days",
                        timeWindow: "2026-04-15",
                        sourceLabel: "ERP readiness review",
                        sourceSystem: "ERP",
                        confidence: "high",
                        evidenceStrength: "strong",
                        freshness: "current",
                      },
                      dominantAttribution: "Contributing",
                      dominantRealizationStatus: "Partially Realized",
                      hasStaleEvidence: false,
                      hasUnknownAttribution: false,
                      hasForecastWithoutObservedSignal: false,
                      hasReviewWarning: false,
                      isExecutiveReady: true,
                      isActionableGap: false,
                      linkedProgramIds: ["program-material-readiness"],
                      linkedInitiativeIds: ["initiative-material-constraints"],
                      linkedValueItemIds: ["value-material-warning-days"],
                      linkedClaimIds: ["claim-material"],
                      interpretation:
                        "Material Readiness and Supply Constraints has an emerging Schedule Adherence story.",
                    },
                    {
                      rowId: "program-material-readiness",
                      columnOutcomeId: "outcome-aircraft-delivery-performance",
                      outcomeId: "outcome-aircraft-delivery-performance",
                      outcomeName: "Aircraft Delivery Performance",
                      status: "gap",
                      claimCount: 0,
                      evidenceSignalCount: 0,
                      evidenceCount: 0,
                      measuredEvidenceCount: 0,
                      observedEvidenceCount: 0,
                      qualitativeEvidenceCount: 0,
                      briefingReadyClaimCount: 0,
                      needsReviewCount: 0,
                      hasStaleEvidence: false,
                      hasUnknownAttribution: false,
                      hasForecastWithoutObservedSignal: false,
                      hasReviewWarning: false,
                      isExecutiveReady: false,
                      isActionableGap: false,
                      gapReason: "no_contributor",
                      gapReasonLabel: "No Contributor",
                      linkedProgramIds: [],
                      linkedInitiativeIds: [],
                      linkedValueItemIds: [],
                      linkedClaimIds: [],
                      interpretation:
                        "Material Readiness and Supply Constraints has no active mapped contribution.",
                    },
                  ],
                },
              ],
              insight: {
                strongestDomains: ["Production Performance"],
                largestGapDomains: ["Production Performance"],
                evidenceBackedOutcomeCount: 1,
                needsEvidenceCount: 0,
                executiveReadyCount: 1,
                suggestedBriefingText:
                  "Coverage is strongest in Production Performance. The largest evidence gaps are concentrated in Production Performance. 1 outcomes have evidence-backed claims, with 1 program-outcome mappings ready for executive use.",
              },
              totals: {
                programCount: 1,
                outcomeCount: 2,
                strongCellCount: 1,
                emergingCellCount: 0,
                weakCellCount: 0,
                gapCellCount: 1,
                atRiskCellCount: 0,
                needsEvidenceCellCount: 0,
                executiveReadyCellCount: 1,
                actionableGapCellCount: 0,
              },
            },
            evidenceLedger: {
              entries: [
                {
                  evidenceId: "evidence-material-warning",
                  claimId: "claim-material",
                  outcomeId: "outcome-schedule-adherence",
                  outcomeName: "Schedule Adherence",
                  leadingIndicatorId: "indicator-shortage-advance-warning-days",
                  leadingIndicatorName: "Shortage Advance Warning Days",
                  programId: "program-material-readiness",
                  programName:
                    "Material Readiness and Supply Constraints",
                  initiativeId: "initiative-material-constraints",
                  initiativeName:
                    "Aircraft-Level Material Constraint Visibility",
                  valueItemId: "value-material-warning-days",
                  valueItemTitle: "Shortage risk flagged 14 days before line impact",
                  evidenceType: "measured",
                  evidenceTypeLabel: "Measured",
                  displayValue: "14 days earlier",
                  signalName: "Shortage warning days",
                  signalSummary: "Shortage risk flagged 14 days before line impact.",
                  sourceLabel: "ERP readiness review",
                  sourceSystem: "ERP",
                  timeWindow: "2026-04-15",
                  freshness: "current",
                  confidence: "high",
                  evidenceStrength: "strong",
                  attributionStrengthLabel: "Contributing",
                  realizationStatusLabel: "Partially Realized",
                  briefingReadiness: "Ready for Briefing",
                  executiveUse:
                    "Use 14 days earlier as measured support for Schedule Adherence; keep attribution framed as contributing.",
                },
              ],
              totals: {
                entryCount: 1,
                measuredCount: 1,
                observedCount: 0,
                qualitativeCount: 0,
                staleCount: 0,
                weakEvidenceCount: 0,
                strongEvidenceCount: 1,
              },
              filters: {
                evidenceTypes: ["Measured"],
                sourceSystems: ["ERP"],
                freshness: ["current"],
                outcomes: [
                  {
                    id: "outcome-schedule-adherence",
                    name: "Schedule Adherence",
                  },
                ],
                programs: [
                  {
                    id: "program-material-readiness",
                    name: "Material Readiness and Supply Constraints",
                  },
                ],
              },
            },
            filters: {
              operatingDomains: ["Production"],
              businessCapabilities: ["Production"],
              programs: [],
              outcomes: [],
            },
          },
          meta: {},
          errors: [],
        }),
      });
    });
    await page.route("**/api/v1/repair-actions**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              id: "repair-action-material",
              scopeType: "contribution_claim",
              scopeId: "claim-material",
              issueType: "missing_evidence",
              title: "Source proof needed for material readiness story",
              description:
                "The schedule-adherence benefit story needs source-backed material availability proof before leadership review.",
              recommendedNextStep:
                "Attach readiness-review evidence and record whether attribution remains contributing.",
              status: "assigned",
              priority: "high",
              ownerName: "Supply readiness lead",
              dueDate: "2026-05-30",
              createdAt: "2026-05-03T12:00:00.000Z",
              updatedAt: "2026-05-03T12:00:00.000Z",
              valueItemId: "value-material-warning-days",
              contributionClaimId: "claim-material",
              evidenceSignalId: "evidence-material-warning",
              businessContext: "Material Readiness / Schedule Adherence",
              auditEvents: [
                {
                  id: "repair-audit-created",
                  actionId: "repair-action-material",
                  eventType: "created",
                  note: "Saved support record created.",
                  actorName: "OutcomeLine seed",
                  createdAt: "2026-05-03T12:00:00.000Z",
                },
                {
                  id: "repair-audit-assigned",
                  actionId: "repair-action-material",
                  eventType: "assigned",
                  note: "Readiness owner: Supply readiness lead.",
                  actorName: "OutcomeLine seed",
                  createdAt: "2026-05-03T12:05:00.000Z",
                },
              ],
            },
          ],
          meta: {},
          errors: [],
        }),
      });
    });
    await page.route("**/api/v1/programs**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              id: "program-material-readiness",
              name: "Material Readiness and Supply Constraints",
              description: "Reduce production disruption.",
              businessAreaId: "supply-chain",
              sponsorName: "Supply VP",
              strategicTheme: "Material readiness",
              startDate: "2026-01-01",
              endDate: "2026-12-31",
              valueItemCount: 3,
              averageImpactScore: 7,
            },
            {
              id: "program-cabin-readiness",
              name: "Cabin Readiness Program",
              description: "Cabin readiness planning.",
              businessAreaId: "operations",
              sponsorName: "Operations VP",
              startDate: "2026-01-01",
              endDate: "2026-12-31",
              valueItemCount: 0,
              averageImpactScore: 0,
            },
          ],
          meta: {},
          errors: [],
        }),
      });
    });
    await page.route("**/api/v1/initiatives**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              id: "initiative-material-constraints",
              programId: "program-material-readiness",
              title: "Aircraft-Level Material Constraint Visibility",
              shortTitle: "Material constraints",
              description: "Expose shortage risk.",
              initiativeType: "project",
              status: "in_progress",
              businessAreaId: "supply-chain",
              owner: { id: "user-1", name: "Owner", email: "owner@example.com" },
              sponsorName: "Supply VP",
              beneficiarySummary: "Production control",
              startDate: "2026-01-01",
              endDate: "2026-12-31",
              valueItemCount: 3,
              averageImpactScore: 7,
            },
            {
              id: "initiative-cabin-readiness",
              programId: "program-cabin-readiness",
              title: "Cabin readiness planning",
              shortTitle: "Cabin readiness",
              description: "Plan cabin readiness work.",
              initiativeType: "project",
              status: "planned",
              businessAreaId: "operations",
              owner: { id: "user-1", name: "Owner", email: "owner@example.com" },
              sponsorName: "Operations VP",
              beneficiarySummary: "Final assembly",
              startDate: "2026-01-01",
              endDate: "2026-12-31",
              valueItemCount: 0,
              averageImpactScore: 0,
            },
          ],
          meta: {},
          errors: [],
        }),
      });
    });
    await page.route("**/api/v1/value-items**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              id: "value-material-warning-days",
              initiativeId: "initiative-material-constraints",
              valueCategoryId: "cat-material",
              title: "Shortage risk flagged 14 days before line impact",
              outcomeStatement: "Production control can see shortage risk earlier.",
              impactScore: 8,
              impactLabel: "High impact",
              quantificationType: "qualitative",
              startDate: "2026-04-15",
              isPointInTime: true,
              kpiIds: ["kpi-schedule"],
              createdBy: { id: "user-1", name: "Owner", email: "owner@example.com" },
              updatedAt: "2026-05-01T00:00:00.000Z",
            },
            {
              id: "value-no-kpi",
              initiativeId: "initiative-material-constraints",
              valueCategoryId: "cat-material",
              title: "Supplier escalation aging visible",
              outcomeStatement: "Supply leaders can see escalation aging before it blocks release.",
              impactScore: 6,
              impactLabel: "Solid impact",
              quantificationType: "qualitative",
              startDate: "2026-04-20",
              isPointInTime: true,
              kpiIds: [],
              createdBy: { id: "user-1", name: "Owner", email: "owner@example.com" },
              updatedAt: "2026-05-01T00:00:00.000Z",
            },
            {
              id: "value-no-date",
              initiativeId: "initiative-material-constraints",
              valueCategoryId: "cat-material",
              title: "Constraint review cadence confirmed",
              outcomeStatement: "Production control has a clearer review cadence.",
              impactScore: 5,
              impactLabel: "Emerging impact",
              quantificationType: "qualitative",
              startDate: "",
              isPointInTime: true,
              kpiIds: ["kpi-schedule"],
              createdBy: { id: "user-1", name: "Owner", email: "owner@example.com" },
              updatedAt: "2026-05-01T00:00:00.000Z",
            },
            {
              id: "value-no-statement",
              initiativeId: "initiative-material-constraints",
              valueCategoryId: "cat-material",
              title: "Readiness dashboard shipped",
              outcomeStatement: "",
              impactScore: 5,
              impactLabel: "Emerging impact",
              quantificationType: "qualitative",
              startDate: "2026-05-01",
              isPointInTime: true,
              kpiIds: ["kpi-schedule"],
              createdBy: { id: "user-1", name: "Owner", email: "owner@example.com" },
              updatedAt: "2026-05-01T00:00:00.000Z",
            },
          ],
          meta: {},
          errors: [],
        }),
      });
    });
    await page.goto("/outcome-mapping");

    await expect(
      page.getByRole("heading", {
        name: "Briefing Readiness",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator("body")).toHaveClass(/dark-mode/);
    await expect(page.locator(".summary-strip article").first()).not.toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)",
    );
    await expect(
      page.locator(".nav-rail").getByRole("link", { name: "Briefing Readiness" }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Briefing Readiness summary"),
    ).toContainText("Program > Initiative > Value Item > KPI / Metric");
    await expect(
      page.getByLabel("Briefing Readiness summary").locator(".summary-strip article"),
    ).toHaveCount(4);
    await expect(
      page.getByLabel("Briefing Readiness summary").getByText("Briefing blockers", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Briefing Readiness summary").getByText("Missing value links", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Briefing Readiness summary").getByText("Timing or story gaps", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Briefing Readiness summary").getByText("Needs decision", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Select Program" }),
    ).toContainText("Select Program");
    await expect(
      page.getByLabel("Missing Value Links"),
    ).toContainText("Programs without clear value story");
    await expect(
      page.getByLabel("Missing Value Links"),
    ).toContainText("Value Items without KPI / Metric");
    await expect(
      page.getByLabel("Missing Value Links"),
    ).toContainText("Upcoming Value Items missing date clarity");
    await expect(
      page.getByLabel("Missing Value Links"),
    ).toContainText("Why it blocks the brief");
    await expect(
      page.getByLabel("Missing Value Links"),
    ).toContainText("Recommended next action");
    await expect(
      page.getByLabel("Missing Value Links"),
    ).toContainText("Readiness dashboard shipped needs a business value statement");
    await expect(
      page.getByLabel("Briefing readiness support checks"),
    ).not.toHaveAttribute("open", "");

    await page.getByText("Briefing readiness support checks").click();
    await expect(
      page.getByLabel("Backstage readiness support"),
    ).toContainText("Source proof and value link support remain available");
    await expect(
      page.getByRole("button", { name: "Value stories" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Attention support", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Missing links", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Value-language rules" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Coverage detail/ }),
    ).toBeEnabled();
    await expect(
      page.getByRole("button", { name: /Support records/ }),
    ).toBeEnabled();

    await page
      .getByRole("button", { name: "Attention support", exact: true })
      .click();
    const readinessGuidance = page.getByLabel("Proof Readiness Guidance", {
      exact: true,
    });
    await expect(readinessGuidance).toBeVisible();
    await expect(readinessGuidance).toContainText("Saved support records");
    await expect(page.getByLabel("Saved support records")).toContainText(
      "Source proof needed for material readiness story",
    );
    await expect(page.getByLabel("Saved support records")).toContainText(
      "Readiness owner",
    );
    await expect(page.getByLabel("Saved support records")).toContainText(
      "Supply readiness lead",
    );
    await expect(
      readinessGuidance.locator(".repair-action-card").first(),
    ).toContainText(
      "Generated guidance; save a governance record only when follow-up needs a trail.",
    );
    await readinessGuidance
      .getByRole("button", { name: "Open readiness source" })
      .first()
      .click();
    await expect(page.locator(".gap-card").first()).toContainText(
      "Missing value link",
    );
    await page.getByRole("button", { name: "Value stories" }).click();

    await expect(page.getByLabel("Value story support")).toBeVisible();
    const outcomeCard = page.locator(".outcome-card").first();
    await expect(outcomeCard).toContainText("Schedule Protection Improved");
    await expect(outcomeCard).toContainText("Delivered");
    const collapsedOrExpandedHeader = outcomeCard.locator(
      ".outcome-card-header",
    );
    await expect(collapsedOrExpandedHeader).toBeVisible();
    await expect(outcomeCard).toContainText("Roadmap drivers");
    await expect(outcomeCard).toContainText("Proof records");
    await expect(outcomeCard).toContainText("Review posture");
    await expect(outcomeCard).not.toContainText("Attribution: Risk Reduction");

    await page
      .getByRole("button", { name: "Missing links", exact: true })
      .click();
    await expect(page.locator(".gap-card").first()).toBeVisible();
    await expect(page.locator(".gap-card").first()).toContainText("Missing value link");

    await page.getByRole("button", { name: "Value-language rules" }).click();
    await expect(page.locator(".rule-card").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Material Readiness", exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByText(
          "Reduces schedule disruption by surfacing part shortages earlier",
        )
        .first(),
    ).toBeVisible();
    const materialReadinessRule = page
      .getByRole("heading", { name: "Material Readiness", exact: true })
      .locator("xpath=ancestor::article[contains(@class, 'rule-card')]");
    await expect(materialReadinessRule).toContainText(
      "Measured, Risk Signal, Observed Outcome Signal",
    );
    await page
      .getByPlaceholder("Outcome, measure, evidence, category, source")
      .fill("AOG");
    await expect(
      page.getByRole("heading", { name: "AOG Response / AOG Engineering" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Material Readiness", exact: true }),
    ).toHaveCount(0);
    await page
      .getByPlaceholder("Outcome, measure, evidence, category, source")
      .fill("");
    await page.getByLabel("Domain").selectOption("Product Support / MRO");
    await expect(
      page.getByRole("heading", { name: "AOG Response / AOG Engineering" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Material Readiness", exact: true }),
    ).toHaveCount(0);
    await page.getByLabel("Domain").selectOption("");

    await page.getByRole("button", { name: "Coverage detail" }).click();
    await expect(page.locator("#coverage-matrix")).toBeVisible();
    await expect(page.locator(".coverage-row").first()).toContainText(
      "Material Readiness and Supply Constraints",
    );
    await expect(page.locator(".coverage-row").first()).toContainText(
      "Reduce production disruption.",
    );
    await expect(page.locator(".coverage-cell").first()).toContainText(
      "Schedule Adherence: Briefing-ready support",
    );
    await expect(page.locator(".coverage-cell.gap")).toContainText(
      "No Contributor",
    );
    await expect(page.getByText("+4.2%")).toHaveCount(0);

    await page.getByRole("button", { name: "Support records" }).click();
    await expect(page.locator("#evidence-register")).toBeVisible();
    await expect(page.locator(".evidence-card").first()).toContainText(
      "Shortage warning days",
    );

    await page.goto(
      "/outcome-mapping?focusSource=metric-trends&kpiId=kpi-schedule&programIds=program-material-readiness&initiativeIds=initiative-material-constraints&valueItemIds=value-no-kpi",
    );
    const routeContext = page.getByLabel("Briefing Readiness route context");
    await expect(routeContext).toBeVisible();
    await expect(routeContext).toContainText("Context from Metric Trends");
    await expect(routeContext).toContainText(
      "Portfolio > Program > Initiative > Value Item > KPI / Metric",
    );
    const scopedContext = routeContext.locator(".route-context-facts");
    await expect(scopedContext).toContainText(
      "1 Program / 1 Initiative / 1 Value Item / 1 KPI / Metric",
    );
    await expect(scopedContext).toContainText(
      "Metric movement proof check",
    );
    await expect(routeContext).toContainText(
      "source-proof and validation support",
    );
    await expect(routeContext).toContainText(
      "before leadership uses the metric movement story",
    );

    await page.goto(
      "/outcome-mapping?focusSource=value-stories&valueItemIds=value-no-kpi",
    );
    const valueItemsContext = page.getByLabel(
      "Briefing Readiness route context",
    );
    await expect(valueItemsContext).toBeVisible();
    await expect(valueItemsContext).toContainText("Context from Value Items");
    const valueItemsScope = valueItemsContext.locator(".route-context-facts");
    await expect(valueItemsScope).toContainText("1 Value Item");
    await expect(valueItemsScope).toContainText("Value Item metric cleanup");
    await expect(valueItemsContext).toContainText(
      "missing KPI / Metric cleanup",
    );
    await expect(valueItemsContext).toContainText(
      "source-owned KPI / Metric before executive review",
    );

    await page.goto(
      "/outcome-mapping?focusSource=program-gallery&programIds=program-material-readiness&initiativeIds=initiative-material-constraints&valueItemIds=value-no-kpi",
    );
    const programGalleryContext = page.getByLabel(
      "Briefing Readiness route context",
    );
    await expect(programGalleryContext).toBeVisible();
    await expect(programGalleryContext).toContainText(
      "Context from Program Gallery comparison",
    );
    await expect(programGalleryContext).toContainText(
      "Portfolio > Program > Initiative > Value Item > KPI / Metric",
    );
    const programGalleryScope = programGalleryContext.locator(
      ".route-context-facts",
    );
    await expect(programGalleryScope).toContainText(
      "1 Program / 1 Initiative / 1 Value Item",
    );
    await expect(programGalleryScope).toContainText(
      "Portfolio comparison cleanup",
    );
    await expect(programGalleryContext).toContainText(
      "Program comparison identified missing KPI / Metric links",
    );
    await expect(programGalleryContext).toContainText(
      "source-owned measures before the executive brief",
    );
    const programGalleryIssues = page.getByLabel("Missing Value Links");
    await expect(programGalleryIssues).toContainText(
      "Supplier escalation aging visible has no KPI / Metric",
    );
    await expect(programGalleryIssues).not.toContainText(
      "Cabin readiness planning has no Value Items",
    );
    await expect(programGalleryIssues).not.toContainText(
      "Constraint review cadence confirmed needs an expected date",
    );
    await expect(programGalleryIssues).not.toContainText(
      "Readiness dashboard shipped needs a business value statement",
    );

    await page.goto(
      "/outcome-mapping?focusSource=review-pack&programIds=program-material-readiness&initiativeIds=initiative-material-constraints&valueItemIds=value-no-kpi",
    );
    const reviewPackContext = page.getByLabel(
      "Briefing Readiness route context",
    );
    await expect(reviewPackContext).toBeVisible();
    await expect(reviewPackContext).toContainText(
      "Context from Review Pack readiness check",
    );
    const reviewPackScope = reviewPackContext.locator(".route-context-facts");
    await expect(reviewPackScope).toContainText(
      "1 Program / 1 Initiative / 1 Value Item",
    );
    await expect(reviewPackScope).toContainText("Operating-review cleanup");
    await expect(reviewPackContext).toContainText("saved cadence blockers");
    await expect(reviewPackContext).toContainText(
      "source-owned measures before the operating review",
    );
    const reviewPackIssues = page.getByLabel("Missing Value Links");
    await expect(reviewPackIssues).toContainText(
      "Supplier escalation aging visible has no KPI / Metric",
    );
    await expect(reviewPackIssues).not.toContainText(
      "Cabin readiness planning has no Value Items",
    );
    await expect(reviewPackIssues).not.toContainText(
      "Constraint review cadence confirmed needs an expected date",
    );
  });
});
