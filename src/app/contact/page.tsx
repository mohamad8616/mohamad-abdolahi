import React from "react";
import ContactClient from "./ContactClient";
import { getPageContent } from "@/server/queries/content";

export const metadata = {
  title: "Contact",
  description: "Get in touch.",
};

// Server Component: reads the editable copy, the client half owns the EmailJS
// form state.
export default async function ContactPage() {
  const content = await getPageContent("contact");

  return <ContactClient content={content} />;
}
