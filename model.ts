export const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const today = (timeZone = zone) =>
  new Date().toLocaleDateString("sv-SE", { timeZone });
export const dt = (d: string) => new Date(d + "T12:00:00Z"),
  add = (d: string, n: number) =>
    new Date(+dt(d) + 86400000 * n).toISOString().slice(0, 10),
  day = (d: string) => dt(d).getUTCDay(),
  range = (d: string, n: number) =>
    Array.from({ length: n }, (_, i) => add(d, i)),
  fmt = (
    d: string,
    o: any = {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    },
  ) => dt(d).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const cats = [
  "Health",
  "Fitness",
  "Learning",
  "Productivity",
  "Mindfulness",
  "Personal development",
  "Finance",
  "Lifestyle",
];
export const colors = [
  "#7864ed",
  "#37b58e",
  "#478ff6",
  "#f39b44",
  "#e773a3",
  "#16abc1",
  "#af69dc",
  "#ed7062",
];
export const templates = [
  "Morning meditation",
  "Drink water",
  "Read a book",
  "Workout",
  "Daily journaling",
  "Practice coding",
  "Wake up early",
  "Sleep before 11 PM",
  "Learn something new",
];
export function habit(i: number, start: string) {
  return {
    id: crypto.randomUUID(),
    name: templates[i] || "",
    cat: cats[[4, 0, 2, 1, 5, 3, 7, 0, 2][i] || 0],
    icon: i < 0 ? 0 : i,
    color: colors[[0, 2, 3, 1, 4, 6, 3, 0, 5][i] || 0],
    goal: [10, 8, 20, 30, 1, 30][i] || 1,
    unit: ["min", "glasses", "pages", "min", "entry", "min"][i] || "time",
    start,
    days: "0123456",
    every: 1,
    status: "Active",
    time: "",
    log: {} as Record<string, number>,
    past: [] as any[],
  };
}
export type Habit = ReturnType<typeof habit>;
export function fresh(name = "Alex Morgan", demo = false) {
  let end = today(),
    start = add(end, demo ? -364 : 0);
  let habits: Habit[] = [];
  if (demo)
    for (let i = 0; i < 8; i++) {
      let h = habit(i, add(start, i * 8));
      range(start, 365).forEach((d, j) => {
        if (
          d >= h.start &&
          (j === 364
            ? [0, 2, 3, 4, 6, 7].includes(i)
            : j > 360 ||
              (Math.sin(312 * j + 23 * i) * 10000) % 1 < 0.32 + j / 1000)
        )
          h.log[d] = h.goal;
      });
      habits.push(h);
    }
  return {
    name,
    start,
    zone,
    habits,
    dark: false,
    week: 1,
    photo: "",
    journal: {} as Record<string, any>,
    challenges: [] as any[],
    alerts: ["Habit"],
    browser: false,
  };
}
export function scheduled(h: Habit, d: string) {
  let v = h.past.find((x) => d < x.until) || h;
  if (v.status !== "Active" && h.log[d] > 0) {
    let original = h.past.find((x) => x.until === d && x.status === "Active");
    if (original) return original;
  }
  return v.status === "Active" &&
    d >= v.start &&
    v.days.includes(day(d)) &&
    (v.every === 1 || ((+dt(d) - +dt(v.start)) / 86400000) % v.every === 0)
    ? v
    : null;
}
export function history(habits: Habit[], days: string[], end: string) {
  let streak = 0,
    best = 0,
    total = 0,
    perfect = 0,
    comeback = false,
    miss = false;
  return days.map((d) => {
    let list = habits.filter((h) => scheduled(h, d)),
      n = list.length,
      done = list.filter((h) => h.log[d] >= scheduled(h, d).goal).length;
    total += done;
    if (n && done === n) {
      streak++;
      perfect++;
      if (miss) comeback = true;
    } else if (n && d < end) {
      miss = true;
      streak = 0;
    }
    best = Math.max(best, streak);
    return {
      d,
      n,
      done,
      list,
      rate: n ? Math.round((done * 100) / n) : 0,
      streak,
      best,
      total,
      perfect,
      comeback,
    };
  });
}
export type Row = ReturnType<typeof history>[number];
export function stats(rows: Row[]) {
  let done = 0,
    n = 0,
    perfect = 0;
  for (let r of rows) {
    done += r.done;
    n += r.n;
    if (r.n && r.n === r.done) perfect++;
  }
  return { done, n, perfect, rate: n ? Math.round((done * 100) / n) : 0 };
}
export function awards(rows: Row[]) {
  return [
    ...[1, 10, 100, 500].map((n) => [
      n === 1 ? "First Step" : n + " completions",
      "total",
      n,
    ]),
    ...[3, 7, 14, 30, 60, 100, 365].map((n, i) => [
      [
        "Momentum",
        "Seven-Day Warrior",
        "Two weeks",
        "Monthly Master",
        "Two months",
        "Century Club",
        "Full circle",
      ][i],
      "best",
      n,
    ]),
    ["Comeback Champion", "comeback", 1],
    ["Consistency Builder", "perfect", 10],
    ["Goal Crusher", "perfect", 100],
  ].map(([name, k, n]) => ({
    name,
    date: rows.find((r) => +r[k] >= +n)?.d,
    value: +rows.at(-1)![k],
    k,
    n: +n,
  }));
}
