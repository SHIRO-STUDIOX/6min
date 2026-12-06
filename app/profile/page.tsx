import { cookies } from "next/headers";
import { Profile } from "@/components/templates/profile";
import { preloadLearner } from "@/lib/server/ssr-preload";

export const dynamic = "force-dynamic";

export default async function Page() {
  const initialModel = await preloadLearner(await cookies());

  return <Profile initialModel={initialModel} />;
}
