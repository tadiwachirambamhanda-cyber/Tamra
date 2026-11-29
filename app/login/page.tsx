import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in | Tamra" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col bg-canvas px-4 py-10 sm:px-8">
      <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center">
        <div className="border-b-2 border-rule pb-4">
          <p className="font-serif text-[28px] font-semibold leading-none tracking-[-0.01em]">Tamra</p>
          <p className="mt-2 text-secondary text-muted">Executive briefing</p>
        </div>
        <h1 className="mt-8 font-serif text-[32px] font-normal leading-[1.15] tracking-[-0.015em] sm:text-[36px]">
          Every department, one page, each morning.
        </h1>
        <div className="mt-8 rounded-[10px] border border-line bg-surface p-6 shadow-sheet sm:p-7">
          <h2 className="font-serif text-section font-semibold">Sign in</h2>
          <p className="mb-6 mt-1 text-secondary text-muted">Use your company account.</p>
          <LoginForm />
        </div>
        <p className="mt-6 text-meta text-muted">What you see depends on your role. Payroll is visible to the CEO and CFO only.</p>
      </div>
    </main>
  );
}
