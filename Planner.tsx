import { WaterCup } from "./WaterCup";
import React, { useState, useEffect } from "react";
import { add, range, fmt, dt, Habit, scheduled } from "./model";
import {
  CalendarDays,
  Brain,
  Star,
  Droplets,
  Moon,
  Timer,
  BookOpen,
  Heart,
  Flame,
  Target,
  Check,
  ArrowRight,
  Sun,
  Smile,
  Frown,
  Meh,
  Laugh,
  Annoyed,
  PenLine,
  ListChecks,
  GripVertical,
  ChevronRight,
  ChevronLeft,
  Plus,
  X,
  RotateCcw,
} from "lucide-react";

import { FocusMap } from "./FocusMap";
import { moveTask } from "./moveTask";
type Task = { title: string; time: string; done: boolean };
function Focus({ day }) {
  const key = "focus-" + day;
  const [clock, set] = useState(() =>
    JSON.parse(sessionStorage.getItem(key) || '{"left":1500,"until":0}'),
  );
  const [now, tick] = useState(Date.now);
  const left = clock.until
    ? Math.max(0, Math.ceil((clock.until - now) / 1000))
    : clock.left;
  function update(seconds: number, running = false) {
    const next = {
      left: seconds,
      until: running ? Date.now() + seconds * 1000 : 0,
    };
    sessionStorage.setItem(key, JSON.stringify(next));
    tick(Date.now());
    set(next);
  }
  useEffect(() => {
    if (clock.until) {
      const id = setInterval(() => tick(Date.now()), 500);
      return () => clearInterval(id);
    }
  }, [clock.until]);
  return (
    <div className="timerBody">
      <div
        className="dial"
        style={{
          background:
            "conic-gradient(var(--purple) " + left / 15 + "%,var(--edge) 0)",
        }}
      >
        <span>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </span>
      </div>
      <div>
        <button
          className="mint"
          onClick={() => update(left || 1500, !clock.until || !left)}
        >
          {!left ? "Again" : clock.until ? "Pause" : "Start"}
        </button>
        <button onClick={() => update(1500)}>
          <RotateCcw /> Reset
        </button>
      </div>
    </div>
  );
}
function ProgressRing({ last, nav }) {
  const value = last.rate;

  return (
    <button
      className="ring"
      aria-label="Daily analytics"
      onClick={() => nav(2)}
    >
      <svg aria-hidden="true" viewBox="0 0 82 82">
        <circle
          cx="41"
          cy="41"
          r="39"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - value}
        />
      </svg>
      <span>
        {value}%
        <small>
          {last.done} of {last.list.length}
        </small>
      </span>
    </button>
  );
}
export function Planner({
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
}: any) {
  const days = db.planner || {},
    today = days[end] || {},
    tasks: Task[] = today.tasks || [],
    entry = db.journal[end] || {};
  const patch = (data, d = end) =>
    save({ planner: { ...days, [d]: { ...days[d], ...data } } }, "");
  const journal = (data) =>
    save({ journal: { ...db.journal, [end]: { ...entry, ...data } } }, "");
  const [offset, shift] = useState(0),
    [editing, edit] = useState<{ d: string; i: number; task: Task } | null>(
      null,
    );
  const week = range(add(weekStart(end), offset * 7), 7),
    year = end.slice(0, 4);
  function update(d: string, i: number, task?: Task) {
    const list: Task[] = [...(days[d]?.tasks || [])];
    if (task) list[i] = task;
    else list.splice(i, 1);
    patch({ tasks: list }, d);
  }
  function relocate(d: string, i: number, t: Task, to: string, hour: string) {
    const time =
      hour.length === 2 ? hour + ":" + (t.time.slice(3) || "00") : "";
    if (d === to && time === t.time) return;
    const moved = { ...t, time };
    if (d === to) {
      update(d, i, moved);
      return;
    }
    save(
      {
        planner: {
          ...days,
          [d]: { ...days[d], tasks: days[d].tasks.filter((_, j) => j !== i) },
          [to]: { ...days[to], tasks: [...(days[to]?.tasks || []), moved] },
        },
      },
      "Task moved",
    );
  }
  function taskButton(t: Task, i: number, d = end) {
    return (
      <div className="taskLine" key={i} data-done={t.done}>
        <button
          aria-label={(t.done ? "Reopen " : "Finish ") + t.title}
          onClick={() => update(d, i, { ...t, done: !t.done })}
        >
          {t.done && <Check />}
        </button>
        <button
          className={t.done ? "finished" : ""}
          onClick={() => edit({ d, i, task: t })}
        >
          {t.title}
          <small>{t.time}</small>
        </button>
        {page === 10 && (
          <button
            className="grip"
            aria-label={"Move " + t.title}
            title="Drag to a new time"
            onPointerDown={(e) =>
              moveTask(e, (to, hour) => relocate(d, i, t, to, hour))
            }
            onClick={(e) => {
              if (e.detail === 0) edit({ d, i, task: t });
            }}
          >
            <GripVertical />
          </button>
        )}
      </div>
    );
  }
  const popup = editing && (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={() => edit(null)}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!editing.task.title.trim()) return;
          update(editing.d, editing.i, editing.task);
          edit(null);
        }}
      >
        <div className="row">
          <h2>
            {fmt(editing.d, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </h2>
          <button
            type="button"
            aria-label="Cancel task"
            onClick={() => edit(null)}
          >
            <X />
          </button>
        </div>
        <label>
          Task
          <input
            required
            autoFocus
            value={editing.task.title}
            onChange={(e) =>
              edit({
                ...editing,
                task: { ...editing.task, title: e.target.value },
              })
            }
          />
        </label>
        <label>
          Time
          <input
            type="time"
            value={editing.task.time}
            onChange={(e) =>
              edit({
                ...editing,
                task: { ...editing.task, time: e.target.value },
              })
            }
          />
        </label>
        <div className="row">
          {days[editing.d]?.tasks?.[editing.i] && (
            <button
              type="button"
              onClick={() => {
                update(editing.d, editing.i);
                edit(null);
              }}
            >
              Delete
            </button>
          )}
          <button className="primary">Save task</button>
        </div>
      </form>
    </dialog>
  );
  if (page === 10)
    return (
      <div className="weekly">
        <div className="row">
          <h1>{fmt(week[0], { month: "long", year: "numeric" })}</h1>
          <div className="row">
            <button
              aria-label="Previous week"
              onClick={() => shift(offset - 1)}
            >
              <ChevronLeft />
            </button>
            <button onClick={() => shift(0)}>This week</button>
            <button aria-label="Next week" onClick={() => shift(offset + 1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="weekScroll">
          <div className="columns" key={offset}>
            {week.map((d) => {
              const list: Task[] = days[d]?.tasks || [];
              return (
                <div key={d} className={d === end ? "current" : ""}>
                  <strong>
                    {fmt(d, { weekday: "short", day: "numeric" })}
                  </strong>
                  {[
                    "Any time",
                    ...Array.from({ length: 24 }, (_, i) =>
                      String((i + 6) % 24).padStart(2, "0"),
                    ),
                  ].map((h) => (
                    <div className="slot" data-day={d} data-hour={h} key={h}>
                      <button
                        onClick={() =>
                          edit({
                            d,
                            i: list.length,
                            task: {
                              title: "",
                              time: h.length === 2 ? h + ":00" : "",
                              done: false,
                            },
                          })
                        }
                      >
                        {h.length === 2 ? h + ":00" : h}
                        <Plus />
                      </button>
                      {list.map(
                        (t, i) =>
                          (t.time.slice(0, 2) || "Any time") === h &&
                          taskButton(t, i, d),
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        {popup}
      </div>
    );
  if (page === 11)
    return <FocusMap {...{ individual, db, year, nav, select }} />;
  const due = last.list.map((h: Habit) => {
    const target = scheduled(h, end) || h;
    const value = h.log[end] || 0;
    return {
      h,
      title: h.name,
      time: target.time || "",
      value,
      target,
      done: value >= target.goal,
    };
  });
  const water = last.list.find((h: Habit) => /^glass(es)?$/i.test(h.unit)),
    book = last.list.find((h: Habit) => /^pages?$/i.test(h.unit));
  const value = (h, k) => (h ? h.log[end] || 0 : today[k] || 0);
  const glasses = value(water, "water"),
    pages = value(book, "pages"),
    goal = water?.goal || 8;
  function adjust(h, k, n) {
    const v = Math.max(0, value(h, k) + n);
    if (h) change(h, v, end);
    else patch({ [k]: v });
  }
  const sleep = today.sleep ?? 0,
    past = range(add(end, -6), 7);
  const panel = (area, I, title, body, extra: React.ReactNode = null) => (
    <div className={"pane " + area} style={{ gridArea: area }}>
      <div className="cap">
        <I />
        {title}
        <span />
        {extra}
      </div>
      {body}
    </div>
  );
  const progress =
    ((+dt(end) - +dt(year + "-01-01") + 86400000) /
      (+dt(+year + 1 + "-01-01") - +dt(year + "-01-01"))) *
    100;
  const top = individual[0];
  return (
    <div className="board">
      {popup}
      {panel(
        "dateBox",
        Sun,
        fmt(end, { weekday: "long" }),
        <>
          <div className="dateBody">
            <div>
              {fmt(end, { month: "short" })} <em>{Number(end.slice(-2))}</em>
            </div>
            <ProgressRing last={last} nav={nav} />
          </div>
          <div className="row">
            {year} progress <span>{progress.toFixed(1)}%</span>
          </div>
          <div className="track">
            <div style={{ width: progress + "%" }} />
          </div>
        </>,
        <button onClick={() => nav(4)}>
          <CalendarDays />
          {year}
        </button>,
      )}
      {panel(
        "brain",
        Brain,
        "Clear your head",
        <>
          <textarea
            aria-label="Brain dump"
            placeholder={"One thought per line…"}
            value={today.draft || ""}
            onChange={(e) => patch({ draft: e.target.value })}
          />
          <button
            className="mint"
            disabled={!today.draft?.trim()}
            onClick={() =>
              patch({
                draft: "",
                tasks: [
                  ...tasks,
                  ...today.draft
                    .split("\n")
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((title) => ({ title, time: "", done: false })),
                ],
              })
            }
          >
            Sort it <ArrowRight />
          </button>
        </>,
        <small>One per line</small>,
      )}
      {panel(
        "topThree",
        Star,
        "Top 3",
        <>
          {[0, 1, 2].map((i) =>
            tasks[i] ? (
              taskButton(tasks[i], i)
            ) : (
              <button
                key={i}
                className="placeholder"
                onClick={() =>
                  edit({
                    d: end,
                    i: tasks.length,
                    task: { title: "", time: "", done: false },
                  })
                }
              >
                <Plus />
                Add priority
              </button>
            ),
          )}
        </>,
      )}
      {panel(
        "todos",
        ListChecks,
        "Today’s tasks",
        <>
          <div className="taskList">
            {tasks.map((t, i) => taskButton(t, i))}
            {due.map(({ h, title, value, target, done }) => (
              <div key={h.id} className="taskLine linkedHabit" data-done={done}>
                <button
                  aria-label={
                    (done ? "Reopen habit task " : "Finish habit task ") + title
                  }
                  aria-pressed={done}
                  onClick={() => change(h, done ? 0 : target.goal, end)}
                >
                  {done && <Check />}
                </button>
                <button
                  className={done ? "finished" : ""}
                  onClick={() => {
                    nav(2);
                    select(h.id);
                  }}
                >
                  {title}
                  <small>
                    Habit · {value}/{target.goal} {target.unit}
                  </small>
                </button>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const el = e.currentTarget.elements.namedItem(
                "task",
              ) as HTMLInputElement;
              if (el.value.trim())
                update(end, tasks.length, {
                  title: el.value.trim(),
                  time: "",
                  done: false,
                });
              el.value = "";
            }}
          >
            <input
              name="task"
              aria-label="New task"
              placeholder="Add a task…"
            />
            <button aria-label="Add task">
              <Plus />
            </button>
          </form>
          <button className="next" onClick={() => nav(10)}>
            Up next{" "}
            <span>
              {[...tasks, ...due]
                .filter((t) => !t.done && t.time >= time)
                .sort((a, b) => a.time.localeCompare(b.time))[0]?.title ||
                "Plan your week"}
            </span>
            <ChevronRight />
          </button>
        </>,
        <small>
          {tasks.filter((t) => t.done).length + last.done} /{" "}
          {tasks.length + due.length}
        </small>,
      )}
      {panel(
        "waterBox",
        Droplets,
        "Water",
        <div className="waterBody">
          <WaterCup count={glasses} goal={goal} />
          <div>
            <b key={glasses}>{glasses}</b> / {goal}
            <div className="dots">
              {Array.from({ length: Math.min(12, goal) }, (_, i) => (
                <span className={i < glasses ? "lit" : ""} key={i} />
              ))}
            </div>
            <div className="steps">
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  aria-label={n > 0 ? "Add glass" : "Remove glass"}
                  onClick={() => adjust(water, "water", n)}
                >
                  {n > 0 ? "+" : "−"}
                </button>
              ))}
            </div>
          </div>
        </div>,
      )}
      {panel(
        "sleepBox",
        Moon,
        "Sleep",
        <>
          <div className="row">
            <div>
              <input
                className="hours"
                type="number"
                aria-label="Hours slept"
                min="0"
                max="24"
                step=".25"
                placeholder="–"
                value={today.sleep ?? ""}
                onChange={(e) =>
                  patch({
                    sleep:
                      e.target.value === ""
                        ? null
                        : Math.min(24, Math.max(0, +e.target.value)),
                  })
                }
              />{" "}
              h
            </div>
            <div className="steps">
              {[-0.25, 0.25].map((n) => (
                <button
                  aria-label={n > 0 ? "More sleep" : "Less sleep"}
                  key={n}
                  onClick={() =>
                    patch({ sleep: Math.max(0, Math.min(24, sleep + n)) })
                  }
                >
                  {n > 0 ? "+" : "−"}
                </button>
              ))}
            </div>
          </div>
          <div className="bars">
            {past.map((d) => (
              <div key={d} title={(days[d]?.sleep || 0) + " hours"}>
                <span
                  style={{
                    height: Math.min(38, 3 * (days[d]?.sleep || 0) + 3),
                  }}
                />
                {fmt(d, { weekday: "narrow" })}
              </div>
            ))}
          </div>
        </>,
      )}
      {panel("focusBox", Timer, "Focus", <Focus day={end} />)}
      {panel(
        "habitsBox",
        Check,
        "Habits",
        <div className="habitList">
          {last.list.map((h) => habitRow(h))}
          {!last.list.length && (
            <button onClick={() => nav(1)}>
              No habits due today · View habits
            </button>
          )}
        </div>,
        <button onClick={() => nav(1)}>
          View all <ChevronRight />
        </button>,
      )}
      {panel(
        "readingBox",
        BookOpen,
        "Reading",
        <>
          <input
            aria-label="Current book"
            placeholder="Book title"
            value={db.currentBook || ""}
            onChange={(e) => save({ currentBook: e.target.value }, "")}
          />
          <div>
            <b key={pages}>{pages}</b> / {book?.goal || 20} pages
          </div>
          <div className="steps">
            {[-1, 1, 5].map((n) => (
              <button key={n} onClick={() => adjust(book, "pages", n)}>
                {n > 0 ? "+" : ""}
                {n}
              </button>
            ))}
          </div>
        </>,
      )}
      {panel(
        "feeling",
        Heart,
        "Check-in",
        <>
          <small>Mood</small>
          <div className="choices">
            {[Frown, Annoyed, Meh, Smile, Laugh].map((I, i) => {
              const Mood = ["Sad", "Anxious", "Tired", "Calm", "Happy"][i];
              return (
                <button
                  key={Mood}
                  title={Mood}
                  aria-pressed={entry.Mood === Mood}
                  onClick={() => journal({ Mood })}
                >
                  <I />
                </button>
              );
            })}
          </div>
          <small>Energy</small>
          <div className="choices">
            {[1, 2, 3, 4, 5].map((energy) => (
              <button
                key={energy}
                title={"Energy " + energy}
                aria-pressed={today.energy >= energy}
                onClick={() => patch({ energy })}
              >
                <span style={{ height: energy * 3 }} />
              </button>
            ))}
          </div>
        </>,
      )}
      {panel(
        "best",
        Flame,
        "Streaks",
        <>
          {individual
            .slice()
            .sort((a, b) => b.current - a.current)
            .slice(0, 3)
            .map(({ h, current }) => (
              <button key={h.id} onClick={() => nav(3)}>
                {h.name}
                <span />
                {current} days
              </button>
            ))}
          {!top && "Complete a habit to start a streak."}
        </>,
      )}
      {panel(
        "lineBox",
        PenLine,
        "One line a day",
        <textarea
          aria-label="Daily reflection"
          placeholder="What’s worth remembering about today?"
          value={entry.Reflection || ""}
          onChange={(e) => journal({ Reflection: e.target.value })}
        />,
        <button onClick={() => nav(7)}>
          Journal <ArrowRight />
        </button>,
      )}
      {panel(
        "goalBox",
        Target,
        "Next goal",
        <button onClick={() => nav(5)}>
          <b>{last.streak >= 7 ? "Strong" : "Steady"}</b>
          {last.streak} day streak · View awards →
        </button>,
      )}
    </div>
  );
}
