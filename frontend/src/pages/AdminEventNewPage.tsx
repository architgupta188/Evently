import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EventForm } from "../components/admin/EventForm";
import { useAuth } from "../context/AuthContext";
import {
  createEvent,
  uploadEventPoster,
  type EventFormInput,
} from "../services/adminService";

export function AdminEventNewPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);

  const handleSubmit = async (data: EventFormInput) => {
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createEvent(data, token);
      if (posterFile) {
        await uploadEventPoster(created.id, posterFile, token);
      }
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create event");
    } finally {
      setSubmitting(false);
    }
  };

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
        <h1 className="text-2xl font-bold text-[#442D1C]">Create New Event</h1>
        <p className="mt-1 text-sm text-[#746347]">
          Add an upcoming concert or event to the public catalog.
        </p>
      </div>

      <EventForm
        submitLabel="Create Event"
        submitting={submitting}
        error={error}
        onSubmit={handleSubmit}
      />

      <div className="rounded-2xl border border-[#D7C5A5] bg-[#E8D1A7] p-6">
        <label
          htmlFor="new-event-poster"
          className="block text-sm font-medium text-[#442D1C]"
        >
          Optional poster image (PNG, JPEG, or WebP)
        </label>
        <input
          id="new-event-poster"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setPosterFile(e.target.files?.[0] ?? null)}
          className="mt-2 block w-full text-sm text-[#442D1C] file:mr-4 file:rounded-xl file:border-0 file:bg-[#E8D1A7] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#442D1C] hover:file:bg-[#D7C5A5]"
        />
      </div>
    </div>
  );
}
