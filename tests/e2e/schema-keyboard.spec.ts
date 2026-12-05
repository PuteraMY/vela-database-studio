import { expect, test } from "@playwright/test";

test("schema tree supports directional and boundary keyboard navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const schema = page.getByRole("complementary", {
    name: "Penjelajah skema",
  });
  const summaries = schema.locator(
    ".schema-tables details:not([hidden]) > summary",
  );

  await expect(summaries).toHaveCount(4);
  await summaries.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(summaries.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(summaries.first()).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(summaries.first()).toBeFocused();

  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");
  await expect(summaries.last()).toBeFocused();
  await expect(summaries.last()).toBeFocused();

  await page.keyboard.press("Home");
  await expect(summaries.first()).toBeFocused();

  await page.keyboard.press("ArrowLeft");
  await expect(summaries.first().locator("..")).not.toHaveAttribute("open");

  await page.keyboard.press("ArrowRight");
  await expect(summaries.first().locator("..")).toHaveAttribute("open", "");
});
