"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ds/Button";
import { Dialog } from "@/components/ds/Dialog";

export function DeleteProjectButton({ name, action }: { name: string; action: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="ghost" icon="trash-2" onClick={() => setOpen(true)}>Delete project</Button>
      <Dialog open={open} onClose={pending ? undefined : () => setOpen(false)} title={`Delete “${name}”?`}
        description="Its analysis, segments, personas, interviews and panel answers go with it. This can't be undone."
        footer={
          <>
            <Button variant="ghost" disabled={pending} onClick={() => setOpen(false)}>Keep it</Button>
            <Button variant="danger" icon="trash-2" disabled={pending} onClick={() => start(() => action())}>
              {pending ? "Deleting…" : "Delete project"}
            </Button>
          </>
        } />
    </>
  );
}
