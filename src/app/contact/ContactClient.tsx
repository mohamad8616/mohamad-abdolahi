"use client";
import React from "react";
import emailjs from "@emailjs/browser";
import { FormEvent, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import PageShell from "@/components/PageShell";
import type { ContentMap } from "@/server/queries/content";

export default function ContactClient({ content }: { content: ContentMap }) {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);
  const [sending, setSending] = useState(false);

  const form = useRef<HTMLFormElement>(null);

  const card = (key: string) => content[`card.${key}`] ?? "";
  const copy = (key: string) => content[`form.${key}`] ?? "";

  const sendEmail = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(false);
    setSuccess(false);

    const serviceId = process.env.NEXT_PUBLIC_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_TEMPLATE_ID;
    const publicKey = process.env.NEXT_PUBLIC_PUBLIC_KEY;
    const node = form.current;

    // EmailJS rejects the call if any of the three is missing, and the visitor
    // would only ever see the generic error copy. Surface the real cause.
    if (!serviceId || !templateId || !publicKey || !node) {
      console.error(
        "[contact] EmailJS is not configured: NEXT_PUBLIC_SERVICE_ID, NEXT_PUBLIC_TEMPLATE_ID and NEXT_PUBLIC_PUBLIC_KEY must all be set at build time.",
      );
      setError(true);
      return;
    }

    setSending(true);
    emailjs
      .sendForm(serviceId, templateId, node, publicKey)
      .then(
        () => {
          setSuccess(true);
          node.reset();
        },
        () => {
          setError(true);
        },
      )
      .finally(() => setSending(false));
  };

  // Digits only, so a stored "+98 933…" still produces a valid wa.me link.
  const whatsappDigits = card("whatsapp").replace(/\D/g, "");
  const email = card("email");

  return (
    // min-h instead of a fixed 650px + overflow-hidden: the card and the form
    // are taller than that at every breakpoint, so the submit button used to be
    // clipped with no way to scroll to it.
    <PageShell className="min-h-[650px] w-full py-20">
      <div className="mb-20 flex h-full w-full items-center justify-center bg-stone-200 px-1 sm:px-4 md:px-12 lg:px-20 xl:px-48 dark:bg-transparent">
        <div className="mx-6 flex h-full w-full flex-col items-center justify-center space-y-12 py-16 text-3xl md:mx-0 md:text-5xl lg:text-6xl">
          <div className="flex w-full flex-col items-stretch justify-between gap-10 lg:flex-row">
            <div className="rounded-lg bg-[var(--btn-ternary)] px-8 py-10 shadow-lg lg:w-1/2 dark:bg-gray-800">
              <h2 className="mb-6 border-b-2 border-gray-200 pb-4 text-2xl font-semibold text-gray-800 dark:text-gray-200">
                {card("heading")}
              </h2>
              <p className="mb-4 text-lg text-gray-600 dark:text-gray-400">
                {card("subheading")}
              </p>
              <p className="flex items-center text-lg text-gray-600 dark:text-gray-400">
                <FaWhatsapp
                  className="mr-2 text-green-500"
                  aria-hidden="true"
                />
                <span className="sr-only">WhatsApp:</span>
                {/* An empty number would otherwise produce a link to wa.me/ */}
                {whatsappDigits ? (
                  <a
                    href={`https://wa.me/${whatsappDigits}`}
                    className="hover:text-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
                  >
                    (Click): {card("whatsappLabel")}
                  </a>
                ) : (
                  <span>{card("whatsappLabel")}</span>
                )}
              </p>
              {/* An empty address would render a "mailto:" that opens a blank
                  draft, so the line is dropped entirely instead. */}
              {email ? (
                <a
                  href={`mailto:${email}`}
                  className="text-lg text-gray-600 hover:text-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none dark:text-gray-400"
                >
                  @ {email}
                </a>
              ) : null}
            </div>
            <form
              onSubmit={sendEmail}
              ref={form}
              className="rounded-lg bg-[var(--btn-ternary)] p-8 text-lg shadow-lg lg:w-1/2 dark:bg-gray-800"
            >
              <label
                htmlFor="user_message"
                className="mb-2 block text-lg font-medium text-gray-700 dark:text-gray-300"
              >
                {copy("messageLabel")}
              </label>
              <textarea
                id="user_message"
                rows={5}
                className="mb-4 w-full resize-none rounded-md border border-gray-300 bg-transparent p-2 text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-gray-600 dark:text-gray-300"
                name="user_message"
                placeholder={copy("messagePlaceholder")}
                required
              />
              <label
                htmlFor="user_email"
                className="mb-2 block text-lg font-medium text-gray-700 dark:text-gray-300"
              >
                {copy("emailLabel")}
              </label>
              <input
                id="user_email"
                name="user_email"
                type="email"
                placeholder="example@example.com"
                className="mb-6 w-full rounded-md border border-gray-300 bg-transparent p-2 text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-gray-600 dark:text-gray-300"
                required
              />
              <button
                type="submit"
                // Without this a second click sent a second email.
                disabled={sending}
                aria-busy={sending}
                className="w-full rounded-md bg-blue-500 p-3 text-lg font-semibold text-white transition-colors hover:bg-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? "Sending…" : copy("submitLabel")}
              </button>
              {success && (
                <p
                  className="mt-4 text-center font-semibold text-green-600 dark:text-green-400"
                  role="status"
                >
                  {copy("successMessage")}
                </p>
              )}
              {error && (
                <p
                  className="mt-4 text-center font-semibold text-red-600 dark:text-red-400"
                  role="alert"
                >
                  {copy("errorMessage")}
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
