import { useEffect, useRef, useState } from "react";
import { can3D } from "./motionUtils";

const WORDS = ["Kaftans", "Co-ord sets", "Satin nighties", "Rayon nighties", "Sister-founded"];

/**
 * A woven satin label, like the one sewn inside a garment, running across the
 * page in 3D with what YUMI makes. It drifts on its own and quickens while the
 * page is scrolled. Without 3D the same words stand still in a line.
 */
export default function HomeMarquee() {
  const ref = useRef(null);
  const canvasRef = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!can3D()) return undefined;
    const host = ref.current;
    let gone = false;
    let pane = null;
    let sizes = null;
    let visible = false;
    let push = 0;
    let lastY = window.scrollY;
    const onScroll = () => {
      push = Math.min(1, push + Math.abs(window.scrollY - lastY) / 900);
      lastY = window.scrollY;
    };
    const step = (dt, t) => {
      push *= Math.exp(-dt * 2.4);
      pane.at(dt, t, push);
    };
    const seen = new IntersectionObserver(
      async ([e]) => {
        visible = e.isIntersecting;
        if (!visible) {
          pane?.stop();
          return;
        }
        if (!pane) {
          try {
            const [{ makeLabel }] = await Promise.all([
              import("./stage/BandScene"),
              document.fonts?.load("italic 400 40px 'Cormorant Garamond'").catch(() => null),
            ]);
            if (gone || pane) return;
            pane = makeLabel(canvasRef.current, WORDS);
            const fit = () => pane.resize(host.clientWidth, host.clientHeight, 2);
            fit();
            sizes = new ResizeObserver(fit);
            sizes.observe(host);
            setLive(true);
          } catch {
            return;
          }
        }
        if (visible) pane.start(step);
      },
      { rootMargin: "30% 0px" }
    );
    seen.observe(host);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      gone = true;
      seen.disconnect();
      sizes?.disconnect();
      window.removeEventListener("scroll", onScroll);
      pane?.dispose();
    };
  }, []);

  return (
    <div ref={ref} className={`yh-label ${live ? "is-live" : ""}`}>
      <canvas ref={canvasRef} className="yh-label__canvas" aria-hidden="true" />
      <p className="yh-label__words">{WORDS.join(" · ")}</p>
    </div>
  );
}
