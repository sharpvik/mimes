function Panel({ ids, go }) {
  const { Card, PersonaAvatar, Composer, TypingIndicator, Badge, Button, Chip } = window.MimesDS;
  const all = window.MIMES_DATA.personas;
  const ps = (ids.length ? ids : ["maya", "rosa", "dev"]).map(id => all.find(p => p.id === id));
  const [rounds, setRounds] = React.useState([]);
  const [busy, setBusy] = React.useState(false);
  const ask = q => {
    const n = rounds.length;
    setRounds(r => [...r, { q, answers: {} }]); setBusy(true);
    ps.forEach((p, i) => setTimeout(() => {
      setRounds(r => r.map((x, k) => k === n ? { ...x, answers: { ...x.answers, [p.id]: p.replies[(n + 1) % p.replies.length] } } : x));
      if (i === ps.length - 1) setBusy(false);
    }, 900 + i * 650));
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "calc(100vh - 80px)" }}>
      <PageHeader eyebrow="Panel" title="Ask everyone at once" sub="Same question, every persona. Handy for pricing checks and quick reactions to a concept."
        actions={<Button variant="secondary" icon="user-plus" onClick={() => go("personas")}>Edit panel</Button>} />
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {ps.map(p => <Chip key={p.id} size="sm"><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><PersonaAvatar name={p.name} tint={p.tint} size={18} />{p.name}</span></Chip>)}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 28, marginBottom: 20 }}>
        {rounds.length === 0 && <Card tone="sunken" padding={32} style={{ textAlign: "center", color: "var(--text-secondary)", font: "var(--type-body)" }}>Ask something below. Answers show up side by side.</Card>}
        {rounds.map((r, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ alignSelf: "flex-end", background: "var(--accent)", color: "var(--text-on-accent)", padding: "11px 16px", borderRadius: 20, borderBottomRightRadius: 6, font: "var(--type-body)", maxWidth: 560 }}>{r.q}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(" + ps.length + ", minmax(0, 1fr))", gap: 14 }}>
              {ps.map(p => (
                <Card key={p.id} padding={18} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <PersonaAvatar name={p.name} tint={p.tint} size={32} />
                    <div style={{ display: "flex", flexDirection: "column" }}><span style={{ font: "var(--type-label)" }}>{p.name}</span><span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{p.occupation}</span></div>
                  </div>
                  {r.answers[p.id]
                    ? <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-primary)", textWrap: "pretty", animation: "mimes-rise var(--dur-base) var(--ease-out)" }}>{r.answers[p.id]}</p>
                    : <div style={{ display: "flex", gap: 4, padding: "6px 0" }}>{[0, 1, 2].map(k => <span key={k} style={{ width: 7, height: 7, borderRadius: 999, background: "var(--ink-3)", animation: "mimes-bounce 1.2s " + k * 0.15 + "s infinite var(--ease-in-out)" }} />)}</div>}
                </Card>))}
            </div>
          </div>))}
      </div>
      <div style={{ position: "sticky", bottom: 0, paddingBottom: 8, background: "var(--bg-app)" }}>
        <Composer placeholder="Ask the panel…" disabled={busy} onSend={ask} suggestions={rounds.length ? [] : ["Would you pay $20 a month?", "What's your biggest scheduling headache?", "How do you find new tools?"]} />
      </div>
    </div>
  );
}
window.Panel = Panel;
