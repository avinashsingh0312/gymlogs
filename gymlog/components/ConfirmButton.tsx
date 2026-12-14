"use client";
import { useEffect, useState } from "react";

/** Tap once to arm, tap again within 3s to confirm. Avoids browser popups. */
export default function ConfirmButton({
  onConfirm,
  children,
  confirmText = "Tap again to confirm",
  className = "btn-danger",
  disabled,
}: {
  onConfirm: () => void;
  children: React.ReactNode;
  confirmText?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      className={className}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmText : children}
    </button>
  );
}
