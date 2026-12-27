import { useEffect, useState } from "react";

// Settled easing used across the homepage.
export const EASE = [0.22, 1, 0.36, 1];

/** True on a desktop-style pointer (mouse or trackpad). */
export function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.("(hover: hover) and (pointer: fine)");
    if (!mq) return undefined;
    const update = () => setFine(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  return fine;
}

let answer = null;

/**
 * Whether to show the 3D parts at all. Visitors who ask for less motion or
 * for less data, and browsers without WebGL 2, get the still page.
 */
export function can3D() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  if (navigator.connection?.saveData) return false;
  if (answer === null) {
    try {
      const gl = window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      answer = Boolean(gl);
    } catch {
      answer = false;
    }
  }
  return answer;
}

/** Resolves once the opening curtain has lifted and the browser is idle. */
export function whenSettled() {
  return new Promise((resolve) => {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
    const check = () => {
      if (document.documentElement.dataset.yumiIntro === "playing") setTimeout(check, 180);
      else idle(() => resolve(), { timeout: 1200 });
    };
    setTimeout(check, 60);
  });
}

/** Pixel ratio for a canvas: sharp, but never more pixels than a phone or laptop can fill smoothly. */
export function pixelRatio(width, height, cap = 2, most = 4.2e6) {
  return Math.min(window.devicePixelRatio || 1, cap, Math.max(1, Math.sqrt(most / (width * height))));
}
