import { getAllOrders } from "./orderService";
import { getAllOfflineOrders, getOfflineCustomers } from "./offlineOrderService";
import { getAllCustomers } from "./customerService";

/**
 * Fetches and merges Website (`orders`) and Offline (`offlineOrders`) orders,
 * sorted newest-first.
 */
export async function getCombinedOrders() {
  const [webOrders, offlineOrders] = await Promise.all([
    getAllOrders(),
    getAllOfflineOrders(),
  ]);

  const taggedWeb = (webOrders || []).map((o) => ({
    ...o,
    channel: o.channel || "website",
  }));
  const taggedOffline = (offlineOrders || []).map((o) => ({
    ...o,
    channel: o.channel || "offline",
  }));

  return [...taggedWeb, ...taggedOffline].sort(
    (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
  );
}

/**
 * Fetches and merges Website customers (`users`) and Offline customers (`offlineOrders`).
 */
export async function getCombinedCustomers() {
  const [webCustomers, offlineCustomers] = await Promise.all([
    getAllCustomers(),
    getOfflineCustomers(),
  ]);

  return [
    ...(webCustomers || []).map((c) => ({ ...c, channel: "website" })),
    ...(offlineCustomers || []).map((c) => ({ ...c, channel: "offline" })),
  ];
}
