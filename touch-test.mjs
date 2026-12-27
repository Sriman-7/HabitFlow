import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const url = process.argv[2];
const server = url
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: "4196", FLOW_DB: ":memory:" },
    });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(8000);
  await p.goto(url || "http://127.0.0.1:4196");
  await p.getByLabel("New task").fill("Touch test");
  await p.getByLabel("Add task", { exact: true }).tap();
  await p.locator("nav button").filter({ hasText: "Maps" }).tap();
  await p.locator(".node").first().tap();
  await p.locator(".leaf").first().waitFor();
  await p.getByText("All areas").tap();
  await p.locator("nav button").filter({ hasText: "Week" }).tap();
  const grip = p.locator(".grip").first();
  await grip.scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  const dest = p.locator('.current [data-hour="09"]');
  const a = await grip.boundingBox(),
    b = await dest.boundingBox();
  const c = await p.context().newCDPSession(p);
  for (let i = 0; i <= 15; i++) {
    const x = a.x + 10 + ((b.x + 60 - a.x - 10) * i) / 15,
      y = a.y + 10 + ((b.y + 35 - a.y - 10) * i) / 15;
    await c.send("Input.dispatchTouchEvent", {
      type: i ? "touchMove" : "touchStart",
      touchPoints: [{ x, y }],
    });
    await p.waitForTimeout(25);
  }
  await c.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await dest.locator(".grip").waitFor();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("Touch map, drag, drop and phone width passed");
} finally {
  await browser.close();
  server?.kill();
}
