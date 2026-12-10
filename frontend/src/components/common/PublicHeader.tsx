import { Menu, Ticket, X } from "lucide-react";
import { startTransition, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition ${
    isActive ? "text-[#F97316]" : "text-[#171717] hover:text-[#F97316]"
  }`;

export function PublicHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    navigate("/", { replace: true });
    startTransition(() => {
      logout();
    });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E5E4] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-[#171717] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F97316] text-white">
            <Ticket className="h-4 w-4" />
          </span>
          <span>
            Event<span className="text-[#F97316]">ly</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          <NavLink to="/" end className={navLinkClass}>
            Discover
          </NavLink>
          {user ? (
            <NavLink to="/my-bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
          ) : null}
          {user?.role === "admin" ? (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Dashboard
            </NavLink>
          ) : null}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span className="text-sm text-[#737373]">
                Hi, <strong className="font-medium text-[#171717]">{user.name}</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-[#E7E5E4] bg-white px-3.5 py-2 text-sm font-medium text-[#171717] transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-[#171717] transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#EA580C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="rounded-xl border border-[#E7E5E4] p-2 text-[#171717] md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen ? (
        <div className="border-t border-[#E7E5E4] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/" onClick={() => setMenuOpen(false)} className="text-sm font-medium">
              Discover
            </Link>
            {user ? (
              <Link
                to="/my-bookings"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium"
              >
                My Bookings
              </Link>
            ) : null}
            {user?.role === "admin" ? (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-[#F97316]"
              >
                Admin Dashboard
              </Link>
            ) : null}
            <div className="mt-2 border-t border-[#E7E5E4] pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl border border-[#E7E5E4] px-4 py-2 text-sm font-medium"
                >
                  Log out
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl border border-[#E7E5E4] px-4 py-2 text-center text-sm font-medium"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl bg-[#F97316] px-4 py-2 text-center text-sm font-semibold text-white"
                  >
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
