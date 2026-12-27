import { useEffect, useRef, useState } from "react";
import { can3D } from "./motionUtils";

/**
 * A length of silk that sweeps across its section once, the first time it is
 * seen. It takes itself down afterwards. Purely decorative: it never catches
 * a click, and without 3D nothing is missing.
 */
export default function SilkSweep({ seconds = 2.9 }) {
  const ref = useRef(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!can3D()) return undefined;
    const canvas = ref.current;
    const host = canvas.parentElement;
    let gone = false;
    let pane = null;
    const seen = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        try {
          const { makeSweep } = await import("./stage/BandScene");
          if (gone) return;
          pane = makeSweep(canvas);
          pane.resize(host.clientWidth, host.clientHeight);
          pane.start((dt, t) => {
            const k = Math.min(1, t / seconds);
            pane.at(k < 0.5 ? 0.5 * Math.pow(2 * k, 1.25) : 1 - 0.5 * Math.pow(2 - 2 * k, 1.25), t);
            if (k < 1) return;
            pane.stop();
            requestAnimationFrame(() => {
              pane?.dispose();
              pane = null;
              if (!gone) setDone(true);
            });
          });
        } catch {
          setDone(true);
        }
      },
      { threshold: 0.3 }
    );
    seen.observe(host);
    return () => {
      gone = true;
      seen.disconnect();
      pane?.dispose();
    };
  }, [seconds]);

  return done ? null : <canvas ref={ref} className="yh-sweep" aria-hidden="true" />;
}
