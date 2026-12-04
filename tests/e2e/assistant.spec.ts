import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("consent, streamed review, insertion and recoverable provider errors", async ({
  page,
}) => {
  await page.route("**/api/assistant/status", (r) =>
    r.fulfill({ json: { ready: true } }),
  );
  let calls = 0;
  await page.route("**/api/assistant/chat", async (r) => {
    expect(r.request().postDataJSON().context).toEqual({});
    calls++;
    if (calls === 1) return r.fulfill({ status: 429 });
    return r.fulfill({
      contentType: "application/x-ndjson",
      body:
        JSON.stringify({ text: "```sql\nSELECT 42 AS jawapan;\n```" }) +
        '\n{"done":true,"tokens":12}\n',
    });
  });
  await page.goto("/");
  if (page.viewportSize()!.width < 768)
    await page
      .getByRole("navigation")
      .getByRole("button", { name: "Pembantu" })
      .click();
  else
    await page
      .getByRole("button", { name: "Pembantu VELA", exact: true })
      .click();
  await page.getByText("Semak sambungan", { exact: true }).click();
  const message = page.locator("#ai-message");
  await message.fill("Generate a constant");
  const send = page.getByRole("button", {
    name: "Hantar mesej kepada pembantu",
  });
  await send.click();
  expect(calls).toBe(0);
  await send.click();
  await expect(page.getByText(/Had permintaan dicapai/)).toBeVisible();
  await page.getByText("Cuba semula", { exact: true }).click();
  await send.click();
  await send.click();
  await expect(page.getByText("12 token")).toBeVisible();
  await page.getByText("Semak SQL", { exact: true }).click();
  await expect(page.getByText(/Lulus semakan enjin/)).toBeVisible();
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Masukkan ke editor").click();
  await expect(
    page.getByRole("textbox", { name: "Editor SQL", exact: true }),
  ).toContainText("SELECT 42");
  await expect(page.locator(".result-summary")).toContainText("8 baris");
});

test("a mutation requires review, insertion approval and separate execution approval", async ({
  page,
}) => {
  await page.route("**/api/assistant/status", (r) =>
    r.fulfill({ json: { ready: true } }),
  );
  await page.route("**/api/assistant/chat", (r) =>
    r.fulfill({
      contentType: "application/x-ndjson",
      body:
        JSON.stringify({
          text: '{"sql":"DELETE FROM pelajar WHERE id = 999999;"}',
        }) + '\n{"done":true}\n',
    }),
  );
  await page.goto("/");
  await expect(page.locator(".result-summary")).toContainText("8 baris");
  if (page.viewportSize()!.width < 768) {
    await page
      .getByRole("navigation", { name: "Panel studio" })
      .getByRole("button", { name: "Pembantu" })
      .click();
  } else {
    await page
      .getByRole("button", { name: "Pembantu VELA", exact: true })
      .click();
  }
  await page.getByText("Semak sambungan", { exact: true }).click();
  await page.locator("#ai-message").fill("Padam rekod untuk id berkenaan.");
  const send = page.getByRole("button", {
    name: /Hantar mesej kepada pembantu/,
  });
  await send.click();
  await send.click();
  await page.getByRole("button", { name: "Semak SQL" }).click();
  await expect(page.getByText(/Mengubah data atau skema/)).toBeVisible();
  const insert = page.getByRole("button", { name: "Masukkan ke editor" });
  page.once("dialog", (dialog) => dialog.dismiss());
  await insert.click();
  await expect(insert).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await insert.click();
  await expect(
    page.getByRole("textbox", { name: "Editor SQL", exact: true }),
  ).toContainText("DELETE FROM pelajar");
  const execution = page.waitForEvent("dialog");
  const run = page
    .getByRole("button", { name: "Jalankan pertanyaan", exact: true })
    .click();
  const dialog = await execution;
  expect(dialog.message()).toContain("mengubah data");
  await dialog.dismiss();
  await run;
  await expect(page.locator(".result-summary")).toContainText("8 baris");
});
