import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { getAllProducts } from "../../firebase/productService";
import { useCart } from "../../context/CartContext";
import { FiHeart } from "react-icons/fi";
import LazyImage from "../common/LazyImage";

export default function ProductShowcase({
  title,
  viewAllTo,
  viewAllLabel = "View All",
  selectProducts,
}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("wishlist")) || [];
    } catch {
      return [];
    }
  });
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((data) => {
        if (!active) return;
        const list = data || [];
        setProducts(selectProducts ? selectProducts(list) : list.slice(0, 4));
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectProducts]);

  const toggleWishlist = (productId) => {
    const next = wishlist.includes(productId)
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];
    setWishlist(next);
    localStorage.setItem("wishlist", JSON.stringify(next));
    window.dispatchEvent(new Event("storage"));
  };

  const handleQuickAdd = async (product) => {
    try {
      const added = await addToCart(product, "M", 1);
      if (added) {
        alert(`${product.name} added to your bag!`);
      }
    } catch {
      // handled by CartContext
    }
  };

  if (!loading && products.length === 0) return null;

  return (
    <section className="py-14 sm:py-20 bg-white text-neutral-900 border-b border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10 sm:mb-14">
          <h2 className="text-3xl sm:text-5xl font-editorial font-bold text-[#7E222A] tracking-tight">
            {title}
          </h2>

          <Link
            to={viewAllTo}
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2 border border-neutral-800 text-xs font-medium uppercase tracking-[0.15em] hover:bg-black hover:text-white transition duration-300"
          >
            {viewAllLabel}
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-[3/4] bg-neutral-200" />
                <div className="h-4 bg-neutral-200 mt-4 w-3/4" />
                <div className="h-4 bg-neutral-200 mt-2 w-1/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
            {products.map((product) => {
              const isWish = wishlist.includes(product.id);
              const imageSrc = product.images?.[0] || product.image || "";

              return (
                <div key={product.id} className="group flex flex-col">
                  <div className="relative aspect-[3/4] bg-neutral-100 overflow-hidden">
                    <Link to={`/product/${product.id}`} className="block h-full w-full">
                      <LazyImage
                        src={imageSrc}
                        alt={product.name}
                        wrapperClassName="w-full h-full"
                        className="w-full h-full object-cover object-top transition duration-700 group-hover:scale-105"
                      />
                    </Link>

                    <button
                      onClick={() => toggleWishlist(product.id)}
                      className={`absolute top-2.5 right-2.5 w-11 h-11 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center transition shadow-sm hover:scale-105 ${
                        isWish ? "text-[#7E222A]" : "text-neutral-600 hover:text-black"
                      }`}
                      aria-label="Toggle Wishlist"
                    >
                      <FiHeart className={`text-base ${isWish ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  <div className="pt-3 sm:pt-4 pb-2 flex-1 flex flex-col justify-between">
                    <div>
                      <Link
                        to={`/product/${product.id}`}
                        className="text-sm font-medium text-neutral-900 hover:text-[#7E222A] transition line-clamp-1"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-sm font-semibold text-neutral-800">
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <button
                      onClick={() => handleQuickAdd(product)}
                      className="mt-3 w-full min-h-[44px] py-2.5 border border-neutral-300 text-xs uppercase tracking-[0.15em] font-medium text-neutral-800 hover:border-black hover:bg-black hover:text-white transition duration-300"
                    >
                      Add to Bag
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
