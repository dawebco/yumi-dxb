import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { logout } from "../../services/authService";
import { useCart } from "../../context/CartContext";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiSearch,
  FiHeart,
  FiShoppingBag,
  FiUser,
  FiMenu,
  FiChevronDown,
  FiX,
} from "react-icons/fi";
import AnnouncementBar from "./AnnouncementBar";
import SearchBar from "./SearchBar";
import featuredCollection from "../../assets/images/collections/featured-collection.png";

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
      <AnnouncementBar />

      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          isHome
            ? scrolled
              ? "bg-white/95 backdrop-blur-xl border-b border-neutral-200 shadow-sm text-neutral-900 -mb-20"
              : "bg-gradient-to-b from-black/60 via-black/20 to-transparent border-b border-transparent shadow-none text-white -mb-20"
            : "bg-white/95 backdrop-blur-xl border-b border-neutral-200 shadow-sm text-neutral-900"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="h-20 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3 group">
              <span className="font-editorial text-2xl sm:text-3xl tracking-[0.25em] uppercase font-medium">
                YUMI
              </span>
              <span className="text-[10px] tracking-[0.2em] uppercase opacity-70 hidden sm:inline-block border-l border-current pl-3">
                DXB FASHION
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-10 text-xs uppercase tracking-[0.2em] font-medium">
              <div
                className="relative"
                ref={shopMenuRef}
                onMouseEnter={() => setShopOpen(true)}
                onMouseLeave={() => setShopOpen(false)}
              >
                <div className="flex items-center gap-1">
                  <Link
                    to="/catalog"
                    onClick={() => setShopOpen(false)}
                    className="relative group transition-opacity hover:opacity-75 uppercase"
                  >
                    SHOP
                    <span className="absolute left-0 -bottom-1 w-0 h-[1.5px] bg-current transition-all duration-300 group-hover:w-full" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShopOpen((prev) => !prev)}
                    className="p-1 hover:opacity-75 transition"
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
                      className="fixed inset-0 top-20 bg-black/20 z-40"
                      onClick={() => setShopOpen(false)}
                    />
                    <div className="absolute left-1/2 -translate-x-1/2 top-9 w-[760px] max-w-[calc(100vw-2rem)] bg-white text-[#2E2A27] rounded-3xl shadow-2xl border border-[#ECE8E3] overflow-hidden z-50">
                      <div className="grid grid-cols-2">
                        <div className="p-10">
                          <p className="uppercase tracking-[4px] text-xs text-[#8A8178] mb-6">
                            Shop Collections
                          </p>
                          <div className="space-y-4">
                            {[
                              { to: "/catalog", label: "All Products" },
                              { to: "/nightwear", label: "Nightwear" },
                              { to: "/abayas", label: "Abayas" },
                              { to: "/kaftans", label: "Kaftans" },
                              { to: "/coord-sets", label: "Co-ord Sets" },
                              { to: "/new-arrivals", label: "New Arrivals" },
                              { to: "/best-sellers", label: "Best Sellers" },
                            ].map((item) => (
                              <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setShopOpen(false)}
                                className="block hover:text-[#C3A274] transition"
                              >
                                {item.label}
                              </Link>
                            ))}
                          </div>
                        </div>

                        <div className="bg-[#F8F5F1] p-8">
                          <img
                            src={featuredCollection}
                            alt="Featured Collection"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-[220px] object-cover object-top rounded-2xl"
                          />
                          <h3 className="text-3xl font-serif mt-5 text-[#2E2A27]">
                            Featured Collection
                          </h3>
                          <p className="mt-3 text-[#6F6A65] leading-7 normal-case tracking-normal font-normal">
                            Discover timeless silhouettes designed with comfort, elegance and everyday luxury in mind.
                          </p>
                          <Link
                            to="/catalog"
                            onClick={() => setShopOpen(false)}
                            className="inline-block mt-5 text-[#465348] font-medium hover:text-[#C3A274]"
                          >
                            Explore Collection →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <Link to="/about-us" className="relative group">
                About Us
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-[#C3A274] transition-all duration-300 group-hover:w-full" />
              </Link>

              <Link to="/contact" className="relative group">
                Contact Us
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-[#C3A274] transition-all duration-300 group-hover:w-full" />
              </Link>
            </nav>

            {/* Desktop Right Icons */}
            <div className="hidden lg:flex items-center gap-4">
              <button
                onClick={() => setSearchOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-full hover:text-[#C3A274] transition text-xl"
                aria-label="Search"
              >
                <FiSearch />
              </button>

              <button
                onClick={() => setAccountOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-full hover:text-[#C3A274] transition text-xl"
                aria-label="Account"
              >
                <FiUser />
              </button>

              <Link
                to="/wishlist"
                className="relative w-11 h-11 flex items-center justify-center rounded-full hover:text-[#C3A274] transition text-xl"
                aria-label="Wishlist"
              >
                <FiHeart />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#465348] text-white text-[10px] flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                className="relative w-11 h-11 flex items-center justify-center rounded-full hover:text-[#C3A274] transition text-xl"
                aria-label="Shopping Bag"
              >
                <FiShoppingBag />
                {totalItems > 0 && (
                  <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#465348] text-white text-[10px] flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Link>
            </div>

            {/* Mobile Right Controls */}
            <div className="flex lg:hidden items-center gap-1">
              <button
                onClick={() => setSearchOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-full hover:opacity-75 transition"
                aria-label="Search"
              >
                <FiSearch size={20} />
              </button>

              <Link
                to="/cart"
                className="relative w-11 h-11 flex items-center justify-center rounded-full hover:opacity-75 transition"
                aria-label="Shopping Bag"
              >
                <FiShoppingBag size={20} />
                {totalItems > 0 && (
                  <span className="absolute top-1.5 right-1 w-4 h-4 rounded-full bg-[#465348] text-white text-[10px] flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Link>

              <button
                onClick={() => setMobileOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-full"
                aria-label="Open menu"
              >
                <FiMenu size={24} />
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
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setAccountOpen(false)}
          />
          <div className="absolute right-4 sm:right-8 top-20 sm:top-28 w-[calc(100%-2rem)] sm:w-80 max-w-sm bg-white rounded-3xl shadow-2xl p-6 sm:p-8 z-10">
            <button
              onClick={() => setAccountOpen(false)}
              className="absolute top-4 right-4 w-11 h-11 flex items-center justify-center text-neutral-400 hover:text-neutral-700 transition"
              aria-label="Close"
            >
              <FiX size={20} />
            </button>

            {user ? (
              <>
                <h2 className="text-3xl font-serif text-[#2E2A27]">Welcome</h2>
                <p className="mt-3 text-[#777] break-words">
                  {user.displayName || user.email}
                </p>
                <Link
                  to="/profile"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center justify-center mt-8 w-full min-h-[44px] py-3 rounded-full border border-[#2E2A27] hover:bg-[#2E2A27] hover:text-white transition font-medium"
                >
                  My Profile
                </Link>
                <button
                  onClick={async () => {
                    await logout();
                    setAccountOpen(false);
                    navigate("/login", { replace: true });
                  }}
                  className="block mt-4 w-full min-h-[44px] py-3 rounded-full bg-[#465348] text-white hover:bg-[#39443A] transition font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <h2 className="text-3xl font-serif text-[#2E2A27]">Welcome</h2>
                <p className="mt-2 text-[#777]">Login to access your account.</p>
                <Link
                  to="/login"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center justify-center mt-8 w-full min-h-[44px] py-3 rounded-full bg-[#465348] text-white hover:bg-[#39443A] transition font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center justify-center mt-4 w-full min-h-[44px] py-3 rounded-full border border-[#2E2A27] hover:bg-[#2E2A27] hover:text-white transition font-medium"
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
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[85vw] max-w-xs bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-[#ECE8E3]">
              <h2 className="text-2xl font-serif tracking-widest">YUMI</h2>
              <button
                onClick={() => setMobileOpen(false)}
                className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-neutral-100"
                aria-label="Close menu"
              >
                <FiX size={24} />
              </button>
            </div>

            <nav className="flex flex-col p-6 gap-1 text-base">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] flex items-center px-2 rounded-lg hover:bg-[#F8F5F1]"
              >
                Home
              </Link>

              <div>
                <button
                  type="button"
                  onClick={() => setMobileShopOpen((prev) => !prev)}
                  className="w-full min-h-[44px] flex items-center justify-between px-2 rounded-lg hover:bg-[#F8F5F1] font-medium"
                >
                  <span>Shop</span>
                  <FiChevronDown
                    className={`transition duration-200 ${mobileShopOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {mobileShopOpen && (
                  <div className="pl-4 flex flex-col gap-1 border-l border-[#ECE8E3] ml-2 my-1">
                    {[
                      { to: "/catalog", label: "All Products" },
                      { to: "/nightwear", label: "Nightwear" },
                      { to: "/abayas", label: "Abayas" },
                      { to: "/kaftans", label: "Kaftans" },
                      { to: "/coord-sets", label: "Co-ord Sets" },
                      { to: "/new-arrivals", label: "New Arrivals" },
                      { to: "/best-sellers", label: "Best Sellers" },
                    ].map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className="min-h-[44px] flex items-center px-2 text-sm text-[#6F6A65] rounded-lg hover:bg-[#F8F5F1]"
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
                  className="min-h-[44px] flex items-center px-2 rounded-lg hover:bg-[#F8F5F1]"
                >
                  {item.label}
                </Link>
              ))}

              <div className="border-t border-[#ECE8E3] my-3 pt-3 flex flex-col gap-1">
                {user ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="min-h-[44px] flex items-center px-2 rounded-lg hover:bg-[#F8F5F1]"
                    >
                      My Profile
                    </Link>
                    <button
                      onClick={async () => {
                        await logout();
                        setMobileOpen(false);
                        navigate("/login", { replace: true });
                      }}
                      className="min-h-[44px] flex items-center px-2 text-left text-red-600 rounded-lg hover:bg-red-50"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="min-h-[44px] flex items-center px-2 rounded-lg hover:bg-[#F8F5F1]"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMobileOpen(false)}
                      className="min-h-[44px] flex items-center px-2 rounded-lg hover:bg-[#F8F5F1]"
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
