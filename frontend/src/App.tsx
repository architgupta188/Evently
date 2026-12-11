import { MotionConfig } from "framer-motion";
import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { WishlistProvider } from "./context/WishlistContext";
import { AdminLayout } from "./layouts/AdminLayout";
import { AdminRoute } from "./layouts/AdminRoute";
import { AppLayout } from "./layouts/AppLayout";
import { ProtectedRoute } from "./layouts/ProtectedRoute";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminEventEditPage } from "./pages/AdminEventEditPage";
import { AdminEventNewPage } from "./pages/AdminEventNewPage";
import { BookingSuccessPage } from "./pages/BookingSuccessPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { EventDetailsPage } from "./pages/EventDetailsPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RegisterPage } from "./pages/RegisterPage";

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <WishlistProvider>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/events/:id" element={<EventDetailsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/checkout/:eventId" element={<CheckoutPage />} />
                <Route
                  path="/booking/success/:bookingId"
                  element={<BookingSuccessPage />}
                />
                <Route path="/my-bookings" element={<MyBookingsPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route element={<AdminRoute />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/events/new" element={<AdminEventNewPage />} />
                <Route
                  path="/admin/events/:id/edit"
                  element={<AdminEventEditPage />}
                />
              </Route>
            </Route>
          </Routes>
        </WishlistProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
