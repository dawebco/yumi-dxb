import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { LOGO_HANGER, LOGO_VIEWBOX, LOGO_WORD } from "./yumiLogoPaths";

const SEEN_KEY = "yumi-intro-seen";

// Plays once per browser session, never for visitors who prefer less motion,
// and never when the page opens part-way down (e.g. after going back).
function shouldPlay() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  if (window.scrollY > 20) return false;
  try {
    if (window.sessionStorage.getItem(SEEN_KEY)) return false;
  } catch {
    // storage blocked: play it
  }
  return true;
}

/**
 * Opening curtain: the YUMI hanger and wordmark draw themselves in ink on
 * cream, then the screen lifts away in five shutters to reveal the hero.
 * Any click, key, scroll or touch skips straight to the lift.
 */
export default function HomeIntro() {
  const [phase, setPhase] = useState(() => (shouldPlay() ? "draw" : "off"));

  useEffect(() => {
    const root = document.documentElement;
    if (phase === "draw") {
      root.dataset.yumiIntro = "playing";
      root.style.overflow = "hidden";
      try {
        window.sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        // ignore
      }
      const lift = () => setPhase("lift");
      const timer = setTimeout(lift, 2000);
      window.addEventListener("keydown", lift);
      window.addEventListener("wheel", lift, { passive: true });
      window.addEventListener("touchstart", lift, { passive: true });
      return () => {
        clearTimeout(timer);
        window.removeEventListener("keydown", lift);
        window.removeEventListener("wheel", lift);
        window.removeEventListener("touchstart", lift);
      };
    }
    if (phase === "lift") {
      root.dataset.yumiIntro = "done";
      root.style.overflow = "";
      const timer = setTimeout(() => setPhase("off"), 1400);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase]);

  // Leave the page as we found it if the visitor navigates away mid-intro.
  useEffect(
    () => () => {
      const root = document.documentElement;
      root.style.overflow = "";
      delete root.dataset.yumiIntro;
    },
    []
  );

  if (phase === "off" || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`yh-intro is-${phase}`}
      aria-hidden="true"
      onClick={() => setPhase("lift")}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="yh-intro__shutter" style={{ "--i": i }} />
      ))}
      <div className="yh-intro__mark">
        <svg className="yh-intro__logo" viewBox={LOGO_VIEWBOX.markWord} fillRule="evenodd">
          <path className="yh-intro__hanger" d={LOGO_HANGER} pathLength="1" />
          <path className="yh-intro__word" d={LOGO_WORD} pathLength="1" />
        </svg>
        <span className="yh-intro__rule" />
        <span className="yh-intro__tag">Nightwear · Kaftans · Co-ord sets</span>
      </div>
    </div>,
    document.body
  );
}
