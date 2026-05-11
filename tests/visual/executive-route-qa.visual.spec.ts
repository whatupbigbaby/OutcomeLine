import { expect, test, type Locator, type Page } from "@playwright/test";

const apiUrl = (
  process.env.VALUE_TRAK_API_URL ?? "http://127.0.0.1:3000"
).replace(/\/$/, "");
const webUrl = (
  process.env.VALUE_TRAK_WEB_URL ?? "http://127.0.0.1:4200"
).replace(/\/$/, "");

const programIdCache = new Map<string, string>();
const qaProgramName = "MRO and AOG Service Readiness";
const timelinePrograms = [
  "Material Readiness - Wing Line Constraint Cell",
  "Production Completion Readiness - Final Assembly Line 2",
];

test.describe("executive route QA smoke coverage", () => {
  test("major working routes render the executive read path", async ({
    page,
  }) => {
    const [programId] = await programIdsByName(page, [qaProgramName]);
    const timelineQuery = await storyQuery(page, timelinePrograms, {
      impactScore: "3",
    });

    const routes = [
      {
        name: "dashboard",
        url: `/dashboard?${scorecardQuery()}`,
        ready: ".executive-scorecard-page",
        expected: [
          /Portfolio/i,
          /Portfolio Value Review/i,
          /Program > Initiative > Value Item > KPI \/ Metric/i,
          /What landed recently/i,
          /What is coming next/i,
          /Where leadership should focus/i,
          /Source-owned KPI \/ Metric movement/i,
        ],
      },
      {
        name: "timeline",
        url: `/timeline?${timelineQuery}`,
        ready: ".timeline-page",
        expected: [/Timeline workspace/i, /Upcoming/i, /need attention/i],
        checkOverflow: false,
      },
      {
        name: "programs",
        url: "/programs",
        ready: ".program-workspace",
        expected: [
          /Program portfolio/i,
          /Recent value delivered/i,
          /Next expected value/i,
          /Primary KPI \/ Metric/i,
        ],
      },
      {
        name: "initiative catalog",
        url: "/initiatives",
        ready: '[data-testid="initiative-catalog"]',
        expected: [
          /Initiatives by Program/i,
          /Recent Value Items/i,
          /Upcoming Value Items/i,
          /Primary KPI \/ Metric/i,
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
        ],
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
          /KPI \/ Metric Impact/i,
        ],
      },
      {
        name: "benefits",
        url: "/benefits",
        ready: "main.benefits-page",
        expected: [
          /Outcome movement tied to roadmap value/i,
          /Upcoming/i,
          /Missing value link/i,
        ],
      },
      {
        name: "briefing readiness",
        url: "/outcome-mapping",
        ready: "main.outcome-page",
        expected: [
          /Briefing Readiness/i,
          /Program > Initiative > Value Item > KPI \/ Metric/i,
          /Missing Value Links/i,
        ],
      },
    ] as const;

    for (const route of routes) {
      const root = await openRoute(page, route.url, route.ready);
      await expectRouteText(root, route.expected, route.name);
      if (route.checkOverflow !== false) {
        await expectNoHorizontalDocumentOverflow(page, route.name);
      }
    }
  });

  test("presentation and capture routes suppress working chrome and controls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    const timelineQuery = await storyQuery(page, timelinePrograms, {
      preset: "presentation",
      impactScore: "3",
    });
    const dashboardQuery = scorecardQuery({ preset: "presentation" });

    const cleanRoutes = [
      {
        name: "presentation dashboard",
        url: `/presentation/dashboard?${dashboardQuery}`,
        ready: ".executive-scorecard-page.presentation-scorecard",
        root: ".executive-scorecard-page.presentation-scorecard",
        expected: [/Executive Brief/i, /KPI \/ Metric movement summary/i],
      },
      {
        name: "capture dashboard",
        url: `/capture/dashboard?${dashboardQuery}`,
        ready: ".executive-scorecard-page.capture-safe",
        root: ".executive-scorecard-page.capture-safe",
        expected: [/Executive Brief/i, /Programs needing attention/i],
      },
      {
        name: "presentation timeline",
        url: `/presentation/timeline?${timelineQuery}`,
        ready: ".executive-slide.executive-timeline-slide",
        root: ".executive-slide.executive-timeline-slide",
        expected: [/Value Delivery Timeline/i, /Recently delivered/i],
      },
      {
        name: "capture timeline",
        url: `/capture/timeline?${timelineQuery}`,
        ready:
          ".presentation-page.capture-artifact .executive-slide.executive-timeline-slide",
        root: ".executive-slide.executive-timeline-slide",
        expected: [/Value Delivery Timeline/i, /Near-term value/i],
      },
    ] as const;

    for (const route of cleanRoutes) {
      await openRoute(page, route.url, route.ready);
      const root = page.locator(route.root).first();
      await expectRouteText(root, route.expected, route.name);
      await expectCleanRouteChrome(page, root, route.name);
    }
  });

  test("value items source-proof search preserves Program hierarchy", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openRoute(
      page,
      "/value-stories",
      "main.value-stories-page",
    );
    const search = root.locator('input[name="storySearch"]');

    await expect(search).toHaveAttribute("placeholder", /source proof/i);
    await search.fill("AOG Support Desk");
    await expect(search).toHaveValue("AOG Support Desk");
    await page.waitForTimeout(450);

    const cards = root.locator(".value-story-card");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
    await expect(root).toContainText("MRO and AOG Service Readiness");
    await expect(root).toContainText(
      /AOG critical spares|AOG dispatch readiness|AOG case severity/i,
    );
    await expect(root).toContainText("Hierarchy");
    await expect(root).toContainText("KPI / Metric source signal");
    await expect(root).toContainText(/AOG|Service Parts|Response|Stockout/i);
    await expect(root.locator(".value-story-groups")).not.toContainText(
      "Material Readiness - Wing Line Constraint Cell",
    );
    await expectNoHorizontalDocumentOverflow(
      page,
      "value items source-proof search",
    );
  });

  test("value items machine proof search preserves active context and hierarchy", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openRoute(
      page,
      "/value-stories",
      "main.value-stories-page",
    );
    const search = root.locator('input[name="storySearch"]');

    await expect(search).toHaveAttribute("placeholder", /source proof/i);
    await search.fill("CMMS maintenance work orders");
    await expect(search).toHaveValue("CMMS maintenance work orders");
    await page.waitForTimeout(450);

    const cards = root.locator(".value-story-card");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
    await expect(root).toContainText(
      "Machine proof search includes Machine Telemetry, CMMS, and maintenance work orders.",
    );
    await expect(root).toContainText("Factory Machine Readiness");
    await expect(root).toContainText(
      /Critical machine readiness|Maintenance warnings linked|Predictive alerts validated/i,
    );
    await expect(root).toContainText("Hierarchy");
    await expect(root).toContainText("KPI / Metric source signal");
    await expect(root).toContainText(/OEE|Critical Machine Connectivity|MTTR/i);
    await expect(root.locator(".value-story-groups")).not.toContainText(
      "Material Readiness - Wing Line Constraint Cell",
    );
    await expectNoHorizontalDocumentOverflow(
      page,
      "value items machine proof search",
    );
  });

  test("program gallery keeps source proof cues visible on executive cards", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openRoute(page, "/programs", ".program-workspace");
    const cards = root.locator(".program-value-card");
    await expect(cards.first()).toBeVisible();

    const materialCard = cards
      .filter({ hasText: "Material Readiness and Supply Constraints" })
      .first();
    await expect(materialCard).toBeVisible();
    await expect(
      materialCard.locator(".executive-card-source-proof"),
    ).toContainText("Source proof check");
    await expect(
      materialCard.locator(".executive-card-source-proof"),
    ).toContainText("Supplier Portal, ASN, or ERP proof");
    await expect(materialCard).toContainText("Primary KPI / Metric");

    const machineCard = cards
      .filter({ hasText: "Factory Machine Readiness" })
      .first();
    await expect(machineCard).toBeVisible();
    await expect(
      machineCard.locator(".executive-card-source-proof"),
    ).toContainText("Machine proof check");
    await expect(
      machineCard.locator(".executive-card-source-proof"),
    ).toContainText("Machine Telemetry, CMMS, or Maintenance Work Order proof");
    await expect(machineCard).toContainText("Primary KPI / Metric");
    await expect(root).not.toContainText("Contribution claim");
    await expect(root).not.toContainText("Evidence signal");
    await expectNoHorizontalDocumentOverflow(
      page,
      "program gallery source proof cues",
    );
  });

  test("initiative catalog keeps advanced filters collapsed by default", async ({
    page,
  }) => {
    const root = await openRoute(
      page,
      "/initiatives",
      '[data-testid="initiative-catalog"]',
    );

    await expect(
      root.getByText("Contributor filters and signals"),
    ).toBeVisible();
    await expect(
      root.getByLabel("Portfolio value detail").locator("article"),
    ).toHaveCount(4);
    await expect(root.getByLabel("Initiative catalog controls")).toContainText(
      "More filters",
    );
    await expect(root.getByLabel("Advanced initiative filters")).toHaveCount(0);
    await expect(root.locator(".advanced-filter-panel")).toHaveCount(0);
  });

  test("timeline shows initiative bars and value markers on the working route", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const query = await storyQuery(page, timelinePrograms, {
      impactScore: "3",
    });
    const root = await openRoute(page, `/timeline?${query}`, ".timeline-shell");

    const controls = page.locator(".timeline-controls");
    await expect(controls).toContainText("Program");
    await expect(controls).toContainText("Time horizon");
    await expect(controls).toContainText("Value timing");
    await expect(
      controls.getByRole("link", { name: "Presentation" }),
    ).toBeVisible();
    await expect(
      page.locator(".timeline-advanced-menu .timeline-control-panel"),
    ).toBeHidden();
    const moreOptions = page.locator(".timeline-advanced-menu > summary");
    await expect(moreOptions).toContainText("More options");
    await expect(moreOptions).toBeVisible();
    await expect(
      page.getByRole("combobox", { name: "Impact Index" }),
    ).toBeHidden();
    await expect(
      page.getByRole("combobox", { name: "Time Scale" }),
    ).toBeHidden();
    await expect(page.locator(".toolbar-group.display-options")).toHaveCount(0);
    await expect(page.locator(".toolbar-group.utility-actions")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Edit Timeline" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Record Value" }),
    ).toBeVisible();
    await moreOptions.click();
    await expect(
      page.getByRole("combobox", { name: "Impact Index" }),
    ).toBeVisible();
    await expect(
      page.getByRole("combobox", { name: "Time Scale" }),
    ).toBeVisible();
    await moreOptions.click();
    await expect(
      page.locator(".timeline-advanced-menu .timeline-control-panel"),
    ).toBeHidden();
    await expect(
      page.getByRole("combobox", { name: "Impact Index" }),
    ).toBeHidden();
    await expect(
      page.getByRole("combobox", { name: "Time Scale" }),
    ).toBeHidden();
    await expect(
      page.locator(".timeline-controls .segmented-control").first(),
    ).not.toContainText("Presentation");
    await expect(page.locator(".timeline-executive-frame")).toContainText(
      "Programs group the roadmap",
    );
    await expect(root.locator(".initiative-bar").first()).toBeVisible();
    await expect(root.locator(".initiative-bar-label").first()).toBeVisible();
    await expect(root.locator(".value-marker").first()).toBeVisible();
    await expect(
      root.locator(".value-marker-copy strong").first(),
    ).toBeVisible();
    await expect(root.locator(".value-marker-timing").first()).toContainText(
      /Recent|Upcoming/,
    );
    expect(await root.locator(".initiative-bar").count()).toBeGreaterThan(0);
    expect(await root.locator(".value-marker").count()).toBeGreaterThan(0);
  });

  test("print media keeps clean executive artifacts free of working controls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const dashboardQuery = scorecardQuery({ preset: "presentation" });

    await openRoute(
      page,
      `/presentation/dashboard?${dashboardQuery}`,
      ".executive-scorecard-page.presentation-scorecard",
    );
    await page.emulateMedia({ media: "print" });

    await expect(page.locator(".nav-rail")).toBeHidden();
    await expect(page.locator(".command-bar")).toBeHidden();
    await expect(page.locator(".scorecard-filter-line")).toBeHidden();
    await expect(page.locator(".scorecard-actions")).toHaveCount(0);
    const dashboardPrint = await page
      .locator(".executive-scorecard-page.presentation-scorecard")
      .evaluate((element) => {
        const style = window.getComputedStyle(element);
        return {
          backgroundColor: style.backgroundColor,
          colorAdjust:
            style.getPropertyValue("print-color-adjust") ||
            style.getPropertyValue("-webkit-print-color-adjust"),
          overflow: style.overflow,
        };
      });
    expect(dashboardPrint.backgroundColor).toBe("rgb(255, 255, 255)");
    expect(dashboardPrint.colorAdjust).toContain("exact");
    expect(dashboardPrint.overflow).toBe("visible");

    const savedViewId = await savedViewIdByName(
      page,
      "Factory Machine Readiness program review",
    );
    await openRoute(
      page,
      `/presentation/review-pack/${savedViewId}`,
      ".review-pack-page.presentation-review-pack",
    );
    await expect(page.locator(".presentation-review-pack")).toContainText(
      "Portfolio value summary",
    );
    await expect(page.locator(".presentation-review-pack")).toContainText(
      "Leadership decisions",
    );
    await expect(page.locator(".deck-cover")).toContainText(
      "Portfolio > Program > Initiative > Value Item > KPI / Metric",
    );
    await expect(page.locator(".deck-metric-grid article")).toHaveCount(6);
    await expect(
      page.locator(
        ".presentation-review-pack a, .presentation-review-pack button, .presentation-review-pack input, .presentation-review-pack select, .presentation-review-pack textarea",
      ),
    ).toHaveCount(0);
    await page.emulateMedia({ media: "print" });

    await expect(page.locator(".deck-section-nav")).toBeHidden();
    await expect(page.locator(".deck-link-row:visible")).toHaveCount(0);
    const reviewPackPrint = await page
      .locator(".deck-cover")
      .evaluate((element) => {
        const style = window.getComputedStyle(element);
        return {
          backgroundColor: style.backgroundColor,
          borderRadius: style.borderRadius,
          boxShadow: style.boxShadow,
          breakAfter: style.breakAfter,
          breakInside: style.breakInside,
          height: Math.round(element.getBoundingClientRect().height),
        };
      });
    expect(reviewPackPrint.backgroundColor).toBe("rgb(255, 255, 255)");
    expect(reviewPackPrint.borderRadius).toBe("0px");
    expect(reviewPackPrint.boxShadow).toBe("none");
    expect(reviewPackPrint.breakAfter).toBe("page");
    expect(reviewPackPrint.breakInside).toBe("avoid");
    expect(reviewPackPrint.height).toBeGreaterThan(600);
  });
});

