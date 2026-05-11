import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test.describe("Metric Trends", () => {
  test("renders forecast and actual metric movement with value item markers", async ({
    page,
  }) => {
    await mockBenefitTrends(page);

    await page.goto("/benefits/trends");

    await expect(page).toHaveURL(/\/benefits\/trends/);
    const navLink = page
      .locator(".nav-rail")
      .getByRole("link", { name: "Metric Trends" });
    await expect(navLink).toBeVisible();
    await expect(navLink).toHaveClass(/active/);
    await expect(
      page.locator(".nav-rail").getByText("Backstage", { exact: true }),
    ).toBeVisible();
    const storyNav = page.getByLabel("Executive benefit story navigation");
    await expect(storyNav).toContainText("Metrics Summary");
    await expect(storyNav).toContainText("Metric Trends");
    await expect(storyNav).toContainText("Briefing Readiness");
    await expect(
      storyNav.getByRole("link", { name: "Metric Trends" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      storyNav.getByRole("link", { name: "Metrics Summary" }),
    ).toHaveAttribute("href", "/benefits");
    await expect(
      page.getByRole("heading", {
        name: "Metric Trends",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page
        .getByText(
          "What outcomes are improving over time?",
        )
        .first(),
    ).toBeVisible();
    await expect(page.getByLabel("Metric trend command strip")).toContainText(
      "KPI / Metrics improving",
    );
    await expect(page.getByLabel("Metric trend command strip")).toContainText(
      "Recent Value Items",
    );
    await expect(page.getByLabel("Metric trend command strip")).toContainText(
      "Upcoming Value Items",
    );
    await expect(page.getByLabel("Metric trend command strip")).toContainText(
      "Programs needing attention",
    );
    await expect(
      page.getByLabel("Metric trend command strip"),
    ).not.toContainText("series");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Delivered");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Watch");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("KPI / Metrics");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Source-owned operational metric");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Roadmap value associated with this signal");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Forecast influence, not confirmed causation");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Initiative: Line constraint aging control");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Source proof and validation support");
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText(
      "Actual movement is backed by kit readiness dashboard export",
    );
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Last source proof: 2025-09-12");
    await expect(
      page.locator(".trend-card.behind_forecast").first(),
    ).toContainText("trails the Forecast path");
    await expect(
      page.locator(".trend-card.behind_forecast").first(),
    ).toContainText("Behind forecast");
    await expect(
      page.locator(".trend-card.forecast_only").first(),
    ).toContainText("Forecast only");
    await expect(
      page.locator(".trend-card.evidence_needed").first(),
    ).toContainText("Missing value link");
    await expect(
      page.locator(".trend-card.forecast_only").first(),
    ).toContainText("Actual / observed movement is not available yet");
    await expect(page.locator(".forecast-line")).toHaveCount(4);
    await expect(page.locator(".actual-line")).toHaveCount(2);
    await expect(page.locator(".line-label.forecast-label")).toHaveCount(4);
    await expect(page.locator(".line-label.actual-label")).toHaveCount(2);
    await expect(page.locator(".chart-marker")).toHaveCount(10);
    await expect(page.locator(".chart-marker.actual-marker")).toHaveCount(6);
    await expect(page.locator(".chart-marker.forecast-marker")).toHaveCount(4);
    await expect(page.locator(".chart-marker").first()).toBeVisible();
    await expect(
      page
        .locator('.chart-marker[href*="value-aged-blocker-heat-map"]')
        .first(),
    ).toHaveAttribute(
      "href",
      /valueItemIds=value-aged-blocker-heat-map.*#trend-source/,
    );
    await expect(
      page.getByLabel("Metric trends grouped by program"),
    ).toContainText("Aging blocker heat map released");
    await expect(page.getByText("Forecast path").first()).toBeVisible();
    await expect(page.getByText("Actual / observed path").first()).toBeVisible();
    await expect(
      page.getByLabel("Value Item annotations on this chart").first(),
    ).toContainText("actual / observed marker");
    await expect(
      page.getByRole("link", { name: "Timeline value view" }).first(),
    ).toBeVisible();
  });

  test("attention view keeps benefit review states clean and executive-facing", async ({
    page,
  }) => {
    await mockBenefitTrends(page);

    await page.goto("/benefits/trends");
    await page.getByText("Refine view").click();
    await page.getByRole("button", { name: "Attention view" }).click();

    await expect(
      page.getByLabel("Executive attention metric trends"),
    ).toBeVisible();
    await expect(
      page.getByLabel("Executive attention metric trends"),
    ).toContainText("Metric movement needing leadership read");
    await expect(
      page.getByLabel("Executive attention metric trends"),
    ).toContainText("Aged completion blockers");
    await expect(
      page.getByLabel("Executive attention metric trends"),
    ).toContainText("Forecast inventory buffer days");
    await expect(
      page.getByLabel("Executive attention metric trends"),
    ).toContainText("Engineering response evidence package");
    await expect(
      page.getByLabel("Executive attention metric trends"),
    ).not.toContainText("Pre-build kit readiness");
    await expect(page.locator(".executive-attention .trend-card")).toHaveCount(
      3,
    );
    await expect(page.locator(".executive-attention .actual-line")).toHaveCount(
      1,
    );
    await expect(
      page.locator(".executive-attention .forecast-line"),
    ).toHaveCount(3);
  });

  test("watch and missing-value-link filters isolate review work", async ({
    page,
  }) => {
    await mockBenefitTrends(page);

    await page.goto("/benefits/trends");
    await page.getByText("Refine view").click();
    await page.getByRole("button", { name: /Watch/ }).click();

    await expect(page.locator(".trend-card")).toHaveCount(1);
    await expect(page.locator(".trend-card.behind_forecast")).toContainText(
      "Aged completion blockers",
    );
    await expect(page.locator(".trend-card")).not.toContainText(
      "Pre-build kit readiness",
    );

    await page.getByRole("button", { name: /Missing value link/ }).click();
    await expect(page.locator(".trend-card")).toHaveCount(1);
    await expect(page.locator(".trend-card.evidence_needed")).toContainText(
      "Engineering response evidence package",
    );
    await expect(page.locator(".trend-card.evidence_needed")).toContainText(
      "needs clearer roadmap value association",
    );
  });

  test("presentation and capture variants stay screenshot-safe with source caveats", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("ivt.darkMode", "true");
    });
    await mockBenefitTrends(page);

    await page.goto("/presentation/benefits/trends");
    await expect(page).toHaveURL(/\/presentation\/benefits\/trends/);
    await expect(page.locator("main.presentation-trends")).toBeVisible();
    await expect(page.locator(".nav-rail")).not.toBeVisible();
    await expect(page.locator(".command-bar")).not.toBeVisible();
    await expect(page.locator(".trend-filter-row")).toHaveCount(0);
    await expect(page.getByLabel("Metric trends utility actions")).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: /^(Add|Edit|Save)$/i }),
    ).toHaveCount(0);
    await expect(
      page.locator("main.presentation-trends").getByRole("button"),
    ).toHaveCount(0);
    await expect(
      page.locator("main.presentation-trends").getByRole("link"),
    ).toHaveCount(0);
    await expect(
      page
        .locator("main.presentation-trends")
        .locator("input, select, textarea"),
    ).toHaveCount(0);
    await expectCleanRouteFrame(
      page,
      "main.presentation-trends",
      "presentation metric trends",
    );
    await expectCleanMetricTrendCaveats(
      page,
      "main.presentation-trends",
      "presentation metric trends",
    );
    await expect(
      page.locator(".trend-card.forecast_only").first(),
    ).toContainText("Forecast only");
    await expect(page.locator(".chart-marker")).toHaveCount(10);
    await expect(page.locator("a.chart-marker")).toHaveCount(0);
    await expect(page.locator(".value-marker-list a")).toHaveCount(0);
    await page.emulateMedia({ media: "print" });
    await expectCleanMetricTrendCaveats(
      page,
      "main.presentation-trends",
      "print presentation metric trends",
    );
    await expect(
      page.locator("main.presentation-trends").getByRole("button"),
    ).toHaveCount(0);
    await expect(
      page.locator("main.presentation-trends").getByRole("link"),
    ).toHaveCount(0);
    await page.emulateMedia({ media: "screen" });

    await page.goto("/capture/benefits/trends");
    await expect(page).toHaveURL(/\/capture\/benefits\/trends/);
    await expect(page.locator("main.capture-trends")).toBeVisible();
    await expect(page.locator(".nav-rail")).not.toBeVisible();
    await expect(page.locator(".command-bar")).not.toBeVisible();
    await expect(page.locator(".trend-filter-row")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^(Add|Edit|Save)$/i }),
    ).toHaveCount(0);
    await expect(page.getByLabel("Metric trends utility actions")).toHaveCount(
      0,
    );
    await expect(
      page.locator("main.capture-trends").getByRole("button"),
    ).toHaveCount(0);
    await expect(
      page.locator("main.capture-trends").getByRole("link"),
    ).toHaveCount(0);
    await expect(
      page.locator("main.capture-trends").locator("input, select, textarea"),
    ).toHaveCount(0);
    await expectCleanRouteFrame(
      page,
      "main.capture-trends",
      "capture metric trends",
    );
    await expectCleanMetricTrendCaveats(
      page,
      "main.capture-trends",
      "capture metric trends",
    );
    await expect(page.locator("a.chart-marker")).toHaveCount(0);
    await expect(page.locator(".value-marker-list a")).toHaveCount(0);
  });
});

