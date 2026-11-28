import type { Metadata } from "next";
import { PageHeader } from "@/components/app/PageHeader";
import { ProjectForm } from "@/components/app/ProjectForm";
import { Shell } from "@/components/app/Shell";
import { createProjectAction } from "@/app/actions";

export const metadata: Metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <Shell>
      <PageHeader eyebrow="New project" title="What are you building?" sub="Describe the idea in a few sentences. We'll sum it up, then find the customer segments worth talking to." />
      <div style={{ maxWidth: 560 }}>
        <ProjectForm withLogo action={createProjectAction} submitLabel="Analyze idea" />
      </div>
    </Shell>
  );
}
