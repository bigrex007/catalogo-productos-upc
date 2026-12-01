"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

/** Top bar of the authenticated area: who is logged in, their role, and logout. */
export function AppHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();

  // Logout discards the token and returns to the login screen (HU-03 #6).
  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/products" className="font-semibold text-slate-900">
          UPC Product Catalog
        </Link>
        {user && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">{user.username}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                user.role === "admin"
                  ? "bg-indigo-100 text-indigo-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {user.role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
