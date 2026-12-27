import { _electron } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const app = await _electron.launch({
  executablePath: process.cwd() + "/release/HabitFlow-win32-x64/HabitFlow.exe",
  args: [
    "--smoke",
    "--user-data-dir=" + fs.mkdtempSync(process.cwd() + "/runtime/test-"),
  ],
  env: { ...process.env, FLOW_DB: ":memory:" },
  timeout: 12000,
});
try {
  const p = await app.firstWindow({ timeout: 6000 });
  await p.waitForSelector(".ring", { timeout: 6000 });
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0];
    win.showInactive();
    win.close();
  });
  assert(
    await app.evaluate(
      ({ BrowserWindow }) => !BrowserWindow.getAllWindows()[0].isVisible(),
    ),
  );
  assert(
    await p.evaluate(() =>
      document.querySelector(".ring").textContent.includes("%"),
    ),
  );
  await p.evaluate(() => {
    const db = JSON.parse(localStorage.demo);
    db.browser = true;
    db.alerts = ["Daily"];
    db.zone = "UTC";
    localStorage.demo = JSON.stringify(db);
    localStorage.removeItem(
      JSON.stringify(["", new Date().toISOString().slice(0, 10), "Daily", ""]),
    );
  });
  await p.addInitScript(() => {
    const Original = window.Date;
    const time = Original.parse(
      new Original().toISOString().slice(0, 10) + "T18:01:00Z",
    );
    window.Date = class extends Original {
      static now() {
        return time;
      }
      constructor(...args) {
        super(...(args.length ? args : [time]));
      }
    };
    window.Notification = class {
      static permission = "granted";
      constructor(title) {
        window.lastReminder = title;
      }
    };
  });
  await p.reload();
  await p.waitForFunction(() => window.lastReminder?.includes("Daily"), null, {
    timeout: 5000,
    polling: 100,
  });
  console.log("Hidden window reminder callback passed");
  console.log("Packaged desktop and tray passed");
} finally {
  await app.evaluate(({ app }) => app.quit()).catch(() => {});
}