async function openRoute(page: Page, url: string, readySelector: string) {
  await page.goto(new URL(url, webUrl).toString());
  await page.waitForLoadState("networkidle");
  const root = page.locator(readySelector).first();
  await expect(root, `${url} should render ${readySelector}`).toBeVisible();
  return root;
}

async function expectRouteText(
  root: Locator,
  patterns: readonly RegExp[],
  routeName: string,
) {
  const text = await root.evaluate((element) =>
    ((element as HTMLElement).innerText ?? element.textContent ?? "")
      .replace(/\s+/g, " ")
      .trim(),
  );
  for (const pattern of patterns) {
    expect(text, `${routeName} should keep the executive read path`).toMatch(
      pattern,
    );
  }
}

async function expectCleanRouteChrome(
  page: Page,
  root: Locator,
  routeName: string,
) {
  await expect(
    page.locator(".nav-rail"),
    `${routeName} should hide nav chrome`,
  ).toBeHidden();
  await expect(
    page.locator(".command-bar"),
    `${routeName} should hide command chrome`,
  ).toBeHidden();
  await expect(
    root.getByRole("button"),
    `${routeName} should not expose buttons`,
  ).toHaveCount(0);
  await expect(
    root.getByRole("link"),
    `${routeName} should not expose links`,
  ).toHaveCount(0);
  await expect(
    root.locator(
      "input:visible, select:visible, textarea:visible, details:visible, summary:visible",
    ),
    `${routeName} should not expose working filters or disclosures`,
  ).toHaveCount(0);
  await expect(
    page.locator(
      ".presentation-config-panel, .presentation-export-button, .presentation-regenerate-button",
    ),
    `${routeName} should not expose presentation setup chrome`,
  ).toHaveCount(0);
  await expectNoHorizontalDocumentOverflow(page, routeName);
}

