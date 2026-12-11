import { Sparkles } from "lucide-react";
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
      <div className="rounded-3xl border border-slate-700/70 bg-[#111827]/90 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1 text-xs font-semibold text-violet-200">
          <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" />
          Welcome back
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
          Sign in to Evently
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Access your interactive seat reservations or manage live events.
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
            className="neon-gradient-btn w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(255,107,0,0.3)] transition disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          New to Evently?{" "}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-[#FF6B00] hover:text-[#EC4899]"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
