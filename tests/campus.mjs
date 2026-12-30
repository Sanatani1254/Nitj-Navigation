import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://localhost:5173/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [1440, 900],
    [360, 800],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      permissions: [],
    });
    page.setDefaultTimeout(4000);
    page.on("pageerror", (err) => console.error(err.message));
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const label = (name) => page.getByLabel(name, { exact: true });
    const shot = async (name) => {
      await page.waitForTimeout(400);
      await page.screenshot({ path: "/tmp/" + name + width + ".png" });
    };
    await page.goto(base);
    await page.waitForSelector(".campus-outline");
    await shot("osm");
    for (const [cls, count] of [
      ["footprint", 113],
      ["candidate", 57],
      ["centroid", 11],
      ["campus-outline", 1],
    ])
      assert.equal(await page.locator("." + cls).count(), count);
    await page.locator(".leaflet-control-layers").hover();
    await page.getByText("Candidate paths", { exact: true }).click();
    assert.equal(await page.locator(".candidate").count(), 0);
    await page.getByText("Candidate paths", { exact: true }).click();
    assert.equal(await page.locator(".candidate").count(), 57);
    await click("My location");
    await page.getByText(/GPS unavailable/).waitFor();
    await label("Search campus").fill("sangla");
    assert.equal(await page.locator(".row").count(), 2);
    await label("Search campus").fill("CS206");
    await page.locator(".row").first().click();
    await page.getByText("Route unavailable").waitFor();
    assert.match(await page.locator("aside").innerText(), /Verma/);
    await click("Save destination");
    await click("Scan QR");
    await label("Checkpoint code").fill("CS-101");
    await click("Confirm checkpoint");
    await page.waitForSelector("[role=alert]");
    await click("Close");
    await click("Saved");
    assert.equal(await page.locator(".row").count(), 1);
    await click("Map");
    const deskCount = await page
      .getByText("Survey desk", { exact: true })
      .count();
    if (base.includes(":4173")) assert.equal(deskCount, 0);
    if (base.includes(":5173")) assert.equal(deskCount, 1);
    if (deskCount) {
      await click("Survey desk");
      await page.locator(".footprint").nth(20).dispatchEvent("click");
      await label("Building name").fill("Browser test only");
      const review = async () => {
        await label("Source").fill("Test fixture");
        await label("Verifier").fill("Test");
        await label("Survey date").fill("2026-01-01");
        await page.locator("select[name=status]").selectOption("verified");
      };
      await review();
      await click("Save building");
      await page.getByText(/Saved locally/).waitFor();
      await click("Entrance");
      await click("Mark entrance");
      await page
        .locator(".leaflet-container")
        .click({ position: { x: width > 760 ? 750 : 175, y: 180 } });
      await click("Trace connection to path");
      await page.locator(".join-node").first().dispatchEvent("click");
      await label("I walked this exact connection").check();
      await label("GPS accuracy (m)").fill("4");
      await click("Generate code");
      const code = await label("Manual code").inputValue();
      await label("Activate locally").check();
      await label("Surface").fill("fixture");
      await label("Slope (%)").fill("1");
      await review();
      await click("Save entrance");
      await page.getByText(/Saved locally/).waitFor();
      await page.waitForSelector("aside .grid svg");
      await click("Plan");
      await label("Level label").fill("Test floor");
      await label("Metres per plan unit").fill("0.25");
      await page.locator("input[type=file]").setInputFiles({
        name: "fixture.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-fixture"),
      });
      await review();
      await click("Save plan");
      await page.getByText(/fixture.pdf/).waitFor();
      await click("Paths");
      await page.locator(".review-edge").first().dispatchEvent("click");
      await label("Surface").fill("fixture");
      await label("Slope (%)").fill("1");
      await review();
      await label("Pedestrian access verified").check();
      await page.locator("select[name=access]").selectOption("public");
      await page.locator("select[name=barriers]").selectOption("clear");
      await click("Save segment");
      await page.getByText(/Saved locally/).waitFor();
      await page.locator("summary").click();
      await page.locator("select[name=start]").selectOption("1369447571");
      await page.locator("select[name=end]").selectOption("1369447703");
      await click("Preview");
      await page
        .getByText(/Local review only · 173 m/)
        .first()
        .waitFor();
      await page.goto(base + "?to=office-2");
      await page.waitForSelector("aside");
      await page.goto(base + "?code=" + code);
      await page.waitForTimeout(350);
      await click("Confirm checkpoint");
      await page.getByText(/Last confirmed/).waitFor();
      assert.match(await page.locator("aside").innerText(), /Verma/);
    }
    await page.close();
    console.log(width, "campus passed");
  }
} finally {
  await browser.close();
}
