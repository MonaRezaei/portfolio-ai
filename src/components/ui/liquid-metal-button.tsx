"use client";

import {
  defaultObjectSizing,
  getShaderColorFromString,
  liquidMetalFragmentShader,
  ShaderFitOptions,
  ShaderMount,
} from "@paper-design/shaders";
import { Sparkles } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/*
 * Changes from the original component:
 * - Works with @paper-design/shaders 0.0.84: u_shape 0 (full fill; 1 is now a
 *   small circle), the sizing uniforms the shader now needs, the new color
 *   uniforms, and dispose() instead of the removed destroy().
 * - Light and dark: the inner pill and the label follow the site theme (white
 *   with dark text in light mode, graphite with light text in dark mode). The
 *   original's #666 label on black was also below readable contrast.
 * - Can be a link (`href`, `external`) and take any `icon`.
 * - Visible keyboard focus ring (the original removed the outline).
 * - With reduced motion the metal ring holds still.
 * - Styles live in Tailwind classes and globals.css (`@keyframes lm-ripple`)
 *   instead of a <style> tag injected into the page.
 */

interface LiquidMetalButtonProps {
  label?: string;
  onClick?: () => void;
  viewMode?: "text" | "icon";
  /** Render as a link instead of a button. */
  href?: string;
  /** Open the link in a new tab. */
  external?: boolean;
  /** Icon for viewMode="icon" (defaults to Sparkles). */
  icon?: React.ReactNode;
  className?: string;
}

const SPEED_IDLE = 0.6;
const SPEED_HOVER = 1;
const SPEED_CLICK = 2.4;

/**
 * Mounts the liquid metal shader on `el` (shared by LiquidMetalButton and LiquidMetalFrame).
 * `fit`: "contain" (the package default) draws the pattern in a centered square, which covers a small
 * button but leaves the sides of a wide panel empty; panels use "cover".
 */
export function createLiquidMetalShader(
  el: HTMLElement,
  speed: number,
  fit: keyof typeof ShaderFitOptions = defaultObjectSizing.fit,
  /** Number of metal stripes; 4 suits the 142px button, larger panels need more to keep the same density. */
  repetition = 4,
) {
  return new ShaderMount(
    el,
    liquidMetalFragmentShader,
    {
      u_colorBack: getShaderColorFromString("rgba(0,0,0,0)"),
      u_colorTint: getShaderColorFromString("#ffffff"),
      u_image: undefined,
      u_isImage: false,
      u_repetition: repetition,
      u_softness: 0.5,
      u_shiftRed: 0.3,
      u_shiftBlue: 0.3,
      u_distortion: 0,
      u_contour: 0,
      u_angle: 45,
      u_shape: 0, // full fill; the outline comes from the rounded container
      u_fit: ShaderFitOptions[fit],
      u_scale: defaultObjectSizing.scale,
      u_rotation: defaultObjectSizing.rotation,
      // The original's 0.1 / -0.1 offsets now shift the whole fill, leaving the left and bottom edges
      // of the ring empty, so the graphic stays centered.
      u_offsetX: defaultObjectSizing.offsetX,
      u_offsetY: defaultObjectSizing.offsetY,
      u_originX: defaultObjectSizing.originX,
      u_originY: defaultObjectSizing.originY,
      u_worldWidth: defaultObjectSizing.worldWidth,
      u_worldHeight: defaultObjectSizing.worldHeight,
    },
    undefined,
    speed,
  );
}

/** Classes that make the shader's canvas fill its rounded container. The package already styles its canvas
 *  this way (absolute, inset 0, 100%); kept as a guard in case that changes. */
export const liquidMetalCanvasClasses =
  "[&>canvas]:absolute! [&>canvas]:top-0! [&>canvas]:left-0! [&>canvas]:block! [&>canvas]:h-full! [&>canvas]:w-full! [&>canvas]:rounded-[inherit]!";

