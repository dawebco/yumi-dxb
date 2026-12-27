import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiHeart } from "react-icons/fi";
import { getAllProducts } from "../../firebase/productService";
import { useCart } from "../../context/CartContext";
import { LineReveal, MagneticLink, Reveal } from "./Motion";
import SilkSweep from "./SilkSweep";
import TiltCard from "./TiltCard";

// Same selection as the previous Bestsellers block: flagged best sellers first,
// otherwise the first four products in the catalogue.
const selectBestSellers = (list) => {
  const best = list.filter((p) => p.bestSeller === true).slice(0, 4);
  return best.length > 0 ? best : list.slice(0, 4);
};

const formatPrice = (value) => `₹ ${Number(value || 0).toLocaleString("en-IN")}`;

function readWishlist() {
  try {
    return JSON.parse(localStorage.getItem("wishlist")) || [];
  } catch {
    return [];
  }
}

export default function HomeProductPreview() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState(readWishlist);
  const [added, setAdded] = useState(null);
  const addedTimer = useRef(0);
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((data) => {
        if (active) setProducts(selectBestSellers(data || []));
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearTimeout(addedTimer.current);
    };
  }, []);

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
      const ok = await addToCart(product, "M", 1);
      if (ok) {
        setAdded(product.id);
        clearTimeout(addedTimer.current);
        addedTimer.current = setTimeout(() => setAdded(null), 2600);
      }
    } catch {
      // errors are surfaced by CartContext
    }
  };

  if (!loading && products.length === 0) return null;

  return (
    <section className="yh-products" aria-labelledby="yh-products-title">
      <div className="yh-wrap">
        <header className="yh-products__head">
          <div>
            <Reveal as="p" className="yh-eyebrow">
              The edit
            </Reveal>
            <LineReveal id="yh-products-title" className="yh-h2" lines={["Most loved"]} />
          </div>
          <Reveal delay={0.15} y={12}>
            <MagneticLink to="/best-sellers" className="yh-cta">
              View all
            </MagneticLink>
          </Reveal>
        </header>

        <div className="yh-grid" role="list">
          {loading
            ? [0, 1, 2, 3].map((i) => (
                <div key={i} className="yh-card yh-card--ghost" role="listitem" aria-hidden="true">
                  <div className="yh-card__media" />
                  <div className="yh-card__ghost-line" />
                  <div className="yh-card__ghost-line yh-card__ghost-line--short" />
                </div>
              ))
            : products.map((product, i) => {
                const isWish = wishlist.includes(product.id);
                const images = product.images?.length
                  ? product.images
                  : [product.image].filter(Boolean);
                const onSale = product.discountActive && product.discountedPrice;
                const isAdded = added === product.id;

                return (
                  <TiltCard
                    key={product.id}
                    className="yh-card"
                    role="listitem"
                    delay={0.35 + i * 0.22}
                  >
                    <div className="yh-card__media">
                      <Link
                        to={`/product/${product.id}`}
                        className="yh-card__imglink"
                        aria-label={product.name}
                      >
                        <img
                          className="yh-card__img"
                          src={images[0]}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                        />
                        {images[1] && (
                          <img
                            className="yh-card__img yh-card__img--alt"
                            src={images[1]}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                      </Link>

                      {onSale && (
                        <span className="yh-card__badge">
                          {product.discountType === "percentage"
                            ? `-${product.discountValue}%`
                            : "Sale"}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleWishlist(product.id)}
                        className={`yh-card__wish ${isWish ? "is-on" : ""}`}
                        aria-pressed={isWish}
                        aria-label={
                          isWish
                            ? `Remove ${product.name} from wishlist`
                            : `Add ${product.name} to wishlist`
                        }
                      >
                        <FiHeart aria-hidden="true" />
                      </button>
                    </div>

                    <div className="yh-card__info">
                      <Link to={`/product/${product.id}`} className="yh-card__name">
                        {product.name}
                      </Link>
                      <button
                        type="button"
                        className={`yh-card__plus ${isAdded ? "is-added" : ""}`}
                        onClick={() => handleQuickAdd(product)}
                        aria-label={`Add ${product.name} to bag, size M`}
                      >
                        {isAdded ? "Added" : "+"}
                      </button>
                      <p className="yh-card__price">
                        {onSale ? (
                          <>
                            <span className="yh-card__now">
                              {formatPrice(product.discountedPrice)}
                            </span>
                            <s className="yh-card__was">{formatPrice(product.price)}</s>
                          </>
                        ) : (
                          formatPrice(product.price)
                        )}
                      </p>
                    </div>
                  </TiltCard>
                );
              })}
        </div>
        <p className="yh-sr" aria-live="polite">
          {added ? "Added to your bag." : ""}
        </p>
      </div>
      <SilkSweep />
    </section>
  );
}
