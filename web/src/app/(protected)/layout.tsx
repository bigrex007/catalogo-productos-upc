"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppHeader } from "@/components/app-header";
import { Loading } from "@/components/loading";
import { useAuth } from "@/lib/auth";

/**
 * Every page in this group requires a session: without a token, go to /login.
 * This only drives the UI; the API rejects requests without a valid token anyway.
 */
export default function ProtectedLayout({ children }: LayoutProps<"/">) {
  const { ready, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !token) router.replace("/login");
  }, [ready, token, router]);

  if (!ready || !token) return <Loading />;

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