async function expectNoHorizontalDocumentOverflow(
  page: Page,
  routeName: string,
) {
  const { offenders, overflow } = await page.evaluate(() => {
    const clientWidth = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth - clientWidth;
    const offenders = Array.from(
      document.querySelectorAll<HTMLElement>("body *"),
    )
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const ancestry = [];
        let parent = element.parentElement;
        while (parent && ancestry.length < 4) {
          ancestry.push(
            `${parent.tagName.toLowerCase()}${
              typeof parent.className === "string" && parent.className.trim()
                ? `.${parent.className.replace(/\s+/g, ".")}`
                : ""
            }`,
          );
          parent = parent.parentElement;
        }
        return {
          ancestry,
          className:
            typeof element.className === "string"
              ? element.className.replace(/\s+/g, " ").trim()
              : "",
          overflow: Math.round(rect.right - clientWidth),
          tagName: element.tagName.toLowerCase(),
          text: (element.innerText ?? element.textContent ?? "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 80),
          width: Math.round(rect.width),
        };
      })
      .filter((candidate) => candidate.overflow > 2)
      .sort((left, right) => right.overflow - left.overflow)
      .slice(0, 5);

    return { offenders, overflow };
  });
  expect(
    overflow,
    `${routeName} should avoid document-level horizontal overflow: ${JSON.stringify(
      offenders,
    )}`,
  ).toBeLessThanOrEqual(8);
}

function scorecardQuery(overrides: Record<string, string> = {}) {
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
    ...overrides,
  }).toString();
}

async function storyQuery(
  page: Page,
  programNames: string[],
  overrides: Record<string, string> = {},
) {
  const ids = await programIdsByName(page, programNames);
  return new URLSearchParams({
    preset: "full",
    view: "year",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    viewportStart: "2026-01-01",
    viewportEnd: "2026-12-31",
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

async function savedViewIdByName(page: Page, name: string) {
  const response = await visualApiGet(page, "/api/v1/saved-views");
  expect(response.ok()).toBeTruthy();
  const payload = (await response.json()) as {
    data: Array<{ id: string; name: string }>;
  };
  const savedView = payload.data.find((view) => view.name === name);
  expect(savedView, `Expected seeded saved view named "${name}"`).toBeTruthy();
  return savedView!.id;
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
