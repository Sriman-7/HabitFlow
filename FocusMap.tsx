import React, { useState, useRef, useLayoutEffect } from "react";
import { Orbit, Target, ChevronLeft } from "lucide-react";

export function FocusMap({ individual, db, year, nav, select }) {
  const active = individual.filter((x) => x.h.status === "Active");
  const groups = [...new Set<string>(active.map((x) => x.h.cat))];
  const [chosen, choose] = useState("");
  const [page, setPage] = useState(0);
  const map = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const habits = active.filter((x) => x.h.cat === chosen);
  const category = habits.length ? chosen : "";
  function expand(next: string, el: HTMLElement) {
    origin.current = el.getBoundingClientRect();
    setPage(0);
    choose(next);
  }
  useLayoutEffect(() => {
    const from = origin.current;
    origin.current = null;
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = map.current!.querySelector<HTMLElement>(
      category ? ".hub" : ".returnNode",
    );
    if (!to) return;
    const box = to.getBoundingClientRect();
    const dx = from.left + from.width / 2 - box.left - box.width / 2,
      dy = from.top + from.height / 2 - box.top - box.height / 2;
    to.animate(
      [
        {
          translate: dx + "px " + dy + "px",
          scale: String(from.width / box.width),
          boxShadow: "0 0 65px #7df9af",
        },
        { translate: "0px 0px", scale: "1", boxShadow: "0 0 45px #7df9af66" },
      ],
      { duration: 620, easing: "cubic-bezier(.22,.8,.18,1)" },
    );
  }, [category]);
  const [previous, setPrevious] = useState("");
  const back = () => {
    setPrevious(category);
    expand("", map.current!.querySelector(".hub")!);
  };
  const slice = habits.slice(page * 6, page * 6 + 6);
  return (
    <div className={"mind " + (category ? "expanded" : "")} ref={map}>
      {category ? (
        <>
          <button className="backMap" onClick={back}>
            <ChevronLeft />
            All areas
          </button>
          <button className="hub" onClick={back}>
            <Target />
            {category}
          </button>
          <div key={category + page} className="branches">
            {slice.map(({ h, current }, i) => {
              const right = i % 2 === 0;
              const count = Math.ceil((slice.length - (right ? 0 : 1)) / 2);
              const y = 50 + (Math.floor(i / 2) - (count - 1) / 2) * 25;
              const x = right ? 84 : 16;
              return (
                <React.Fragment key={h.id}>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path
                      pathLength="1"
                      style={{ animationDelay: 350 + i * 80 + "ms" }}
                      d={
                        "M50 50 C" +
                        (right ? 72 : 28) +
                        " 50 " +
                        (right ? 60 : 40) +
                        " " +
                        y +
                        " " +
                        x +
                        " " +
                        y
                      }
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  <button
                    className="leaf"
                    style={{
                      left: x + "%",
                      top: y + "%",
                      animationDelay: 580 + i * 80 + "ms",
                    }}
                    onClick={() => {
                      nav(2);
                      select(h.id);
                    }}
                  >
                    <strong>{h.name}</strong>
                    <small>{current || 0} day streak</small>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
          {habits.length > 6 && (
            <button
              className="moreMap"
              onClick={() => setPage((page + 1) % Math.ceil(habits.length / 6))}
            >
              More habits →
            </button>
          )}
        </>
      ) : (
        <>
          <div className="hub">
            <Orbit />
            {db.name.split(" ")[0]}’s
            <br />
            {year} focus
          </div>
          {groups.map((cat, i) => {
            const a = (2 * Math.PI * i) / groups.length - Math.PI / 2,
              x = 50 + 36 * Math.cos(a),
              y = 50 + 37 * Math.sin(a);
            const count = active.filter((v) => v.h.cat === cat).length;
            return (
              <React.Fragment key={cat}>
                <svg
                  style={{ animationDelay: 90 + i * 55 + "ms" }}
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <line
                    x1="50"
                    y1="50"
                    x2={x}
                    y2={y}
                    stroke="currentColor"
                    strokeDasharray=".5 1"
                    strokeWidth=".22"
                  />
                </svg>
                <button
                  className={"node " + (cat === previous ? "returnNode" : "")}
                  style={
                    {
                      left: x + "%",
                      top: y + "%",
                      animationDelay: 90 + i * 55 + "ms",
                      "--from-x": 50 - x + "cqw",
                      "--from-y": 50 - y + "cqh",
                    } as React.CSSProperties
                  }
                  onClick={(e) => expand(cat, e.currentTarget)}
                >
                  <Target />
                  {cat}
                  <small>
                    {count} habit{count === 1 ? "" : "s"}
                  </small>
                </button>
              </React.Fragment>
            );
          })}
          {!groups.length && (
            <button className="emptyMap" onClick={() => nav(1)}>
              Add habits to populate your map →
            </button>
          )}
        </>
      )}
    </div>
  );
}
