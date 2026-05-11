import { expect, test, type Locator, type Page } from "@playwright/test";

const apiUrl = (
  process.env.VALUE_TRAK_API_URL ?? "http://127.0.0.1:3000"
).replace(/\/$/, "");
const webUrl = (
  process.env.VALUE_TRAK_WEB_URL ?? "http://127.0.0.1:4200"
).replace(/\/$/, "");

const executivePrograms = [
  "Material Readiness - Wing Line Constraint Cell",
  "Factory Machine Readiness - Critical Machining Cell",
  "Production Completion Readiness - Final Assembly Line 2",
  "Manufacturing Engineering Response - Structures",
];

test.describe("presentation timeline artifact", () => {
  test("renders a bounded PowerPoint-ready 16:9 executive slide", async ({
    page,
  }) => {
    const query = await storyQuery(page, executivePrograms, {
      preset: "presentation",
      impactScore: "3",
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/presentation/timeline?${query}`,
      ".executive-slide.executive-timeline-slide",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    await expect(slide).toHaveClass(/ppt-safe-slide/);
    await expect(slide).toHaveAttribute(
      "aria-label",
      "Roadmap Value Delivery Timeline",
    );
    await expect(slide).toContainText(
      "Selected Program Value Delivery Timeline",
    );
    await expect(slide.locator(".slide-scope-summary")).toContainText("Scope");
    await expect(slide.locator(".slide-scope-summary")).toContainText(
      /Program|Portfolio|Manufacturing|Supply Chain|Engineering|Customer Support/i,
    );
    await expect(slide.locator(".slide-briefing-meta")).toContainText(
      "Annual operating review",
    );
    await expect(slide).toContainText(/Recently delivered:/i);
    await expect(slide).toContainText(/Near-term value:/i);
    await expect(slide).toContainText(/Sponsor attention:|Needs decision:/i);
    const callouts = slide.locator(".executive-callout-strip article");
    await expect(callouts).toHaveCount(3);
    await expect(callouts.nth(0)).toContainText(/Recently Delivered/i);
    await expect(callouts.nth(1)).toContainText(/Near-Term Value/i);
    await expect(callouts.nth(2)).toContainText(/Sponsor Attention/i);
    await expect(slide).toContainText("Program value groups and initiatives");
    await expect(slide.locator(".presentation-program-group")).toHaveCount(4);
    await expect(slide).toContainText(/Machine (Visibility|Readiness)/);
    await expect(slide.locator(".presentation-legend")).toContainText(
      "Recent / delivered value",
    );
    await expect(slide.locator(".presentation-legend")).toContainText(
      "Value score 1.0-10.0",
    );
    expect(
      await slide.locator(".presentation-legend span").count(),
    ).toBeLessThanOrEqual(5);
    await expect(slide.locator(".axis-ticks")).toContainText(/Q[1-4] 26/);
    await expect(slide.locator(".presentation-lane-bar").first()).toBeVisible();
    await expect(
      slide.locator("ivt-presentation-value-card").first(),
    ).toBeVisible();
    const visibleLaneCount = await slide
      .locator(".presentation-timeline-lane")
      .count();
    expect(visibleLaneCount).toBeGreaterThan(0);
    expect(visibleLaneCount).toBeLessThanOrEqual(6);
    await expect(slide.locator(".presentation-program-group")).not.toHaveCount(
      0,
    );
    const laneTexts = await slide
      .locator(".presentation-timeline-lane")
      .evaluateAll((lanes) =>
        lanes.map(
          (lane) => lane.textContent?.replace(/\s+/g, " ").trim() ?? "",
        ),
      );
    expect(laneTexts.join(" | ")).toMatch(/Machine (Connectivity|Readiness)/);
    expect(laneTexts.join(" | ")).toContain("Supplier Control");
    expect(laneTexts.join(" | ")).toContain("Routing Quality");
    expect(laneTexts.join(" | ")).toContain("Inspection Readiness");
    const valueCardText = await slide
      .locator(".presentation-value-card")
      .evaluateAll((cards) =>
        cards
          .map((card) => card.textContent?.replace(/\s+/g, " ").trim() ?? "")
          .join(" | "),
      );
    expect(valueCardText).toMatch(/\d\.\d/);
    const valueCardLabels = await slide
      .locator(".presentation-value-card")
      .evaluateAll((cards) =>
        cards.map((card) => card.getAttribute("aria-label") ?? "").join(" | "),
      );
    expect(valueCardLabels).toMatch(/Sponsor attention|Needs decision/);
    await expect(
      slide.locator(".presentation-value-card").first(),
    ).toBeVisible();
    await expect(
      slide.locator(".presentation-value-card").first(),
    ).toContainText(/\d\.\d/);
    await expect(
      slide.locator(".presentation-value-status").first(),
    ).toContainText(/Delivered|Upcoming|Watch|Needs decision/i);
    await expect(slide.locator(".timeline-slide-footer")).toContainText(
      "Value statements reflect current brief-ready support and forecast posture",
    );

    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expect(slide.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".nav-rail")).toBeHidden();
    await expect(page.locator(".command-bar")).toBeHidden();
    await expect(page.locator(".presentation-toolbar")).toHaveCount(0);
    await expect(page.locator(".timeline-controls")).toHaveCount(0);
    await expect(page.locator(".filter-rail")).toHaveCount(0);
    await expect(page.locator(".timeline-edit-session-bar")).toHaveCount(0);
    await expect(slide.locator(".axis-ticks .major-tick")).not.toHaveCount(0);
    await expect(
      slide.locator(".presentation-grid-lines .major-grid-line"),
    ).not.toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Edit Timeline" }),
    ).toHaveCount(0);
    await expectTimelineArtifactSafe(page, { minWidth: 850 });
    await expectNoValueCardOverlap(slide);

    await expect(slide).toHaveScreenshot("presentation-timeline-slide.png");
  });

  test("configure mode keeps slide-builder controls outside the artifact", async ({
    page,
  }) => {
    const query = await storyQuery(page, executivePrograms, {
      preset: "presentation",
      impactScore: "3",
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(
      page,
      `/presentation/timeline?${query}&configure=true`,
      ".presentation-config-panel",
    );

    const panel = page.locator(".presentation-config-panel");
    const slide = page.locator(".executive-slide.executive-timeline-slide");
    await expect(panel).toBeVisible();
    await expect(slide).toBeVisible();
    await expect(panel).toContainText("Timeline slide builder");
    await expect(
      panel.locator('select[aria-label="Portfolio preset"]'),
    ).toBeVisible();
    await expect(panel.locator('select[aria-label="Horizon"]')).toBeVisible();
    await expect(
      panel.locator('select[aria-label="Slide density"]'),
    ).toBeVisible();
    await expect(panel.locator(".presentation-timing-selector")).toContainText(
      "Recent delivered",
    );
    await expect(panel.locator(".presentation-timing-selector")).toContainText(
      "Near-term upcoming",
    );
    await expect(
      panel.locator(".presentation-regenerate-button"),
    ).toBeVisible();
    await expect(panel.locator(".presentation-export-button")).toBeVisible();
    await expect(panel.locator(".presentation-capture-button")).toBeVisible();
    await expect(
      panel.locator(".presentation-more-filters"),
    ).not.toHaveAttribute("open", "");
    await expect(panel.locator(".presentation-more-filters")).toContainText(
      "More filters",
    );

    const presetOptions = await panel
      .locator('select[aria-label="Portfolio preset"] option')
      .allTextContents();
    expect(presetOptions.map((option) => option.trim())).toEqual([
      "Customer Support",
      "Manufacturing",
      "Supply Chain",
      "Engineering",
      "All Programs concise",
    ]);

    await expect(slide.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(slide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );
    await expectTimelineArtifactSafe(page, { minWidth: 1000 });
  });

  test("strategic mode applies a clean multi-year value horizon", async ({
    page,
  }) => {
    const query = await storyQuery(
      page,
      executivePrograms,
      {
        mode: "strategic",
        impactScore: "3",
      },
      { includeDefaultWindow: false },
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(
      page,
      `/presentation/timeline?${query}`,
      ".executive-slide.executive-timeline-slide",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    await expect(slide).toHaveAttribute("data-mode", "strategic");
    await expect(slide.locator(".slide-briefing-meta")).toContainText(
      "Strategic value roadmap",
    );
    await expect(slide.locator(".slide-briefing-meta")).toContainText(
      "Jan 1, 2026 - Dec 31, 2029",
    );
    await expect(slide).toContainText(/Recently delivered:/i);
    await expect(slide).toContainText(/Near-term value:/i);
    await expect(slide).toContainText(/Sponsor attention:|Needs decision:/i);
    await expect(slide.locator(".axis-ticks")).toContainText("2026");
    await expect(slide.locator(".axis-ticks")).toContainText("2029");
    const strategicLaneCount = await slide
      .locator(".presentation-timeline-lane")
      .count();
    expect(strategicLaneCount).toBeGreaterThan(0);
    expect(strategicLaneCount).toBeLessThanOrEqual(6);
    await expect(
      slide.locator("ivt-presentation-value-card").first(),
    ).toBeVisible();
    expect(
      await slide.locator("ivt-presentation-value-card").count(),
    ).toBeLessThanOrEqual(8);
    await expectTimelineArtifactSafe(page, { minWidth: 1000 });

    await expect(slide).toHaveScreenshot("presentation-timeline-strategic.png");
  });

  test("all programs mode stays concise with full seeded portfolio data", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(
      page,
      "/capture/timeline?preset=presentation",
      ".executive-slide.executive-timeline-slide",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    await expect(slide).toHaveAttribute(
      "data-portfolio-preset",
      "all-programs",
    );
    await expect(slide).toHaveAttribute("data-concise-portfolio", "true");
    await expect(slide).toContainText("Portfolio Value Delivery Timeline");
    expect(
      await slide.locator(".presentation-program-group").count(),
    ).toBeLessThanOrEqual(5);
    expect(
      await slide.locator(".presentation-timeline-lane").count(),
    ).toBeLessThanOrEqual(6);
    await expect(slide.locator(".timeline-slide-footer")).toContainText(
      /Large result compressed|Concise views|highest-priority value moments/i,
    );
    expect(
      await slide.locator("ivt-presentation-value-card").count(),
    ).toBeLessThanOrEqual(8);
    await expectTimelineArtifactSafe(page, { capture: true, minWidth: 1200 });
    await expectNoValueCardOverlap(slide);
  });

  test("portfolio presets render program groups and relevant value cards", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    const cases = [
      {
        preset: "manufacturing",
        title: "Manufacturing Value Delivery Timeline",
        programPattern: /Production|Manufacturing Engineering|Machine/i,
        cardPattern:
          /production|build|machine|routing|inspection|shop-floor|throughput/i,
      },
      {
        preset: "supply-chain",
        title: "Supply Chain Value Delivery Timeline",
        programPattern: /Material|Supply|Supplier|MRB|BFE|Inventory|Spares/i,
        cardPattern:
          /supplier|shortage|material|part|spare|inventory|working capital/i,
      },
      {
        preset: "engineering",
        title: "Engineering Value Delivery Timeline",
        programPattern: /Engineering|Digital Thread|MRB|BFE|Disposition/i,
        cardPattern:
          /engineering|disposition|routing|digital thread|PLM|repair instruction/i,
        requireScoreBadges: true,
      },
      {
        preset: "customer-support",
        title: "Customer Support Value Delivery Timeline",
        programPattern: /Product Support|MRO|AOG|Field Service|Depot|Support/i,
        cardPattern:
          /AOG|MRO|field|service|return-to-service|depot|spares|support/i,
      },
    ] as const;

    for (const presetCase of cases) {
      await test.step(presetCase.preset, async () => {
        await openStory(
          page,
          `/presentation/timeline?${portfolioPresetQuery(presetCase.preset)}`,
          ".executive-slide.executive-timeline-slide",
        );

        const slide = page.locator(".executive-slide.executive-timeline-slide");
        await expect(slide).toHaveAttribute(
          "data-portfolio-preset",
          presetCase.preset,
        );
        await expect(slide).toContainText(presetCase.title);
        expect(
          await slide.locator(".presentation-program-group").count(),
        ).toBeGreaterThan(0);
        expect(
          await slide.locator("ivt-presentation-value-card").count(),
        ).toBeGreaterThan(0);

        const programText = await slide
          .locator(".presentation-program-header")
          .evaluateAll((headers) =>
            headers.map((header) => header.textContent ?? "").join(" | "),
          );
        expect(programText).toMatch(presetCase.programPattern);

        const valueCardText = await slide
          .locator(".presentation-value-card")
          .evaluateAll((cards) =>
            cards.map((card) => card.textContent ?? "").join(" | "),
          );
        expect(valueCardText).toMatch(presetCase.cardPattern);
        if (presetCase.requireScoreBadges) {
          await expectAllValueCardsHaveScoreBadges(slide);
        }

        await expectTimelineArtifactSafe(page, { minWidth: 1000 });
        await expectNoValueCardOverlap(slide);
      });
    }
  });

  test("renders manufacturing empty guidance as a screenshot-safe slide", async ({
    page,
  }) => {
    await page.route("**/api/v1/roadmap/timeline**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: manufacturingEmptyTimelineResponse(),
        }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/presentation/timeline?${portfolioPresetQuery("manufacturing")}`,
      ".executive-slide.executive-timeline-slide .presentation-empty-state",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    const emptyState = slide.locator(".presentation-empty-state");
    await expect(slide).toHaveAttribute(
      "data-portfolio-preset",
      "manufacturing",
    );
    await expect(slide.locator(".slide-scope-summary")).toContainText(
      "Manufacturing",
    );
    await expect(slide.locator(".slide-title-block h1")).toContainText(
      "Value Timeline",
    );
    await expect(emptyState).toContainText(
      "No manufacturing-readiness value moments in scope",
    );
    await expect(emptyState).toContainText(
      "production completion, inspection, quality closure, machine-readiness, or release-blocker proof points",
    );
    await expect(emptyState).toContainText(
      "Program > Initiative > Value Item",
    );
    await expect(emptyState).toContainText("source-owned KPI / Metric");
    await expect(slide.locator("ivt-presentation-value-card")).toHaveCount(0);
    await expect(slide.locator(".presentation-program-group")).toHaveCount(0);
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expect(slide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );

    const emptyMetrics = await emptyState.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const slideRect = element
        .closest(".executive-slide")
        ?.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        leftInset: slideRect ? rect.left - slideRect.left : 0,
        rightInset: slideRect ? slideRect.right - rect.right : 0,
        topInset: slideRect ? rect.top - slideRect.top : 0,
        bottomInset: slideRect ? slideRect.bottom - rect.bottom : 0,
      };
    });
    expect(emptyMetrics.width).toBeGreaterThan(360);
    expect(emptyMetrics.height).toBeGreaterThan(120);
    expect(emptyMetrics.leftInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.rightInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.topInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.bottomInset).toBeGreaterThanOrEqual(-1);

    await expectTimelineArtifactSafe(page, { minWidth: 1000 });
  });

  test("keeps material-readiness empty guidance on the capture artifact", async ({
    page,
  }) => {
    await page.route("**/api/v1/roadmap/timeline**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: supplyChainEmptyTimelineResponse(),
        }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/capture/timeline?${portfolioPresetQuery("supply-chain")}`,
      ".presentation-page.capture-artifact .executive-slide.executive-timeline-slide .presentation-empty-state",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    const emptyState = slide.locator(".presentation-empty-state");
    await expect(slide).toHaveAttribute(
      "data-portfolio-preset",
      "supply-chain",
    );
    await expect(slide.locator(".slide-scope-summary")).toContainText(
      "Supply Chain",
    );
    await expect(emptyState).toContainText(
      "No material-readiness value moments in scope",
    );
    await expect(emptyState).toContainText(
      "supplier-risk, shortage, inventory, or spares proof points",
    );
    await expect(emptyState).toContainText(
      "Program > Initiative > Value Item",
    );
    await expect(emptyState).toContainText("source-owned KPI / Metric");
    await expect(slide.locator("ivt-presentation-value-card")).toHaveCount(0);
    await expect(slide.locator(".presentation-program-group")).toHaveCount(0);
    await expect(page.locator(".presentation-toolbar")).toHaveCount(0);
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expect(slide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );

    const emptyMetrics = await emptyState.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const slideRect = element
        .closest(".executive-slide")
        ?.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        leftInset: slideRect ? rect.left - slideRect.left : 0,
        rightInset: slideRect ? slideRect.right - rect.right : 0,
        topInset: slideRect ? rect.top - slideRect.top : 0,
        bottomInset: slideRect ? slideRect.bottom - rect.bottom : 0,
      };
    });
    expect(emptyMetrics.width).toBeGreaterThan(360);
    expect(emptyMetrics.height).toBeGreaterThan(120);
    expect(emptyMetrics.leftInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.rightInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.topInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.bottomInset).toBeGreaterThanOrEqual(-1);

    await expectTimelineArtifactSafe(page, { capture: true, minWidth: 1000 });
  });

  test("renders service-readiness empty guidance as a screenshot-safe slide", async ({
    page,
  }) => {
    await page.route("**/api/v1/roadmap/timeline**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: customerSupportEmptyTimelineResponse(),
        }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/presentation/timeline?${portfolioPresetQuery("customer-support")}`,
      ".executive-slide.executive-timeline-slide .presentation-empty-state",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    const emptyState = slide.locator(".presentation-empty-state");
    await expect(slide).toHaveAttribute(
      "data-portfolio-preset",
      "customer-support",
    );
    await expect(slide.locator(".slide-scope-summary")).toContainText(
      "Customer Support",
    );
    await expect(emptyState).toContainText(
      "No service-readiness value moments in scope",
    );
    await expect(emptyState).toContainText(
      "AOG, MRO, field-response, spares recovery, or return-to-service proof points",
    );
    await expect(emptyState).toContainText(
      "Program > Initiative > Value Item",
    );
    await expect(emptyState).toContainText("source-owned KPI / Metric");
    await expect(slide.locator("ivt-presentation-value-card")).toHaveCount(0);
    await expect(slide.locator(".presentation-program-group")).toHaveCount(0);
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expect(slide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );

    const emptyMetrics = await emptyState.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const slideRect = element
        .closest(".executive-slide")
        ?.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        leftInset: slideRect ? rect.left - slideRect.left : 0,
        rightInset: slideRect ? slideRect.right - rect.right : 0,
        topInset: slideRect ? rect.top - slideRect.top : 0,
        bottomInset: slideRect ? slideRect.bottom - rect.bottom : 0,
      };
    });
    expect(emptyMetrics.width).toBeGreaterThan(360);
    expect(emptyMetrics.height).toBeGreaterThan(120);
    expect(emptyMetrics.leftInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.rightInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.topInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.bottomInset).toBeGreaterThanOrEqual(-1);

    await expectTimelineArtifactSafe(page, { minWidth: 1000 });
  });

  test("keeps service-readiness empty guidance on the capture artifact", async ({
    page,
  }) => {
    await page.route("**/api/v1/roadmap/timeline**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: customerSupportEmptyTimelineResponse(),
        }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/capture/timeline?${portfolioPresetQuery("customer-support")}`,
      ".presentation-page.capture-artifact .executive-slide.executive-timeline-slide .presentation-empty-state",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    const emptyState = slide.locator(".presentation-empty-state");
    await expect(slide).toHaveAttribute(
      "data-portfolio-preset",
      "customer-support",
    );
    await expect(slide.locator(".slide-scope-summary")).toContainText(
      "Customer Support",
    );
    await expect(emptyState).toContainText(
      "No service-readiness value moments in scope",
    );
    await expect(emptyState).toContainText(
      "AOG, MRO, field-response, spares recovery, or return-to-service proof points",
    );
    await expect(emptyState).toContainText(
      "Program > Initiative > Value Item",
    );
    await expect(emptyState).toContainText("source-owned KPI / Metric");
    await expect(slide.locator("ivt-presentation-value-card")).toHaveCount(0);
    await expect(slide.locator(".presentation-program-group")).toHaveCount(0);
    await expect(page.locator(".presentation-toolbar")).toHaveCount(0);
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expect(slide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );

    const emptyMetrics = await emptyState.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const slideRect = element
        .closest(".executive-slide")
        ?.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        leftInset: slideRect ? rect.left - slideRect.left : 0,
        rightInset: slideRect ? slideRect.right - rect.right : 0,
        topInset: slideRect ? rect.top - slideRect.top : 0,
        bottomInset: slideRect ? slideRect.bottom - rect.bottom : 0,
      };
    });
    expect(emptyMetrics.width).toBeGreaterThan(360);
    expect(emptyMetrics.height).toBeGreaterThan(120);
    expect(emptyMetrics.leftInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.rightInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.topInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.bottomInset).toBeGreaterThanOrEqual(-1);

    await expectTimelineArtifactSafe(page, { capture: true, minWidth: 1000 });
  });

  test("renders engineering-readiness empty guidance as a screenshot-safe slide", async ({
    page,
  }) => {
    await page.route("**/api/v1/roadmap/timeline**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: engineeringEmptyTimelineResponse(),
        }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/presentation/timeline?${portfolioPresetQuery("engineering")}`,
      ".executive-slide.executive-timeline-slide .presentation-empty-state",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    const emptyState = slide.locator(".presentation-empty-state");
    await expect(slide).toHaveAttribute(
      "data-portfolio-preset",
      "engineering",
    );
    await expect(slide.locator(".slide-scope-summary")).toContainText(
      "Engineering",
    );
    await expect(emptyState).toContainText(
      "No engineering-readiness value moments in scope",
    );
    await expect(emptyState).toContainText(
      "engineering response, routing, work-instruction, PLM-to-MES, or disposition proof points",
    );
    await expect(emptyState).toContainText(
      "Program > Initiative > Value Item",
    );
    await expect(emptyState).toContainText("source-owned KPI / Metric");
    await expect(slide.locator("ivt-presentation-value-card")).toHaveCount(0);
    await expect(slide.locator(".presentation-program-group")).toHaveCount(0);
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expect(slide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );

    const emptyMetrics = await emptyState.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const slideRect = element
        .closest(".executive-slide")
        ?.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        leftInset: slideRect ? rect.left - slideRect.left : 0,
        rightInset: slideRect ? slideRect.right - rect.right : 0,
        topInset: slideRect ? rect.top - slideRect.top : 0,
        bottomInset: slideRect ? slideRect.bottom - rect.bottom : 0,
      };
    });
    expect(emptyMetrics.width).toBeGreaterThan(360);
    expect(emptyMetrics.height).toBeGreaterThan(120);
    expect(emptyMetrics.leftInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.rightInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.topInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.bottomInset).toBeGreaterThanOrEqual(-1);

    await expectTimelineArtifactSafe(page, { minWidth: 1000 });
  });

  test("keeps engineering-readiness empty guidance on the capture artifact", async ({
    page,
  }) => {
    await page.route("**/api/v1/roadmap/timeline**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: engineeringEmptyTimelineResponse(),
        }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/capture/timeline?${portfolioPresetQuery("engineering")}`,
      ".presentation-page.capture-artifact .executive-slide.executive-timeline-slide .presentation-empty-state",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    const emptyState = slide.locator(".presentation-empty-state");
    await expect(slide).toHaveAttribute(
      "data-portfolio-preset",
      "engineering",
    );
    await expect(slide.locator(".slide-scope-summary")).toContainText(
      "Engineering",
    );
    await expect(emptyState).toContainText(
      "No engineering-readiness value moments in scope",
    );
    await expect(emptyState).toContainText(
      "engineering response, routing, work-instruction, PLM-to-MES, or disposition proof points",
    );
    await expect(emptyState).toContainText(
      "Program > Initiative > Value Item",
    );
    await expect(emptyState).toContainText("source-owned KPI / Metric");
    await expect(slide.locator("ivt-presentation-value-card")).toHaveCount(0);
    await expect(slide.locator(".presentation-program-group")).toHaveCount(0);
    await expect(page.locator(".presentation-toolbar")).toHaveCount(0);
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expect(slide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );

    const emptyMetrics = await emptyState.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const slideRect = element
        .closest(".executive-slide")
        ?.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        leftInset: slideRect ? rect.left - slideRect.left : 0,
        rightInset: slideRect ? slideRect.right - rect.right : 0,
        topInset: slideRect ? rect.top - slideRect.top : 0,
        bottomInset: slideRect ? slideRect.bottom - rect.bottom : 0,
      };
    });
    expect(emptyMetrics.width).toBeGreaterThan(360);
    expect(emptyMetrics.height).toBeGreaterThan(120);
    expect(emptyMetrics.leftInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.rightInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.topInset).toBeGreaterThanOrEqual(-1);
    expect(emptyMetrics.bottomInset).toBeGreaterThanOrEqual(-1);

    await expectTimelineArtifactSafe(page, { capture: true, minWidth: 1000 });
  });

  test("shows KPI / Metric gap footer on presentation and capture artifacts", async ({
    page,
  }) => {
    await page.route("**/api/v1/roadmap/timeline**", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: missingKpiMetricTimelineResponse(),
        }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/presentation/timeline?${portfolioPresetQuery("supply-chain")}`,
      ".executive-slide.executive-timeline-slide",
    );

    const presentationSlide = page.locator(
      ".executive-slide.executive-timeline-slide",
    );
    await expect(presentationSlide).toHaveAttribute(
      "data-portfolio-preset",
      "supply-chain",
    );
    await expect(
      presentationSlide.locator("ivt-presentation-value-card"),
    ).toHaveCount(1);
    await expect(presentationSlide).toContainText(
      "Supplier recovery proof needs metric link",
    );
    await expect(
      presentationSlide.locator(".footer-metric-gap-note"),
    ).toContainText(
      "KPI / Metric link needed: 1 visible value moment needs a source-owned measure before briefing.",
    );
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expect(page.locator(".presentation-export-button")).toHaveCount(0);
    await expectTimelineArtifactSafe(page, { minWidth: 1000 });
    await expectNoValueCardOverlap(presentationSlide);

    await openStory(
      page,
      `/capture/timeline?${portfolioPresetQuery("supply-chain")}`,
      ".presentation-page.capture-artifact .executive-slide.executive-timeline-slide",
    );

    const captureSlide = page.locator(
      ".executive-slide.executive-timeline-slide",
    );
    await expect(captureSlide).toContainText(
      "Supplier recovery proof needs metric link",
    );
    await expect(captureSlide.locator(".footer-metric-gap-note")).toContainText(
      "KPI / Metric link needed: 1 visible value moment needs a source-owned measure before briefing.",
    );
    await expect(captureSlide.locator("button, input, select, textarea")).toHaveCount(
      0,
    );
    await expect(page.locator(".presentation-toolbar")).toHaveCount(0);
    await expect(page.locator(".presentation-config-panel")).toHaveCount(0);
    await expectTimelineArtifactSafe(page, { capture: true, minWidth: 1000 });
  });

  test("holds artifact bounds at full-HD capture size", async ({ page }) => {
    const query = await storyQuery(page, executivePrograms, {
      preset: "presentation",
      impactScore: "3",
    });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await openStory(
      page,
      `/presentation/timeline?${query}`,
      ".executive-slide.executive-timeline-slide",
    );

    await expectTimelineArtifactSafe(page, { minWidth: 1200 });
    await expect(
      page.locator(".executive-slide.executive-timeline-slide"),
    ).toContainText("Program value groups and initiatives");
  });

  test("capture timeline uses the same artifact without browser preview padding", async ({
    page,
  }) => {
    const query = await storyQuery(
      page,
      executivePrograms,
      {
        mode: "near-term",
        impactScore: "3",
      },
      { includeDefaultWindow: false },
    );

    await page.setViewportSize({ width: 1366, height: 768 });
    await openStory(
      page,
      `/capture/timeline?${query}`,
      ".presentation-page.capture-artifact .executive-slide.executive-timeline-slide",
    );

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    const pageBox = await page
      .locator(".presentation-page.capture-artifact")
      .boundingBox();
    const slideBox = await slide.boundingBox();
    expect(pageBox).toBeTruthy();
    expect(slideBox).toBeTruthy();
    expect(pageBox!.x).toBe(0);
    expect(pageBox!.y).toBe(0);
    expect(Math.abs(slideBox!.width / slideBox!.height - 16 / 9)).toBeLessThan(
      0.01,
    );
    expect(slideBox!.height).toBeLessThanOrEqual(768);
    await expect(slide).toHaveAttribute("data-mode", "near-term");
    await expect(slide.locator(".slide-briefing-meta")).toContainText(
      "Near-term execution",
    );
    await expect(page.locator(".presentation-toolbar")).toHaveCount(0);
    await expectTimelineArtifactSafe(page, { capture: true, minWidth: 1200 });
  });

  test("print emulation keeps a single light slide artifact", async ({
    page,
  }) => {
    const query = await storyQuery(page, executivePrograms, {
      preset: "presentation",
      impactScore: "3",
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(
      page,
      `/presentation/timeline?${query}`,
      ".executive-slide.executive-timeline-slide",
    );
    await page.emulateMedia({ media: "print" });

    const slide = page.locator(".executive-slide.executive-timeline-slide");
    await expect(page.locator(".presentation-config-panel")).toBeHidden();
    await expect(page.locator(".presentation-export-button")).toBeHidden();
    await expectTimelineArtifactSafe(page, { minWidth: 1000 });
    const printStyles = await slide.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return {
        backgroundColor: style.backgroundColor,
        borderRadius: style.borderRadius,
        boxShadow: style.boxShadow,
        breakInside: style.breakInside,
        pageBreakInside: style.pageBreakInside,
      };
    });
    expect(printStyles.backgroundColor).toBe("rgb(255, 255, 255)");
    expect(printStyles.borderRadius).toBe("0px");
    expect(printStyles.boxShadow).toBe("none");
    expect([printStyles.breakInside, printStyles.pageBreakInside]).toContain(
      "avoid",
    );
  });
});

