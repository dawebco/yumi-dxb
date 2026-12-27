import { cloneElement, isValidElement } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { EASE, useFinePointer } from "./motionUtils";

const VIEWPORT = { once: true, margin: "0px 0px -10% 0px" };

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  as = "div",
  children,
  className = "",
  delay = 0,
  y = 20,
  duration = 1.1,
  ...rest
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as] || motion.div;

  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </Comp>
  );
}

/* ---------- headline: letters rise softly into place, one after another ---------- */

function textOf(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) return textOf(node.props.children);
  return "";
}

const CHAR = {
  hidden: { opacity: 0, y: "0.32em", filter: "blur(3px)" },
  shown: (delay) => ({
    opacity: 1,
    y: "0em",
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: EASE, delay },
  }),
};

// Wraps every letter of a headline (keeping its <em> styling) in its own
// animated span; words stay unbreakable.
function splitNode(node, state, key) {
  if (node == null || typeof node === "boolean") return node;
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
      .split(/(\s+)/)
      .map((part, i) => {
        if (!part) return null;
        if (/^\s+$/.test(part)) return " ";
        return (
          <span className="yh-word" key={`${key}-${i}`}>
            {Array.from(part).map((ch, j) => (
              <motion.span
                key={j}
                className="yh-char"
                variants={CHAR}
                custom={state.delay + state.count++ * state.step}
              >
                {ch}
              </motion.span>
            ))}
          </span>
        );
      });
  }
  if (Array.isArray(node)) return node.map((n, i) => splitNode(n, state, `${key}-${i}`));
  if (isValidElement(node)) {
    return cloneElement(
      node,
      { key: node.key ?? key },
      splitNode(node.props.children, state, `${key}-c`)
    );
  }
  return node;
}

/**
 * Headline whose letters rise softly into place in sequence the first time
 * it scrolls into view. Each entry in `lines` starts a new line. Screen
 * readers get the plain sentence.
 */
export function LineReveal({ as = "h2", lines, className = "", delay = 0, step = 0.016, id }) {
  const reduce = useReducedMotion();
  const Tag = motion[as] || motion.h2;
  const state = { count: 0, delay, step };
  const label = lines.map(textOf).join(" ").replace(/\s+/g, " ").trim();

  return (
    <Tag
      className={`${className} yh-split`}
      id={id}
      aria-label={label}
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={VIEWPORT}
    >
      {lines.map((line, i) => (
        <span className="yh-line" key={i} aria-hidden="true">
          {splitNode(line, state, `l${i}`)}
        </span>
      ))}
    </Tag>
  );
}

/* ---------- text link that drifts a little toward the pointer ---------- */

const MotionLink = motion.create(Link);
const SPRING = { stiffness: 220, damping: 16, mass: 0.5 };

export function MagneticLink({ children, strength = 0.25, ...rest }) {
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);
  const active = fine && !reduce;

  return (
    <MotionLink
      {...rest}
      style={active ? { x: sx, y: sy } : undefined}
      onMouseMove={
        active
          ? (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              x.set((e.clientX - r.left - r.width / 2) * strength);
              y.set((e.clientY - r.top - r.height / 2) * strength);
            }
          : undefined
      }
      onMouseLeave={
        active
          ? () => {
              x.set(0);
              y.set(0);
            }
          : undefined
      }
    >
      {children}
    </MotionLink>
  );
}

/* ---------- reading progress: a hairline across the top of the screen ---------- */

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.3 });
  return <motion.div className="yh-progress" style={{ scaleX }} aria-hidden="true" />;
}
