import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("dock assistant is clearly unavailable, glass can be disabled and reduced motion stays still", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Pembantu VELA" });
  await trigger.click();
  const panel = page.getByRole("tabpanel", {
    name: "Pembantu VELA akan datang",
  });
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("Fasa 3");
  await expect(panel).toContainText("Tiada inferens atau jawapan AI");
  await expect(
    panel.getByRole("textbox", { name: /belum tersedia/i }),
  ).toBeDisabled();
  await expect(
    panel.getByRole("button", { name: "Hantar mesej kepada pembantu" }),
  ).toBeDisabled();
  await expect(panel).toContainText(
    "Maklumat ini belum dihantar kepada pembantu.",
  );
  await expect(page.getByRole("tab", { name: /Pembantu AI/ })).toBeFocused();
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
  await page.getByRole("tab", { name: "Pemeriksa" }).click();
  await expect(panel).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#vela-assistant")).toHaveAttribute("hidden", "");
});
test("assistant parallax stays within its dock and follows pointer position", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Pembantu VELA" }).click();
  const panel = page.getByRole("tabpanel", {
    name: "Pembantu VELA akan datang",
  });
  await panel.hover({ position: { x: 20, y: 90 } });
  const transform = await panel.evaluate(
    (element) => getComputedStyle(element, "::before").transform,
  );
  const secondaryDepth = await panel.evaluate(
    (element) => getComputedStyle(element, "::after").transform,
  );
  expect(transform).not.toBe("none");
  expect(secondaryDepth).not.toBe("none");
  const editor = await page.locator(".editor-panel").boundingBox();
  const results = await page.locator(".results-panel").boundingBox();
  await panel.hover({ position: { x: 320, y: 420 } });
  expect(await page.locator(".editor-panel").boundingBox()).toEqual(editor);
  expect(await page.locator(".results-panel").boundingBox()).toEqual(results);
});
test("assistant and inspector dock tabs support keyboard switching", async ({
  page,
}) => {
  await page.goto("/");
  const assistant = page.getByRole("tab", { name: /Pembantu AI/ });
  if ((page.viewportSize()?.width ?? 1440) < 768) {
    const navigation = page
      .getByRole("navigation", { name: "Panel studio" })
    const assistantButton = navigation.getByRole("button", { name: "Pembantu" });
    await assistantButton.focus();
    await page.keyboard.press("Enter");
    await expect(assistantButton).toHaveAttribute("aria-current", "page");
    const inspectorButton = navigation.getByRole("button", { name: "Pelan" });
    await inspectorButton.focus();
    await page.keyboard.press("Enter");
    await expect(inspectorButton).toHaveAttribute("aria-current", "page");
  } else {
    await page.getByRole("button", { name: "Pembantu VELA" }).click();
    await expect(assistant).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "Pemeriksa" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  }
});
test("assistant dock passes automated WCAG AA checks", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 1440) < 768)
    await page
      .getByRole("navigation", { name: "Panel studio" })
      .getByRole("button", { name: "Pembantu" })
      .click();
  else await page.getByRole("button", { name: "Pembantu VELA" }).click();
  if ((page.viewportSize()?.width ?? 1440) < 768) {
    await expect(
      page
        .getByRole("navigation", { name: "Panel studio" })
        .getByRole("button", { name: "Pembantu" }),
    ).toBeFocused();
  } else {
    await expect(page.getByRole("tab", { name: /Pembantu AI/ })).toBeFocused();
  }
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
for (const width of [360, 390, 768, 1099, 1100, 1440, 1920])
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
      await expect(page.locator(".run-button")).toHaveCSS("width", "128px");
      for (const name of [
        "Hasil",
        "Pelan",
        "Pokok",
        "Skema",
        "Pembantu",
        "Editor",
      ]) {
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
      const columns = await Promise.all(
        [".editor-panel", ".results-panel", ".inspector-panel"].map((selector) =>
          page.locator(selector).boundingBox(),
        ),
      );
      expect(columns.every((box) => box !== null)).toBe(true);
      expect(Math.max(...columns.map((box) => box!.x)) - Math.min(...columns.map((box) => box!.x))).toBeLessThan(1);
      expect(columns.every((box) => box!.width > width - 48)).toBe(true);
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
        page.getByRole("complementary", { name: "Panel sisi", exact: true }),
      ).toBeVisible();
      await page.locator(".inspector-panel").scrollIntoViewIfNeeded();
      await page.locator(".inspector-content").evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      const [lastNode, replay, inspectorContent] = await Promise.all(
        [".plan-node:last-child", ".replay-controls", ".inspector-content"].map(
          (selector) => page.locator(selector).boundingBox(),
        ),
      );
      expect(lastNode).not.toBeNull();
      expect(replay).not.toBeNull();
      expect(inspectorContent).not.toBeNull();
      expect(lastNode!.y + lastNode!.height).toBeLessThanOrEqual(replay!.y);
      expect(replay!.y + replay!.height).toBeLessThanOrEqual(
        inspectorContent!.y + inspectorContent!.height + 1,
      );
    } else {
      await expect(
        page.getByRole("complementary", { name: "Penjelajah skema" }),
      ).toBeVisible();
      await expect(
        page.getByRole("complementary", { name: "Panel sisi", exact: true }),
      ).toBeVisible();
    }
    if (width >= 1100) {
      const [tabs, tools, graph, replay] = await Promise.all(
        [
          ".result-tabs [role=tablist]",
          ".result-tools",
          ".plan-canvas",
          ".replay-controls",
        ].map((selector) => page.locator(selector).boundingBox()),
      );
      expect(tabs).not.toBeNull();
      expect(tools).not.toBeNull();
      const overlap =
        tabs!.x < tools!.x + tools!.width &&
        tabs!.x + tabs!.width > tools!.x &&
        tabs!.y < tools!.y + tools!.height &&
        tabs!.y + tabs!.height > tools!.y;
      expect(overlap).toBe(false);
      if (width < 1240) {
        expect(graph).not.toBeNull();
        expect(replay).not.toBeNull();
        expect(replay!.y).toBeGreaterThanOrEqual(
          graph!.y + graph!.height - 1,
        );
      }
    }
  });