async function storyQuery(
  page: Page,
  programNames: string[],
  overrides: Record<string, string> = {},
  options: { includeDefaultWindow?: boolean } = {},
) {
  const ids = await programIdsByName(page, programNames);
  const includeDefaultWindow = options.includeDefaultWindow ?? true;
  const params = new URLSearchParams({
    preset: "presentation",
    programIds: ids.join(","),
    ...overrides,
  });
  if (includeDefaultWindow) {
    params.set("view", overrides.view ?? "year");
    params.set("startDate", overrides.startDate ?? "2026-01-01");
    params.set("endDate", overrides.endDate ?? "2026-12-31");
  }
  return params.toString();
}

function portfolioPresetQuery(preset: string) {
  return new URLSearchParams({
    preset: "presentation",
    portfolioPreset: preset,
    view: "year",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    impactScore: "3",
  }).toString();
}

function manufacturingEmptyTimelineResponse() {
  return {
    timeWindow: {
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      view: "year",
    },
    preset: "presentation",
    storyWindow: {
      today: "2026-05-03",
      recentWindowDays: 90,
      upcomingWindowDays: 180,
      recentStartDate: "2026-02-02",
      recentEndDate: "2026-05-03",
      upcomingStartDate: "2026-05-04",
      upcomingEndDate: "2026-10-30",
    },
    programs: [
      {
        id: "program-visual-empty-manufacturing",
        name: "Production Completion Readiness - Visual Empty Manufacturing",
        objective:
          "Production completion, inspection, quality closure, machine-readiness, and release-blocker proof points.",
        description:
          "Manufacturing operating review program used to guard empty presentation guidance.",
        businessAreaId: "area-manufacturing",
        ownerName: "Manufacturing Operations",
        sponsorName: "VP Manufacturing",
        status: "active",
        strategicTheme: "Manufacturing readiness",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        valueItemCount: 0,
        averageImpactScore: 0,
        initiatives: [
          {
            id: "initiative-visual-empty-production-readiness",
            programId: "program-visual-empty-manufacturing",
            parentInitiativeId: null,
            title: "Final assembly production readiness proof path",
            shortTitle: "Production readiness proof path",
            description:
              "Collect source-owned production, inspection, quality, machine, and release-blocker proof points.",
            initiativeType: "project",
            status: "in_progress",
            businessAreaId: "area-manufacturing",
            owner: {
              id: "user-visual-manufacturing-owner",
              email: "manufacturing.owner@example.com",
              displayName: "Manufacturing Owner",
              roles: ["contributor"],
              isActive: true,
            },
            sponsorName: "VP Manufacturing",
            beneficiarySummary: "Final assembly, quality, and operations teams",
            startDate: "2026-01-01",
            endDate: "2026-12-31",
            valueItemCount: 0,
            averageImpactScore: 0,
            valueMarkers: [],
          },
        ],
      },
    ],
  };
}

