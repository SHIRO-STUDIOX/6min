import { cookies } from "next/headers";
import { Mistakes } from "@/components/templates/mistakes";
import { preloadLearner } from "@/lib/server/ssr-preload";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [query, cookieStore] = await Promise.all([searchParams, cookies()]);
  const initialModel = await preloadLearner(cookieStore);
  return (
    <Mistakes
      initialModel={initialModel}
      returnTo={typeof query.returnTo === "string" ? query.returnTo : undefined}
    />
  );
}
