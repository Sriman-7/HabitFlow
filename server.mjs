import { fileURLToPath } from "node:url";
const assets = fileURLToPath(new URL("./dist/", import.meta.url));
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";
const db = new DatabaseSync(process.env.FLOW_DB || "flow.sqlite"),
  key = () => randomBytes(32).toString("hex"),
  port = Number(process.env.PORT || 4173);
db.exec(
  "CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,salt TEXT,hash TEXT,data TEXT,rev INTEGER); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,id TEXT REFERENCES users(id),expires INTEGER)",
);
const q = (s) => db.prepare(s);
export const server = createServer(async (req, res) => {
  try {
    let path = req.url.slice(1);
    if (!path.startsWith("api/")) {
      if (/^icon-(32|192|512)\.png$/.test(path)) {
        res.setHeader("Content-Type", "image/png");
        return res.end(readFileSync(assets + path));
      }
      if (path === "sw.js" || path === "manifest.webmanifest") {
        res.setHeader(
          "Content-Type",
          path === "sw.js" ? "text/javascript" : "application/manifest+json",
        );
        return res.end(readFileSync(assets + path));
      }
      if (!/^assets\/[\w.-]+\.(js|css|woff2)$/.test(path)) path = "index.html";
      res.setHeader(
        "Content-Type",
        path.endsWith("woff2")
          ? "font/woff2"
          : path.endsWith("js")
            ? "text/javascript"
            : path.endsWith("css")
              ? "text/css"
              : "text/html",
      );
      return res.end(readFileSync(assets + path));
    }
    res.setHeader("Cache-Control", "no-store");
    if (
      req.headers.host !== "127.0.0.1:" + port ||
      req.headers.origin !== "http://127.0.0.1:" + port ||
      req.headers["content-type"] !== "application/json"
    )
      throw Error();
    let body = "";
    req.setEncoding("utf8");
    for await (let c of req) {
      body += c;
      if (body.length > 5000000) throw Error();
    }
    let { id, password, confirm, data, rev } = JSON.parse(body),
      token = req.headers.cookie?.match(/(?:^|; )flow=(\w+)/)?.[1] || "";
    if (["api/register", "api/login", "api/exists"].includes(path)) {
      if (
        typeof id !== "string" ||
        (path !== "api/exists" &&
          (typeof password !== "string" || password.length < 10)) ||
        !id.trim() ||
        id.trim().length > 36
      )
        throw Error();
      const normalize = (name) =>
        name.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
      const matches = q("SELECT id FROM users")
        .all()
        .filter((row) => normalize(row.id) === normalize(id));
      if (path === "api/exists")
        return res.end(JSON.stringify({ exists: matches.length > 0 }));
      if (path === "api/register") {
        if (matches.length || confirm !== password || id.trim().length > 36)
          throw Error();
        id = id.trim().replace(/\s+/gu, " ");
        const salt = key();
        const hash = scryptSync(password, salt, 64).toString("hex");
        q("INSERT INTO users VALUES(?,?,?,?,0)").run(
          id,
          salt,
          hash,
          JSON.stringify(data),
        );
      } else {
        const found =
          matches.length === 1
            ? matches[0]
            : matches.find((row) => row.id === id);
        const u =
          found && q("SELECT salt,hash FROM users WHERE id=?").get(found.id);
        const hash = scryptSync(password, u?.salt || key(), 64).toString("hex");
        if (!u || u.hash !== hash) throw Error();
        id = found.id;
      }
      token = key();
      q("INSERT INTO sessions VALUES(?,?,?)").run(
        token,
        id,
        Date.now() + 604800000,
      );
      res.setHeader(
        "Set-Cookie",
        "flow=" + token + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800",
      );
    }
    if (path === "api/logout")
      q("DELETE FROM sessions WHERE token=?").run(token);
    id = q("SELECT id FROM sessions WHERE token=? AND expires>?").get(
      token,
      Date.now(),
    )?.id;
    if (
      path === "api/save" &&
      (!id ||
        !q("UPDATE users SET data=?,rev=rev+1 WHERE id=? AND rev=?").run(
          JSON.stringify(data),
          id,
          rev,
        ).changes)
    )
      throw Error();
    res.end(
      JSON.stringify(
        id ? q("SELECT id,data,rev FROM users WHERE id=?").get(id) : null,
      ),
    );
  } catch {
    res.writeHead(400);
    res.end("{}");
  }
}).listen(port, "127.0.0.1");
