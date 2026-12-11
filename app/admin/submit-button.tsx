"use client";

import type { ComponentPropsWithoutRef } from "react";
import { useFormStatus } from "react-dom";

type SubmitButtonProps = ComponentPropsWithoutRef<"button"> & {
  pendingLabel?: string;
};

export function SubmitButton({
  children, disabled, name, value, pendingLabel = "Saving…", ...props
}: SubmitButtonProps) {
  const { pending, data } = useFormStatus();
  const isSubmitting = pending && (!name || data?.get(name) === String(value));

  return (
    <button {...props} type="submit" name={name} value={value} disabled={disabled || pending}
      aria-busy={isSubmitting} className={`${props.className ?? ""} admin-submit-button`}>
      <span className="admin-submit-label" data-submitting={isSubmitting}>{children}</span>
      {isSubmitting && <span className="admin-submit-progress" role="status">
        <span className="admin-submit-spinner" aria-hidden="true" />
        {pendingLabel}
      </span>}
    </button>
  );
}
