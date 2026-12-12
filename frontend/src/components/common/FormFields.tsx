import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes } from "react";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
}

export function FormField({
  id,
  label,
  error,
  className = "",
  ...props
}: FormFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#442D1C]"
      >
        {label}
      </label>
      <input
        id={id}
        className={`mt-1.5 block w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 px-3.5 py-2.5 text-sm text-[#442D1C] placeholder:text-[#746347] transition focus:border-[#743014] focus:outline-none focus:ring-2 focus:ring-[#743014]/25 ${className}`}
        {...props}
      />
      {error ? <p className="mt-1 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}

export function PasswordField({
  id,
  label,
  error,
  ...props
}: FormFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#442D1C]"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className="block w-full rounded-xl border border-[#D7C5A5] bg-[#F5EDDD]/90 py-2.5 pl-3.5 pr-11 text-sm text-[#442D1C] placeholder:text-[#746347] transition focus:border-[#743014] focus:outline-none focus:ring-2 focus:ring-[#743014]/25"
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#746347] transition hover:bg-[#E8D1A7] hover:text-[#743014] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#743014]"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error ? <p className="mt-1 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
