function Sidebar({ route, go, panelCount }) {
  const { Icon, PersonaAvatar } = window.MimesDS;
  const NAV = [
    { id: "setup", label: "Project", icon: "folder" },
    { id: "segments", label: "Segments", icon: "layers" },
    { id: "personas", label: "Personas", icon: "users" },
    { id: "interview", label: "Interviews", icon: "message-circle" },
    { id: "panel", label: "Panel", icon: "messages-square", count: panelCount },
  ];
  const [hov, setHov] = React.useState(null);
  const recent = window.MIMES_DATA.personas.slice(0, 3);
  return (
    <aside style={{ width: "var(--sidebar-width)", flexShrink: 0, height: "100vh", position: "sticky", top: 0, boxSizing: "border-box", padding: "20px 14px", display: "flex", flexDirection: "column", gap: 24, borderRight: "1px solid var(--border-subtle)", background: "var(--paper-1)" }}>
      <div style={{ padding: "4px 10px", font: "800 26px/1 var(--font-sans)", letterSpacing: "-0.04em", color: "var(--ink-1)" }}>mimes</div>
      <button style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 14, border: "1px solid var(--border-subtle)", background: "var(--surface-card)", boxShadow: "var(--shadow-1)", cursor: "pointer", textAlign: "left" }}>
        <span style={{ width: 28, height: 28, borderRadius: 9, background: "var(--tint-sage)", color: "var(--tint-sage-ink)", display: "inline-flex", alignItems: "center", justifyContent: "center", font: "700 13px/1 var(--font-sans)" }}>F</span>
        <span style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <span style={{ font: "var(--type-label)", color: "var(--text-primary)" }}>Fernway</span>
          <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>MVP · United States</span>
        </span>
        <Icon name="chevrons-up-down" size={16} color="var(--text-tertiary)" />
      </button>
      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {NAV.map(n => { const on = route.startsWith(n.id) || (n.id === "personas" && route === "profile"); return (
          <button key={n.id} onClick={() => go(n.id)} onMouseEnter={() => setHov(n.id)} onMouseLeave={() => setHov(null)}
            style={{ display: "flex", alignItems: "center", gap: 12, height: 40, padding: "0 12px", borderRadius: 12, border: "none", cursor: "pointer", textAlign: "left",
              background: on ? "var(--surface-card)" : hov === n.id ? "var(--surface-hover)" : "transparent", boxShadow: on ? "var(--shadow-1)" : "none",
              color: on ? "var(--text-primary)" : "var(--text-secondary)", font: (on ? 600 : 500) + " 14px/1 var(--font-sans)" }}>
            <Icon name={n.icon} size={18} color={on ? "var(--accent)" : undefined} />
            <span style={{ flex: 1 }}>{n.label}</span>
            {n.count ? <span style={{ font: "var(--type-meta)", color: "var(--blue-700)", background: "var(--accent-soft)", borderRadius: 999, padding: "2px 7px" }}>{n.count}</span> : null}
          </button>); })}
      </nav>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={{ padding: "0 12px", font: "600 12px/16px var(--font-sans)", color: "var(--text-tertiary)" }}>Recent chats</span>
        {recent.map(p => (
          <button key={p.id} onClick={() => go("interview:" + p.id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 12px", border: "none", background: "transparent", cursor: "pointer", borderRadius: 12, textAlign: "left" }}>
            <PersonaAvatar name={p.name} tint={p.tint} size={24} />
            <span style={{ font: "500 13px/18px var(--font-sans)", color: "var(--text-secondary)" }}>{p.name}</span>
          </button>))}
      </div>
      <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 10, padding: "8px 12px" }}>
        <span style={{ width: 32, height: 32, borderRadius: 999, background: "var(--paper-3)", display: "inline-flex", alignItems: "center", justifyContent: "center", font: "700 12px/1 var(--font-sans)", color: "var(--ink-2)" }}>JL</span>
        <span style={{ flex: 1, display: "flex", flexDirection: "column" }}><span style={{ font: "600 13px/18px var(--font-sans)" }}>Jordan Lee</span><span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>Pro plan</span></span>
        <Icon name="settings" size={18} color="var(--text-tertiary)" />
      </div>
    </aside>
  );
}
function PageHeader({ eyebrow, title, sub, actions }) {
  return (
    <header style={{ display: "flex", alignItems: "flex-end", gap: 24, flexWrap: "wrap", marginBottom: 28 }}>
      <div style={{ flex: 1, minWidth: 260, display: "flex", flexDirection: "column", gap: 6 }}>
        {eyebrow && <span style={{ font: "600 13px/18px var(--font-sans)", color: "var(--accent)" }}>{eyebrow}</span>}
        <h1 style={{ margin: 0, font: "var(--type-h1)", letterSpacing: "var(--tracking-tight)", color: "var(--text-primary)" }}>{title}</h1>
        {sub && <p style={{ margin: 0, font: "var(--type-body)", color: "var(--text-secondary)", maxWidth: 620, textWrap: "pretty" }}>{sub}</p>}
      </div>
      {actions && <div style={{ display: "flex", gap: 8 }}>{actions}</div>}
    </header>
  );
}
Object.assign(window, { Sidebar, PageHeader });
