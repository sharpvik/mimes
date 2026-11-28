import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import * as data from "@/lib/data";
import { logoUrl } from "@/lib/logos";
import { personaView } from "@/lib/persona";
import { stageLabel } from "@/lib/stages";
import { SidebarView } from "./SidebarView";

/** Sidebar plus content column. `projectId` may be a promise (route params). */
export function Shell({ projectId, children }: { projectId?: Promise<string>; children: ReactNode }) {
  return (
    <div className="shell">
      <Suspense fallback={<aside className="sidebar" />}>
        <Sidebar projectId={projectId} />
      </Suspense>
      <main className="shell-main">
        <div className="shell-content">{children}</div>
      </main>
    </div>
  );
}

async function Sidebar({ projectId }: { projectId?: Promise<string> }) {
  await connection();
  const id = projectId ? await projectId : undefined;
  const [projects, personas, recent, openPoints] = await Promise.all([
    data.listProjects(),
    id ? data.listPersonas(id) : [],
    id ? data.recentInterviews(id, 3) : [],
    id ? data.countOpenActionPoints(id) : 0,
  ]);
  const project = projects.find((p) => p.id === id);
  const byId = new Map(personas.map((p) => [p.id, personaView(p)]));
  return (
    <SidebarView
      projects={projects.map((p) => ({ id: p.id, name: p.name, logo: logoUrl(p), meta: stageLabel(p.development_stage) + " · " + p.region }))}
      current={project && { id: project.id, name: project.name, logo: logoUrl(project), meta: stageLabel(project.development_stage) + " · " + project.region }}
      actionCount={openPoints}
      panelCount={project?.panel_persona_ids.filter((x) => byId.has(x)).length ?? 0}
      recent={recent.flatMap((r) => {
        const p = byId.get(r.persona_id);
        return p ? [{ id: p.id, name: p.name, src: p.portraitUrl }] : [];
      })}
    />
  );
}
