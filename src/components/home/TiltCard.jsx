import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { EASE, useFinePointer } from "./motionUtils";

const SPRING = { stiffness: 150, damping: 18, mass: 0.6 };

/**
 * A card that swings open like a door the first time it is seen, then leans
 * toward the pointer. The photo inside keeps its size and shape.
 */
export default function TiltCard({ children, className = "", delay = 0, lean = 7, ...rest }) {
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, SPRING);
  const rotateY = useSpring(y, SPRING);
  const active = fine && !reduce;

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, rotateY: -58, x: 70 }}
      whileInView={{ opacity: 1, rotateY: 0, x: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 1.5, ease: EASE, delay }}
      style={{ transformPerspective: 1300, transformOrigin: "0% 50%" }}
      {...rest}
    >
      <motion.div
        className="yh-tilt"
        style={active ? { rotateX, rotateY, transformPerspective: 900 } : undefined}
        onPointerMove={
          active
            ? (e) => {
                const r = e.currentTarget.getBoundingClientRect();
                y.set(((e.clientX - r.left) / r.width - 0.5) * 2 * lean);
                x.set(((e.clientY - r.top) / r.height - 0.5) * -2 * lean * 0.7);
              }
            : undefined
        }
        onPointerLeave={
          active
            ? () => {
                x.set(0);
                y.set(0);
              }
            : undefined
        }
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
