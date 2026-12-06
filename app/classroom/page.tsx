import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { resumePath } from "@/lib/client/resume-path";
import { preloadLearner } from "@/lib/server/ssr-preload";
import { ClassroomResumeClient } from "./classroom-resume-client";

export const dynamic = "force-dynamic";

export default async function Page() {
  const learner = await preloadLearner(await cookies());
  if (learner) redirect(resumePath(learner.progress));

  return <ClassroomResumeClient />;
}
