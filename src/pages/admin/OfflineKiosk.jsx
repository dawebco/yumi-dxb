import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiCreditCard,
  FiDollarSign,
  FiMinus,
  FiPlus,
  FiPrinter,
  FiSearch,
  FiShoppingCart,
  FiTag,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import {
  getAllProducts,
  SIZE_OPTIONS,
  updateProductStock,
} from "../../firebase/productService";
import { validateCoupon } from "../../firebase/couponService";
import { createOfflineOrder } from "../../firebase/offlineOrderService";

const STEPS = [
  { id: 1, label: "Products" },
  { id: 2, label: "Cart & Coupon" },
  { id: 3, label: "Customer & Payment" },
  { id: 4, label: "Bill" },
];

export default function OfflineKiosk() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Step 1 filters & per-card selections
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedSize, setSelectedSize] = useState({});
  const [selectedQty, setSelectedQty] = useState({});

  // Step 2 cart & coupon
  const [cart, setCart] = useState([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // Step 3 customer & payment
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  // Step 4 completed bill
  const [completedBill, setCompletedBill] = useState(null);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await getAllProducts();
      setProducts((data || []).filter((p) => p.status !== "inactive"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((data) => {
        if (active) setProducts((data || []).filter((p) => p.status !== "inactive"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ["all", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (search && !p.name?.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [products, category, search]);

  const getUnitPrice = (p) =>
    p.discountActive && p.discountedPrice ? Number(p.discountedPrice) : Number(p.price || 0);

  const getStock = (product, size) => Number(product?.sizes?.[size]?.stock || 0);

  const getCartQty = (productId, size) =>
    cart.find((c) => c.productId === productId && c.size === size)?.quantity || 0;

  const handleAddToCart = (product) => {
    const size = selectedSize[product.id];
    if (!size) return;
    const stock = getStock(product, size);
    const inCart = getCartQty(product.id, size);
    const qtyToAdd = Number(selectedQty[product.id] || 1);

    if (qtyToAdd < 1 || inCart + qtyToAdd > stock) return;

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.size === size);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qtyToAdd };
        return copy;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          image: product.images?.[0] || "",
          price: getUnitPrice(product),
          size,
          quantity: qtyToAdd,
          maxStock: stock,
        },
      ];
    });
    setSelectedQty((prev) => ({ ...prev, [product.id]: 1 }));
  };

  const updateCartItemQty = (productId, size, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId || item.size !== size) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.maxStock) return item;
          return { ...item, quantity: nextQty };
        })
        .filter(Boolean)
    );
  };

  const removeCartItem = (productId, size) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const discount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.minOrder && subtotal < Number(appliedCoupon.minOrder)) return 0;
    if (appliedCoupon.type === "percentage") {
      return Math.round((subtotal * Number(appliedCoupon.discount || 0)) / 100);
    }
    return Math.min(subtotal, Number(appliedCoupon.discount || 0));
  }, [appliedCoupon, subtotal]);

  const finalTotal = Math.max(0, subtotal - discount);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError("");
    const code = couponInput.trim();
    if (!code) return;

    setCheckingCoupon(true);
    try {
      const coupon = await validateCoupon(code);
      if (!coupon) {
        setCouponError("Invalid or expired coupon code.");
        return;
      }
      if (coupon.minOrder && subtotal < Number(coupon.minOrder)) {
        setCouponError(`Minimum order of ₹${coupon.minOrder} required for this coupon.`);
        return;
      }
      setAppliedCoupon(coupon);
      setCouponInput("");
    } catch {
      setCouponError("Failed to validate coupon.");
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setCheckoutError("");

    if (!customerName.trim() || !customerPhone.trim()) {
      setCheckoutError("Customer name and phone number are required.");
      return;
    }

    setSubmitting(true);
    try {
      const orderItems = cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        image: item.image,
        price: item.price,
        size: item.size,
        quantity: item.quantity,
      }));
      const orderId = await createOfflineOrder({
        items: orderItems,
        subtotal,
        discount,
        total: finalTotal,
        couponCode: appliedCoupon?.code || null,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        paymentMethod,
      });

      await Promise.all(
        cart.map((item) =>
          updateProductStock(item.productId, item.size, item.quantity)
        )
      );

      setCompletedBill({
        id: orderId,
        date: new Date(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        paymentMethod,
        items: orderItems,
        subtotal,
        discount,
        couponCode: appliedCoupon?.code || null,
        total: finalTotal,
      });
      setStep(4);
    } catch (err) {
      console.error(err);
      setCheckoutError("Failed to complete checkout. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewSale = async () => {
    setCart([]);
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
    setCustomerName("");
    setCustomerPhone("");
    setPaymentMethod("Cash");
    setCompletedBill(null);
    setSelectedSize({});
    setSelectedQty({});
    setStep(1);
    await loadProducts();
  };

  const totalCartItems = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F8F5F1] text-[#2E2A27]">
      {/* Top Bar (hidden when printing bill) */}
      <header className="bg-white border-b border-[#ECE8E3] px-6 py-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/admin/offline")}
            className="inline-flex items-center gap-2 text-sm text-[#6F6A65] hover:text-[#2E2A27] px-3 py-1.5 rounded-full border border-[#ECE8E3]"
          >
            <FiArrowLeft /> Exit Kiosk
          </button>
          <div>
            <h1 className="text-xl font-serif">YUMI Offline Kiosk</h1>
            <p className="text-xs text-[#8A8178]">In-Store Billing Terminal</p>
          </div>
        </div>

        {/* Stepper */}
        <div className="flex items-center gap-2 text-xs font-medium overflow-x-auto max-w-full pb-1">
          {STEPS.map((s, idx) => (
            <div key={s.id} className="flex items-center gap-2">
              <span
                className={`px-3 py-1.5 rounded-full ${
                  step === s.id
                    ? "bg-[#465348] text-white"
                    : step > s.id
                    ? "bg-green-100 text-green-800"
                    : "bg-[#F4F0EB] text-[#8A8178]"
                }`}
              >
                {s.id}. {s.label}
              </span>
              {idx < STEPS.length - 1 && <span className="text-[#C7C0B8]">/</span>}
            </div>
          ))}
        </div>

        {step === 1 && (
          <button
            onClick={() => setStep(2)}
            disabled={cart.length === 0}
            className="inline-flex items-center gap-2 bg-[#465348] text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-[#39443A] transition disabled:opacity-50"
          >
            <FiShoppingCart />
            Cart ({totalCartItems})
            <FiArrowRight />
          </button>
        )}
      </header>

      <main className="max-w-6xl mx-auto p-6">
        {/* ───────── STEP 1: PRODUCTS ───────── */}
        {step === 1 && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="relative flex-1 w-full sm:min-w-[240px] max-w-md">
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A8178]" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-[#ECE8E3] outline-none focus:border-[#465348]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs font-medium capitalize transition ${
                      category === cat
                        ? "bg-[#465348] text-white"
                        : "bg-white border border-[#ECE8E3] text-[#6F6A65] hover:bg-[#F4F0EB]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p className="text-[#8A8178] py-12 text-center">Loading products...</p>
            ) : filteredProducts.length === 0 ? (
              <p className="text-[#8A8178] py-12 text-center">No products found.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => {
                  const activeSize = selectedSize[product.id] || "";
                  const availStock = activeSize ? getStock(product, activeSize) - getCartQty(product.id, activeSize) : 0;
                  const qty = Number(selectedQty[product.id] || 1);
                  const unitPrice = getUnitPrice(product);

                  return (
                    <div
                      key={product.id}
                      className="bg-white rounded-2xl border border-[#ECE8E3] overflow-hidden flex flex-col"
                    >
                      <div className="h-48 bg-[#F4F0EB] overflow-hidden">
                        {product.images?.[0] && (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col">
                        <p className="text-xs uppercase tracking-wider text-[#8A8178] capitalize">
                          {product.category}
                        </p>
                        <h3 className="font-serif text-lg mt-0.5">{product.name}</h3>
                        <div className="mt-1 mb-4">
                          {product.discountActive && product.discountedPrice ? (
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-green-700">₹{unitPrice}</span>
                              <span className="text-xs line-through text-[#8A8178]">₹{product.price}</span>
                            </div>
                          ) : (
                            <span className="font-semibold">₹{unitPrice}</span>
                          )}
                        </div>

                        {/* Size selector */}
                        <div className="mb-4">
                          <p className="text-xs text-[#8A8178] mb-2">Select Size</p>
                          <div className="flex flex-wrap gap-2">
                            {SIZE_OPTIONS.map((sz) => {
                              const remaining = getStock(product, sz) - getCartQty(product.id, sz);
                              const disabled = remaining <= 0;
                              const isSel = activeSize === sz;
                              return (
                                <button
                                  key={sz}
                                  disabled={disabled}
                                  onClick={() => {
                                    setSelectedSize((prev) => ({ ...prev, [product.id]: sz }));
                                    setSelectedQty((prev) => ({ ...prev, [product.id]: 1 }));
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                    disabled
                                      ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                                      : isSel
                                      ? "bg-[#465348] text-white border-[#465348]"
                                      : "bg-white text-[#2E2A27] border-[#ECE8E3] hover:border-[#465348]"
                                  }`}
                                >
                                  {sz} ({Math.max(0, remaining)})
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Quantity + Add */}
                        <div className="mt-auto flex items-center gap-3 pt-2">
                          <div className="flex items-center border border-[#ECE8E3] rounded-full">
                            <button
                              type="button"
                              disabled={!activeSize || qty <= 1}
                              onClick={() =>
                                setSelectedQty((prev) => ({ ...prev, [product.id]: Math.max(1, qty - 1) }))
                              }
                              className="p-2 text-[#6F6A65] disabled:opacity-40"
                            >
                              <FiMinus size={14} />
                            </button>
                            <span className="px-2 text-sm font-medium min-w-[24px] text-center">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={!activeSize || qty >= availStock}
                              onClick={() =>
                                setSelectedQty((prev) => ({
                                  ...prev,
                                  [product.id]: Math.min(availStock, qty + 1),
                                }))
                              }
                              className="p-2 text-[#6F6A65] disabled:opacity-40"
                            >
                              <FiPlus size={14} />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={!activeSize || availStock <= 0}
                            onClick={() => handleAddToCart(product)}
                            className="flex-1 py-2.5 px-4 rounded-full bg-[#465348] text-white text-sm font-medium hover:bg-[#39443A] transition disabled:opacity-40"
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ───────── STEP 2: CART & COUPONS ───────── */}
        {step === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#ECE8E3] p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-serif">Kiosk Cart</h2>
                <button
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 text-sm text-[#465348] hover:underline"
                >
                  <FiArrowLeft /> Back to Products
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="py-12 text-center text-[#8A8178]">
                  Cart is empty. Go back to add products.
                </div>
              ) : (
                <div className="divide-y divide-[#ECE8E3]">
                  {cart.map((item) => (
                    <div key={`${item.productId}-${item.size}`} className="py-4 flex items-center gap-4">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="w-16 h-16 rounded-xl object-cover bg-[#F4F0EB]"
                        />
                      )}
                      <div className="flex-1">
                        <h3 className="font-medium">{item.name}</h3>
                        <p className="text-xs text-[#8A8178]">
                          Size: {item.size} • ₹{item.price} each
                        </p>
                      </div>

                      <div className="flex items-center border border-[#ECE8E3] rounded-full">
                        <button
                          onClick={() => updateCartItemQty(item.productId, item.size, -1)}
                          className="p-2 text-[#6F6A65]"
                        >
                          <FiMinus size={14} />
                        </button>
                        <span className="px-3 text-sm font-medium">{item.quantity}</span>
                        <button
                          onClick={() => updateCartItemQty(item.productId, item.size, 1)}
                          disabled={item.quantity >= item.maxStock}
                          className="p-2 text-[#6F6A65] disabled:opacity-40"
                        >
                          <FiPlus size={14} />
                        </button>
                      </div>

                      <div className="w-24 text-right font-medium">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </div>

                      <button
                        onClick={() => removeCartItem(item.productId, item.size)}
                        className="p-2 text-[#8A8178] hover:text-red-600"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Summary + Coupon */}
            <div className="bg-white rounded-2xl border border-[#ECE8E3] p-6 h-fit">
              <h3 className="text-xl font-serif mb-4">Order Summary</h3>

              <form onSubmit={handleApplyCoupon} className="mb-4">
                <label className="text-xs text-[#8A8178] uppercase tracking-wider block mb-2">
                  Coupon Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <FiTag className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8178]" size={14} />
                    <input
                      type="text"
                      placeholder="Enter code"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#ECE8E3] text-sm uppercase outline-none focus:border-[#465348]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={checkingCoupon || cart.length === 0}
                    className="px-4 py-2 rounded-xl bg-[#465348] text-white text-sm hover:bg-[#39443A] disabled:opacity-50"
                  >
                    {checkingCoupon ? "..." : "Apply"}
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-600 mt-1.5">{couponError}</p>}
                {appliedCoupon && (
                  <div className="mt-2 flex items-center justify-between bg-green-50 text-green-800 px-3 py-2 rounded-xl text-xs">
                    <span>
                      Applied: <strong>{appliedCoupon.code}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      className="hover:text-red-600"
                    >
                      <FiX size={14} />
                    </button>
                  </div>
                )}
              </form>

              <div className="space-y-2 text-sm border-t border-[#ECE8E3] pt-4">
                <div className="flex justify-between text-[#6F6A65]">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>Discount</span>
                    <span>-₹{discount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-serif pt-2 border-t border-[#ECE8E3]">
                  <span>Final Total</span>
                  <span>₹{finalTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <button
                  onClick={() => setStep(3)}
                  disabled={cart.length === 0}
                  className="w-full py-3 rounded-full bg-[#465348] text-white text-sm font-medium hover:bg-[#39443A] transition disabled:opacity-50"
                >
                  Continue to Customer Details →
                </button>
                <button
                  onClick={() => setStep(1)}
                  className="w-full py-2.5 rounded-full border border-[#ECE8E3] text-sm text-[#6F6A65] hover:bg-[#F4F0EB]"
                >
                  ← Back to Products
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────── STEP 3: CUSTOMER & PAYMENT MODE ───────── */}
        {step === 3 && (
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-[#ECE8E3] p-8">
            <button
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 text-sm text-[#6F6A65] hover:text-[#2E2A27] mb-6"
            >
              <FiArrowLeft /> Back to Cart
            </button>

            <h2 className="text-2xl font-serif mb-6">Customer Details & Payment</h2>

            {checkoutError && (
              <p className="text-sm text-red-600 bg-red-50 px-4 py-2.5 rounded-xl mb-4">
                {checkoutError}
              </p>
            )}

            <form onSubmit={handleCheckout} className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5">Customer Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Enter full name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[#ECE8E3] outline-none focus:border-[#465348]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="Enter phone number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[#ECE8E3] outline-none focus:border-[#465348]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Mode of Payment *</label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: "Cash", label: "Cash", icon: FiDollarSign },
                    { id: "Online", label: "Online / UPI", icon: FiCreditCard },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      type="button"
                      key={id}
                      onClick={() => setPaymentMethod(id)}
                      className={`flex items-center justify-center gap-2 py-4 rounded-2xl border text-sm font-medium transition ${
                        paymentMethod === id
                          ? "bg-[#465348] text-white border-[#465348]"
                          : "bg-white text-[#2E2A27] border-[#ECE8E3] hover:bg-[#F4F0EB]"
                      }`}
                    >
                      <Icon size={18} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#F8F5F1] rounded-2xl p-4 flex items-center justify-between">
                <span className="text-sm text-[#6F6A65]">Amount to Collect</span>
                <span className="text-xl font-serif">₹{finalTotal.toLocaleString("en-IN")}</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-[#465348] text-white font-medium hover:bg-[#39443A] transition disabled:opacity-60"
              >
                {submitting ? "Processing..." : "Checkout & Generate Bill"}
              </button>
            </form>
          </div>
        )}

        {/* ───────── STEP 4: BILL / RECEIPT ───────── */}
        {step === 4 && completedBill && (
          <div className="max-w-xl mx-auto">
            <div className="bg-white rounded-3xl border border-[#ECE8E3] p-8 print:border-0 print:shadow-none">
              <div className="flex items-center justify-between border-b border-[#ECE8E3] pb-5 mb-5">
                <div>
                  <h2 className="text-2xl font-serif tracking-wide">YUMI DXB</h2>
                  <p className="text-xs text-[#8A8178]">Offline Store Receipt</p>
                </div>
                <div className="text-right text-xs text-[#6F6A65]">
                  <p className="font-semibold text-[#2E2A27]">
                    Bill #{completedBill.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p>{completedBill.date.toLocaleString("en-IN")}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-green-700 bg-green-50 px-4 py-2.5 rounded-xl text-sm mb-6 print:hidden">
                <FiCheckCircle />
                <span>Order recorded & inventory updated!</span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm mb-6 bg-[#F8F5F1] p-4 rounded-2xl">
                <div>
                  <p className="text-xs text-[#8A8178]">Customer</p>
                  <p className="font-medium">{completedBill.customerName}</p>
                  <p className="text-xs text-[#6F6A65]">{completedBill.customerPhone}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#8A8178]">Payment</p>
                  <p className="font-medium">{completedBill.paymentMethod} (Paid)</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm mb-6">
                <thead className="border-b border-[#ECE8E3] text-xs text-[#8A8178] uppercase">
                  <tr>
                    <th className="py-2 text-left">Item</th>
                    <th className="py-2 text-center">Size</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8E3]">
                  {completedBill.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-3 font-medium">{item.name}</td>
                      <td className="py-3 text-center">{item.size}</td>
                      <td className="py-3 text-center">{item.quantity}</td>
                      <td className="py-3 text-right">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>

              <div className="space-y-2 text-sm border-t border-[#ECE8E3] pt-4">
                <div className="flex justify-between text-[#6F6A65]">
                  <span>Subtotal</span>
                  <span>₹{completedBill.subtotal.toLocaleString("en-IN")}</span>
                </div>
                {completedBill.discount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>
                      Discount {completedBill.couponCode ? `(${completedBill.couponCode})` : ""}
                    </span>
                    <span>-₹{completedBill.discount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between text-xl font-serif pt-2 border-t border-[#ECE8E3]">
                  <span>Total Paid</span>
                  <span>₹{completedBill.total.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6 print:hidden">
              <button
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-full border border-[#465348] text-[#465348] font-medium hover:bg-[#F4F0EB]"
              >
                <FiPrinter /> Print Bill
              </button>
              <button
                onClick={handleNewSale}
                className="flex-1 py-3 rounded-full bg-[#465348] text-white font-medium hover:bg-[#39443A]"
              >
                Start New Sale
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
