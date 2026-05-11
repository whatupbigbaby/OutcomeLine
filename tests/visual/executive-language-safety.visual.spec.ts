import { expect, test, type Locator, type Page } from "@playwright/test";

const apiUrl = (
  process.env.VALUE_TRAK_API_URL ?? "http://127.0.0.1:3000"
).replace(/\/$/, "");
const webUrl = (
  process.env.VALUE_TRAK_WEB_URL ?? "http://127.0.0.1:4200"
).replace(/\/$/, "");

const programIdCache = new Map<string, string>();

const primaryProgramName = "MRO and AOG Service Readiness";
const presentationProgramNames = [
  "Material Readiness - Wing Line Constraint Cell",
  "Factory Machine Readiness - Critical Machining Cell",
  "Production Completion Readiness - Final Assembly Line 2",
  "Manufacturing Engineering Response - Structures",
];

const dangerousExecutiveClaims: Array<{ label: string; pattern: RegExp }> = [
  { label: "guaranteed ROI", pattern: /\bguaranteed\s+ROI\b/i },
  { label: "ROI shorthand", pattern: /\bROI\b/i },
  { label: "realized savings", pattern: /\brealized\s+savings\b/i },
  { label: "savings realized", pattern: /\bsavings\s+realized\b/i },
  {
    label: "additive financial value",
    pattern: /\badditive\s+(total\s+)?(financial\s+)?value\b/i,
  },
  {
    label: "total financial value",
    pattern: /\btotal\s+(financial\s+)?value\s+(delivered|realized|added)\b/i,
  },
  {
    label: "OutcomeLine-owned KPI claim",
    pattern:
      /\bOutcomeLine\s+(owns|controls|manages)\s+(live\s+)?(enterprise\s+)?KPI\b/i,
  },
  {
    label: "OutcomeLine-owned enterprise KPI baseline",
    pattern: /\bOutcomeLine-owned\s+enterprise\s+KPI\b/i,
  },
  {
    label: "fake signed KPI delta",
    pattern: /[+-]\s?\d+(?:\.\d+)?%/,
  },
  {
    label: "project status dashboard framing",
    pattern: /\b(project|initiative)\s+status\s+(dashboard|report|page)\b/i,
  },
  { label: "project complete headline", pattern: /\bproject\s+complete\b/i },
  { label: "completed projects rollup", pattern: /\bcompleted\s+projects\b/i },
  {
    label: "RAG status shorthand",
    pattern: /\b(green|yellow|red)\s*\/\s*(green|yellow|red)\b/i,
  },
];

const rawCleanRouteMechanics: Array<{ label: string; pattern: RegExp }> = [
  { label: "ContributionClaim type name", pattern: /\bContributionClaim\b/ },
  { label: "EvidenceSignal type name", pattern: /\bEvidenceSignal\b/ },
  {
    label: "AttributionStrength type name",
    pattern: /\bAttributionStrength\b/,
  },
  { label: "governance repair record", pattern: /\bRepair Action\b/i },
  { label: "saved governance record", pattern: /\bSaved governance\b/i },
  {
    label: "generated governance guidance",
    pattern: /\bGenerated guidance\b/i,
  },
  { label: "value story rules tab", pattern: /\bValue Story Rules\b/i },
  { label: "coverage matrix tab", pattern: /\bCoverage Matrix\b/i },
  { label: "evidence register tab", pattern: /\bEvidence Register\b/i },
  { label: "benefit audit tab", pattern: /\bBenefit Story Audit\b/i },
  { label: "readiness source action", pattern: /\bOpen readiness source\b/i },
  { label: "benefit review queue", pattern: /\bExecutive Briefing Queue\b/i },
  {
    label: "working review action",
    pattern: /\bRecord Realization Review\b/i,
  },
  {
    label: "clean-route evidence readiness wording",
    pattern: /\bevidence\s+readiness\b/i,
  },
  {
    label: "clean-route evidence gap wording",
    pattern: /\bevidence\s*\/\s*readiness gaps\b|\bevidence gap\b/i,
  },
];

