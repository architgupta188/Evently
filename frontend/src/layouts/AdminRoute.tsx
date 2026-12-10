import { ShieldAlert } from "lucide-react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "../components/common/StatusStates";
import { useAuth } from "../context/AuthContext";

export function AdminRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <LoadingState message="Verifying admin permissions..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E7E5E4] bg-white p-8 shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-[#F97316]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#171717]">
            Admin access required
          </h1>
          <p className="mt-2 text-sm text-[#737373]">
            This area is restricted to Evently administrators.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
          >
            Back to events
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
