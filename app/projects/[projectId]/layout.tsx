import { Shell } from "@/components/app/Shell";

export default function ProjectLayout({ children, params }: LayoutProps<"/projects/[projectId]">) {
  return <Shell projectId={params.then((p) => p.projectId)}>{children}</Shell>;
}
