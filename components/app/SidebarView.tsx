"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCompact, useSidebar } from "@/components/app/sidebar-state";
import { Icon } from "@/components/ds/Icon";
import { Logo } from "@/components/ds/Logo";
import { PersonaAvatar, tintFor } from "@/components/ds/PersonaAvatar";
import { ProjectTile } from "@/components/ds/ProjectTile";

interface ProjectItem {
  id: string;
  name: string;
  logo?: string;
  meta: string;
}

export function SidebarView({ projects, current, panelCount, actionCount, recent }: {
  projects: ProjectItem[];
  current?: ProjectItem;
  panelCount: number;
  actionCount: number;
  recent: { id: string; name: string; src?: string }[];
}) {
  const pathname = usePathname();
  const base = current ? `/projects/${current.id}` : null;
  const nav = base
    ? [
        { href: base, label: "Project", icon: "folder", exact: true },
        { href: base + "/segments", label: "Segments", icon: "layers" },
        { href: base + "/personas", label: "Personas", icon: "users" },
        { href: base + "/interviews", label: "Interviews", icon: "message-circle" },
        { href: base + "/panel", label: "Panel", icon: "messages-square", count: panelCount },
        { href: base + "/actions", label: "Action points", icon: "list-checks", count: actionCount },
      ]
    : [];
  return (
    <Drawer>
      <Link href="/" style={{ display: "flex", padding: "4px 10px", textDecoration: "none" }}><Logo /></Link>
      <ProjectSwitcher projects={projects} current={current} />
      {nav.length > 0 && (
        <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {nav.map((n) => {
            const on = n.exact ? pathname === n.href : pathname.startsWith(n.href);
            return <NavItem key={n.href} {...n} on={on} />;
          })}
        </nav>
      )}
      {recent.length > 0 && base && (
        <div className="sidebar-recent" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ padding: "0 12px 4px", font: "600 12px/16px var(--font-sans)", color: "var(--text-tertiary)" }}>Recent chats</span>
          {recent.map((p) => (
            <Link key={p.id} href={`${base}/interviews/${p.id}`} className="sidebar-link"
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 12px", borderRadius: 12, textDecoration: "none", font: "500 13px/18px var(--font-sans)", color: "var(--text-secondary)" }}>
              <PersonaAvatar name={p.name} src={p.src} tint={tintFor(p.name)} size={24} />
              {p.name}
            </Link>
          ))}
        </div>
      )}
      <div className="sidebar-footer" style={{ marginTop: "auto" }}>
        <Link href="/projects/new" className="sidebar-link"
          style={{ display: "flex", alignItems: "center", gap: 10, height: 40, padding: "0 12px", borderRadius: 12, textDecoration: "none", font: "500 14px/1 var(--font-sans)", color: "var(--text-secondary)" }}>
          <Icon name="plus" size={18} />
          New project
        </Link>
      </div>
      <style>{`.sidebar-link:hover { background: var(--surface-hover); text-decoration: none !important; color: var(--text-primary) !important; }`}</style>
    </Drawer>
  );
}

/** Past this share of its width, a drag to the left closes the drawer when let go. */
const CLOSE_AT = 0.3;

/**
 * The sidebar itself. On a phone it's a drawer (globals.css): off to the left
 * until the bar's button opens it, and out of the tab order while it's away.
 */
