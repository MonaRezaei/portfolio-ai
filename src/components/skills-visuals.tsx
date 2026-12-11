"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MAX_YEARS, hotTags, skillYears, sphereTags } from "@/data/skills";

/**
 * Rotating tag sphere (ported from the previous portfolio). Tags sit on a
 * Fibonacci sphere; it spins slowly, can be dragged, and pauses while off
 * screen. With reduced motion it does not spin by itself, but dragging still
 * turns it.
 */
export function SkillSphere({ hint }: { hint: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const tagRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const n = sphereTags.length;
    const pts = sphereTags.map((_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return { x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
    });

    let ax = 0.004;
    let ay = 0.006;
    let drag = false;
    let lx = 0;
    let ly = 0;
    let visible = true;
    let raf = 0;

    const rotate = (a: number, b: number) => {
      for (const p of pts) {
        // around the x axis by a, then around the y axis by b
        const y = p.y * Math.cos(a) - p.z * Math.sin(a);
        let z = p.y * Math.sin(a) + p.z * Math.cos(a);
        p.y = y;
        p.z = z;
        const x = p.x * Math.cos(b) + p.z * Math.sin(b);
        z = -p.x * Math.sin(b) + p.z * Math.cos(b);
        p.x = x;
        p.z = z;
      }
    };

    const draw = () => {
      const r = el.clientWidth * 0.38;
      pts.forEach((p, i) => {
        const tag = tagRefs.current[i];
        if (!tag) return;
        const scale = (p.z + 2) / 3;
        tag.style.transform = `translate(-50%, -50%) translate3d(${p.x * r}px, ${p.y * r}px, 0) scale(${scale})`;
        tag.style.opacity = String(0.25 + (0.75 * (p.z + 1)) / 2);
        tag.style.zIndex = String(Math.round(p.z * 100) + 100);
      });
    };

    const onDown = (e: PointerEvent) => {
      drag = true;
      lx = e.clientX;
      ly = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      ay = (e.clientX - lx) * 0.0025;
      ax = -(e.clientY - ly) * 0.0025;
      lx = e.clientX;
      ly = e.clientY;
      if (reduce) {
        rotate(ax, ay);
        draw();
      }
    };
    const onUp = () => {
      drag = false;
      el.style.cursor = "";
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    draw();

    if (!reduce) {
      const loop = () => {
        if (visible) {
          rotate(ax, ay);
          if (!drag) {
            ax += (0.004 - ax) * 0.02;
            ay += (0.006 - ay) * 0.02;
          }
          draw();
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [reduce]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={boxRef}
        aria-hidden="true"
        className="relative aspect-square w-full max-w-[440px] cursor-grab touch-pan-y select-none"
      >
        <div className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle_at_40%_35%,color-mix(in_oklab,var(--color-support)_55%,transparent),color-mix(in_oklab,var(--color-brand)_18%,transparent)_45%,transparent_70%)] blur-md" />
        {sphereTags.map((tag, i) => (
          <span
            key={tag}
            ref={(node) => {
              tagRefs.current[i] = node;
            }}
            dir="ltr"
            className={`absolute left-1/2 top-1/2 whitespace-nowrap rounded-lg border px-2.5 py-1 text-sm font-medium opacity-0 will-change-transform ${
              hotTags.has(tag) ? "border-transparent bg-action text-white" : "border-ink/10 bg-surface/85 text-ink"
            }`}
          >
            {tag}
          </span>
        ))}
      </div>
      <p className="text-sm text-ink-soft">{hint}</p>
    </div>
  );
}

/** Years-of-experience bars; they fill in once when scrolled into view. */
export function SkillBars({ labels }: { labels: string[] }) {
  const reduce = useReducedMotion();
  return (
    <ul className="flex flex-col gap-5">
      {skillYears.map((s, i) => (
        <li key={s.name} className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-center gap-4">
          <span className="font-semibold">{s.name}</span>
          <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-canvas-deep">
            <motion.span
              className="block h-full origin-left rounded-full bg-linear-to-r from-brand to-support rtl:origin-right rtl:bg-linear-to-l"
              style={{ width: `${Math.max(10, (s.years / MAX_YEARS) * 100)}%` }}
              initial={reduce ? false : { scaleX: 0.05 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1], delay: i * 0.06 }}
            />
          </span>
          <span className="text-sm text-ink-soft tabular-nums">{labels[i]}</span>
        </li>
      ))}
    </ul>
  );
}
