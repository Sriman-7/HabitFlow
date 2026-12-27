import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const url = process.argv[2];
const file = join(mkdtempSync(join(tmpdir(), "flow-check-")), "test.sqlite");
const server = url
  ? null
  : spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: "4194", FLOW_DB: file },
    });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(7000);
  const routes = [];
  if (url)
    await p.route("**/auth/v1/**", (r) => {
      routes.push(new URL(r.request().url()).pathname);
      return r.fulfill({
        status: 400,
        json: { error: "invalid_grant", message: "Invalid credentials" },
      });
    });
  await p.goto(url || "http://127.0.0.1:4194");
  const click = (s) =>
    p.getByRole("button", { name: s, exact: true }).first().click();
  const fill = async (id, password) => {
    await p.locator("[name=id]").fill(id);
    await click("Continue");
    await p.locator("[name=password]").fill(password);
  };
  const submit = () => p.locator("[name=password]").press("Enter");
  const reject = () => p.locator("dialog [role=alert]").waitFor();
  const pass = "sample-only-7777";
  await click("Demo account");
  if (url) {
    await fill("fake-user@example.com", pass);
    await submit();
    await reject();
    await click("Sign in");
    await p.waitForTimeout(300);
    assert.deepEqual(routes, ["/auth/v1/token", "/auth/v1/token"]);
    console.log(
      "Live UI with intercepted auth requests: Enter and Sign in both used only the login route",
    );
  } else {
    await click("Create a new account");
    await fill("DEMO USER", pass);
    await p.locator("[name=confirm]").fill(pass);
    await click("Create account");
    await p.locator(".profile").filter({ hasText: "DEMO USER" }).click();
    await click("Sign out");
    await click("Demo account");
    const db = new DatabaseSync(file, { readOnly: true });
    const snapshot = () => db.prepare("select * from users").all();
    const before = snapshot();
    assert.equal(before.length, 1);
    for (const id of ["DEMO USER", " demo   user "]) {
      await fill(id, "incorrect-pass-123");
      await Promise.all([
        p.waitForResponse(
          (r) => r.url().endsWith("/api/login") && r.status() === 400,
        ),
        submit(),
      ]);
      await reject();
      await click("Change");
      assert.deepEqual(snapshot(), before);
    }
    await click("Create a new account");
    await p.locator("[name=id]").fill(" demo   user ");
    await click("Continue");
    await reject();
    assert.deepEqual(snapshot(), before);
    await click("Back to sign in");
    await fill(" demo   user ", pass);
    await submit();
    await p.locator(".profile").filter({ hasText: "DEMO USER" }).waitFor();
    assert.deepEqual(snapshot(), before);
    db.close();
    console.log(
      "Wrong passwords, unknown users, duplicate variants, unchanged records and correct sign-in passed",
    );
  }
} finally {
  await browser.close();
  server?.kill();
}
