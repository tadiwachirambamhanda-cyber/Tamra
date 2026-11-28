import { logout } from "@/app/login/actions";

/** Drop into the sidebar: <LogoutButton /> (server component, posts to the logout action). */
export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logout}>
      <button className={className}>Sign out</button>
    </form>
  );
}
