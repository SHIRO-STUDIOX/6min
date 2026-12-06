import { cookies } from "next/headers";
import { Classroom } from "@/components/templates/classroom";
import { preloadClassroomState } from "@/lib/server/ssr-preload";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ stage?: string }>;
}) {
  const [{ id }, query, cookieStore] = await Promise.all([
    params,
    searchParams,
    cookies(),
  ]);
  const { initialLearner, initialLesson } = await preloadClassroomState(
    id,
    cookieStore,
  );
  return (
    <Classroom
      key={id}
      lessonId={id}
      initialStageId={typeof query.stage === "string" ? query.stage : undefined}
      initialLearner={initialLearner}
      initialLesson={initialLesson}
    />
  );
}
