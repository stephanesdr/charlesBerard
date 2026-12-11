import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

test.describe("public documents mount", () => {
  test("home, about and a project page render without a Next error", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop only");
    await expectHealthy(page, "/");
    await expect(page.locator("[data-project-block]").first()).toBeVisible();

    await expectHealthy(page, "/about");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "CHARLES",
    );

    const sitemap = await page.request.get("/sitemap.xml");
    expect(sitemap.ok()).toBeTruthy();
    const xml = await sitemap.text();
    const match = xml.match(/\/projets\/[^<\s"]+/);
    expect(match, "sitemap lists a project URL").not.toBeNull();

    await expectHealthy(page, match![0]);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

async function expectHealthy(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.ok(), `${path} responds`).toBeTruthy();
  await expect(page.getByText("Application error")).toHaveCount(0);
  await expect(page.getByText("Unhandled Runtime Error")).toHaveCount(0);
  const portal = page.locator("nextjs-portal");
  if ((await portal.count()) > 0) {
    await expect(portal).not.toContainText("Application error");
  }
}