const internalExecutiveNoise: Array<{ label: string; pattern: RegExp }> = [
  { label: "Contribution claim", pattern: /\bContribution\s+claim\b/i },
  { label: "ContributionClaim type name", pattern: /\bContributionClaim\b/ },
  { label: "Evidence signal", pattern: /\bEvidence\s+signal\b/i },
  { label: "EvidenceSignal type name", pattern: /\bEvidenceSignal\b/ },
  { label: "Repair queue", pattern: /\bRepair\s+queue\b/i },
  { label: "Mapping rule", pattern: /\bMapping\s+rule\b/i },
  { label: "Coverage matrix", pattern: /\bCoverage\s+matrix\b/i },
  { label: "Unsupported story", pattern: /\bUnsupported\s+story\b/i },
  { label: "Forecast needs review", pattern: /\bForecast\s+needs\s+review\b/i },
];

test.describe("executive language safety regression", () => {
  test("working executive surfaces stay evidence-safe and value-story led", async ({
    page,
  }) => {
    const dashboardQuery = scorecardQuery();
    const [programId] = await programIdsByName(page, [primaryProgramName]);

    const surfaces = [
      {
        name: "initiative catalog",
        url: "/initiatives",
        ready: '[data-testid="initiative-catalog"]',
        expected: [
          /Initiatives by Program/i,
          /Recent Value Items/i,
          /Upcoming Value Items/i,
          /Primary KPI \/ Metric/i,
          /More filters/i,
        ],
        metricSelector:
          ".catalog-groups > .initiative-group:first-of-type .initiative-tile-grid > .initiative-tile:first-of-type .tile-executive-grid > span",
        maxMetrics: 4,
        collapsedDetails: [
          ".portfolio-detail-panel",
          ".briefing-queue-disclosure",
        ],
        absentSelectors: [".advanced-filter-panel"],
      },
      {
        name: "dashboard",
        url: `/dashboard?${dashboardQuery}`,
        ready: ".executive-scorecard-page",
        expected: [
          /Portfolio operating review/i,
          /Portfolio Value Review/i,
          /Program > Initiative > Value Item > KPI \/ Metric/i,
          /What landed recently/i,
          /What is coming next/i,
          /Where leadership should focus/i,
          /Source-owned KPI \/ Metric movement/i,
        ],
        metricSelector: ".portfolio-metric-list article",
        maxMetrics: 4,
      },
      {
        name: "dashboard executive alias",
        url: `/dashboard/executive?${dashboardQuery}`,
        ready: ".executive-scorecard-page",
        expected: [
          /Portfolio operating review/i,
          /Portfolio Value Review/i,
          /What landed recently/i,
          /What is coming next/i,
          /Source-owned KPI \/ Metric movement/i,
        ],
      },
      {
        name: "executive scorecard alias",
        url: `/executive-scorecard?${dashboardQuery}`,
        ready: ".executive-scorecard-page",
        expected: [
          /Portfolio operating review/i,
          /Portfolio Value Review/i,
          /Where leadership should focus/i,
          /Source-owned KPI \/ Metric movement/i,
        ],
      },
      {
        name: "programs",
        url: "/programs",
        ready: ".program-workspace",
        expected: [
          /Program portfolio/i,
          /Program/i,
          /Why it matters/i,
          /Recent value delivered/i,
          /Next expected value/i,
          /Primary KPI \/ Metric/i,
        ],
        metricSelector: ".program-tile-grid .program-value-card",
        maxMetrics: 12,
        collapsedDetails: [".program-filter-detail"],
      },
      {
        name: "timeline",
        url: `/timeline?${dashboardQuery}`,
        ready: ".timeline-page",
        expected: [
          /Timeline workspace/i,
          /Leadership attention/i,
          /Recent delivered/i,
          /Upcoming expected/i,
          /KPI \/ Metric or value score/i,
        ],
        collapsedDetails: [
          ".timeline-advanced-menu",
          ".timeline-secondary-actions",
        ],
        absentSelectors: [".timeline-summary-panel"],
      },
      {
        name: "benefits",
        url: "/benefits",
        ready: "main.benefits-page",
        expected: [
          /Outcome movement tied to roadmap value/i,
          /Outcome movement connected to roadmap value/i,
          /Value supporting this outcome/i,
          /Upcoming/i,
          /Missing value link/i,
          /official measure actuals remain with source systems/i,
        ],
        metricSelector: ".benefit-primary-metrics article",
        maxMetrics: 4,
        collapsedDetails: [".benefit-detail-rollup"],
      },
      {
        name: "briefing readiness",
        url: "/outcome-mapping",
        ready: "main.outcome-page",
        expected: [
          /Briefing Readiness/i,
          /Program > Initiative > Value Item > KPI \/ Metric/i,
          /Missing Value Links/i,
          /Items needing executive decision/i,
        ],
        metricSelector: ".briefing-readiness-hero .summary-strip article",
        maxMetrics: 4,
        collapsedDetails: [".lineage-advanced-panel"],
      },
      {
        name: "program detail",
        url: `/programs/${programId}`,
        ready: ".program-detail-workspace",
        expected: [
          /Program Value Brief/i,
          /Program Value Journey/i,
          /Leadership focus/i,
          /Recent Value Items/i,
          /Upcoming Value Items/i,
          /Initiatives/i,
          /KPI \/ Metric Impact/i,
        ],
        metricSelector: ".program-brief-metric-list article",
        maxMetrics: 4,
        collapsedDetails: [
          "details.program-support-workbench",
          "details.program-value-capture-strip",
          "details.program-workbench-toolbar",
          "details.program-measures-section",
        ],
      },
      {
        name: "value items",
        url: "/value-stories",
        ready: "main.value-stories-page",
        expected: [
          /Value Items delivered or coming next/i,
          /Hierarchy/i,
          /KPI \/ Metric source signal/i,
          /Recent|Upcoming/i,
        ],
      },
    ] as const;

    for (const surface of surfaces) {
      const root = await openSurface(page, surface.url, surface.ready);
      await expectLanguage(root, surface.expected, surface.name);
      await expectNoDangerousClaims(root, surface.name);
      await expectNoInternalExecutiveNoise(root, surface.name);
      if ("metricSelector" in surface) {
        await expectMetricCountAtMost(
          root,
          surface.metricSelector,
          surface.maxMetrics,
          surface.name,
        );
      }
      if ("collapsedDetails" in surface) {
        for (const selector of surface.collapsedDetails) {
          await expectDetailsClosed(
            root.locator(selector).first(),
            surface.name,
            selector,
          );
        }
      }
      if ("absentSelectors" in surface) {
        for (const selector of surface.absentSelectors) {
          await expect(
            root.locator(selector),
            `${surface.name} should keep advanced mechanics out of the default DOM`,
          ).toHaveCount(0);
        }
      }
      if (surface.name === "timeline") {
        await expectReadableTimelineLabels(
          root,
          ".initiative-bar-label",
          surface.name,
        );
      }
    }
  });

  test("presentation and capture artifacts hide controls and raw governance mechanics", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("ivt.darkMode", "true");
    });

    const timelineQuery = await storyQuery(page, presentationProgramNames, {
      preset: "presentation",
      impactScore: "3",
    });
    const dashboardQuery = scorecardQuery({
      preset: "presentation",
      presentation: "true",
    });

    const artifacts = [
      {
        name: "presentation dashboard",
        url: `/presentation/dashboard?${dashboardQuery}`,
        ready: ".executive-scorecard-page.presentation-scorecard",
        root: ".executive-scorecard-page.presentation-scorecard",
        expected: [
          /Executive Brief/i,
          /Portfolio value headline/i,
          /Recent value delivered/i,
          /Upcoming value expected/i,
          /Programs needing attention/i,
          /KPI \/ Metric movement summary/i,
        ],
        forbiddenSelectors: [
          ".scorecard-filter-line",
          ".scorecard-actions",
          ".dashboard-drilldown-strip",
          ".review-readiness-row",
          ".readiness-scan-panel",
          ".benefit-readiness-strip",
        ],
        metricSelector: ".presentation-dashboard-board > article",
        maxMetrics: 5,
      },
      {
        name: "capture dashboard",
        url: `/capture/dashboard?${dashboardQuery}`,
        ready: ".executive-scorecard-page.capture-safe",
        root: ".executive-scorecard-page.capture-safe",
        expected: [
          /Executive Brief/i,
          /Portfolio value headline/i,
          /Recent value delivered/i,
          /Upcoming value expected/i,
          /Programs needing attention/i,
          /KPI \/ Metric movement summary/i,
          /Sponsor decision needed/i,
        ],
        forbiddenSelectors: [
          ".scorecard-filter-line",
          ".scorecard-actions",
          ".dashboard-drilldown-strip",
          ".review-readiness-row",
          ".readiness-scan-panel",
          ".benefit-readiness-strip",
        ],
        metricSelector: ".presentation-dashboard-board > article",
        maxMetrics: 5,
      },
      {
        name: "presentation timeline",
        url: `/presentation/timeline?${timelineQuery}`,
        ready: ".executive-slide.executive-timeline-slide",
        root: ".executive-slide.executive-timeline-slide",
        expected: [
          /Value Delivery Timeline/i,
          /Recently delivered/i,
          /Near-term value/i,
          /Sponsor attention/i,
          /Value statements reflect current brief-ready support and forecast posture/i,
        ],
        forbiddenSelectors: [
          ".timeline-controls",
          ".filter-rail",
          ".timeline-edit-session-bar",
          ".timeline-drilldown-popover",
          ".presentation-toolbar",
          ".presentation-config-panel",
          ".presentation-export-button",
          ".presentation-regenerate-button",
        ],
        metricSelector: ".executive-callout-strip article",
        maxMetrics: 3,
      },
      {
        name: "capture timeline",
        url: `/capture/timeline?${timelineQuery}`,
        ready:
          ".presentation-page.capture-artifact .executive-slide.executive-timeline-slide",
        root: ".executive-slide.executive-timeline-slide",
        expected: [
          /Value Delivery Timeline/i,
          /Recently delivered/i,
          /Near-term value/i,
          /Sponsor attention/i,
          /Value statements reflect current brief-ready support and forecast posture/i,
        ],
        forbiddenSelectors: [
          ".timeline-controls",
          ".filter-rail",
          ".timeline-edit-session-bar",
          ".timeline-drilldown-popover",
          ".presentation-toolbar",
          ".capture-toolbar",
        ],
        metricSelector: ".executive-callout-strip article",
        maxMetrics: 3,
      },
    ] as const;

    for (const artifact of artifacts) {
      await openSurface(page, artifact.url, artifact.ready);
      const root = page.locator(artifact.root).first();
      await expectLanguage(root, artifact.expected, artifact.name);
      await expectNoDangerousClaims(root, artifact.name);
      await expectNoInternalExecutiveNoise(root, artifact.name);
      await expectNoRawCleanRouteMechanics(root, artifact.name);
      await expectCleanArtifactChrome(
        page,
        root,
        artifact.name,
        artifact.forbiddenSelectors,
      );
      await expectMetricCountAtMost(
        root,
        artifact.metricSelector,
        artifact.maxMetrics,
        artifact.name,
      );
      if (artifact.name.includes("timeline")) {
        await expectReadableTimelineLabels(
          root,
          ".presentation-initiative-name",
          artifact.name,
        );
      }
      await expectCleanRouteFrame(page, root, artifact.name);
    }
  });
});