function supplyChainEmptyTimelineResponse() {
  return {
    timeWindow: {
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      view: "year",
    },
    preset: "presentation",
    storyWindow: {
      today: "2026-05-03",
      recentWindowDays: 90,
      upcomingWindowDays: 180,
      recentStartDate: "2026-02-02",
      recentEndDate: "2026-05-03",
      upcomingStartDate: "2026-05-04",
      upcomingEndDate: "2026-10-30",
    },
    programs: [
      {
        id: "program-visual-empty-supply-chain",
        name: "Material Readiness - Visual Empty Supply Chain",
        objective:
          "Supplier-risk, shortage, inventory, and spares proof points for material readiness.",
        description:
          "Supply Chain operating review program used to guard capture empty guidance.",
        businessAreaId: "area-supply-chain",
        ownerName: "Supply Chain Operations",
        sponsorName: "VP Supply Chain",
        status: "active",
        strategicTheme: "Material readiness",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        valueItemCount: 0,
        averageImpactScore: 0,
        initiatives: [
          {
            id: "initiative-visual-empty-material-readiness",
            programId: "program-visual-empty-supply-chain",
            parentInitiativeId: null,
            title: "Material readiness proof path",
            shortTitle: "Material readiness proof path",
            description:
              "Collect source-owned supplier-risk, shortage, inventory, and spares proof points.",
            initiativeType: "project",
            status: "in_progress",
            businessAreaId: "area-supply-chain",
            owner: {
              id: "user-visual-supply-empty-owner",
              email: "supply.empty.owner@example.com",
              displayName: "Supply Empty Owner",
              roles: ["contributor"],
              isActive: true,
            },
            sponsorName: "VP Supply Chain",
            beneficiarySummary: "Buyers, planners, and material readiness teams",
            startDate: "2026-01-01",
            endDate: "2026-12-31",
            valueItemCount: 0,
            averageImpactScore: 0,
            valueMarkers: [],
          },
        ],
      },
    ],
  };
}