function Drawer({ children }: { children: ReactNode }) {
  const { open, setOpen } = useSidebar();
  const compact = useCompact();
  const pathname = usePathname();
  const aside = useRef<HTMLElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; dx: number; on: boolean } | null>(null);
  const shown = !compact || open;

  // Any navigation, including tapping the page you're on, puts it away; so
  // does widening past the breakpoint, or it would reopen on the way back.
  useEffect(() => setOpen(false), [pathname, compact, setOpen]);
  useEffect(() => {
    if (!compact || !open) return;
    const el = aside.current;
    const esc = (e: KeyboardEvent) => {
      // An open project menu takes this Escape for itself.
      if (e.key === "Escape" && !el?.querySelector('[role="menu"]')) setOpen(false);
    };
    document.addEventListener("keydown", esc);
    // The page underneath stays put, and out of reach of Tab, while the drawer is over it.
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    const main = document.querySelector<HTMLElement>(".shell-main");
    main?.setAttribute("inert", "");
    el?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", esc);
      root.style.overflow = overflow;
      main?.removeAttribute("inert");
      // Back to the button that opened it, unless focus has already gone somewhere real.
      const at = document.activeElement;
      if (!at || at === document.body || el?.contains(at)) document.querySelector<HTMLElement>('[aria-controls="sidebar"]')?.focus({ preventScroll: true });
    };
  }, [compact, open, setOpen]);

  // Dragging: the drawer follows the finger leftwards, then closes or springs back.
  const follow = (dx: number) => {
    const a = aside.current!;
    a.style.transition = scrim.current!.style.transition = "none";
    a.style.transform = `translateX(${dx}px)`;
    scrim.current!.style.opacity = String(1 + dx / a.offsetWidth);
  };
  const release = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    for (const el of [aside.current, scrim.current]) el?.style.removeProperty("transition");
    aside.current?.style.removeProperty("transform");
    scrim.current?.style.removeProperty("opacity");
    if (d.dx < -aside.current!.offsetWidth * CLOSE_AT) setOpen(false);
  };

  return (
    <>
      <aside id="sidebar" ref={aside} className="sidebar" data-open={open || undefined} inert={!shown}
        aria-label="Navigation"
        onClick={(e) => { if (compact && (e.target as HTMLElement).closest("a")) setOpen(false); }}
        onPointerDown={(e) => { if (compact && open && e.pointerType !== "mouse") drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false }; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.x;
          if (!d.on) {
            // A vertical move is a scroll of the nav, not a drag: let it be.
            if (Math.abs(e.clientY - d.y) > Math.abs(dx)) { drag.current = null; return; }
            if (dx > -8) return;
            d.on = true;
            aside.current!.setPointerCapture(e.pointerId);
          }
          d.dx = Math.min(0, dx);
          follow(d.dx);
        }}
        onPointerUp={release}
        onPointerCancel={release}>
        {children}
      </aside>
      <div ref={scrim} className="sidebar-scrim" data-open={open || undefined} aria-hidden="true" onClick={() => setOpen(false)} />
    </>
  );
}

function NavItem({ href, label, icon, count, on }: { href: string; label: string; icon: string; count?: number; on: boolean }) {
  return (
    <Link href={href} className={on ? undefined : "sidebar-link"} aria-current={on ? "page" : undefined}
      style={{ display: "flex", alignItems: "center", gap: 12, height: 40, padding: "0 12px", borderRadius: 12, textDecoration: "none",
        background: on ? "var(--surface-card)" : "transparent", boxShadow: on ? "var(--shadow-1)" : "none",
        color: on ? "var(--text-primary)" : "var(--text-secondary)", font: (on ? 600 : 500) + " 14px/1 var(--font-sans)" }}>
      <Icon name={icon} size={18} color={on ? "var(--accent)" : undefined} />
      <span style={{ flex: 1 }}>{label}</span>
      {count ? <span style={{ font: "var(--type-meta)", color: "var(--blue-700)", background: "var(--accent-soft)", borderRadius: 999, padding: "2px 7px" }}>{count}</span> : null}
    </Link>
  );
}

function ProjectSwitcher({ projects, current }: { projects: ProjectItem[]; current?: ProjectItem }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 14, border: "1px solid var(--border-subtle)", background: "var(--surface-card)", boxShadow: "var(--shadow-1)", cursor: "pointer", textAlign: "left" }}>
        {current ? <ProjectTile name={current.name} src={current.logo} /> : <Icon name="folder" size={18} color="var(--text-tertiary)" />}
        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <span style={{ font: "var(--type-label)", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{current?.name ?? "Pick a project"}</span>
          {current && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{current.meta}</span>}
        </span>
        <Icon name="chevrons-up-down" size={16} color="var(--text-tertiary)" />
      </button>
      {open && (
        <div role="menu" style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, minWidth: 220, zIndex: 50, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: 16, boxShadow: "var(--shadow-3)", padding: 6, display: "flex", flexDirection: "column", gap: 2, maxHeight: 360, overflowY: "auto", animation: "mimes-pop var(--dur-fast) var(--ease-out)" }}>
          {projects.map((p) => (
            <Link key={p.id} role="menuitem" href={`/projects/${p.id}`} className="sidebar-link" onClick={() => setOpen(false)}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 10, textDecoration: "none", background: p.id === current?.id ? "var(--paper-2)" : undefined }}>
              <ProjectTile name={p.name} src={p.logo} />
              <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <span style={{ font: "var(--type-label)", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{p.meta}</span>
              </span>
            </Link>
          ))}
          {projects.length > 0 && <div style={{ height: 1, background: "var(--border-subtle)", margin: "4px 0" }} />}
          <Link role="menuitem" href="/projects/new" className="sidebar-link" onClick={() => setOpen(false)}
            style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 10, textDecoration: "none", font: "600 13px/18px var(--font-sans)", color: "var(--text-link)" }}>
            <Icon name="plus" size={16} />
            New project
          </Link>
        </div>
      )}
    </div>
  );
}
