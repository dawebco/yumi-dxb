import { Link } from "react-router-dom";
import { useRecentlyViewed } from "../../context/RecentlyViewedContext";

const formatPrice = (value) => `₹ ${Number(value || 0).toLocaleString("en-IN")}`;

export default function RecentlyViewed() {
  const { recentProducts } = useRecentlyViewed();

  if (!recentProducts.length) return null;

  return (
    <section className="yh-recent" aria-labelledby="yh-recent-title">
      <div className="yh-wrap">
        <h2 id="yh-recent-title" className="yh-recent__title">
          Recently viewed
        </h2>

        <div className="yh-grid yh-grid--recent">
          {recentProducts.map((product) => (
            <Link key={product.id} to={`/product/${product.id}`} className="yh-card">
              <div className="yh-card__media">
                {product.discountActive && (
                  <span className="yh-card__badge">
                    {product.discountType === "percentage"
                      ? `-${product.discountValue}%`
                      : "Sale"}
                  </span>
                )}
                <img
                  className="yh-card__img"
                  src={product.images?.[0]}
                  alt={product.name}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="yh-card__info">
                <span className="yh-card__name">{product.name}</span>
                <p className="yh-card__price">
                  {product.discountActive ? (
                    <>
                      <span className="yh-card__now">{formatPrice(product.discountedPrice)}</span>
                      <s className="yh-card__was">{formatPrice(product.price)}</s>
                    </>
                  ) : (
                    formatPrice(product.price)
                  )}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