function customerSupportEmptyTimelineResponse() {
  return {
    timeWindow: {
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      view: "year",
    },
    preset: "presentation",
    storyWindow: {
      today: "2026-05-03",
      recentWindowDays: 90,
      upcomingWindowDays: 180,
      recentStartDate: "2026-02-02",
      recentEndDate: "2026-05-03",
      upcomingStartDate: "2026-05-04",
      upcomingEndDate: "2026-10-30",
    },
    programs: [
      {
        id: "program-visual-empty-customer-support",
        name: "MRO and AOG Service Readiness - Visual Empty Support",
        objective:
          "AOG, MRO, field-response, spares recovery, and return-to-service proof points for service readiness.",
        description:
          "Customer Support operating review program used to guard empty presentation guidance.",
        businessAreaId: "area-customer-support",
        ownerName: "Customer Support Operations",
        sponsorName: "VP Customer Support",
        status: "active",
        strategicTheme: "Service readiness",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        valueItemCount: 0,
        averageImpactScore: 0,
        initiatives: [
          {
            id: "initiative-visual-empty-service-readiness",
            programId: "program-visual-empty-customer-support",
            parentInitiativeId: null,
            title: "AOG service-readiness proof path",
            shortTitle: "Service readiness proof path",
            description:
              "Collect source-owned AOG, MRO, field-response, spares recovery, and return-to-service proof points.",
            initiativeType: "project",
            status: "in_progress",
            businessAreaId: "area-customer-support",
            owner: {
              id: "user-visual-support-empty-owner",
              email: "support.empty.owner@example.com",
              displayName: "Support Empty Owner",
              roles: ["contributor"],
              isActive: true,
            },
            sponsorName: "VP Customer Support",
            beneficiarySummary:
              "Service engineering, field support, and customer recovery teams",
            startDate: "2026-01-01",
            endDate: "2026-12-31",
            valueItemCount: 0,
            averageImpactScore: 0,
            valueMarkers: [],
          },
        ],
      },
    ],
  };
}

