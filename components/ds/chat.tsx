"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type DragEvent, type ReactNode } from "react";
import { Chip } from "./Chip";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { PersonaAvatar } from "./PersonaAvatar";

export type ChatImage = { id: string; url: string; width: number; height: number };
/** A real complaint from the web that a persona's reply retells. */
export type ChatSource = { quote: string; theme: string; source_url: string; source_platform: string };

export function ChatMessage({ role = "persona", name, src, children, images = [], sources = [], time, showAvatar = true }: {
  role?: "persona" | "user";
  name?: string;
  src?: string;
  children: ReactNode;
  images?: ChatImage[];
  sources?: ChatSource[];
  time?: string;
  showAvatar?: boolean;
}) {
  const me = role === "user";
  const width = "min(560px, 78%)";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, animation: "mimes-rise var(--dur-base) var(--ease-out)" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexDirection: me ? "row-reverse" : "row" }}>
        {!me && (showAvatar ? <PersonaAvatar name={name || ""} src={src} size={32} /> : <span style={{ width: 32, flexShrink: 0 }} />)}
        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: me ? "flex-end" : "flex-start", maxWidth: width }}>
          {!me && showAvatar && name && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", paddingLeft: 4 }}>{name}</span>}
          {images.length > 0 && <ChatImages images={images} align={me ? "end" : "start"} />}
          {children !== "" && children != null && (
            <div style={{ padding: "11px 16px", borderRadius: 20, borderBottomLeftRadius: me ? 20 : 6, borderBottomRightRadius: me ? 6 : 20,
              background: me ? "var(--accent)" : "var(--surface-card)", color: me ? "var(--text-on-accent)" : "var(--text-primary)",
              border: me ? "none" : "1px solid var(--border-subtle)", boxShadow: me ? "none" : "var(--shadow-1)", font: "var(--type-body)", textWrap: "pretty", whiteSpace: "pre-wrap" }}>
              {children}
            </div>
          )}
          {time && <span style={{ font: "var(--type-meta)", color: "var(--text-disabled)", padding: "0 4px" }}>{time}</span>}
        </div>
      </div>
      {/* Below the row, not in it: the avatar stays by the bubble when the complaints are opened. Indented past the avatar. */}
      {sources.length > 0 && <div style={{ paddingLeft: 48, maxWidth: `calc(${width} + 42px)` }}><ReplySources sources={sources} /></div>}
    </div>
  );
}

/**
 * Says a reply is based on real complaints and links where they were found.
 * The words open the complaints as they were written, so the founder can
 * compare them with what the persona made of them.
 */
export function ReplySources({ sources }: { sources: ChatSource[] }) {
  const [open, setOpen] = useState(false);
  if (!sources.length) return null;
  // One link per page: two complaints from the same article don't need two.
  const pages = sources.filter((s, i) => sources.findIndex((x) => x.source_url === s.source_url) === i);
  const link = (s: ChatSource) => (
    <a href={s.source_url} target="_blank" rel="noopener noreferrer nofollow" style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--text-secondary)", fontWeight: 500 }}>
      {s.source_platform}
      <Icon name="arrow-up-right" size={12} />
    </a>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, font: "var(--type-caption)", color: "var(--text-tertiary)" }}>
      <div style={{ display: "flex", alignItems: "center", columnGap: 12, rowGap: 4, flexWrap: "wrap" }}>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: 0, border: "none", background: "none", font: "inherit", color: "inherit", cursor: "pointer", borderRadius: 4 }}>
          <Icon name="quote" size={12} color="var(--accent)" />
          {sources.length === 1 ? "Based on a real complaint" : `Based on ${sources.length} real complaints`}
          <Icon name="chevron-down" size={12} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform var(--dur-fast) var(--ease-out)" }} />
        </button>
        {pages.map((s) => <span key={s.source_url}>{link(s)}</span>)}
      </div>
      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, animation: "mimes-rise var(--dur-base) var(--ease-out)" }}>
          {sources.map((s) => (
            <div key={s.quote} style={{ display: "flex", flexDirection: "column", gap: 2, paddingLeft: 12, borderLeft: "2px solid var(--border-strong)" }}>
              <span style={{ font: "400 13px/19px var(--font-sans)", color: "var(--text-secondary)", textWrap: "pretty" }}>&ldquo;{s.quote}&rdquo;</span>
              {/* With more than one page, each complaint says which it's from. */}
              <span>{s.theme}{pages.length > 1 && <>, on {link(s)}</>}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Images sent with a message: one shown whole, several as a grid of squares. Click to see one full size. */
export function ChatImages({ images, align = "start" }: { images: ChatImage[]; align?: "start" | "end" }) {
  const [open, setOpen] = useState<number>();
  const one = images.length === 1;
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: one ? "auto" : "repeat(2, 132px)", gap: 6, justifyContent: align === "end" ? "end" : "start" }}>
        {images.map((img, i) => (
          <button key={img.id} type="button" onClick={() => setOpen(i)} aria-label={`Open image ${i + 1}`}
            style={{ padding: 0, border: "1px solid var(--border-subtle)", borderRadius: 16, overflow: "hidden", cursor: "zoom-in", background: "var(--paper-2)", display: "block",
              ...(one ? { width: "min(320px, 100%)", aspectRatio: `${img.width} / ${img.height}`, maxHeight: 280 } : { width: 132, height: 132 }) }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- served by our API route, already sized */}
            <img src={img.url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: one ? "contain" : "cover", display: "block" }} />
          </button>
        ))}
      </div>
      {open !== undefined && <ImageViewer images={images} index={open} onIndex={setOpen} onClose={() => setOpen(undefined)} />}
    </>
  );
}

