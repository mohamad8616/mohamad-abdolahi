"use client";
// Admin scaffolding: kept for the future admin panel, not yet wired to a route.
import React, { Dispatch, ReactNode, SetStateAction } from "react";

type ButtonColor = "blue" | "red" | "green" | "gray";

type ButtonProps = {
  children: ReactNode;
  onOpen?: Dispatch<SetStateAction<boolean>>;
  color?: ButtonColor;
  type?: "edit" | "delete";
};

// Tailwind only generates classes it can see as complete static strings.
// `bg-${color}-500` would never be emitted, so map colors explicitly.
const colorStyles: Record<ButtonColor, string> = {
  blue: "bg-blue-500 hover:bg-blue-600",
  red: "bg-red-500 hover:bg-red-600",
  green: "bg-green-500 hover:bg-green-600",
  gray: "bg-gray-500 hover:bg-gray-600",
};

const baseStyles =
  "rounded px-3 py-1 text-sm text-white transition-colors focus:ring-2 focus:ring-offset-2 focus:outline-none";

export default function Button({
  children,
  color = "blue",
  onOpen,
  type = "edit",
}: ButtonProps) {
  const className = `${baseStyles} ${colorStyles[color]}`;

  if (type === "delete") {
    return (
      <button type="button" className={className}>
        {children}
      </button>
    );
  }

  return (
    <button type="button" onClick={() => onOpen?.(true)} className={className}>
      {children}
    </button>
  );
}
