"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/*
 * Changes from the original component:
 * - Right-to-left aware: in an RTL page the grid is mirrored (first card on the
 *   right) and each card rises from the mirrored corner. Read from the computed
 *   `direction` of the panel.
 * - `shade` prop for the in-flight shading color (was hard-coded #040a26).
 * - Cards can link somewhere (`href`). Once a card has landed the whole card is
 *   clickable and lifts on hover; for keyboard and screen readers the card
 *   list (visually hidden) holds real links that appear when focused.
 *   `linkData` adds data-* attributes to those links (e.g. data-select-service).
 * - 10 curl strips per card instead of 24 (see SEG), and the light fills the card as a tinted layer instead of a
 *   masked second copy of the face (see Face), for a smooth frame rate.
 * - trigger="view": instead of being scrubbed by the scroll, the whole deal
 *   plays on its own (in `duration` ms) once the section comes into view, with
 *   flights overlapping more for a smoother, quicker deal. On phones the landed
 *   stack then scrolls with the page.
 * - In Firefox the cards fly flat, without the curl (see noCurl).
 */

export type DealCard = {
  /** The card's face. It fills the card, so size type with container units (cqw) if you like. It's drawn twice:
   *  plain, and filled with the light while it flies. Colour it with var(--deal-bg), var(--deal-ink) and
   *  var(--deal-mute) (with your own fallbacks) and the filled copy picks up the light's colours. */
  content: ReactNode;
  /** What screen readers hear for this card. */
  label: string;
  /** Where the card leads. The whole card becomes a link once it has landed. */
  href?: string;
  /** Open the link in a new tab. */
  external?: boolean;
  /** Extra data-* attributes for the card's links, e.g. { "data-select-service": "bot" }. */
  linkData?: Record<`data-${string}`, string>;
};

type Props = {
  cards: DealCard[];
  /** Grid columns on wider screens. Phones get one, full width, and scroll through it. */
  columns?: number;
  /** Card height as a share of its width. */
  aspect?: number;
  /** Corner radius of the cards, in pixels. */
  radius?: number;
  /** Height of the section, in screens. More is slower. */
  length?: number;
  /** The light: cards fill with it as they fly in and drain to plain a beat after landing, and it glows through the
   *  gaps after them, following the pointer. */
  tint?: string;
  /** Text colour on a card while it's filled with the light. */
  tintInk?: string;
  /** Shading on the cards while they turn in flight. */
  shade?: string;
  /** How far the cards curl in flight, in degrees across the card. */
  curl?: number;
  /** Share of the screen kept free above and below the grid. */
  headroom?: number;
  footroom?: number;
  /** "scroll": the deal follows the scroll position (original). "view": it plays once, on its own, when the
   *  section comes into view. */
  trigger?: "scroll" | "view";
  /** With trigger="view": how long the whole deal takes, in milliseconds. */
  duration?: number;
  /** Layers inside the pinned screen, under the cards. They can read --p (scroll progress), --form (how many have
   *  landed, 0 to 1) and --pan (how far a phone's stack has scrolled up, in pixels). */
  children?: ReactNode;
  className?: string;
};

// Strips per card, so the curl reads as one smooth bend. The original used 24; each strip holds a full copy of
// the card face (plus the masked light copy), so 24 meant hundreds of 3D layers repainted every frame and the
// deal stuttered. 10 still bends smoothly at a fraction of the cost.
const SEG = 10;
const HALF = SEG / 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** A card's face: plain, the same face filled with the light under a soft mask, and the shading. */
function Face({ card }: { card: DealCard }) {
  return (
    <>
      <div className="absolute inset-0">{card.content}</div>
      {/* The light filling the card from the top right corner: it grows to fill the card and shrinks back to drain
        it, its edge a wide soft curve. The original drew a second, light-coloured copy of the face through a mask
        here; repainting that copy in every curl strip on every frame made the deal stutter, so this is a plain
        tinted layer with the same shape (the face shows faintly through it while it's full). */}
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: 0.9,
          background:
            "radial-gradient(circle at 100% 0%, var(--tint) calc(var(--fill) * 150% - 40%), transparent calc(var(--fill) * 150%))",
        }}
      />
      {/* The light spans the whole card in every strip, so it reads as one surface. */}
      <span className="pointer-events-none absolute inset-0" style={{ background: "var(--shade)", opacity: "var(--sh)" }} />
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          background: "linear-gradient(270deg, var(--shade), transparent 45%)",
          opacity: "var(--edge-r)",
        }}
      />
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          background: "linear-gradient(90deg, var(--shade), transparent 45%)",
          opacity: "var(--edge-l)",
        }}
      />
    </>
  );
}

