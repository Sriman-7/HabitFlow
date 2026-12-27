import { _electron } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const app = await _electron.launch({
  executablePath:
    process.cwd() + "/release/HabitFlow Cloud-win32-x64/HabitFlow Cloud.exe",
  args: [
    "--smoke",
    "--user-data-dir=" + fs.mkdtempSync(process.cwd() + "/runtime/test-"),
  ],
  env: { ...process.env, FLOW_DB: ":memory:" },
  timeout: 12000,
});
try {
  const p = await app.firstWindow({ timeout: 20000 });
  await p.waitForSelector(".ring", { timeout: 20000 });

  p.setDefaultTimeout(7500);
  await p.locator(".demo").waitFor();
  await p.locator(".pourJet").waitFor({ state: "attached" });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].showInactive(),
  );
  await p.waitForTimeout(450);
  await click("Add glass");
  await p.waitForFunction(
    () =>
      Number(getComputedStyle(document.querySelector(".pourJet")).opacity) >
      0.1,
    undefined,
    { polling: 20 },
  );
  await p.waitForTimeout(500);
  await p
    .locator(".linkedHabit")
    .filter({ hasText: "Drink water" })
    .getByText(/1\/8/)
    .waitFor();

  await p.waitForTimeout(1350);
  await click("1 of 8 glasses");
  const range = await p.evaluate(async () => {
    const start = performance.now(),
      angles = [];
    const wave = document.querySelector(".surfaceSwing");
    while (performance.now() - start < 1900) {
      angles.push(
        wave.transform.baseVal.numberOfItems
          ? wave.transform.baseVal.getItem(0).angle
          : 0,
      );
      await new Promise(requestAnimationFrame);
    }
    return [Math.min(...angles), Math.max(...angles), angles.at(-1)];
  });
  console.log("Windows water angles", range);
  assert(range[0] < -6 && range[1] > 10 && range[2] === 0);
  await p.getByLabel("1 of 8 glasses").waitFor();
  await click("Finish habit task Drink water");
  await p.getByLabel("8 of 8 glasses").waitFor();
  await p.getByLabel("Undo Drink water").waitFor();
  await p.reload();
  await p.getByLabel("Reopen habit task Drink water").waitFor();
  await click("Undo Drink water");
  await p.getByLabel("Finish habit task Drink water").waitFor();
  console.log(
    "Windows Cloud app: visible pour, linked task and habit completion, persistence, undo passed",
  );
} finally {
  await app.evaluate(({ app }) => app.quit()).catch(() => {});
}
