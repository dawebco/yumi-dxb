import emailjs from "@emailjs/browser";

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const TEMPLATE_CONFIRMED = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const TEMPLATE_SHIPPED = import.meta.env.VITE_EMAILJS_TEMPLATE_SHIPPED_ID;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

export async function sendOrderStatusEmail({
  email,
  customer_name,
  order_id,
  status,

  // Tracking
  courier,
  trackingId,
  estimatedDelivery,

  // Order
  message,
  products,
  total,
}) {
  const templateId =
    status === "Shipped" || status === "Delivered"
      ? TEMPLATE_SHIPPED
      : TEMPLATE_CONFIRMED;

  return emailjs.send(
    SERVICE_ID,
    templateId,
    {
      email,
      customer_name,
      order_id,
      status,

      // Tracking
      courier,
      trackingId,
      estimatedDelivery,

      // Order
      message,
      products,
      total,
    },
    PUBLIC_KEY
  );
}