/** One strip of a card: its slice of the face, and the next strip hinged on its far edge. */
function Strip({ card, side, k }: { card: DealCard; side: 1 | -1; k: number }) {
  const a = side > 0 ? 0.5 + k / SEG : 0.5 - (k + 1) / SEG;
  const b = 1 - a - 1 / SEG;
  // Each strip overlaps its neighbours by a pixel, so no hairline shows between them.
  const pct = (v: number) => `calc(${(v * 100).toFixed(3)}% - 1px)`;
  const turn =
    side > 0
      ? `rotateY(calc(var(--r) * ${k === 0 ? 0.5 : 1}deg))`
      : `rotateY(calc(var(--l) * ${k === 0 ? -0.5 : -1}deg))`;
  return (
    <div
      className="absolute top-0 h-full [transform-style:preserve-3d]"
      style={{
        width: k === 0 ? `${100 / SEG}%` : "100%",
        ...(side > 0
          ? { left: k === 0 ? "50%" : "100%", transformOrigin: "0 50%" }
          : { right: k === 0 ? "50%" : "100%", transformOrigin: "100% 50%" }),
        transform: turn,
      }}
    >
      <div
        className="absolute top-0 h-full overflow-hidden"
        style={{
          left: `${(-a * SEG * 100).toFixed(3)}%`,
          width: `${SEG * 100}%`,
          borderRadius: "var(--radius)",
          clipPath: `inset(0 ${pct(b)} 0 ${pct(a)})`,
        }}
      >
        <Face card={card} />
      </div>
      {k + 1 < HALF && (
        <div className="absolute inset-0 [transform-style:preserve-3d]">
          <Strip card={card} side={side} k={k + 1} />
        </div>
      )}
    </div>
  );
}

/**
 * Cards dealt into a grid on the wind. As you scroll, one card after another rises from the lower corner on its
 * side of the grid, nearly edge on, turned and curled on its inner edge like a sheet of paper, tinted by the light,
 * filling with the light as it rises, then untwists and flattens into its cell, and the light drains out of it
 * with a soft curved edge as the next one lands. The light behind the grid grows as the cards land and, once they're down, follows the pointer,
 * glowing through the gaps between them.
 */