function ImageViewer({ images, index, onIndex, onClose }: { images: ChatImage[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const many = images.length > 1;
  const step = (d: number) => onIndex((index + d + images.length) % images.length);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (many && e.key === "ArrowRight") step(1);
      else if (many && e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  return (
    <div role="dialog" aria-modal="true" aria-label="Image" onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 100, background: "var(--scrim)", backdropFilter: "blur(var(--blur-overlay))", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: 24, animation: "mimes-pop var(--dur-fast) var(--ease-out)" }}>
      {many && <IconButton icon="chevron-left" label="Previous image" variant="secondary" onClick={(e) => { e.stopPropagation(); step(-1); }} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- served by our API route */}
      <img src={images[index].url} alt="" onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "min(1200px, 100%)", maxHeight: "100%", minWidth: 0, objectFit: "contain", borderRadius: 16, boxShadow: "var(--shadow-3)", background: "var(--surface-card)" }} />
      {many && <IconButton icon="chevron-right" label="Next image" variant="secondary" onClick={(e) => { e.stopPropagation(); step(1); }} />}
      <IconButton icon="x" label="Close" variant="secondary" onClick={onClose} style={{ position: "absolute", top: 16, right: 16 }} />
    </div>
  );
}

export function TypingDots() {
  return (
    <span style={{ display: "inline-flex", gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 7, height: 7, borderRadius: 999, background: "var(--ink-3)", animation: "mimes-bounce 1.2s " + i * 0.15 + "s infinite var(--ease-in-out)" }} />
      ))}
    </span>
  );
}

