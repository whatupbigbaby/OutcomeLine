import { expect, test, type Page } from "@playwright/test";

const apiUrl = (
  process.env.VALUE_TRAK_API_URL ?? "http://127.0.0.1:3000"
).replace(/\/$/, "");
const webUrl = (
  process.env.VALUE_TRAK_WEB_URL ?? "http://127.0.0.1:4200"
).replace(/\/$/, "");

test.describe("Outcome creation-flow suggestions", () => {
  test("value drawer offers optional suggested outcome mapping", async ({
    page,
  }) => {
    const programsResponse = await visualApiGet(page, "/api/v1/programs");
    const programsPayload = await programsResponse.json();
    const program =
      programsPayload.data.find((candidate: { name: string }) =>
        candidate.name.includes("Material Readiness"),
      ) ?? programsPayload.data[0];

    await page.goto(new URL(`/programs/${program.id}`, webUrl).toString());
    await expect(page.locator(".program-detail-workspace")).toBeVisible();

    await page.locator(".program-action-menu > summary").click();
    await page
      .locator(".program-action-menu-panel")
      .getByRole("button", { name: "Add proof point to program" })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Capture Incremental Value Item",
      }),
    ).toBeVisible();
    await expect(page.getByLabel("Suggested Value Story Link")).toContainText(
      "Business Outcome",
    );
    await expect(page.getByLabel("Suggested Value Story Link")).toContainText(
      "Operating Signal",
    );

    await page
      .locator('textarea[name="technicalInput"]')
      .fill(
        "Supplier shortage visibility shows material readiness before production start.",
      );
    await page.getByRole("button", { name: "Generate suggestions" }).click();
    await expect(page.locator(".suggestion-card").first()).toBeVisible();
    await expect(page.getByLabel("Suggested Value Story Link")).toContainText(
      "Schedule Adherence",
    );

    await page.getByRole("button", { name: "Accept Link" }).click();
    await expect(page.getByLabel("Suggested Value Story Link")).toContainText(
      "Current Value Story Link",
    );
    await expect(page.getByLabel("Suggested Value Story Link")).toContainText(
      "Value-story link accepted",
    );
    await expect(page.getByLabel("Suggested Value Story Link")).toContainText(
      /Contributing|Risk Reduction|Enabling/,
    );
  });
});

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
