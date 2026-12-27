import { packager } from "@electron/packager";
import fs from "node:fs";
const cloud = process.argv.includes("--cloud");
const title = cloud ? "HabitFlow Cloud" : "HabitFlow";
const dir = cloud ? "pack-cloud" : "pack-src";
fs.mkdirSync(dir, { recursive: true });
for (const file of [
  "desktop.mjs",
  "server.mjs",
  cloud?"cloud-dist":"dist",
  "HabitFlow.ico",
  "public",
])
  fs.cpSync(file, dir + "/" + file, {
    recursive: true,
    filter: (f) => !f.includes(".vercel") && !f.includes(".env"),
  });
fs.writeFileSync(
  dir + "/package.json",
  JSON.stringify({
    name: cloud ? "habitflow-cloud" : "habitflow",
    productName: title,
    version: "1.1.0",
    main: "desktop.mjs",
    type: "module",
  }),
);
await packager({
  dir,
  name: title,
  out: "release",
  platform: "win32",
  arch: "x64",
  electronVersion: "45.8.2",
  icon: "HabitFlow.ico",
  overwrite: true,
  prune: false,
  asar: false,
});


