import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: "4189", FLOW_DB: ":memory:" },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const context = await browser.newContext({ permissions: ["notifications"] });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4189");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
  });
  const worker = context.serviceWorkers()[0];
  await page.close();
  assert.equal(context.pages().length, 0);
  const result = await worker.evaluate(async () => {
    let pending;
    const event = new PushEvent("push", {
      data: JSON.stringify({ slot: "test" }),
    });
    event.waitUntil = (p) => (pending = p);
    self.dispatchEvent(event);
    await pending;
    const list = await self.registration.getNotifications();
    const tags = list.map((n) => n.tag);
    list.forEach((n) => n.close());
    return tags;
  });
  assert(result.includes("flow-test"));
  console.log(
    "Chrome service worker displayed a simulated push with zero tabs open",
  );
} finally {
  await browser?.close();
  server.kill();
}
