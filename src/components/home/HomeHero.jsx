import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import YumiLogo from "./YumiLogo";
import HeroSilk from "./HeroSilk";
import heroDesktop1600 from "../../assets/images/home/hero-desktop-1600.webp";
import heroDesktop2400 from "../../assets/images/home/hero-desktop-2400.webp";

// Width / height of the YUMI wordmark (LOGO_VIEWBOX.word).
const WORD_RATIO = 410 / 246;

// The campaign photograph (kept in step with .yh-hero in yumi-home.css):
// aspect ratio, where the left-hand model begins as a share of its width,
// where the models' heads start as a share of its height, and how tall it is
// on a phone (as a share of the screen's width, so both models fit whole).
const PHOTO = { a: 1.6, left: 0.335, head: 0.293, tall: 1.64 };
const HEADER_HEIGHT = 80;

/**
 * The campaign photograph with a large YUMI wordmark, and no other words.
 * A length of silk moves behind the two models (HeroSilk.jsx).
 * Wide screens: the photograph fills the screen, wordmark on the wall beside
 * the models. Tall screens: the photograph is framed on the two models, head
 * to toe, with the wordmark on the wall above them.
 * As the visitor scrolls, the wordmark settles into the header's logo slot
 * and the header appears around it (see yumi-home.css).
 */
export default function HomeHero() {
  const ref = useRef(null);
  const mastRef = useRef(null);
  const imageRef = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const stageY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "12%"]);

  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let geo = null;

    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const heroH = ref.current?.offsetHeight || vh;
      const gutter = Math.round(Math.min(Math.max(vw * 0.04, 18), 64));
      let bigH;
      let bigX = gutter;
      let bigY = gutter;

      if (vw / vh <= 1) {
        // Tall screens: the photo is framed on the two models (full height,
        // head to toe) and the wall carries on above it; the wordmark sits
        // centred on the wall over their heads.
        const photoH = Math.min(heroH, vw * PHOTO.tall);
        const wall = heroH - photoH * (1 - PHOTO.head);
        bigH = Math.min((vw * 0.56) / WORD_RATIO, wall - gutter * 2);
        bigX = (vw - bigH * WORD_RATIO) / 2;
        bigY = Math.max(gutter, (wall - bigH) * 0.46);
      } else {
        // On the open wall to the left of the models.
        const rw = Math.max(vw, heroH * PHOTO.a);
        const modelLeft = (vw - rw) / 2 + PHOTO.left * rw;
        bigH = Math.min(vh * 0.34, (modelLeft - gutter - 28) / WORD_RATIO);
      }
      bigH = Math.max(bigH, 56);

      const slot = document.querySelector(".yumi-nav__logo");
      const box = slot?.getBoundingClientRect();
      const smallH = box?.height || 40;

      geo = {
        bigH,
        bigX,
        bigY,
        smallH,
        smallX: box ? box.left : gutter,
        smallY: (HEADER_HEIGHT - smallH) / 2,
        end: heroH * 0.5,
      };
      if (mastRef.current) mastRef.current.style.height = `${bigH}px`;
    };

    const update = () => {
      frame = 0;
      if (!geo) measure();
      const y = window.scrollY;
      const state = y < geo.end ? "in" : "out";
      if (root.dataset.yumiHero !== state) root.dataset.yumiHero = state;

      const mast = mastRef.current;
      if (!mast) return;
      const t = Math.min(Math.max(y / geo.end, 0), 1);
      const e = 1 - Math.pow(1 - t, 3);
      const scale = 1 + (geo.smallH / geo.bigH - 1) * e;
      const x = geo.bigX + (geo.smallX - geo.bigX) * e;
      const top = geo.bigY + (geo.smallY - geo.bigY) * e;
      mast.style.transform = `translate3d(${x}px, ${top}px, 0) scale(${scale})`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    update();
    // Web fonts can nudge the header's logo slot after first paint.
    const settle = setTimeout(onResize, 700);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      delete root.dataset.yumiHero;
    };
  }, []);

  // The wordmark floats a few pixels with the pointer while over the hero.
  const float = (e) => {
    if (reduce || !mastRef.current || !window.matchMedia?.("(pointer: fine)").matches) return;
    const dx = (e.clientX / window.innerWidth - 0.5) * 18;
    const dy = (e.clientY / window.innerHeight - 0.5) * 12;
    mastRef.current.style.setProperty("--mx", `${dx.toFixed(1)}px`);
    mastRef.current.style.setProperty("--my", `${dy.toFixed(1)}px`);
  };
  const settle = () => {
    mastRef.current?.style.setProperty("--mx", "0px");
    mastRef.current?.style.setProperty("--my", "0px");
  };

  return (
    <section
      ref={ref}
      className="yh-hero"
      aria-labelledby="yh-hero-title"
      onMouseMove={float}
      onMouseLeave={settle}
    >
      <h1 id="yh-hero-title" className="yh-sr">
        YUMI DXB Fashion: a sister-founded label for nightwear, kaftans and co-ord sets
      </h1>

      <motion.div className="yh-hero__stage" style={{ y: stageY }}>
        <img
          ref={imageRef}
          className="yh-hero__img"
          src={heroDesktop1600}
          srcSet={`${heroDesktop1600} 1600w, ${heroDesktop2400} 2400w`}
          sizes="(max-aspect-ratio: 1/1) 262vw, (max-aspect-ratio: 8/5) 160vh, 100vw"
          width="2400"
          height="1500"
          alt="Two women in YUMI printed co-ord sets, lilac and ivory, standing on pale rocks against a stone-grey wall"
          fetchPriority="high"
          decoding="async"
        />
        <HeroSilk imageRef={imageRef} />
      </motion.div>

      {/* The wordmark lives outside the hero so it can stay fixed and settle
          into the header. It is decorative: the header's own logo link sits
          beneath it and takes the clicks. */}
      {typeof document !== "undefined" &&
        createPortal(
          <div ref={mastRef} className="yh-mast" aria-hidden="true">
            <div className="yh-mast__in">
              <YumiLogo variant="word" decorative />
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
