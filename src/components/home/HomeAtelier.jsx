import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import FittingRoom from "./FittingRoom";
import { FITS, RAILS } from "./stage/fits";
import { TRY_EVENT, tryOn } from "./stage/tryOn";
import { can3D, whenSettled } from "./motionUtils";
import "../../styles/yumi-stage.css";

// The brand's own words, told in three beats while the garment is made.
const BEATS = [
  {
    lines: ["Designed", "by us."],
    text: "Every silhouette begins with an idea.",
    at: [0.0, 0.07, 0.29, 0.34],
  },
  {
    lines: ["Made", "by us."],
    text: "Every fabric, detail and stitch is chosen with intention.",
    at: [0.36, 0.44, 0.61, 0.66],
  },
  {
    lines: ["Made", "for you."],
    text: "At YUMI, we create our own products because we believe the beauty of a garment lies in how it is made, not just how it looks.",
    at: [0.73, 0.81, 0.935, 0.985],
  },
];

// Share of the pinned scroll that tells the story; the rest is the fitting room.
const STORY = 0.8;
const clamp = (v) => Math.min(Math.max(v, 0), 1);

function Beat({ lines, text, innerRef }) {
  let i = 0;
  const count = lines.join("").length;
  return (
    <div className="ya-beat" ref={innerRef} style={{ "--n": count }}>
      <p className="ya-beat__line">
        {lines.map((line) => (
          <span className="ya-beat__row" key={line}>
            {line.split(" ").map((word, w) => (
              <span className="ya-beat__word" key={w}>
                {Array.from(word).map((ch, c) => (
                  <span className="ya-beat__char" key={c} style={{ "--i": i++ }}>
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </span>
        ))}
      </p>
      <p className="ya-beat__text">{text}</p>
    </div>
  );
}

/**
 * The atelier, in 3D. As the visitor scrolls, silk crosses the screen, the
 * ivory co-ord set is drafted as a paper pattern, its real pieces fly in and
 * are sewn together, and the model is standing in it on a fitting podium.
 * The scene then becomes the fitting room: pick a print and she changes.
 *
 * Without WebGL, or for visitors who prefer less motion, the same words and
 * the same fitting room are shown with still photographs.
 */
export default function HomeAtelier() {
  const reduce = useReducedMotion();
  const trackRef = useRef(null);
  const pinRef = useRef(null);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const beatRefs = useRef([]);
  const pinsRef = useRef(null);
  const showRef = useRef({ touched: false, count: 0 });

  const [still, setStill] = useState(() => !can3D());
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [changing, setChanging] = useState(false);
  const [own, setOwn] = useState(false); // the visitor has made a choice
  const [fit, setFit] = useState(FITS[0]);
  const fitRef = useRef(fit);
  const landRef = useRef(null); // where to stand when the stage steps aside
  const live = !still && !reduce;

  const pick = useCallback((next, { auto = false } = {}) => {
    if (!auto) {
      showRef.current.touched = true;
      setOwn(true);
    }
    if (next.id === fitRef.current.id) return;
    fitRef.current = next;
    setFit(next);
    const stage = stageRef.current;
    stage?.wear(next, next.rail).then((dressed) => {
      if (dressed || fitRef.current.id !== next.id) return;
      // the photo would not load: show the name of what she really has on
      fitRef.current = { ...stage.fit, rail: stage.rail };
      setFit(fitRef.current);
    });
  }, []);

  /* ---------- the stage ---------- */

  useEffect(() => {
    if (!live) return undefined;
    let stage = null;
    let gone = false;
    let near = null;
    let onScreen = null;
    let sizes = null;
    const track = trackRef.current;
    const pin = pinRef.current;
    const root = document.documentElement;

    const measure = () => {
      const r = track.getBoundingClientRect();
      const room = r.height - pin.offsetHeight;
      const p = clamp(-r.top / Math.max(1, room));
      const before = r.top > 0 ? -0.16 * clamp(r.top / window.innerHeight) : 0;
      if (stage) stage.goal = r.top > 0 ? before : clamp(p / STORY);
      const dark = r.top < 44 && r.bottom > 60;
      const now = dark ? "on" : "off";
      if (root.dataset.yumiStage !== now) root.dataset.yumiStage = now;
    };

    const begin = async () => {
      try {
        const [{ FitStage }] = await Promise.all([
          import("./stage/FitStage"),
          // the names pencilled on the pattern are drawn in the page's own serif
          Promise.race([
            document.fonts?.load("italic 400 40px 'Cormorant Garamond'").catch(() => null),
            new Promise((r) => setTimeout(r, 1500)),
          ]),
        ]);
        if (gone) return;
        const phone = window.matchMedia("(pointer: coarse)").matches;
        let on = false;
        let busy = false;
        stage = new FitStage(canvasRef.current, {
          rails: RAILS,
          dprCap: 2,
          detail: phone ? 0.7 : 1,
          onStruggle: (s) => {
            // too much for this device: the still version takes over
            landRef.current = s.story > 0.7 ? "room" : "start";
            setStill(true);
          },
          onFrame: (s) => {
            const p = s.story;
            BEATS.forEach((b, i) => {
              const el = beatRefs.current[i];
              if (!el) return;
              const shown = clamp((p - b.at[0]) / (b.at[1] - b.at[0]));
              const left = clamp((p - b.at[2]) / (b.at[3] - b.at[2]));
              const key = `${shown.toFixed(3)}|${left.toFixed(3)}`;
              if (el.dataset.key === key) return;
              el.dataset.key = key;
              el.style.setProperty("--in", shown.toFixed(3));
              el.style.setProperty("--out", left.toFixed(3));
              el.style.visibility = shown > 0 && left < 1 ? "visible" : "hidden";
            });
            const isOn = p > 0.985;
            if (isOn !== on) {
              on = isOn;
              setActive(isOn);
            }
            const isBusy = Boolean(s.change);
            if (isBusy !== busy) {
              busy = isBusy;
              setChanging(isBusy);
            }
            if (isOn) pinsRef.current?.place(s);
          },
        });
        stageRef.current = stage;
        stage.fit = fitRef.current;
        stage.rail = fitRef.current.rail;
        stage.resize(pin.clientWidth, pin.clientHeight);
        await stage.load();
        if (gone) return;
        measure();
        stage.story = stage.goal;
        setReady(true);
        onScreen = new IntersectionObserver(([e]) => (e.isIntersecting ? stage.start() : stage.stop()));
        onScreen.observe(track);
        sizes = new ResizeObserver(() => {
          stage.resize(pin.clientWidth, pin.clientHeight);
          measure();
        });
        sizes.observe(pin);
      } catch {
        if (!gone) setStill(true);
      }
    };

    // fetched when the hero has settled, or as soon as the section is close
    near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        begin();
      },
      { rootMargin: "130% 0px" }
    );
    whenSettled().then(() => !gone && near.observe(track));

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      gone = true;
      near.disconnect();
      onScreen?.disconnect();
      sizes?.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      delete root.dataset.yumiStage;
      stage?.dispose();
      stageRef.current = null;
    };
  }, [live]);

  // The still version is shorter: keep the visitor at the same point in it.
  useLayoutEffect(() => {
    if (!still || !landRef.current) return;
    const track = trackRef.current;
    const into = landRef.current === "room" ? track.offsetHeight * 0.3 : 0;
    landRef.current = null;
    window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top + into, behavior: "instant" });
  }, [still]);

  // once she is on the podium, have the rest of her rail ready to wear
  useEffect(() => {
    if (!ready || !active) return undefined;
    const t = setTimeout(() => stageRef.current?.prefetch(fit.rail.fits), 300);
    return () => clearTimeout(t);
  }, [ready, active, fit.rail]);

  // Until someone takes over, she tries on a few prints by herself.
  useEffect(() => {
    if (!live || !active || changing) return undefined;
    const show = showRef.current;
    if (show.touched || show.count >= 4) return undefined;
    const t = setTimeout(() => {
      if (show.touched || document.hidden) return;
      show.count += 1;
      const fits = fitRef.current.rail.fits;
      const i = fits.findIndex((f) => f.id === fitRef.current.id);
      pick({ ...fits[(i + 1) % fits.length], rail: fitRef.current.rail }, { auto: true });
    }, show.count ? 4200 : 1800);
    return () => clearTimeout(t);
  }, [live, active, changing, pick]);

  // "Try these on" links elsewhere on the page land here with a rail in hand.
  useEffect(() => {
    const onTry = (e) => {
      const rail = RAILS.find((r) => r.id === e.detail?.rail);
      const track = trackRef.current;
      if (!track) return;
      const top = window.scrollY + track.getBoundingClientRect().top;
      const room = live ? (track.offsetHeight - pinRef.current.offsetHeight) * (STORY + 0.06) : track.offsetHeight * 0.3;
      window.scrollTo({ top: top + room, behavior: reduce ? "auto" : "smooth" });
      if (rail && fitRef.current.rail.id !== rail.id) pick({ ...rail.fits[0], rail });
    };
    window.addEventListener(TRY_EVENT, onTry);
    return () => window.removeEventListener(TRY_EVENT, onTry);
  }, [live, reduce, pick]);

  /* ---------- pointer: brushes the silk, or pulls it across her ---------- */

  const drag = useRef(null);
  const onMove = (e) => {
    const stage = stageRef.current;
    if (!stage) return;
    const r = pinRef.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = ((e.clientY - r.top) / r.height) * 2 - 1;
    const p = stage.pointer;
    if (e.pointerType === "mouse") {
      p.speed = Math.min(1, p.speed + Math.hypot(x - p.x, y - p.y) * 1.6);
      p.x = x;
      p.y = y;
    }
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.way) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      // to the left: the next print; to the right: the one before it
      const { rail, id } = fitRef.current;
      const i = rail.fits.findIndex((f) => f.id === id);
      d.way = Math.sign(dx);
      d.next = { ...rail.fits[(i - d.way + rail.fits.length) % rail.fits.length], rail };
      showRef.current.touched = true;
      stage.hold(d.next, rail, d.way);
    }
    d.come = clamp((dx * d.way) / Math.min(460, r.width * 0.62));
    stage.pull(d.come);
  };
  const onDown = (e) => {
    if (!stageRef.current || !active || e.button || e.target.closest("button, a")) return;
    drag.current = { x: e.clientX, y: e.clientY, at: performance.now(), way: 0, come: 0 };
    pinRef.current.classList.add("is-held");
  };
  const onUp = (e) => {
    const d = drag.current;
    drag.current = null;
    pinRef.current?.classList.remove("is-held");
    if (!d?.way) return;
    const flick = performance.now() - d.at < 380 && d.come > 0.08;
    const finish = e.type !== "pointercancel" && (d.come > 0.28 || flick);
    stageRef.current?.letGo(finish);
    if (finish) pick(d.next);
  };

  const look = useCallback((side) => {
    if (stageRef.current) stageRef.current.swing.goal = side === "left" ? -0.1 : side === "right" ? 0.1 : 0;
  }, []);

  return (
    <section
      ref={trackRef}
      id="atelier"
      className={`ya ${live ? "ya--live" : "ya--still"} ${ready ? "is-ready" : ""}`}
      aria-labelledby="ya-title"
    >
      <h2 id="ya-title" className="yh-sr">
        Designed by us. Made by us. Made for you.
      </h2>
      <button type="button" className="ya__skip" onClick={() => tryOn()}>
        Skip to the fitting room
      </button>

      <div
        ref={pinRef}
        className="ya__pin"
        onPointerMove={live ? onMove : undefined}
        onPointerDown={live ? onDown : undefined}
        onPointerUp={live ? onUp : undefined}
        onPointerCancel={live ? onUp : undefined}
        onPointerLeave={live ? onUp : undefined}
      >
        {live && <canvas ref={canvasRef} className="ya__canvas" aria-hidden="true" />}

        <div className="ya__beats" key={live ? "live" : "still"}>
          {BEATS.map((b, i) => (
            <Beat key={b.text} {...b} innerRef={(el) => (beatRefs.current[i] = el)} />
          ))}
        </div>

        <FittingRoom
          ref={pinsRef}
          fit={fit}
          live={live}
          active={active || !live}
          changing={changing}
          announce={own}
          onPick={pick}
          onLook={look}
        />
      </div>
    </section>
  );
}
