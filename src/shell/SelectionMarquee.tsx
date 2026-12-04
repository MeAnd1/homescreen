// The Windows drag-select rectangle: press the left mouse button on empty
// wallpaper and drag. Purely cosmetic — desktop icons under the rectangle light
// up while dragging and nothing is actually selected. Mouse only, so a finger
// on a phone still scrolls and taps as before.
//
// The rectangle's geometry is written straight to the DOM on every move rather
// than into React state (CONVENTIONS pitfall 2), and icon highlights are a
// data attribute React does not own, so a re-render mid-drag cannot wipe them.

// #region Setup
import { useEffect, useRef } from "react";
import "./SelectionMarquee.css";
// #endregion

// #region Config
// Windows' SM_CXDRAG default: a plain click must not flash a 1px rectangle.
const DRAG_THRESHOLD_PX = 4;
const ICON_SELECTOR = ".desktop-icons > .icon-tile";
// #endregion

// #region Component
function SelectionMarquee() {
  const areaRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    const box = boxRef.current;
    const desktop = area?.parentElement;
    if (!area || !box || !desktop) return;

    let startX = 0;
    let startY = 0;
    let dragging = false;
    let icons: { element: HTMLElement; rect: DOMRect }[] = [];

    const onPointerMove = (event: PointerEvent) => {
      // A missed pointerup (Ctrl+click opening the context menu on a Mac) must
      // not leave the rectangle following a released mouse.
      if ((event.buttons & 1) === 0) return endDrag();
      const bounds = area.getBoundingClientRect();
      const x = Math.min(Math.max(event.clientX, bounds.left), bounds.right - 1);
      const y = Math.min(Math.max(event.clientY, bounds.top), bounds.bottom - 1);
      if (!dragging && Math.hypot(x - startX, y - startY) < DRAG_THRESHOLD_PX) return;
      if (!dragging) {
        dragging = true;
        desktop.classList.add("desktop--marquee-dragging");
        box.hidden = false;
      }

      const left = Math.min(x, startX);
      const top = Math.min(y, startY);
      const right = Math.max(x, startX);
      const bottom = Math.max(y, startY);
      box.style.transform = `translate(${left - bounds.left}px, ${top - bounds.top}px)`;
      box.style.width = `${right - left + 1}px`;
      box.style.height = `${bottom - top + 1}px`;

      for (const { element, rect } of icons) {
        const touches =
          rect.left <= right && rect.right >= left && rect.top <= bottom && rect.bottom >= top;
        element.toggleAttribute("data-marquee", touches);
      }
    };

    const endDrag = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("blur", endDrag);
      dragging = false;
      box.hidden = true;
      desktop.classList.remove("desktop--marquee-dragging");
      for (const { element } of icons) element.removeAttribute("data-marquee");
      icons = [];
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.target !== desktop || event.pointerType !== "mouse" || event.button !== 0) return;
      startX = event.clientX;
      startY = event.clientY;
      // Icons do not move during a drag, so measure them once.
      icons = [...desktop.querySelectorAll<HTMLElement>(ICON_SELECTOR)].map((element) => ({
        element,
        rect: element.getBoundingClientRect(),
      }));
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);
      window.addEventListener("blur", endDrag);
    };

    desktop.addEventListener("pointerdown", onPointerDown);
    return () => {
      desktop.removeEventListener("pointerdown", onPointerDown);
      endDrag();
    };
  }, []);

  return (
    <div ref={areaRef} className="selection-marquee-area" aria-hidden="true">
      <div ref={boxRef} className="selection-marquee" hidden />
    </div>
  );
}

export default SelectionMarquee;
// #endregion
