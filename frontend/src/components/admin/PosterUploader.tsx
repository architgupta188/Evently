import { Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { resolvePosterUrl } from "../../services/api";

export function PosterUploader({
  currentPosterUrl,
  eventName,
  onUpload,
}: {
  currentPosterUrl: string | null;
  eventName: string;
  onUpload: (file: File) => Promise<void>;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const previewUrl = resolvePosterUrl(currentPosterUrl);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a PNG, JPEG, or WebP image file first.");
      return;
    }
    setUploading(true);
    setError(null);
    setSuccess(null);
    try {
      await onUpload(selectedFile);
      setSuccess("Poster updated successfully.");
      setSelectedFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload poster");
    } finally {
      setUploading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-slate-800 bg-[#1E293B] p-6"
    >
      <h2 className="text-lg font-bold text-white">Event Poster</h2>
      <p className="text-xs text-slate-400">
        Supported formats: PNG, JPEG, or WebP up to 5 MB.
      </p>

      {previewUrl ? (
        <img
          src={previewUrl}
          alt={`${eventName} current poster`}
          className="h-44 w-full rounded-xl border border-slate-700 object-cover"
        />
      ) : (
        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#0F172A] text-xs text-slate-400">
          No poster uploaded yet
        </div>
      )}

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-400">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="text-sm font-medium text-emerald-400">{success}</p>
      ) : null}

      <div>
        <label
          htmlFor="poster-file-input"
          className="block text-sm font-medium text-slate-200"
        >
          Event poster image
        </label>
        <input
          id="poster-file-input"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          className="mt-1.5 block w-full text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-700"
        />
      </div>

      <button
        type="submit"
        disabled={uploading}
        className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#EA580C] disabled:opacity-60"
      >
        <Upload className="h-4 w-4" />
        {uploading ? "Uploading..." : "Upload poster"}
      </button>
    </form>
  );
}
