import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="bg-[#FAF8F5] min-h-[70vh] flex items-center justify-center px-4 sm:px-6 py-16">
      <div className="max-w-lg w-full text-center bg-white rounded-3xl border border-[#ECE8E3] p-8 sm:p-12 shadow-sm">
        <p className="uppercase tracking-[0.25em] text-xs text-[#7E222A] font-semibold">
          Error 404
        </p>
        <h1 className="mt-3 text-4xl sm:text-5xl font-editorial font-bold text-[#2E2A27]">
          Page Not Found
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#6A625B] leading-relaxed font-light">
          The page you are looking for may have been moved or no longer exists.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center justify-center min-h-[44px] px-8 py-3 rounded-full bg-black text-white text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition"
        >
          Return to Home
        </Link>
      </div>
    </main>
  );
}
