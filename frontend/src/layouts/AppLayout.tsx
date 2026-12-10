import { Outlet } from "react-router-dom";
import { PublicFooter } from "../components/common/PublicFooter";
import { PublicHeader } from "../components/common/PublicHeader";

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF9] text-[#171717]">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
