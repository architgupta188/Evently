import { motion } from "framer-motion";
import { Outlet, useLocation } from "react-router-dom";
import { PublicFooter } from "../components/common/PublicFooter";
import { PublicHeader } from "../components/common/PublicHeader";

export function AppLayout() {
  const location = useLocation();

  return (
    <div className="neon-mesh-bg flex min-h-screen flex-col bg-[#0B0F1A] text-[#F8FAFC]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#FF6B00] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <PublicHeader />
      <main id="main-content" className="flex-1">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0.92, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <Outlet />
        </motion.div>
      </main>
      <PublicFooter />
    </div>
  );
}
