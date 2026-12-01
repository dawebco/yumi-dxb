import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase/firebase";
import { FiGlobe, FiShoppingBag, FiLayers, FiLogOut, FiArrowRight } from "react-icons/fi";

export default function AdminStoreSelect() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen bg-[#F8F5F1] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-serif text-[#2E2A27] tracking-wide">YUMI</h1>
          <p className="text-xs text-[#8A8178] uppercase tracking-[3px] mt-1">
            Select Store Channel
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={() => navigate("/admin/dashboard")}
            className="group bg-white rounded-3xl border border-[#ECE8E3] p-8 text-left hover:border-[#465348] hover:shadow-lg transition flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#F4F0EB] text-[#465348] flex items-center justify-center mb-6 group-hover:bg-[#465348] group-hover:text-white transition">
              <FiGlobe size={22} />
            </div>
            <h2 className="text-2xl font-serif text-[#2E2A27] mb-2">Website Store</h2>
            <p className="text-sm text-[#8A8178] mb-6 flex-1">
              Manage online orders, catalog, inventory, customers, reviews, and website reports.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#465348]">
              Open Website Admin <FiArrowRight />
            </span>
          </button>

          <button
            onClick={() => navigate("/admin/offline")}
            className="group bg-white rounded-3xl border border-[#ECE8E3] p-8 text-left hover:border-[#465348] hover:shadow-lg transition flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#F4F0EB] text-[#465348] flex items-center justify-center mb-6 group-hover:bg-[#465348] group-hover:text-white transition">
              <FiShoppingBag size={22} />
            </div>
            <h2 className="text-2xl font-serif text-[#2E2A27] mb-2">Offline Store</h2>
            <p className="text-sm text-[#8A8178] mb-6 flex-1">
              Launch the in-store Kiosk POS or view offline sales, customers, and reports.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#465348]">
              Open Offline Store <FiArrowRight />
            </span>
          </button>

          <button
            onClick={() => navigate("/admin/combined/dashboard")}
            className="group bg-white rounded-3xl border border-[#ECE8E3] p-8 text-left hover:border-[#465348] hover:shadow-lg transition flex flex-col"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#F4F0EB] text-[#465348] flex items-center justify-center mb-6 group-hover:bg-[#465348] group-hover:text-white transition">
              <FiLayers size={22} />
            </div>
            <h2 className="text-2xl font-serif text-[#2E2A27] mb-2">Combined Store</h2>
            <p className="text-sm text-[#8A8178] mb-6 flex-1">
              Bridge Website and Offline stores to view overall sales, profits, orders, and reports.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#465348]">
              Open Combined View <FiArrowRight />
            </span>
          </button>
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 text-sm text-[#8A8178] hover:text-red-600 transition"
          >
            <FiLogOut size={16} />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
