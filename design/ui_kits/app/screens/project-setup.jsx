function ProjectSetup({ go, toast }) {
  const { Card, Input, Select, Textarea, Button, Chip, Icon, Badge } = window.MimesDS;
  const P = window.MIMES_DATA.project;
  const [state, setState] = React.useState("done");
  const run = () => { setState("loading"); setTimeout(() => setState("done"), 1600); };
  const block = (icon, title, text) => (
    <Card>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <span style={{ width: 32, height: 32, borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name={icon} size={17} /></span>
        <span style={{ font: "var(--type-title)" }}>{title}</span>
      </div>
      <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>{state === "loading" ? "…" : text}</p>
    </Card>);
  return (
    <div>
      <PageHeader eyebrow="Project" title="What are you building?" sub="Describe the idea in a few sentences. We'll sum it up, then find the customer segments worth talking to." />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: 24, alignItems: "start" }}>
        <Card padding={24} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Input label="Project name" defaultValue={P.name} />
          <Textarea label="Business idea" rows={6} maxLength={600} defaultValue={P.idea} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Select label="Region" options={["United States", "United Kingdom", "Canada", "Germany"]} defaultValue={P.region} />
            <Select label="Stage" options={["Idea", "MVP", "Launched"]} defaultValue={P.stage} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ font: "var(--type-label)" }}>What do you want to test first?</span>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {["Pain points", "Pricing", "Concept", "Messaging", "Features"].map((c, i) => <Chip key={c} size="sm" selected={i < 2}>{c}</Chip>)}
            </div>
          </div>
          <Button icon="sparkles" onClick={run} disabled={state === "loading"}>{state === "loading" ? "Reading your idea…" : "Analyze idea"}</Button>
        </Card>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ font: "var(--type-h3)" }}>Here's how we read it</span>
            {state === "loading" ? <Badge tone="warning" dot>Analyzing</Badge> : <Badge tone="success" dot>Done in 12s</Badge>}
          </div>
          {block("file-text", "Summary", P.summary)}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            {block("circle-alert", "Problem", P.problem)}
            {block("lightbulb", "Solution", P.solution)}
          </div>
          {block("workflow", "How it works", P.howItWorks)}
          <Card tone="accent" style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ font: "var(--type-title)", color: "var(--blue-700)" }}>Looks right? Let's find your customers.</div>
              <div style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>This takes a minute or two. We'll let you know when they're ready.</div>
            </div>
            <Button iconRight="arrow-right" onClick={() => { toast({ tone: "success", title: "6 segments found", message: "Solo clinic owners look like your best fit." }); go("segments"); }}>Find segments</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
window.ProjectSetup = ProjectSetup;
