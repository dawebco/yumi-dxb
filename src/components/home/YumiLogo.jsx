import { LOGO_HANGER, LOGO_SUB, LOGO_VIEWBOX, LOGO_WORD } from "./yumiLogoPaths";

/**
 * YUMI logo as crisp vector paths (traced from the brand logo).
 * Colour follows `currentColor`.
 *
 * variant: "full" (hanger + YUMI + DXB FASHION) | "markWord" | "word" | "mark"
 */
export default function YumiLogo({
  variant = "full",
  className = "",
  title = "YUMI DXB Fashion",
  decorative = false,
}) {
  const showHanger = variant !== "word";
  const showWord = variant !== "mark";
  const showSub = variant === "full";

  return (
    <svg
      className={`yumi-logo ${className}`}
      viewBox={LOGO_VIEWBOX[variant] || LOGO_VIEWBOX.full}
      fill="currentColor"
      fillRule="evenodd"
      xmlns="http://www.w3.org/2000/svg"
      {...(decorative
        ? { "aria-hidden": "true", focusable: "false" }
        : { role: "img", "aria-label": title })}
    >
      {showHanger && <path className="yumi-logo__hanger" d={LOGO_HANGER} />}
      {showWord && <path className="yumi-logo__word" d={LOGO_WORD} />}
      {showSub && <path className="yumi-logo__sub" d={LOGO_SUB} />}
    </svg>
  );
}
