import { Outlet } from "react-router-dom";
import { AdminSidebar } from "../components/admin/AdminSidebar";

export function AdminLayout() {
  return (
    <div className="neon-mesh-bg min-h-screen bg-[#F5EDDD] text-[#442D1C] lg:flex">
      <AdminSidebar />
      <main className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