async function expectCleanMetricTrendCaveats(
  page: Page,
  selector: string,
  surfaceName: string,
) {
  const root = page.locator(selector);
  await expect(root, `${surfaceName} should keep the hierarchy cue`).toContainText(
    "Portfolio > Program > Initiative > Value Item > KPI / Metric",
  );
  await expect(root, `${surfaceName} should not read like BI`).toContainText(
    "Outcome movement tied to roadmap value without turning into BI",
  );
  await expect(root, `${surfaceName} should keep forecast caveats`).toContainText(
    "Actual / observed points and forecast points stay visually separate",
  );
  await expect(root, `${surfaceName} should keep source ownership visible`).toContainText(
    "Source-owned operational metric",
  );
  await expect(root, `${surfaceName} should keep roadmap association visible`).toContainText(
    "Roadmap value associated with this signal",
  );
  await expect(root, `${surfaceName} should keep causation caveats visible`).toContainText(
    "Forecast influence, not confirmed causation",
  );
  await expect(
    root.locator(".trend-card", { hasText: "Aged completion blockers" }),
    `${surfaceName} should keep MES source ownership on the watch metric card`,
  ).toContainText(
    "Source-owned operational metric from MES; roadmap value is associated, not claimed as direct causation.",
  );
  await expect(
    root.locator(".trend-card", { hasText: "Pre-build kit readiness" }),
    `${surfaceName} should keep ERP source ownership on the ready metric card`,
  ).toContainText(
    "Source-owned operational metric from ERP; roadmap value is associated, not claimed as direct causation.",
  );
  await expect(
    root
      .locator(".trend-card", { hasText: "Aged completion blockers" })
      .locator(".series-link-row.static-links"),
    `${surfaceName} should keep static Program context instead of links`,
  ).toContainText("Program: Production Completion Readiness");
  await expect(
    root.locator(".value-marker-static.actual-marker").first(),
    `${surfaceName} should keep actual association labels visible`,
  ).toContainText("Actual / observed association");
  await expect(
    root.locator(".value-marker-static.forecast-marker").first(),
    `${surfaceName} should keep forecast association labels visible`,
  ).toContainText("Forecast association");
}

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

