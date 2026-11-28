import type { ReactNode } from "react";
import { Icon } from "@/components/ds/Icon";

/** A card's title with its icon in an accent square, as on the project page. */
export function CardHeading({ icon, children, aside }: { icon: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={{ width: 32, height: 32, borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={17} />
      </span>
      <span style={{ font: "var(--type-title)", flex: 1 }}>{children}</span>
      {aside}
    </div>
  );
}
