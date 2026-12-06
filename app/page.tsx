import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Entry } from "@/components/templates/entry";
import { preloadEntryState } from "@/lib/server/ssr-preload";

export const dynamic = "force-dynamic";

export default async function Page() {
  const { redirectPath, skipInitialFetch } = await preloadEntryState(
    await cookies(),
  );
  if (redirectPath) redirect(redirectPath);

  return <Entry skipInitialFetch={skipInitialFetch} />;
}
