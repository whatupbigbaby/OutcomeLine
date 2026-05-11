import { expect, test, type Page } from "@playwright/test";

const apiUrl = process.env.VALUE_TRAK_API_URL ?? "http://127.0.0.1:3000";
const webUrl = process.env.VALUE_TRAK_WEB_URL ?? "http://127.0.0.1:4200";

const cleanPrograms = ["MRO and AOG Service Readiness"];
const densePrograms = [
  "Material Readiness - Wing Line Constraint Cell",
  "Factory Machine Readiness - Critical Machining Cell",
  "Production Completion Readiness - Final Assembly Line 2",
  "Manufacturing Engineering Response - Structures",
];
const programIdCache = new Map<string, string>();
const savedViewIdCache = new Map<string, string>();

test.describe.configure({ mode: "serial" });

test.describe("dense timeline storytelling surfaces", () => {
  test("normal timeline stays clean and low-density", async ({ page }) => {
    const query = await storyQuery(page, cleanPrograms, { preset: "full" });

    await openStory(page, `/timeline?${query}`, ".timeline-shell");

    await expect(page.locator(".timeline-page")).toContainText(
      "MRO and AOG Service Readiness",
    );
    await expect(page.locator(".value-cluster")).toHaveCount(0);
    await expect(page.locator(".timeline-page")).toHaveScreenshot(
      "normal-timeline.png",
    );
  });

  test("mobile timeline keeps chronology context ahead of value cards", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 860 });
    const query = await storyQuery(page, densePrograms, {
      preset: "value_focus",
      impactScore: "3",
    });

    await openStory(page, `/timeline?${query}`, ".mobile-companion-view");

    const chronology = page.locator(".mobile-chronology-panel");
    await expect(chronology).toBeVisible();
    await expect(chronology).toContainText("Value over time");
    await expect(chronology).toContainText("Recent delivered");
    await expect(chronology).toContainText("Current review");
    await expect(chronology).toContainText("Next forecast");
    await expect(chronology).toContainText("Later cadence");
    await expect(page.locator(".mobile-chronology-stage")).toHaveCount(4);
    await expect(page.locator(".mobile-card-stack").first()).toBeVisible();
    await expect(page.locator(".timeline-shell")).toHaveCount(0);
    await expect(chronology).toContainText(
      /Needs decision|Missing value link|Upcoming/,
    );

    const horizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(horizontalOverflow).toBeLessThanOrEqual(2);
  });

  test("timeline default horizon and draft initiative bar are interactive", async ({
    page,
  }) => {
    await mockTimelineWrites(page);

    const defaults = rollingTimelineWindow();
    await openStory(page, "/timeline", ".timeline-shell");

    await expect(page.locator('input[name="startDate"]')).toHaveValue(
      defaults.startDate,
    );
    await expect(page.locator('input[name="endDate"]')).toHaveValue(
      defaults.endDate,
    );

    await page.locator(".quick-create-button.initiative-create-button").click();
    const draftRow = page.locator(".draft-initiative-row").first();
    const draftBar = page.locator(".draft-initiative-bar").first();
    await expect(draftRow).toBeVisible();

    const beforeLeft = await draftBar.evaluate(
      (element) => getComputedStyle(element).left,
    );
    const box = await draftBar.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      await draftBar.dispatchEvent("pointerdown", {
        button: 0,
        buttons: 1,
        clientX: box.x + box.width / 2,
        clientY: box.y + box.height / 2,
        isPrimary: true,
        pointerId: 41,
        pointerType: "mouse",
      });
      await page.dispatchEvent("body", "pointermove", {
        buttons: 1,
        clientX: box.x + box.width / 2 + 140,
        clientY: box.y + box.height / 2,
        isPrimary: true,
        pointerId: 41,
        pointerType: "mouse",
      });
      await page.dispatchEvent("body", "pointerup", {
        button: 0,
        buttons: 0,
        clientX: box.x + box.width / 2 + 140,
        clientY: box.y + box.height / 2,
        isPrimary: true,
        pointerId: 41,
        pointerType: "mouse",
      });
    }
    const afterLeft = await draftBar.evaluate(
      (element) => getComputedStyle(element).left,
    );
    expect(afterLeft).not.toBe(beforeLeft);

    await draftRow.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator(".draft-initiative-row")).toHaveCount(0);
  });

  test("timeline wheel zoom and direct edit popovers stay responsive", async ({
    page,
  }) => {
    const query = await storyQuery(
      page,
      ["Factory Machine Readiness - Critical Machining Cell"],
      {
        preset: "full",
        impactScore: "3",
      },
    );
    await openStory(page, `/timeline?${query}`, ".timeline-shell");

    await expect(page.locator(".program-row-rollup").first()).toContainText(
      /initiatives .* value items .* brief-ready .* need attention .* Next value/i,
    );

    await page.locator(".timeline-row .row-label").first().dblclick();
    await expect(page.locator(".timeline-edit-popover")).toContainText(
      "Edit initiative",
    );
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.locator(".timeline-edit-popover")).toHaveCount(0);

    const firstMarker = page.locator(".value-marker").first();
    await firstMarker.hover();
    await expect(page.locator(".timeline-drilldown-popover")).toContainText(
      "Trust state",
    );
    await expect(page.locator(".timeline-drilldown-popover")).toContainText(
      "Open proof in program",
    );
    await page.locator(".timeline-drilldown-popover .popover-close").click();

    await firstMarker.focus();
    await expect(page.locator(".timeline-drilldown-popover")).toContainText(
      "Timing",
    );
    await page.locator(".timeline-drilldown-popover .popover-close").click();

    await firstMarker.dblclick();
    await expect(page.locator(".value-drawer")).toContainText(
      "Update Incremental Value Item",
    );
    await page
      .locator(".value-drawer")
      .getByRole("button", { name: "Close" })
      .click();
    await expect(page.locator(".value-drawer")).toHaveCount(0);

    // Verify zoom level label is visible
    await expect(page.locator(".zoom-level-label")).toBeVisible();

    const shell = page.locator(".timeline-shell").first();
    const originalStart = await page
      .locator('input[name="startDate"]')
      .inputValue();
    const originalEnd = await page
      .locator('input[name="endDate"]')
      .inputValue();
    const originalDuration =
      new Date(originalEnd).getTime() - new Date(originalStart).getTime();

    // Dispatch a single moderate wheel event
    await shell.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      element.dispatchEvent(
        new WheelEvent("wheel", {
          bubbles: true,
          cancelable: true,
          clientX: rect.left + rect.width * 0.62,
          deltaY: -100,
        }),
      );
    });

    // The dates should have changed
    await expect
      .poll(async () => {
        const nextStart = await page
          .locator('input[name="startDate"]')
          .inputValue();
        const nextEnd = await page
          .locator('input[name="endDate"]')
          .inputValue();
        return `${nextStart}|${nextEnd}`;
      })
      .not.toBe(`${originalStart}|${originalEnd}`);

    // The range change should be modest (< 20% change from a single tick)
    const nextStart = await page
      .locator('input[name="startDate"]')
      .inputValue();
    const nextEnd = await page.locator('input[name="endDate"]').inputValue();
    const nextDuration =
      new Date(nextEnd).getTime() - new Date(nextStart).getTime();
    const changePct =
      Math.abs(nextDuration - originalDuration) / originalDuration;
    expect(changePct).toBeLessThan(0.2);
  });

  test("timeline edit mode stages drags locally and keeps capture routes clean", async ({
    page,
  }) => {
    const writeRequests: string[] = [];
    await mockTimelineWrites(page, writeRequests);

    await openStory(page, "/timeline", ".timeline-shell");
    await expect(page.locator(".nav-rail")).toBeVisible();
    await expect(page.locator(".workspace-title-display")).toContainText(
      "FY26 roadmap value story",
    );
    await expect(
      page.getByRole("button", { name: "Edit workspace name" }),
    ).toBeVisible();
    await expect(
      page.locator(".quick-create-button.value-create-button"),
    ).toHaveAttribute("aria-label", "Capture Value Item");
    await expect(
      page.locator(".quick-create-button.initiative-create-button"),
    ).toHaveAttribute("aria-label", "Add Initiative");
    await expect(
      page.locator(".quick-create-button.library-open-button"),
    ).toHaveAttribute("aria-label", "Use Value Pattern");
    await expect(page.locator(".profile-chip")).toHaveAttribute(
      "href",
      "/settings",
    );
    await expect(page.locator(".timeline-heading h1")).toHaveClass(/sr-only/);
    await expect(page.locator(".timeline-controls")).toContainText("Program");
    await expect(page.locator(".timeline-controls")).toContainText(
      "Time horizon",
    );
    await expect(page.locator(".timeline-controls")).toContainText(
      "Value timing",
    );
    await expect(
      page.locator(".timeline-advanced-menu .timeline-control-panel"),
    ).toBeHidden();
    await expect(
      page
        .locator(".segmented-control")
        .getByRole("button", { name: "Presentation" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Edit Timeline" }),
    ).toBeVisible();
    await expect(page.locator(".initiative-resize-handle")).toHaveCount(0);

    await page.getByRole("button", { name: "Edit Timeline" }).click();
    await expect(page.locator(".timeline-edit-session-bar")).toBeVisible();
    await expect(page.locator(".edit-mode-pill")).toContainText("Edit mode");
    const editBarBackground = await page
      .locator(".timeline-edit-session-bar")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(editBarBackground).not.toBe("rgb(255, 255, 255)");
    await expect(
      page.getByRole("button", { name: "Save changes" }),
    ).toBeDisabled();
    await expect(
      page.locator(".initiative-resize-handle").first(),
    ).toBeVisible();
    await expect(
      page.locator(".value-marker.drag-enabled").first(),
    ).toBeVisible();
    await expect(page.locator(".program-create-lane").first()).toBeVisible();

    await page.setViewportSize({ width: 1180, height: 720 });
    const programTrack = page.locator(".program-create-track").first();
    await programTrack.click({ position: { x: 720, y: 34 } });
    await expect(page.locator(".creation-popover")).toContainText(
      "New proof point",
    );
    await expect(page.locator(".creation-popover")).toContainText(
      "Target initiative",
    );
    const popupBox = await page.locator(".creation-popover").boundingBox();
    expect(popupBox).toBeTruthy();
    if (popupBox) {
      expect(popupBox.x).toBeGreaterThanOrEqual(0);
      expect(popupBox.y).toBeGreaterThanOrEqual(70);
      expect(popupBox.x + popupBox.width).toBeLessThanOrEqual(1180);
      expect(popupBox.y + popupBox.height).toBeLessThanOrEqual(720);
    }
    await page
      .locator(".creation-popover")
      .getByRole("button", { name: "Close" })
      .click();

    await page.locator(".initiative-create-hint").first().click();
    await expect(page.locator(".creation-popover")).toContainText(
      "New initiative",
    );
    await page
      .locator(".creation-popover")
      .getByRole("button", { name: "Close" })
      .click();

    await dragEditableInitiativeUntilPending(page, 140);

    await expect(
      page.locator(".initiative-bar.pending-update").first(),
    ).toBeVisible();
    expect(writeRequests).toEqual([]);
    await expect(
      page.getByRole("button", { name: "Save changes" }),
    ).toBeEnabled();

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator(".timeline-edit-session-bar")).toHaveCount(0);
    await expect(page.locator(".initiative-bar.pending-update")).toHaveCount(0);
    expect(writeRequests).toEqual([]);

    await openStory(page, "/timeline", ".timeline-shell");
    await page.getByRole("button", { name: "Edit Timeline" }).click();
    await dragEditableInitiativeUntilPending(page, 140);

    expect(writeRequests).toEqual([]);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect.poll(() => writeRequests.length).toBeGreaterThanOrEqual(1);

    const query = await storyQuery(page, cleanPrograms, {
      preset: "presentation",
    });
    await openStory(
      page,
      `/presentation/timeline?${query}`,
      ".executive-slide",
    );
    await expect(
      page.getByRole("button", { name: "Edit Timeline" }),
    ).toHaveCount(0);
    await expect(page.locator(".timeline-edit-session-bar")).toHaveCount(0);

    await openStory(
      page,
      `/capture/timeline?${query}`,
      ".executive-slide.executive-timeline-slide",
    );
    await expect(
      page.getByRole("button", { name: "Edit Timeline" }),
    ).toHaveCount(0);
    await expect(page.locator(".timeline-edit-session-bar")).toHaveCount(0);
  });

  test("timeline edit mode opens proof point creation from initiative lane context", async ({
    page,
  }) => {
    await openStory(page, "/timeline", ".timeline-shell");
    await page.getByRole("button", { name: "Edit Timeline" }).click();

    const initiativeRow = page
      .locator(".timeline-row[data-initiative-id]")
      .first();
    await initiativeRow.scrollIntoViewIfNeeded();
    await initiativeRow.getByRole("button", { name: "+ Proof Point" }).click();
    await expect(page.locator(".creation-popover")).toContainText(
      "New proof point",
    );
    await expect(page.locator(".creation-popover")).toContainText(
      "Target initiative",
    );
    await expect(page.locator('input[name="createValueTitle"]')).toHaveValue(
      "New value moment",
    );
    await page
      .locator(".creation-popover")
      .getByRole("button", { name: "Close" })
      .click();
    if ((await page.locator(".timeline-drilldown-popover").count()) > 0) {
      await page
        .locator(".timeline-drilldown-popover")
        .getByRole("button", { name: "Close" })
        .click();
    }
    await expect(page.locator(".creation-popover")).toHaveCount(0);
    await expect(page.locator(".timeline-drilldown-popover")).toHaveCount(0);

    const track = initiativeRow.locator(".timeline-track");
    const trackBox = await track.boundingBox();
    expect(trackBox).not.toBeNull();
    if (!trackBox) {
      throw new Error(
        "Timeline track should be measurable before creation click",
      );
    }
    await track.evaluate(
      (element, point) => {
        element.dispatchEvent(
          new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            clientX: point.x,
            clientY: point.y,
            detail: 1,
          }),
        );
      },
      {
        x: trackBox.x + Math.min(520, Math.max(24, trackBox.width - 24)),
        y: trackBox.y + 34,
      },
    );
    await expect(page.locator(".creation-popover")).toContainText(
      "New proof point",
    );
    await expect(page.locator(".creation-popover")).not.toContainText(
      "New roadmap initiative",
    );
  });

  test("zoom in repeatedly can reach week-level viewport", async ({ page }) => {
    await openStory(page, "/timeline", ".timeline-shell");
    const shell = page.locator(".timeline-shell").first();

    // Zoom in aggressively (many wheel events)
    for (let i = 0; i < 30; i++) {
      await shell.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        element.dispatchEvent(
          new WheelEvent("wheel", {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + rect.width * 0.5,
            deltaY: -300,
          }),
        );
      });
      await page.waitForTimeout(40);
    }

    await page.waitForTimeout(400);

    // Check that we've reached the week-level viewport target (<= 30 days)
    const start = await page.locator('input[name="startDate"]').inputValue();
    const end = await page.locator('input[name="endDate"]').inputValue();
    const days =
      (new Date(end).getTime() - new Date(start).getTime()) /
      (24 * 60 * 60 * 1000);
    expect(days).toBeLessThanOrEqual(30);

    const zoomUrl = new URL(page.url());
    expect(zoomUrl.searchParams.get("viewportStart")).toBe(start);
    expect(zoomUrl.searchParams.get("viewportEnd")).toBe(end);
    expect(zoomUrl.searchParams.get("zoomLevel")).toBe("weeks");

    // Zoom level label should reflect a tighter view
    const label = await page.locator(".zoom-level-label").textContent();
    expect(label?.trim()).toBe("Weeks");
  });

  test("fit roadmap recovers the full multi-year view with one click", async ({
    page,
  }) => {
    await openStory(page, "/timeline", ".timeline-shell");
    const shell = page.locator(".timeline-shell").first();
    const defaults = rollingTimelineWindow();

    // Zoom in first
    for (let i = 0; i < 15; i++) {
      await shell.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        element.dispatchEvent(
          new WheelEvent("wheel", {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + rect.width * 0.5,
            deltaY: -300,
          }),
        );
      });
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(300);

    // The viewport should have changed
    const zoomedStart = await page
      .locator('input[name="startDate"]')
      .inputValue();
    expect(zoomedStart).not.toBe(defaults.startDate);

    // Click Fit roadmap
    await page.getByRole("button", { name: "Fit roadmap" }).click();
    await page.waitForTimeout(300);

    // The viewport should be restored to the full horizon
    await expect(page.locator('input[name="startDate"]')).toHaveValue(
      defaults.startDate,
    );
    await expect(page.locator('input[name="endDate"]')).toHaveValue(
      defaults.endDate,
    );

    const fitUrl = new URL(page.url());
    expect(fitUrl.searchParams.get("viewportStart")).toBe(defaults.startDate);
    expect(fitUrl.searchParams.get("viewportEnd")).toBe(defaults.endDate);
    expect(fitUrl.searchParams.get("zoomLevel")).toBe("roadmap");

    // Zoom level label should say Full roadmap
    await expect(page.locator(".zoom-level-label")).toContainText(
      /Full roadmap/i,
    );
  });

  test("drag panning still works after zoom changes", async ({ page }) => {
    await openStory(page, "/timeline", ".timeline-shell");
    const shell = page.locator(".timeline-shell").first();

    // Zoom in first
    for (let i = 0; i < 8; i++) {
      await shell.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        element.dispatchEvent(
          new WheelEvent("wheel", {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + rect.width * 0.5,
            deltaY: -200,
          }),
        );
      });
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(300);

    // Now test drag panning
    await assertTimelineDragPans(page);
  });

  test("program detail opens with value brief and keeps workbench backstage", async ({
    page,
  }) => {
    const [programId] = await programIdsByName(page, cleanPrograms);

    await openProgramDetail(page, programId);

    const brief = page.locator(".program-value-brief").first();
    await expect(brief).toBeVisible();
    await expect(brief).toContainText("Program Value Brief");
    await expect(brief).toContainText("Program Value Journey");
    await expect(brief).toContainText("Leadership focus");
    await expect(brief).toContainText("Recent Value Items");
    await expect(brief).toContainText("Upcoming Value Items");
    await expect(brief).toContainText("KPI / Metric Impact");
    await expect(brief).toContainText("Add Value Item");

    const supportWorkbench = page
      .locator("details.program-support-workbench")
      .first();
    await expect(supportWorkbench).toBeVisible();
    await expect(supportWorkbench).toHaveJSProperty("open", false);
    await expect(supportWorkbench).toContainText("Contributor workbench");

    await supportWorkbench.locator(":scope > summary").click();
    await expect(supportWorkbench).toHaveJSProperty("open", true);

    const roadmap = page.locator(".roadmap-hero-section").first();
    const measures = page.locator(".program-measures-section").first();
    const captureStatus = page
      .getByLabel("Program value capture status")
      .first();
    await expect(roadmap).toBeVisible();
    await expect(measures).toBeVisible();
    await expect(captureStatus).toContainText("Contributor value capture");
    await expect(captureStatus).toContainText(
      "Missing Incremental Value Items",
    );
    await expect(captureStatus).toContainText("Missing value link");
    await expect(captureStatus).toContainText("Review gaps");
    await expect(page.locator(".program-filter-state")).toContainText(
      "Showing",
    );
    await expect(roadmap).toContainText("Program value roadmap");
    await expect(
      roadmap.locator(".initiative-briefing-card").first(),
    ).toContainText("Value proof");

    const roadmapBox = await roadmap.boundingBox();
    const measuresBox = await measures.boundingBox();
    expect(roadmapBox).toBeTruthy();
    expect(measuresBox).toBeTruthy();
    expect(roadmapBox!.y).toBeLessThan(measuresBox!.y);

    await page.locator("details.program-workbench-toolbar > summary").click();
    await page
      .locator('select[name="proofTimingFilter"]')
      .selectOption("upcoming");
    await expect(page.locator(".program-active-filters")).toContainText(
      "Timing",
    );
  });

  test("program detail capture brief hides workbench controls and shell chrome", async ({
    page,
  }) => {
    const [programId] = await programIdsByName(page, cleanPrograms);

    await openStory(
      page,
      `/programs/${programId}?programBrief=capture`,
      ".program-brief-capture",
    );

    const artifact = page.locator(".program-brief-capture").first();
    await expect(page.locator(".app-shell")).toHaveClass(/capture-shell/);
    await expect(page.locator(".nav-rail")).toBeHidden();
    await expect(page.locator(".command-bar")).toBeHidden();
    await expect(artifact).toContainText("Program brief");
    await expect(artifact).toContainText("Value thesis");
    await expect(artifact).toContainText("Proof / readiness posture");
    await expect(artifact).toContainText("Strongest supported outcomes");
    await expect(artifact).toContainText("Proof, forecast, and review caveats");
    await expect(artifact).toContainText("Leadership recommendation");
    await expect(artifact).toContainText("Next proof question");
    await expect(artifact).toContainText("Upcoming");
    await expect(artifact).toContainText("Needs decision");
    await expect(artifact).toContainText("Next review / proof step");
    await expect(artifact).toContainText("source of record for KPI baselines");
    await expect(
      page.locator(".program-workbench-toolbar").first(),
    ).toBeHidden();
    await expect(page.locator(".program-detail-grid").first()).toBeHidden();
    await expect(page.locator(".program-action-menu").first()).toBeHidden();
    expect(
      await artifact
        .locator("button, a, input, select, textarea, details")
        .count(),
    ).toBe(0);

    const colors = await artifact.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        background: style.backgroundColor,
        color: style.color,
      };
    });
    expect(colors.background).toBe("rgb(255, 255, 255)");
    expect(colors.color).toBe("rgb(24, 33, 31)");

    await page.emulateMedia({ media: "print" });
    const printStyles = await artifact.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        boxShadow: style.boxShadow,
        borderRadius: style.borderRadius,
        breakInside: style.breakInside,
        pageBreakInside: style.getPropertyValue("page-break-inside"),
      };
    });
    expect(printStyles.boxShadow).toBe("none");
    expect(printStyles.borderRadius).toBe("0px");
    expect([printStyles.breakInside, printStyles.pageBreakInside]).toContain(
      "avoid",
    );
  });

  test("program detail trend-source drillback keeps hierarchy-aware proof context", async ({
    page,
  }) => {
    await waitForApi(page);
    const response = await visualApiFetch("/api/v1/benefits/trends");
    expect(response.ok).toBeTruthy();
    const payload = (await response.json()) as {
      data: {
        series: Array<{
          programId: string;
          points: Array<{
            actualValue?: number | null;
            valueItemIds?: string[];
            initiativeIds?: string[];
            evidenceSignalIds?: string[];
          }>;
        }>;
      };
    };
    const source = payload.data.series
      .map((series) => ({
        series,
        point: series.points.find(
          (point) =>
            point.actualValue != null &&
            point.valueItemIds?.length &&
            point.evidenceSignalIds?.length,
        ),
      }))
      .find((candidate) => candidate.point);
    expect(
      source?.point,
      "Expected a seeded actual trend source point",
    ).toBeTruthy();

    const params = new URLSearchParams({
      valueItemIds: source!.point!.valueItemIds!.join(","),
      initiativeIds: source!.point!.initiativeIds?.join(",") ?? "",
      evidenceSignalIds: source!.point!.evidenceSignalIds!.join(","),
    });
    await openStory(
      page,
      `/programs/${source!.series.programId}?${params.toString()}#trend-source`,
      ".program-detail-workspace",
    );
    const supportWorkbench = page.getByLabel("Contributor workbench").first();
    await supportWorkbench.locator(":scope > summary").click();
    await expect(supportWorkbench).toHaveJSProperty("open", true);

    const panel = page.locator(".program-trend-source-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("You arrived from Metric Trends");
    await expect(panel).toContainText(
      "Portfolio > Program > Initiative > Value Item > KPI / Metric",
    );
    await expect(panel).toContainText("Linked proof points");
    await expect(panel).toContainText("Source proof links");
    await expect(panel).toContainText("Review posture");
    await expect(
      panel.getByRole("link", { name: "Review proof" }),
    ).toHaveAttribute("href", /#program-value-proof/);
    await expect(
      panel.getByRole("link", { name: "Back to Metric Trends" }),
    ).toHaveAttribute("href", /\/benefits\/trends/);
    await expect(
      page.locator(".value-marker-row.trend-focused").first(),
    ).toContainText("Metric movement proof");
  });

  test("dense timeline clusters, avoids marker overlap, and expands intentionally", async ({
    page,
  }) => {
    const query = await storyQuery(page, densePrograms, {
      preset: "value_focus",
      impactScore: "3",
    });

    await openStory(page, `/timeline?${query}`, ".timeline-shell");

    await expect(page.locator(".timeline-page")).toContainText(
      "Material Readiness - Wing Line Constraint Cell",
    );
    await expect(page.locator(".value-cluster").first()).toBeVisible();
    await expect(page.locator(".value-cluster").first()).toContainText(
      /recent|upcoming|KPI|Metric|Readiness|Shortage|Constraint/i,
    );
    await assertTimelineDragPans(page);
    // Drag panning intentionally shifts the viewport dates. Re-open the fixed
    // dense query so overlap/cluster checks assert the deterministic scenario.
    await openStory(page, `/timeline?${query}`, ".timeline-shell");
    await assertNoDenseMarkerOverlap(page);

    await page.locator(".value-cluster").first().hover();
    await expect(page.locator(".timeline-drilldown-popover")).toContainText(
      /business value events|cluster/i,
    );

    await page.getByRole("button", { name: "Show more" }).first().click();
    await expect(
      page.locator(".timeline-row.expanded-row").first(),
    ).toBeVisible();
    await assertNoDenseMarkerOverlap(page);
    await expect(page.locator(".timeline-page")).toHaveScreenshot(
      "dense-timeline-expanded.png",
    );
  });

  test("executive timeline slide has distinct normal and dense states", async ({
    page,
  }) => {
    const normalQuery = await storyQuery(page, cleanPrograms, {
      preset: "presentation",
    });
    await openStory(
      page,
      `/presentation/timeline?${normalQuery}`,
      ".executive-slide",
    );
    await expect(page.locator(".executive-slide")).toContainText(
      "Program value groups and initiatives",
    );
    await expect(page.locator(".executive-slide")).toHaveScreenshot(
      "presentation-timeline-normal.png",
    );

    const denseQuery = await storyQuery(page, densePrograms, {
      preset: "presentation",
      impactScore: "3",
    });
    await openStory(
      page,
      `/presentation/timeline?${denseQuery}`,
      ".executive-slide",
    );
    await expect(page.locator(".presentation-program-group")).toHaveCount(4);
    await expect(page.locator(".executive-callout-strip")).toContainText(
      /Sponsor attention/i,
    );
    await expect(page.locator(".presentation-legend")).toContainText(
      "Value score 1.0-10.0",
    );
    expect(
      await page.locator(".presentation-legend span").count(),
    ).toBeLessThanOrEqual(5);
    const presentationLaneCount = await page
      .locator(".presentation-timeline-lane")
      .count();
    expect(presentationLaneCount).toBeGreaterThanOrEqual(5);
    expect(presentationLaneCount).toBeLessThanOrEqual(6);
    await expect(
      page.locator("ivt-presentation-value-card").first(),
    ).toBeVisible();
    expect(
      await page.locator("ivt-presentation-value-card").count(),
    ).toBeLessThanOrEqual(10);
    await assertNoPresentationValueCardOverlap(page);
    await expect(page.locator(".executive-slide")).toHaveScreenshot(
      "presentation-timeline-dense.png",
    );
  });

  test("capture timeline and dashboard scorecard remain screenshot-safe under density", async ({
    page,
  }) => {
    const query = await storyQuery(page, densePrograms, {
      preset: "presentation",
      impactScore: "3",
    });

    await openStory(
      page,
      `/capture/timeline?${query}`,
      ".executive-slide.executive-timeline-slide",
    );
    await expect(page.locator(".nav-rail")).toBeHidden();
    await expect(page.locator(".capture-toolbar")).toHaveCount(0);
    await expect(page.locator(".timeline-shell")).toHaveCount(0);
    await expect(page.locator(".timeline-drilldown-popover")).toHaveCount(0);
    await expectExecutiveTimelineArtifactBounds(page, { capture: true });
    await assertNoPresentationValueCardOverlap(page);
    await expect(
      page.locator(".executive-slide.executive-timeline-slide"),
    ).toHaveScreenshot("capture-timeline-dense.png");

    await openStory(
      page,
      `/capture/dashboard?${query}`,
      ".executive-scorecard-page.capture-safe",
    );
    await expect(page.locator(".nav-rail")).toBeHidden();
    await expect(page.locator(".command-bar")).toBeHidden();
    await expect(page.locator(".scorecard-actions")).toHaveCount(0);
    await expectExecutiveScorecardSurface(page, { drilldownsVisible: false });
  });

  test("capture dashboard renders the de-bloated executive scorecard", async ({
    page,
  }) => {
    const query = dashboardScorecardQuery();

    await openStory(page, `/dashboard?${query}`, ".executive-scorecard-page");
    await expect(page.locator(".nav-rail")).toBeVisible();
    await expect(page.locator(".command-bar")).toBeVisible();
    await expectExecutiveScorecardSurface(page, { drilldownsVisible: true });

    await openStory(
      page,
      `/capture/dashboard?${query}`,
      ".executive-scorecard-page.capture-safe",
    );
    await expect(page.locator(".nav-rail")).toBeHidden();
    await expect(page.locator(".command-bar")).toBeHidden();
    await expect(page.locator(".scorecard-actions")).toHaveCount(0);
    await expectExecutiveScorecardSurface(page, { drilldownsVisible: false });
  });

  test("saved cadence view and one-program review restore the dense story scope", async ({
    page,
  }) => {
    await openStory(page, "/timeline", ".timeline-shell");
    await openTimelineSecondaryActions(page);
    await page
      .locator('select[name="selectedSavedViewId"]')
      .selectOption({ label: "Dense LT portfolio review" });

    await expect(page).toHaveURL(/programIds=/);
    await expect(page.locator(".timeline-page")).toContainText(
      "Factory Machine Readiness - Critical Machining Cell",
    );
    await expect(page.locator(".timeline-page")).toHaveScreenshot(
      "saved-cadence-multi-program.png",
    );

    const machineVisibilityQuery = await storyQuery(
      page,
      ["Factory Machine Readiness - Critical Machining Cell"],
      { preset: "presentation", impactScore: "3" },
    );
    await openStory(
      page,
      `/presentation/timeline?${machineVisibilityQuery}`,
      ".executive-slide",
    );
    await expect(page.locator(".executive-slide")).toContainText(
      "Factory Machine Readiness Value Timeline",
    );
    await expect(page.locator(".executive-slide")).toContainText(
      "Factory Machine Readiness - Critical Machining Cell",
    );
    await expect(page.locator(".executive-slide")).toHaveScreenshot(
      "one-program-machine-visibility-slide.png",
    );
  });

  test("meeting actions preserve state across presentation, capture, and copied links", async ({
    page,
  }) => {
    const query = await storyQuery(
      page,
      ["Factory Machine Readiness - Critical Machining Cell"],
      {
        preset: "value_focus",
        impactScore: "3",
      },
    );

    await openStory(page, `/timeline?${query}`, ".timeline-shell");
    await openTimelineSecondaryActions(page);

    const timelineSlideHref = await page
      .getByRole("link", { name: "Open Timeline Slide" })
      .getAttribute("href");
    const scorecardHref = await page
      .getByRole("link", { name: "Open Executive Scorecard" })
      .getAttribute("href");
    const cleanCaptureHref = await page
      .getByRole("link", { name: "Open Clean Capture" })
      .getAttribute("href");
    expect(timelineSlideHref).toContain("/presentation/timeline?");
    expect(scorecardHref).toContain("/presentation/dashboard?");
    expect(cleanCaptureHref).toContain("/capture/timeline?");
    expect(timelineSlideHref).toContain("programIds=program-smart-factory");
    expect(timelineSlideHref).toContain("impactScore=3");

    await page.getByRole("button", { name: "Copy Shareable Link" }).click();
    await expect(page.locator(".copy-feedback")).toContainText(
      "Current timeline link copied",
    );

    await page
      .locator('select[name="selectedSavedViewId"]')
      .selectOption({ label: "Factory Machine Readiness program review" });
    await expect(page.locator(".saved-launch-card")).toContainText(
      "Factory Machine Readiness program review",
    );
    const reviewPackHref = await page
      .locator(".saved-launch-card")
      .getByRole("link", { name: "Open Review Pack" })
      .getAttribute("href");
    const savedTimelineHref = await page
      .locator(".saved-launch-card")
      .getByRole("link", { name: "Timeline slide" })
      .getAttribute("href");
    const savedCaptureHref = await page
      .locator(".saved-launch-card")
      .getByRole("link", { name: "Clean capture" })
      .getAttribute("href");
    expect(reviewPackHref).toContain("/review-pack/");
    expect(savedTimelineHref).toContain("/presentation/timeline?");
    expect(savedCaptureHref).toContain("/capture/timeline?");
    expect(savedTimelineHref).toContain("programIds=program-smart-factory");

    await openStory(
      page,
      `/presentation/timeline?${query}`,
      ".executive-slide",
    );
    await expect(page.locator(".presentation-toolbar")).toHaveCount(0);
    await expect(
      page.locator(".executive-slide").getByRole("button"),
    ).toHaveCount(0);
    await expect(
      page.locator(".executive-slide").getByRole("link"),
    ).toHaveCount(0);
    await expect(page.locator(".executive-slide")).toContainText(
      "Factory Machine Readiness Value Timeline",
    );
    await expect(page.locator(".executive-slide")).toContainText(
      "Factory Machine Readiness - Critical Machining Cell",
    );
  });

  test("executive scorecard preserves context and selective attention in presentation mode", async ({
    page,
  }) => {
    const query = dashboardScorecardQuery({
      preset: "full",
      impactScore: "5",
      confidence: "medium",
      startDate: "2026-04-01",
      endDate: "2026-12-31",
      programIds: "program-supply-chain-optimization",
      presentation: "true",
    });

    await openStory(
      page,
      `/dashboard?${query}`,
      ".executive-scorecard-page.presentation-scorecard",
    );

    await expect(page.locator("h1")).toContainText("Executive Scorecard");
    await expect(page.locator(".scorecard-filter-line")).toBeHidden();
    await expect(page.locator(".scorecard-actions")).toHaveCount(0);
    await expect(page.locator(".kpi-card")).toHaveCount(4);
    await expectExecutiveScorecardSurface(page, { drilldownsVisible: false });
    await expect(page.locator(".attention-brief")).toContainText(
      /Sponsor decision needed|Evidence owner needed|Value date slipped|Blocked sponsor path|Scope disposition needed|No immediate sponsor action/,
    );

    const headerBox = await page
      .locator(".scorecard-sticky-header")
      .boundingBox();
    expect(headerBox?.height ?? 0).toBeLessThanOrEqual(240);
    const horizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(horizontalOverflow).toBeLessThanOrEqual(2);
    await expect(
      page.getByRole("button", { name: /Program Value Status/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /Open Full Timeline/i }),
    ).toHaveCount(0);
  });

  test("dashboard presentation route renders the de-bloated executive scorecard", async ({
    page,
  }) => {
    const query = dashboardScorecardQuery({
      preset: "presentation",
      impactScore: "3",
      presentation: "true",
    });

    await openStory(
      page,
      `/presentation/dashboard?${query}`,
      ".executive-scorecard-page.presentation-scorecard",
    );

    await expect(page.locator(".nav-rail")).toBeHidden();
    await expect(page.locator(".command-bar")).toBeHidden();
    await expect(page.locator(".scorecard-actions")).toHaveCount(0);
    await expectExecutiveScorecardSurface(page, { drilldownsVisible: false });
  });

  test("review packs launch operating review artifacts with saved state intact", async ({
    page,
  }) => {
    const machineVisibilityId = await savedViewIdByName(
      page,
      "Factory Machine Readiness program review",
    );
    await openStory(
      page,
      `/review-pack/${machineVisibilityId}`,
      ".review-pack-page",
    );

    await expect(page.locator(".review-pack-page")).toContainText(
      "Factory Machine Readiness program review",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "Manufacturing operating review pack",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "Portfolio value summary",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "Program highlights",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "KPI / Metric movement",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "Briefing readiness / trust check",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "Leadership decisions",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "Factory Machine Readiness - Critical Machining Cell",
    );
    await expect(page.locator(".review-pack-page")).toHaveScreenshot(
      "review-pack-machine-visibility.png",
    );

    const timelineHref = await page
      .getByRole("link", { name: "Timeline artifact" })
      .getAttribute("href");
    const scorecardHref = await page
      .getByRole("link", { name: "Portfolio summary artifact" })
      .getAttribute("href");
    const trendsHref = await page
      .getByRole("link", { name: "Open KPI / Metric trends" })
      .getAttribute("href");
    const governanceHref = await page
      .getByRole("link", { name: "Open Briefing Readiness" })
      .getAttribute("href");
    const timelineCaptureHref = await page
      .getByRole("link", { name: /Timeline - Capture/ })
      .first()
      .getAttribute("href");
    const portfolioCaptureHref = await page
      .getByRole("link", { name: /Portfolio Summary - Capture/ })
      .first()
      .getAttribute("href");
    const benefitsCaptureHref = await page
      .getByRole("link", { name: /KPI \/ Metric Summary - Capture/ })
      .first()
      .getAttribute("href");
    const trendCaptureHref = await page
      .getByRole("link", { name: /Metric Trends - Capture/ })
      .first()
      .getAttribute("href");
    expect(timelineHref).toContain("/presentation/timeline?");
    expect(scorecardHref).toContain("/presentation/dashboard?");
    expect(trendsHref).toContain("/presentation/benefits/trends?");
    expect(governanceHref).toContain("/outcome-mapping?");
    expect(timelineCaptureHref).toContain("/capture/timeline?");
    expect(portfolioCaptureHref).toContain("/capture/dashboard?");
    expect(benefitsCaptureHref).toContain("/capture/benefits?");
    expect(trendCaptureHref).toContain("/capture/benefits/trends?");
    expect(timelineHref).toContain("programIds=program-smart-factory");
    expect(timelineHref).toContain("impactScore=5");

    await page.getByRole("button", { name: "Copy Review Pack Link" }).click();
    await expect(page.locator(".review-pack-hero-actions")).toContainText(
      "Review pack link copied",
    );

    const denseId = await savedViewIdByName(page, "Dense LT portfolio review");
    await openStory(page, `/review-pack/${denseId}`, ".review-pack-page");
    await expect(page.locator(".review-pack-page")).toContainText(
      "Dense LT portfolio review",
    );
    await expect(page.locator(".review-pack-page")).toContainText(
      "4 programs selected",
    );
    await expect(page.locator(".review-pack-page")).toHaveScreenshot(
      "review-pack-dense-lt.png",
    );
  });

  test("dense executive timeline print stylesheet produces a usable PDF artifact", async ({
    page,
  }, testInfo) => {
    const query = await storyQuery(page, densePrograms, {
      preset: "presentation",
      impactScore: "3",
    });

    await openStory(
      page,
      `/presentation/timeline?${query}`,
      ".executive-slide",
    );
    const pdf = await page.pdf({
      format: "Letter",
      landscape: true,
      printBackground: true,
      margin: {
        top: "0.35in",
        right: "0.35in",
        bottom: "0.35in",
        left: "0.35in",
      },
    });

    expect(pdf.length).toBeGreaterThan(80_000);
    await testInfo.attach("dense-executive-timeline-print.pdf", {
      body: pdf,
      contentType: "application/pdf",
    });
  });
});

