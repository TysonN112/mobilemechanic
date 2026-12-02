// Run with the local app started: node scripts/render-market-posters.js
// Render each bundled model using the same viewer that customers open.
import { chromium } from "@playwright/test";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  await page.goto(process.env.APP_URL || "http://localhost:3000/#market");
  const files = {
    "demo-pads": "brake-pads", "demo-alternator": "alternator",
    "demo-filter": "cabin-filter", "demo-lamp": "headlight",
  };
  for (const [id, file] of Object.entries(files)) {
    await page.locator(`button[data-listing="${id}"]`).click();
    await page.locator('.market-model[data-model-state="ready"]').waitFor({ timeout: 25000 });
    await page.locator(".market-model-stage").screenshot({ path: `public/models/parts/${file}.png` });
    console.log(`${file}: rendered`);
    await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  }
} finally {
  await browser.close();
}
