"use client";

import { useRouter } from "next/navigation";

export default function AdminLogout() {
  const router = useRouter();
  async function logout() {
    await fetch("/api/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={logout}
      className="rounded-full px-4 py-2 text-sm font-bold"
      style={{ background: "var(--xm-soft)", color: "var(--xm-danger)" }}
    >
      Log out
    </button>
  );
}
