function Interview({ id, go }) {
  const { ChatMessage, TypingIndicator, Composer, PersonaAvatar, Badge, IconButton, Button } = window.MimesDS;
  const p = window.MIMES_DATA.personas.find(x => x.id === id) || window.MIMES_DATA.personas[0];
  const [msgs, setMsgs] = React.useState([{ role: "persona", text: p.opener }]);
  const [typing, setTyping] = React.useState(false);
  const idx = React.useRef(0);
  const scroller = React.useRef(null);
  React.useEffect(() => { setMsgs([{ role: "persona", text: p.opener }]); idx.current = 0; }, [p.id]);
  React.useEffect(() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; }, [msgs, typing]);
  const send = t => {
    setMsgs(m => [...m, { role: "user", text: t }]); setTyping(true);
    setTimeout(() => { setTyping(false); setMsgs(m => [...m, { role: "persona", text: p.replies[idx.current++ % p.replies.length] }]); }, 1400);
  };
  return (
    <div style={{ height: "calc(100vh - 80px)", display: "flex", flexDirection: "column", maxWidth: 820, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, paddingBottom: 18, borderBottom: "1px solid var(--border-subtle)" }}>
        <PersonaAvatar name={p.name} tint={p.tint} size={48} status={typing ? "typing" : "online"} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
          <span style={{ font: "var(--type-title)", fontWeight: 700 }}>{p.name}</span>
          <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{p.occupation} · {p.location}</span>
        </div>
        <Button variant="ghost" size="sm" icon="user-round" onClick={() => go("profile:" + p.id)}>Profile</Button>
        <IconButton icon="ellipsis" label="More" />
      </div>
      <div ref={scroller} style={{ flex: 1, overflowY: "auto", padding: "24px 4px", display: "flex", flexDirection: "column", gap: 14 }}>
        {msgs.map((m, i) => <ChatMessage key={i} role={m.role} name={p.name} showAvatar={m.role === "persona" && (i === 0 || msgs[i - 1].role !== "persona")}>{m.text}</ChatMessage>)}
        {typing && <TypingIndicator name={p.name} />}
      </div>
      <Composer placeholder={"Ask " + p.name.split(" ")[0] + " anything…"} disabled={typing} onSend={send}
        suggestions={msgs.length < 3 ? ["What's the hardest part of your week?", "Would you pay $20 a month for this?", "What would make you switch?"] : []} />
    </div>
  );
}
window.Interview = Interview;
