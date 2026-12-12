import { ExternalLink, LayoutDashboard, LogOut, PlusCircle, Ticket } from "lucide-react";
import { startTransition } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
    isActive
      ? "bg-[#743014] text-[#FFF9EF] shadow"
      : "text-[#E8D1A7] hover:bg-[#84592B]/25 hover:text-[#FFF9EF]"
  }`;

export function AdminSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/", { replace: true });
    startTransition(() => {
      logout();
    });
  };

  return (
    <aside className="flex w-full flex-col justify-between border-b border-[#D7C5A5] bg-[#442D1C] p-5 text-[#FFF9EF] lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <div>
        <Link to="/admin" className="inline-flex items-center gap-2.5 text-lg font-bold text-[#FFF9EF]">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#743014] text-[#FFF9EF]">
            <Ticket className="h-4 w-4" />
          </span>
          <span>
            Event<span className="text-[#E8D1A7]">ly</span>{" "}
            <span className="text-xs font-medium uppercase tracking-wider text-[#E8D1A7]/80">
              Admin
            </span>
          </span>
        </Link>

        <nav className="mt-8 space-y-1.5" aria-label="Admin navigation">
          <NavLink to="/admin" end className={sidebarLinkClass}>
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </NavLink>
          <NavLink to="/admin/events/new" className={sidebarLinkClass}>
            <PlusCircle className="h-4 w-4" />
            Create Event
          </NavLink>
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#E8D1A7] transition hover:bg-[#84592B]/25 hover:text-[#FFF9EF]"
          >
            <ExternalLink className="h-4 w-4" />
            Public storefront
          </Link>
        </nav>
      </div>

      <div className="mt-6 border-t border-[#746347]/40 pt-4">
        <p className="truncate text-xs text-[#E8D1A7]/80">Signed in as</p>
        <p className="truncate text-sm font-semibold text-[#FFF9EF]">
          {user?.name ?? "Admin"}
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#D7C5A5]/40 bg-[#FFF9EF]/10 px-3 py-2 text-xs font-medium text-[#FFF9EF] transition hover:bg-[#FFF9EF]/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log out
        </button>
      </div>
    </aside>
  );
}
