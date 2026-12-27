import { PGlite } from "@electric-sql/pglite";
import { merge } from "./merge.ts";
import { due, trusted } from "./supabase/functions/reminders/due.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as push from "web-push";
import { createECDH, randomBytes } from "node:crypto";
const db = new PGlite();
const uid = "00000000-0000-0000-0000-000000000001";
const other = "00000000-0000-0000-0000-000000000002";
await db.exec(
  `create role authenticated; create role anon;create role service_role;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${uid}'),('${other}');create function auth.uid() returns uuid language sql as $$select current_setting('app.owner')::uuid$$;grant usage on schema auth to authenticated;`,
);
await db.exec(
  readFileSync("supabase/migrations/202612240001_flow.sql", "utf8"),
);
await db.exec(
  `set role authenticated;set app.owner='${uid}';insert into flow_state(data) values ('{}');insert into flow_devices(endpoint,keys) values ('endpoint','{}');set app.owner='${other}'`,
);
for (const t of ["flow_state", "flow_devices"])
  assert.equal((await db.query("select * from " + t)).rows.length, 0);
await assert.rejects(
  db.exec(`insert into flow_state(owner,data) values ('${uid}','{}')`),
);
await db.exec(`set app.owner='${uid}'`);
for (const n of [1, 0])
  assert.equal(
    (await db.query("update flow_state set rev=1 where rev=0 returning rev"))
      .rows.length,
    n,
  );
await db.close();
const base = { habits: [{ id: "id", log: {} }] },
  mine = structuredClone(base),
  otherDevice = structuredClone(base);
mine.habits[0].log.today = 1;
otherDevice.habits[0].log.yesterday = 2;
assert.deepEqual(merge(base, mine, otherDevice).habits[0].log, {
  today: 1,
  yesterday: 2,
});
otherDevice.habits[0].log.today = 3;
assert.throws(() => merge(base, mine, otherDevice));
const h = {
  days: "0123456",
  goal: 1,
  start: "2026-01-01",
  log: {},
  every: 1,
  status: "Active",
  time: "09:30",
};
const profile = { zone: "Asia/Kolkata", alerts: ["Habit"], habits: [h] };
const now = new Date("2026-12-24T04:00:00Z");
assert.deepEqual(due(profile, now), ["2026-12-24 09:30"]);
h.log["2026-12-24"] = 1;
assert.deepEqual(due(profile, now), []);
assert(!trusted("https://localhost/"));
const endpoint = "https://fcm.googleapis.com/fcm/send/example";
assert(trusted(endpoint));
const sub = {
  endpoint,
  keys: {
    p256dh: createECDH("prime256v1").generateKeys().toString("base64url"),
    auth: randomBytes(16).toString("base64url"),
  },
};
assert(
  push.generateRequestDetails(sub, "test", {
    vapidDetails: {
      subject: "mailto:test@example.org",
      ...push.generateVAPIDKeys(),
    },
  }).body.length,
);
console.log(
  "SQL policies, revisions, merge, reminder timing and encrypted payload passed",
);
