import { Link } from "react-router-dom";
import LazyImage from "../common/LazyImage";

import nightwearImg from "../../assets/images/collections/nightwear.png";
import abayaImg from "../../assets/images/collections/abaya.jpeg";
import kaftanImg from "../../assets/images/collections/kaftan.jpeg";
import coordSetImg from "../../assets/images/collections/coord-set.jpeg";

const CATEGORIES = [
  { title: "Abayas", image: abayaImg, link: "/abayas" },
  { title: "Nightwear", image: nightwearImg, link: "/nightwear" },
  { title: "Kaftans", image: kaftanImg, link: "/kaftans" },
  { title: "Co-ord Sets", image: coordSetImg, link: "/coord-sets" },
];

export default function CategoriesSection() {
  return (
    <section className="py-14 sm:py-20 bg-white text-neutral-900 border-b border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
          <div>
            <h2 className="text-3xl sm:text-5xl font-editorial font-bold text-[#7E222A] tracking-tight">
              Categories
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 max-w-xl">
              Each piece is created to emphasize your individuality. Choose what speaks to your mood and defines your timeless presence.
            </p>
          </div>

          <Link
            to="/catalog"
            className="inline-flex items-center justify-center self-start sm:self-auto min-h-[44px] px-7 py-2.5 border border-neutral-800 text-xs font-medium uppercase tracking-[0.15em] hover:bg-black hover:text-white transition duration-300 shrink-0"
          >
            View All
          </Link>
        </div>

        {/* Mobile/Tablet: Horizontal Swipe | Desktop (lg+): 4-Column Grid */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.title}
              to={cat.link}
              className="group relative shrink-0 w-[72vw] sm:w-[44vw] lg:w-auto snap-start aspect-[3/4] overflow-hidden bg-neutral-900 block"
            >
              <LazyImage
                src={cat.image}
                alt={cat.title}
                wrapperClassName="w-full h-full bg-neutral-900"
                className="w-full h-full object-cover filter brightness-[0.75] contrast-[1.05] group-hover:scale-105 group-hover:brightness-[0.85] transition duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                <h3 className="font-editorial text-2xl sm:text-3xl text-white tracking-wider font-light drop-shadow-md group-hover:scale-105 transition duration-300">
                  {cat.title}
                </h3>
                <span className="text-[10px] uppercase tracking-[0.25em] text-neutral-200 mt-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition duration-300">
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
