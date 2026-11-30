"use client";
import { useActionState, useState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const [show, setShow] = useState(false);
  const field =
    "block h-12 w-full rounded-[6px] border border-line bg-surface px-3.5 text-body font-normal text-ink outline-none transition-[border-color,box-shadow] duration-[120ms] placeholder:text-muted/70 hover:border-axis focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-wash)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  return (
    <form action={action} className="space-y-5">
      <label className="block text-secondary font-medium text-ink-2">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          autoFocus
          required
          placeholder="you@company.com"
          className={field + " mt-2"}
        />
      </label>
      <div>
        <label htmlFor="password" className="block text-secondary font-medium text-ink-2">
          Password
        </label>
        <div className="relative mt-2">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            className={field + " pr-[4.5rem]"}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-pressed={show}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center rounded-r-[6px] px-3.5 text-secondary font-medium text-muted transition-colors duration-[120ms] hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {state?.error && (
        <p role="alert" className="border-l-2 border-bad pl-3 text-secondary font-medium text-bad">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-[6px] bg-accent px-4 text-body font-medium text-on-accent shadow-[0_1px_2px_rgb(20_22_27/0.18)] transition-[opacity,transform] duration-[120ms] hover:opacity-90 active:translate-y-px disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