export function LiquidMetalButton({
  label = "Get Started",
  onClick,
  viewMode = "text",
  href,
  external = false,
  icon,
  className,
}: LiquidMetalButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState<Array<{ x: number; y: number; id: number }>>([]);
  const shaderRef = useRef<HTMLDivElement>(null);
  const shaderMount = useRef<ShaderMount | null>(null);
  const hoveredRef = useRef(false);
  const reduceRef = useRef(false);
  const rippleId = useRef(0);

  const dimensions = useMemo(() => {
    if (viewMode === "icon") {
      return { width: 46, height: 46, innerWidth: 42, innerHeight: 42, shaderWidth: 46, shaderHeight: 46 };
    }
    return { width: 142, height: 46, innerWidth: 138, innerHeight: 42, shaderWidth: 142, shaderHeight: 46 };
  }, [viewMode]);

  useEffect(() => {
    if (!shaderRef.current) return;
    reduceRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      shaderMount.current = createLiquidMetalShader(shaderRef.current, reduceRef.current ? 0 : SPEED_IDLE);
    } catch (error) {
      console.error("[liquid-metal-button] Failed to start the shader:", error);
    }
    return () => {
      shaderMount.current?.dispose();
      shaderMount.current = null;
    };
  }, []);

  const setSpeed = (speed: number) => {
    if (!reduceRef.current) shaderMount.current?.setSpeed(speed);
  };

  const handleMouseEnter = () => {
    hoveredRef.current = true;
    setIsHovered(true);
    setSpeed(SPEED_HOVER);
  };

  const handleMouseLeave = () => {
    hoveredRef.current = false;
    setIsHovered(false);
    setIsPressed(false);
    setSpeed(SPEED_IDLE);
  };

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    setSpeed(SPEED_CLICK);
    setTimeout(() => setSpeed(hoveredRef.current ? SPEED_HOVER : SPEED_IDLE), 300);

    const rect = e.currentTarget.getBoundingClientRect();
    const ripple = { x: e.clientX - rect.left, y: e.clientY - rect.top, id: rippleId.current++ };
    setRipples((prev) => [...prev, ripple]);
    setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== ripple.id)), 600);

    onClick?.();
  };

  const spring = "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.4s ease, height 0.4s ease";
  const pressTransform = isPressed ? "translateY(1px) scale(0.98)" : "translateY(0) scale(1)";

  // The clickable layer on top of everything: a link or a button.
  const hitProps = {
    onClick: handleClick,
    onMouseEnter: handleMouseEnter,
    onMouseLeave: handleMouseLeave,
    onMouseDown: () => setIsPressed(true),
    onMouseUp: () => setIsPressed(false),
    "aria-label": label,
    // Keyboard focus uses the site-wide :focus-visible outline; the inline radius keeps it pill-shaped
    // (the global rule sets a small radius that would otherwise win over a class).
    className: "absolute inset-0 z-40 overflow-hidden rounded-full",
    style: {
      transformStyle: "preserve-3d",
      transform: "translateZ(25px)",
      transition: spring,
      borderRadius: "9999px",
    } as React.CSSProperties,
  };
  const ripplesEl = ripples.map((ripple) => (
    <span
      key={ripple.id}
      className="pointer-events-none absolute size-5 rounded-full"
      style={{
        left: `${ripple.x}px`,
        top: `${ripple.y}px`,
        background: "radial-gradient(circle, color-mix(in oklab, var(--color-ink) 30%, transparent) 0%, transparent 70%)",
        animation: "lm-ripple 0.6s ease-out",
      }}
    />
  ));

  return (
    <div className={cn("relative inline-block", className)}>
      <div style={{ perspective: "1000px", perspectiveOrigin: "50% 50%" }}>
        <div
          style={{
            position: "relative",
            width: `${dimensions.width}px`,
            height: `${dimensions.height}px`,
            transformStyle: "preserve-3d",
            transition: spring,
          }}
        >
          {/* label / icon */}
          <div
            className="pointer-events-none absolute top-0 left-0 z-30 flex items-center justify-center gap-1.5 text-ink [text-shadow:0_1px_1px_rgb(255_255_255/0.6)] dark:[text-shadow:0_1px_2px_rgb(0_0_0/0.5)]"
            style={{
              width: `${dimensions.width}px`,
              height: `${dimensions.height}px`,
              transformStyle: "preserve-3d",
              transition: `${spring}, gap 0.4s ease`,
              transform: "translateZ(20px)",
            }}
          >
            {viewMode === "icon" && <span className="grid size-4 place-items-center [&_svg]:size-4">{icon ?? <Sparkles size={16} />}</span>}
            {viewMode === "text" && <span className="whitespace-nowrap text-sm font-medium">{label}</span>}
          </div>

          {/* inner pill: follows the theme */}
          <div
            className="absolute top-0 left-0 z-20"
            style={{
              width: `${dimensions.width}px`,
              height: `${dimensions.height}px`,
              transformStyle: "preserve-3d",
              transition: spring,
              transform: `translateZ(10px) ${pressTransform}`,
            }}
          >
            <div
              className="m-[2px] rounded-full bg-linear-to-b from-white to-canvas-deep dark:from-[#2a302e] dark:to-[#0f1211]"
              style={{
                width: `${dimensions.innerWidth}px`,
                height: `${dimensions.innerHeight}px`,
                boxShadow: isPressed ? "inset 0px 2px 4px rgba(0, 0, 0, 0.3), inset 0px 1px 2px rgba(0, 0, 0, 0.2)" : "none",
                transition: `${spring}, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1)`,
              }}
            />
          </div>

          {/* liquid metal ring (the shader shows around the inner pill) */}
          <div
            className="absolute top-0 left-0 z-10"
            style={{
              width: `${dimensions.width}px`,
              height: `${dimensions.height}px`,
              transformStyle: "preserve-3d",
              transition: spring,
              transform: `translateZ(0px) ${pressTransform}`,
            }}
          >
            <div
              className="rounded-full"
              style={{
                height: `${dimensions.height}px`,
                width: `${dimensions.width}px`,
                boxShadow: isPressed
                  ? "0px 0px 0px 1px rgba(0, 0, 0, 0.5), 0px 1px 2px 0px rgba(0, 0, 0, 0.3)"
                  : isHovered
                    ? "0px 0px 0px 1px rgba(0, 0, 0, 0.4), 0px 12px 6px 0px rgba(0, 0, 0, 0.05), 0px 8px 5px 0px rgba(0, 0, 0, 0.1), 0px 4px 4px 0px rgba(0, 0, 0, 0.15), 0px 1px 2px 0px rgba(0, 0, 0, 0.2)"
                    : "0px 0px 0px 1px rgba(0, 0, 0, 0.3), 0px 36px 14px 0px rgba(0, 0, 0, 0.02), 0px 20px 12px 0px rgba(0, 0, 0, 0.08), 0px 9px 9px 0px rgba(0, 0, 0, 0.12), 0px 2px 5px 0px rgba(0, 0, 0, 0.15)",
                transition: `${spring}, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1)`,
              }}
            >
              <div
                ref={shaderRef}
                className={cn("relative overflow-hidden rounded-full", liquidMetalCanvasClasses)}
                style={{
                  width: `${dimensions.shaderWidth}px`,
                  maxWidth: `${dimensions.shaderWidth}px`,
                  height: `${dimensions.shaderHeight}px`,
                  transition: "width 0.4s ease, height 0.4s ease",
                }}
              />
            </div>
          </div>

          {href ? (
            <a href={href} {...hitProps} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {ripplesEl}
            </a>
          ) : (
            <button type="button" {...hitProps}>
              {ripplesEl}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
