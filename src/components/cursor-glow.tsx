"use client";

import { useEffect, useRef } from "react";

/**
 * Soft mint light that follows the mouse across the whole page. It sits behind
 * all content (styles: `.cursor-glow` in globals.css), so it tints the page
 * background, not text or cards. The hero's WebGL background covers it and has
 * its own pointer light (Velaris `glowColor`), so the light is continuous.
 * Mouse/trackpad only; with reduced motion it jumps to the pointer instead of easing.
 */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const cur = { ...target };
    let raf = 0;

    const apply = () => {
      el.style.setProperty("--x", `${cur.x}px`);
      el.style.setProperty("--y", `${cur.y}px`);
    };
    const tick = () => {
      cur.x += (target.x - cur.x) * 0.15;
      cur.y += (target.y - cur.y) * 0.15;
      apply();
      const settled = Math.abs(target.x - cur.x) < 0.5 && Math.abs(target.y - cur.y) < 0.5;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      target.x = e.clientX;
      target.y = e.clientY;
      el.style.opacity = "1";
      if (reduce) {
        Object.assign(cur, target);
        apply();
      } else if (!raf) {
        raf = requestAnimationFrame(tick);
      }
    };
    const onLeave = () => {
      el.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="cursor-glow pointer-events-none fixed inset-0 -z-10 opacity-0 transition-opacity duration-500"
    />
  );
}
