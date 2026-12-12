"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { ShaderMount } from "@paper-design/shaders";

import { cn } from "@/lib/utils";
import { createLiquidMetalShader, liquidMetalCanvasClasses } from "./liquid-metal-button";

/**
 * A panel styled like LiquidMetalButton: an animated chrome ring (the liquid
 * metal shader) around a smooth inner surface, with the button's layered
 * shadow. The inner surface follows the theme (white in light mode, graphite in
 * dark mode). Hovering speeds the metal up, as on the button; with reduced
 * motion it holds still. The shader pauses on its own while off screen.
 */
export function LiquidMetalFrame({
  children,
  className,
  innerClassName,
  radius = 40,
  ring = 3,
}: {
  children: ReactNode;
  className?: string;
  /** Classes for the inner surface, e.g. padding. */
  innerClassName?: string;
  /** Outer corner radius in px. */
  radius?: number;
  /** Width of the metal ring in px. */
  ring?: number;
}) {
  const shaderRef = useRef<HTMLDivElement>(null);
  const mount = useRef<ShaderMount | null>(null);
  const reduce = useRef(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!shaderRef.current) return;
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      // Keep the stripe density of the 142px-wide button (4 stripes) on a panel of any size.
      const width = shaderRef.current.getBoundingClientRect().width;
      const repetition = Math.min(40, Math.max(4, Math.round((width / 142) * 4)));
      mount.current = createLiquidMetalShader(shaderRef.current, reduce.current ? 0 : 0.6, "cover", repetition);
    } catch (error) {
      console.error("[liquid-metal-frame] Failed to start the shader:", error);
    }
    return () => {
      mount.current?.dispose();
      mount.current = null;
    };
  }, []);

  const setSpeed = (speed: number) => {
    if (!reduce.current) mount.current?.setSpeed(speed);
  };

  return (
    <div
      className={cn("relative transition-shadow duration-300", className)}
      style={
        {
          borderRadius: radius,
          // padding, not a margin on the inner surface: a margin would collapse
          // through this box and hide the ring on the top and bottom edges
          padding: ring,
          boxShadow: hovered
            ? "0px 0px 0px 1px rgba(0, 0, 0, 0.4), 0px 24px 12px 0px rgba(0, 0, 0, 0.05), 0px 16px 10px 0px rgba(0, 0, 0, 0.1), 0px 8px 8px 0px rgba(0, 0, 0, 0.15), 0px 2px 4px 0px rgba(0, 0, 0, 0.2)"
            : "0px 0px 0px 1px rgba(0, 0, 0, 0.3), 0px 36px 14px 0px rgba(0, 0, 0, 0.02), 0px 20px 12px 0px rgba(0, 0, 0, 0.08), 0px 9px 9px 0px rgba(0, 0, 0, 0.12), 0px 2px 5px 0px rgba(0, 0, 0, 0.15)",
        } as CSSProperties
      }
      onMouseEnter={() => {
        setHovered(true);
        setSpeed(1);
      }}
      onMouseLeave={() => {
        setHovered(false);
        setSpeed(0.6);
      }}
    >
      {/* the metal, visible as a ring around the inner surface */}
      <div
        ref={shaderRef}
        aria-hidden="true"
        className={cn("absolute inset-0 overflow-hidden", liquidMetalCanvasClasses)}
        style={{ borderRadius: radius }}
      />
      {/* inner surface: follows the theme, like the button's inner pill */}
      <div
        data-lm-inner
        className={cn(
          "relative bg-linear-to-b from-white to-canvas-deep dark:from-[#2a302e] dark:to-[#0f1211]",
          innerClassName,
        )}
        style={{ borderRadius: radius - ring }}
      >
        {children}
      </div>
    </div>
  );
}
