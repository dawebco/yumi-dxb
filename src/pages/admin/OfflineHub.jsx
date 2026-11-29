import { useNavigate } from "react-router-dom";
import { FiGrid, FiMonitor, FiArrowLeft, FiArrowRight } from "react-icons/fi";

export default function OfflineHub() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8F5F1] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-3xl">
        <button
          onClick={() => navigate("/admin")}
          className="inline-flex items-center gap-2 text-sm text-[#6F6A65] hover:text-[#2E2A27] mb-6"
        >
          <FiArrowLeft /> Back to Store Selection
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-serif text-[#2E2A27]">Offline Store</h1>
          <p className="text-sm text-[#8A8178] mt-1">
            Choose to manage offline analytics or launch the in-store billing kiosk.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            onClick={() => navigate("/admin/offline/dashboard")}
            className="group bg-white rounded-3xl border border-[#ECE8E3] p-8 text-left hover:border-[#465348] hover:shadow-lg transition"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#F4F0EB] text-[#465348] flex items-center justify-center mb-6 group-hover:bg-[#465348] group-hover:text-white transition">
              <FiGrid size={22} />
            </div>
            <h2 className="text-2xl font-serif text-[#2E2A27] mb-2">Dashboard</h2>
            <p className="text-sm text-[#8A8178] mb-6">
              View offline sales, products, customer orders, coupons, and reports.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#465348]">
              Open Dashboard <FiArrowRight />
            </span>
          </button>

          <button
            onClick={() => navigate("/admin/offline/kiosk")}
            className="group bg-[#465348] text-white rounded-3xl p-8 text-left hover:bg-[#39443A] hover:shadow-lg transition"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/15 text-white flex items-center justify-center mb-6">
              <FiMonitor size={22} />
            </div>
            <h2 className="text-2xl font-serif mb-2">Set up store</h2>
            <p className="text-sm text-white/80 mb-6">
              Launch the Kiosk POS to select products, apply coupons, and generate bills.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              Launch Kiosk <FiArrowRight />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
