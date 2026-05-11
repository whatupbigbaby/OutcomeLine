import { expect, test, type Page } from "@playwright/test";

test.describe("Login visual smoke", () => {
  test("keeps the OutcomeLine login first impression screenshot-safe", async ({
    page,
  }) => {
    const externalImageRequests = trackExternalImageRequests(page);

    await openLogin(page);

    const loginShell = page.locator(".login-shell");
    await expect(loginShell).toBeVisible();
    await expect(page.locator(".header-brand")).toContainText("OutcomeLine");
    await expect(page.locator(".brand-mark")).toHaveAttribute(
      "src",
      "assets/branding/OutcomeLineLogo.png",
    );
    await expect(page.locator(".brand-mark")).toHaveAttribute("alt", "OutcomeLine");
    await expect(loginShell).toContainText(
      "Connect roadmap work to business value delivered over time.",
    );
    await expect(loginShell).not.toContainText("ValueTrak");
    await expect(loginShell).not.toContainText("Incremental Value Tracker");
    await expect(loginShell).not.toContainText(/\bIV\b/);
    await expect(page.locator(".login-form")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open demo workspace" }),
    ).toBeVisible();
    await expect(page.locator(".login-shell img")).toHaveCount(1);
    await expectNoPageHorizontalOverflow(page);
    await expectNoRemoteLoginVisualUrls(page);
    expect(
      externalImageRequests,
      "login should not request external hero images",
    ).toEqual([]);

    await expect(page).toHaveScreenshot("login-default.png", {
      fullPage: false,
    });
  });

  test("keeps the mobile login form readable without horizontal overflow", async ({
    page,
  }) => {
    const externalImageRequests = trackExternalImageRequests(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await openLogin(page);

    await expect(page.locator(".header-brand")).toContainText("OutcomeLine");
    await expect(page.locator(".login-caption")).toContainText(
      "Connect roadmap work to business value delivered over time.",
    );
    await expect(page.locator(".login-shell")).not.toContainText(
      "Incremental Value Tracker",
    );
    await expect(page.locator(".login-shell")).not.toContainText("ValueTrak");
    await expect(page.locator(".login-shell")).not.toContainText(/\bIV\b/);
    await expect(page.locator(".login-form")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open demo workspace" }),
    ).toBeVisible();
    await expectNoPageHorizontalOverflow(page);
    await expectNoRemoteLoginVisualUrls(page);
    expect(
      externalImageRequests,
      "mobile login should not request external hero images",
    ).toEqual([]);
  });
});

async function openLogin(page: Page) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".login-shell")).toBeVisible();
  await disableAnimations(page);
}

function trackExternalImageRequests(page: Page) {
  const externalImageRequests: string[] = [];

  page.on("request", (request) => {
    if (request.resourceType() !== "image") {
      return;
    }

    const requestUrl = new URL(request.url());
    if (!["127.0.0.1", "localhost"].includes(requestUrl.hostname)) {
      externalImageRequests.push(request.url());
    }
  });

  return externalImageRequests;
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

async function expectNoRemoteLoginVisualUrls(page: Page) {
  const matches = await page.evaluate(() => {
    const remoteUrlPattern = /\bhttps?:\/\/[^"')\s]+/i;
    const findings: string[] = [];
    const visualAttributes = ["src", "srcset", "poster", "style"];

    document.querySelectorAll(".login-shell, .login-shell *").forEach((element) => {
      for (const attribute of visualAttributes) {
        const value = element.getAttribute(attribute);
        if (value && remoteUrlPattern.test(value)) {
          findings.push(`${element.tagName.toLowerCase()}[${attribute}]="${value}"`);
        }
      }
    });

    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }

      for (const rule of Array.from(rules)) {
        const cssText = rule.cssText;
        if (
          /\.(?:login|hero|brand|form|caption|visual)/i.test(cssText) &&
          remoteUrlPattern.test(cssText)
        ) {
          findings.push(cssText);
        }
      }
    }

    return findings;
  });

  expect(matches, "login visual CSS/DOM should not reference remote asset URLs").toEqual([]);
}
