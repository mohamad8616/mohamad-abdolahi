import React, { Suspense } from "react";
import AdminLoginForm from "./AdminLoginForm";

/**
 * useSearchParams() opts the subtree into client-side rendering, so it must sit
 * inside a Suspense boundary or `next build` fails during prerendering.
 */
export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-stone-50 dark:bg-black">
          <p className="text-sm text-stone-500">Loading…</p>
        </main>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
