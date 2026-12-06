"use client";

import { useState, useCallback, useEffect, useRef } from "react";

type Props = {
  question: string;
  answer: string;
  bullets?: string[];
};

export function FaqItem({ question, answer, bullets }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handler = () => setOpen(false);
    el.addEventListener("faq:close-others", handler);
    return () => el.removeEventListener("faq:close-others", handler);
  }, []);

  const toggle = useCallback(() => {
    setOpen((prev) => {
      if (!prev) {
        window.dispatchEvent(new CustomEvent("faq:close-others"));
      }
      return !prev;
    });
  }, []);

  return (
    <div ref={ref} className="border-b border-ink/10">
      <button
        type="button"
        onClick={toggle}
        className="flex w-full cursor-pointer items-center justify-between py-4 text-left font-sans text-sm tracking-[0.2em] text-bronze uppercase"
        style={{ textWrap: "balance" }}
        aria-expanded={open}
      >
        {question}
        <span className={`ml-4 text-lg text-ink/40 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-45" : ""}`}>
          +
        </span>
      </button>
      <div className={`faq-content ${open ? "open" : ""}`}>
        <div className="overflow-hidden">
          <p className="whitespace-pre-line pb-4 text-base leading-relaxed text-ink/70 sm:text-lg">
            {answer}
          </p>
          {bullets && (
            <ul className="mb-4 list-disc space-y-1 pl-5 text-base leading-relaxed text-ink sm:text-lg">
              {bullets.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
