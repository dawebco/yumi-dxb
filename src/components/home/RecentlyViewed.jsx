import { Link } from "react-router-dom";
import { useRecentlyViewed } from "../../context/RecentlyViewedContext";
import LazyImage from "../common/LazyImage";

export default function RecentlyViewed() {
  const { recentProducts } = useRecentlyViewed();

  if (!recentProducts.length) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
      <h2 className="text-3xl sm:text-4xl font-editorial font-bold text-[#7E222A] tracking-tight mb-8 sm:mb-12">
        Recently Viewed
      </h2>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
        {recentProducts.map((product) => (
          <Link
            key={product.id}
            to={`/product/${product.id}`}
            className="group flex flex-col"
          >
            <div className="relative aspect-[3/4] bg-neutral-100 overflow-hidden">
              {product.discountActive && (
                <span className="absolute top-2.5 left-2.5 z-10 bg-[#465348] text-white text-[11px] font-medium px-2.5 py-1 rounded-full">
                  {product.discountType === "percentage"
                    ? `${product.discountValue}% OFF`
                    : "SALE"}
                </span>
              )}

              <LazyImage
                src={product.images?.[0]}
                alt={product.name}
                wrapperClassName="w-full h-full"
                className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-700"
              />
            </div>

            <div className="pt-3 sm:pt-4 flex flex-col flex-1 justify-between">
              <div>
                <h3 className="text-sm font-medium text-neutral-900 line-clamp-1 group-hover:text-[#7E222A] transition">
                  {product.name}
                </h3>

                <div className="mt-1">
                  {product.discountActive ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-green-700">
                        ₹{product.discountedPrice?.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-neutral-400 line-through">
                        ₹{product.price?.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-neutral-800">
                      ₹{product.price?.toLocaleString("en-IN")}
                    </p>
                  )}
                </div>
              </div>

              <span className="mt-3 w-full min-h-[44px] inline-flex items-center justify-center border border-neutral-300 text-xs uppercase tracking-[0.15em] font-medium text-neutral-800 group-hover:border-black group-hover:bg-black group-hover:text-white transition duration-300">
                View Product
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
