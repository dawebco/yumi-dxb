import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Loader from "../../components/common/Loader";
import {getOrderById,cancelOrder,} from "../../firebase/orderService";
import ReviewForm from "../../components/customer/ReviewForm";
import ReturnRequestForm from "../../components/customer/ReturnRequestForm";
import { generateInvoice } from "../../utils/generateInvoice";

const steps = [
  "Processing",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
];

export default function OrderDetails() {
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);

  useEffect(() => {
  loadOrder();
}, []);

async function loadOrder() {
  try {
    const data = await getOrderById(orderId);
    setOrder(data);
  } catch (err) {
    console.error(err);
  }

  setLoading(false);
}

async function handleCancelOrder() {
  if (!cancelReason) {
    alert("Please select a cancellation reason.");
    return;
  }

  try {
    await cancelOrder(order.id, cancelReason);

    setOrder({
      ...order,
      status: "Cancelled",
      cancelReason,
    });

    setShowCancel(false);

    alert("Order cancelled successfully.");
  } catch (err) {
    console.error(err);
    alert("Failed to cancel order.");
  }
}



  if (loading) return <Loader />;

  if (!order) {
    return (
      <main className="pt-32 pb-24 text-center">
        <h2 className="text-3xl font-serif">
          Order not found
        </h2>
        
      </main>
    );
  }

  const currentStep = steps.indexOf(order.status);

  return (
    <main className="bg-[#FAF8F5] pt-28 pb-24">

      <div className="max-w-6xl mx-auto px-6">

        <div className="bg-white rounded-3xl shadow-sm p-8">

          <h1 className="text-4xl font-serif text-[#2E2A27]">
            Order Details
          </h1>

          <div className="mt-8 grid md:grid-cols-2 gap-8">

            <div>
              <p className="text-[#8A8178]">
                Order ID
              </p>

              <h2 className="text-xl font-semibold mt-1">
                #{order.id}
              </h2>
            </div>

            <div>
              <p className="text-[#8A8178]">
                Ordered On
              </p>

              <h2 className="text-xl font-semibold mt-1">
                {order.createdAt?.toDate().toLocaleDateString("en-IN")}
              </h2>
            </div>

          </div>

        </div>

        {/* Order Tracking */}

{(order.courier || order.trackingId) && (
  <div className="bg-white rounded-3xl shadow-sm mt-8 p-8">

    <h2 className="text-2xl font-serif mb-6">
      🚚 Order Tracking
    </h2>

    <div className="grid md:grid-cols-3 gap-6">

      <div>
        <p className="text-[#8A8178] text-sm">
          Courier Partner
        </p>

        <h3 className="font-semibold text-lg mt-1">
          {order.courier}
        </h3>
      </div>

      <div>
        <p className="text-[#8A8178] text-sm">
          Tracking ID
        </p>

        <h3 className="font-semibold text-lg mt-1">
          {order.trackingId}
        </h3>
      </div>

      <div>
        <p className="text-[#8A8178] text-sm">
          Estimated Delivery
        </p>

        <h3 className="font-semibold text-lg mt-1">
          {order.estimatedDelivery?.toDate
            ? order.estimatedDelivery.toDate().toLocaleDateString("en-IN")
            : "-"}
        </h3>
      </div>

    </div>

  </div>
)}

        {/* Timeline */}

        <div className="bg-white rounded-3xl shadow-sm mt-8 p-8">

          <h2 className="text-2xl font-serif mb-8">
            Order Status
          </h2>

          <div className="flex justify-between">

            {steps.map((step, index) => (

              <div
                key={step}
                className="flex flex-col items-center flex-1"
              >

                <div
  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold
  ${
    index < currentStep ||
    (order.status === "Delivered" && index === currentStep)
      ? "bg-[#465348] text-white"
      : index === currentStep
      ? "bg-[#B89B72] text-white"
      : "bg-gray-200 text-gray-500"
  }`}
>
  {index < currentStep ||
  (order.status === "Delivered" && index === currentStep)
    ? "✓"
    : index + 1}
</div>

                <p className="mt-3 text-sm text-center">
                  {step}
                </p>

              </div>

            ))}

          </div>

        </div>

        {/* Products */}

        {(order.status === "Processing" ||
  order.status === "Confirmed") && (
  <div className="bg-white rounded-3xl shadow-sm mt-8 p-8">
    <button
      onClick={() => setShowCancel(true)}
      className="px-6 py-3 rounded-full bg-red-600 text-white hover:bg-red-700"
    >
      Cancel Order
    </button>
  </div>
)}

{order.status === "Cancelled" && (
  <div className="bg-white rounded-3xl shadow-sm mt-8 p-8">
    <h3 className="text-xl font-semibold text-red-600">
      Order Cancelled
    </h3>

    <p className="mt-3">
      <strong>Reason:</strong> {order.cancelReason}
    </p>
  </div>
)}

        <div className="bg-white rounded-3xl shadow-sm mt-8 p-8">

          <h2 className="text-2xl font-serif mb-8">
            Ordered Products
          </h2>

          {order.items?.map((item) => (

            <div
              key={item.productId}
              className="flex gap-6 py-5 border-b last:border-none"
            >

              <img
                src={item.image}
                alt={item.name}
                className="w-28 h-32 object-cover rounded-xl"
              />

              <div className="flex-1">

                <h3 className="text-xl font-semibold">
                  {item.name}
                </h3>

                <p className="mt-2 text-[#6A625B]">
                  Size : {item.size}
                </p>

                <p className="mt-2 text-[#6A625B]">
                  Quantity : {item.quantity}
                </p>

                <p className="mt-3 text-xl font-semibold">
                  ₹{item.price}
                </p>

              </div>
              {order.status === "Delivered" && (
                <ReturnRequestForm
                    order={order}
                    product={item}
                />
                )}

            </div>

          ))}

        </div>

        {/* Shipping */}

<div className="bg-white rounded-3xl shadow-sm mt-8 p-8">

  <h2 className="text-2xl font-serif mb-6">
    Shipping Address
  </h2>

  <p className="font-semibold text-lg">
    {order.shippingAddress?.fullName}
  </p>

  <p className="mt-2">
    {order.shippingAddress?.phone}
  </p>

  <p className="mt-2">
    {order.shippingAddress?.line1}
  </p>

  <p className="mt-2">
    {order.shippingAddress?.city}, {order.shippingAddress?.state}
  </p>

  <p className="mt-2">
    {order.shippingAddress?.pincode}
  </p>

</div>

        {/* Payment */}

<div className="bg-white rounded-3xl shadow-sm mt-8 p-8">

  <h2 className="text-2xl font-serif mb-6">
    Payment Details
  </h2>

  <div className="flex justify-between mb-4">
    <span>Payment Method</span>
    <span>{order.paymentMethod || "Online"}</span>
  </div>

  <div className="flex justify-between mb-4">
    <span>Subtotal</span>
    <span>₹{order.subtotal?.toLocaleString()}</span>
  </div>

  {order.discount > 0 && (
    <div className="flex justify-between mb-4 text-green-700">
      <span>Discount</span>
      <span>-₹{order.discount.toLocaleString()}</span>
    </div>
  )}

  <div className="flex justify-between border-t pt-4">
    <span className="font-semibold text-xl">
      Total
    </span>

    <span className="font-semibold text-xl">
      ₹{order.total.toLocaleString()}
    </span>
  </div>

  {/* Invoice Button */}
  {order.status === "Delivered" && (
    <button
      onClick={() => generateInvoice(order)}
      className="w-full mt-8 py-3 rounded-full bg-[#465348] text-white hover:bg-[#39443A] transition"
    >
      🧾 Download Invoice
    </button>
  )}

</div>

{/* Review Section */}

{order.status === "Delivered" && (
  <ReviewForm
    productId={order.items?.[0]?.productId}
    orderId={order.id}
  />
)}

      </div>

      {showCancel && (
  <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
    <div className="bg-white rounded-2xl p-6 sm:p-8 w-[calc(100%-2rem)] max-w-md">

      <h2 className="text-2xl font-semibold mb-6">
        Cancel Order
      </h2>

      <select
        value={cancelReason}
        onChange={(e) => setCancelReason(e.target.value)}
        className="w-full border rounded-xl p-3"
      >
        <option value="">Select Reason</option>
        <option value="Ordered by mistake">Ordered by mistake</option>
        <option value="Found a better price">Found a better price</option>
        <option value="Delivery is too late">Delivery is too late</option>
        <option value="Changed my mind">Changed my mind</option>
        <option value="Other">Other</option>
      </select>

      <div className="flex justify-end gap-3 mt-6">
        <button
          onClick={() => setShowCancel(false)}
          className="px-5 py-2 border rounded-full"
        >
          Close
        </button>

        <button
          onClick={handleCancelOrder}
          className="px-5 py-2 bg-red-600 text-white rounded-full"
        >
          Confirm Cancel
        </button>
      </div>

    </div>
  </div>
)}

</main>
);
}