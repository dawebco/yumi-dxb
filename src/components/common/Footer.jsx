import { useState } from "react";
import { Link } from "react-router-dom";
import { subscribeToNewsletter } from "../../firebase/newsletterService";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      alert("Please enter your email.");
      return;
    }

    try {
      setLoading(true);
      await subscribeToNewsletter(email);
      alert("Thank you for joining the YUMI private circle!");
      setEmail("");
    } catch (err) {
      alert(err.message || "Failed to subscribe.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer className="bg-white text-neutral-900 border-t border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 sm:gap-16 items-start">
          {/* Column 1: FAQ */}
          <div>
            <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#7E222A] tracking-tight mb-5">
              FAQ
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-xs sm:text-sm text-neutral-600 font-light">
              <li>
                <Link to="/our-story" className="hover:text-black transition">
                  About the Brand
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-black transition">
                  How to Place an Order
                </Link>
              </li>
              <li>
                <Link to="/shipping" className="hover:text-black transition">
                  Shipping & Delivery
                </Link>
              </li>
              <li>
                <Link to="/returns" className="hover:text-black transition">
                  7-Day Returns & Exchanges
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-black transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-black transition">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Newsletter */}
          <div className="md:max-w-md md:ml-auto w-full">
            <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#7E222A] tracking-tight mb-3">
              Newsletter
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 font-light mb-4">
              Join the YUMI private circle for early access to new collections and exclusive offers.
            </p>
            <form onSubmit={handleSubscribe} className="flex border border-neutral-300">
              <input
                type="email"
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-3 py-3 text-xs sm:text-sm w-full outline-none bg-transparent min-h-[44px]"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 min-h-[44px] bg-black text-white text-[11px] uppercase tracking-wider hover:bg-neutral-800 transition disabled:opacity-50 shrink-0"
              >
                {loading ? "..." : "Join"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom Sub-footer */}
      <div className="border-t border-neutral-100 py-6 text-xs text-neutral-400 font-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row justify-between items-center gap-3 text-center sm:text-left">
          <p>© 2024–2026 YUMI DXB Fashion. All rights reserved.</p>
          <p className="tracking-wide">Where Comfort Meets Elegance</p>
        </div>
      </div>
    </footer>
  );
}
