"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions";
import { Button } from "@/components/ds/Button";
import { Card } from "@/components/ds/Card";
import { Chip } from "@/components/ds/Chip";
import { Input, Select, Textarea } from "@/components/ds/fields";
import { STAGES } from "@/lib/stages";
import { LogoField, type PickedLogo } from "./LogoPicker";

export const FOCUS_OPTIONS = ["Pain points", "Pricing", "Concept", "Messaging", "Features"];

export interface ProjectFormValues {
  name: string;
  business_idea: string;
  region: string;
  development_stage: string;
  test_focus: string[];
}

export function ProjectForm({ action, initial, submitLabel, withLogo, wide }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  initial?: ProjectFormValues;
  submitLabel: string;
  /** Show the optional logo upload (new projects; existing ones change it on their page). */
  withLogo?: boolean;
  /** Spread the fields over two columns when there's room, for a form that spans the page. */
  wide?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [logo, setLogo] = useState<PickedLogo>();
  // After a rejected submit, remount the fields seeded with what was typed.
  return <Fields key={state.values ? JSON.stringify(state.values) : "initial"} state={state} formAction={formAction} pending={pending} values={state.values ?? initial} submitLabel={submitLabel}
    logo={withLogo ? { value: logo, onChange: setLogo } : undefined} wide={wide} />;
}

function Fields({ state, formAction, pending, values: initial, submitLabel, logo, wide }: {
  state: FormState;
  formAction: (form: FormData) => void;
  pending: boolean;
  values?: ProjectFormValues;
  submitLabel: string;
  logo?: { value?: PickedLogo; onChange: (v: PickedLogo | undefined) => void };
  wide?: boolean;
}) {
  const [focus, setFocus] = useState<string[]>(initial?.test_focus ?? ["Pain points", "Pricing"]);
  const toggle = (f: string) => setFocus((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));
  const name = <Input label="Project name" name="name" defaultValue={initial?.name} placeholder="e.g. Fernway" maxLength={80} error={state.fields?.name} disabled={pending} />;
  const idea = (
    <Textarea label="Business idea" name="business_idea" rows={6} maxLength={600} defaultValue={initial?.business_idea} error={state.fields?.business_idea} disabled={pending}
      placeholder="Who it's for, what it does, and how it makes money. Two or three sentences is plenty." />
  );
  const where = (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)", gap: 12 }}>
      <Input label="Region" name="region" defaultValue={initial?.region ?? "United States"} hint="A country or a city" error={state.fields?.region} disabled={pending} />
      <Select label="Stage" name="development_stage" options={STAGES} defaultValue={initial?.development_stage ?? "idea"} disabled={pending} />
    </div>
  );
  const focusPicker = (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ font: "var(--type-label)" }}>What do you want to test first?</span>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {FOCUS_OPTIONS.map((c) => (
          <Chip key={c} size="sm" selected={focus.includes(c)} disabled={pending} onClick={() => toggle(c)}>{c}</Chip>
        ))}
      </div>
      {focus.map((f) => <input key={f} type="hidden" name="test_focus" value={f} />)}
    </div>
  );
  const error = state.error && <p role="alert" style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--danger)" }}>{state.error}</p>;
  const submit = <Button type="submit" icon="sparkles" disabled={pending}>{pending ? "Reading your idea…" : submitLabel}</Button>;
  const column = { display: "flex", flexDirection: "column", gap: 18, minWidth: 0 } as const;
  return (
    <form action={formAction}>
      {wide ? (
        // What it is on the left; where, and what to test, on the right. One column when narrow.
        <Card padding={24} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: "18px 28px" }}>
          <div style={column}>
            {logo && <LogoField {...logo} error={state.fields?.logo} disabled={pending} />}
            {name}
            {idea}
          </div>
          <div style={column}>
            {where}
            {focusPicker}
            <div style={{ ...column, gap: 10, marginTop: "auto" }}>{error}{submit}</div>
          </div>
        </Card>
      ) : (
        <Card padding={24} style={column}>
          {logo && <LogoField {...logo} error={state.fields?.logo} disabled={pending} />}
          {name}
          {idea}
          {where}
          {focusPicker}
          {error}
          {submit}
        </Card>
      )}
    </form>
  );
}
