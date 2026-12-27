import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const url = process.argv[2];
const server = url
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: "4197", FLOW_DB: ":memory:" },
    });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1360, 991, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 850 } });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url || "http://127.0.0.1:4197");
    const tab = (s) => p.locator("nav button").filter({ hasText: s }).click();
    await p.locator(".ring").waitFor();
    assert.equal(
      await p
        .locator(".pane")
        .first()
        .evaluate((e) => getComputedStyle(e).animationName.split(",")[0]),
      "arrive",
    );
    await tab("Maps");
    const nodes = p.locator(".node");
    await nodes.first().waitFor();
    const origins = await nodes.evaluateAll((els) =>
      els.map((e) => {
        const anim = e
          .getAnimations()
          .find((a) => a.animationName === "unfold");
        anim.pause();
        anim.currentTime = 0;
        const r = e.getBoundingClientRect();
        return Math.round(r.left + r.width / 2);
      }),
    );
    assert(
      Math.max(...origins) - Math.min(...origins) <= 1,
      "Map starts within one pixel of center",
    );
    await nodes.evaluateAll((els) =>
      els.forEach((e) => e.getAnimations().forEach((a) => a.finish())),
    );
    assert(
      new Set(await nodes.evaluateAll((els) => els.map((e) => e.offsetLeft)))
        .size > 1,
    );
    await p.locator("nav").evaluate(async (el) => {
      await Promise.all(
        el.getAnimations({ subtree: true }).map((a) => a.finished),
      );
    });
    assert(
      await p.locator("nav").evaluate((el) => {
        const s = getComputedStyle(el, "::before");
        return (
          Math.abs(
            new DOMMatrix(s.transform).m41 +
              4 -
              el.querySelector(".active").offsetLeft,
          ) < 2
        );
      }),
    );
    await tab("Week");
    await p.locator(".current .slot>button").first().click();
    assert.equal(
      await p
        .locator("dialog[open]")
        .evaluate((e) => getComputedStyle(e).animationName.split(",")[0]),
      "openPanel",
    );
    await p.keyboard.press("Escape");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await tab("Today");
    await p.locator(".board").waitFor();
    assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
    await tab("Maps");
    await nodes.first().waitFor();
    assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
    assert.deepEqual(errors, []);
    console.log(width, "motion and reduced motion passed");
    await p.close();
  }
} finally {
  await browser.close();
  server?.kill();
}
