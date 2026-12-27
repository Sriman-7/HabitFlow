import React from "react";

export function WaterCup({ count, goal }: { count: number; goal: number }) {
  const level = Math.min(1, Math.max(0, count / goal));
  const surface = level ? 102 - level * 86 : 110;
  const previous = React.useRef(count);
  const stream = React.useRef<SVGPathElement>(null);
  const cup = React.useRef<HTMLButtonElement>(null);
  const front = React.useRef<SVGGElement>(null);
  const back = React.useRef<SVGPathElement>(null);
  const spring = React.useRef({ frame: 0, time: 0, x: 0, v: 0 });
  const stop = React.useCallback(() => {
    const s = spring.current;
    cancelAnimationFrame(s.frame);
    s.frame = s.x = s.v = s.time = 0;
    front.current?.removeAttribute("transform");
    back.current?.removeAttribute("transform");
  }, []);
  React.useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", stop);
    return () => {
      media.removeEventListener("change", stop);
      stop();
    };
  }, [stop]);
  const jiggle = React.useCallback(
    (direction = 1) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const s = spring.current;
      // Push in the current direction on repeated taps. Keep displacement continuous.
      const sign = s.frame ? Math.sign(s.v || -s.x) || direction : direction;
      s.v = sign * Math.min(23, Math.abs(s.v) + 18);
      if (s.frame) return;
      s.time = performance.now();
      function animate(now: number) {
        // Exact damped spring step, independent of the screen refresh rate.
        const dt = Math.max(0, (now - s.time) / 1000),
          frequency = 14,
          damping = 2.35;
        s.time = now;
        const decay = Math.exp(-damping * dt),
          c = Math.cos(frequency * dt),
          sin = Math.sin(frequency * dt);
        const a = s.x,
          b = (s.v + damping * a) / frequency;
        s.x = decay * (a * c + b * sin);
        s.v = decay * frequency * (b * c - a * sin) - damping * s.x;
        if (Math.abs(s.x) + Math.abs(s.v) / frequency < 0.018) {
          stop();
          return;
        }
        const tilt = 25 * Math.tanh(s.x);
        front.current?.setAttribute("transform", "rotate(" + tilt + " 36 0)");
        back.current?.setAttribute(
          "transform",
          "rotate(" + -tilt * 0.48 + " 36 0)",
        );
        s.frame = requestAnimationFrame(animate);
      }
      s.frame = requestAnimationFrame(animate);
    },
    [stop],
  );
  React.useEffect(() => {
    const changed = count !== previous.current;
    const adding = count > previous.current;
    previous.current = count;
    // Preserve the phase of an active wave across repeated taps.
    if (!level || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    if (changed) jiggle(adding ? 1 : -1);
    const jet = stream.current;
    if (jet) {
      const running = jet
        .getAnimations()
        .filter((a) => a.playState === "running");
      if (!adding) running.forEach((a) => a.cancel());
      else if (!running.length)
        jet.animate(
          [
            { strokeDashoffset: 1, opacity: 0 },
            { strokeDashoffset: 0, opacity: 0.96, offset: 0.32 },
            { strokeDashoffset: 0, opacity: 0.84, offset: 0.6 },
            { strokeDashoffset: -1, opacity: 0 },
          ],
          { duration: 460, easing: "ease-out" },
        );
    }
    for (const effect of cup.current?.getAnimations({ subtree: true }) ?? []) {
      if (
        effect instanceof CSSAnimation &&
        ["tide", "fizz"].includes(effect.animationName) &&
        effect.playState === "finished"
      )
        effect.play();
    }
  }, [level, count, jiggle]);
  return (
    <button
      type="button"
      title={level ? "Tap to jiggle the water" : "Add a glass first"}
      disabled={!level}
      onClick={() => jiggle()}
      className="tumbler"
      ref={cup}

      aria-label={count + " of " + goal + " glasses"}
    >
      <svg viewBox="0 0 72 112" aria-hidden="true">
        <defs>
          <linearGradient id="crystal">
            <stop stopColor="#ffffff" stopOpacity=".54" />
            <stop offset=".13" stopColor="#c4f7ff" stopOpacity=".14" />
            <stop offset=".56" stopColor="#abecff" stopOpacity=".04" />
            <stop offset=".89" stopColor="#d8ffff" stopOpacity=".32" />
            <stop offset="1" stopColor="#ffffff" stopOpacity=".65" />
          </linearGradient>
          <linearGradient id="pool" x2="0" y2="1">
            <stop stopColor="#91ffef" />
            <stop offset=".42" stopColor="#25cfe1" />
            <stop offset="1" stopColor="#0874c2" />
          </linearGradient>
          <clipPath id="inside">
            <path d="M7 10H65L58 94Q58 101 36 101T14 94Z" />
          </clipPath>
        </defs>
        <path
          d="M4 8Q36 0 68 8L61 97Q61 107 36 107T11 97Z"
          fill="url(#crystal)"
          stroke="#bbf7ff"
          strokeWidth="1.5"
        />
        <g clipPath="url(#inside)">
          <path
            ref={stream}
            className="pourJet"
            d={"M35 6 Q34 14 36 " + (surface + 4)}
            pathLength="1"
            strokeDasharray="1"
            strokeWidth="5"
            strokeLinecap="round"
            stroke="#7afaff"
            fill="none"
            opacity="0"
          />
          <g
            className="fillLevel"
            style={{ transform: "translateY(" + surface + "px)" }}
          >
            <g className="slosh">
              <path
                ref={back}
                fill="#16b9d6"
                d="M-30 1 Q-12 -10 6 1 T42 1 T78 1 T114 1 V115H-30Z"
              />
              <g ref={front} className="surfaceSwing">
                <g className="waveFront">
                  <path
                    d="M-72 0 q18 -8 36 0t36 0t36 0t36 0t36 0t36 0V115H-72Z"
                    fill="url(#pool)"
                    stroke="#daffff"
                    strokeWidth="1.6"
                  />
                </g>
              </g>
              {[18, 33, 49, 26, 43].map((x, i) => (
                <circle
                  className="air"
                  key={x}
                  cx={x}
                  cy={Math.min(69 - i * 10, (101 - surface) * 0.85)}
                  r={1 + (i % 3) * 0.5}
                  fill="#ebffff"
                  style={{ animationDelay: i * 0.095 + "s" }}
                />
              ))}
            </g>
          </g>
        </g>
        <ellipse
          cx="36"
          cy="8"
          rx="32"
          ry="5"
          fill="#eaffff22"
          stroke="#dcffff"
          strokeWidth="1.6"
        />
        <path
          d="M10 16L15 76M61 20L59 46M20 101Q36 106 52 101"
          stroke="#fff"
          strokeOpacity=".72"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
