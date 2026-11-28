function PersonaGallery({ go, panel, togglePanel }) {
  const { PersonaCard, Button, Input, Checkbox } = window.MimesDS;
  const ps = window.MIMES_DATA.personas;
  return (
    <div>
      <PageHeader eyebrow="Personas" title="Say hi to your customers" sub="Six people, one per segment. Open a profile to see what drives them, or jump straight into a conversation."
        actions={<Button icon="messages-square" variant={panel.length ? "primary" : "secondary"} disabled={!panel.length} onClick={() => go("panel")}>Ask the panel{panel.length ? " (" + panel.length + ")" : ""}</Button>} />
      <div style={{ display: "flex", gap: 12, marginBottom: 18, alignItems: "center" }}>
        <div style={{ width: 320 }}><Input icon="search" placeholder="Search by name, role or city" /></div>
        <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>Tick personas to add them to a panel</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 18 }}>
        {ps.map(p => (
          <div key={p.id} style={{ position: "relative" }}>
            <PersonaCard name={p.name} age={p.age} occupation={p.occupation} location={p.location} segmentType={p.type} quote={p.quote} confidence={p.confidence}
              selected={panel.includes(p.id)} onOpen={() => go("profile:" + p.id)} onInterview={() => go("interview:" + p.id)} />
            <div onClick={e => e.stopPropagation()} style={{ position: "absolute", top: 58, right: 22 }}>
              <Checkbox checked={panel.includes(p.id)} onChange={() => togglePanel(p.id)} />
            </div>
          </div>))}
      </div>
    </div>
  );
}
function PersonaProfile({ id, go }) {
  const { Card, PersonaAvatar, Badge, ConfidenceMeter, Button, Tabs, Icon } = window.MimesDS;
  const p = window.MIMES_DATA.personas.find(x => x.id === id) || window.MIMES_DATA.personas[0];
  const seg = window.MIMES_DATA.segments.find(s => s.persona === p.name);
  const [tab, setTab] = React.useState("overview");
  const list = (title, items, icon) => (
    <Card>
      <div style={{ font: "var(--type-title)", marginBottom: 12 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map(t => <div key={t} style={{ display: "flex", gap: 10, font: "var(--type-body-sm)", color: "var(--text-secondary)" }}><Icon name={icon} size={16} color="var(--accent)" style={{ marginTop: 2 }} />{t}</div>)}
      </div>
    </Card>);
  const fact = (k, v) => <div style={{ display: "flex", flexDirection: "column", gap: 2 }}><span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{k}</span><span style={{ font: "500 14px/20px var(--font-sans)" }}>{v}</span></div>;
  return (
    <div>
      <button onClick={() => go("personas")} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", padding: 0, marginBottom: 18, cursor: "pointer", font: "500 13px/18px var(--font-sans)", color: "var(--text-tertiary)" }}><Icon name="arrow-left" size={16} />All personas</button>
      <Card padding={28} style={{ display: "flex", gap: 28, alignItems: "center", marginBottom: 22, flexWrap: "wrap" }}>
        <PersonaAvatar name={p.name} tint={p.tint} size={120} />
        <div style={{ flex: 1, minWidth: 280, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", gap: 8 }}><Badge tone={p.type.toLowerCase()}>{p.type}</Badge><Badge>{seg ? seg.name : ""}</Badge></div>
          <h1 style={{ margin: 0, font: "var(--type-h1)", letterSpacing: "var(--tracking-tight)" }}>{p.name}<span style={{ fontWeight: 500, color: "var(--text-tertiary)" }}>, {p.age}</span></h1>
          <span style={{ font: "var(--type-body)", color: "var(--text-secondary)" }}>{p.occupation} · {p.location}</span>
          <p style={{ margin: "6px 0 0", font: "italic 400 17px/26px var(--font-sans)", color: "var(--text-primary)" }}>“{p.quote}”</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-end" }}>
          <ConfidenceMeter value={p.confidence} />
          <Button size="lg" icon="message-circle" onClick={() => go("interview:" + p.id)}>Interview {p.name.split(" ")[0]}</Button>
        </div>
      </Card>
      <div style={{ marginBottom: 20 }}><Tabs variant="line" items={[{ value: "overview", label: "Overview" }, { value: "psych", label: "What drives them" }, { value: "market", label: "Market" }]} value={tab} onChange={setTab} /></div>
      {tab === "overview" && <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)", gap: 18 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card><div style={{ font: "var(--type-title)", marginBottom: 10 }}>About {p.name.split(" ")[0]}</div><p style={{ margin: 0, font: "var(--type-body)", color: "var(--text-secondary)", textWrap: "pretty" }}>{p.bio}</p></Card>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>{list("Goals", p.goals, "target")}{list("Frustrations", p.frustrations, "frown")}</div>
        </div>
        <Card tone="sunken" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {fact("Income", p.income)}{fact("Education", p.education)}{fact("Family", p.family)}{fact("Location", p.location)}
        </Card>
      </div>}
      {tab === "psych" && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>{list("Motivations", p.motivations, "heart")}{list("Frustrations", p.frustrations, "frown")}</div>}
      {tab === "market" && seg && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <Card tone="sunken" style={{ display: "flex", flexDirection: "column", gap: 14 }}><div style={{ font: "var(--type-title)" }}>Their segment</div>{fact("Pain", seg.pain.label)}{fact("Urgency", seg.urgency.label)}{fact("Estimated size", seg.size.toLocaleString("en-US"))}</Card>
        {list("Where to find them", p.channels, "megaphone")}
      </div>}
    </div>
  );
}
Object.assign(window, { PersonaGallery, PersonaProfile });
