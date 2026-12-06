"use client";
import { safeReturn as validatedReturn } from "@/lib/domain/navigation";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  InputGroup,
  InputOTP,
  Label,
  REGEXP_ONLY_DIGITS,
  Spinner,
  TextField,
} from "@heroui/react";
import { PhoneLogin, toEnglishDigits } from "./phone-login";
import { api } from "@/lib/client/api";
import { errorMessage } from "@/lib/client/messages";
import {
  acknowledgeGuestImport,
  guestBatch,
  pendingGuestBatch,
} from "@/lib/client/guest-store";

type Preview = {
  guestId: string | null;
  attemptCount: number;
  watchCount: number;
  canAutoImport: boolean;
  requiresConsent: boolean;
};
const safeReturn = (path: string) => validatedReturn(path, "/");

export function AuthPanel({
  preview = false,
  returnTo = "/",
}: {
  preview?: boolean;
  returnTo?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"otp" | "password" | "recover">("otp");
  const [challenge, setChallenge] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetting, setResetting] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [consent, setConsent] = useState<Preview | null>(null);
  const grant = useRef<string | null>(null);
  const otpContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!challenge) return;
    otpContainerRef.current
      ?.querySelector<HTMLInputElement>("input")
      ?.focus({ preventScroll: true });
  }, [challenge]);
  const work = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(error instanceof Error ? error.message : "REQUEST_FAILED");
    } finally {
      setBusy(false);
    }
  };
  const leave = () => router.replace(safeReturn(returnTo));
  const transfer = async (state: Preview, affirmative: boolean) => {
    if (!state.guestId) {
      leave();
      return;
    }
    const batch = await pendingGuestBatch(state.guestId);
    const result = await api<{ acknowledged: boolean }>(
      "/guest/import",
      "POST",
      {
        guestBatchId: batch.batchId,
        mergeConsent: affirmative,
        drafts: batch.drafts,
      },
    );
    await acknowledgeGuestImport(
      state.guestId,
      batch.batchId,
      result.acknowledged,
    );
    leave();
  };
  const afterLogin = async () => {
    setAuthenticated(true);
    const state = await api<Preview>("/guest/import");
    if (!state.guestId) {
      leave();
      return;
    }
    const batch = await guestBatch(state.guestId);
    if (
      state.attemptCount === 0 &&
      state.watchCount === 0 &&
      (batch.drafts.length === 0 || batch.imported)
    ) {
      leave();
      return;
    }
    if (state.canAutoImport) await transfer(state, false);
    else setConsent(state);
  };

  return (
    <div className="w-full max-w-xs flex flex-col items-center gap-4">
        {consent ? (
          <div className="w-full flex flex-col gap-3">
            <p className="text-sm text-foreground leading-relaxed">
              ادغام پیشرفت مهمان با حساب؟ {consent.attemptCount} تلاش ثبت‌شده؛
              سابقه حساب و داده مهمان حفظ می‌شوند.
            </p>
            <Button
              isDisabled={busy}
              onPress={() => void work(() => transfer(consent, true))}
            >
              بله، ادغام پیشرفت مهمان
            </Button>
            <Button variant="secondary" onPress={leave}>
              خیر، ادامه بدون ادغام
            </Button>
          </div>
        ) : authenticated ? (
          <div className="w-full flex flex-col gap-3">
            <p className="text-sm text-foreground leading-relaxed">
              ورود انجام شد؛ انتقال داده مهمان هنوز تکمیل نشده است.
            </p>
            <Button isDisabled={busy} onPress={() => void work(afterLogin)}>
              تلاش دوباره برای انتقال
            </Button>
            <Button variant="secondary" isDisabled={busy} onPress={leave}>
              ادامه بدون انتقال فعلی
            </Button>
          </div>
        ) : resetting ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const password = String(
                new FormData(form).get("newPassword") ?? "",
              );
              form.reset();
              void work(async () => {
                const recovered = await api<{ authenticated: boolean }>(
                  "/auth/password/recover",
                  "POST",
                  {
                    recoveryGrant: grant.current,
                    newPassword: password,
                  },
                );
                grant.current = null;
                if (recovered.authenticated) await afterLogin();
                else {
                  setResetting(false);
                  setChallenge("");
                  setMode("otp");
                  setError("AUTHENTICATION_REQUIRED");
                }
              });
            }}
            className="w-full flex flex-col gap-3"
          >
            <TextField
              name="newPassword"
              type="password"
              isRequired
              minLength={12}
            >
              <Label className="text-sm font-medium text-foreground">
                رمز جدید (حداقل ۱۲ نویسه)
              </Label>
              <InputGroup>
                <InputGroup.Input autoComplete="new-password" />
              </InputGroup>
            </TextField>
            <Button type="submit" isDisabled={busy}>
              ثبت رمز جدید
            </Button>
          </form>
        ) : challenge ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (preview || code.length < 4) return;
              void work(async () => {
                const result = await api<{ recoveryGrant: string | null }>(
                  "/auth/otp/verify",
                  "POST",
                  { challengeId: challenge, code },
                );
                setCode("");
                if (result.recoveryGrant) {
                  grant.current = result.recoveryGrant;
                  setResetting(true);
                } else await afterLogin();
              });
            }}
            className="w-full flex flex-col items-center gap-6"
          >
            <div className="flex flex-col items-center gap-1.5 text-center">
              <h1 className="text-xl font-semibold text-foreground">
                میخوام ثبت نامت کنم :)
              </h1>
              <p className="text-sm text-muted leading-relaxed">
                کد 4 رقمی رو فرستادم روی شماره ات، واردش کن
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 w-full">
              <Label htmlFor="otp-input" className="sr-only">
                کد تأیید
              </Label>
              <div ref={otpContainerRef} dir="ltr" className="flex justify-center w-full">
                <InputOTP
                  id="otp-input"
                  maxLength={4}
                  value={code}
                  onChange={setCode}
                  pattern={REGEXP_ONLY_DIGITS}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  isDisabled={busy}
                  isInvalid={Boolean(error)}
                  pasteTransformer={toEnglishDigits}
                  variant="secondary"
                  className="font-tabular w-fit mx-auto justify-center"
                >
                  <InputOTP.Group>
                    <InputOTP.Slot index={0} />
                    <InputOTP.Slot index={1} />
                    <InputOTP.Slot index={2} />
                    <InputOTP.Slot index={3} />
                  </InputOTP.Group>
                </InputOTP>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                isPending={busy}
                isDisabled={code.length < 4}
              >
                {({ isPending }) => (
                  <>
                    {isPending && <Spinner size="sm" color="current" />}
                    <span>{isPending ? "در حال بررسی..." : "تأیید کد"}</span>
                  </>
                )}
              </Button>
              <Button
                variant="secondary"
                fullWidth
                isDisabled={busy}
                onPress={() => {
                  setChallenge("");
                  setCode("");
                  setError("");
                }}
              >
                بازگشت به شماره موبایل
              </Button>
            </div>
          </form>
        ) : mode === "password" ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const data = new FormData(form);
              const phone = String(data.get("phone") ?? "");
              const password = String(data.get("password") ?? "");
              form.reset();
              if (preview) return;
              void work(async () => {
                await api("/auth/password/login", "POST", { phone, password });
                await afterLogin();
              });
            }}
            className="w-full flex flex-col gap-3"
          >
            <TextField name="phone" isRequired>
              <Label className="text-sm font-medium text-foreground">
                شماره موبایل
              </Label>
              <InputGroup>
                <InputGroup.Input autoComplete="tel" dir="ltr" />
              </InputGroup>
            </TextField>
            <TextField name="password" type="password" isRequired>
              <Label className="text-sm font-medium text-foreground">
                رمز عبور
              </Label>
              <InputGroup>
                <InputGroup.Input autoComplete="current-password" />
              </InputGroup>
            </TextField>
            <Button type="submit" isDisabled={busy}>
              ورود با رمز
            </Button>
          </form>
        ) : (
          <PhoneLogin
            key={mode}
            title={mode === "recover" ? "بازیابی رمز" : "خوش برگشتی !"}
            isLoading={busy}
            showTerms={false}
            onSubmit={(phone) => {
              if (preview) return;
              void work(async () => {
                const result = await api<{ challengeId: string }>(
                  "/auth/otp/request",
                  "POST",
                  { phone, purpose: mode === "recover" ? "recover" : "login" },
                );
                setChallenge(result.challengeId);
              });
            }}
          />
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-danger text-center">
            {errorMessage(error)}
          </p>
        )}
    </div>
  );
}
