import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const offlineOrderRef = collection(db, "offlineOrders");

/**
 * Creates a completed offline store (kiosk) order in the isolated `offlineOrders` collection.
 */
export async function createOfflineOrder({
  items,
  subtotal,
  discount,
  total,
  couponCode,
  customerName,
  customerPhone,
  paymentMethod,
}) {
  const docRef = await addDoc(offlineOrderRef, {
    items,
    subtotal,
    discount,
    total,
    couponCode: couponCode || null,
    customerName,
    customerPhone,
    // Keep shippingAddress shape so shared CustomerOrders / Reports tables work uniformly
    shippingAddress: {
      fullName: customerName,
      phone: customerPhone,
    },
    paymentMethod, // "Cash" | "Online"
    paymentStatus: "Paid",
    status: "Delivered",
    isDelivered: true,
    isCancelled: false,
    channel: "offline",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

/**
 * Fetches all offline store orders ordered newest-first.
 */
export async function getAllOfflineOrders() {
  const q = query(offlineOrderRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Aggregates unique offline customers by phone number from `offlineOrders`.
 */
export async function getOfflineCustomers() {
  const orders = await getAllOfflineOrders();
  const byPhone = new Map();

  for (const order of orders) {
    const phone = order.customerPhone || order.shippingAddress?.phone || "Unknown";
    const name = order.customerName || order.shippingAddress?.fullName || "Walk-in";
    const existing = byPhone.get(phone) || {
      id: phone,
      name,
      phone,
      email: phone,
      orderCount: 0,
      totalSpent: 0,
    };
    existing.orderCount += 1;
    existing.totalSpent += Number(order.total || 0);
    byPhone.set(phone, existing);
  }

  return Array.from(byPhone.values());
}
