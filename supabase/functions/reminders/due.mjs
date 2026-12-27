export function due(db, now = new Date()) {
  const options = { timeZone: db.zone };
  const date = now.toLocaleDateString("sv-SE", options);
  const minute = now.toLocaleTimeString("en-GB", {
    ...options,
    hour: "2-digit",
    minute: "2-digit",
  });
  const weekday = new Date(date).getUTCDay();
  const recent = (t) =>
    t &&
    minute >= t &&
    Date.parse(date + "T" + minute + "Z") - Date.parse(date + "T" + t + "Z") <
      600000;
  const todo = db.habits.filter(
    (h) =>
      h.status === "Active" &&
      h.start <= date &&
      h.days.includes(weekday) &&
      ((Date.parse(date) - Date.parse(h.start)) / 86400000) % h.every === 0 &&
      !(h.log[date] >= h.goal),
  );
  let times = new Set();
  if (db.alerts.includes("Habit"))
    for (const h of todo) if (recent(h.time)) times.add(h.time);
  if (
    recent("18:00") &&
    db.alerts.some(
      (k) =>
        ((k === "Daily" || k === "Streak") && todo.length) ||
        (k === "Weekly" && weekday === db.week) ||
        (k === "Challenge" &&
          db.challenges.some(
            (c) =>
              date >= c.start &&
              Date.parse(date) - Date.parse(c.start) < c.length * 86400000 &&
              !c.log[date],
          )),
    )
  )
    times.add("18:00");
  return [...times].map((t) => date + " " + t);
}
export function trusted(endpoint) {
  const u = new URL(endpoint);
  return (
    u.protocol === "https:" &&
    !u.port &&
    !u.username &&
    !u.password &&
    /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(
      u.hostname,
    )
  );
}