async function storyQuery(
  page: Page,
  programNames: string[],
  overrides: Record<string, string> = {},
) {
  const ids = await programIdsByName(page, programNames);
  const params = new URLSearchParams({
    preset: "presentation",
    view: "year",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    programIds: ids.join(","),
    ...overrides,
  });
  return params.toString();
}

function rollingTimelineWindow() {
  const today = new Date();
  const utcToday = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );
  return {
    startDate: addYears(utcToday, -1),
    endDate: addYears(utcToday, 3),
  };
}

function addYears(date: Date, years: number) {
  const next = new Date(date);
  next.setUTCFullYear(next.getUTCFullYear() + years);
  return next.toISOString().slice(0, 10);
}

function dashboardScorecardQuery(overrides: Record<string, string> = {}) {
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

async function mockTimelineWrites(page: Page, writeRequests?: string[]) {
  const routeWrite = async (pattern: string, body: Record<string, unknown>) => {
    await page.route(pattern, async (route) => {
      const request = route.request();
      if (["PATCH", "POST"].includes(request.method())) {
        writeRequests?.push(`${request.method()} ${request.url()}`);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: body }),
        });
        return;
      }
      await route.continue();
    });
  };

  await routeWrite("**/api/v1/initiatives", { id: "intercepted-initiative" });
  await routeWrite("**/api/v1/initiatives/*", {
    id: "intercepted-initiative",
  });
  await routeWrite("**/api/v1/value-items", { id: "intercepted-value-item" });
  await routeWrite("**/api/v1/value-items/*", {
    id: "intercepted-value-item",
  });
}

