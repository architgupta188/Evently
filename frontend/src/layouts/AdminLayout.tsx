import { Outlet } from "react-router-dom";
import { AdminSidebar } from "../components/admin/AdminSidebar";

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 lg:flex">
      <AdminSidebar />
      <main className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
