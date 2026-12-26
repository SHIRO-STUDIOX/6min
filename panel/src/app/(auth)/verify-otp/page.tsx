"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IconArrowRight, IconShieldLock } from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatShishError, requestOtp, verifyOtp } from "@/lib/shish-api";

const LENGTH = 4;

type StoredChallenge = {
  challengeId: string;
  phone?: string;
  resendAfter?: number;
};

export default function VerifyOtpPage() {
  const router = useRouter();
  const [digits, setDigits] = React.useState<string[]>(Array(LENGTH).fill(""));
  const [challenge, setChallenge] = React.useState<StoredChallenge | null>(null);
  const [cooldown, setCooldown] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);
  const inputs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const params = new URLSearchParams(window.location.search);
      const queryId = params.get("challengeId");

      try {
        const raw = sessionStorage.getItem("shish_otp_challenge");
        if (raw) {
          const parsed = JSON.parse(raw) as StoredChallenge;
          if (!queryId || parsed.challengeId === queryId) {
            setChallenge(parsed);
            setCooldown(parsed.resendAfter ?? 60);
            return;
          }
        }
      } catch {
        // ignore storage errors
      }

      if (queryId) {
        setChallenge({ challengeId: queryId });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const code = digits.join("");
  const complete = code.length === LENGTH;

  function setAt(i: number, value: string) {
    setDigits((prev) => {
      const next = [...prev];
      next[i] = value;
      return next;
    });
  }

  function handleChange(i: number, raw: string) {
    const value = raw.replace(/\D/g, "");
    if (!value) {
      setAt(i, "");
      return;
    }
    if (value.length > 1) {
      const chars = value.slice(0, LENGTH - i).split("");
      setDigits((prev) => {
        const next = [...prev];
        chars.forEach((c, k) => (next[i + k] = c));
        return next;
      });
      const last = Math.min(i + chars.length, LENGTH - 1);
      inputs.current[last]?.focus();
      return;
    }
    setAt(i, value);
    if (i < LENGTH - 1) inputs.current[i + 1]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && i > 0) inputs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < LENGTH - 1) inputs.current[i + 1]?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge?.challengeId) {
      toast.error("شناسه کد تأیید یافت نشد. لطفاً دوباره شماره خود را وارد کنید.");
      router.push("/login");
      return;
    }

    setSubmitting(true);
    try {
      const result = await verifyOtp({
        challengeId: challenge.challengeId,
        code,
      });

      if (!result.authenticated) {
        toast.error("کد تأیید نامعتبر است.");
        return;
      }

      sessionStorage.removeItem("shish_otp_challenge");
      toast.success("احراز هویت با موفقیت انجام شد.");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(formatShishError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (!challenge?.phone || cooldown > 0) return;

    try {
      const result = await requestOtp({
        phone: challenge.phone,
        purpose: "login",
      });
      const updated = {
        challengeId: result.challengeId,
        phone: challenge.phone,
        resendAfter: result.resendAfter,
      };
      setChallenge(updated);
      setCooldown(result.resendAfter ?? 60);
      setDigits(Array(LENGTH).fill(""));
      sessionStorage.setItem("shish_otp_challenge", JSON.stringify(updated));
      inputs.current[0]?.focus();
      toast.success("کد جدید ارسال شد.");
    } catch (error) {
      toast.error(formatShishError(error));
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="mb-3 flex size-11 items-center justify-center rounded-xl border bg-card">
          <IconShieldLock className="size-5" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">تأیید کد یک‌بارمصرف</h1>
        <p className="text-sm text-muted-foreground">
          کد ۴ رقمی ارسال‌شده{" "}
          {challenge?.phone ? (
            <>
              به شماره{" "}
              <span className="font-medium text-foreground" dir="ltr">
                {challenge.phone}
              </span>
            </>
          ) : (
            "به شماره موبایل شما"
          )}{" "}
          را وارد کنید.
        </p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div dir="ltr" className="flex justify-center gap-3">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={LENGTH}
              value={d}
              disabled={submitting}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onFocus={(e) => e.target.select()}
              className={cn(
                "size-12 rounded-lg border bg-background text-center text-lg! font-semibold tabular-nums shadow-sm outline-none transition-colors",
                "focus:border-ring focus:ring-2 focus:ring-ring/40",
                d && "border-foreground/30",
              )}
            />
          ))}
        </div>

        <Button type="submit" className="w-full" disabled={!complete || submitting}>
          {submitting ? "در حال بررسی..." : "تأیید و ورود"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        کد را دریافت نکردید؟{" "}
        <button
          type="button"
          disabled={cooldown > 0 || !challenge?.phone}
          className="font-medium text-foreground hover:underline disabled:opacity-50"
          onClick={handleResend}
        >
          {cooldown > 0 ? `ارسال مجدد (${cooldown} ثانیه)` : "ارسال مجدد کد"}
        </button>
      </p>

      <Link
        href="/login"
        className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <IconArrowRight className="size-4" /> بازگشت به صفحه ورود
      </Link>
    </div>
  );
}