export function TypingIndicator({ name = "", src }: { name?: string; src?: string }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
      <PersonaAvatar name={name} src={src} size={32} />
      <div style={{ display: "flex", padding: "14px 16px", borderRadius: 20, borderBottomLeftRadius: 6, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", boxShadow: "var(--shadow-1)" }}>
        <TypingDots />
      </div>
      <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", paddingBottom: 10 }}>{name.split(" ")[0]} is thinking…</span>
    </div>
  );
}

/** An image picked in the composer: uploading, uploaded, or failed with a reason. */
type Draft = { key: string; preview: string; image?: ChatImage; error?: string };

export function Composer({ placeholder = "Ask anything…", suggestions = [], onSend, disabled, upload, maxImages = 4 }: {
  placeholder?: string;
  suggestions?: string[];
  /** Resolving to false (a failed send) puts the text and images back, unless something new was added meanwhile. */
  onSend: (text: string, images: ChatImage[]) => void | Promise<boolean | void>;
  disabled?: boolean;
  /** Uploads one picked image, rejecting with a message to show. Without it there's nothing to attach. */
  upload?: (file: File) => Promise<ChatImage>;
  maxImages?: number;
}) {
  const [v, setV] = useState("");
  const [f, setF] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [note, setNote] = useState<string>();
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const uploading = drafts.some((d) => !d.image && !d.error);
  const ready = drafts.flatMap((d) => (d.image ? [d.image] : []));
  const failed = drafts.find((d) => d.error)?.error;

  const attach = (files: File[]) => {
    if (!upload) return;
    const images = files.filter((x) => x.type.startsWith("image/"));
    const room = Math.max(0, maxImages - drafts.length);
    setNote(images.length > room ? `Up to ${maxImages} images per message.` : images.length < files.length ? "Only images can be attached." : undefined);
    for (const file of images.slice(0, room)) {
      const key = crypto.randomUUID();
      setDrafts((ds) => [...ds, { key, preview: URL.createObjectURL(file) }]);
      upload(file).then(
        (image) => setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, image } : d))),
        (e: unknown) => setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, error: e instanceof Error ? e.message : "Upload failed." } : d))),
      );
    }
  };
  const remove = (key: string) => {
    setDrafts((ds) => ds.filter((d) => {
      if (d.key === key) URL.revokeObjectURL(d.preview);
      return d.key !== key;
    }));
    setNote(undefined);
  };

  const send = (t?: string) => {
    const s = (t ?? v).trim();
    if ((!s && !ready.length) || disabled || uploading) return;
    const sent = ready;
    setV("");
    drafts.forEach((d) => URL.revokeObjectURL(d.preview));
    setDrafts([]);
    setNote(undefined);
    Promise.resolve(onSend(s, sent)).then((ok) => {
      if (ok !== false) return;
      setV((cur) => cur || s);
      setDrafts((cur) => (cur.length ? cur : sent.map((image) => ({ key: image.id, preview: image.url, image }))));
    });
  };

  const paste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.files].filter((x) => x.type.startsWith("image/"));
    if (!upload || !files.length) return;
    e.preventDefault();
    attach(files);
  };
  const dragging = (e: DragEvent) => upload && e.dataTransfer.types.includes("Files");
  const drop = (e: DragEvent) => {
    if (!dragging(e)) return;
    e.preventDefault();
    setOver(false);
    attach([...e.dataTransfer.files]);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {suggestions.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {suggestions.map((s) => <Chip key={s} size="sm" disabled={disabled || uploading} onClick={() => send(s)}>{s}</Chip>)}
        </div>
      )}
      <div onDragOver={(e) => { if (dragging(e)) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={drop}
        style={{ display: "flex", flexDirection: "column", gap: 8, padding: 8, paddingLeft: upload ? 8 : 18, background: over ? "var(--accent-soft)" : "var(--surface-card)", borderRadius: 24,
          border: "1px solid " + (f || over ? "var(--accent)" : "var(--border-strong)"), boxShadow: f ? "var(--shadow-focus)" : "var(--shadow-2)", transition: "all var(--dur-fast)" }}>
        {drafts.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "4px 4px 0" }}>
            {drafts.map((d) => <DraftThumb key={d.key} draft={d} onRemove={() => remove(d.key)} />)}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
          {upload && (
            <>
              <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => { attach([...(e.target.files ?? [])]); e.target.value = ""; }} />
              <IconButton icon="image-plus" label="Attach images" disabled={disabled || drafts.length >= maxImages} onClick={() => picker.current?.click()} />
            </>
          )}
          <textarea rows={1} value={v} placeholder={placeholder} aria-label={placeholder} maxLength={2000} onChange={(e) => setV(e.target.value)} onFocus={() => setF(true)} onBlur={() => setF(false)}
            onPaste={paste}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
            style={{ flex: 1, border: "none", outline: "none", resize: "none", background: "transparent", font: "var(--type-body)", color: "var(--text-primary)", padding: "9px 0", maxHeight: 140, fieldSizing: "content" } as CSSProperties} />
          <IconButton icon="arrow-up" label={uploading ? "Uploading images…" : "Send"} variant="primary" disabled={(!v.trim() && !ready.length) || disabled || uploading} onClick={() => send()} />
        </div>
      </div>
      {(note || failed) && <span style={{ font: "var(--type-caption)", color: failed && !note ? "var(--danger)" : "var(--text-tertiary)", paddingLeft: 18 }}>{note || `${failed} That one won't be sent.`}</span>}
    </div>
  );
}

function DraftThumb({ draft: d, onRemove }: { draft: Draft; onRemove: () => void }) {
  const busy = !d.image && !d.error;
  return (
    <div title={d.error} style={{ position: "relative", width: 64, height: 64, flexShrink: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
      <img src={d.preview} alt="" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 14, display: "block", opacity: busy || d.error ? 0.45 : 1,
        border: "1px solid " + (d.error ? "var(--danger)" : "var(--border-subtle)") }} />
      {busy && <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><TypingDots /></span>}
      {d.error && <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="circle-alert" size={20} color="var(--danger)" /></span>}
      <button type="button" aria-label={d.error ? `Remove image: ${d.error}` : "Remove image"} onClick={onRemove}
        style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 999, border: "1px solid var(--border-strong)", background: "var(--surface-card)", color: "var(--text-secondary)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 0, cursor: "pointer", boxShadow: "var(--shadow-1)" }}>
        <Icon name="x" size={12} />
      </button>
    </div>
  );
}