async function programIdsByName(page: Page, names: string[]) {
  const missingNames = names.filter((name) => !programIdCache.has(name));
  if (missingNames.length) {
    await waitForApi(page);
    const response = await visualApiFetch("/api/v1/programs");
    expect(response.ok).toBeTruthy();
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
  if (!savedViewIdCache.has(name)) {
    await waitForApi(page);
    const response = await visualApiFetch("/api/v1/saved-views");
    expect(response.ok).toBeTruthy();
    const payload = (await response.json()) as {
      data: Array<{ id: string; name: string }>;
    };
    for (const view of payload.data) {
      savedViewIdCache.set(view.name, view.id);
    }
  }
  const id = savedViewIdCache.get(name);
  expect(id, `Expected seeded saved view named "${name}"`).toBeTruthy();
  return id!;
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

async function expectExecutiveTimelineArtifactBounds(
  page: Page,
  options: { capture?: boolean } = {},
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
  const metrics = await slide.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      ratio: rect.width / rect.height,
      overflowX: Math.max(0, element.scrollWidth - element.clientWidth),
      overflowY: Math.max(0, element.scrollHeight - element.clientHeight),
      controls: element.querySelectorAll(
        "a, button, input, select, textarea, [role='button'], [role='link']",
      ).length,
    };
  });
  expect(Math.abs(metrics.ratio - 16 / 9)).toBeLessThan(0.01);
  expect(metrics.overflowX).toBeLessThanOrEqual(2);
  expect(metrics.overflowY).toBeLessThanOrEqual(2);
  expect(metrics.controls).toBe(0);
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

