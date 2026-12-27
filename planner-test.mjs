import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: "4195", FLOW_DB: ":memory:" },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(3500);
  await p.goto("http://127.0.0.1:4195");
  const tab = (s) => p.locator("nav button").filter({ hasText: s }).click();
  const btn = (s) =>
    p.getByRole("button", { name: s, exact: true }).first().click();
  await p.getByLabel("Brain dump").fill("Stretch\nWrite a chapter");
  await btn("Sort it");
  await btn("Finish Stretch");
  await btn("Add glass");
  await p.getByLabel("Hours slept").fill("7.5");
  await p.getByLabel("Daily reflection").fill("Good day");
  await btn("Happy");
  await btn("Start");
  await btn("Pause");
  await p.reload();

  await p.getByLabel("Reopen Stretch").first().waitFor();
  assert.equal(await p.getByLabel("Hours slept").inputValue(), "7.5");
  assert.equal(await p.getByLabel("Daily reflection").inputValue(), "Good day");
  await tab("Week");
  await p.locator(".current .slot>button").nth(4).click();
  await p.locator("dialog input").first().fill("Meeting");
  await btn("Save task");
  await p.getByText("Meeting").waitFor();
  await tab("Maps");
  await p.locator(".node").first().click();
  await p.locator(".leaf").first().click();
  await p.locator(".heat").waitFor();
  await tab("Today");
  for (const width of [1440, 1024, 768, 390, 375, 320]) {
    await p.setViewportSize({ width, height: 844 });
    await p.waitForTimeout(350);
    const issues = await p.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(".pane,nav,header,nav button"),
      ]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => [e.className, e.scrollWidth - e.clientWidth]),
    );
    assert.deepEqual(issues, [], "Overflow at " + width);
    if (width === 390)
      await p.screenshot({ path: "planner-phone.png", fullPage: true });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
  }
  assert.deepEqual(errors, []);
  console.log("Planner passed");
} finally {
  await browser.close();
  server.kill();
}