function engineeringEmptyTimelineResponse() {
  return {
    timeWindow: {
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      view: "year",
    },
    preset: "presentation",
    storyWindow: {
      today: "2026-05-03",
      recentWindowDays: 90,
      upcomingWindowDays: 180,
      recentStartDate: "2026-02-02",
      recentEndDate: "2026-05-03",
      upcomingStartDate: "2026-05-04",
      upcomingEndDate: "2026-10-30",
    },
    programs: [
      {
        id: "program-visual-empty-engineering",
        name: "Manufacturing Engineering Response - Visual Empty Engineering",
        objective:
          "Engineering response, routing, work-instruction, PLM-to-MES, and disposition proof points for engineering readiness.",
        description:
          "Engineering operating review program used to guard empty presentation guidance.",
        businessAreaId: "area-engineering",
        ownerName: "Manufacturing Engineering",
        sponsorName: "VP Engineering",
        status: "active",
        strategicTheme: "Engineering readiness",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        valueItemCount: 0,
        averageImpactScore: 0,
        initiatives: [
          {
            id: "initiative-visual-empty-engineering-readiness",
            programId: "program-visual-empty-engineering",
            parentInitiativeId: null,
            title: "Engineering response proof path",
            shortTitle: "Engineering proof path",
            description:
              "Collect source-owned engineering response, routing, work-instruction, PLM-to-MES, and disposition proof points.",
            initiativeType: "project",
            status: "in_progress",
            businessAreaId: "area-engineering",
            owner: {
              id: "user-visual-engineering-empty-owner",
              email: "engineering.empty.owner@example.com",
              displayName: "Engineering Empty Owner",
              roles: ["contributor"],
              isActive: true,
            },
            sponsorName: "VP Engineering",
            beneficiarySummary:
              "Manufacturing engineering, shop-floor support, and disposition teams",
            startDate: "2026-01-01",
            endDate: "2026-12-31",
            valueItemCount: 0,
            averageImpactScore: 0,
            valueMarkers: [],
          },
        ],
      },
    ],
  };
}

