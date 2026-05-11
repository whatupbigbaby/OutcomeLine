import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

test.describe("Outcome movement", () => {
  test("renders the executive benefit route, stories, attention items, and Briefing Readiness link", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("ivt.darkMode", "true");
    });
    await mockBenefitsSummary(page);

    await page.goto("/benefits");

    await expect(page).toHaveURL(/\/benefits/);
    await expect(
      page.getByRole("heading", {
        name: "Outcome movement tied to roadmap value",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Metrics", exact: true }),
    ).toBeVisible();
    const storyNav = page.getByLabel("Executive benefit story navigation");
    await expect(storyNav).toContainText("Metrics Summary");
    await expect(storyNav).toContainText("Metric Trends");
    await expect(storyNav).toContainText("Briefing Readiness");
    await expect(
      storyNav.getByRole("link", { name: "Metrics Summary" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("button", { name: "Present" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Clean Capture" }),
    ).toBeVisible();
    const movementSummary = page.getByLabel(
      "Executive benefit movement summary",
    );
    await expect(movementSummary).toContainText("Outcome movement");
    await expect(movementSummary).toContainText("Outcomes improving");
    await expect(movementSummary).toContainText("Source-owned signals");
    await expect(movementSummary).toContainText("Upcoming value");
    await expect(movementSummary).toContainText("Missing value link");
    await expect(movementSummary).toContainText(
      "Outcome movement connected to roadmap value",
    );
    await expect(movementSummary).toContainText("Value supporting this outcome");
    await expect(movementSummary).toContainText(
      "Upcoming value expected to influence this outcome",
    );
    await expect(movementSummary).toContainText("KPI / Metric cue");
    await expect(movementSummary).toContainText("Program driving movement");
    await expect(movementSummary).toContainText("Top attention item");
    await expect(movementSummary).toContainText(
      "official measure actuals remain with source systems",
    );
    await expect(
      movementSummary.locator(".benefit-primary-metrics article"),
    ).toHaveCount(4);
    const trendsDetail = page.locator(
      'details[aria-label="Metric movement trend detail"]',
    );
    await expect(trendsDetail).toContainText(
      "Compare forecast KPI / Metric movement against actual / observed value delivered from achieved roadmap increments.",
    );
    await expect(trendsDetail).toContainText("Improving trends");
    await expect(trendsDetail).toContainText("Watch");
    await expect(trendsDetail).toContainText("Actual/Observed");
    await expect(trendsDetail).toContainText("Missing value link");
    await expect(
      trendsDetail.locator("a", { hasText: "Open Metric Trends" }),
    ).toHaveAttribute("href", "/benefits/trends");
    await expect(
      trendsDetail.locator("a", { hasText: "Delivered movement" }),
    ).toHaveAttribute("href", /filter=ready_to_brief/);
    await expect(
      trendsDetail.locator("a", { hasText: "Watch review" }),
    ).toHaveAttribute("href", /filter=behind_forecast/);
    await expect(
      trendsDetail.locator("a", { hasText: "Missing value link" }),
    ).toHaveAttribute("href", /filter=evidence_needed/);
    await expect(page.getByLabel("Executive impact strip")).toContainText(
      /warning|blockers|downtime|SLA|forecast/i,
    );
    await expect(movementSummary).toContainText(
      /Scale current operational proof|leadership readout/i,
    );
    const reviewDetail = page.locator(
      'details[aria-label="Benefit review detail"]',
    );
    await expect(reviewDetail).toContainText("Scale / Continue");
    await expect(reviewDetail).toContainText("Validate");
    await expect(reviewDetail).toContainText("Delivered outcome stories");
    await expect(reviewDetail).toContainText("Upcoming");
    await expect(reviewDetail).toContainText("Delivered");
    await expect(reviewDetail).toContainText("Missing value link");
    await expect(page.getByLabel("Benefit area breakdown")).toContainText(
      "Material & Supplier Readiness",
    );
    await expect(page.getByLabel("Benefit readiness lanes")).toContainText(
      "Material Shortage Risk Reduced",
    );
    await expect(page.getByLabel("Benefit readiness lanes")).toContainText(
      "Delivered",
    );
    await expect(page.getByLabel("Benefit readiness lanes")).toContainText(
      "Needed before brief",
    );
    await expect(page.getByLabel("Benefit readiness lanes")).toContainText(
      "Roadmap support",
    );
    await expect(page.getByLabel("Needs leadership attention")).toContainText(
      /Forecast|Proof|Stale/i,
    );
    await expect(reviewDetail).toContainText("Upcoming");

    const supportingDetail = page.locator(
      'details[aria-label="Supporting benefit detail"]',
    );
    await supportingDetail.locator("> summary").click();
    await supportingDetail
      .getByRole("button", { name: "Details" })
      .first()
      .click();
    const detail = page.getByRole("complementary", { name: "Benefit detail" });
    await expect(detail).toBeVisible();
    await expect(detail).toContainText("Evidence Package");
    await expect(
      detail.getByRole("button", { name: "Open scoped proof package" }),
    ).toBeVisible();

    await expect(page.getByText("ContributionClaim")).toHaveCount(0);
    await expect(page.getByText("EvidenceSignal")).toHaveCount(0);
    await expect(page.getByText("AttributionStrength")).toHaveCount(0);
    await expect(page.getByText("+4.2%")).toHaveCount(0);
  });

  test("Briefing Readiness CTA opens Executive Benefits", async ({
    page,
  }) => {
    await mockBenefitsSummary(page);
    await page.goto("/outcome-mapping");
    await page.getByRole("button", { name: "Open Metrics Summary" }).click();
    await expect(page).toHaveURL(/\/benefits/);
    await expect(
      page.getByRole("heading", {
        name: "Outcome movement tied to roadmap value",
        exact: true,
      }),
    ).toBeVisible();
  });

  test("presentation and capture benefit routes stay screenshot-safe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("ivt.darkMode", "true");
    });
    await mockBenefitsSummary(page);

    await page.goto("/presentation/benefits");
    await expect(page).toHaveURL(/\/presentation\/benefits/);
    await expect(page.locator("main.presentation-benefits")).toBeVisible();
    await expect(page.locator(".nav-rail")).not.toBeVisible();
    await expect(page.locator(".command-bar")).not.toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Executive Benefit Summary",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Executive benefits utility actions"),
    ).toHaveCount(0);
    await expect(
      page.getByLabel("Executive benefit story navigation"),
    ).toHaveCount(0);
    await expect(page.getByLabel("Metric Trends entry point")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Working benefits" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Briefing Readiness" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Print / Save PDF" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Copy link" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: "Open Briefing Readiness" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Details" })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Shortage advance warning/i }),
    ).toHaveCount(0);
    await expect(
      page.locator("main.presentation-benefits").getByRole("button"),
    ).toHaveCount(0);
    await expect(
      page.locator("main.presentation-benefits").getByRole("link"),
    ).toHaveCount(0);
    await expect(
      page
        .locator("main.presentation-benefits")
        .locator("input, select, textarea"),
    ).toHaveCount(0);
    await expectCleanRouteFrame(
      page,
      "main.presentation-benefits",
      "presentation benefits",
    );
    await expectElementInsideViewport(
      page,
      page.getByLabel("Executive benefits board"),
      "executive benefits board",
    );
    await expect(page.getByLabel("Benefit artifact context")).toContainText(
      "Generated",
    );
    await expect(page.getByLabel("Benefit artifact context")).toContainText(
      "Portfolio scope",
    );
    await expect(page.getByLabel("Benefit readiness legend")).toContainText(
      "Delivered",
    );
    await expect(page.getByLabel("Benefit readiness legend")).toContainText(
      "Upcoming",
    );
    await expect(page.getByLabel("Benefit readiness legend")).toContainText(
      "Watch",
    );
    await expect(page.getByLabel("Benefit readiness legend")).toContainText(
      "Missing value link",
    );
    await expect(page.getByLabel("Benefit readiness legend")).toContainText(
      "Needs decision",
    );
    await expect(page.getByLabel("Executive benefits board")).toContainText(
      /Scale current operational proof|leadership readout/i,
    );
    await expect(page.getByLabel("Leadership decision snapshot")).toContainText(
      "Fix Proof",
    );
    await expect(page.getByLabel("Executive impact strip")).toContainText(
      "12.4 warning days",
    );
    await expect(page.getByLabel("Presentation benefit stories")).toContainText(
      "Operational benefit",
    );
    await expect(
      page.getByLabel("Presentation leadership attention"),
    ).toContainText("Forecast");

    await page.goto("/capture/benefits");
    await expect(page).toHaveURL(/\/capture\/benefits/);
    await expect(page.locator("main.capture-benefits")).toBeVisible();
    await expect(
      page.getByLabel("Executive benefit movement summary"),
    ).toBeVisible();
    await expect(
      page.getByLabel("Executive benefits utility actions"),
    ).toHaveCount(0);
    await expect(
      page.getByLabel("Executive benefit story navigation"),
    ).toHaveCount(0);
    await expect(page.getByLabel("Metric Trends entry point")).toHaveCount(0);
    await expect(
      page.getByLabel("Benefit summary scope and date"),
    ).toContainText("Generated");
    await expect(page.getByLabel("Benefit readiness legend")).toContainText(
      "Delivered",
    );
    await expect(page.getByLabel("Benefit readiness legend")).toContainText(
      "Missing value link",
    );
    await expect(
      page.getByRole("button", { name: "Clean Capture" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Details" })).toHaveCount(0);
    await expect(
      page.locator("main.capture-benefits").getByRole("button"),
    ).toHaveCount(0);
    await expect(
      page.locator("main.capture-benefits").getByRole("link"),
    ).toHaveCount(0);
    await expect(
      page.locator("main.capture-benefits").locator("input, select, textarea"),
    ).toHaveCount(0);
    await expectCleanRouteFrame(
      page,
      "main.capture-benefits",
      "capture benefits",
    );
    await expect(page.getByLabel("Benefit readiness lanes")).toContainText(
      "Material Shortage Risk Reduced",
    );
  });
});

async function expectCleanRouteFrame(
  page: Page,
  selector: string,
  surfaceName: string,
) {
  const metrics = await page.evaluate((rootSelector) => {
    const root = document.querySelector(rootSelector) as HTMLElement | null;
    const style = root ? getComputedStyle(root) : null;
    const colorNumbers =
      style?.backgroundColor
        .match(/[\d.]+/g)
        ?.slice(0, 3)
        .map(Number) ?? [];
    return {
      backgroundColor: style?.backgroundColor ?? "",
      backgroundLightness:
        colorNumbers.length === 3 ? Math.min(...colorNumbers) : 0,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: Math.max(
        document.documentElement.scrollWidth,
        document.body.scrollWidth,
      ),
    };
  }, selector);

  expect(
    metrics.scrollWidth,
    `${surfaceName} should not create horizontal screenshot overflow`,
  ).toBeLessThanOrEqual(metrics.clientWidth + 2);
  expect(
    metrics.backgroundLightness,
    `${surfaceName} should remain light-safe even when working mode is dark (${metrics.backgroundColor})`,
  ).toBeGreaterThanOrEqual(236);
}

async function expectElementInsideViewport(
  page: Page,
  locator: Locator,
  surfaceName: string,
) {
  const viewport = page.viewportSize();
  const box = await locator.boundingBox();
  expect(
    box,
    `${surfaceName} should be visible for boardroom capture`,
  ).toBeTruthy();
  expect(
    box!.x,
    `${surfaceName} should not clip on the left`,
  ).toBeGreaterThanOrEqual(0);
  expect(
    box!.x + box!.width,
    `${surfaceName} should not clip on the right`,
  ).toBeLessThanOrEqual((viewport?.width ?? 0) + 2);
  expect(
    box!.y,
    `${surfaceName} should not clip at the top`,
  ).toBeGreaterThanOrEqual(0);
  expect(
    box!.y + box!.height,
    `${surfaceName} should fit within the 16:9 capture frame`,
  ).toBeLessThanOrEqual((viewport?.height ?? 0) + 2);
}

async function mockBenefitsSummary(page: Page) {
  await page.route("**/api/v1/benefits/summary", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        data: benefitsFixture(),
        meta: {},
        errors: [],
      }),
    });
  });

  await page.route("**/api/v1/benefits/trends", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        data: benefitTrendsFixture(),
        meta: {},
        errors: [],
      }),
    });
  });
}

