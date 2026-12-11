import { Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FormField, PasswordField } from "../components/common/FormFields";
import { AuthError } from "../components/common/StatusStates";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState("");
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
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-3xl border border-slate-700/70 bg-[#111827]/90 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#EC4899]/40 bg-[#EC4899]/15 px-3 py-1 text-xs font-semibold text-pink-200">
          <Sparkles className="h-3.5 w-3.5 text-[#FF6B00]" />
          Instant ticket access
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#F8FAFC]">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Sign up to reserve VIP, Premium & General seats with instant QR passes.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <AuthError message={error} />

          <FormField
            id="register-name"
            label="Full name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Asha Rao"
          />

          <FormField
            id="register-email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="asha@example.com"
          />

          <PasswordField
            id="register-password"
            label="Password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />

          <button
            type="submit"
            disabled={submitting}
            className="neon-gradient-btn w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(255,107,0,0.3)] transition disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-[#FF6B00] hover:text-[#EC4899]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
