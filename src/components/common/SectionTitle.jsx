import "../../styles/yumi-home.css";

export default function SectionTitle({
  subtitle,
  title,
  description,
  center = true,
}) {
  return (
    <div
      className={`mb-12 sm:mb-16 ${
        center ? "text-center" : "text-left"
      }`}
    >
      {subtitle && (
        <p className="yh-eyebrow text-[#7E222A]">
          {subtitle}
        </p>
      )}

      <h2 className="yh-h2">
        {title}
      </h2>

      {description && (
        <p className="mt-5 max-w-2xl mx-auto text-[#6e5d52] text-[15px] leading-7 font-normal">
          {description}
        </p>
      )}
    </div>
  );
}
