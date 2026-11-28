"use client";

import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/ds/Button";

/** A one-button form that runs a server action and shows its pending label meanwhile. */
export function ActionButton({ action, pendingLabel, children, ...button }: Omit<ButtonProps, "type" | "onClick"> & {
  action: () => Promise<void>;
  pendingLabel?: string;
}) {
  return (
    <form action={action} style={{ display: "inline-flex" }}>
      <Submit {...button} pendingLabel={pendingLabel}>{children}</Submit>
    </form>
  );
}

function Submit({ pendingLabel, children, disabled, ...button }: Omit<ButtonProps, "type" | "onClick"> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button {...button} type="submit" disabled={disabled || pending}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
