"use client";
import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const field =
    "block h-11 w-full rounded-[6px] border border-line bg-surface px-3 text-body font-normal text-ink outline-none transition-colors duration-[120ms] hover:border-axis focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  return (
    <form action={action} className="space-y-4">
      <label className="block text-secondary font-medium text-ink-2">
        Email
        <input name="email" type="email" autoComplete="email" required className={field + " mt-1.5"} />
      </label>
      <label className="block text-secondary font-medium text-ink-2">
        Password
        <input name="password" type="password" autoComplete="current-password" required className={field + " mt-1.5"} />
      </label>
      {state?.error && <p role="alert" className="text-secondary font-medium text-bad">{state.error}</p>}
      <button
        disabled={pending}
        className="h-11 w-full rounded-[6px] bg-accent px-4 text-body font-medium text-on-accent transition-opacity duration-[120ms] hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
