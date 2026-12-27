import { useImperativeHandle, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { RAILS } from "./stage/fits";

// How far along the line the words of an element really reach.
function inkRight(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().right;
}

/**
 * The fitting room's controls: which rail, which print, what to notice, where
 * to buy. HomeAtelier draws the model behind them; without 3D she is shown
 * here as a photograph instead.
 *
 * `ref.place(stage)` is called every frame and keeps the detail pins on the
 * garment while the camera moves. Their labels stand beside her where there is
 * room for them; otherwise each pin opens its own.
 */
export default function FittingRoom({ ref, fit, live, active, changing, announce, onPick, onLook }) {
  const rail = fit.rail;
  const dots = useRef([]);
  const lines = useRef([]);
  const labels = useRef([]);
  const root = useRef(null);
  const sized = useRef("");
  const [open, setOpen] = useState(null);

  useImperativeHandle(
    ref,
    () => ({
      place(stage) {
        const unit = stage.height / stage.view.tall;
        const middle = stage.width / 2;
        const el = root.current;
        const size = `${stage.width}x${stage.height}`;
        if (el && sized.current !== size) {
          sized.current = size;
          const words = Math.max(
            ...Array.from(el.querySelectorAll(".yr__title, .yr__text"), inkRight),
            ...Array.from(el.querySelectorAll(".yr__rail"), (b) => b.getBoundingClientRect().right)
          );
          const space = middle - unit * 0.56 - 12 - (words - el.getBoundingClientRect().left) - 18;
          const beside = !stage.portrait && stage.height > 560 && space > 112;
          el.dataset.pins = beside ? "labels" : "tags";
          el.style.setProperty("--space", `${Math.round(space)}px`);
        }
        fit.pins.forEach((pin, i) => {
          const dot = dots.current[i];
          if (!dot) return;
          const [x, y] = stage.project(pin.x, pin.y);
          dot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          if (stage.portrait) return;
          const way = pin.side === "right" ? 1 : -1;
          const lx = middle + way * unit * 0.56;
          const ly = y - unit * 0.07;
          const line = lines.current[i];
          line?.setAttribute("points", `${x.toFixed(1)},${y.toFixed(1)} ${(lx - way * unit * 0.12).toFixed(1)},${ly.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)}`);
          const label = labels.current[i];
          if (label) label.style.transform = `translate3d(${(lx + way * 12).toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
        });
      },
    }),
    [fit]
  );

  const step = (by) => {
    const i = rail.fits.findIndex((f) => f.id === fit.id);
    const next = rail.fits[(i + by + rail.fits.length) % rail.fits.length];
    onPick({ ...next, rail });
  };

  return (
    <div ref={root} className={`yr ${active ? "is-on" : ""} ${changing ? "is-changing" : ""}`} inert={!active}>
      <div className="yr__intro">
        <h2 className="yr__title">Try the fit</h2>
        <p className="yr__text">
          {live ? "Pick a print, or drag the silk across her, and she changes into it." : "Pick a print and she changes into it."}
        </p>
        <div className="yr__rails" role="group" aria-label="What she tries on">
          {RAILS.map((r) => (
            <button
              key={r.id}
              type="button"
              className="yr__rail"
              aria-pressed={r.id === rail.id}
              onClick={() => r.id !== rail.id && onPick({ ...r.fits[0], rail: r })}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {!live && (
        <div className="yr__still">
          {rail.fits.map((f) => (
            <img
              key={f.id}
              src={f.src}
              alt={f.id === fit.id ? `Model wearing the ${f.name.toLowerCase()}` : ""}
              className={f.id === fit.id ? "is-on" : ""}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
      )}

      {live && (
        <div className="yr__pins" key={fit.id}>
          <svg className="yr__lines" aria-hidden="true">
            {fit.pins.map((pin, i) => (
              <polyline key={pin.label} ref={(el) => (lines.current[i] = el)} />
            ))}
          </svg>
          {fit.pins.map((pin, i) => (
            <div key={pin.label} className={`yr__pin yr__pin--${pin.side} ${open === i ? "is-open" : ""}`} style={{ "--d": i }}>
              <button
                type="button"
                ref={(el) => (dots.current[i] = el)}
                className="yr__dot"
                aria-label={pin.label}
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
                onMouseEnter={() => onLook(pin.side)}
                onMouseLeave={() => onLook(null)}
                onFocus={() => onLook(pin.side)}
                onBlur={() => onLook(null)}
              >
                <span className="yr__tag">{pin.label}</span>
              </button>
              <span
                ref={(el) => (labels.current[i] = el)}
                className="yr__label"
                aria-hidden="true"
                onMouseEnter={() => onLook(pin.side)}
                onMouseLeave={() => onLook(null)}
              >
                <span>{pin.label}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="yr__rack" role="group" aria-label={`${rail.label}: choose a print`}>
        <button type="button" className="yr__step" onClick={() => step(-1)} aria-label="Previous print">
          <FiChevronLeft aria-hidden="true" />
        </button>
        {rail.fits.map((f) => (
          <button
            key={f.id}
            type="button"
            className="yr__swatch"
            aria-pressed={f.id === fit.id}
            aria-label={f.name}
            title={f.name}
            onClick={() => onPick({ ...f, rail })}
          >
            <img src={f.print} alt="" loading="lazy" decoding="async" />
          </button>
        ))}
        <button type="button" className="yr__step" onClick={() => step(1)} aria-label="Next print">
          <FiChevronRight aria-hidden="true" />
        </button>
      </div>

      <div className="yr__caption">
        <p className="yr__name" key={fit.id} aria-live={announce ? "polite" : "off"}>
          {fit.name}
        </p>
        <Link to={fit.to || rail.to} className="yr__shop">
          {fit.to ? "See this outfit" : `Shop ${rail.label.toLowerCase()}`}
        </Link>
      </div>
    </div>
  );
}
