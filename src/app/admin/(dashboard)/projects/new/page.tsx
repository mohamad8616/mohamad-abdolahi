import React from "react";
import { requireAdmin } from "@/server/require-admin";
import ProjectForm from "../ProjectForm";

export default async function NewProjectPage() {
  // Guard in the page as well as the layout: a layout redirect does not stop
  // this component from streaming.
  await requireAdmin();

  return <ProjectForm />;
}
