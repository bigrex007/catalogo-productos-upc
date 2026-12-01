"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/loading";
import { useAuth } from "@/lib/auth";

/** Entry point: the catalog when logged in, otherwise the login screen. */
export default function Home() {
  const { ready, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready) router.replace(token ? "/products" : "/login");
  }, [ready, token, router]);

  return <Loading />;
}
