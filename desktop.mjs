import { app, BrowserWindow, Menu, Tray, session, dialog } from "electron";
import path from "node:path";
import fs from "node:fs";
let win,
  tray,
  quitting = false;
const isCloud = app.getName() === "HabitFlow Cloud";
const origin = isCloud
  ? (process.env.HABITFLOW_CLOUD_URL || "https://habitflow.example.invalid").replace(/\/$/, "")
  : "http://127.0.0.1:4174";
const show = () => {
  win?.show();
  win?.focus();
};
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId(app.getName());
  app.on("second-instance", show);
  app.on("before-quit", () => {
    quitting = true;
  });
  app
    .whenReady()
    .then(async () => {
      const root = app.getAppPath();
      if (!isCloud) {
        const project = app.isPackaged
          ? path.resolve(path.dirname(process.execPath), "../..")
          : root;
        process.env.PORT = "4174";
        const existing = path.join(project, "flow.sqlite");
        process.env.FLOW_DB =
          process.env.FLOW_DB ||
          (fs.existsSync(existing)
            ? existing
            : path.join(app.getPath("userData"), "flow.sqlite"));
        const { server } = await import("./server.mjs");
        if (!server.listening)
          await new Promise((resolve, reject) => {
            server.once("listening", resolve);
            server.once("error", reject);
          });
      }
      const icon = path.join(root, "public/icon-192.png");
      session.defaultSession.setPermissionRequestHandler((wc, perm, cb) =>
        cb(perm === "notifications" && wc.getURL().startsWith(origin + "/")),
      );
      win = new BrowserWindow({
        width: 1390,
        height: 925,
        minWidth: 375,
        minHeight: 620,
        show: false,
        icon,
        backgroundColor: "#f7f8fc",
        autoHideMenuBar: true,
        webPreferences: {
          backgroundThrottling: false,
          contextIsolation: true,
          sandbox: true,
          nodeIntegration: false,
        },
      });
      win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      win.webContents.on("will-navigate", (e, url) => {
        if (new URL(url).origin !== origin) e.preventDefault();
      });
      tray = new Tray(path.join(root, "HabitFlow.ico"));
      tray.setToolTip("HabitFlow • Click to open");
      tray.on("click", show);
      tray.setContextMenu(
        Menu.buildFromTemplate([
          { label: "Open HabitFlow", click: show },
          { label: "Quit HabitFlow", click: () => app.quit() },
        ]),
      );
      win.on("close", (e) => {
        if (!quitting) {
          e.preventDefault();
          win.hide();
        }
      });
      await win.loadURL(origin);
      if (!process.argv.includes("--smoke")) show();
    })
    .catch((e) => {
      if (!process.argv.includes("--smoke"))
        dialog.showErrorBox("HabitFlow", String(e));
      console.error(e);
      app.exit(1);
    });
}
