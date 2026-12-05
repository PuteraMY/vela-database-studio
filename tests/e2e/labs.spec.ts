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

test("guided lab validation uses the result statement selected in Results", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".result-summary")).toHaveCount(1);

  await page
    .getByRole("navigation", { name: "Panel studio" })
    .getByRole("button", { name: "Editor", exact: true })
    .click();
  await page.getByRole("textbox", { name: "Editor SQL", exact: true }).fill(
    "SELECT nama FROM pelajar WHERE id <= 3 ORDER BY id; SELECT 'wrong' AS nama;",
  );
  await page.getByRole("button", { name: "Jalankan pertanyaan", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Jalankan pertanyaan", exact: true }),
  ).toBeEnabled();

  await page
    .getByRole("navigation", { name: "Panel studio" })
    .getByRole("button", { name: "Hasil", exact: true })
    .click();
  const resultPicker = page.getByRole("combobox", { name: "Pernyataan hasil" });
  await expect(resultPicker).toBeVisible();
  await resultPicker.selectOption("0");

  await page.getByRole("button", { name: /Cari arahan/ }).click();
  await page.getByRole("button", { name: "Makmal berpandu" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Semak hasil semasa" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Lulus — hasil anda tepat.");

  await page.keyboard.press("Escape");
  await resultPicker.selectOption("1");
  await page.getByRole("button", { name: /Cari arahan/ }).click();
  await page.getByRole("button", { name: "Makmal berpandu" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Semak hasil semasa" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(
    "Gagal — jalankan pertanyaan dan semak semula hasil.",
  );
});