async function openProgramDetail(page: Page, programId: string) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await openStory(
      page,
      `/programs/${programId}`,
      ".program-detail-workspace",
    );
    if (
      (await page
        .getByRole("heading", { name: "Program not found" })
        .count()) === 0
    ) {
      return;
    }
    await waitForApi(page);
    await page.waitForTimeout(500);
  }

  await expect(
    page.getByRole("heading", { name: "Program not found" }),
  ).toHaveCount(0);
}

async function waitForApi(page: Page) {
  await expect
    .poll(
      async () => {
        try {
          const response = await visualApiFetch("/api/v1/health");
          return response.ok;
        } catch {
          return false;
        }
      },
      { intervals: [500, 1_000, 2_000], timeout: 60_000 },
    )
    .toBe(true);
}

async function visualApiFetch(path: string) {
  const urls = [
    new URL(path, apiUrl).toString(),
    new URL(path, webUrl).toString(),
  ];
  let lastError = "";
  for (const url of urls) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) {
        return response;
      }
      lastError = `${url} returned HTTP ${response.status}`;
    } catch (error) {
      lastError = `${url} failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  }
  throw new Error(`Visual API request failed for ${path}. ${lastError}`);
}

async function openTimelineSecondaryActions(page: Page) {
  const actions = page.locator(".timeline-secondary-actions").first();
  await actions.evaluate((element) => {
    if (element instanceof HTMLDetailsElement) {
      element.open = true;
    }
  });
  await expect(
    page.locator('select[name="selectedSavedViewId"]'),
  ).toBeVisible();
}

async function expectExecutiveScorecardSurface(
  page: Page,
  options: { drilldownsVisible?: boolean } = {},
) {
  const drilldownsVisible = options.drilldownsVisible ?? true;
  const scorecard = page.locator(".executive-scorecard-page").first();
  await expect(scorecard).toContainText("Executive Brief");
  const drilldownStrip = scorecard.locator(".dashboard-drilldown-strip");
  if (drilldownsVisible) {
    const detailPanel = scorecard
      .locator(".portfolio-scorecard-detail-panel")
      .first();
    if ((await detailPanel.count()) > 0) {
      await detailPanel.evaluate((element) => {
        if (element instanceof HTMLDetailsElement) {
          element.open = true;
        }
      });
    }
    await expect(scorecard).toContainText("Leadership review states");
    await expect(scorecard).toContainText("Upcoming");
    await expect(scorecard).toContainText("Delivered");
    await expect(scorecard).toContainText("Watch");
    await expect(scorecard).toContainText("Needs decision");
    await expect(scorecard).toContainText("Missing value link");
    await expect(scorecard).toContainText("Delivered Value Proof");
    await expect(scorecard).toContainText("Next Forecast Contribution");
    await expect(scorecard).toContainText("Recently Delivered");
    await expect(scorecard).toContainText("Upcoming Value");
    await expect(scorecard).toContainText(/Sponsor attention/i);
    await expect(scorecard).toContainText("Timeline Snapshot");
    await expect(scorecard).toContainText("Programs Driving Value");
    await expect(scorecard).toContainText("Supporting value lanes");
    await expect(scorecard).toContainText(
      "Secondary proof and attention detail",
    );
    await expect(scorecard).toContainText("Outcome Proof Summary");
    await expect(
      scorecard.locator(".kpi-card").filter({ hasText: "Recent Value Gains" }),
    ).toBeVisible();
    await expect(
      scorecard
        .locator(".kpi-card")
        .filter({ hasText: "Upcoming Value Gains" }),
    ).toBeVisible();
    await expect(
      scorecard
        .locator(".kpi-card")
        .filter({ hasText: "Value Needing Attention" }),
    ).toBeVisible();
    await expect(
      scorecard
        .locator(".kpi-card")
        .filter({ hasText: "Program Value Status" }),
    ).toBeVisible();
    await expect(scorecard).toContainText("Sponsor Action Required");
    await expect(scorecard).toContainText("Enterprise Priorities");
    await expect(scorecard).toContainText("Proof and forecast cadence");
    await expect(scorecard).toContainText("Review readiness");
    await expect(scorecard).toContainText("Benefit review");
    await expect(
      drilldownStrip.getByRole("link", { name: /Open Full Timeline/i }),
    ).toBeVisible();
    await expect(
      drilldownStrip.getByRole("button", { name: /Review Value Proof/i }),
    ).toBeVisible();
    await expect(
      drilldownStrip.getByRole("button", { name: /Brief Leadership/i }),
    ).toBeVisible();
    await expect(
      drilldownStrip.getByRole("button", {
        name: /Record Realization Review/i,
      }),
    ).toBeVisible();
  } else {
    await expect(scorecard.locator(".scorecard-filter-line")).toBeHidden();
    await expect(scorecard.locator(".scorecard-actions")).toHaveCount(0);
    await expect(drilldownStrip).toBeHidden();
    await expect(scorecard.locator(".review-readiness-row")).toHaveCount(0);
    await expect(scorecard.locator(".supporting-summary")).toBeHidden();
    await expect(scorecard.locator(".readiness-scan-panel")).toHaveCount(0);
    await expect(scorecard.locator(".benefit-readiness-strip")).toHaveCount(0);
    await expect(scorecard).toContainText("Portfolio value headline");
    await expect(scorecard).toContainText("Recent value delivered");
    await expect(scorecard).toContainText("Upcoming value expected");
    await expect(scorecard).toContainText("Programs needing attention");
    await expect(scorecard).toContainText("KPI / Metric movement summary");
    await expect(scorecard.getByRole("button")).toHaveCount(0);
    await expect(scorecard.getByRole("link")).toHaveCount(0);
  }
  await expect(scorecard).not.toContainText("Realization Control Tower");
}

async function dragEditableInitiativeUntilPending(
  page: Page,
  distance: number,
) {
  const bars = page.locator(".initiative-bar.edit-enabled");
  const count = Math.min(await bars.count(), 8);
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    const bar = bars.nth(index);
    await bar.scrollIntoViewIfNeeded();
    const box = await bar.boundingBox();
    if (!box || box.width < 24 || box.height < 12) {
      continue;
    }

    const dragX = box.x + Math.min(28, Math.max(12, box.width * 0.25));
    const dragY = box.y + box.height / 2;
    await page.mouse.move(dragX, dragY);
    await page.mouse.down();
    await page.mouse.move(dragX + distance, dragY, { steps: 10 });
    await page.mouse.up();

    if ((await page.locator(".initiative-bar.pending-update").count()) > 0) {
      return;
    }
  }

  throw new Error("Could not stage an initiative drag in edit mode");
}

async function assertNoDenseMarkerOverlap(page: Page) {
  const overlaps = await page.locator(".timeline-row").evaluateAll((rows) => {
    return rows.flatMap((row, rowIndex) => {
      const markers = Array.from(
        row.querySelectorAll(".value-marker, .value-cluster"),
      ).map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
        };
      });
      const rowOverlaps: string[] = [];
      for (let outer = 0; outer < markers.length; outer += 1) {
        for (let inner = outer + 1; inner < markers.length; inner += 1) {
          const width =
            Math.min(markers[outer].right, markers[inner].right) -
            Math.max(markers[outer].left, markers[inner].left);
          const height =
            Math.min(markers[outer].bottom, markers[inner].bottom) -
            Math.max(markers[outer].top, markers[inner].top);
          const area = width > 0 && height > 0 ? width * height : 0;
          if (area > 10) {
            rowOverlaps.push(`row ${rowIndex} marker ${outer}/${inner}`);
          }
        }
      }
      return rowOverlaps;
    });
  });

  expect(overlaps).toEqual([]);
}

async function assertNoPresentationValueCardOverlap(page: Page) {
  const overlaps = await page
    .locator(".executive-slide .presentation-lane-track")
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

async function assertTimelineDragPans(page: Page) {
  const shell = page.locator(".timeline-shell").first();
  await shell.evaluate((element) => {
    element.scrollTop = 0;
  });
  const metrics = await shell.evaluate((element) => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));

  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 40);
  const beforeStart = await page
    .locator('input[name="startDate"]')
    .inputValue();
  const beforeEnd = await page.locator('input[name="endDate"]').inputValue();

  const box = await shell.boundingBox();
  expect(box).toBeTruthy();
  if (!box) {
    return;
  }

  const startX = box.x + box.width - 90;
  const startY = box.y + Math.min(92, box.height - 20);
  await shell.dispatchEvent("pointerdown", {
    button: 0,
    buttons: 1,
    clientX: startX,
    clientY: startY,
    isPrimary: true,
    pointerId: 99,
    pointerType: "mouse",
  });
  await shell.dispatchEvent("pointermove", {
    buttons: 1,
    clientX: startX - 260,
    clientY: startY - 210,
    isPrimary: true,
    pointerId: 99,
    pointerType: "mouse",
  });
  await expect(shell).toHaveClass(/is-dragging/);
  await shell.dispatchEvent("pointerup", {
    button: 0,
    buttons: 0,
    clientX: startX - 260,
    clientY: startY - 210,
    isPrimary: true,
    pointerId: 99,
    pointerType: "mouse",
  });

  const afterDrag = await shell.evaluate((element) => ({
    top: element.scrollTop,
  }));
  expect(afterDrag.top).toBeGreaterThan(40);
  const afterStart = await page.locator('input[name="startDate"]').inputValue();
  const afterEnd = await page.locator('input[name="endDate"]').inputValue();
  expect(`${afterStart}|${afterEnd}`).not.toBe(`${beforeStart}|${beforeEnd}`);

  await shell.evaluate((element) => {
    element.scrollTop = 0;
  });
}
