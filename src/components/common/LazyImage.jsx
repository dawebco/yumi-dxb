import { useState } from "react";

/**
 * Lightweight image wrapper with skeleton placeholder, async decoding,
 * and lazy loading by default (use eager={true} for above-the-fold LCP).
 */
export default function LazyImage({
  src,
  alt = "",
  className = "",
  wrapperClassName = "",
  eager = false,
  ...props
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-neutral-100 ${wrapperClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-neutral-200/70 animate-pulse"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding={eager ? "sync" : "async"}
        fetchPriority={eager ? "high" : undefined}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`transition-opacity duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        } ${className}`}
        {...props}
      />
    </div>
  );
}
