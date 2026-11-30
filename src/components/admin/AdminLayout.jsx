import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase/firebase";
import {
  FiGrid,
  FiBox,
  FiPackage,
  FiShoppingBag,
  FiUsers,
  FiStar,
  FiTag,
  FiMail,
  FiBarChart2,
  FiLogOut,
  FiMessageSquare,
  FiRotateCcw,
  FiXCircle,
  FiClipboard,
  FiTrendingUp,
  FiRepeat,
} from "react-icons/fi";
import ResponsiveSidebarLayout from "./ResponsiveSidebarLayout";

const links = [
  { to: "/admin/dashboard", label: "Dashboard", icon: FiGrid },
  { to: "/admin/products", label: "Products", icon: FiBox },
  { to: "/admin/inventory", label: "Inventory", icon: FiPackage },
  { to: "/admin/orders", label: "Orders", icon: FiShoppingBag },
  { to: "/admin/customer-orders", label: "Customer & Orders", icon: FiClipboard },
  { to: "/admin/cancelled-orders", label: "Cancelled Orders", icon: FiXCircle },
  { to: "/admin/returns", label: "Returns", icon: FiRotateCcw },
  { to: "/admin/customers", label: "Customers", icon: FiUsers },
  { to: "/admin/sales-profit", label: "Sales & Profit", icon: FiTrendingUp },
  { to: "/admin/messages", label: "Messages", icon: FiMessageSquare },
  { to: "/admin/reviews", label: "Reviews", icon: FiStar },
  { to: "/admin/coupons", label: "Coupons", icon: FiTag },
  { to: "/admin/newsletter", label: "Newsletter", icon: FiMail },
  { to: "/admin/reports", label: "Reports", icon: FiBarChart2 },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  return (
    <ResponsiveSidebarLayout
      subtitle="Admin Panel"
      links={links}
      footer={
        <>
          <button
            onClick={() => navigate("/admin")}
            className="w-full min-h-[44px] flex items-center gap-3 px-6 py-3 text-sm text-[#6F6A65] hover:bg-[#F4F0EB] transition"
          >
            <FiRepeat size={18} />
            Switch Store
          </button>
          <button
            onClick={handleLogout}
            className="w-full min-h-[44px] flex items-center gap-3 px-6 py-3 text-sm text-[#8A8178] hover:text-red-600 transition"
          >
            <FiLogOut size={18} />
            Logout
          </button>
        </>
      }
    />
  );
}