function missingKpiMetricTimelineResponse() {
  return {
    timeWindow: {
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      view: "year",
    },
    preset: "presentation",
    storyWindow: {
      today: "2026-05-03",
      recentWindowDays: 90,
      upcomingWindowDays: 180,
      recentStartDate: "2026-02-02",
      recentEndDate: "2026-05-03",
      upcomingStartDate: "2026-05-04",
      upcomingEndDate: "2026-10-30",
    },
    programs: [
      {
        id: "program-visual-metric-gap-supply",
        name: "Material Readiness - Visual KPI Gap Guard",
        objective:
          "Supplier recovery teams use shortage-warning proof before line impact.",
        description:
          "Supply-chain operating review program used to guard the KPI / Metric gap footer.",
        businessAreaId: "area-supply-chain",
        ownerName: "Supply Chain Operations",
        sponsorName: "VP Supply Chain",
        status: "active",
        strategicTheme: "Supplier recovery",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        valueItemCount: 1,
        averageImpactScore: 8.6,
        initiatives: [
          {
            id: "initiative-visual-metric-gap-supplier-recovery",
            programId: "program-visual-metric-gap-supply",
            parentInitiativeId: null,
            title: "Supplier recovery metric-link proof path",
            shortTitle: "Supplier recovery proof path",
            description:
              "Attach source-owned shortage warning measures to supplier recovery proof points.",
            initiativeType: "project",
            status: "in_progress",
            businessAreaId: "area-supply-chain",
            owner: {
              id: "user-visual-supply-owner",
              email: "supply.owner@example.com",
              displayName: "Supply Owner",
              roles: ["contributor"],
              isActive: true,
            },
            sponsorName: "VP Supply Chain",
            beneficiarySummary: "Buyers, planners, and supplier recovery teams",
            startDate: "2026-01-01",
            endDate: "2026-12-31",
            valueItemCount: 1,
            averageImpactScore: 8.6,
            valueMarkers: [
              {
                id: "value-visual-supplier-recovery-metric-gap",
                title: "Supplier recovery proof needs metric link",
                outcomeStatement:
                  "Supplier recovery teams have a brief-ready value story, but still need a source-owned measure before leadership review.",
                technicalInputSummary:
                  "Supplier recovery proof point needs KPI / Metric linkage before the executive briefing.",
                startDate: "2026-06-18",
                endDate: null,
                impactScore: 8.6,
                impactLabel: "High impact",
                valueCategoryId: "cat-supply-chain",
                valueCategoryName: "Supply Chain Performance",
                quantificationType: "qualitative",
                confidenceLevel: "medium",
                beneficiaryType: "internal_user",
                evidenceSummary:
                  "Supplier recovery review is ready, but source-owned KPI / Metric linkage is still missing.",
                notes: "",
                updatedAt: "2026-05-03T00:00:00.000Z",
                kpis: [],
                contributionClaims: [
                  {
                    id: "claim-visual-supplier-recovery-metric-gap",
                    valueItemId: "value-visual-supplier-recovery-metric-gap",
                    outcomeMetricId: "outcome-schedule-adherence",
                    leadingIndicatorIds: [],
                    contributionType: "risk_reduction",
                    attributionStrength: "contributing",
                    realizationStatus: "forecasted",
                    confidence: "medium",
                    claimSummary:
                      "Supplier recovery visibility may reduce schedule risk once linked to a source-owned measure.",
                    valueHypothesis:
                      "Earlier supplier recovery focus can reduce material constraint surprises before completion reviews.",
                    limitations:
                      "Metric linkage is missing, so this stays a briefing-readiness cleanup item.",
                    evidenceSignals: [],
                    createdAt: "2026-05-03T00:00:00.000Z",
                    updatedAt: "2026-05-03T00:00:00.000Z",
                  },
                ],
                timing: "upcoming",
              },
            ],
          },
        ],
      },
    ],
  };
}

