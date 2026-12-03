import { expect, test } from "@playwright/test";

test("manual plan selection hands control back to stepping and replay", async ({
  page,
}) => {
  await page.goto("/");
  const mobile = test.info().project.name === "mobile";
  if (mobile) {
    await page
      .getByRole("navigation", { name: "Panel studio" })
      .getByRole("button", { name: "Pelan", exact: true })
      .click();
  } else {
    await page.getByRole("tab", { name: "Pelan", exact: true }).click();
  }

  const nodes = page
    .getByRole("group", { name: /^Pelan pelaksanaan:/ })
    .getByRole("button");
  const selectLast = async (key: "Enter" | "Space") => {
    if (mobile) await nodes.last().locator("rect").first().tap();
    else await nodes.last().press(key);
  };
  const details = page.locator(".operator-detail");
  const step = page.getByRole("button", { name: "Langkah pelan" });
  const replay = page.getByRole("button", { name: "Main semula pelan" });

  await expect(nodes.last()).toBeVisible();
  const firstOperator = await nodes
    .first()
    .locator(".node-title")
    .textContent();
  if (!firstOperator) throw new Error("The plan has no named first operator.");
  await selectLast("Enter");
  await expect(details).toContainText("OPERATOR DIPILIH");
  await step.click();
  await expect(details).toContainText("RINGKASAN OPERATOR");
  await expect(details).toContainText(firstOperator);

  await selectLast("Space");
  await expect(details).toContainText("OPERATOR DIPILIH");
  await replay.click();
  await expect(details).toContainText("RINGKASAN OPERATOR");

  await selectLast("Enter");
  await expect(details).toContainText("OPERATOR DIPILIH");
  await expect(replay).toBeVisible();
});
