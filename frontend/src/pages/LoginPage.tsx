import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FormField, PasswordField } from "../components/common/FormFields";
import { AuthError } from "../components/common/StatusStates";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fromState = (location.state as { from?: { pathname: string; search?: string } } | null)
    ?.from;
  const redirectPath = fromState
    ? `${fromState.pathname}${fromState.search ?? ""}`
    : "/";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedInUser = await login(email, password);
      if (signedInUser.role === "admin") {
        const adminTarget =
          fromState?.pathname.startsWith("/admin") ||
          fromState?.pathname.startsWith("/checkout")
            ? redirectPath
            : "/admin";
        navigate(adminTarget, { replace: true });
      } else if (fromState) {
        navigate(redirectPath, { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-3xl border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-[#171717]">
          Sign in to Evently
        </h1>
        <p className="mt-1.5 text-sm text-[#737373]">
          Access your ticket reservations or manage events.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <AuthError message={error} />

          <FormField
            id="login-email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          <PasswordField
            id="login-password"
            label="Password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#EA580C] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#737373]">
          New to Evently?{" "}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-[#F97316] hover:text-[#EA580C]"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
