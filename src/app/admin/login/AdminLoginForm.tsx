"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";

export default function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const forbidden = searchParams.get("error") === "forbidden";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    // A rejected promise (offline, 5xx, DNS) used to escape unhandled and leave
    // `pending` true forever, so the button stayed disabled on "Signing in…".
    let signInError: unknown;
    try {
      const result = await signIn.email({
        email,
        password,
        rememberMe: true,
      });
      signInError = result.error;
    } catch (cause) {
      console.error("[admin] sign in request failed:", cause);
      setError("Could not reach the server. Check your connection and retry.");
      setPending(false);
      return;
    }

    if (signInError) {
      // Deliberately vague: never reveal whether the email exists.
      setError("Invalid email or password.");
      setPending(false);
      return;
    }

    // Full navigation so the server re-reads the fresh session cookie.
    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4 dark:bg-black">
      <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-8 shadow-lg dark:border-stone-800 dark:bg-stone-900">
        <h1 className="mb-1 text-2xl font-bold text-stone-800 dark:text-stone-100">
          Admin sign in
        </h1>
        <p className="mb-6 text-sm text-stone-500 dark:text-stone-400">
          Dashboard access is restricted to the site owner.
        </p>

        {forbidden && (
          <p
            role="alert"
            className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
          >
            That account does not have admin access.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-stone-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-stone-700 dark:text-stone-100"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-md bg-[#415A77] px-4 py-2.5 font-semibold text-white transition-colors hover:bg-[#415A77]/90 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
