export type Quality = "low" | "high";

export const sceneState = {
  /** 0 → 1 across the scroll story. Read inside useFrame; never triggers React renders. */
  progress: 0,
  scrollActive: false,
  reduced: false,
  quality: "high" as Quality,
  /** Camera orbit request from the HTML controls. */
  zoom: 0,
};

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function detectQuality(): Quality {
  if (typeof window === "undefined") return "high";
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  const small = window.innerWidth < 760;
  if (coarse && small) return "low";
  if (cores <= 4) return "low";
  return "high";
}

export function hasWebGL() {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Frame-rate independent damping. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * Math.min(dt, 0.1)));

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function smoothstep(value: number, min: number, max: number) {
  if (max === min) return value < min ? 0 : 1;
  const t = clamp((value - min) / (max - min), 0, 1);
  return t * t * (3 - 2 * t);
}
