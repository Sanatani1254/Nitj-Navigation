import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const p = await browser.newPage({ viewport: { width, height } });
    p.setDefaultTimeout(3500);
    p.on("pageerror", console.error);
    const base = (process.env.BASE_URL || "http://localhost:5173/") + "?demo=1";
    await p.goto(base);
    await p.waitForSelector(".pin");
    await p.waitForTimeout(650);
    const shot = async (name) => {
      await p.waitForTimeout(300);
      return p.screenshot({ path: "/tmp/" + name + width + ".png" });
    };
    await shot("home");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.getByPlaceholder(/Search faculty/).fill("mehta");
    await p.locator(".row").first().click();
    if (width < 500) await p.getByLabel("Avoid stairs").check();
    await click("Start navigation");
    await shot("walk");
    await click("I’m at Computer Science");
    await shot("floor");
    await click("I’m at Central corridor");
    await click(width < 500 ? "I’m at Lift" : "I’m at Staircase");
    await click("Confirm floor");
    await click("I’m at Central corridor");
    await click("Confirm arrival");
    await click("Done");
    await p.goto(base + "&to=p0");
    await p.waitForSelector(".detail");
    await p.goto(base + "&code=CS-101");
    await click("Confirm checkpoint");
    assert.match(await p.locator("aside").innerText(), /Mehta/);
    await click("Scan QR");
    await p.getByPlaceholder(/CS-001/).fill("bad");
    await click("Confirm checkpoint");
    await p.waitForSelector("[role=alert]");
    await click("Show demo QR codes");
    await p.getByLabel("Checkpoint", { exact: true }).selectOption("CS-102");
    await p.waitForSelector('dialog svg[role="img"], dialog .grid svg');
    await p.evaluate(async () => {
      const svg = document.querySelector("dialog .grid svg");
      const image = new Image();
      image.src =
        "data:image/svg+xml," +
        encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 480;
      const context = canvas.getContext("2d");
      const draw = () => {
        context.fillStyle = "white";
        context.fillRect(0, 0, 480, 480);
        context.drawImage(image, 40, 40, 400, 400);
      };
      draw();
      setInterval(draw, 100);
      navigator.mediaDevices.getUserMedia = async () =>
        canvas.captureStream(10);
    });
    await click("Scan with camera");
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.match(await p.locator("aside").innerText(), /CS-102/);
    await p.context().grantPermissions(["geolocation"]);
    await p
      .context()
      .setGeolocation({ longitude: 0, latitude: 0, accuracy: 6 });
    await p.goto(base);
    await p.getByText("My location", { exact: true }).click();
    await p.getByText(/GPS · Path junction/).waitFor();
    await p.close();
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