test("mobile assistant navigation and controls remain touch sized", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Panel studio" })
    .getByRole("button", { name: "Pembantu" })
    .click();
  const navigation = page.getByRole("navigation", { name: "Panel studio" });
  await navigation.getByRole("button", { name: "Hasil" }).click();
  const tabBounds = await page.locator(".result-tabs [role=tablist]").boundingBox();
  const toolBounds = await page.locator(".result-tools").boundingBox();
  expect(tabBounds).not.toBeNull();
  expect(toolBounds).not.toBeNull();
  expect(tabBounds!.y + tabBounds!.height).toBeLessThanOrEqual(toolBounds!.y + 1);
  const summaryBounds = await page.locator(".result-summary").evaluate((element) => {
    const children = Array.from(element.children)
      .filter((child) => !child.classList.contains("result-time"))
      .map((child) => child.getBoundingClientRect());
    return Math.max(...children.map((rect) => rect.right));
  });
  const timeBounds = await page.locator(".result-time").boundingBox();
  expect(timeBounds).not.toBeNull();
  expect(summaryBounds).toBeLessThanOrEqual(timeBounds!.x + 1);
  const smallResultButtons = await page.locator("button:visible").evaluateAll((elements) =>
    elements
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width < 43.9 || rect.height < 43.9;
      })
      .map((element) => element.getAttribute("aria-label") ?? element.textContent),
  );
  expect(smallResultButtons).toEqual([]);
  await navigation.getByRole("button", { name: "Pembantu" }).click();
  await expect(navigation.getByRole("button", { name: "Pembantu" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.getByRole("tabpanel", { name: "Pembantu VELA akan datang" }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: /belum tersedia/i }),
  ).toBeInViewport();
  await page.getByRole("navigation", { name: "Panel studio" }).getByRole("button", { name: "Pelan" }).click();
  await expect(page.getByRole("tab", { name: "Pelan" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("navigation", { name: "Panel studio" }).getByRole("button", { name: "Pembantu" }).click();
  const labels = await page
    .locator(".assistant-controls label")
    .evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    );
  expect(labels.length).toBe(2);
  expect(labels.every((height) => height >= 44)).toBe(true);
});
test("mobile SQL line geometry stays stable while fonts load", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const measure = window as Window & { __velaShiftTotal?: number };
    measure.__velaShiftTotal = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceEntry[] & {
        hadRecentInput?: boolean;
        value?: number;
      }[]) {
        if (!entry.hadRecentInput)
          measure.__velaShiftTotal =
            (measure.__velaShiftTotal ?? 0) + (entry.value ?? 0);
      }
    }).observe({ type: "layout-shift", buffered: true } as PerformanceObserverInit);
  });
  await page.goto("/");
  await page.locator(".cm-scroller").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const geometry = await page.locator(".cm-scroller").evaluate((scroller) => {
    const lines = Array.from(scroller.querySelectorAll(".cm-gutterElement"))
      .map((line) => line.getBoundingClientRect())
      .filter((rect) => rect.height > 0)
      .slice(0, 6);
    return {
      lineHeight: getComputedStyle(scroller).lineHeight,
      contentTopPadding: getComputedStyle(
        scroller.querySelector(".cm-content")!,
      ).paddingTop,
      rowSteps: lines.slice(1).map((line, index) => line.top - lines[index].top),
    };
  });
  const cls = await page.evaluate(
    () => (window as Window & { __velaShiftTotal?: number }).__velaShiftTotal ?? 0,
  );
  expect(geometry.lineHeight).toBe("20px");
  expect(geometry.contentTopPadding).toBe("20px");
  expect(geometry.rowSteps.every((step) => Math.abs(step - 20) < 0.1)).toBe(true);
  expect(cls).toBeLessThan(0.005);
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
