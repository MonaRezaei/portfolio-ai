"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const vertexShaderGLSL = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShaderGLSL = `
precision highp float;
varying vec2 vUv;

uniform vec2  u_resolution;
uniform float u_time;
uniform float u_grain;
uniform vec3  u_colors[4];
uniform vec3  u_bg;
uniform vec2  u_mouse;     // pointer position in uv space (0..1, y up)
uniform float u_mouse_on;  // 0 = no light, 1 = full light (fades in/out)
uniform vec3  u_glow;      // pointer light color
uniform float u_light;     // 1 = light variant: edges fade to the background instead of to black
uniform float u_glow_strength; // how much the pointer light tints the color under it (0..1)

vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
    dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = vUv;
  float ratio = u_resolution.x / u_resolution.y;
  vec2 p = uv - 0.5;
  p.x *= ratio;

  float t = u_time * 0.1;

  float n1 = snoise(p * 0.4 + vec2(t * 0.2, -t * 0.3));
  float n2 = snoise(p * 0.55 + vec2(-t * 0.15, t * 0.25) + n1 * 0.25);
  float n3 = snoise(p * 0.75 + vec2(t * 0.1, -t * 0.2) + n2 * 0.2);

  vec3 col = u_bg;

  float dist = length(p) * 1.5;
  float vignette = 1.0 - smoothstep(0.3, 1.2, dist);

  col = mix(col, u_colors[0], smoothstep(-0.2, 0.5, n1) * 0.85);
  col = mix(col, u_colors[1], smoothstep(-0.1, 0.6, n2) * 0.7);
  col = mix(col, u_colors[2], smoothstep(-0.3, 0.4, n3) * 0.6);
  col = mix(col, u_colors[3], smoothstep(0.0, 0.7, n1 * n2) * 0.5);

  float glow = smoothstep(0.8, 0.0, dist) * 0.3;
  col += u_colors[1] * glow;

  // vignette: dark variant darkens the edges, light variant fades them into the background
  vec3 edge = mix(col * 0.2, u_bg, u_light);
  col = mix(edge, col, vignette);

  // soft light that follows the pointer; mixed in after the vignette so it also shows near
  // the edges, and mixed (not added) so it tints a light background instead of washing it out
  vec2 m = u_mouse - 0.5;
  m.x *= ratio;
  float md = length(p - m);
  float light = exp(-md * md * 9.0) * u_mouse_on;
  col = mix(col, u_glow, light * u_glow_strength);

  float grain = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453 + u_time);
  col += (grain - 0.5) * u_grain * 0.1;

  gl_FragColor = vec4(col, 1.0);
}
`;

export interface VelarisProps {
  bg?: string;
  colors?: string[];
  speed?: number;
  grain?: number;
  height?: string;
  className?: string;
  children?: React.ReactNode;
  /** Color of the soft light that follows the pointer. Pass null to turn the light off. */
  glowColor?: string | null;
  /** How strongly the pointer light tints what is under it, 0..1. */
  glowStrength?: number;
  /** "light": edges fade into `bg` instead of to black, for light backgrounds. */
  variant?: "dark" | "light";
  /**
   * CSS color for the container behind the canvas (shown before WebGL draws or
   * without WebGL). Defaults to `bg`; pass a CSS variable to follow the theme.
   */
  containerBg?: string;
  /** Set false to hold off drawing (e.g. until the color theme is known). */
  enabled?: boolean;
  /**
   * Fade the background (not the content) to transparent over this distance at
   * the bottom, e.g. "12rem", so it blends into whatever is below without a seam.
   */
  fadeBottom?: string;
  /** Optional CSS color laid over the gradient (faded with it), e.g. to soften it for text. */
  tint?: string;
}

const DEFAULT_COLORS = ["#86efac", "#4ade80", "#059669", "#000000"];

// Outside the component so the effect does not depend on it.
const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
};

/*
 * Changes from the original component:
 * - Pauses while off screen or while the tab is hidden (the original drew every
 *   frame forever).
 * - With prefers-reduced-motion it draws one still frame instead of animating.
 * - The container's background is `bg`, so it still looks right without WebGL.
 * - Colors are converted once per prop change, not every frame; GL resources
 *   are released on unmount.
 * - A soft light (glowColor) follows the mouse or a dragged finger, eases after
 *   it, and fades out when the pointer leaves. With reduced motion it jumps to
 *   the pointer instead of easing.
 * - variant="light" fades the edges into `bg` instead of to black, and
 *   containerBg lets the fallback color follow the theme (e.g. a CSS variable).
 * - fadeBottom fades the background into the page below (no seam); tint lays a
 *   color over the gradient inside that same fade.
 */
const Velaris = ({
  bg = "#000000",
  colors = DEFAULT_COLORS,
  speed = 2.0,
  grain = 0.3,
  height = "100vh",
  className,
  children,
  glowColor = "#ffffff",
  glowStrength = 0.6,
  variant = "dark",
  containerBg,
  enabled = true,
  fadeBottom,
  tint,
}: VelarisProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!enabled || !canvas || !container) return;

    const gl = canvas.getContext("webgl");
    if (!gl) return;

    const createShader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const vs = createShader(gl.VERTEX_SHADER, vertexShaderGLSL);
    const fs = createShader(gl.FRAGMENT_SHADER, fragmentShaderGLSL);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return; // fall back to the bg color
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const pos = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const locs = {
      res: gl.getUniformLocation(program, "u_resolution"),
      time: gl.getUniformLocation(program, "u_time"),
      grain: gl.getUniformLocation(program, "u_grain"),
      colors: gl.getUniformLocation(program, "u_colors"),
      bg: gl.getUniformLocation(program, "u_bg"),
      mouse: gl.getUniformLocation(program, "u_mouse"),
      mouseOn: gl.getUniformLocation(program, "u_mouse_on"),
      glow: gl.getUniformLocation(program, "u_glow"),
      light: gl.getUniformLocation(program, "u_light"),
      glowStrength: gl.getUniformLocation(program, "u_glow_strength"),
    };

    // These only change with props, so set them once.
    gl.uniform1f(locs.grain, grain);
    gl.uniform3f(locs.bg, ...hexToRgb(bg));
    gl.uniform3fv(locs.colors, new Float32Array(colors.slice(0, 4).flatMap(hexToRgb)));
    gl.uniform3f(locs.glow, ...hexToRgb(glowColor ?? "#000000"));
    gl.uniform1f(locs.light, variant === "light" ? 1 : 0);
    gl.uniform1f(locs.glowStrength, glowStrength);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Pointer light: `target` is where the pointer is, `light` eases toward it each frame.
    const target = { x: 0.5, y: 0.5, on: 0 };
    const light = { x: 0.5, y: 0.5, on: 0 };
    let lastT = 8000;

    const draw = (t: number) => {
      lastT = t;
      gl.uniform2f(locs.res, canvas.width, canvas.height);
      gl.uniform1f(locs.time, t * 0.001 * speed);
      gl.uniform2f(locs.mouse, light.x, light.y);
      gl.uniform1f(locs.mouseOn, light.on);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!glowColor) return;
      const r = container.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width;
      target.y = 1 - (e.clientY - r.top) / r.height; // uv y points up
      target.on = 1;
      if (reduceMotion) {
        Object.assign(light, target);
        draw(lastT);
      }
    };
    const onPointerLeave = () => {
      target.on = 0;
      if (reduceMotion) {
        light.on = 0;
        draw(lastT);
      }
    };
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerdown", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = container.clientWidth * dpr;
      canvas.height = container.clientHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (reduceMotion) draw(8000); // one still frame, re-drawn on resize
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let raf = 0;
    let onScreen = true;
    const loop = (t: number) => {
      light.x += (target.x - light.x) * 0.12;
      light.y += (target.y - light.y) * 0.12;
      light.on += (target.on - light.on) * 0.08;
      draw(t);
      raf = requestAnimationFrame(loop);
    };
    const update = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!reduceMotion && onScreen && document.visibilityState === "visible") {
        raf = requestAnimationFrame(loop);
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    io.observe(container);
    document.addEventListener("visibilitychange", update);
    update();

    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerdown", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      cancelAnimationFrame(raf);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [bg, colors, speed, grain, glowColor, glowStrength, variant, enabled]);

  // Background layers (fallback color, canvas, tint) share one wrapper so fadeBottom
  // can mask them together without touching the content.
  const fade = fadeBottom ? `linear-gradient(to bottom, #000 calc(100% - ${fadeBottom}), transparent)` : undefined;

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className={cn("relative w-full overflow-hidden", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundColor: containerBg ?? bg, maskImage: fade, WebkitMaskImage: fade }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        {tint && <div className="absolute inset-0" style={{ background: tint }} />}
      </div>
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
};

export default Velaris;
