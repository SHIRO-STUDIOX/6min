import { notFound } from "next/navigation";

import SandboxPreviewClient from "./sandbox-preview-client";

export const dynamic = "force-dynamic";

export default function SandboxPreviewPage() {
  if (process.env.SHISH_ENV === "production") notFound();

  return <SandboxPreviewClient />;
}
