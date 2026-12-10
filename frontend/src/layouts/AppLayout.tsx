import { Outlet } from "react-router-dom";
import { PublicFooter } from "../components/common/PublicFooter";
import { PublicHeader } from "../components/common/PublicHeader";

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF9] text-[#171717]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#F97316] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <PublicHeader />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
