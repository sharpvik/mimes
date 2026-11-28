"use client";

import Link from "next/link";
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { IconButton } from "@/components/ds/IconButton";
import { Logo } from "@/components/ds/Logo";

// Below 900px the sidebar slides in from the left (globals.css). The bar on
// top opens it; SidebarView closes it on navigation, Escape, a tap outside
// or a drag back to the left.

/** Keep in step with the max-width in globals.css. */
const COMPACT = "(max-width: 900px)";

type State = { open: boolean; setOpen: (open: boolean) => void };

const SidebarContext = createContext<State>({ open: false, setOpen: () => {} });

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <SidebarContext value={{ open, setOpen }}>{children}</SidebarContext>;
}

export const useSidebar = () => useContext(SidebarContext);

let query: MediaQueryList | undefined;
/** One query for the whole page, made on first use (there's no matchMedia on the server). */
const compactQuery = () => (query ??= matchMedia(COMPACT));

/** True on phone-sized screens, where the sidebar is a drawer. */
export function useCompact() {
  return useSyncExternalStore(
    (change) => {
      const mq = compactQuery();
      mq.addEventListener("change", change);
      return () => mq.removeEventListener("change", change);
    },
    () => compactQuery().matches,
    () => false,
  );
}

/** The phone-only top bar: the way into the sidebar. */
export function MobileBar() {
  const { open, setOpen } = useSidebar();
  return (
    <header className="mobile-bar">
      <IconButton icon="panel-left" label="Open menu" onClick={() => setOpen(true)} style={{ marginLeft: -4 }} expanded={open} controls="sidebar" />
      <Link href="/" aria-label="Mimes home" style={{ display: "flex", textDecoration: "none" }}><Logo size={20} /></Link>
    </header>
  );
}
