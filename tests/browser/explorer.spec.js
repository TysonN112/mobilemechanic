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

test("door click opens the door, glides inside, supports looking around, and closes on exit", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#model")).toHaveAttribute(
    "data-model-state",
    "uploaded",
  );
  await page.evaluate(async () => {
    const { Group, PerspectiveCamera, Vector3 } =
      await import("/vendor/three/three.module.js");
    const groupUpdate = Group.prototype.updateMatrixWorld;
    Group.prototype.updateMatrixWorld = function (...args) {
      const result = groupUpdate.apply(this, args);
      if (this.name === "FrontPassengerDoor") window.tourDoor = this;
      return result;
    };
    const cameraUpdate = PerspectiveCamera.prototype.updateMatrixWorld;
    window.tourFrames = [];
    PerspectiveCamera.prototype.updateMatrixWorld = function (...args) {
      const result = cameraUpdate.apply(this, args);
      const door = window.tourDoor;
      if (door && !window.recordingTour) {
        window.recordingTour = true;
        const point = door.localToWorld(new Vector3(-8, 15, -55)).project(this);
        window.doorPoint = { x: point.x, y: point.y };
        window.tourFrames.push({
          angle: door.rotation.y,
          eye: this.position.toArray(),
          direction: this.getWorldDirection(new Vector3()).toArray(),
          fov: this.fov,
        });
        window.recordingTour = false;
      }
      return result;
    };
  });
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.tourFrames.length))
    .toBeGreaterThan(0);
  const point = await page.evaluate(() => window.doorPoint);
  const canvas = page.locator("#model canvas");
  const box = await canvas.boundingBox();
  await canvas.click({
    position: {
      x: ((point.x + 1) * box.width) / 2,
      y: ((1 - point.y) * box.height) / 2,
    },
  });
  await expect(page.locator("#model")).toHaveAttribute("data-view", "entering");
  await expect(page.locator("#model")).toHaveAttribute(
    "data-view",
    "interior",
    { timeout: 10000 },
  );
  const frames = await page.evaluate(() => window.tourFrames);
  expect(
    frames.filter((f) => f.angle > 0.05 && f.angle < 1.1).length,
  ).toBeGreaterThan(2);
  expect(frames.at(-1).angle).toBeCloseTo(1.18);
  [0.27, 1.24, 0.42].forEach((value, i) =>
    expect(frames.at(-1).eye[i]).toBeCloseTo(value, 5),
  );
  expect(frames.at(-1).fov).toBe(68);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const inside = await canvas.boundingBox();
  await page.mouse.move(
    inside.x + inside.width / 2,
    inside.y + inside.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    inside.x + inside.width / 2 + 90,
    inside.y + inside.height / 2 + 10,
    { steps: 5 },
  );
  await page.mouse.up();
  expect(
    await page.evaluate(() => window.tourFrames.at(-1).direction),
  ).not.toEqual(frames.at(-1).direction);
  await page.getByRole("button", { name: "Back outside" }).click();
  await expect(page.locator("#model")).toHaveAttribute(
    "data-view",
    "exterior",
    { timeout: 10000 },
  );
  expect(await page.evaluate(() => window.tourFrames.at(-1).angle)).toBe(0);
  expect(await page.evaluate(() => window.tourFrames.at(-1).fov)).toBe(37);
  await expect(page.locator("#part-focus")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Interior tab enters immediately with reduced motion on mobile and can reenter", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#model")).toHaveAttribute(
    "data-model-state",
    "uploaded",
  );
  await page.getByRole("button", { name: "Interior", exact: true }).click();
  await expect(page.locator("#model")).toHaveAttribute("data-view", "interior");
  await expect(page.locator("#part-focus")).toContainText(
    "Make yourself at home",
  );
  await page.getByRole("button", { name: "Back outside" }).click();
  await expect(page.locator("#model")).toHaveAttribute("data-view", "exterior");
  await page
    .getByRole("button", { name: "Enter interior", exact: true })
    .click();
  await expect(page.locator("#model")).toHaveAttribute("data-view", "interior");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
