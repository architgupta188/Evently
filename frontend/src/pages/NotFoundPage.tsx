import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="font-display text-sm font-bold uppercase tracking-widest text-[#743014]">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#442D1C]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[#746347]">
        The stage or page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="neon-gradient-btn mt-6 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#743014]/20 transition"
      >
        Back to events
      </Link>
    </div>
  );
}
