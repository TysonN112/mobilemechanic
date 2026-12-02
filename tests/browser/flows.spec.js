import { test, expect } from "@playwright/test";

async function fillVehicleDetails(page) {
  await page.getByRole("textbox", { name: "Make", exact: true }).fill("Acura");
  await page.getByRole("textbox", { name: "Model", exact: true }).fill("MDX");
  await page.getByRole("spinbutton", { name: "Year", exact: true }).fill("2017");
  await page.getByLabel("Trim (confirm)").fill("Technology Package");
  await page.getByLabel("Engine (confirm)").fill("3.5L V6");
  await page.getByLabel("Drivetrain (confirm)").fill("SH-AWD");
}
test("mobile garage, parts search, symptom guide and honest sample marketplace", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your garage." }),
  ).toBeVisible();
  await expect(page.locator("#model canvas")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Account menu" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Battery Electrical system" }).click();
  await expect(
    page.getByRole("region", { name: "Selected part" }),
  ).toContainText("Stores electrical energy");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Part details", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Stores electrical energy",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await page.getByRole("textbox", { name: "Search parts" }).fill("DEMO-BP-101");
  await expect(page.locator("#parts-results")).toContainText(
    "Brake pads & rotors",
  );
  await expect(page.locator("#parts-results .library-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Symptom finder" }).click();
  await page.getByRole("button", { name: "Overheating", exact: true }).click();
  await page.getByRole("button", { name: "A few more details" }).click();
  await page.getByRole("button", { name: "See possible causes" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Stop safely and arrange professional help",
  );
  await expect(
    page.getByRole("button", { name: "Research replacement listings" }),
  ).toBeDisabled();
  await page
    .getByRole("checkbox", {
      name: "I understand these causes are unconfirmed.",
    })
    .check();
  await page
    .getByRole("button", { name: "Research replacement listings" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Parts with a purpose." }),
  ).toBeVisible();
  await page.locator("#market-category").selectOption("");
  await page
    .getByRole("button", { name: "View Ceramic front brake pad set" })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Needs verification");
  await expect(page.getByRole("dialog")).toContainText(
    "Sample listing: not available to purchase",
  );
});

test("a vehicle can be added without creating an account", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Explore the demo MDX" })
    .click();
  await page.getByRole("button", { name: "Add a vehicle" }).click();
  await expect(
    page.getByRole("heading", { name: "Add your vehicle" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email", exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Password", { exact: false })).toHaveCount(0);
  await page
    .getByRole("textbox", { name: "Nickname (optional)" })
    .fill("Guest road trip");
  await fillVehicleDetails(page);
  await page.getByRole("button", { name: "Review vehicle" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save vehicle" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Guest road trip" }),
  ).toBeVisible();
});

test("the component library remains usable without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (String(type).includes("webgl")) return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto("/");
  await expect(page.locator("#model")).toContainText(
    "3D is unavailable on this device",
  );
  await page.getByRole("button", { name: "View all parts" }).click();
  await expect(page.locator("#parts-results .library-card")).toHaveCount(9);
  await page.getByRole("button", { name: "Explore part" }).first().click();
  await expect(page.getByRole("dialog")).toContainText(
    "Stores electrical energy",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("account, add/review/switch vehicles and create/edit listing persist", async ({
  page,
}) => {
  const updatedTitle = `Updated owner part ${Date.now()}`;
  const email = `browser-${Date.now()}@example.com`;
  await page.goto("/");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page
    .getByRole("button", { name: "Create an account", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Display name" })
    .fill("Browser Owner");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await page
    .getByLabel("Password (10 characters minimum)")
    .fill("test password 12345");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Add vehicle", exact: true }).click();
  await page
    .getByRole("textbox", { name: "VIN (optional · private)" })
    .fill("INVALID");
  await page.getByRole("button", { name: "Decode VIN" }).click();
  await expect(page.locator("#vin-status")).toContainText(
    "Enter 17 characters",
  );
  await page
    .getByRole("textbox", { name: "VIN (optional · private)" })
    .fill("");
  await page
    .getByRole("textbox", { name: "Nickname (optional)" })
    .fill("Road trip");
  await fillVehicleDetails(page);
  await page.getByRole("button", { name: "Review vehicle" }).click();
  await expect(
    page.getByRole("heading", { name: "Review your vehicle" }),
  ).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save vehicle" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Road trip" })).toBeVisible();
  await page.getByRole("button", { name: "Add vehicle", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Nickname (optional)" })
    .fill("Second car");
  await fillVehicleDetails(page);
  await page.getByRole("button", { name: "Review vehicle" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save vehicle" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Manage vehicles" }).click();
  await page.getByRole("button", { name: "Select", exact: true }).click();
  await expect(page.getByRole("button", { name: "Road trip" })).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Market", exact: true }).click();
  await page.getByRole("button", { name: "Sell a part" }).click();
  for (const [name, value] of [
    ["Listing title", "Owner test part"],
    ["Description", "An honest test listing."],
    ["Manufacturer", "Test Co"],
    ["Part number", "TEST-99"],
    ["Price (USD)", "45"],
    ["City / region (public)", "Chicago"],
    ["Known defects (or “None known”)", "None known"],
    [
      "Basis for compatibility (seller statement)",
      "Please confirm before purchase.",
    ],
    ["Return policy", "Inspect before pickup."],
  ])
    await page.getByLabel(name, { exact: true }).fill(value);
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.locator("#listing-preview")).toContainText(
    "UNSAVED PREVIEW",
  );
  await page
    .getByRole("button", { name: "Create listing", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Edit your listing" }),
  ).toBeVisible();
  await page.getByLabel("Listing title", { exact: true }).fill(updatedTitle);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByLabel("Listing title", { exact: true })).toHaveValue(
    updatedTitle,
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await expect(
    page.getByRole("link", { name: updatedTitle, exact: true }),
  ).toBeVisible();
});
