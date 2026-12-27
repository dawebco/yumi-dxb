import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { logout } from "../../services/authService";
import { useCart } from "../../context/CartContext";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiSearch,
  FiShoppingBag,
  FiMenu,
  FiChevronDown,
  FiX,
} from "react-icons/fi";
import AnnouncementBar from "./AnnouncementBar";
import SearchBar from "./SearchBar";
import YumiLogo from "../home/YumiLogo";
import featuredCollection from "../../assets/images/collections/featured-collection.png";
import "../../styles/yumi-home.css";

const SHOP_LINKS = [
  { to: "/catalog", label: "All Products" },
  { to: "/nightwear", label: "Nightwear" },
  { to: "/abayas", label: "Abayas" },
  { to: "/kaftans", label: "Kaftans" },
  { to: "/coord-sets", label: "Co-ord Sets" },
  { to: "/new-arrivals", label: "New Arrivals" },
  { to: "/best-sellers", label: "Best Sellers" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const shopMenuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [prevPathname, setPrevPathname] = useState(location.pathname);

  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setMobileOpen(false);
    setShopOpen(false);
  }

  const { user, accountOpen, setAccountOpen } = useAuth();
  const { totalItems } = useCart();

  useEffect(() => {
    function handleClickOutside(event) {
      if (shopMenuRef.current && !shopMenuRef.current.contains(event.target)) {
        setShopOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const updateWishlist = () => {
      try {
        const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
        setWishlistCount(wishlist.length);
      } catch {
        setWishlistCount(0);
      }
    };
    updateWishlist();
    window.addEventListener("storage", updateWishlist);
    return () => window.removeEventListener("storage", updateWishlist);
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* Home opens on the campaign photograph alone, so the announcement bar
          is left off there; its WhatsApp and Instagram links live in the footer. */}
      {!isHome && <AnnouncementBar />}

      <header
        className={`yumi-nav ${isHome ? "yumi-nav--home" : ""} ${
          scrolled ? "is-scrolled" : ""
        } sticky top-0 z-50`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="h-20 flex items-center justify-between gap-6">
            <div className="flex items-center gap-12">
              <Link to="/" className="yumi-nav__logo" aria-label="YUMI DXB Fashion, home">
                <YumiLogo variant="word" decorative />
              </Link>

              <nav className="yumi-nav__links hidden lg:flex items-center gap-8" aria-label="Main">
                <div
                  className="relative"
                  ref={shopMenuRef}
                  onMouseEnter={() => setShopOpen(true)}
                  onMouseLeave={() => setShopOpen(false)}
                >
                  <div className="flex items-center">
                    <Link
                      to="/catalog"
                      onClick={() => setShopOpen(false)}
                      className="yumi-nav__link"
                    >
                      Shop
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShopOpen((prev) => !prev)}
                      className="yumi-nav__caret"
                      aria-label="Toggle Shop Collections"
                      aria-expanded={shopOpen}
                    >
                      <FiChevronDown
                        className={`transition duration-300 ${shopOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>

                  {shopOpen && (
                    <>
                      <div
                        className="fixed inset-0 top-20 bg-[#3b2b23]/10 z-40"
                        onClick={() => setShopOpen(false)}
                      />
                      <div className="yumi-mega absolute left-0 top-12 w-[720px] max-w-[calc(100vw-2rem)] z-50">
                        <div className="grid grid-cols-2">
                          <div className="p-10">
                            <p className="yumi-mega__label">Shop collections</p>
                            <div className="mt-7 grid gap-1">
                              {SHOP_LINKS.map((item) => (
                                <Link
                                  key={item.to}
                                  to={item.to}
                                  onClick={() => setShopOpen(false)}
                                  className="yumi-mega__link"
                                >
                                  {item.label}
                                </Link>
                              ))}
                            </div>
                          </div>

                          <Link
                            to="/catalog"
                            onClick={() => setShopOpen(false)}
                            className="yumi-mega__feature"
                          >
                            <img
                              src={featuredCollection}
                              alt="Featured collection"
                              loading="lazy"
                              decoding="async"
                            />
                            <span>Featured collection</span>
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <Link to="/about-us" className="yumi-nav__link">
                  About Us
                </Link>

                <Link to="/contact" className="yumi-nav__link">
                  Contact Us
                </Link>
              </nav>
            </div>

            {/* Desktop: words, not icons */}
            <div className="yumi-nav__links hidden lg:flex items-center gap-8">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="yumi-nav__search"
              >
                Search
              </button>

              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                className="yumi-nav__link"
              >
                {user ? "Account" : "Log in"}
              </button>

              <Link to="/wishlist" className="yumi-nav__link">
                Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ""}
              </Link>

              <Link to="/cart" className="yumi-nav__link">
                Bag ({totalItems})
              </Link>
            </div>

            {/* Mobile Right Controls */}
            <div className="flex lg:hidden items-center gap-1">
              <button
                onClick={() => setSearchOpen(true)}
                className="w-11 h-11 flex items-center justify-center hover:opacity-60 transition"
                aria-label="Search"
              >
                <FiSearch size={19} strokeWidth={1.5} />
              </button>

              <Link
                to="/cart"
                className="relative w-11 h-11 flex items-center justify-center hover:opacity-60 transition"
                aria-label="Shopping Bag"
              >
                <FiShoppingBag size={19} strokeWidth={1.5} />
                {totalItems > 0 && (
                  <span className="yumi-nav__count">{totalItems}</span>
                )}
              </Link>

              <button
                onClick={() => setMobileOpen(true)}
                className="w-11 h-11 flex items-center justify-center"
                aria-label="Open menu"
              >
                <FiMenu size={22} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <SearchBar isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Account Popover */}
      {accountOpen && (
        <div className="fixed inset-0 z-[999]">
          <div
            className="absolute inset-0 bg-[#3b2b23]/30 backdrop-blur-sm"
            onClick={() => setAccountOpen(false)}
          />
          <div className="yumi-pop absolute right-4 sm:right-8 top-20 sm:top-24 w-[calc(100%-2rem)] sm:w-80 max-w-sm p-6 sm:p-8 z-10">
            <button
              onClick={() => setAccountOpen(false)}
              className="absolute top-3 right-3 w-11 h-11 flex items-center justify-center opacity-60 hover:opacity-100 transition"
              aria-label="Close"
            >
              <FiX size={18} />
            </button>

            {user ? (
              <>
                <h2 className="yumi-pop__title">Welcome</h2>
                <p className="yumi-pop__text break-words">
                  {user.displayName || user.email}
                </p>
                <Link
                  to="/profile"
                  onClick={() => setAccountOpen(false)}
                  className="yumi-btn yumi-btn--ghost mt-8"
                >
                  My Profile
                </Link>
                <button
                  onClick={async () => {
                    await logout();
                    setAccountOpen(false);
                    navigate("/login", { replace: true });
                  }}
                  className="yumi-btn mt-3"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <h2 className="yumi-pop__title">Welcome</h2>
                <p className="yumi-pop__text">Login to access your account.</p>
                <Link
                  to="/login"
                  onClick={() => setAccountOpen(false)}
                  className="yumi-btn mt-8"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setAccountOpen(false)}
                  className="yumi-btn yumi-btn--ghost mt-3"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[999] lg:hidden">
          <div
            className="absolute inset-0 bg-[#3b2b23]/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="yumi-drawer absolute left-0 top-0 h-full w-[85vw] max-w-xs overflow-y-auto flex flex-col">
            <div className="flex justify-between items-center px-6 h-20 border-b border-[#3b2b23]/10">
              <YumiLogo variant="word" decorative className="h-9 w-auto" />
              <button
                onClick={() => setMobileOpen(false)}
                className="w-11 h-11 flex items-center justify-center"
                aria-label="Close menu"
              >
                <FiX size={22} strokeWidth={1.5} />
              </button>
            </div>

            <nav className="yumi-drawer__nav flex flex-col p-6 gap-1">
              <Link to="/" onClick={() => setMobileOpen(false)} className="yumi-drawer__link">
                Home
              </Link>

              <div>
                <button
                  type="button"
                  onClick={() => setMobileShopOpen((prev) => !prev)}
                  className="yumi-drawer__link w-full justify-between"
                  aria-expanded={mobileShopOpen}
                >
                  <span>Shop</span>
                  <FiChevronDown
                    className={`transition duration-200 ${mobileShopOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {mobileShopOpen && (
                  <div className="pl-4 flex flex-col border-l border-[#3b2b23]/10 ml-1 my-1">
                    {SHOP_LINKS.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className="yumi-drawer__link yumi-drawer__link--sub"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {[
                { to: "/about-us", label: "About Us" },
                { to: "/contact", label: "Contact Us" },
                { to: "/wishlist", label: "Wishlist" },
                { to: "/cart", label: "Cart" },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="yumi-drawer__link"
                >
                  {item.label}
                </Link>
              ))}

              <div className="border-t border-[#3b2b23]/10 my-3 pt-3 flex flex-col gap-1">
                {user ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="yumi-drawer__link"
                    >
                      My Profile
                    </Link>
                    <button
                      onClick={async () => {
                        await logout();
                        setMobileOpen(false);
                        navigate("/login", { replace: true });
                      }}
                      className="yumi-drawer__link text-left text-[#a27779]"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="yumi-drawer__link"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMobileOpen(false)}
                      className="yumi-drawer__link"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
