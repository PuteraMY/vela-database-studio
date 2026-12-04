import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const directory = "evidence/phase3";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    recordVideo: { dir: "artifacts", size: { width: 1440, height: 960 } },
  });
  const page = await context.newPage();
  const panel = page.locator("#vela-assistant");
  await page.goto("http://127.0.0.1:4317");
  await page
    .getByRole("button", { name: "Pembantu VELA", exact: true })
    .click();
  await page.getByText("Semak sambungan", { exact: true }).click();
  await expect(page.locator("#ai-message")).toBeEnabled();
  const shot = (name: string) =>
    page.screenshot({
      path: directory + "/" + name + ".png",
      animations: "disabled",
    });
  const settings = panel.getByLabel("Kesan kaca");
  const contextFields = panel
    .locator("summary")
    .filter({ hasText: "Konteks dikongsi" });
  await contextFields.click();
  await panel.getByLabel("Skema", { exact: true }).check();
  await contextFields.click();
  const send = panel.getByRole("button", {
    name: /Hantar mesej kepada pembantu/,
  });
  await page
    .locator("#ai-message")
    .fill("Bina SQL untuk menyenaraikan dua nama pelajar pertama mengikut id.");
  await send.click();
  await shot("schema-consent");
  await send.click();
  await page.waitForFunction(
    () =>
      !!document.querySelector(".ai-thread article p:nth-of-type(2)")
        ?.textContent?.length,
  );
  await shot("streaming");
  await expect(
    panel.getByText("Jawapan selesai.", { exact: true }),
  ).toBeVisible({ timeout: 100000 });
  await panel.getByRole("button", { name: "Semak SQL" }).click();
  await expect(panel.getByText(/Lulus semakan enjin/)).toBeVisible();
  await panel.evaluate((el) => el.scrollTo(0, 0));
  await shot("desktop-review-glass");
  const box = (await panel.boundingBox())!;
  for (const [x, y] of [
    [0.1, 0.2],
    [0.8, 0.18],
    [0.82, 0.82],
    [0.2, 0.72],
    [0.48, 0.35],
  ]) {
    await page.mouse.move(box.x + x * box.width, box.y + y * box.height, {
      steps: 18,
    });
  }
  await settings.uncheck();
  await panel.evaluate((el) => el.scrollTo(0, 0));
  await shot("desktop-review-solid");
  await settings.check();
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("navigation", { name: "Panel studio" })
    .getByRole("button", { name: "Pembantu" })
    .click();
  await panel.evaluate((el) => el.scrollTo(0, 0));
  await expect(
    page
      .getByRole("navigation", { name: "Panel studio" })
      .getByRole("button", { name: "Pembantu" }),
  ).toHaveAttribute("aria-current", "page");
  await shot("mobile-conversation");
  await page.locator("#ai-message").focus();
  await shot("mobile-composer");
  await page.setViewportSize({ width: 1440, height: 960 });
  await contextFields.click();
  await panel.getByLabel("Skema", { exact: true }).uncheck();
  await panel.getByLabel("Pelan terpilih", { exact: true }).check();
  await panel.getByLabel("SQL editor", { exact: true }).check();
  await contextFields.click();
  await page
    .locator("#ai-message")
    .fill(
      "Terangkan satu operator daripada pelan ini dan bilangan baris keluarannya. Jawab ringkas.",
    );
  await send.click();
  await send.click();
  await expect(
    panel.getByText("Jawapan selesai.", { exact: true }),
  ).toBeVisible({ timeout: 100000 });
  await panel.locator("article").last().scrollIntoViewIfNeeded();
  await shot("execution-plan");
  const video = page.video();
  await context.close();
  await video?.saveAs(directory + "/live-session.webm");

  // Capture a real connection failure by disconnecting the browser from the running gateway.
  const offline = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });
  await offline.goto("http://127.0.0.1:4317");
  await offline
    .getByRole("button", { name: "Pembantu VELA", exact: true })
    .click();
  await offline.context().setOffline(true);
  await offline.getByText("Semak sambungan", { exact: true }).click();
  await expect(offline.getByText(/Sambungan gagal/)).toBeVisible();
  await offline.screenshot({ path: directory + "/offline-recovery.png" });
  await offline.context().setOffline(false);
  await offline.getByText("Semak sambungan", { exact: true }).click();
  await expect(offline.locator("#ai-message")).toBeEnabled();
} finally {
  await browser.close();
}
