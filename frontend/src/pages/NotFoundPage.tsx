import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-[#F97316]">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold text-[#171717]">Page not found</h1>
      <p className="mt-2 text-sm text-[#737373]">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-xl bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C]"
      >
        Back to events
      </Link>
    </div>
  );
}
