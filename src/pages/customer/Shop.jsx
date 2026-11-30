import { useState, useEffect } from "react";
import { FiFilter } from "react-icons/fi";
import { getAllProducts } from "../../firebase/productService";
import ProductCard from "../../components/customer/ProductCard";

const CATEGORIES = [
  { label: "All", value: "All" },
  { label: "New Arrivals", value: "new-arrivals" },
  { label: "Best Sellers", value: "best-sellers" },
  { label: "Nightwear", value: "nightwear" },
  { label: "Abayas", value: "abayas" },
  { label: "Kaftans", value: "kaftans" },
  { label: "Co-ord Sets", value: "coord-sets" },
];

export default function Shop() {
  const [category, setCategory] = useState("All");
  const [products, setProducts] = useState([]);
  const [sortBy, setSortBy] = useState("newest");
  const [filterOpen, setFilterOpen] = useState(false);
  const [bestSellerOnly, setBestSellerOnly] = useState(false);
  const [priceRange, setPriceRange] = useState("all");
  const [selectedSize, setSelectedSize] = useState("all");

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((data) => {
        if (active) setProducts(data || []);
      })
      .catch((err) => console.log(err));
    return () => {
      active = false;
    };
  }, []);

  const hasActiveFilters =
    category !== "All" ||
    bestSellerOnly ||
    priceRange !== "all" ||
    selectedSize !== "all";

  const clearAllFilters = () => {
    setCategory("All");
    setBestSellerOnly(false);
    setPriceRange("all");
    setSelectedSize("all");
    setSortBy("newest");
  };

  const filteredProducts = [...products]
    .filter((product) => {
      const matchesBestSeller = !bestSellerOnly || product.bestSeller === true;

      let matchesCategory = true;
      if (category === "best-sellers") {
        matchesCategory = product.bestSeller === true;
      } else if (category === "new-arrivals") {
        matchesCategory = product.newArrival === true || product.isNew === true || true;
      } else if (category !== "All") {
        matchesCategory = product.category?.toLowerCase() === category.toLowerCase();
      }

      const price = Number(product.price);
      let matchesPrice = true;
      if (priceRange === "0-999") matchesPrice = price <= 999;
      else if (priceRange === "1000-1999") matchesPrice = price >= 1000 && price <= 1999;
      else if (priceRange === "2000-2999") matchesPrice = price >= 2000 && price <= 2999;
      else if (priceRange === "3000+") matchesPrice = price >= 3000;

      const matchesSize =
        selectedSize === "all" ? true : Boolean(product.sizes?.[selectedSize]);

      return matchesCategory && matchesPrice && matchesSize && matchesBestSeller;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "low-high":
          return Number(a.price) - Number(b.price);
        case "high-low":
          return Number(b.price) - Number(a.price);
        case "newest":
        default:
          return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      }
    });

  return (
    <main className="bg-[#FAF8F5] pt-10 sm:pt-14 pb-12 sm:pb-16">
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
        <p className="uppercase tracking-[5px] text-[#B89B72] text-xs sm:text-sm">
          YUMI DXB Fashion
        </p>

        <h1 className="mt-3 sm:mt-4 text-4xl sm:text-5xl lg:text-6xl font-serif text-[#2E2A27]">
          Shop Collection
        </h1>

        <p className="mt-4 sm:mt-6 max-w-2xl mx-auto text-sm sm:text-base text-[#6A625B] leading-7 sm:leading-8">
          Discover thoughtfully designed nightwear, elegant abayas, flowing kaftans and sophisticated co-ord sets created for timeless comfort.
        </p>
      </section>

      {/* Toolbar: Horizontal Scrollable Category Pills */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 sm:mt-14">
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 no-scrollbar">
          {CATEGORIES.map((item) => (
            <button
              key={item.value}
              onClick={() => setCategory(item.value)}
              className={`shrink-0 min-h-[44px] px-5 py-2.5 rounded-full text-sm transition ${
                category === item.value
                  ? "bg-[#465348] text-white"
                  : "bg-white border border-[#E6E0D8] hover:border-[#B89B72]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Count + Filter & Sort Controls */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-[#6A625B]">
            Showing <span className="font-semibold">{filteredProducts.length}</span>{" "}
            {filteredProducts.length === 1 ? "product" : "products"}
          </p>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setFilterOpen(!filterOpen)}
              className="flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full border border-[#E6E0D8] bg-white text-sm hover:border-[#B89B72] transition"
            >
              <FiFilter />
              Filters
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#E6E0D8] bg-white text-sm outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="low-high">Price: Low → High</option>
              <option value="high-low">Price: High → Low</option>
            </select>
          </div>
        </div>

        {/* Filter Modal */}
        {filterOpen && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl relative">
              <button
                onClick={() => setFilterOpen(false)}
                className="absolute top-4 right-4 w-11 h-11 flex items-center justify-center text-2xl text-[#8A8178] hover:text-black"
                aria-label="Close filters"
              >
                ×
              </button>

              <h2 className="text-2xl font-semibold text-[#2E2A27] mb-6">
                Filters
              </h2>

              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <label className="font-medium text-sm">Price</label>
                  <select
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value)}
                    className="mt-2 w-full border border-[#E6E0D8] rounded-xl p-3 text-sm"
                  >
                    <option value="all">All</option>
                    <option value="0-999">Under ₹999</option>
                    <option value="1000-1999">₹1000 - ₹1999</option>
                    <option value="2000-2999">₹2000 - ₹2999</option>
                    <option value="3000+">Above ₹3000</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-sm">Size</label>
                  <select
                    value={selectedSize}
                    onChange={(e) => setSelectedSize(e.target.value)}
                    className="mt-2 w-full border border-[#E6E0D8] rounded-xl p-3 text-sm"
                  >
                    <option value="all">All</option>
                    <option value="S">S</option>
                    <option value="M">M</option>
                    <option value="L">L</option>
                    <option value="XL">XL</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <input
                  type="checkbox"
                  id="bestSeller"
                  checked={bestSellerOnly}
                  onChange={(e) => setBestSellerOnly(e.target.checked)}
                />
                <label htmlFor="bestSeller" className="text-sm">
                  Best Seller Only
                </label>
              </div>

              <div className="flex justify-end gap-3 mt-8">
                <button
                  onClick={() => {
                    setPriceRange("all");
                    setSelectedSize("all");
                    setBestSellerOnly(false);
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#E6E0D8] text-sm"
                >
                  Reset
                </button>
                <button
                  onClick={() => setFilterOpen(false)}
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#465348] text-white text-sm"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Products Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-8">
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                image={product.images?.[0]}
                title={product.name}
                price={product.price}
                discountActive={product.discountActive}
                discountedPrice={product.discountedPrice}
                discountType={product.discountType}
                discountValue={product.discountValue}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <h3 className="text-2xl font-semibold text-[#465348]">
              No products found
            </h3>
            <p className="mt-2 text-[#7A746E] text-sm">
              Try changing your filters or explore all collections.
            </p>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="mt-6 min-h-[44px] px-8 py-3 rounded-full bg-black text-white text-xs uppercase tracking-[0.2em] font-medium hover:bg-neutral-800 transition"
              >
                Clear All Filters
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
