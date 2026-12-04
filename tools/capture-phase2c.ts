import { mkdir, rm } from "node:fs/promises";
import { chromium } from "@playwright/test";

const root = "evidence/phase2c/after";
await mkdir(`${root}/video`, { recursive: true });
const browser = await chromium.launch();

async function ready(page: Awaited<ReturnType<typeof browser.newPage>>) {
  await page.goto("http://127.0.0.1:4173");
  await page.locator(".result-summary").waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
}

const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
await ready(page);
await page.screenshot({ path: `${root}/desktop-1440.png` });
await page.locator(".editor-panel").screenshot({ path: `${root}/editor.png` });
await page.locator(".results-panel").screenshot({ path: `${root}/results.png` });
await page.locator(".inspector-panel").screenshot({ path: `${root}/inspector.png` });
await page.getByRole("button", { name: "Pembantu VELA" }).click();
const assistant = page.getByRole("tabpanel", { name: "Pembantu VELA akan datang" });
await assistant.waitFor({ state: "visible" });
await page.waitForTimeout(250);
await page.screenshot({ path: `${root}/assistant-glass.png` });
await assistant.screenshot({ path: `${root}/assistant-panel-glass.png` });
await assistant.getByLabel("Kesan kaca").uncheck();
await page.waitForTimeout(120);
await page.screenshot({ path: `${root}/assistant-solid.png` });
await assistant.screenshot({ path: `${root}/assistant-panel-solid.png` });
await assistant.getByLabel("Kesan kaca").check();
await page.keyboard.press("Control+k");
await page.getByRole("dialog").waitFor({ state: "visible" });
await page.waitForTimeout(120);
await page.screenshot({ path: `${root}/command-palette.png` });
await page.close();

for (const width of [768, 1099, 1100, 1920]) {
  const responsive = await browser.newPage({ viewport: { width, height: 960 } });
  await ready(responsive);
  await responsive.screenshot({
    path: `${root}/workspace-${width}.png`,
    fullPage: width < 1100,
  });
  if (width === 768) {
    await responsive.locator(".inspector-panel").scrollIntoViewIfNeeded();
    await responsive.locator(".inspector-content").evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await responsive.locator(".inspector-panel").screenshot({
      path: `${root}/tablet-inspector-replay.png`,
    });
  }
  await responsive.close();
}

for (const width of [360, 390]) {
  const mobile = await browser.newPage({
    viewport: { width, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await ready(mobile);
  await mobile.screenshot({ path: `${root}/mobile-${width}.png` });
  await mobile.getByRole("navigation", { name: "Panel studio" })
    .getByRole("button", { name: "Hasil" }).click();
  await mobile.waitForTimeout(100);
  await mobile.screenshot({ path: `${root}/mobile-results-${width}.png` });
  await mobile.getByRole("navigation", { name: "Panel studio" })
    .getByRole("button", { name: "Pembantu" }).click();
  await mobile.waitForTimeout(100);
  await mobile.screenshot({ path: `${root}/mobile-assistant-${width}.png` });
  await mobile.close();
}

const videoContext = await browser.newContext({
  viewport: { width: 1440, height: 960 },
  recordVideo: { dir: `${root}/video`, size: { width: 1440, height: 960 } },
});
const videoPage = await videoContext.newPage();
await ready(videoPage);
await videoPage.getByRole("button", { name: "Pembantu VELA" }).click();
const videoAssistant = videoPage.getByRole("tabpanel", {
  name: "Pembantu VELA akan datang",
});
await videoAssistant.waitFor({ state: "visible" });
const bounds = await videoAssistant.boundingBox();
if (!bounds) throw new Error("The Assistant dock is not visible for recording.");
const point = (x: number, y: number) => ({ x: bounds.x + x, y: bounds.y + y });
const firstPoint = point(24, 90);
await videoPage.mouse.move(firstPoint.x, firstPoint.y);
await videoPage.waitForTimeout(450);
const secondPoint = point(bounds.width * 0.78, bounds.height * 0.55);
await videoPage.mouse.move(secondPoint.x, secondPoint.y, { steps: 18 });
await videoPage.waitForTimeout(650);
await videoAssistant.getByLabel("Kesan kaca").uncheck();
await videoPage.waitForTimeout(500);
await videoAssistant.getByLabel("Kesan kaca").check();
await videoPage.waitForTimeout(500);
await videoPage.getByRole("tab", { name: "Pemeriksa" }).click();
await videoPage.waitForTimeout(350);
await videoPage.getByRole("tab", { name: /Pembantu AI/ }).click();
await videoPage.waitForTimeout(650);
const video = videoPage.video();
await videoPage.close();
if (!video) throw new Error("Playwright did not create a video artifact.");
await video.saveAs(`${root}/video/parallax-glass-dock.webm`);
await rm(await video.path(), { force: true });
await videoContext.close();
await browser.close();
