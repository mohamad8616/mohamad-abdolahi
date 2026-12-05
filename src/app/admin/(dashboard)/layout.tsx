import React from "react";
import { requireAdmin } from "@/server/require-admin";
import AdminNav from "./AdminNav";

/**
 * Shell for the dashboard.
 *
 * requireAdmin() here provides the session for the sidebar and a first line of
 * defence, but it is NOT sufficient on its own: React renders a layout and its
 * page concurrently, so a redirect thrown here does not stop the page from
 * streaming its markup. Every page in this group therefore calls
 * requireAdmin() itself before reading anything.
 *
 * The group also keeps /admin/login outside this layout — otherwise the guard
 * would redirect the login page to itself in a loop.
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
