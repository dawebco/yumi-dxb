import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi";

export default function ResponsiveSidebarLayout({
  subtitle,
  links,
  footer,
}) {
  const [open, setOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-6 sm:py-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif text-[#2E2A27] tracking-wide">YUMI</h1>
          <p className="text-xs text-[#8A8178] uppercase tracking-[3px]">{subtitle}</p>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="lg:hidden w-11 h-11 flex items-center justify-center rounded-full hover:bg-[#F4F0EB]"
          aria-label="Close sidebar"
        >
          <FiX size={20} />
        </button>
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 min-h-[44px] py-2.5 rounded-xl text-sm font-medium transition ${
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

      {footer && <div className="border-t border-[#ECE8E3]">{footer}</div>}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F5F1]">
      {/* Mobile Top Bar */}
      <header className="lg:hidden bg-white border-b border-[#ECE8E3] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setOpen(true)}
            className="w-11 h-11 flex items-center justify-center rounded-xl border border-[#ECE8E3] text-[#2E2A27]"
            aria-label="Open menu"
          >
            <FiMenu size={20} />
          </button>
          <div>
            <span className="font-serif text-lg text-[#2E2A27] tracking-wide">YUMI</span>
            <span className="ml-2 text-[10px] text-[#8A8178] uppercase tracking-widest">
              {subtitle}
            </span>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar (Drawer on mobile, fixed width on desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#ECE8E3] transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
