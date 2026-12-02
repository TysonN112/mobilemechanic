import { test, expect } from "@playwright/test";

test("each sample Market listing has a local model and working viewer controls", async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/#market");
  await expect(page.locator(".listing-model-image")).toHaveCount(4);
  await expect(page.locator("#market-results canvas")).toHaveCount(0);
  for (const id of ["demo-pads", "demo-alternator", "demo-filter", "demo-lamp"]) {
    await page.locator(`button[data-listing="${id}"]`).click();
    const viewer = page.locator(".market-model");
    await expect(viewer).toHaveAttribute("data-model-state", "ready");
    const canvas = viewer.locator("canvas");
    const initial = await canvas.screenshot();
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    expect(initial.equals(await canvas.screenshot())).toBe(false);
    await page.getByRole("button", { name: "Reset view", exact: true }).click();
    await canvas.focus();
    await page.keyboard.press("ArrowRight");
    expect(initial.equals(await canvas.screenshot())).toBe(false);
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator(".model-reference")).toContainText("Generic 3D reference");
    await expect(page.locator(".model-credit a").first()).toHaveAttribute("href", /^https:/);
    await page.getByRole("button", { name: "Close dialog", exact: true }).click();
    await expect(page.locator(".market-model")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("Market model fits a phone and remains usable with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#market");
  await page.locator('button[data-listing="demo-filter"]').click();
  await expect(page.locator(".market-model")).toHaveAttribute("data-model-state", "ready");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole("button", { name: "Zoom out", exact: true })).toBeEnabled();
});

test("missing model and no WebGL retain a poster and listing details", async ({ page }) => {
  await page.route("**/models/parts/brake-pads.glb", route => route.abort());
  await page.goto("/#market");
  await page.locator('button[data-listing="demo-pads"]').click();
  await expect(page.locator(".market-model")).toHaveAttribute("data-model-state", "unavailable");
  await expect(page.locator(".model-poster")).toBeVisible();
  await expect(page.getByRole("heading", { name: "About this part", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return String(type).includes("webgl") ? null : original.call(this, type, ...args);
    };
  });
  await page.reload();
  await page.locator('button[data-listing="demo-lamp"]').click();
  await expect(page.locator(".market-model")).toHaveAttribute("data-model-state", "unavailable");
  await expect(page.locator(".model-poster")).toBeVisible();
  await expect(page.getByRole("heading", { name: "About this part", exact: true })).toBeVisible();
});
