"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppHeader } from "@/components/app-header";
import { useAuth } from "@/lib/auth";

/**
 * Every page in this group requires a session: without a token, go to /login.
 * This only drives the UI; the API rejects requests without a valid token anyway.
 *
 * The layout always renders its children. Returning a placeholder instead would drop
 * the page from the server-rendered shell, which Next.js 16 reports as "Could not
 * validate that a segment in your UI has instant navigation". Pages show their own
 * loading state until the session is known (they cannot fetch without a token).
 */
export default function ProtectedLayout({ children }: LayoutProps<"/">) {
  const { ready, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !token) router.replace("/login");
  }, [ready, token, router]);

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