export function CardDeal({
  cards,
  columns = 2,
  aspect = 0.6,
  radius = 24,
  length = 3.6,
  tint = "#0a45ff",
  tintInk = "#ffffff",
  shade = "#040a26",
  curl = 100,
  headroom = 0.16,
  footroom = 0.12,
  trigger = "scroll",
  duration = 1800,
  children,
  className = "",
}: Props) {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const settings = useRef({
    columns,
    aspect,
    length,
    curl,
    headroom,
    footroom,
    trigger,
    duration,
  });
  useEffect(() => {
    settings.current = { columns, aspect, length, curl, headroom, footroom, trigger, duration };
  });

  useEffect(() => {
    const sec = section.current!;
    const pane = panel.current!;
    const els = [...pane.querySelectorAll<HTMLDivElement>("[data-card]")];
    const light = pane.querySelector<HTMLDivElement>("[data-light]")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Firefox splits the touching 3D strips of a curled card into pieces and draws hairline seams where they
    // meet (light lines across the card in flight). There the card flies flat: one face, no strips, no seams.
    const noCurl = reduced || /firefox\//i.test(navigator.userAgent);
    const n = els.length;
    let raf = 0;
    let then = performance.now();
    let P = -1;
    let W = 0;
    let H = 0;
    let size = { w: 0, h: 0 };
    let grid: { x: number; y: number }[] = [];
    let overflow = 0;
    let side: number[] = []; // which corner each card comes from: -1 lower left, 1 lower right
    let box = { x: 0, y: 0, w: 0, h: 0 };
    const glow = { x: 0, y: 0, tx: 0, ty: 0, on: 0 };
    let startedAt: number | null = null; // trigger="view": when the deal started playing
    let pan = 0;

    const layout = () => {
      W = pane.clientWidth;
      H = pane.clientHeight;
      const { columns, aspect, length, headroom, footroom } = settings.current;
      // 1 for left-to-right pages, -1 for right-to-left: mirrors the grid and the corners the cards come from.
      const dir = getComputedStyle(pane).direction === "rtl" ? -1 : 1;
      // Phones get one column at full width; when that's taller than the screen the section grows and the stack
      // scrolls up as the cards land, so every card is seen arriving.
      const phone = W < 640;
      const cols = phone ? 1 : Math.min(columns, n);
      const rows = Math.ceil(n / cols);
      const gap = phone ? 14 : Math.min(22, Math.max(12, W * 0.014));
      const availW = Math.min(W * 0.9, 1100);
      const availH = H * (1 - headroom - footroom);
      const w = phone
        ? Math.min(availW, 520)
        : Math.min((availW - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows / aspect);
      size = { w, h: w * aspect };
      const totalW = cols * w + (cols - 1) * gap;
      const totalH = rows * size.h + (rows - 1) * gap;
      overflow = Math.max(0, totalH - availH);
      const top = H * headroom + Math.max(0, (availH - totalH) / 2) - H / 2;
      // Cards in the left half of the grid rise from the lower left corner, the rest from the lower right; in one
      // column they take turns.
      side = els.map((_, i) => dir * (cols === 1 ? (i % 2 ? 1 : -1) : i % cols < cols / 2 ? -1 : 1));
      grid = els.map((_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return {
          x: dir * (-totalW / 2 + c * (w + gap) + w / 2),
          y: top + r * (size.h + gap) + size.h / 2,
        };
      });
      box = { x: -totalW / 2, y: top, w: totalW, h: totalH };
      els.forEach((el) => {
        el.style.width = `${w}px`;
        el.style.height = `${size.h}px`;
        el.style.margin = `${-size.h / 2}px 0 0 ${-w / 2}px`;
      });
      pane.style.perspective = `${Math.max(900, W * 1.1)}px`;
      sec.style.height = `calc(${length} * 100svh + ${Math.round(overflow * 1.6)}px)`;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const { curl, trigger, duration } = settings.current;
      const timed = trigger === "view";

      const rect = sec.getBoundingClientRect();
      const scrolled = clamp(-rect.top / Math.max(1, rect.height - H));
      // timed: progress is time since the section came into view; otherwise it's the scroll position
      const target = reduced ? 1 : timed ? (startedAt === null ? 0 : clamp((now - startedAt) / duration)) : scrolled;
      P = timed || P < 0 ? target : P + (target - P) * (1 - Math.exp(-dt * 7));
      pane.style.setProperty("--p", P.toFixed(4));

      // One card after another: each starts STEP after the last and takes FLIGHT to land.
      // Each flight is long and the next starts well before it ends, so two cards are usually in the air.
      // Timed deals overlap the flights more, so the deal is quicker and smoother; the last card lands at 72%
      // of the time, leaving the rest for the light to drain out of the cards.
      const START = timed ? 0 : 0.04;
      const OVERLAP = timed ? 0.22 : 0.32;
      const SPAN = timed ? 0.72 : 0.8 - START;
      const FLIGHT = n > 1 ? SPAN / (1 + (n - 1) * OVERLAP) : SPAN;
      const STEP = FLIGHT * OVERLAP;
      // Phones: a stack taller than the screen scrolls up as the cards land (scroll mode) or with the page
      // once they're down (timed mode).
      let panTarget: number;
      if (timed) {
        panTarget = overflow * smooth(scrolled);
      } else {
        const pt = clamp((P - (START + FLIGHT * 0.8)) / (0.95 - (START + FLIGHT * 0.8)));
        panTarget = overflow * smooth(pt);
      }
      pan = timed ? pan + (panTarget - pan) * (1 - Math.exp(-dt * 12)) : panTarget;
      pane.style.setProperty("--pan", pan.toFixed(1));

      let landed = 0;
      els.forEach((el, i) => {
        const g = { x: grid[i].x, y: grid[i].y - pan };
        const s = side[i];
        const run = reduced ? 9 : (P - START - i * STEP) / FLIGHT;
        const t = clamp(run);
        // Rising from below its own corner, almost straight up into the cell, fast then settling.
        const e = 1 - (1 - t) ** 1.45;
        const u = 1 - e;
        const from = {
          x: g.x + s * W * 0.2,
          y: H / 2 + size.h * 0.75 + H * 0.08,
        };
        const via = { x: g.x + s * W * 0.03, y: g.y + H * 0.3 };
        const x = u * u * from.x + 2 * u * e * via.x + e * e * g.x;
        const y = u * u * from.y + 2 * u * e * via.y + e * e * g.y;
        const z = Math.sin(Math.PI * t) * 140;
        // It comes in nearly edge on and steeply turned (clockwise on the left, the other way on the right), and
        // untwists a little more slowly than it rises, so it's still turning as it lands.
        const v = (1 - t) ** 1.5;
        const rx = 28 * v;
        const ry = -s * 62 * v ** 1.3;
        const rz = -s * 58 * v ** 1.2;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        el.style.visibility = t <= 0 ? "hidden" : "visible";

        // Curled on its inner edge (the side facing the middle of the grid), bending away like a sheet caught by
        // the wind, and still a little curled until it's down.
        const bend = noCurl ? 0 : curl * (1 - t) ** 1.2;
        const inner = bend / HALF;
        const outer = (bend * 0.08) / HALF;
        const flat = bend < 0.25;
        (el.children[0] as HTMLElement).style.visibility = flat ? "hidden" : "";
        (el.children[1] as HTMLElement).style.visibility = flat ? "" : "hidden";
        el.style.setProperty("--r", (s < 0 ? inner : outer).toFixed(3));
        el.style.setProperty("--l", (s < 0 ? outer : inner).toFixed(3));
        const face = Math.cos((ry * Math.PI) / 180) * Math.cos((rx * Math.PI) / 180);
        el.style.setProperty("--sh", (0.35 * (1 - face * face)).toFixed(3));
        const edge = Math.min(0.32, bend / 320).toFixed(3);
        el.style.setProperty("--edge-r", s < 0 ? edge : "0");
        el.style.setProperty("--edge-l", s < 0 ? "0" : edge);
        // Tinted by the light in flight, and still for a beat after landing, going clean about as the next lands.
        // The light fills it from the top right corner as it rises, then drains back into that corner, white
        // coming up from the bottom left, about as the next card lands.
        el.style.setProperty(
          "--fill",
          (reduced ? 0 : smooth(clamp(t / 0.55)) * (1 - smooth(clamp((run - 0.95) / 0.4)))).toFixed(3),
        );
        landed += smooth(clamp((t - 0.6) / 0.4)) / n;
      });
      pane.style.setProperty("--form", landed.toFixed(3));

      // The light behind the grid: it follows the pointer once the cards are down, and rests in the middle when
      // the pointer is away.
      const k = 1 - Math.exp(-dt * 6);
      glow.x += (glow.tx - glow.x) * k;
      glow.y += (glow.ty - glow.y) * k;
      light.style.setProperty("--gx", `${(W / 2 + glow.x).toFixed(1)}px`);
      light.style.setProperty("--gy", `${(H / 2 + glow.y).toFixed(1)}px`);

      // Rest once the scroll has eased in and the light has caught up with the pointer, or when off screen; a scroll,
      // the pointer or a resize wakes it.
      const moving =
        Math.abs(target - P) > 1e-4 ||
        (timed && startedAt !== null && target < 1) ||
        Math.abs(panTarget - pan) > 0.5 ||
        Math.abs(glow.tx - glow.x) + Math.abs(glow.ty - glow.y) > 0.5;
      if (visible && moving) raf = requestAnimationFrame(frame);
      else running = false;
    };

    let running = false;
    let visible = true;
    const wake = () => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        wake();
      },
      { rootMargin: "100px" },
    );
    io.observe(sec);
    // trigger="view": start the deal once the section's top is in the upper two thirds of the screen
    const startIo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && startedAt === null && settings.current.trigger === "view") {
          startedAt = performance.now();
          wake();
        }
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    startIo.observe(sec);
    addEventListener("scroll", wake, { passive: true });

    layout();
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(pane);
    wake();

    const onMove = (e: PointerEvent) => {
      const b = pane.getBoundingClientRect();
      glow.tx = e.clientX - b.left - b.width / 2;
      glow.ty = e.clientY - b.top - b.height / 2;
      wake();
    };
    const onLeave = () => {
      glow.tx = 0;
      glow.ty = box.y + box.h / 2;
      wake();
    };
    onLeave();
    pane.addEventListener("pointermove", onMove);
    pane.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      startIo.disconnect();
      removeEventListener("scroll", wake);
      ro.disconnect();
      pane.removeEventListener("pointermove", onMove);
      pane.removeEventListener("pointerleave", onLeave);
    };
  }, [cards.length]);

  return (
    <section ref={section} className={`relative ${className}`} style={{ height: `calc(${length} * 100svh)` }}>
      <div
        ref={panel}
        className="sticky top-0 h-svh overflow-hidden"
        style={
          {
            "--tint": tint,
            "--tint-ink": tintInk,
            "--shade": shade,
            "--radius": `${radius}px`,
            "--p": 0,
            "--form": 0,
            "--pan": 0,
          } as CSSProperties
        }
      >
        {children}
        {/* The light behind the grid: grows as the cards land, follows the pointer, shows through the gaps. */}
        <div
          data-light
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: "var(--form)",
            background:
              "radial-gradient(circle 34vmax at var(--gx, 50%) var(--gy, 50%), color-mix(in srgb, var(--tint) 90%, white) 0%, color-mix(in srgb, var(--tint) 45%, transparent) 38%, transparent 70%)",
          }}
        />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-0 w-0 [transform-style:preserve-3d]" aria-hidden="true">
          {cards.map((card, i) => (
            <div
              key={i}
              data-card
              className="absolute top-0 left-0 will-change-transform [transform-style:preserve-3d]"
              style={{ visibility: "hidden" }}
            >
              {/* Bent, the card is a chain of strips; flat, it's one face, so no seam shows along its edges. */}
              <div data-strips className="absolute inset-0 [transform-style:preserve-3d]">
                <Strip card={card} side={1} k={0} />
                <Strip card={card} side={-1} k={0} />
              </div>
              <div
                data-flat
                className="absolute inset-0 overflow-hidden transition-transform duration-200 has-[a:hover]:-translate-y-1"
                style={{ borderRadius: "var(--radius)", visibility: "hidden" }}
              >
                <Face card={card} />
                {/* Clickable once landed (this layer is only visible then). Kept out of the tab order: the
                    focusable version is in the list below. */}
                {card.href && (
                  <a
                    href={card.href}
                    tabIndex={-1}
                    className="pointer-events-auto absolute inset-0 z-10"
                    {...card.linkData}
                    {...(card.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        {/* The accessible version of the cards. Links stay visually hidden until focused, then show as a pill. */}
        <ul className="sr-only">
          {cards.map((c, i) => (
            <li key={i}>
              {c.href ? (
                <a
                  href={c.href}
                  className="focus:not-sr-only focus:fixed focus:bottom-6 focus:start-6 focus:z-50 focus:rounded-full focus:bg-surface focus:px-5 focus:py-3 focus:text-ink focus:shadow-lg"
                  {...c.linkData}
                  {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {c.label}
                </a>
              ) : (
                c.label
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default CardDeal;
