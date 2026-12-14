"use client";
import { useEffect, useState } from "react";
import { cx } from "@/lib/util";

const parse = (t: string) => {
  const n = parseFloat(t.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** Number input that lets you type "62." on the way to "62.5" without losing the dot. */
export default function NumInput({
  value,
  onChange,
  placeholder,
  decimal = true,
  className,
  ariaLabel,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
  decimal?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  useEffect(() => {
    if (parse(text) !== value) setText(value === null ? "" : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      aria-label={ariaLabel}
      inputMode={decimal ? "decimal" : "numeric"}
      className={cx(
        "w-full rounded-lg border border-transparent bg-white/[0.06] px-2 py-2 text-center text-sm tabular-nums outline-none placeholder:text-zinc-600 focus:border-accent/60",
        className,
      )}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.target.value.replace(/[^0-9.,]/g, "");
        setText(t);
        onChange(parse(t));
      }}
    />
  );
}
