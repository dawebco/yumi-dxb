import { NavLink, Outlet, useNavigate } from "react-router-dom";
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
    <div className="min-h-screen flex bg-[#F8F5F1]">
      <aside className="w-64 bg-white border-r border-[#ECE8E3] flex flex-col">
        <div className="px-6 py-8">
          <h1 className="text-2xl font-serif text-[#2E2A27] tracking-wide">YUMI</h1>
          <p className="text-xs text-[#8A8178] uppercase tracking-[3px]">Offline Store</p>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-[#465348] text-white"
                    : "text-[#2E2A27] hover:bg-[#F4F0EB]"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#ECE8E3] p-3 space-y-1">
          <button
            onClick={() => navigate("/admin/offline/kiosk")}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#465348] text-white hover:bg-[#39443A] transition"
          >
            <FiMonitor size={17} />
            Open Kiosk
          </button>

          <button
            onClick={() => navigate("/admin")}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-[#6F6A65] hover:bg-[#F4F0EB] transition"
          >
            <FiRepeat size={17} />
            Switch Store
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-[#8A8178] hover:text-red-600 transition"
          >
            <FiLogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