function benefitTrendsFixture() {
  return {
    generatedAt: "2026-05-01T00:00:00.000Z",
    portfolioRollup: {
      totalSeries: 5,
      benefitsImproving: 3,
      behindForecast: 1,
      actualsValidated: 2,
      evidenceGaps: 1,
      forecastOnlyCount: 1,
      readyToBriefCount: 2,
      validatingCount: 1,
      strongestImprovingProgram: {
        programId: "program-material",
        programName: "Material Readiness and Supply Constraints",
        improvementLabel: "11.4% improvement from baseline",
      },
      largestVariance: {
        seriesId: "trend-aged-blockers",
        metricLabel: "Aged completion blockers",
        programName: "Production Completion Readiness",
        varianceLabel: "5 behind forecast",
      },
    },
    series: [],
  };
}

function benefitsFixture() {
  const materialStory = {
    id: "benefit-material",
    title: "Material Shortage Risk Reduced",
    executiveSummary:
      "Material readiness work is reducing schedule disruption risk through earlier shortage visibility.",
    benefitStatement:
      "Earlier shortage visibility gives production control more time to protect committed milestones.",
    investmentAreaId: "program-material",
    investmentAreaName: "Material Readiness and Supply Constraints",
    investmentType: "Data / Visibility",
    primaryProgramIds: ["program-material"],
    primaryProgramNames: [
      "Material Readiness and Supply Constraints",
    ],
    linkedInitiativeIds: ["initiative-material"],
    linkedValueItemIds: ["value-shortage-warning"],
    businessSegment: "Supply Chain",
    businessArea: "Material & Supplier Readiness",
    benefitCategory: "Schedule protection",
    benefitType: "Risk Reduction",
    whereItShowedUp:
      "Final assembly material constraint management and work-release readiness.",
    primaryInvestmentName:
      "Material Readiness and Supply Constraints",
    supportingContributorNames: [],
    affectedOperatingArea:
      "Final assembly material constraint management and work-release readiness.",
    operationalChange:
      "Shortage warnings now surface earlier in the planning cycle, giving planners time to resolve constraints before release risk escalates.",
    claimReadinessLane: "Ready to brief",
    claimReadinessSummary:
      "Current, scoped, evidence-backed story with no unresolved validation warnings.",
    realizationStage: "Strong Directional",
    confidence: "High",
    benefitAssurance: "Executive Ready",
    evidenceHighlights: [
      {
        id: "evidence-shortage-warning",
        label: "Shortage advance warning",
        displayValue: "12.4 warning days",
        evidenceType: "Measured",
        evidenceRole: "Risk Signal",
        sourceSystem: "ERP",
        sourceCredibility: "System of Record",
        confidence: "High",
        isStale: false,
        supportsClaimCount: 3,
        evidenceUseLabel: "Used across 3 linked records",
        comparisonContext: "Average shortage warning improved to 12.4 days.",
        timeWindow: "FY26 Q1",
      },
      {
        id: "evidence-material-ready",
        label: "Material availability at start",
        displayValue: "91% ready at start",
        evidenceType: "Measured",
        evidenceRole: "Operational Proof",
        sourceSystem: "MES",
        sourceCredibility: "System of Record",
        confidence: "High",
        isStale: false,
        supportsClaimCount: 2,
        evidenceUseLabel: "Used across 2 linked records",
        comparisonContext:
          "Material availability at start improved from 79% to 91%.",
        timeWindow: "FY26 Q1",
      },
    ],
    operationalImpacts: [
      {
        label: "Shortage advance warning",
        displayValue: "12.4 warning days",
        context: "Material constraint management",
        sourceSystem: "ERP",
        timeWindow: "FY26 Q1",
      },
    ],
    timeWindow: "FY26 Q1",
    sourceSystems: ["ERP", "MES", "Operations BI"],
    primarySourceOfTruth: "ERP",
    decisionRecommendation: "Scale",
    decisionPosture: "Ready to brief and scale",
    decisionRationale:
      "Evidence is strong enough to use this story in an executive benefit discussion.",
    nextAction:
      "Scale the material readiness operating review to the next aircraft line.",
    financeValidationStatus: "Not Financial",
    operationsReviewStatus: "Ready for Briefing",
    linkedOutcomeIds: ["outcome-schedule-adherence"],
    linkedLeadingIndicatorIds: ["indicator-shortage-warning-days"],
    linkedContributionClaimIds: ["mapping-material"],
    lastReviewedAt: "FY26 Q1",
    reviewCadence: "Monthly operational review",
    reviewWarnings: [],
  };
  const workingCapitalStory = {
    ...materialStory,
    id: "benefit-working-capital",
    title: "Working Capital Control Improved",
    executiveSummary:
      "MRB and BFE visibility work is improving control of trapped inventory.",
    benefitStatement:
      "Aged MRB, BFE status, and disposition evidence support a working-capital hypothesis.",
    investmentAreaName: "MRB, BFE, and Working Capital Readiness",
    primaryProgramNames: ["MRB, BFE, and Working Capital Readiness"],
    businessSegment: "Finance",
    businessArea: "Working Capital & Inventory Control",
    benefitCategory: "Working-capital control",
    benefitType: "Financial",
    whereItShowedUp: "MRB disposition queues and finance operating reviews.",
    primaryInvestmentName: "MRB, BFE, and Working Capital Readiness",
    supportingContributorNames: [],
    affectedOperatingArea:
      "MRB disposition queues and finance operating reviews.",
    operationalChange:
      "MRB disposition, BFE visibility, and aged-inventory reviews give operations better control of trapped material before Finance validates any capital release.",
    claimReadinessLane: "Do not claim yet / needs proof",
    claimReadinessSummary:
      "Operational control proof exists, but financial value is forecast.",
    neededBeforeClaim:
      "Needed before claim: Finance validation owner, current exposure baseline, and finance-reviewed release timing.",
    realizationStage: "Forecast",
    confidence: "Needs Validation",
    benefitAssurance: "Forecast Only",
    evidenceHighlights: [
      {
        id: "evidence-capital-forecast",
        label: "Working capital release forecast",
        displayValue: "$1.2M forecasted release",
        evidenceType: "Estimated",
        evidenceRole: "Financial Signal",
        sourceSystem: "Finance",
        sourceCredibility: "Finance Reviewed",
        confidence: "Medium",
        isStale: false,
        supportsClaimCount: 2,
        evidenceUseLabel: "Used across 2 linked records",
        comparisonContext:
          "Forecasted $1.2M working capital release; finance review pending.",
        timeWindow: "FY26 Q1",
      },
    ],
    operationalImpacts: [],
    financialImpact: {
      displayValue: "$1.2M forecasted release",
      stage: "Forecast",
      financeValidated: false,
      validationStatus: "Forecast",
      isForecast: true,
      caveat:
        "Forecast only. Do not present as realized until Finance validates the benefit.",
    },
    sourceSystems: ["Finance", "QMS"],
    primarySourceOfTruth: "Finance",
    decisionRecommendation: "Validate",
    decisionPosture: "Do not claim until Finance validates",
    decisionRationale:
      "Financial value is still forecast, so leadership should validate the benefit with Finance.",
    nextAction:
      "Confirm finance-reviewed baseline, current exposure, and release timing.",
    financeValidationStatus: "Forecast",
    operationsReviewStatus: "Needs Review",
    linkedOutcomeIds: ["outcome-working-capital-released"],
    linkedLeadingIndicatorIds: ["indicator-mrb-disposition-cycle-time"],
    linkedContributionClaimIds: ["mapping-working-capital"],
    reviewCadence: "Quarterly finance review",
    reviewWarnings: ["Financial value is forecast until Finance validates it"],
  };
  return {
    headlineImpacts: [
      {
        id: "headline-material",
        label: "Shortage advance warning",
        displayValue: "12.4 warning days",
        linkedBenefitStoryId: materialStory.id,
        linkedBenefitStoryTitle: materialStory.title,
        supportingStoryId: materialStory.id,
        supportingStoryTitle: materialStory.title,
        businessArea: materialStory.businessArea,
        confidence: materialStory.confidence,
        benefitAssurance: materialStory.benefitAssurance,
        realizationStage: materialStory.realizationStage,
        sourceSystem: "ERP",
        timeWindow: "FY26 Q1",
      },
      {
        id: "headline-working-capital",
        label: "Working capital release forecast",
        displayValue: "$1.2M forecasted release",
        linkedBenefitStoryId: workingCapitalStory.id,
        linkedBenefitStoryTitle: workingCapitalStory.title,
        supportingStoryId: workingCapitalStory.id,
        supportingStoryTitle: workingCapitalStory.title,
        businessArea: workingCapitalStory.businessArea,
        confidence: workingCapitalStory.confidence,
        benefitAssurance: workingCapitalStory.benefitAssurance,
        realizationStage: workingCapitalStory.realizationStage,
        sourceSystem: "Finance",
        timeWindow: "FY26 Q1",
        isForecast: true,
      },
    ],
    executiveReadyCount: 1,
    operationallyCredibleCount: 0,
    forecastCount: 1,
    needsEvidenceCount: 0,
    atRiskCount: 0,
    decisionsNeededCount: 1,
    financeValidationNeededCount: 1,
    benefitAreaSummaries: [
      {
        businessArea: "Material & Supplier Readiness",
        areaName: "Material & Supplier Readiness",
        executiveMeaning:
          "Whether material constraints and supplier commitments are visible early enough to protect schedule.",
        storyCount: 1,
        strongestEvidenceLabel: "Shortage advance warning",
        strongestEvidenceValue: "12.4 warning days",
        assuranceSummary: "1 Executive Ready",
        decisionSummary: "1 Scale",
        storyIds: [materialStory.id],
      },
      {
        businessArea: "Working Capital & Inventory Control",
        areaName: "Working Capital & Inventory Control",
        executiveMeaning:
          "Whether inventory visibility and disposition control can support finance-reviewed capital release.",
        storyCount: 1,
        strongestEvidenceLabel: "Working capital release forecast",
        strongestEvidenceValue: "$1.2M forecasted release",
        assuranceSummary: "1 Forecast Only",
        decisionSummary: "1 Validate",
        storyIds: [workingCapitalStory.id],
      },
    ],
    topBenefitStories: [materialStory, workingCapitalStory],
    attentionItems: [workingCapitalStory],
  };
}
