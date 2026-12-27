import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { MagneticLink, Reveal } from "./Motion";
import fuchsiaImg from "../../assets/images/home/look-fuchsia.webp";
import trioImg from "../../assets/images/home/look-trio.webp";
import tealImg from "../../assets/images/home/look-teal.webp";
import fuchsiaFront from "../../assets/images/home/front/look-fuchsia.webp";
import trioFront from "../../assets/images/home/front/look-trio.webp";
import tealFront from "../../assets/images/home/front/look-teal.webp";

// Three whole photographs from the same set form one cinematic wide picture.
// `front` is the same photo with only the models and the branch left in it.
const PANELS = [
  {
    src: fuchsiaImg,
    front: fuchsiaFront,
    alt: "Woman in a fuchsia floral co-ord set beside a woven stool, beneath a dark branch",
  },
  {
    src: trioImg,
    front: trioFront,
    alt: "Three women in navy block-print, fuchsia floral and teal floral co-ord sets",
  },
  {
    src: tealImg,
    front: tealFront,
    alt: "Woman in a teal co-ord set with large ivory blooms, leaning on a woven stool",
  },
];

/**
 * The campaign, set like a magazine cover: the headline stands on the wall,
 * behind the branch and the models, and drifts down behind them on scroll.
 */
export default function HomeCampaign() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-34%", "34%"]);

  return (
    <section ref={ref} className="yh-campaign" aria-labelledby="yh-campaign-title">
      <div className="yh-cover">
        <div className="yh-cover__photos">
          {PANELS.map((p, i) => (
            <img
              key={p.src}
              className={i === 1 ? "is-lead" : ""}
              src={p.src}
              width="1084"
              height="1451"
              alt={p.alt}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>

        <motion.h2 id="yh-campaign-title" className="yh-cover__title" style={{ y }}>
          <span>Effortless.</span> <span>Elegant.</span>
        </motion.h2>

        <div className="yh-cover__photos yh-cover__photos--front" aria-hidden="true">
          {PANELS.map((p, i) => (
            <img
              key={p.front}
              className={i === 1 ? "is-lead" : ""}
              src={p.front}
              width="1084"
              height="1451"
              alt=""
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
      </div>

      <div className="yh-campaign__foot">
        <Reveal as="p" className="yh-body">
          Printed co-ord sets, made by us.
        </Reveal>
        <Reveal delay={0.1} y={12}>
          <MagneticLink to="/catalog" className="yh-cta">
            Shop the collection
          </MagneticLink>
        </Reveal>
      </div>
    </section>
  );
}
