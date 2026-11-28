function Segments({ go }) {
  const { Card, Tabs, SegmentRow, Button, Badge } = window.MimesDS;
  const [tab, setTab] = React.useState("All");
  const segs = window.MIMES_DATA.segments.filter(s => tab === "All" || s.type === tab);
  const count = t => window.MIMES_DATA.segments.filter(s => t === "All" || s.type === t).length;
  return (
    <div>
      <PageHeader eyebrow="Segments" title="Who you should talk to" sub="Ranked by how well each group fits Fernway and how easy they are to reach. Each one comes with a persona you can interview."
        actions={<><Button variant="secondary" icon="refresh-cw">Regenerate</Button><Button icon="users" onClick={() => go("personas")}>Meet personas</Button></>} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
        <Tabs items={["All", "Business", "Consumer", "Supplier"].map(t => ({ value: t, label: t, count: count(t) }))} value={tab} onChange={setTab} />
        <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>Sorted by priority</span>
      </div>
      <Card padding={8}>
        <div style={{ display: "grid", gridTemplateColumns: "28px minmax(0,2.4fr) minmax(0,1fr) minmax(0,1fr) 72px 20px", gap: 20, padding: "8px 20px 10px", font: "600 12px/16px var(--font-sans)", color: "var(--text-tertiary)", borderBottom: "1px solid var(--border-subtle)", marginBottom: 4 }}>
          <span>#</span><span>Segment</span><span>Business fit</span><span>Ease of reach</span><span style={{ textAlign: "right" }}>Size</span><span />
        </div>
        {segs.map((s, i) => {
          const p = window.MIMES_DATA.personas.find(x => x.name === s.persona);
          return <SegmentRow key={s.id} rank={window.MIMES_DATA.segments.indexOf(s) + 1} name={s.name} description={s.desc} segmentType={s.type} personaName={s.persona} businessFit={s.fit} accessibility={s.reach} estimatedSize={s.size} onClick={() => go("profile:" + p.id)} />;
        })}
      </Card>
    </div>
  );
}
window.Segments = Segments;
