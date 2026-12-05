import React from "react";

// Size is applied inline because `h-${h} w-${w}` is a template literal and
// Tailwind only generates classes it can see as complete static strings.
const Spinner = ({ w = 8, h = 8 }: { w?: number; h?: number }) => {
  return (
    <div
      style={{ width: `${w * 0.25}rem`, height: `${h * 0.25}rem` }}
      className="inline-block animate-spin rounded-full border-4 border-solid border-current border-e-transparent align-[-0.125em] text-current motion-reduce:animate-[spin_1.5s_linear_infinite] dark:text-white"
      role="status"
    >
      <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !border-0 !p-0 !whitespace-nowrap ![clip:rect(0,0,0,0)]">
        Loading...
      </span>
    </div>
  );
};

export default Spinner;
