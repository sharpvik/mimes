import type { CSSProperties, ReactNode } from "react";

/** Something a real person wrote online, set off by a rule, with a line under it saying what it is and where it's from. */
export function QuoteBlock({ children, caption, small }: { children: ReactNode; caption?: ReactNode; small?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, paddingLeft: 12, borderLeft: "2px solid var(--border-strong)" }}>
      <span style={{ font: small ? "400 13px/19px var(--font-sans)" : "400 14px/20px var(--font-sans)", color: small ? "var(--text-secondary)" : undefined, textWrap: "pretty" }}>&ldquo;{children}&rdquo;</span>
      {caption && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{caption}</span>}
    </div>
  );
}

/** A link out to the page a quote was found on. Never followed by crawlers, never handed our window. */
export function SourceLink({ href, children, style }: { href: string; children: ReactNode; style?: CSSProperties }) {
  return <a href={href} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "inherit", ...style }}>{children}</a>;
}