async function mockBenefitTrends(page: Page) {
  await page.route("**/api/v1/auth/me", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "user-visual",
          email: "visual.value@company.com",
          displayName: "Visual Reviewer",
          roles: ["admin"],
          isActive: true,
        },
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
      totalSeries: 4,
      benefitsImproving: 2,
      behindForecast: 1,
      actualsValidated: 2,
      evidenceGaps: 2,
      forecastOnlyCount: 1,
      readyToBriefCount: 1,
      validatingCount: 0,
      strongestImprovingProgram: {
        programId: "program-manufacturing-flow",
        programName: "Production Completion Readiness",
        improvementLabel: "15.5% improvement from baseline",
      },
      largestVariance: {
        seriesId: "trend-program-manufacturing-flow-aged-completion-blockers",
        metricLabel: "Aged completion blockers",
        programName: "Production Completion Readiness",
        varianceLabel: "5 behind forecast",
      },
    },
    series: [
      {
        id: "trend-program-manufacturing-flow-aged-completion-blockers",
        programId: "program-manufacturing-flow",
        programName: "Production Completion Readiness",
        initiativeIds: ["initiative-line-constraint-aging-control"],
        valueItemIds: [
          "value-aged-blocker-heat-map",
          "value-daily-constraint-aging-review",
          "value-blocker-escalation-alerts",
        ],
        kpiId: "kpi-work-in-progress-aging",
        measureId: "indicator-aged-completion-blockers",
        metricLabel: "Aged completion blockers",
        unitOfMeasure: "count",
        valueDirection: "decrease",
        baselineValue: 200,
        forecastFinalValue: 164,
        actualFinalValue: 169,
        varianceLabel: "5 behind forecast",
        readiness: "behind_forecast",
        evidencePosture: "validated_actuals",
        trustLabel: "Behind forecast",
        trustReasons: [
          "Actual movement is backed by MES completion aging snapshot, blocked WIP aging report, and supervisor recovery board extract evidence, but the actual line trails forecast.",
        ],
        evidenceSummary: {
          evidenceSignalCount: 3,
          validatedEvidenceCount: 3,
          sourceSystems: ["MES"],
          lastEvidenceDate: "2025-05-30",
        },
        briefableActualPointCount: 3,
        forecastOnlyPointCount: 0,
        operatingReview: {
          currentMovement: "Actual path: 200 baseline to 169",
          forecastActualPosture:
            "Actual line is 5 behind forecast; explain the recovery path before briefing.",
          varianceExplanation:
            "Behind forecast because current proof still points to operational blockers in the supporting proof points.",
          varianceReason: "operational_blocker",
          decisionImplication:
            "Sponsor attention needed on the blocker or recovery story before briefing.",
          nextProofStep:
            "Review blocker recovery source proof before the next operating review.",
          supportingProofPoints: [
            {
              valueItemId: "value-aged-blocker-heat-map",
              valueItemTitle: "Aging blocker heat map released",
              initiativeId: "initiative-line-constraint-aging-control",
              initiativeName: "Line constraint aging control",
              evidenceSignalIds: ["evidence-value-aged-blocker-heat-map"],
              evidenceSourceLabels: ["MES completion aging snapshot"],
              readiness: "behind_forecast",
            },
          ],
        },
        points: [
          trendPoint(
            "2024 Q2",
            "2024-06-28",
            188,
            190,
            "Aging blocker heat map released",
            "value-aged-blocker-heat-map",
            "behind_forecast",
          ),
          trendPoint(
            "2024 Q4",
            "2024-12-13",
            176,
            178,
            "Daily constraint aging review adopted",
            "value-daily-constraint-aging-review",
            "behind_forecast",
          ),
          trendPoint(
            "2025 Q2",
            "2025-05-30",
            164,
            169,
            "Blocker escalation alerts rolled out",
            "value-blocker-escalation-alerts",
            "ready_to_brief",
          ),
        ],
      },
      {
        id: "trend-program-material-readiness-pre-build-kit-readiness",
        programId: "program-material-readiness",
        programName: "Material Readiness and Supply Constraints",
        initiativeIds: ["initiative-kitting-exception-closure-cell"],
        valueItemIds: [
          "value-kit-shortage-reason-codes",
          "value-part-substitution-review",
          "value-pre-build-kit-readiness-check",
        ],
        kpiId: "kpi-material-readiness-rate",
        measureId: "indicator-pre-build-kit-readiness",
        metricLabel: "Pre-build kit readiness",
        unitOfMeasure: "percent",
        valueDirection: "increase",
        baselineValue: 72,
        forecastFinalValue: 82,
        actualFinalValue: 83.4,
        varianceLabel: "1.4% better than forecast",
        readiness: "ready_to_brief",
        evidencePosture: "validated_actuals",
        trustLabel: "Ready to brief",
        trustReasons: [
          "Actual movement is backed by kit readiness dashboard export and part shortage exception report evidence.",
        ],
        evidenceSummary: {
          evidenceSignalCount: 3,
          validatedEvidenceCount: 3,
          sourceSystems: ["ERP"],
          lastEvidenceDate: "2025-09-12",
        },
        briefableActualPointCount: 3,
        forecastOnlyPointCount: 0,
        operatingReview: {
          currentMovement: "Actual path: 72% baseline to 83.4%",
          forecastActualPosture:
            "Actual line is 1.4% better than forecast; ready to brief with attribution caveats visible.",
          varianceExplanation:
            "Validated improvement: achieved proof points and kit readiness evidence support the actual movement.",
          varianceReason: "validated_improvement",
          decisionImplication:
            "Ready to brief as delivered proof, with source and attribution caveats visible.",
          nextProofStep:
            "Use kit readiness proof in the operating review and keep ERP freshness visible.",
          supportingProofPoints: [
            {
              valueItemId: "value-pre-build-kit-readiness-check",
              valueItemTitle: "Pre-build kit readiness check",
              initiativeId: "initiative-kitting-exception-closure-cell",
              initiativeName: "Kitting exception closure cell",
              evidenceSignalIds: [
                "evidence-value-pre-build-kit-readiness-check",
              ],
              evidenceSourceLabels: ["kit readiness dashboard export"],
              readiness: "ready_to_brief",
            },
          ],
        },
        points: [
          trendPoint(
            "2024 Q3",
            "2024-08-23",
            76,
            77.2,
            "Kit shortage reason codes",
            "value-kit-shortage-reason-codes",
            "validating",
          ),
          trendPoint(
            "2025 Q1",
            "2025-02-14",
            79.5,
            80.4,
            "Part-substitution review workflow",
            "value-part-substitution-review",
            "validating",
          ),
          trendPoint(
            "2025 Q3",
            "2025-09-12",
            82,
            83.4,
            "Pre-build kit readiness check",
            "value-pre-build-kit-readiness-check",
            "ready_to_brief",
          ),
        ],
      },
      {
        id: "trend-program-mrb-bfe-working-capital-forecast-buffer-days",
        programId: "program-mrb-bfe-working-capital",
        programName: "MRB, BFE, and Working Capital Readiness",
        initiativeIds: ["initiative-forecast-benefit-validation-gap"],
        valueItemIds: [
          "value-forecast-buffer-hypothesis",
          "value-forecast-buffer-validation-needed",
        ],
        kpiId: "kpi-inventory-aging",
        measureId: "indicator-inventory-buffer-days",
        metricLabel: "Forecast inventory buffer days",
        unitOfMeasure: "inventory_buffer_days",
        valueDirection: "decrease",
        baselineValue: 18,
        forecastFinalValue: 15.2,
        varianceLabel: "Forecast only",
        readiness: "forecast_only",
        evidencePosture: "forecast_only",
        trustLabel: "Forecast only",
        trustReasons: [
          "Forecast movement is not yet backed by achieved proof.",
        ],
        evidenceSummary: {
          evidenceSignalCount: 2,
          validatedEvidenceCount: 0,
          sourceSystems: ["Finance"],
          missingEvidenceReason:
            "Forecast movement is not yet backed by achieved proof.",
          lastEvidenceDate: "2025-11-07",
        },
        briefableActualPointCount: 0,
        forecastOnlyPointCount: 2,
        operatingReview: {
          currentMovement: "Forecast path: 18 baseline to 15.2",
          forecastActualPosture:
            "Forecast contribution only; actual proof is not available yet.",
          varianceExplanation:
            "Forecast contribution; finance validation is pending before this can be used as actual value.",
          varianceReason: "finance_validation_pending",
          decisionImplication:
            "Keep as forecast contribution until Finance validates actual impact.",
          nextProofStep:
            "Attach Finance-reviewed actual validation before treating the forecast as realized benefit.",
          supportingProofPoints: [
            {
              valueItemId: "value-forecast-buffer-validation-needed",
              valueItemTitle: "Finance validation needed",
              initiativeId: "initiative-forecast-benefit-validation-gap",
              initiativeName: "Forecast benefit validation gap",
              evidenceSignalIds: [
                "evidence-value-forecast-buffer-validation-needed",
              ],
              evidenceSourceLabels: ["Finance validation needed"],
              readiness: "forecast_only",
            },
          ],
        },
        points: [
          trendPoint(
            "2025 Q2",
            "2025-06-20",
            16.4,
            undefined,
            "Inventory buffer forecast hypothesis",
            "value-forecast-buffer-hypothesis",
            "forecast_only",
          ),
          trendPoint(
            "2025 Q4",
            "2025-11-07",
            15.2,
            undefined,
            "Finance validation needed",
            "value-forecast-buffer-validation-needed",
            "forecast_only",
          ),
        ],
      },
      {
        id: "trend-program-engineering-response-evidence-package",
        programId: "program-engineering-response",
        programName: "Manufacturing Engineering Response",
        initiativeIds: ["initiative-engineering-evidence-refresh"],
        valueItemIds: [
          "value-engineering-intake-rules",
          "value-engineering-sla-evidence-refresh",
        ],
        kpiId: "kpi-engineering-response-time",
        measureId: "indicator-engineering-response-aging",
        metricLabel: "Engineering response evidence package",
        unitOfMeasure: "median_hours",
        valueDirection: "decrease",
        baselineValue: 42,
        forecastFinalValue: 34,
        varianceLabel: "Evidence needed",
        readiness: "evidence_needed",
        evidencePosture: "evidence_gap",
        trustLabel: "Evidence needed",
        trustReasons: [
          "Actual movement was entered, but the available proof is too weak to brief as an actual.",
        ],
        evidenceSummary: {
          evidenceSignalCount: 2,
          validatedEvidenceCount: 0,
          sourceSystems: ["Manual Review"],
          missingEvidenceReason:
            "Actual movement was entered, but the available proof is too weak to brief as an actual.",
          lastEvidenceDate: "2025-09-26",
        },
        briefableActualPointCount: 0,
        forecastOnlyPointCount: 2,
        operatingReview: {
          currentMovement: "Forecast path: 42 hrs baseline to 34 hrs",
          forecastActualPosture:
            "Actual movement is withheld until usable evidence is validated.",
          varianceExplanation:
            "Evidence gap: Actual movement was entered, but the available proof is too weak to brief as an actual.",
          varianceReason: "evidence_gap",
          decisionImplication:
            "Hold out of claimed Actual/Observed value and ask the review owner for source-backed proof.",
          nextProofStep:
            "Attach measured or review-backed engineering response evidence before showing an actual benefit line.",
          supportingProofPoints: [
            {
              valueItemId: "value-engineering-sla-evidence-refresh",
              valueItemTitle: "SLA evidence refresh needed",
              initiativeId: "initiative-engineering-evidence-refresh",
              initiativeName: "Engineering evidence refresh",
              evidenceSignalIds: [
                "evidence-value-engineering-sla-evidence-refresh",
              ],
              evidenceSourceLabels: ["Manual Review"],
              readiness: "evidence_needed",
            },
          ],
        },
        points: [
          trendPoint(
            "2025 Q1",
            "2025-03-21",
            38,
            undefined,
            "Production issue intake rules",
            "value-engineering-intake-rules",
            "evidence_needed",
          ),
          trendPoint(
            "2025 Q3",
            "2025-09-26",
            34,
            undefined,
            "SLA evidence refresh needed",
            "value-engineering-sla-evidence-refresh",
            "evidence_needed",
          ),
        ],
      },
    ],
  };
}

function trendPoint(
  period: string,
  date: string,
  forecastValue: number,
  actualValue: number | undefined,
  label: string,
  valueItemId: string,
  readiness: string,
) {
  return {
    period,
    date,
    forecastValue,
    actualValue,
    valueItemIds: [valueItemId],
    valueItemTitles: [label],
    initiativeIds: ["initiative-seed"],
    evidenceSignalIds: [`evidence-${valueItemId}`],
    evidenceSourceLabels: ["Seeded evidence source"],
    label,
    readiness,
    forecastLabel: `${forecastValue} forecast`,
    actualLabel:
      actualValue === undefined ? undefined : `${actualValue} actual`,
  };
}
