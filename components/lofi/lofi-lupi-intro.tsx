"use client";

import { Input } from "@heroui/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import type { KloochState } from "./klooch-clips";
import { KloochMascot } from "./klooch-mascot";
import { CapsuleButton } from "@/components/atoms/capsule-button";
import {
  LiquidSplitSelect,
  type LiquidSplitOption,
} from "@/components/atoms/liquid-split-select";

export type LoopyToneId = "friendly" | "serious" | "funny";
export type LofiLearnerTrackId = "beginner" | "review";

const TRACK_OPTIONS: [
  LiquidSplitOption<LofiLearnerTrackId>,
  LiquidSplitOption<LofiLearnerTrackId>,
] = [
  { id: "beginner", label: "تازه کارم" },
  { id: "review", label: "میخوام دوره کنم" },
];

function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export interface LofiLupiIntroProps {
  userName: string;
  userAge?: string;
  learnerTrack?: LofiLearnerTrackId;
  dailyGoalId?: string | null;
  loopyTone?: LoopyToneId;
  onSaveUserName: (name: string) => void;
  onSaveUserAge?: (age: string) => void;
  onSelectLearnerTrack?: (track: LofiLearnerTrackId) => void;
  onSelectDailyGoal?: (goalId: string) => void;
  onSelectTone?: (tone: LoopyToneId) => void;
  onStart: (lessonNumber: number) => void;
}

