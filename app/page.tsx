import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import * as data from "@/lib/data";

export default function Home() {
  return (
    <Suspense>
      <ToLatestProject />
    </Suspense>
  );
}

async function ToLatestProject(): Promise<null> {
  await connection();
  const [latest] = await data.listProjects();
  redirect(latest ? `/projects/${latest.id}` : "/projects/new");
}
