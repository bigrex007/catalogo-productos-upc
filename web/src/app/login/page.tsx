"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Loading } from "@/components/loading";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const { ready, token, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Already logged in (e.g. after a reload): go straight to the catalog.
  useEffect(() => {
    if (ready && token) router.replace("/products");
  }, [ready, token, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const missing = [
      ...(username.trim() ? [] : ["Username is required"]),
      ...(password ? [] : ["Password is required"]),
    ];
    if (missing.length > 0) {
      setErrors(missing);
      return;
    }

    setSubmitting(true);
    setErrors([]);
    try {
      await login(username.trim(), password);
      router.replace("/products");
    } catch (error) {
      // The API says whether the user does not exist or the password is wrong (HU-03 #2).
      setErrors(
        error instanceof ApiError ? error.messages : ["Unexpected error, please try again."],
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready || token) return <Loading />;

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h1 className="text-xl font-semibold">UPC Product Catalog</h1>
          <p className="text-sm text-slate-500">Log in to continue</p>
        </div>

        {errors.length > 0 && (
          <ul role="alert" className="space-y-1 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Username</span>
          <input
            name="username"
            type="email"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="admin@prueba.local"
            className="w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>
    </main>
  );
}
