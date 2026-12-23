import type { Metadata } from "next";

import { LofiShell } from "@/components/lofi/lofi-shell";

export const metadata: Metadata = {
  description:
    "وایرفریم لو-فای محور افقی ۶۰ کارت ویدیو و چت تمرینی لوپی (کاملاً ایزوله و بدون اتصال به بک‌اند).",
  title: "وایرفریم شیش · Lo-Fi",
};

export default function LofiPage() {
  return <LofiShell />;
}
