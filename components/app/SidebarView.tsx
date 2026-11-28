"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ds/Icon";
import { PersonaAvatar, tintFor } from "@/components/ds/PersonaAvatar";

interface ProjectItem {
  id: string;
  name: string;
  meta: string;
}

export function SidebarView({ projects, current, panelCount, recent }: {
  projects: ProjectItem[];
  current?: ProjectItem;
  panelCount: number;
  recent: { id: string; name: string }[];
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
      ]
    : [];
  return (
    <aside className="sidebar">
      <Link href="/" style={{ padding: "4px 10px", font: "800 26px/1 var(--font-sans)", letterSpacing: "-0.04em", color: "var(--ink-1)", textDecoration: "none" }}>mimes</Link>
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
              <PersonaAvatar name={p.name} tint={tintFor(p.name)} size={24} />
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
    </aside>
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
  const tile = (name: string) => (
    <span style={{ width: 28, height: 28, borderRadius: 9, background: "var(--tint-" + tintFor(name) + ")", color: "var(--tint-" + tintFor(name) + "-ink)", display: "inline-flex", alignItems: "center", justifyContent: "center", font: "700 13px/1 var(--font-sans)", flexShrink: 0 }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 14, border: "1px solid var(--border-subtle)", background: "var(--surface-card)", boxShadow: "var(--shadow-1)", cursor: "pointer", textAlign: "left" }}>
        {current ? tile(current.name) : <Icon name="folder" size={18} color="var(--text-tertiary)" />}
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
              {tile(p.name)}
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
