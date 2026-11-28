"use client";

import { useId, useState, type ReactNode } from "react";
import { Tabs } from "@/components/ds/Tabs";

/**
 * Line tabs over their panels. Every panel stays mounted and the others are
 * only hidden, so one that polls (AutoRefresh) keeps going while you read
 * another, and switching back loses nothing.
 */
export function TabPanels({ tabs }: { tabs: { value: string; label: string; content: ReactNode }[] }) {
  const [tab, setTab] = useState(tabs[0].value);
  const base = useId();
  const ids = (value: string) => ({ tab: `${base}-tab-${value}`, panel: `${base}-panel-${value}` });
  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <Tabs variant="line" items={tabs} value={tab} onChange={setTab} ids={ids} />
      </div>
      {tabs.map((t) => (
        <div key={t.value} id={ids(t.value).panel} role="tabpanel" aria-labelledby={ids(t.value).tab} hidden={t.value !== tab}>
          {t.content}
        </div>
      ))}
    </>
  );
}
