import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase/firebase";
import {
  FiGrid,
  FiBox,
  FiClipboard,
  FiTag,
  FiBarChart2,
  FiMonitor,
  FiRepeat,
  FiLogOut,
} from "react-icons/fi";
import ResponsiveSidebarLayout from "./ResponsiveSidebarLayout";

const links = [
  { to: "/admin/offline/dashboard", label: "Dashboard", icon: FiGrid },
  { to: "/admin/offline/products", label: "Products", icon: FiBox },
  { to: "/admin/offline/customer-orders", label: "Customer & Orders", icon: FiClipboard },
  { to: "/admin/offline/coupons", label: "Coupons", icon: FiTag },
  { to: "/admin/offline/reports", label: "Reports", icon: FiBarChart2 },
];

export default function OfflineLayout() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  return (
    <ResponsiveSidebarLayout
      subtitle="Offline Store"
      links={links}
      footer={
        <div className="p-3 space-y-1">
          <button
            onClick={() => navigate("/admin/offline/kiosk")}
            className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#465348] text-white hover:bg-[#39443A] transition"
          >
            <FiMonitor size={17} />
            Open Kiosk
          </button>

          <button
            onClick={() => navigate("/admin")}
            className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-[#6F6A65] hover:bg-[#F4F0EB] transition"
          >
            <FiRepeat size={17} />
            Switch Store
          </button>

          <button
            onClick={handleLogout}
            className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-[#8A8178] hover:text-red-600 transition"
          >
            <FiLogOut size={17} />
            Logout
          </button>
        </div>
      }
    />
  );
}