export function LofiLupiIntro({
  userName,
  userAge = "",
  learnerTrack = "beginner",
  onSaveUserName,
  onSaveUserAge,
  onSelectLearnerTrack,
  onStart,
}: LofiLupiIntroProps) {
  const [nameDraft, setNameDraft] = useState(userName);
  const [ageDraft, setAgeDraft] = useState(userAge);
  const [trackDraft, setTrackDraft] = useState<LofiLearnerTrackId | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [mascotState, setMascotState] = useState<KloochState>("welcome");
  const startTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (startTimerRef.current !== null) {
        window.clearTimeout(startTimerRef.current);
      }
    };
  }, []);

  const normalizedAgeCheck = normalizeDigits(ageDraft.trim());
  const parsedAgeCheck = Number(normalizedAgeCheck);
  const ageIsValid =
    Boolean(normalizedAgeCheck) &&
    Number.isInteger(parsedAgeCheck) &&
    parsedAgeCheck >= 5 &&
    parsedAgeCheck <= 120;
  const nameError = Boolean(validationError && !nameDraft.trim());
  const ageError = Boolean(validationError && nameDraft.trim() && !ageIsValid);
  const trackError = Boolean(
    validationError && nameDraft.trim() && ageIsValid && !trackDraft
  );
  const nameWidthCh = Math.min(Math.max(nameDraft.length, 4) + 5, 16);
  const ageWidthCh = Math.min(Math.max(ageDraft.length, 3) + 4, 9);

  const handleConfirm = () => {
    const cleanName = nameDraft.trim();

    if (!cleanName) {
      setValidationError("اسمت جا موند. چی صدات کنم؟");
      setMascotState("incorrect");

      return;
    }

    const normalizedAge = normalizeDigits(ageDraft.trim());
    const parsedAge = Number(normalizedAge);

    if (
      !normalizedAge ||
      !Number.isInteger(parsedAge) ||
      parsedAge < 5 ||
      parsedAge > 120
    ) {
      setValidationError("یه عدد بین ۵ تا ۱۲۰ بنویس.");
      setMascotState("incorrect");

      return;
    }

    if (!trackDraft) {
      setValidationError("یکی از هدف‌ها رو انتخاب کن تا شروع کنیم.");
      setMascotState("asking");

      return;
    }

    setValidationError(null);
    setMascotState("lets-go");
    onSaveUserName(cleanName);
    onSaveUserAge?.(String(parsedAge));
    onSelectLearnerTrack?.(trackDraft);
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
    }
    startTimerRef.current = window.setTimeout(() => {
      startTimerRef.current = null;
      onStart(1);
    }, 350);
  };

  const fadeStyle = (delayMs: number): CSSProperties =>
    ({ "--delay": `${delayMs}ms` }) as CSSProperties;

  return (
    <section
      data-lofi-intro
      aria-label="خوش‌آمد تعاملی کلوخ"
      className="relative isolate flex flex-1 flex-col items-center justify-start overflow-y-auto px-6 pt-4 pb-8 sm:pt-6"
      dir="rtl"
    >
      {/* Dreamy sky-blue wash at top behind Klooch */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[62%]"
        style={{
          background:
            "linear-gradient(180deg, var(--sky-glow) 0%, color-mix(in oklch, var(--sky-glow) 72%, transparent) 36%, color-mix(in oklch, var(--sky-glow) 20%, transparent) 68%, transparent 100%)",
        }}
      />
      {/* Full-screen scattered RGBA clouds (zero extra network weight via mirrored/scaled reuse) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <img
          alt=""
          className="pointer-events-none absolute top-[2%] -left-10 w-[68%] max-w-[440px] opacity-75 select-none dark:opacity-25 sm:left-[2%]"
          draggable={false}
          src="/images/clouds/cloud-top.webp"
        />
        <img
          alt=""
          className="pointer-events-none absolute top-[8%] -right-14 w-[72%] max-w-[440px] opacity-80 select-none dark:opacity-28 sm:right-[1%]"
          draggable={false}
          src="/images/clouds/cloud-right.webp"
        />
        <img
          alt=""
          className="pointer-events-none absolute top-[22%] -left-14 w-[76%] max-w-[480px] opacity-85 select-none dark:opacity-26 sm:left-[-2%]"
          draggable={false}
          src="/images/clouds/cloud-left.webp"
        />
        <img
          alt=""
          className="pointer-events-none absolute top-[46%] -right-16 w-[66%] max-w-[420px] -scale-x-100 opacity-55 select-none dark:opacity-18 sm:right-[4%]"
          draggable={false}
          src="/images/clouds/cloud-top.webp"
        />
        <img
          alt=""
          className="pointer-events-none absolute top-[62%] -left-16 w-[70%] max-w-[440px] -scale-x-100 opacity-50 select-none dark:opacity-14 sm:left-[4%]"
          draggable={false}
          src="/images/clouds/cloud-right.webp"
        />
        <img
          alt=""
          className="pointer-events-none absolute right-[-12%] bottom-[2%] w-[78%] max-w-[500px] -scale-x-100 opacity-60 select-none dark:opacity-16 sm:right-[2%]"
          draggable={false}
          src="/images/clouds/cloud-left.webp"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse 88% 70% at 50% 26%, transparent 52%, color-mix(in oklch, var(--background) 86%, transparent) 82%, var(--background) 100%)",
          boxShadow: "inset 0 0 38px 16px var(--background)",
        }}
      />
      <div className="relative z-20 flex min-h-full w-full flex-col items-center gap-6">
        <div className="flex w-full flex-col items-center gap-2.5 text-center">
          <div
            className="relative z-30 flex w-full justify-center"
            data-loopy-profile-avatar=""
          >
            <KloochMascot
              ariaLabel="شخصیت کلوخ"
              className="size-52 sm:size-64"
              state={mascotState}
            />
          </div>

          <p
            className="shish-blur-in w-full text-center text-2xl leading-snug font-bold text-foreground sm:text-3xl"
            style={fadeStyle(120)}
          >
            من کلوخم. روز اول اومدم جزوه‌ها باد نبره. موندم، آلمانی یاد گرفتم.
            مشخصاتت رو پر کن
          </p>
        </div>

        <div
          className="flex w-full flex-col items-center gap-6"
          data-lofi-intro-form=""
        >
          <div className="flex w-full flex-col items-center gap-4 text-2xl leading-snug font-bold sm:text-3xl">
            {/* Line 1: من [اسمت] هستم، */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="text-foreground">من</span>
              <Input
                aria-label="نام شما"
                autoComplete="off"
                className={`h-14 min-h-14 min-w-[10rem] rounded-full border-2 border-dashed bg-surface px-6 text-center text-2xl leading-snug font-bold text-foreground shadow-none transition-colors placeholder:text-muted focus:bg-surface sm:text-3xl ${
                  nameError
                    ? "border-danger"
                    : "border-border hover:border-foreground/40 focus:border-foreground"
                }`}
                data-madlibs-text-slot=""
                dir="rtl"
                maxLength={20}
                placeholder="اسمت"
                spellCheck={false}
                style={{ width: `${nameWidthCh}ch` }}
                type="text"
                value={nameDraft}
                onChange={(e) => {
                  const val = e.target.value;

                  setNameDraft(val);
                  setValidationError(null);
                  setMascotState("listening");
                  if (val.trim()) onSaveUserName(val.trim());
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleConfirm();
                  }
                }}
              />
              <span className="text-foreground">هستم،</span>
            </div>

            {/* Line 2: [سنت] سالمه و */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Input
                aria-label="سن شما"
                autoComplete="off"
                className={`h-14 min-h-14 min-w-[8.5rem] rounded-full border-2 border-dashed bg-surface px-6 text-center text-2xl leading-snug font-bold text-foreground shadow-none transition-colors placeholder:text-muted focus:bg-surface sm:text-3xl ${
                  ageError
                    ? "border-danger"
                    : "border-border hover:border-foreground/40 focus:border-foreground"
                }`}
                data-madlibs-text-slot=""
                dir="rtl"
                maxLength={3}
                placeholder="سنت"
                spellCheck={false}
                style={{ width: `${ageWidthCh}ch` }}
                type="text"
                value={ageDraft}
                onChange={(e) => {
                  const val = e.target.value;

                  setAgeDraft(val);
                  setValidationError(null);
                  setMascotState("listening");
                  onSaveUserAge?.(val.trim());
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleConfirm();
                  }
                }}
              />
              <span className="text-foreground">سالمه و</span>
            </div>

            {/* Line 3: [هدفت چیه؟] — pure vector metaball liquid split/merge */}
            <LiquidSplitSelect
              ariaLabel="سطح یادگیری"
              hasError={trackError}
              options={TRACK_OPTIONS}
              placeholder="هدفت چیه؟"
              value={trackDraft}
              onChange={(next) => {
                setTrackDraft(next);
                setValidationError(null);
                setMascotState("correct");
                onSelectLearnerTrack?.(next);
              }}
            />
          </div>

        </div>

        <div
          className="shish-blur-in mt-auto flex w-full flex-col items-end gap-3 pt-6"
          style={fadeStyle(240)}
        >
          {validationError && (
            <p
              className="rounded-full bg-danger-soft px-3 py-1 text-xs font-semibold text-danger"
              role="alert"
            >
              {validationError}
            </p>
          )}

          <CapsuleButton
            data-madlibs-confirm=""
            size="lg"
            tone={validationError ? "danger" : "solid"}
            onPress={handleConfirm}
          >
            بزن بریم!
          </CapsuleButton>
        </div>
      </div>
    </section>
  );
}
