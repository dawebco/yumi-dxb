import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "./motionUtils";
import { giveDepth } from "./photoLens";

/**
 * One photograph, shown whole: the frame takes the photo's own proportions,
 * so nothing is cropped and it never zooms. It stands up into place once, and
 * with a `depth` map it opens up in 3D under the pointer.
 */
export default function Figure({ src, width, height, alt, depth, focus, className = "", delay = 0, eager = false }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const image = useRef(null);

  useEffect(() => (depth ? giveDepth(ref.current, image.current, { depth, focus }) : undefined), [depth, focus]);

  return (
    <motion.figure
      ref={ref}
      className={`yh-fig ${className}`}
      style={{ aspectRatio: `${width} / ${height}`, transformPerspective: 1400, transformOrigin: "50% 100%" }}
      initial={reduce ? false : { opacity: 0, y: 40, rotateX: 16 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 1.5, ease: EASE, delay }}
    >
      <img
        ref={image}
        src={src}
        width={width}
        height={height}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    </motion.figure>
  );
}
