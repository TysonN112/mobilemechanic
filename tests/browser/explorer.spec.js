import { test, expect } from "@playwright/test";

async function recordCamera(page) {
  await page.evaluate(async () => {
    const { PerspectiveCamera } = await import("/vendor/three/three.module.js");
    const original = PerspectiveCamera.prototype.lookAt;
    window.cameraFrames = [];
    PerspectiveCamera.prototype.lookAt = function (target, ...rest) {
      if (this.fov === 37 && target?.isVector3)
        window.cameraFrames.push({
          position: this.position.toArray(),
          target: target.toArray(),
        });
      return original.call(this, target, ...rest);
    };
  });
}
async function waitForSettle(page) {
  // Damped movement stops requesting frames once its tolerance is reached.
  await expect
    .poll(
      async () => {
        const count = await page.evaluate(() => window.cameraFrames.length);
        await page.waitForTimeout(180);
        return (
          count > 0 &&
          count === (await page.evaluate(() => window.cameraFrames.length))
        );
      },
      { timeout: 8000 },
    )
    .toBe(true);
}

test("uploaded MDX focuses smoothly on a part, permits orbiting, and resets", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#model")).toHaveAttribute(
    "data-model-state",
    "uploaded",
  );
  await recordCamera(page);
  await page
    .getByRole("button", { name: "Brake pads & rotors Brakes system" })
    .click();
  await expect(page.locator("#part-focus")).toContainText("Front wheel hidden");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await waitForSettle(page);
  const frames = await page.evaluate(() => window.cameraFrames);
  expect(frames.length).toBeGreaterThan(8);
  const last = frames.at(-1);
  const distance = Math.hypot(
    ...last.position.map((v, i) => v - last.target[i]),
  );
  expect(distance).toBeCloseTo(2.2, 1);
  expect(last.target[0]).toBeCloseTo(1.357, 2);
  expect(last.target[1]).toBeCloseTo(0.352, 2);
  expect(last.target[2]).toBeCloseTo(0.764, 2);
  expect(
    Math.hypot(...frames[0].position.map((v, i) => v - last.position[i])),
  ).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  await waitForSettle(page);
  const reset = await page.evaluate(() => window.cameraFrames.at(-1));
  expect(reset.target).toEqual([0, 0.8, 0]);
  expect(
    Math.hypot(...reset.position.map((v, i) => v - reset.target[i])),
  ).toBeCloseTo(6.9, 1);
  await expect(page.locator("#part-focus")).toBeHidden();
  const canvas = page.locator("#model canvas");
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 80,
    box.y + box.height / 2 + 15,
    { steps: 8 },
  );
  await page.mouse.up();
  await waitForSettle(page);
  expect(
    await page.evaluate(() => window.cameraFrames.at(-1).position),
  ).not.toEqual(reset.position);
  await expect(page.locator("#part-focus")).toBeHidden();
  expect(errors).toEqual([]);
});

test("reduced motion snaps to the part, and canvas hotspots remain selectable on mobile", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#model")).toHaveAttribute(
    "data-model-state",
    "uploaded",
  );
  await recordCamera(page);
  await page.getByRole("button", { name: "Battery Electrical system" }).click();
  await page.waitForTimeout(200);
  const frames = await page.evaluate(() => window.cameraFrames);
  expect(frames.length).toBeLessThanOrEqual(2);
  expect(frames.at(-1).target).toEqual([1.3, 1.2, -0.55]);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // The focused marker is centered on the camera target; tapping it keeps the part selected.
  await page.locator("#model canvas").click();
  await expect(page.locator("#part-focus")).toContainText("Battery");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("missing model falls back to the schematic and part navigation still works", async ({
  page,
}) => {
  await page.route("**/models/acura-mdx.glb", (route) =>
    route.fulfill({ status: 404, body: "Not found" }),
  );
  await page.goto("/");
  await expect(page.locator("#model")).toHaveAttribute(
    "data-model-state",
    "placeholder",
  );
  await expect(page.locator(".model-label")).toContainText(
    "Schematic fallback",
  );
  await page.getByRole("button", { name: "Battery Electrical system" }).click();
  await expect(page.locator("#part-focus")).toContainText("Battery");
});
