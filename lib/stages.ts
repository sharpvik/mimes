export const STAGES = [
  { value: "idea", label: "Idea" },
  { value: "mvp", label: "MVP" },
  { value: "launched", label: "Launched" },
];

export const stageLabel = (v: string) => STAGES.find((s) => s.value === v)?.label ?? v;
