import { notFound } from "next/navigation";

import SandboxStudioClient from "./sandbox-studio-client";

export const dynamic = "force-dynamic";

export default function SandboxStudioPage() {
  if (process.env.SHISH_ENV === "production") notFound();

  return <SandboxStudioClient />;
}
