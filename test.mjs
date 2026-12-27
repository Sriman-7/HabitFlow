import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { habit, history, range, awards } from "./model.ts";
let h = habit(0, "2026-01-01");
h.days = "12345";
let dates = range(h.start, 14);
for (let d of dates) h.log[d] = 10;
delete h.log[dates[2]];
let rows = history([h], dates, dates[13]);
assert.equal(rows.at(-1).streak, 10);
assert(awards(rows).find((x) => x.name === "Seven-Day Warrior").date);
delete h.log[dates[13]];
assert.equal(history([h], dates, dates[13]).at(-1).streak, 9);
delete h.log[dates[12]];
assert.equal(history([h], dates, dates[13]).at(-1).streak, 0);
let server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: "4188", FLOW_DB: ":memory:" },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  let p = await browser.newPage({ viewport: { width: 1400, height: 940 } });
  p.setDefaultTimeout(3500);
  let errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  p.on("dialog", (d) => d.accept());
  let click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click(),
    field = (s) => p.getByLabel(s).first(),
    nav = async (i) => {
      if (!(await p.locator("aside").isVisible()))
        await click("Toggle navigation");
      await p.locator("aside button").nth(i).click();
    };
  await p.goto("http://127.0.0.1:4188");
  await p.waitForSelector(".ring");
  await p.waitForTimeout(1100);
  await p.screenshot({ path: "screen.png" });
  await click("Complete Drink water");
  await click("Undo Drink water");
  await click("Log Drink water");
  await p.locator("[name=value]").fill("4");
  await click("Save progress");
  await p.reload();
  await p.locator(".habitsBox").getByText(/4\/8 glasses/).waitFor();
  for (let i = 0; i < 10; i++) {
    await nav(i);
    await p.waitForTimeout(100);
  }
  await click("Use light mode");
  await field("Daily").check();
  await field("Week starts").selectOption("0");
  await click("Save preferences");
  await click("Notifications");
  await p.getByText(/remaining today/).waitFor();
  await click("Close");
  await Promise.all([p.waitForEvent("download"), click("Export data")]);
  await click("Theme");
  await click("Theme");
  await nav(6);
  await click("Reading · 7 days");
  await click("Complete today");
  await click("Undo today");
  await p.getByPlaceholder("Custom daily task").fill("Stretch");
  await click("Join");
  await p.getByText("Stretch").waitFor();
  await nav(7);
  await field("Reflection").fill("Habit test");
  await click("Save entry");
  await p.reload();
  await nav(7);
  assert.equal(await field("Reflection").inputValue(), "Habit test");
  await p.getByPlaceholder("Search entries").fill("Habit test");
  await p.locator("section button.habit").waitFor();
  await nav(4);
  await click("Week");
  await click("Previous");
  await click("Today");
  await nav(2);
  await p.locator(".heat button").last().click();
  await nav(2);
  await field("Habit filter").selectOption({ index: 1 });
  await p.getByText("Targets met").waitFor();
  await nav(8);
  assert((await p.pdf()).length > 10000);
  await click("Week");
  await Promise.all([p.waitForEvent("download"), click("CSV")]);
  await nav(0);
  await click("Demo account");
  async function auth(id, btn) {
    if (btn === "Create account") {
      await click("Create a new account");
    }
    await field("Username").fill(id);
    await click("Continue");
    if (btn === "Create account")
      await p.locator("[name=confirm]").fill("test-only-1234");
    await field("Password").fill("test-only-1234");
    await click(btn);
    await p.waitForSelector("dialog[open]", { state: "hidden" });
    await p.waitForSelector(".ring");
  }
  await auth("Tester", "Create account");
  await click("Add habit");
  await field("Template").selectOption("2");
  await click("Create habit");
  await click("Complete Read a book");
  await p.waitForTimeout(400);
  await p.reload();
  await p.waitForSelector(".ok");
  await nav(5);
  await p.getByText("First Step").waitFor();
  await nav(1);
  for (let s of ["Paused", "Archived", "Active"]) {
    await click("Edit");
    await field("Status").selectOption(s);
    await click("Save changes");
  }
  await p.locator(".profile").click();
  await click("Sign out");
  await click("Demo account");
  await auth("Second", "Create account");
  assert.equal(await p.locator(".habit").count(), 0);
  await p.locator(".profile").click();
  await click("Sign out");
  await click("Demo account");
  await auth("Tester", "Sign in");
  await nav(1);
  await click("Edit");
  await field("Habit name").fill("Updated reading");
  await field("Daily target").fill("25");
  await field("Reminder").fill("07:30");
  await click("Save changes");
  await p.getByText("Updated reading").waitFor();
  await click("Edit");
  await click("Delete habit");
  await p.locator(".profile").click();
  await click("Sign out");
  await click("Demo account");
  await click("Close");
  await p.setViewportSize({ width: 375, height: 812 });
  await p.screenshot({ path: "mobile.png" });
  for (let i = 0; i < 10; i++) {
    await click("Toggle navigation");
    await nav(i);
    await p.waitForTimeout(150);
    let width = await p.evaluate(() => document.documentElement.scrollWidth);
    assert(width <= 375, "overflow " + i + " " + width);
  }
  assert.deepEqual(errors, []);
  console.log("Checks passed");
} finally {
  await browser?.close();
  server.kill();
}

