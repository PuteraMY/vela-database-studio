import { test, expect } from "@playwright/test";

test("guided labs expose the currently selected lesson to assistive technology", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Cari arahan/ }).click();
  await page.getByRole("button", { name: "Makmal berpandu" }).click();

  const dialog = page.getByRole("dialog");
  const first = dialog.getByRole("button", { name: /Kenali data anda/ });
  const second = dialog.getByRole("button", { name: /Hubungkan dua jadual/ });

  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(second).toHaveAttribute("aria-pressed", "false");

  await second.click();

  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(dialog.getByRole("heading", { name: "Hubungkan dua jadual" })).toBeVisible();
});
