import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("assistant preview is clearly planned, glass can be disabled and reduced motion stays still", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Pembantu VELA" });
  await trigger.click();
  const panel = page.getByRole("complementary", {
    name: "Pembantu VELA akan datang",
  });
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("Akan datang dalam Fasa 3");
  await expect(panel).toContainText("Tiada inferens atau jawapan automatik");
  await expect(
    page.getByRole("button", { name: "Tutup pembantu" }),
  ).toBeFocused();
  const runBounds = await page.locator(".run-button").boundingBox();
  const panelBounds = await panel.boundingBox();
  expect(runBounds).not.toBeNull();
  expect(panelBounds).not.toBeNull();
  expect(runBounds!.y + runBounds!.height).toBeLessThanOrEqual(panelBounds!.y);
  const editorBefore = await page.locator(".editor-panel").boundingBox();
  await panel.getByLabel("Kesan kaca").uncheck();
  await expect(panel).toHaveCSS("backdrop-filter", "none");
  const editorAfter = await page.locator(".editor-panel").boundingBox();
  expect(editorAfter).toEqual(editorBefore);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await panel.hover({ position: { x: 12, y: 70 } });
  await expect(panel).toHaveCSS("transition-duration", "0s");
  await page.getByRole("button", { name: "Tutup pembantu" }).click();
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.locator("#vela-assistant")).toHaveAttribute("inert", "");
});
test("assistant parallax stays within its dedicated panel and follows pointer position", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Pembantu VELA" }).click();
  const panel = page.getByRole("complementary", {
    name: "Pembantu VELA akan datang",
  });
  await panel.hover({ position: { x: 20, y: 90 } });
  const transform = await panel.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  expect(transform).not.toBe("none");
  const editor = await page.locator(".editor-panel").boundingBox();
  const results = await page.locator(".results-panel").boundingBox();
  await panel.hover({ position: { x: 320, y: 420 } });
  expect(await page.locator(".editor-panel").boundingBox()).toEqual(editor);
  expect(await page.locator(".results-panel").boundingBox()).toEqual(results);
});
test("assistant closes on Escape and returns keyboard focus", async ({
  page,
}) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Pembantu VELA" });
  await trigger.click();
  const panel = page.locator("#vela-assistant");
  await expect(
    page.getByRole("button", { name: "Tutup pembantu" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});
test("assistant overlay passes automated WCAG AA checks", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pembantu VELA" }).click();
  await expect(
    page.getByRole("button", { name: "Tutup pembantu" }),
  ).toBeFocused();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
});
for (const width of [360, 390, 768, 1099, 1100, 1440])
  test(`layout at ${width}px has no page overflow and reachable panels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator(".result-summary")).toHaveCount(1);
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(await overflow()).toBe(false);
    if (width < 768) {
      for (const name of ["Hasil", "Pelan", "Pokok", "Skema", "Editor"]) {
        await page
          .getByRole("navigation", { name: "Panel studio" })
          .getByRole("button", { name, exact: true })
          .click();
        expect(await overflow()).toBe(false);
      }
      const smallTargets = await page
        .locator("button:visible")
        .evaluateAll((elements) =>
          elements
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width < 43.9 || r.height < 43.9;
            })
            .map((e) => ({
              name: e.getAttribute("aria-label") ?? e.textContent,
              size: e.getBoundingClientRect().toJSON(),
            })),
        );
      expect(smallTargets).toEqual([]);
    } else if (width < 1100) {
      await page.getByRole("button", { name: "Buka skema" }).click();
      await expect(
        page.getByRole("complementary", { name: "Penjelajah skema" }),
      ).toBeVisible();
      const filter = page.getByRole("textbox", { name: "Cari jadual" });
      await expect(filter).toBeFocused();
      await filter.fill(" PENDAFTARAN ");
      await expect(
        page.getByRole("status", { name: "1 jadual sepadan" }),
      ).toBeVisible();
      await filter.press("Escape");
      await expect(
        page.getByRole("button", { name: "Buka skema" }),
      ).toBeFocused();
      await page.getByRole("button", { name: "Buka skema" }).click();
      await page
        .getByRole("button", { name: "Jana data", exact: true })
        .press("Tab");
      await expect(
        page.getByRole("button", { name: "Pertanyaan baharu", exact: true }),
      ).toBeFocused();
      await expect(
        page.getByRole("button", { name: "Buka skema" }),
      ).toHaveAttribute("aria-expanded", "false");
      await page.getByRole("button", { name: "Buka skema" }).click();
      await page.getByRole("button", { name: "Tutup skema" }).click();
      await expect(
        page.getByRole("complementary", { name: "Penjelajah skema" }),
      ).toBeHidden();
      await expect(
        page.getByRole("complementary", { name: "Pemeriksa", exact: true }),
      ).toBeVisible();
    } else {
      await expect(
        page.getByRole("complementary", { name: "Penjelajah skema" }),
      ).toBeVisible();
      await expect(
        page.getByRole("complementary", { name: "Pemeriksa", exact: true }),
      ).toBeVisible();
    }
  });
test("assistant controls keep 44px targets on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Pembantu VELA" }).click();
  const labels = await page
    .locator(".assistant-controls label")
    .evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    );
  expect(labels.length).toBe(2);
  expect(labels.every((height) => height >= 44)).toBe(true);
});
test("mobile swipe switches panels without page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".result-summary")).toHaveCount(1);
  const header = page.locator(".editor-caption");
  await header.evaluate((element) => {
    const start = new Touch({
      identifier: 1,
      target: element,
      clientX: 320,
      clientY: 190,
    });
    const end = new Touch({
      identifier: 1,
      target: element,
      clientX: 80,
      clientY: 195,
    });
    element.dispatchEvent(
      new TouchEvent("touchstart", { bubbles: true, touches: [start] }),
    );
    element.dispatchEvent(
      new TouchEvent("touchend", { bubbles: true, changedTouches: [end] }),
    );
  });
  await expect(
    page.getByRole("button", { name: "Hasil", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("table")).toBeVisible();
});
test("reduced motion disables plan animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  await expect(page.locator(".result-summary")).toHaveCount(1);
  await page.getByRole("button", { name: "Main semula pelan" }).click();
  await expect
    .poll(() =>
      page
        .locator(".flow-line")
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
    )
    .toBe("none");
});
