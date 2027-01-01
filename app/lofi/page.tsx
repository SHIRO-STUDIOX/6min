import type { Metadata } from "next";

import { LofiShell } from "@/components/lofi/lofi-shell";

export const metadata: Metadata = {
  description:
    "تجربهٔ یادگیری آلمانی با کلوخ روی سطوح جابه‌جاشونده، ویدیو و چت هدایت‌شده.",
  title: "شیش · کلوخ",
};

export default function LofiPage() {
  return <LofiShell />;
}
