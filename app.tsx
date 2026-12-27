import { Recovery } from "./Recovery";
import { recovering, cloudUsername } from "./cloud";
import { AccountForm } from "./AccountForm";
import { Photo } from "./Photo";
import {
  cloud,
  logout,
  readCloud,
  bootCloud,
  commit,
  enabled,
  pushToggle,
} from "./cloud";
import React, { useState as state, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ListChecks,
  ChartNoAxesCombined,
  Sprout,
  CalendarDays,
  Trophy,
  Target,
  BookOpenText,
  FileChartColumn,
  Settings,
  PanelLeft,
  Bell,
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  Flame,
  CircleCheckBig,
  TrendingUp,
  Flower2,
  Droplets,
  BookOpen,
  Dumbbell,
  NotebookPen,
  CodeXml,
  Sunrise,
  Moon,
  Lightbulb,
  Heart,
  Wallet,
  Apple,
  X,
  Ellipsis,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Lock,
  Menu,
  Sun,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import {
  today,
  add,
  range,
  day,
  dt,
  fmt,
  cats,
  colors,
  templates,
  habit,
  fresh,
  scheduled,
  history,
  stats,
  awards,
  type Habit,
  type Row,
} from "./model";
import "@fontsource-variable/inter";
import "./style.css";
import { Planner } from "./Planner";
import "@fontsource/bebas-neue/latin-400.css";
import "./planner.css";
import "./motion.css";
import "./liquid.css";
const pages = [
  "Dashboard",
  "My Habits",
  "Progress & Analytics",
  "Growth Journey",
  "Calendar",
  "Achievements",
  "Challenges",
  "Journal",
  "Reports",
  "Settings",
  "Weekly planner",
  "Focus map",
];
const icons = [
  LayoutDashboard,
  ListChecks,
  ChartNoAxesCombined,
  Sprout,
  CalendarDays,
  Trophy,
  Target,
  BookOpenText,
  FileChartColumn,
  Settings,
  CalendarDays,
  Target,
];
const symbols = [
  Flower2,
  Droplets,
  BookOpen,
  Dumbbell,
  NotebookPen,
  CodeXml,
  Sunrise,
  Moon,
  Lightbulb,
  Heart,
  Wallet,
  Apple,
];
const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
let pending = 0;
window.addEventListener("beforeunload", (e) => {
  if (pending || failed) {
    e.preventDefault();
    e.returnValue = true;
  }
});
const desktop = navigator.userAgent.includes("Electron");
let account = "",
  rev = 0,
  queue = Promise.resolve(),
  failed = false;
async function api(path: string, args = {}) {
  let res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw Error();
  return res.json();
}
function download(name: string, body: string) {
  let a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([body]));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Icon({ h }: { h: Habit }) {
  let I = symbols[h.icon];
  return (
    <span
      className="tile"
      style={{ color: h.color, background: h.color + "19" }}
    >
      <I />
    </span>
  );
}
function Chart({ data, line = false, label = "rate" }: any) {
  let C = line ? LineChart : BarChart;
  return (
    <div style={{ height: 185 }}>
      <ResponsiveContainer>
        <C data={data} margin={{ top: 10, right: 12, left: -16 }}>
          <CartesianGrid
            vertical={false}
            strokeDasharray="4 4"
            stroke="var(--edge)"
          />
          <XAxis dataKey="x" axisLine={false} tickLine={false} tickMargin={9} />
          <YAxis
            domain={label === "rate" ? [0, 100] : [0, "auto"]}
            unit={label === "rate" ? "%" : ""}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "#8272ed11" }}
            contentStyle={{
              background: "var(--card)",
              borderRadius: 12,
              border: "1px solid var(--edge)",
            }}
            formatter={(v: any) => (label === "rate" ? v + "%" : v)}
          />
          {line ? (
            <Line
              isAnimationActive={
                !matchMedia(
                  "(prefers-reduced-motion: reduce), (max-width: 990px), (pointer: coarse)",
                ).matches
              }
              animationDuration={520}
              type="monotone"
              dataKey={label}
              stroke="#48b588"
              strokeWidth={3}
            />
          ) : (
            <Bar
              isAnimationActive={
                !matchMedia(
                  "(prefers-reduced-motion: reduce), (max-width: 990px), (pointer: coarse)",
                ).matches
              }
              animationDuration={520}
              dataKey={label}
              radius={[6, 6, 3, 3]}
              maxBarSize={32}
              background={{ fill: "#9284ec12", radius: 6 }}
            >
              {data.map((r, i) => (
                <Cell
                  key={i}
                  fill={i === data.length - 1 ? "#249e70" : "#83edb7"}
                />
              ))}
            </Bar>
          )}
        </C>
      </ResponsiveContainer>
    </div>
  );
}
const tabPages = [0, 10, 2, 11, 7, 9];
function App({ initial }: { initial: ReturnType<typeof fresh> }) {
  let [db, set] = state(initial),
    [page, go] = state(0),
    [menu, toggle] = state(false),
    [modal, open] = state(
      cloud && !account && location.search.includes("signin") ? "Account" : "",
    ),
    [draft, edit] = state<Habit>(),
    [msg, toast] = state(""),
    [now, tick] = state(Date.now()),
    [filter, select] = state(""),
    [search, find] = state(""),
    [period, choose] = state("Month"),
    [view, mode] = state("Month"),
    [status, show] = state("Active");
  let end = today(db.zone),
    [date, pick] = state(end),
    timer = useRef<any>(null),
    dialog = useRef<HTMLDialogElement>(null);
  let { habits, week } = db,
    start = [
      db.start,
      ...habits.flatMap((h) => [h.start, ...h.past.map((v) => v.start)]),
      end,
    ].sort()[0],
    dates = React.useMemo(
      () => range(start, Math.round((+dt(end) - +dt(start)) / 86400000) + 1),
      [start, end],
    );
  let all = React.useMemo(
      () => history(habits, dates, end),
      [habits, start, end],
    ),
    last = all.at(-1)!,
    badges = awards(all),
    active = habits.filter((h) => h.status === "Active");
  let weekStart = (d: string) => add(d, -((day(d) - week + 7) % 7)),
    month = (d: string) => d.slice(0, 7) + "-01",
    shift = (d: string, n: number) => {
      let t = dt(month(d));
      t.setUTCMonth(t.getUTCMonth() + n);
      return t.toISOString().slice(0, 10);
    };
  let list = habits.filter((h) => !filter || filter === h.id),
    rows = filter ? history(list, dates, end) : all,
    tail = rows.at(-1)!,
    weekly = rows.slice(-7),
    prev = rows.slice(-14, -7),
    monthly = rows.filter((r) => r.d >= month(end)),
    prior = rows.filter((r) => r.d >= shift(end, -1) && r.d < month(end)),
    summary = stats(rows);
  // Each log edit replaces just its own habit. Keep the unchanged histories.
  const histories = React.useMemo(() => new WeakMap<Habit, Row[]>(), [dates]);
  let individual = React.useMemo(
    () =>
      habits
        .map((h) => {
          let data = histories.get(h);
          if (!data) {
            data = history([h], dates, end);
            histories.set(h, data);
          }
          return {
            h,
            data,
            ...stats(data),
            ...(data.at(-1) && {
              current: data.at(-1)!.streak,
              long: data.at(-1)!.best,
            }),
            gain: stats(data.slice(-7)).rate - stats(data.slice(-14, -7)).rate,
          };
        })
        .filter((x) => x.n)
        .sort((a, b) => b.rate - a.rate),
    [habits, start, end],
  );
  function notify(s: string) {
    toast(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => toast(""), 3200);
  }
  const synced = useRef(initial);
  const [connection, statusText] = state("Cloud synced");
  const [push, setPush] = state(false);
  useEffect(() => {
    if (!cloud || !account) return;
    enabled()
      .then(setPush)
      .catch(() => notify("Could not check push status"));
    let reading = false;
    async function poll() {
      if (reading || pending || failed || (!desktop && document.hidden)) return;
      reading = true;
      try {
        const version = rev;
        const row = await readCloud(version);
        if (!pending && !failed && rev === version) {
          if (row) {
            synced.current = row.data;
            rev = row.rev;
            set(row.data);
          }
          statusText("Cloud synced");
        }
      } catch {
        statusText("Sync unavailable");
      } finally {
        reading = false;
      }
    }
    const id = setInterval(poll, 8000);
    window.addEventListener("focus", poll);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", poll);
    };
  }, []);
  function save(patch: any, message = "Saved") {
    let next = { ...db, ...patch };
    set(next);
    open("");
    if (message) notify(message);
    if (!account) {
      try {
        localStorage.demo = JSON.stringify(next);
      } catch {
        failed = true;
        tick(Date.now());
      }
    } else {
      pending++;
      if (cloud) statusText("Syncing…");
      queue = queue
        .then(async () => {
          if (failed) return;
          if (cloud) {
            let result = await commit(db, next, synced.current, rev);
            rev = result.rev;
            synced.current = result.data;
            if (pending === 1) {
              set(result.data);
              statusText("Cloud synced");
            }
          } else rev = (await api("save", { data: next, rev })).rev;
        })
        .catch(() => {
          failed = true;
          tick(Date.now());
        })
        .finally(() => {
          pending--;
        });
    }
  }
  useEffect(() => {
    pick(end);
  }, [end]);
  function nav(i: number, d = end) {
    go(i);
    pick(d);
    select("");
    toggle(false);
    open("");
    window.scrollTo(0, 0);
  }
  function change(h: Habit, value: number, d = date) {
    let next = habits.map((x) =>
      x === h ? { ...h, log: { ...h.log, [d]: value } } : x,
    );
    const scheduledToday = scheduled(h, d);
    const unchanged =
      d === end &&
      scheduledToday &&
      h.status === "Active" &&
      (h.log[d] || 0) >= scheduledToday.goal === value >= scheduledToday.goal;
    let earned = unchanged
      ? []
      : awards(history(next, dates, end)).filter(
          (b, i) => b.date && !badges[i].date,
        );
    save(
      { habits: next },
      earned.length
        ? "🏆 " + earned.map((b) => b.name).join(" · ")
        : value
          ? "Progress recorded"
          : "Completion undone",
    );
  }
  function editor(h = habit(-1, end)) {
    edit(h);
    open("habit");
  }
  let time = new Date(now).toLocaleTimeString("en-GB", {
      timeZone: db.zone,
      hour: "2-digit",
      minute: "2-digit",
    }),
    hour = +time.slice(0, 2);
  let reminders = [
    ...last.list
      .filter(
        (h) =>
          h.time && h.time <= time && !(h.log[end] >= scheduled(h, end).goal),
      )
      .map((h) => ["Habit", h.time + " · " + h.name]),
    ["Daily", last.n - last.done + " remaining today"],
    [
      "Streak",
      last.streak +
        " day streak · " +
        (last.done === last.n ? "All clear" : "Finish today’s habits"),
    ],
    ["Weekly", stats(all.slice(-7)).rate + "% over the last week"],
    [
      "Challenge",
      db.challenges.filter((c) => end < add(c.start, c.length) && !c.log[end])
        .length + " open challenges today",
    ],
  ].filter(([k]) => db.alerts.includes(k));
  useEffect(() => {
    let i = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(i);
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (
      (!cloud || desktop) &&
      db.browser &&
      window.Notification?.permission === "granted"
    )
      for (let [k, s] of reminders) {
        let key = JSON.stringify([account, end, k, k === "Habit" ? s : ""]);
        if (
          !localStorage[key] &&
          (k === "Habit" ||
            (hour >= 18 && (k !== "Weekly" || day(end) === week)))
        ) {
          new Notification("HabitFlow • " + k, { body: s });
          localStorage[key] = "1";
        }
      }
  }, [now, db]);
  let selected = history(habits, [date], end)[0];
  function arrow(n: number) {
    return (
      <button
        aria-label={n < 0 ? "Previous" : "Next"}
        onClick={() =>
          pick(
            view === "Month" && page === 4 ? shift(date, n) : add(date, 7 * n),
          )
        }
      >
        {n < 0 ? <ChevronLeft /> : <ChevronRight />}
      </button>
    );
  }
  function habitRow(h: Habit, manage = false) {
    let v = manage ? h : scheduled(h, date),
      value = h.log[date] || 0,
      ok = value >= v.goal;
    return (
      <div className="habit row" key={h.id}>
        <Icon h={h} />
        <button
          className="detail"
          onClick={() => {
            nav(2);
            select(h.id);
          }}
        >
          <strong>{h.name}</strong>
          <small>
            {h.cat} · {manage ? "" : value + "/"}
            {v.goal} {v.unit}
          </small>
        </button>
        <span className="fire">
          <Flame />
          {individual.find((x) => x.h === h)?.current || 0}
        </span>
        {manage ? (
          <button onClick={() => editor(h)}>Edit</button>
        ) : (
          <>
            <button
              title="Log quantity"
              aria-label={"Log " + h.name}
              disabled={date > end}
              onClick={() => {
                edit(h);
                open("Log quantity");
              }}
            >
              <Ellipsis />
            </button>
            <button
              disabled={date > end}
              className={"check " + (ok ? "ok" : "")}
              aria-label={(ok ? "Undo " : "Complete ") + h.name}
              onClick={() => change(h, ok ? 0 : v.goal)}
            >
              {ok && <Check />}
            </button>
          </>
        )}
      </div>
    );
  }
  function tabs(items: string[], current: string, fn: any) {
    return (
      <div className="tabs">
        {items.map((s) => (
          <button
            key={s}
            className={s === current ? "on" : ""}
            onClick={() => fn(s)}
          >
            {s}
          </button>
        ))}
      </div>
    );
  }
  function metrics(items: any[]) {
    return (
      <div className="grid">
        {items.map(([k, v]) => (
          <section key={k}>
            <small>{k}</small>
            <h2>{v}</h2>
          </section>
        ))}
      </div>
    );
  }
  function compare(label: string, a: Row[], b: Row[]) {
    let x = stats(a),
      y = stats(b);
    return (
      <section>
        <h3>{label}</h3>
        {a.length <= 7 && x.n > 0 && (
          <small>
            Daily average ·{" "}
            {Math.round(
              a.reduce((s, r) => s + r.rate, 0) / a.filter((r) => r.n).length,
            )}
            %
          </small>
        )}
        <h2>{x.n ? x.rate + "%" : "—"}</h2>
        {x.done} completed · {x.n - x.done} incomplete · {x.perfect} perfect
        days
        <p>
          {y.n
            ? "Previously " + y.rate + "% · " + (x.rate - y.rate) + " pp"
            : "No previous records"}
        </p>
        <small>
          Best day ·{" "}
          {a.filter((r) => r.n).sort((a, b) => b.rate - a.rate)[0]?.d || "—"}
        </small>
      </section>
    );
  }
  function meter(name: string, value: number) {
    return (
      <div className="meter" key={name}>
        <div className="row">
          {name}
          <b>{value}%</b>
        </div>
        <progress value={value} max="100" />
      </div>
    );
  }
  let chart = (arr: Row[]) =>
    arr.map((r) => ({
      ...r,
      x: arr.length <= 7 ? days[day(r.d)] : r.d.slice(5),
    }));
  let report = period === "Month" ? monthly : weekly;
  let months =
    page === 2 || page === 8
      ? [...new Set(rows.map((r) => r.d.slice(0, 7)))].map((x) => ({
          x,
          ...stats(rows.filter((r) => r.d.startsWith(x))),
        }))
      : [];
  let isDark = (db as any).plannerDark ?? true;
  return (
    <main className={(menu ? "fold " : "") + (isDark ? "dark" : "")}>
      {menu && <div className="veil" onClick={() => toggle(false)} />}
      <aside>
        <div className="brand">
          <i>
            <Layers />
          </i>
          HABITFLOW
        </div>
        {pages.map((s, i) => {
          let I = icons[i];
          return (
            <React.Fragment key={s}>
              {[0, 5, 9].includes(i) && (
                <label>
                  {i === 0 ? "Overview" : i === 5 ? "Personal" : "Account"}
                </label>
              )}
              <button
                title={s}
                className={page === i ? "on" : ""}
                onClick={() => nav(i)}
              >
                <I />
                <span>{s}</span>
              </button>
            </React.Fragment>
          );
        })}
      </aside>
      <article>
        <header className="row">
          <button aria-label="Toggle navigation" onClick={() => toggle(!menu)}>
            <PanelLeft />
          </button>
          <strong className="word">
            <Layers /> HabitFlow
          </strong>
          <nav
            style={
              {
                "--tab": Math.max(0, tabPages.indexOf(page)),
              } as React.CSSProperties
            }
          >
            {tabPages.map((id, i) => (
              <button
                key={id}
                aria-label={"Go to " + pages[id]}
                aria-current={page === id ? "page" : undefined}
                className={page === id ? "active" : ""}
                onClick={() => {
                  if (
                    !document.startViewTransition ||
                    matchMedia("(max-width: 990px), (pointer: coarse)")
                      .matches ||
                    matchMedia("(prefers-reduced-motion: reduce)").matches ||
                    id === page
                  ) {
                    nav(id);
                    return;
                  }
                  document.startViewTransition(() => flushSync(() => nav(id)));
                }}
              >
                {["Today", "Week", end.slice(0, 4), "Maps", "Notes", "Me"][i]}
              </button>
            ))}
          </nav>
          <time>{time}</time>
          {account ? (
            <button
              className="profile"
              title={db.name + " · " + (cloud ? connection : account)}
              onClick={() => open("Account")}
            >
              <i>
                {db.photo ? (
                  <img src={db.photo} alt="Profile" />
                ) : (
                  db.name.slice(0, 2).toUpperCase()
                )}
              </i>
              <span>
                {db.name}
                <small>
                  {cloud && account
                    ? failed
                      ? "Unsaved changes"
                      : connection
                    : account || "Demo account"}
                </small>
              </span>
              <ChevronRight />
            </button>
          ) : (
            <button className="demo" onClick={() => open("Account")}>
              Demo account
            </button>
          )}
          <button
            aria-label="Theme"
            onClick={() => save({ plannerDark: !isDark }, "")}
          >
            {isDark ? <Sun /> : <Moon />}
          </button>
          <button
            aria-label="Notifications"
            onClick={() => open("Notifications")}
          >
            <Bell />
          </button>
          <button
            aria-label="Add habit"
            className="primary"
            onClick={() => editor()}
          >
            <Plus />
            Add habit
          </button>
        </header>
        <div className="content" key={page}>
          {failed && (
            <section role="alert">
              Changes could not be saved. Export your data in Settings before
              reloading.
            </section>
          )}
          {[0, 10, 11].includes(page) ? (
            <Planner
              key={end}
              {...{
                db,
                end,
                last,
                save,
                change,
                nav,
                page,
                habitRow,
                individual,
                weekStart,
                select,
                time,
              }}
            />
          ) : (
            <h1>{pages[page]}</h1>
          )}
          {page === 1 && (
            <section>
              {tabs(["Active", "Paused", "Archived"], status, show)}
              {habits
                .filter((h) => h.status === status)
                .map((h) => habitRow(h, true))}
              {!habits.some((h) => h.status === status) && (
                <p>No {status.toLowerCase()} habits yet.</p>
              )}
            </section>
          )}
          {[2, 3, 8].includes(page) && (
            <>
              {page === 2 && (
                <select
                  aria-label="Habit filter"
                  value={filter}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="">All habits</option>
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              )}
              {page === 8 && (
                <div className="row">
                  {tabs(["Week", "Month"], period, choose)}
                  <button
                    onClick={() =>
                      download(
                        "habitflow.csv",
                        "Date,Scheduled,Done,Incomplete,Rate,Streak\n" +
                          report
                            .map((r) =>
                              [
                                r.d,
                                r.n,
                                r.done,
                                r.n - r.done,
                                r.rate,
                                r.streak,
                              ].join(","),
                            )
                            .join("\n"),
                      )
                    }
                  >
                    CSV
                  </button>
                  <button onClick={() => window.print()}>Print / PDF</button>
                </div>
              )}
              {!summary.n && (
                <p>Your first scheduled habit will start your history.</p>
              )}
              {page === 3 ? (
                <>
                  {metrics([
                    ["Days tracked", dates.length],
                    ["Completions", tail.total],
                    ["Perfect days", tail.perfect],
                    ["Longest streak", tail.best],
                  ])}
                  <section>
                    <h2>Growth score · {summary.rate}/100</h2>
                    <p>
                      Completed targets divided by scheduled targets across your
                      history, rounded to 100 points. Rest days are excluded.
                    </p>
                    Best month ·{" "}
                    {months
                      .filter((x) => x.n)
                      .sort((a, b) => b.rate - a.rate)[0]?.x || "—"}
                  </section>
                  <div className="pair">
                    {compare(
                      "Current vs first month",
                      monthly,
                      rows.filter((r) => r.d.startsWith(start.slice(0, 7))),
                    )}
                    {compare("Last 7 days vs previous 7", weekly, prev)}
                  </div>
                  <section>
                    <h3>Growth timeline</h3>
                    {badges
                      .filter((b) => b.date)
                      .sort((a, b) => a.date!.localeCompare(b.date!))
                      .map((b) => (
                        <p key={b.name}>
                          <Trophy /> {b.date} · {b.name}
                        </p>
                      ))}
                    {!tail.total && (
                      <p>Finish a habit to earn your first milestone.</p>
                    )}
                  </section>
                </>
              ) : (
                <>
                  {page === 2
                    ? metrics([
                        ["Completion rate", summary.rate + "%"],
                        ["Targets met", summary.done],
                        ["Current streak", tail.streak],
                        ["Best streak", tail.best],
                      ])
                    : metrics([
                        ["Habits", new Set(report.flatMap((r) => r.list)).size],
                        ["Completed", stats(report).done],
                        ["Incomplete", stats(report).n - stats(report).done],
                        [
                          "Peak streak in period",
                          Math.max(...report.map((r) => r.streak)),
                        ],
                      ])}
                  <div className="pair">
                    {(page === 2 || period === "Week") &&
                      compare("Last 7 days", weekly, prev)}
                    {(page === 2 || period === "Month") &&
                      compare("Month to date", monthly, prior)}
                  </div>
                  <section>
                    <h3>
                      Daily completion ·{" "}
                      {page === 8 ? report[0].d : "Last 30 days"} to {end}
                    </h3>
                    <Chart
                      line
                      data={chart(page === 8 ? report : rows.slice(-30))}
                    />
                  </section>
                  {page === 2 && (
                    <>
                      <div className="pair">
                        <section>
                          <h3>Weekly performance</h3>
                          <Chart data={chart(weekly)} />
                          {weekly.map((r) => (
                            <small key={r.d}>
                              {days[day(r.d)]} · {r.done} done · {r.n - r.done}{" "}
                              incomplete · {r.rate}%
                            </small>
                          ))}
                        </section>
                        <section>
                          <h3>Monthly trend</h3>
                          <Chart line data={months.slice(-12)} />
                        </section>
                      </div>
                      <section>
                        <h3>Balance by category · last 30 days</h3>
                        <ResponsiveContainer width="100%" height={265}>
                          <RadarChart
                            outerRadius="64%"
                            data={cats.map((cat) => ({
                              category:
                                cat === "Personal development" ? "Growth" : cat,
                              completion: stats(
                                individual
                                  .filter((x) => x.h.cat === cat)
                                  .flatMap((x) => x.data.slice(-30)),
                              ).rate,
                            }))}
                          >
                            <PolarGrid stroke="var(--edge)" />
                            <PolarAngleAxis
                              dataKey="category"
                              tick={{ fill: "var(--muted)", fontSize: 10 }}
                            />
                            <PolarRadiusAxis
                              domain={[0, 100]}
                              tick={false}
                              axisLine={false}
                            />
                            <Radar
                              isAnimationActive={
                                !matchMedia(
                                  "(prefers-reduced-motion: reduce), (max-width: 990px), (pointer: coarse)",
                                ).matches
                              }
                              animationDuration={520}
                              name="Completion %"
                              dataKey="completion"
                              fill="#53d893"
                              fillOpacity={0.42}
                              stroke="var(--purple)"
                            />
                            <Tooltip
                              contentStyle={{ background: "var(--card)" }}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </section>
                      <section>
                        <h3>Consistency · 365 days</h3>
                        <div className="heat">
                          {range(add(end, -364), 365).map((d) => {
                            let r = rows.find((r) => r.d === d);
                            return (
                              <button
                                key={d}
                                title={
                                  d +
                                  " · " +
                                  (r?.n ? r.done + "/" + r.n : "Rest")
                                }
                                style={{
                                  background: r?.n
                                    ? "rgba(52,195,132," +
                                      (0.14 + (0.86 * r.rate) / 100) +
                                      ")"
                                    : "var(--edge)",
                                }}
                                onClick={() => nav(4, d)}
                              />
                            );
                          })}
                        </div>
                        <small>
                          Choose a day to see all habits · Darker squares mean
                          higher completion.
                        </small>
                      </section>
                      <div className="pair">
                        <section>
                          <h3>Category performance</h3>
                          {[...new Set(list.map((h) => h.cat))].map((c) =>
                            meter(
                              c,
                              stats(
                                history(
                                  list.filter((h) => h.cat === c),
                                  dates,
                                  end,
                                ),
                              ).rate,
                            ),
                          )}
                        </section>
                        <section>
                          <h3>Consistency distribution</h3>
                          <Chart
                            label="Days"
                            data={["0%", "1–49%", "50–99%", "100%"].map(
                              (x, i) => ({
                                x,
                                Days: rows.filter(
                                  (r) =>
                                    r.n &&
                                    (r.rate === 0
                                      ? 0
                                      : r.rate < 50
                                        ? 1
                                        : r.rate < 100
                                          ? 2
                                          : 3) === i,
                                ).length,
                              }),
                            )}
                          />
                        </section>
                      </div>
                    </>
                  )}
                  <section>
                    <h3>Habit comparison</h3>
                    {individual
                      .filter((x) => !filter || x.h.id === filter)
                      .map((x) => ({
                        ...x,
                        ...stats(
                          page === 8 ? x.data.slice(-report.length) : x.data,
                        ),
                      }))
                      .sort((a, b) => b.rate - a.rate)
                      .map((x) =>
                        meter(x.h.name + " · " + x.done + "/" + x.n, x.rate),
                      )}
                  </section>
                </>
              )}
              {individual.length > 0 && (
                <section>
                  <h3>Personal insights · All habits</h3>
                  <p>
                    {individual[0].h.name} leads at {individual[0].rate}%
                    overall.
                  </p>
                  {individual
                    .filter((x) => x.gain > 0 && stats(x.data.slice(-14, -7)).n)
                    .sort((a, b) => b.gain - a.gain)
                    .slice(0, 3)
                    .map((x) => (
                      <p key={x.h.id}>
                        {x.h.name} improved by {x.gain} percentage points this
                        week.
                      </p>
                    ))}
                </section>
              )}
            </>
          )}
          {page === 4 && (
            <>
              <section>
                <div className="row">
                  {arrow(-1)}
                  <h3>{fmt(date, { month: "long", year: "numeric" })}</h3>
                  {arrow(1)}
                  {tabs(["Month", "Week"], view, mode)}
                  <button onClick={() => pick(end)}>Today</button>
                </div>
                <div className="calendar">
                  {range(weekStart(date), 7).map((d) => (
                    <small key={d}>{days[day(d)]}</small>
                  ))}
                  {history(
                    habits,
                    range(
                      weekStart(view === "Week" ? date : month(date)),
                      view === "Week" ? 7 : 42,
                    ),
                    end,
                  ).map((r) => (
                    <button
                      key={r.d}
                      title={r.d}
                      className={
                        (r.d === date ? "selected " : "") +
                        (r.n
                          ? r.d > end
                            ? ""
                            : r.rate === 100
                              ? "green"
                              : r.done
                                ? "on"
                                : "miss"
                          : "")
                      }
                      onClick={() => pick(r.d)}
                    >
                      {+r.d.slice(-2)}
                      {db.journal[r.d] ? " •" : ""}
                      <small>{r.n ? r.done + "/" + r.n : "–"}</small>
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <div className="row">
                  <h3>
                    {date} · {selected.done}/{selected.n}
                  </h3>
                  <button className="link" onClick={() => nav(7, date)}>
                    Journal
                  </button>
                </div>
                {selected.list.map((h) => habitRow(h))}
                {!selected.n && <p>Rest day</p>}
              </section>
            </>
          )}
          {page === 5 && (
            <div className="pair">
              {badges.map((b) => (
                <section key={b.name}>
                  <div className="row">
                    {b.date ? <Trophy color="#ecaa42" /> : <Lock />}
                    <h3>{b.name}</h3>
                  </div>
                  <p>
                    {b.date
                      ? "Unlocked " + b.date
                      : b.k === "comeback"
                        ? "Finish a perfect day after a missed day"
                        : b.value +
                          " / " +
                          b.n +
                          " " +
                          ({
                            total: "completions",
                            best: "day streak",
                            perfect: "perfect days",
                          }[b.k] || "")}
                  </p>
                  <progress max={b.n} value={b.value} />
                </section>
              ))}
            </div>
          )}
          {page === 6 && (
            <>
              <section>
                <h3>Join a daily challenge</h3>
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    let f = new FormData(e.currentTarget);
                    save({
                      challenges: [
                        {
                          name: f.get("name"),
                          length: +String(f.get("length")),
                          start: end,
                          log: {},
                        },
                        ...db.challenges,
                      ],
                    });
                  }}
                >
                  <input
                    name="name"
                    required
                    pattern=".*\S.*"
                    placeholder="Custom daily task"
                  />
                  <input
                    type="number"
                    name="length"
                    defaultValue="7"
                    min="1"
                    max="365"
                    required
                    aria-label="Days"
                  />
                  <button className="primary">Join</button>
                </form>
                <div className="row">
                  {[
                    "Reading",
                    "Fitness",
                    "Early rising",
                    "Coding",
                    "Mindfulness",
                  ].map((name, i) => {
                    let length = [7, 30, 21, 30, 14][i];
                    return (
                      <button
                        key={name}
                        className="on"
                        disabled={db.challenges.some(
                          (c) =>
                            c.name === name && end < add(c.start, c.length),
                        )}
                        onClick={() =>
                          save({
                            challenges: [
                              { name, length, start: end, log: {} },
                              ...db.challenges,
                            ],
                          })
                        }
                      >
                        {name} · {length} days
                      </button>
                    );
                  })}
                </div>
              </section>
              <h3>My challenges & history</h3>
              {db.challenges.map((c, i) => {
                let left = c.length - (+dt(end) - +dt(c.start)) / 86400000;
                return (
                  <section key={i}>
                    {meter(
                      c.name,
                      Math.round(
                        (100 * Object.values(c.log).filter(Boolean).length) /
                          c.length,
                      ),
                    )}
                    <p>
                      {c.start} ·{" "}
                      {left > 0 ? left + " days left including today" : "Ended"}
                    </p>
                    {left > 0 && (
                      <button
                        className="primary"
                        onClick={() =>
                          save({
                            challenges: db.challenges.map((x) =>
                              x !== c
                                ? x
                                : {
                                    ...x,
                                    log: { ...x.log, [end]: !x.log[end] },
                                  },
                            ),
                          })
                        }
                      >
                        {c.log[end] ? "Undo today" : "Complete today"}
                      </button>
                    )}
                  </section>
                );
              })}
            </>
          )}
          {page === 7 && (
            <div className="pair">
              <section>
                <input
                  aria-label="Entry date"
                  type="date"
                  value={date}
                  onChange={(e) => e.target.value && pick(e.target.value)}
                />
                <form
                  key={date}
                  onSubmit={(e) => {
                    e.preventDefault();
                    save({
                      journal: {
                        ...db.journal,
                        [date]: Object.fromEntries(
                          new FormData(e.currentTarget),
                        ),
                      },
                    });
                  }}
                >
                  <label>
                    Mood
                    <select name="Mood" defaultValue={db.journal[date]?.Mood}>
                      {[
                        "Calm",
                        "Happy",
                        "Focused",
                        "Tired",
                        "Sad",
                        "Anxious",
                      ].map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                  {["Reflection", "Achievements", "Challenges", "Notes"].map(
                    (k) => (
                      <label key={k}>
                        {k}
                        <textarea
                          name={k}
                          defaultValue={db.journal[date]?.[k]}
                        />
                      </label>
                    ),
                  )}
                  <button className="primary">Save entry</button>
                </form>
              </section>
              <section>
                <h3>Journal history</h3>
                <input
                  placeholder="Search entries"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
                {Object.keys(db.journal)
                  .sort()
                  .reverse()
                  .filter((d) =>
                    (d + JSON.stringify(db.journal[d]))
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  )
                  .map((d) => (
                    <button className="habit" key={d} onClick={() => pick(d)}>
                      {d} · {db.journal[d].Mood}
                    </button>
                  ))}
              </section>
            </div>
          )}
          {page === 9 && (
            <div className="pair">
              <section>
                <h3>Profile & preferences</h3>
                {cloud && account && (
                  <p>
                    {cloudUsername
                      ? "Username · " + cloudUsername
                      : "Cloud email · " + account}{" "}
                    <br />
                    Your display name can be changed below.
                  </p>
                )}
                <Photo
                  src={db.photo}
                  name={db.name}
                  view={() => open("Profile photo")}
                  update={async (photo) => {
                    if (failed) return false;
                    save({ photo }, "");
                    await queue;
                    return !failed;
                  }}
                />
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    let f = new FormData(e.currentTarget);
                    save({
                      name: String(f.get("name")).trim() || db.name,
                      zone: f.get("zone"),
                      week: Number(f.get("week")),
                    });
                  }}
                >
                  <label>
                    Name
                    <input
                      required
                      name="name"
                      maxLength={40}
                      defaultValue={db.name}
                    />
                  </label>
                  <label>
                    Time zone
                    <select name="zone" defaultValue={db.zone}>
                      {[
                        ...new Set([
                          db.zone,
                          "UTC",
                          ...Intl.supportedValuesOf("timeZone"),
                        ]),
                      ].map((z) => (
                        <option key={z}>{z}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Week starts
                    <select name="week" defaultValue={week}>
                      {days.map((d, i) => (
                        <option value={i} key={i}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="primary">Save preferences</button>
                </form>
                <button onClick={() => save({ plannerDark: !isDark })}>
                  Use {isDark ? "light" : "dark"} mode
                </button>
                <button onClick={() => open("Account")}>
                  Account settings
                </button>
                <button
                  onClick={() => download("flow.json", JSON.stringify(db))}
                >
                  Export data
                </button>
              </section>
              <section>
                <h3>Reminders</h3>
                <p>
                  {cloud && !desktop
                    ? "Enable push on each device for reminders while the app is closed."
                    : navigator.userAgent.includes("Electron")
                      ? "Closing the window keeps HabitFlow running in the system tray. Until you quit,"
                      : "While HabitFlow is open,"}{" "}
                  habit reminders follow your chosen times. Summaries start at 6
                  PM. Weekly summaries follow your week start.
                </p>
                {["Habit", "Daily", "Streak", "Weekly", "Challenge"].map(
                  (k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={db.alerts.includes(k)}
                        onChange={(e) =>
                          save({
                            alerts: e.target.checked
                              ? [...db.alerts, k]
                              : db.alerts.filter((x) => x !== k),
                          })
                        }
                      />{" "}
                      {k}
                    </label>
                  ),
                )}
                <button
                  className="on"
                  onClick={async () => {
                    if (cloud && !desktop) {
                      if (!account) return open("Account");
                      try {
                        await pushToggle(!push);
                        setPush(!push);
                        notify(
                          push
                            ? "Push disabled"
                            : "Push enabled on this device",
                        );
                      } catch (e) {
                        notify(
                          e instanceof Error ? e.message : "Push setup failed",
                        );
                      }
                      return;
                    }
                    if (db.browser) return save({ browser: false });
                    if (
                      window.Notification &&
                      (await Notification.requestPermission()) === "granted"
                    )
                      save({ browser: true });
                    else notify("Browser notifications unavailable or denied");
                  }}
                >
                  {(cloud && !desktop ? push : db.browser)
                    ? "Disable"
                    : "Enable"}{" "}
                  {desktop ? "desktop" : "browser"} notifications
                </button>
              </section>
            </div>
          )}
        </div>
      </article>
      <dialog ref={dialog} onCancel={() => open("")}>
        <div className="row">
          <h3>
            {modal === "habit"
              ? habits.some((h) => h.id === draft?.id)
                ? "Edit habit"
                : "Add habit"
              : modal}
          </h3>
          <button aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
        </div>
        {modal === "Profile photo" && (
          <img
            className="fullPhoto"
            src={db.photo}
            alt={db.name + " profile photo"}
          />
        )}
        {modal === "Password recovery" && (
          <Recovery back={() => open("Account")} />
        )}
        {modal === "Account" &&
          (account ? (
            <>
              <Photo
                src={db.photo}
                name={db.name}
                view={() => open("Profile photo")}
              />
              <p>Signed in as {account}</p>
              {cloud && (
                <>
                  <p>
                    {cloudUsername
                      ? "Username · " + cloudUsername
                      : "Cloud email · " + account}
                  </p>
                  <button onClick={() => open("Password recovery")}>
                    Reset password by email
                  </button>
                </>
              )}
              <button className="link" onClick={() => nav(9)}>
                Edit profile
              </button>
              <button
                onClick={async () => {
                  await queue;
                  if (cloud) {
                    try {
                      await logout();
                    } catch {
                      notify("Sign out failed. Check your connection.");
                      return;
                    }
                  } else await api("logout");
                  location.reload();
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <AccountForm api={api} />
          ))}
        {modal === "Notifications" && (
          <>
            {reminders.map(([k, s], i) => (
              <p key={i}>{s}</p>
            ))}
            {!reminders.length && <p>You're all caught up.</p>}
            <button className="link" onClick={() => nav(9)}>
              Manage reminders
            </button>
          </>
        )}
        {modal === "Log quantity" && draft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change(draft, Number(new FormData(e.currentTarget).get("value")));
            }}
          >
            <label>
              {draft.name} · {date}
              <input
                type="number"
                name="value"
                min="0"
                step="any"
                required
                defaultValue={draft.log[date] || 0}
              />
            </label>
            <button className="primary">Save progress</button>
          </form>
        )}
        {modal === "habit" &&
          draft &&
          (() => {
            let h = draft,
              old = habits.find((x) => x.id === h.id),
              patch = (p: any) => edit({ ...h, ...p });
            return (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!h.days || !h.name.trim() || !h.unit.trim())
                    return notify("Enter name, unit and schedule");
                  if (old) {
                    let { past, log, ...version } = old;
                    h = {
                      ...h,
                      past: [
                        ...past.filter((v) => v.until < end),
                        { ...version, until: end },
                      ],
                    };
                  }
                  save(
                    {
                      habits: old
                        ? habits.map((x) => (x === old ? h : x))
                        : [...habits, h],
                    },
                    old ? "Habit updated" : "Habit added",
                  );
                  show(h.status);
                  pick(end);
                }}
              >
                <div className="habit row">
                  <Icon h={h} />
                  <b>{h.name || "Your new habit"}</b>
                  <small>
                    {h.goal} {h.unit}
                  </small>
                </div>
                {!old && (
                  <select
                    aria-label="Template"
                    value=""
                    onChange={(e) => edit(habit(+e.target.value, end))}
                  >
                    <option value="-1">Start with a template</option>
                    {templates.map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
                <label>
                  Habit name
                  <input
                    required
                    maxLength={65}
                    value={h.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                </label>
                <div className="row">
                  {symbols.map((I, i) => (
                    <button
                      type="button"
                      key={i}
                      aria-label={"Icon " + i}
                      className={i === h.icon ? "on" : ""}
                      onClick={() => patch({ icon: i })}
                    >
                      <I />
                    </button>
                  ))}
                </div>
                <div className="row">
                  {colors.map((color) => (
                    <button
                      type="button"
                      key={color}
                      aria-label={color}
                      style={{
                        background: color,
                        color: "white",
                        width: 30,
                        height: 30,
                      }}
                      onClick={() => patch({ color })}
                    >
                      {h.color === color && <Check />}
                    </button>
                  ))}
                </div>
                <div className="pair">
                  <label>
                    Category
                    <select
                      value={h.cat}
                      onChange={(e) => patch({ cat: e.target.value })}
                    >
                      {cats.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Status
                    <select
                      value={h.status}
                      onChange={(e) => patch({ status: e.target.value })}
                    >
                      {["Active", "Paused", "Archived"].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Daily target
                    <input
                      type="number"
                      min=".01"
                      step="any"
                      required
                      value={h.goal || ""}
                      onChange={(e) => patch({ goal: +e.target.value })}
                    />
                  </label>
                  <label>
                    Unit
                    <input
                      value={h.unit}
                      required
                      onChange={(e) => patch({ unit: e.target.value })}
                    />
                  </label>
                  <label>
                    Start date
                    <input
                      type="date"
                      required
                      min="1900-01-01"
                      max="2100-01-01"
                      value={h.start}
                      onChange={(e) => patch({ start: e.target.value })}
                    />
                  </label>
                  <label>
                    Reminder
                    <input
                      type="time"
                      value={h.time}
                      onChange={(e) => patch({ time: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Repeat every N days on enabled weekdays
                  <input
                    type="number"
                    required
                    min="1"
                    max="365"
                    value={h.every || ""}
                    onChange={(e) => patch({ every: +e.target.value })}
                  />
                </label>
                <div className="row">
                  {days.map((s, i) => (
                    <button
                      type="button"
                      key={s}
                      className={h.days.includes(String(i)) ? "on" : ""}
                      onClick={() =>
                        patch({
                          days: h.days.includes(String(i))
                            ? h.days.replace(String(i), "")
                            : h.days + i,
                        })
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="row">
                  <button className="primary">
                    {old ? "Save changes" : "Create habit"}
                  </button>
                  {old && (
                    <button
                      type="button"
                      onClick={() =>
                        confirm("Delete habit and all its history?") &&
                        save(
                          { habits: habits.filter((x) => x !== old) },
                          "Habit deleted",
                        )
                      }
                    >
                      Delete habit
                    </button>
                  )}
                </div>
              </form>
            );
          })()}
        {modal && msg && <output>{msg}</output>}
      </dialog>
      {!modal && msg && <output key={msg}>{msg}</output>}
    </main>
  );
}
async function boot() {
  try {
    let u = cloud ? await bootCloud() : await api("me");
    account = u?.id || "";
    rev = u?.rev || 0;
    let initial = u
      ? JSON.parse(u.data)
      : localStorage.demo
        ? JSON.parse(localStorage.demo)
        : fresh(undefined, true);
    if (!u) localStorage.demo = JSON.stringify(initial);
    createRoot(document.getElementById("root")!).render(
      recovering && cloud && account ? (
        <main>
          <dialog open>
            <Recovery reset back={() => location.replace("/")} />
          </dialog>
        </main>
      ) : (
        <App initial={initial} />
      ),
    );
  } catch {
    document.body.innerText =
      "Unable to load HabitFlow. Check your connection and refresh.";
  }
}
boot();