async function programIdsByName(page: Page, names: string[]) {
  const response = await visualApiGet(page, "/api/v1/programs");
  expect(response.ok()).toBeTruthy();
  const payload = (await response.json()) as {
    data: Array<{ id: string; name: string }>;
  };
  return names.map((name) => {
    const program = payload.data.find((candidate) => candidate.name === name);
    expect(program, `Expected seeded program named "${name}"`).toBeTruthy();
    return program!.id;
  });
}

async function openStory(page: Page, url: string, readySelector: string) {
  await page.goto(new URL(url, webUrl).toString());
  await page.waitForLoadState("networkidle");
  await expect(page.locator(readySelector).first()).toBeVisible();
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
}

async function expectTimelineArtifactSafe(
  page: Page,
  options: { capture?: boolean; minWidth?: number } = {},
) {
  const root = page
    .locator(".presentation-page.timeline-artifact-page")
    .first();
  const slide = page
    .locator(".executive-slide.executive-timeline-slide")
    .first();
  await expect(root).toHaveClass(/export-page/);
  await expect(root).toHaveClass(/timeline-artifact-page/);
  if (options.capture) {
    await expect(root).toHaveClass(/capture-artifact/);
  }
  await expect(slide).toHaveClass(/ppt-safe-slide/);
  await expect(page.locator(".nav-rail")).toBeHidden();
  await expect(page.locator(".command-bar")).toBeHidden();
  await expect(page.locator(".timeline-controls")).toHaveCount(0);
  await expect(page.locator(".filter-rail")).toHaveCount(0);
  await expect(page.locator(".timeline-edit-session-bar")).toHaveCount(0);
  await expect(page.locator(".timeline-drilldown-popover")).toHaveCount(0);

  const metrics = await slide.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return {
      ratio: rect.width / rect.height,
      width: rect.width,
      height: rect.height,
      overflowX: Math.max(0, element.scrollWidth - element.clientWidth),
      overflowY: Math.max(0, element.scrollHeight - element.clientHeight),
      controls: element.querySelectorAll(
        "a, button, input, select, textarea, [role='button'], [role='link']",
      ).length,
      printColorAdjust:
        style.getPropertyValue("print-color-adjust") ||
        style.getPropertyValue("-webkit-print-color-adjust"),
    };
  });
  expect(Math.abs(metrics.ratio - 16 / 9)).toBeLessThan(0.01);
  expect(metrics.width).toBeGreaterThan(options.minWidth ?? 1000);
  expect(metrics.overflowX).toBeLessThanOrEqual(2);
  expect(metrics.overflowY).toBeLessThanOrEqual(2);
  expect(metrics.controls).toBe(0);
  expect(metrics.printColorAdjust).toContain("exact");

  const pageOverflow = await page.evaluate(() => ({
    x: Math.max(
      0,
      document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
    y: Math.max(
      0,
      document.documentElement.scrollHeight -
        document.documentElement.clientHeight,
    ),
  }));
  expect(pageOverflow.x).toBeLessThanOrEqual(2);
  expect(pageOverflow.y).toBeLessThanOrEqual(2);
}

