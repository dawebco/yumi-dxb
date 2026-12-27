import { useEffect, useRef, useState } from "react";
import { can3D, whenSettled } from "./motionUtils";

/**
 * Brings the hero photograph to life: the wall, a length of silk and the two
 * models become separate layers in 3D. It is laid exactly over the photo and
 * fades in once ready; the photo itself stays underneath for everyone else.
 */
export default function HeroSilk({ imageRef }) {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!can3D()) return undefined;
    const canvas = canvasRef.current;
    const host = canvas.closest(".yh-hero");
    const image = imageRef.current;
    let gone = false;
    let scene = null;
    let seen = null;
    let sizes = null;

    const fit = () => {
      const [x, y] = getComputedStyle(image).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      scene.resize(canvas.clientWidth, canvas.clientHeight, { top: image.offsetTop, height: image.clientHeight, x, y });
    };
    const onMove = (e) => {
      if (!scene || e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = ((e.clientY - r.top) / r.height) * 2 - 1;
      const p = scene.pointer;
      p.speed = Math.min(1, p.speed + Math.hypot(x - p.x, y - p.y) * 1.4);
      p.x = x;
      p.y = y;
    };
    const onLeave = () => {
      if (scene) scene.pointer.x = scene.pointer.y = 0;
    };
    const onScroll = () => {
      if (scene) scene.scroll = Math.min(1, Math.max(0, window.scrollY / host.offsetHeight));
    };

    const begin = async () => {
      try {
        // the photo and the opening curtain have the first moments to themselves
        await image.decode().catch(() => null);
        await whenSettled();
        if (gone) return;
        const { HeroScene } = await import("./stage/HeroScene");
        if (gone) return;
        scene = new HeroScene(canvas, { dprCap: window.matchMedia("(pointer: coarse)").matches ? 2.5 : 2 });
        sceneRef.current = scene;
        await scene.load(Math.max(canvas.clientWidth, image.clientHeight * 1.6));
        if (gone) return;
        scene.onSlow = fit;
        scene.onStruggle = () => {
          // too much for this device: back to the photograph
          seen?.disconnect();
          sizes?.disconnect();
          setReady(false);
        };
        fit();
        onScroll();
        scene.update(0.001);
        scene.render();
        setReady(true);
        seen = new IntersectionObserver(([e]) => (e.isIntersecting ? scene.start() : scene.stop()));
        seen.observe(host);
        sizes = new ResizeObserver(fit);
        sizes.observe(canvas);
      } catch {
        // no 3D here: the photograph is already in place
      }
    };
    begin();
    const onLost = () => setReady(false);
    const onRestored = () => setReady(true);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      gone = true;
      seen?.disconnect();
      sizes?.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [imageRef]);

  return <canvas ref={canvasRef} className={`yh-hero__canvas ${ready ? "is-ready" : ""}`} aria-hidden="true" />;
}
