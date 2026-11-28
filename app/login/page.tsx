import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in | Tamra" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm ring-1 ring-black/5">
        <div className="mb-6 flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#84cc16]" />
          <span className="text-lg font-semibold tracking-tight">Tamra</span>
        </div>
        <h1 className="text-xl font-semibold">Sign in</h1>
        <p className="mb-6 mt-1 text-sm text-neutral-500">Use your company account.</p>
        <LoginForm />
      </div>
    </main>
  );
}
