import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { EventForm } from "../components/admin/EventForm";
import { PosterUploader } from "../components/admin/PosterUploader";
import { useAuth } from "../context/AuthContext";
import {
  updateEvent,
  uploadEventPoster,
  type EventFormInput,
} from "../services/adminService";
import { getEventById } from "../services/eventService";
import type { Event } from "../types/domain";

export function AdminEventEditPage() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    getEventById(id)
      .then((data) => {
        if (active) setEvent(data);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Failed to load event");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleUpdate = async (data: EventFormInput) => {
    if (!id || !token) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const updated = await updateEvent(id, data, token);
      setEvent(updated);
      navigate("/admin", { replace: true });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to update event");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePosterUpload = async (file: File) => {
    if (!id || !token) return;
    const updated = await uploadEventPoster(id, file, token);
    setEvent(updated);
  };

  if (loading) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7] p-12 text-center text-sm text-[#746347]"
      >
        Loading event...
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div role="alert" className="rounded-2xl border border-red-800 bg-red-50 p-6 text-sm text-red-900">
        {loadError ?? "Event not found"}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#746347] hover:text-[#743014]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-[#442D1C]">Edit Event</h1>
        <p className="mt-1 text-sm text-[#746347]">
          Update schedule, pricing, seat counts, or upload a new poster image.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EventForm
            initialEvent={event}
            submitLabel="Save Changes"
            submitting={submitting}
            error={submitError}
            onSubmit={handleUpdate}
          />
        </div>
        <div>
          <PosterUploader
            currentPosterUrl={event.posterUrl}
            eventName={event.name}
            onUpload={handlePosterUpload}
          />
        </div>
      </div>
    </div>
  );
}
