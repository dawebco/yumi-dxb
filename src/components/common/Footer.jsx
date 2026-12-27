import { useState } from "react";
import { Link } from "react-router-dom";
import { subscribeToNewsletter } from "../../firebase/newsletterService";
import YumiLogo from "../home/YumiLogo";
import "../../styles/yumi-home.css";

const SHOP_LINKS = [
  { to: "/catalog", label: "All products" },
  { to: "/new-arrivals", label: "New arrivals" },
  { to: "/best-sellers", label: "Best sellers" },
  { to: "/nightwear", label: "Nightwear" },
  { to: "/kaftans", label: "Kaftans" },
  { to: "/coord-sets", label: "Co-ord sets" },
  { to: "/abayas", label: "Abayas" },
];

const HOUSE_LINKS = [
  { to: "/our-story", label: "Our story" },
  { to: "/contact", label: "Contact us" },
  { to: "/faq", label: "FAQs" },
  { to: "/shipping", label: "Shipping & delivery" },
  { to: "/returns", label: "7-day returns & exchanges" },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setStatus({ type: "error", text: "Please enter your email." });
      return;
    }

    try {
      setLoading(true);
      setStatus({ type: "", text: "" });
      await subscribeToNewsletter(email);
      setStatus({ type: "ok", text: "Thank you for joining the YUMI private circle!" });
      setEmail("");
    } catch (err) {
      setStatus({ type: "error", text: err.message || "Failed to subscribe." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer className="yf">
      {/* Newsletter band */}
      <div className="yf__news">
        <p className="yf__script" aria-hidden="true">
          stay close
        </p>
        <form onSubmit={handleSubscribe} className="yf__form" noValidate>
          <label htmlFor="yf-email" className="yf__label">
            Join the <em>private</em> circle
          </label>
          <p className="yf__hint">
            Early access to new collections and exclusive offers.
          </p>
          <div className="yf__field">
            <input
              id="yf-email"
              type="email"
              autoComplete="email"
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" disabled={loading}>
              {loading ? "Joining" : "Join"}
            </button>
          </div>
          <p
            className={`yf__status ${status.type === "error" ? "is-error" : ""}`}
            role="status"
            aria-live="polite"
          >
            {status.text}
          </p>
        </form>
      </div>

      <div className="yf__inner">
        <div className="yf__top">
          <div className="yf__brand">
            <Link to="/" className="yf__logo-link" aria-label="YUMI home">
              <YumiLogo variant="markWord" className="yf__logo" decorative />
            </Link>
            <p className="yf__about">
              A sister-founded label for nightwear, kaftans and co-ord sets,
              designed and made by YUMI.
            </p>
          </div>

          <nav className="yf__cols" aria-label="Footer">
            <div>
              <h3>Shop</h3>
              <ul>
                {SHOP_LINKS.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>The house</h3>
              <ul>
                {HOUSE_LINKS.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Follow</h3>
              <ul>
                <li>
                  <a href="https://www.instagram.com/yumi_dxb" target="_blank" rel="noopener noreferrer">
                    Instagram · @yumi_dxb
                  </a>
                </li>
                <li>
                  <a href="https://wa.me/917349558926" target="_blank" rel="noopener noreferrer">
                    WhatsApp · +91 73495 58926
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

      </div>

      {/* Full-width dark brown marquee bar */}
      <div className="yf__marquee" role="region" aria-label="Store highlights and policies">
        <div className="yf__marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="yf__marquee-group" aria-hidden={dup === 1}>
              <Link to="/shipping" tabIndex={dup === 1 ? -1 : undefined}>
                FREE SHIPPING ON ORDERS OVER ₹2,500
              </Link>
              <span className="yf__dot" aria-hidden="true">·</span>
              <Link to="/returns" tabIndex={dup === 1 ? -1 : undefined}>
                7-DAY EASY RETURNS &amp; EXCHANGES
              </Link>
              <span className="yf__dot" aria-hidden="true">·</span>
              <span>SECURE ONLINE PAYMENTS</span>
              <span className="yf__dot" aria-hidden="true">·</span>
              <Link to="/privacy" tabIndex={dup === 1 ? -1 : undefined}>
                Privacy policy
              </Link>
              <span className="yf__dot" aria-hidden="true">·</span>
              <Link to="/terms" tabIndex={dup === 1 ? -1 : undefined}>
                Terms &amp; conditions
              </Link>
              <span className="yf__dot" aria-hidden="true">·</span>
              <span>Where comfort meets elegance</span>
              <span className="yf__dot" aria-hidden="true">·</span>
            </div>
          ))}
        </div>
      </div>

      {/* Centered copyright bar */}
      <div className="yf__copy">
        <p>© 2024–2026 YUMI DXB Fashion. All rights reserved.</p>
      </div>
    </footer>
  );
}
