import React from "react";
import { requireAdmin } from "@/server/require-admin";
import AdminNav from "./AdminNav";

/**
 * Every page in this route group inherits the guard. requireAdmin() validates
 * the session against the database and redirects non-admins, so an
 * unauthorized request never reaches a child page.
 *
 * The group exists so /admin/login sits outside this layout — otherwise the
 * guard would redirect the login page to itself in a loop.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 md:flex-row dark:bg-black">
      <AdminNav userEmail={session.user.email} />
      <main className="flex-1 overflow-x-hidden p-5 md:p-8">{children}</main>
    </div>
  );
}
