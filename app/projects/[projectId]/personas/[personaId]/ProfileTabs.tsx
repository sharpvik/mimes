"use client";

import { useState, type ReactNode } from "react";
import { Tabs } from "@/components/ds/Tabs";

export function ProfileTabs({ tabs }: { tabs: { value: string; label: string; content: ReactNode }[] }) {
  const [tab, setTab] = useState(tabs[0].value);
  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <Tabs variant="line" items={tabs} value={tab} onChange={setTab} />
      </div>
      {tabs.find((t) => t.value === tab)?.content}
    </>
  );
}
