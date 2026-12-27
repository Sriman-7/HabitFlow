import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import assert from "node:assert/strict";
const url = process.argv[2];
const server = url
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: "4192", FLOW_DB: ":memory:" },
    });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(9000);
  p.on("pageerror", console.error);
  await p.goto(url || "http://127.0.0.1:4192");
  await p.waitForSelector(".demo");
  if (!url) {
    await p.locator(".demo").click();
    await p.getByText("Create a new account").click();

    await p.locator("[name=id]").fill("Avatar test");
    await p.locator("#continue").click();
    await p.locator("[name=confirm]").fill("testing-only-456");
    await p.locator("[name=password]").fill("testing-only-456");
    await p.locator("#register").click();
    await p.waitForSelector(".demo", { state: "hidden" });
  }
  const settings = () =>
    p.getByRole("button", { name: "Go to Settings" }).click();
  await settings();
  const input = p.locator("input[type=file]");
  const buffer = await sharp(randomBytes(2400 * 1600 * 3), {
    raw: { width: 2400, height: 1600, channels: 3 },
  })
    .jpeg()
    .toBuffer();
  assert(buffer.length > 500000);
  await input.setInputFiles({
    name: "camera.jpg",
    mimeType: "image/jpeg",
    buffer,
  });
  await p.getByText(/Photo saved/).waitFor();
  await p.locator(".avatarView").click();
  await p.locator(".fullPhoto").waitFor();
  assert.equal(
    await p.locator(".fullPhoto").evaluate(async (el) => {
      await el.decode();
      return el.naturalWidth;
    }),
    640,
  );
  await p.reload();
  if (!url) await p.locator(".profile img").waitFor();
  await settings();
  await p.locator(".avatarView img").waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  await p.locator(".avatarView").click();
  await p.locator(".fullPhoto").waitFor();
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.getByRole("button", { name: "Close", exact: true }).click();
  await input.setInputFiles({
    name: "bad.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("invalid"),
  });
  await p.getByText(/Cannot read/).waitFor();
  console.log(
    "Passed",
    url || "local account",
    buffer.length,
    "bytes, preview, reload, mobile, bad file",
  );
} finally {
  await browser.close();
  server?.kill();
}
