"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconBook2,
  IconCalendar,
  IconCheck,
  IconLogin,
  IconRefresh,
  IconUser,
} from "@tabler/icons-react";

import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { currentUser } from "@/data";
import {
  fetchCurrentUser,
  fetchMyProgress,
  formatShishError,
  updateCurrentUser,
  type ShishProgress,
  type ShishUserProfile,
} from "@/lib/shish-api";

export default function ProfilePage() {
  const [profile, setProfile] = React.useState<ShishUserProfile | null>(null);
  const [progress, setProgress] = React.useState<ShishProgress | null>(null);
  const [displayName, setDisplayName] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    const [meRes, progRes] = await Promise.allSettled([
      fetchCurrentUser(),
      fetchMyProgress(),
    ]);

    if (meRes.status === "fulfilled") {
      setProfile(meRes.value);
      setDisplayName(meRes.value.displayName ?? "");
    } else {
      setProfile(null);
    }

    if (progRes.status === "fulfilled") {
      setProgress(progRes.value);
    } else {
      setProgress(null);
    }

    setLoading(false);
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error("نام نمایشی را وارد کنید.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateCurrentUser(displayName.trim());
      setProfile(updated);
      toast.success("پروفایل در سرور 6min ذخیره شد.");
    } catch (error) {
      toast.error(formatShishError(error));
    } finally {
      setSaving(false);
    }
  }

  const nameToShow = profile?.displayName?.trim() || currentUser.name;

  return (
    <div className="space-y-6">
      <PageHeader
        title="پروفایل کاربری شیش"
        description="مشاهده و ویرایش اطلاعات حساب متصل به بک‌اند 6min و خلاصه پیشرفت یادگیری."
      >
        <Button variant="outline" disabled={loading} onClick={() => void load()}>
          <IconRefresh className={loading ? "size-4 animate-spin" : "size-4"} />
          به‌روزرسانی
        </Button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
              <Avatar className="size-16 rounded-full">
                <AvatarImage src={currentUser.avatar} alt={nameToShow} />
                <AvatarFallback className="text-lg">
                  {nameToShow.slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1 text-center sm:text-start">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <CardTitle>{nameToShow}</CardTitle>
                  <Badge variant={profile ? "default" : "outline"}>
                    {profile ? `حساب ${profile.authMode}` : "وارد نشده"}
                  </Badge>
                </div>
                <CardDescription dir="ltr">
                  {profile ? `ID: ${profile.id}` : "بدون نشست فعال در سرور 6min"}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {profile ? (
              <form className="space-y-4" onSubmit={handleSave}>
                <div className="space-y-2">
                  <Label htmlFor="display-name">نام نمایشی</Label>
                  <Input
                    id="display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="نام و نام خانوادگی"
                    disabled={saving}
                  />
                </div>
                <Button type="submit" disabled={saving}>
                  <IconCheck className="size-4" />
                  {saving ? "در حال ذخیره..." : "ذخیره در بک‌اند 6min"}
                </Button>
              </form>
            ) : (
              <div className="space-y-3 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                <p>
                  برای مشاهده و ویرایش پروفایل واقعی در بک‌اند `6min` ابتدا با شماره موبایل و کد OTP وارد شوید.
                </p>
                <Button asChild size="sm">
                  <Link href="/login">
                    <IconLogin className="size-4" /> ورود به حساب شیش
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">خلاصه پیشرفت در 6min</CardTitle>
            <CardDescription>
              داده‌های{" "}
              <code dir="ltr" className="font-mono">
                GET /api/v1/me/progress
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <IconBook2 className="size-4" /> درس جاری
              </span>
              <span dir="ltr" className="font-mono font-medium">
                {progress?.currentLesson ?? "—"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <IconCalendar className="size-4" /> روزهای فعالیت
              </span>
              <span className="font-medium tabular-nums">
                {progress ? `${progress.activityDays.length} روز` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <IconUser className="size-4" /> نیازمند مرور
              </span>
              <span className="font-medium tabular-nums">
                {progress ? `${progress.needsReview.length} درس` : "—"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
