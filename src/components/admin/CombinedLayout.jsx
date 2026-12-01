import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase/firebase";
import {
  FiGrid,
  FiClipboard,
  FiBarChart2,
  FiRepeat,
  FiLogOut,
} from "react-icons/fi";
import ResponsiveSidebarLayout from "./ResponsiveSidebarLayout";

const links = [
  { to: "/admin/combined/dashboard", label: "Dashboard", icon: FiGrid },
  { to: "/admin/combined/customer-orders", label: "Customer & Orders", icon: FiClipboard },
  { to: "/admin/combined/reports", label: "Reports", icon: FiBarChart2 },
];

export default function CombinedLayout() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  return (
    <ResponsiveSidebarLayout
      subtitle="Combined Store"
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
