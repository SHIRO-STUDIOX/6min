import { cookies } from "next/headers";
import { MyPath } from "@/components/templates/my-path";
import { preloadLearner } from "@/lib/server/ssr-preload";

export const dynamic = "force-dynamic";

export default async function Page() {
  const initialModel = await preloadLearner(await cookies());

  return <MyPath initialModel={initialModel} />;
}
