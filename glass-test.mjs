import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const url = process.argv[2];
const server = url
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: "4198", FLOW_DB: ":memory:" },
    });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await p.goto(url || "http://127.0.0.1:4198");
  await p.locator(".tumbler").waitFor();
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  assert.equal(
    await p
      .locator(".waterBox")
      .evaluate((el) => getComputedStyle(el).backdropFilter),
    "none",
  );
  for (let i = 0; i < 8; i++) await tap("Add glass");
  await p.waitForTimeout(850);
  const y = () =>
    p
      .locator(".fillLevel")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
  assert.equal(await y(), 16);
  for (let i = 0; i < 3; i++) await tap("Remove glass");
  await p.waitForTimeout(1150);
  assert.equal(await y(), 48.25);
  await p.screenshot({ path: "previews/liquid-phone.png" });
  await tap("Theme");
  await p.waitForTimeout(350);
  await p.screenshot({ path: "previews/liquid-light.png" });
  await tap("Theme");
  await p.waitForTimeout(4100);
  assert.deepEqual(
    await p.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState !== "finished")
        .map((a) => a.animationName),
    ),
    [],
  );
  await tap("Add glass");
  await p.waitForTimeout(120);
  assert(
    await p
      .locator(".waveFront")
      .evaluate((el) =>
        el.getAnimations().some((a) => a.playState === "running"),
      ),
    "Water ripples again after idle",
  );
  await tap("Remove glass");
  await p.reload();
  await p.getByRole("button", { name: "5 of 8 glasses" }).waitFor();
  await p.emulateMedia({ reducedMotion: "reduce" });
  await tap("Remove glass");
  assert.equal(await y(), 59);
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  console.log(
    "Mobile glass, repeated taps, fill level, idle animations, reduced motion, reload passed",
  );
  const d = await browser.newPage({ viewport: { width: 1360, height: 890 } });
  await d.goto(url || "http://127.0.0.1:4198");
  for (let i = 0; i < 5; i++) await d.getByLabel("Add glass").click();
  await d.waitForTimeout(1600);
  await d.screenshot({ path: "previews/liquid-desktop.png" });
} finally {
  await browser.close();
  server?.kill();
}
