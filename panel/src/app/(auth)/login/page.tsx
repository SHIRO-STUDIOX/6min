"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IconKey, IconDeviceMobile } from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatShishError,
  loginWithPassword,
  requestOtp,
} from "@/lib/shish-api";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) {
      toast.error("شماره موبایل را وارد کنید.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await requestOtp({
        phone: phone.trim(),
        purpose: "login",
      });

      sessionStorage.setItem(
        "shish_otp_challenge",
        JSON.stringify({
          challengeId: result.challengeId,
          phone: phone.trim(),
          resendAfter: result.resendAfter,
          mode: result.mode,
        }),
      );

      toast.success("کد تأیید ارسال شد", {
        description:
          result.mode === "mock"
            ? "در حالت آزمایشی می‌توانید از کد آزمایشی سرور استفاده کنید."
            : "کد ۴ رقمی به شماره شما ارسال شد.",
      });
      router.push(`/verify-otp?challengeId=${encodeURIComponent(result.challengeId)}`);
    } catch (error) {
      toast.error(formatShishError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim() || !password) {
      toast.error("شماره موبایل و رمز عبور را وارد کنید.");
      return;
    }

    setSubmitting(true);
    try {
      await loginWithPassword({
        phone: phone.trim(),
        password,
      });
      toast.success("ورود با موفقیت انجام شد.");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(formatShishError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">ورود به پنل مدیریت</h1>
        <p className="text-sm text-muted-foreground">
          برای اتصال به بک‌اند شیش با شماره موبایل خود وارد شوید.
        </p>
      </div>

      <Tabs defaultValue="otp" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="otp" className="gap-1.5">
            <IconDeviceMobile className="size-4" /> کد یک‌بارمصرف
          </TabsTrigger>
          <TabsTrigger value="password" className="gap-1.5">
            <IconKey className="size-4" /> رمز عبور
          </TabsTrigger>
        </TabsList>

        <TabsContent value="otp">
          <form className="space-y-4" onSubmit={handleOtpSubmit}>
            <div className="space-y-2">
              <Label htmlFor="otp-phone">شماره موبایل</Label>
              <Input
                id="otp-phone"
                type="tel"
                dir="ltr"
                autoComplete="tel"
                placeholder="09123456789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={submitting}
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "در حال ارسال کد..." : "دریافت کد تأیید"}
            </Button>
          </form>
        </TabsContent>

        <TabsContent value="password">
          <form className="space-y-4" onSubmit={handlePasswordSubmit}>
            <div className="space-y-2">
              <Label htmlFor="pw-phone">شماره موبایل</Label>
              <Input
                id="pw-phone"
                type="tel"
                dir="ltr"
                autoComplete="tel"
                placeholder="09123456789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">رمز عبور</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  فراموشی رمز عبور؟
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "در حال ورود..." : "ورود به پنل"}
            </Button>
          </form>
        </TabsContent>
      </Tabs>

      <div className="relative text-center text-xs text-muted-foreground">
        <span className="relative z-10 bg-background px-2">یا</span>
        <span className="absolute inset-y-1/2 start-0 h-px w-full bg-border" />
      </div>

      <Button asChild variant="outline" className="w-full">
        <Link href="/dashboard">ورود مستقیم به پیش‌نمایش پنل (حالت ماک)</Link>
      </Button>
    </div>
  );
}
