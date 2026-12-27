import type { PointerEvent } from "react";
// Restrict touch capture to the grip so the rest of the calendar can still scroll.
export function moveTask(
  e: PointerEvent<HTMLButtonElement>,
  drop: (date: string, hour: string) => void,
) {
  if (!e.isPrimary || e.button !== 0) return;
  const grip = e.currentTarget,
    card = grip.closest<HTMLElement>(".taskLine")!,
    grid = grip.closest<HTMLElement>(".weekScroll")!;
  const box = card.getBoundingClientRect();
  const ghost = card.cloneNode(true) as HTMLElement;
  ghost.classList.add("floatingTask");
  ghost.setAttribute("inert", "");
  Object.assign(ghost.style, {
    left: box.left + "px",
    top: box.top + "px",
    width: box.width + "px",
  });
  document.querySelector("main")!.append(ghost);
  card.style.opacity = ".32";
  const { clientX: startX, clientY: startY, pointerId } = e;
  grip.setPointerCapture(pointerId);
  let x = startX,
    y = startY,
    target: HTMLElement | null = null,
    frame = 0;
  function refresh() {
    const bounds = grid.getBoundingClientRect();
    if (
      x >= bounds.left &&
      x <= bounds.right &&
      y >= bounds.top &&
      y <= bounds.bottom
    ) {
      grid.scrollBy(
        x < bounds.left + 32 ? -7 : x > bounds.right - 32 ? 7 : 0,
        y < bounds.top + 45 ? -6 : y > bounds.bottom - 32 ? 6 : 0,
      );
    }
    const next =
      document.elementFromPoint(x, y)?.closest<HTMLElement>(".slot") || null;
    if (next !== target) {
      target?.classList.remove("dropHere");
      target = next;
      target?.classList.add("dropHere");
    }
    frame = requestAnimationFrame(refresh);
  }
  grip.onpointermove = (ev) => {
    x = ev.clientX;
    y = ev.clientY;
    ghost.style.transform =
      "translate(" + (x - startX) + "px," + (y - startY) + "px)";
    if (!frame) refresh();
  };
  function finish(ev: globalThis.PointerEvent) {
    cancelAnimationFrame(frame);
    ghost.remove();
    card.style.opacity = "";
    target?.classList.remove("dropHere");
    grip.onpointermove =
      grip.onpointerup =
      grip.onlostpointercapture =
      grip.onpointercancel =
        null;
    if (ev.type === "pointerup" && frame) {
      const dest = document
        .elementFromPoint(ev.clientX, ev.clientY)
        ?.closest<HTMLElement>(".slot");
      if (dest?.dataset.day) drop(dest.dataset.day, dest.dataset.hour!);
    }
  }
  grip.onpointerup = grip.onpointercancel = grip.onlostpointercapture = finish;
}
