import { expect, test, type Locator, type Page } from "@playwright/test";

test.describe("Initiative Catalog visual surface", () => {
  test("keeps the default executive scan screenshot-safe", async ({ page }) => {
    await openCatalog(page, "/initiatives");

    await expect(
      page.getByRole("heading", { name: "Initiatives by Program" }),
    ).toBeVisible();
    await expect(page.getByLabel("Advanced initiative filters")).toHaveCount(0);

    const briefingQueue = page.getByRole("group", {
      name: "Executive briefing queue detail",
    });
    await expect(briefingQueue).toContainText("Board prep detail");
    await expect(briefingQueue).toContainText("Open for posture counts");

    await expect(page.getByLabel("Initiative catalog controls")).toContainText(
      "More filters",
    );
    await expect(page.getByLabel("Advanced initiative filters")).toHaveCount(0);

    const firstTile = page.getByTestId("initiative-tile").first();
    await expect(firstTile).toBeVisible();
    await expect(firstTile).toContainText("Parent Program");
    await expect(firstTile).toContainText("Recent Value Items");
    await expect(firstTile).toContainText("Upcoming Value Items");
    await expect(firstTile).toContainText("Primary KPI / Metric");
    await expect(firstTile).toContainText("Executive status");
    await expectNoElementHorizontalOverflow(
      page.getByTestId("initiative-catalog"),
      "default initiative catalog",
    );
    await expect(page).toHaveScreenshot("initiative-catalog-default.png", {
      fullPage: false,
    });
  });

  test("keeps dense compact catalog data readable", async ({ page }) => {
    await openCatalog(
      page,
      "/initiatives?density=compact&group=readiness&sort=attentionPriority",
    );

    await expect(page.getByTestId("initiative-catalog")).toHaveClass(
      /compact-density/,
    );
    await expect(page.getByLabel("Advanced initiative filters")).toHaveCount(0);

    const tiles = page.getByTestId("initiative-tile");
    await expect(tiles.first()).toBeVisible();
    expect(await tiles.count()).toBeGreaterThanOrEqual(8);
    await expect(page.getByLabel("Grouped initiative tiles")).toContainText(
      "upcoming Value Items",
    );
    await expect(page.getByLabel("Grouped initiative tiles")).toContainText(
      "need a decision",
    );
    await expect(page.getByLabel("Initiative catalog controls")).toContainText(
      "More filters",
    );
    await expectNoElementHorizontalOverflow(
      page.getByTestId("initiative-catalog"),
      "dense initiative catalog",
    );
    await expect(page).toHaveScreenshot(
      "initiative-catalog-dense-compact.png",
      {
        fullPage: false,
      },
    );
  });

  test("keeps no-results guidance screenshot-safe", async ({ page }) => {
    await openCatalog(page, "/initiatives?search=__visual_no_match__");

    const emptyState = page.getByTestId("initiative-empty-state");
    await expect(emptyState).toBeVisible();
    await expect(emptyState).toContainText(
      "No initiative value stories match this view.",
    );
    await expect(emptyState).toContainText("Clear search or filters");
    await expect(page.getByTestId("initiative-tile")).toHaveCount(0);
    await expect(page.getByLabel("Initiative catalog controls")).toContainText(
      "More filters",
    );
    await expectNoElementHorizontalOverflow(
      page.getByTestId("initiative-catalog"),
      "empty initiative catalog",
    );
    await expect(page).toHaveScreenshot("initiative-catalog-empty.png", {
      fullPage: false,
    });
  });

  test("keeps mobile scan hierarchy and avoids horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 860 });
    await openCatalog(page, "/initiatives");

    await expect(
      page.getByRole("heading", { name: "Initiatives by Program" }),
    ).toBeVisible();
    await expect(page.getByLabel("Initiative catalog controls")).toBeVisible();
    await expect(
      page.getByRole("group", { name: "Executive briefing queue detail" }),
    ).toContainText("Board prep detail");
    await expect(page.getByTestId("initiative-tile").first()).toBeVisible();
    await expectNoPageHorizontalOverflow(page);
    await expect(page).toHaveScreenshot("initiative-catalog-mobile.png", {
      fullPage: false,
    });
  });

  test("keeps the contributor value workbench screenshot-safe", async ({
    page,
  }) => {
    await openCatalog(page, "/initiatives");

    const firstTile = page.getByTestId("initiative-tile").first();
    await expect(firstTile).toBeVisible();
    await firstTile.getByRole("button", { name: "View value brief" }).click();

    const workbench = page.getByTestId("initiative-workbench");
    await expect(workbench).toBeVisible();
    const overview = workbench.locator("#initiative-executive-brief");
    await expect(overview).toContainText("Business outcome");
    await expect(overview).toContainText("Why it matters");
    await expect(overview).toContainText("Timeline dates");
    await expect(overview).toContainText("Recent Value Items");
    await expect(overview).toContainText("Upcoming Value Items");
    await expect(overview).toContainText("KPI / Metric influenced");
    await expect(workbench).toContainText("Leadership attention");
    await expect(
      workbench.getByLabel("Initiative advanced detail tabs"),
    ).toContainText("Overview");
    await expect(
      workbench.getByLabel("Initiative advanced detail tabs"),
    ).toContainText("Value items");
    await expect(
      workbench.getByLabel("Initiative advanced detail tabs"),
    ).toContainText("Briefing support");
    await expect(
      workbench.getByLabel("Initiative advanced detail tabs"),
    ).toContainText("Edit details");
    await expect(workbench).toContainText("Edit Initiative");
    await expect(workbench).toContainText("Add Value Item");
    await expect(workbench).toContainText("Link KPI / Metric");
    await expectNoElementHorizontalOverflow(
      workbench,
      "initiative workbench drawer",
    );
    await expect(page).toHaveScreenshot("initiative-catalog-workbench.png", {
      fullPage: false,
    });
  });
});

async function openCatalog(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("initiative-catalog")).toBeVisible();
  await disableAnimations(page);
}

async function disableAnimations(page: Page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
        scroll-behavior: auto !important;
      }
    `,
  });
}

async function expectNoPageHorizontalOverflow(page: Page) {
  const horizontalOverflow = await page.evaluate(
    () =>
      Math.max(
        document.documentElement.scrollWidth,
        document.body.scrollWidth,
      ) - document.documentElement.clientWidth,
  );
  expect(horizontalOverflow).toBeLessThanOrEqual(2);
}

async function expectNoElementHorizontalOverflow(
  locator: Locator,
  surfaceName: string,
) {
  const horizontalOverflow = await locator.evaluate(
    (element) => element.scrollWidth - element.clientWidth,
  );
  expect(
    horizontalOverflow,
    `${surfaceName} should not create internal horizontal overflow`,
  ).toBeLessThanOrEqual(2);
}