async function expectAllValueCardsHaveScoreBadges(slide: Locator) {
  const scoreBadges = slide.locator(
    ".presentation-value-card .presentation-value-score",
  );
  const scores = await scoreBadges.allTextContents();
  expect(scores.length).toBeGreaterThan(0);
  for (const score of scores) {
    expect(score.trim()).toMatch(/^(10|[1-9])\.\d$/);
  }
}

async function expectNoValueCardOverlap(slide: Locator) {
  const overlaps = await slide
    .locator(".presentation-lane-track")
    .evaluateAll((tracks) =>
      tracks.flatMap((track, trackIndex) => {
        const cards = Array.from(
          track.querySelectorAll("ivt-presentation-value-card"),
        )
          .map((card, cardIndex) => {
            const rect = card.getBoundingClientRect();
            return {
              cardIndex,
              left: rect.left,
              right: rect.right,
              top: rect.top,
              bottom: rect.bottom,
              width: rect.width,
              height: rect.height,
              text: card.textContent?.replace(/\s+/g, " ").trim() ?? "",
            };
          })
          .filter((card) => card.width > 0 && card.height > 0);
        const laneOverlaps: string[] = [];
        for (let index = 0; index < cards.length; index += 1) {
          for (let next = index + 1; next < cards.length; next += 1) {
            const current = cards[index];
            const candidate = cards[next];
            const horizontallyOverlaps =
              current.left < candidate.right - 1 &&
              current.right > candidate.left + 1;
            const verticallyOverlaps =
              current.top < candidate.bottom - 1 &&
              current.bottom > candidate.top + 1;
            if (horizontallyOverlaps && verticallyOverlaps) {
              laneOverlaps.push(
                `track ${trackIndex}: ${current.cardIndex} "${current.text}" overlaps ${candidate.cardIndex} "${candidate.text}"`,
              );
            }
          }
        }
        return laneOverlaps;
      }),
    );
  expect(overlaps).toEqual([]);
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