async function openSurface(page: Page, url: string, readySelector: string) {
  await page.goto(new URL(url, webUrl).toString());
  await page.waitForLoadState("networkidle");
  const root = page.locator(readySelector).first();
  await expect(root).toBeVisible();
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
      }
    `,
  });
  return root;
}

async function expectLanguage(
  root: Locator,
  patterns: RegExp[],
  surfaceName: string,
) {
  const text = await renderedText(root);
  for (const pattern of patterns) {
    expect(
      text,
      `${surfaceName} should keep executive evidence/readiness language`,
    ).toMatch(pattern);
  }
}

async function expectNoDangerousClaims(root: Locator, surfaceName: string) {
  const text = await renderedText(root);
  for (const rule of dangerousExecutiveClaims) {
    expect(text, `${surfaceName} should not show ${rule.label}`).not.toMatch(
      rule.pattern,
    );
  }
}

async function expectNoInternalExecutiveNoise(
  root: Locator,
  surfaceName: string,
) {
  const text = await renderedText(root);
  for (const rule of internalExecutiveNoise) {
    expect(text, `${surfaceName} should not expose ${rule.label}`).not.toMatch(
      rule.pattern,
    );
  }
}

async function expectNoRawCleanRouteMechanics(
  root: Locator,
  surfaceName: string,
) {
  const text = await renderedText(root);
  for (const rule of rawCleanRouteMechanics) {
    expect(text, `${surfaceName} should not expose ${rule.label}`).not.toMatch(
      rule.pattern,
    );
  }
}

async function expectMetricCountAtMost(
  root: Locator,
  selector: string,
  maxCount: number,
  surfaceName: string,
) {
  const count = await root.locator(selector).count();
  expect(
    count,
    `${surfaceName} should expose a primary executive metric/readiness strip`,
  ).toBeGreaterThan(0);
  expect(
    count,
    `${surfaceName} should keep the primary executive metric/readiness strip to ${maxCount} or fewer visible items`,
  ).toBeLessThanOrEqual(maxCount);
}

async function expectReadableTimelineLabels(
  root: Locator,
  selector: string,
  surfaceName: string,
) {
  const labels = root.locator(selector);
  expect(
    await labels.count(),
    `${surfaceName} should render timeline initiative labels`,
  ).toBeGreaterThan(0);

  const visibleTexts = await labels.evaluateAll((elements) =>
    elements
      .filter((element) => {
        const htmlElement = element as HTMLElement;
        const style = getComputedStyle(htmlElement);
        const rect = htmlElement.getBoundingClientRect();
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width >= 24 &&
          rect.height >= 8
        );
      })
      .map((element) =>
        ((element as HTMLElement).innerText ?? element.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim(),
      )
      .filter(Boolean),
  );

  expect(
    visibleTexts.length,
    `${surfaceName} should show readable Program / Initiative row names`,
  ).toBeGreaterThan(0);
  expect(
    visibleTexts.some((text) => /[A-Za-z]/.test(text) && text.length >= 6),
    `${surfaceName} should show readable initiative names, not only dots or counts: ${visibleTexts.join(
      " | ",
    )}`,
  ).toBe(true);
}

async function expectDetailsClosed(
  details: Locator,
  surfaceName: string,
  selector: string,
) {
  await expect(
    details,
    `${surfaceName} should render ${selector} as a drill-in disclosure`,
  ).toHaveCount(1);
  await expect
    .poll(
      async () =>
        details.evaluate((element) => (element as HTMLDetailsElement).open),
      {
        message: `${surfaceName} should keep ${selector} collapsed by default`,
      },
    )
    .toBe(false);
}

async function expectCleanArtifactChrome(
  page: Page,
  root: Locator,
  surfaceName: string,
  forbiddenSelectors: readonly string[],
) {
  await expect(
    page.locator(".nav-rail"),
    `${surfaceName} should hide app chrome`,
  ).toBeHidden();
  await expect(
    page.locator(".command-bar"),
    `${surfaceName} should hide command chrome`,
  ).toBeHidden();
  await expect(
    root.getByRole("button"),
    `${surfaceName} should not expose buttons`,
  ).toHaveCount(0);
  await expect(
    root.getByRole("link"),
    `${surfaceName} should not expose links`,
  ).toHaveCount(0);
  await expect(
    root.locator(
      "input:visible, select:visible, textarea:visible, details:visible, summary:visible",
    ),
    `${surfaceName} should not expose working form controls`,
  ).toHaveCount(0);
  for (const selector of forbiddenSelectors) {
    await expect(
      page.locator(selector),
      `${surfaceName} should hide working selector ${selector}`,
    ).toBeHidden();
  }
}

async function expectCleanRouteFrame(
  page: Page,
  root: Locator,
  surfaceName: string,
) {
  const metrics = await root.evaluate((element) => {
    const style = getComputedStyle(element as HTMLElement);
    const colorNumbers =
      style.backgroundColor
        .match(/[\d.]+/g)
        ?.slice(0, 3)
        .map(Number) ?? [];
    return {
      backgroundColor: style.backgroundColor,
      backgroundLightness:
        colorNumbers.length === 3 ? Math.min(...colorNumbers) : 0,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: Math.max(
        document.documentElement.scrollWidth,
        document.body.scrollWidth,
      ),
    };
  });

  expect(
    metrics.scrollWidth,
    `${surfaceName} should not create horizontal screenshot overflow`,
  ).toBeLessThanOrEqual(metrics.clientWidth + 2);
  expect(
    metrics.backgroundLightness,
    `${surfaceName} should remain light-safe even when working mode is dark (${metrics.backgroundColor})`,
  ).toBeGreaterThanOrEqual(236);
}

async function renderedText(locator: Locator) {
  const text = await locator.evaluate((element) => {
    const htmlElement = element as HTMLElement;
    return htmlElement.innerText ?? htmlElement.textContent ?? "";
  });
  return text.replace(/\s+/g, " ").trim();
}

function scorecardQuery(overrides: Record<string, string> = {}) {
  const scopedOverrides = { ...overrides };
  if (overrides.startDate && !overrides.viewportStart) {
    scopedOverrides.viewportStart = overrides.startDate;
  }
  if (overrides.endDate && !overrides.viewportEnd) {
    scopedOverrides.viewportEnd = overrides.endDate;
  }
  return new URLSearchParams({
    preset: "full",
    view: "year",
    startDate: "2025-05-01",
    endDate: "2029-05-01",
    viewportStart: "2025-05-01",
    viewportEnd: "2029-05-01",
    timelineHorizonStart: "2025-05-01",
    timelineHorizonEnd: "2029-05-01",
    valueCategoryId: "cat-inventory",
    ...scopedOverrides,
  }).toString();
}

async function storyQuery(
  page: Page,
  programNames: string[],
  overrides: Record<string, string> = {},
) {
  const ids = await programIdsByName(page, programNames);
  return new URLSearchParams({
    preset: "presentation",
    view: "year",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    programIds: ids.join(","),
    ...overrides,
  }).toString();
}

async function programIdsByName(page: Page, names: string[]) {
  const missingNames = names.filter((name) => !programIdCache.has(name));
  if (missingNames.length) {
    const response = await visualApiGet(page, "/api/v1/programs");
    expect(response.ok()).toBeTruthy();
    const payload = (await response.json()) as {
      data: Array<{ id: string; name: string }>;
    };
    for (const program of payload.data) {
      programIdCache.set(program.name, program.id);
    }
  }
  return names.map((name) => {
    const id = programIdCache.get(name);
    expect(id, `Expected seeded program named "${name}"`).toBeTruthy();
    return id!;
  });
}

async function visualApiGet(page: Page, path: string) {
  const urls = [
    new URL(path, apiUrl).toString(),
    new URL(path, webUrl).toString(),
  ];
  let lastError = "";
  for (const url of urls) {
    try {
      const response = await page.request.get(url);
      if (response.ok()) {
        return response;
      }
      lastError = `${url} returned HTTP ${response.status()}`;
    } catch (error) {
      lastError = `${url} failed: ${
        error instanceof Error ? error.message : String(error)
      }`;
    }
  }
  throw new Error(`Visual API request failed for ${path}. ${lastError}`);
}
