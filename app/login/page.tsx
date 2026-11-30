import { LogoMark } from "@/components/Logo";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in | Tamra" };

function Brand({ size }: { size: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-white">
      <LogoMark size={size} className="text-white" />
      <span className="font-serif text-[26px] font-semibold leading-none tracking-[-0.01em]">Tamra</span>
    </span>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
      {/* Brand panel: full height beside the form on desktop, a compact band above it on phones. */}
      <aside className="login-brand relative isolate overflow-hidden px-6 pb-10 pt-8 sm:px-10 lg:flex lg:flex-col lg:justify-between lg:px-16 lg:py-14">
        <LogoMark
          size={560}
          className="pointer-events-none absolute -bottom-24 -right-28 -z-10 hidden text-white opacity-[0.07] lg:block"
        />
        <div className="login-rise">
          <Brand size={30} />
        </div>
        <div className="login-rise mt-10 lg:mt-0" style={{ animationDelay: "60ms" }}>
          <h1 className="max-w-[16ch] font-serif text-[34px] font-normal leading-[1.1] tracking-[-0.02em] sm:text-[40px] lg:text-[56px]">
            Every department, one page, each morning.
          </h1>
          <p className="login-brand-muted mt-5 hidden max-w-[44ch] text-[17px] leading-[1.55] lg:block">
            Revenue, receivables, pipeline, stock and campaigns, read the way a good report reads.
          </p>
        </div>
        <p className="login-brand-muted hidden border-t border-white/15 pt-5 text-secondary lg:block">
          Tamra Trading LLC, Dubai
        </p>
      </aside>

      <section className="flex items-center justify-center px-6 py-12 sm:px-10 lg:py-16">
        <div className="login-rise w-full max-w-[380px]" style={{ animationDelay: "120ms" }}>
          <h2 className="font-serif text-[34px] font-normal leading-[1.1] tracking-[-0.015em]">Welcome back</h2>
          <p className="mb-9 mt-2.5 text-body text-muted">Sign in to open your briefing.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
