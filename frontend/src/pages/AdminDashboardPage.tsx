import { Armchair, CalendarDays, PlusCircle, TicketCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AddSeatsForm } from "../components/admin/AddSeatsForm";
import { AdminEmptyState } from "../components/admin/AdminEmptyState";
import { AdminEventTable } from "../components/admin/AdminEventTable";
import { DashboardMetricCard } from "../components/admin/DashboardMetricCard";
import { useAuth } from "../context/AuthContext";
import {
  addEventSeats,
  deleteEvent,
  getAdminDashboardMetrics,
  listAdminEvents,
} from "../services/adminService";
import type { AdminMetrics, Event } from "../types/domain";

export function AdminDashboardPage() {
  const { token } = useAuth();
  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalEvents: 0,
    totalBookings: 0,
    availableSeats: 0,
  });
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [seatsTarget, setSeatsTarget] = useState<Event | null>(null);
  const [seatsSubmitting, setSeatsSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [metricsData, eventsData] = await Promise.all([
        getAdminDashboardMetrics(token),
        listAdminEvents(token),
      ]);
      setMetrics(metricsData);
      setEvents(eventsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin dashboard"
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAddSeats = async (eventId: string, seats: number) => {
    if (!token) return;
    setSeatsSubmitting(true);
    setActionError(null);
    try {
      const updated = await addEventSeats(eventId, seats, token);
      setEvents((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setMetrics((prev) => ({
        ...prev,
        availableSeats: prev.availableSeats + seats,
      }));
      setSeatsTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to add seats");
      setSeatsTarget(null);
    } finally {
      setSeatsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !token) return;
    setDeleteSubmitting(true);
    setActionError(null);
    try {
      await deleteEvent(deleteTarget.id, token);
      setEvents((prev) => prev.filter((row) => row.id !== deleteTarget.id));
      setMetrics((prev) => ({
        ...prev,
        totalEvents: Math.max(0, prev.totalEvents - 1),
        availableSeats: Math.max(
          0,
          prev.availableSeats - deleteTarget.availableSeats
        ),
      }));
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete event");
      setDeleteTarget(null);
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor event inventory, seat capacity, and manage upcoming shows.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
        >
          <PlusCircle className="h-4 w-4" />
          New Event
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <DashboardMetricCard
          label="Total Events"
          value={metrics.totalEvents}
          icon={<CalendarDays className="h-5 w-5" />}
        />
        <DashboardMetricCard
          label="Total Bookings"
          value={metrics.totalBookings}
          icon={<TicketCheck className="h-5 w-5" />}
        />
        <DashboardMetricCard
          label="Available Seats"
          value={metrics.availableSeats}
          icon={<Armchair className="h-5 w-5" />}
        />
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-800 bg-red-950/60 px-4 py-3 text-sm font-medium text-red-200"
        >
          {actionError}
        </div>
      ) : null}

      {loading ? (
        <div
          role="status"
          className="rounded-2xl border border-slate-800 bg-[#1E293B] p-12 text-center text-sm text-slate-400"
        >
          Loading admin inventory...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-800 bg-red-950/60 p-5 text-sm text-red-200"
        >
          {error}
        </div>
      ) : events.length === 0 ? (
        <AdminEmptyState />
      ) : (
        <AdminEventTable
          events={events}
          onAddSeats={setSeatsTarget}
          onRequestDelete={setDeleteTarget}
        />
      )}

      <AddSeatsForm
        event={seatsTarget}
        submitting={seatsSubmitting}
        onSubmit={handleAddSeats}
        onClose={() => setSeatsTarget(null)}
      />

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-event-title"
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#1E293B] p-6 text-white shadow-2xl"
          >
            <h2 id="delete-event-title" className="text-lg font-bold">
              Delete Event
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Delete <strong>{deleteTarget.name}</strong> ({deleteTarget.eventCode})?
              Events with any booking history cannot be deleted.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteSubmitting}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteSubmitting}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleteSubmitting ? "Deleting..." : "Confirm delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
