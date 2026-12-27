import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "./motionUtils";
import { giveDepth } from "./photoLens";

function Panel({ panel, index, lead }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const image = useRef(null);
  const { depth, focus } = panel;

  useEffect(() => (depth ? giveDepth(ref.current, image.current, { depth, focus }) : undefined), [depth, focus]);

  return (
    <motion.figure
      ref={ref}
      className={`yh-spread__panel ${lead ? "is-lead" : ""}`}
      style={{ aspectRatio: `${panel.width} / ${panel.height}`, transformPerspective: 1600, transformOrigin: "50% 100%" }}
      initial={reduce ? false : { opacity: 0, rotateX: 14 }}
      whileInView={{ opacity: 1, rotateX: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 1.5, ease: EASE, delay: index * 0.09 }}
    >
      <img ref={image} src={panel.src} width={panel.width} height={panel.height} alt={panel.alt} loading="lazy" decoding="async" />
    </motion.figure>
  );
}

/**
 * Photographs set side by side at one shared height, like a magazine spread.
 * Each column's width follows its photo's proportions, so every photo is
 * shown whole and the row reads as one wide picture.
 *
 * A panel with a `depth` map opens up in 3D under the pointer.
 *
 * On phones the spread is recomposed rather than squeezed:
 *   mobile="lead"  the lead photo alone, full width
 *   mobile="swipe" a sideways strip, one large photo at a time
 *   mobile="stack" the first photo full width, the next set in at the right
 */
export default function Spread({ panels, lead = 0, mobile = "lead", label, className = "" }) {
  const cols = panels
    .map((p) => `minmax(0, ${(p.width / p.height).toFixed(4)}fr)`)
    .join(" ");
  const swipe = mobile === "swipe";

  return (
    <div
      className={`yh-spread yh-spread--${mobile} ${className}`}
      style={{ "--cols": cols }}
      role={swipe ? "region" : undefined}
      aria-label={swipe ? label : undefined}
      tabIndex={swipe ? 0 : undefined}
    >
      {panels.map((p, i) => (
        <Panel key={p.src} panel={p} index={i} lead={i === lead} />
      ))}
    </div>
  );
}
