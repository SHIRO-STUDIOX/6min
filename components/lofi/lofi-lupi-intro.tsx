"use client";

import { Avatar, Chip } from "@heroui/react";
import { Sparkles } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { useState } from "react";

import {
  MadLibsBurstSticker,
  MadLibsCanvas,
  MadLibsPickerToken,
  MadLibsTextSlot,
  type MadLibsOption,
} from "./lofi-madlibs";

export type LoopyToneId = "friendly" | "serious" | "funny";
export type LofiLearnerTrackId = "beginner" | "review";

const TRACK_OPTIONS: MadLibsOption[] = [
  { id: "beginner", label: "مبتدی هستم" },
  { id: "review", label: "می‌خوام دوره و یادآوری کنم" },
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
  const prefersReduced = useReducedMotion();
  const [nameDraft, setNameDraft] = useState(userName);
  const [ageDraft, setAgeDraft] = useState(userAge);
  const [trackDraft, setTrackDraft] =
    useState<LofiLearnerTrackId>(learnerTrack);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [partyHint, setPartyHint] = useState(false);

  const handleConfirm = () => {
    const cleanName = nameDraft.trim();

    if (!cleanName) {
      setValidationError("لطفاً اسمت رو بنویس تا شروع کنیم.");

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
      setValidationError("لطفاً یک سن معتبر (بین ۵ تا ۱۲۰) وارد کن.");

      return;
    }

    setValidationError(null);
    onSaveUserName(cleanName);
    onSaveUserAge?.(String(parsedAge));
    onSelectLearnerTrack?.(trackDraft);
    onStart(1);
  };

  const fadeLine = (delay: number) =>
    prefersReduced
      ? {}
      : {
          animate: { filter: "blur(0px)", opacity: 1, y: 0 },
          initial: { filter: "blur(8px)", opacity: 0, y: 8 },
          transition: {
            delay,
            duration: 0.55,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  return (
    <section
      data-lofi-intro
      aria-label="خوش‌آمد تعاملی لوپی"
      className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pt-3 pb-12"
      dir="rtl"
    >
      <div className="flex w-full max-w-md flex-col items-center">
        <div
          className="ios-squircle-card flex w-full flex-col items-center gap-4 border-0 bg-surface/65 p-6 text-foreground shadow-none backdrop-blur-xl"
          data-lofi-intro-glass=""
        >
          <m.div
            className="flex flex-col items-center gap-1.5"
            {...fadeLine(0)}
          >
            <Avatar
              className="size-11 shrink-0 rounded-full border-0 bg-surface-secondary shadow-none"
              data-loopy-profile-avatar=""
              style={{ height: 44, width: 44 }}
            >
              <Avatar.Image
                alt="تصویر پروفایل لوپی"
                className="object-cover"
                draggable={false}
                src="/images/loopy/profile.jpg"
              />
              <Avatar.Fallback className="bg-transparent text-accent">
                <Sparkles aria-hidden="true" className="size-5" />
              </Avatar.Fallback>
            </Avatar>

            <Chip
              className="border-0 bg-surface-secondary/80 px-2.5 text-[11px] font-semibold text-foreground shadow-none"
              size="sm"
              variant="soft"
            >
              لوپی
            </Chip>
          </m.div>

          <div className="flex flex-col items-center gap-1 text-center">
            <m.p
              className="text-sm font-semibold text-foreground"
              {...fadeLine(0.12)}
            >
              سلام! من لوپی‌ام
            </m.p>
            <m.p
              className="text-xs leading-relaxed text-muted"
              {...fadeLine(0.24)}
            >
              اسم، سن و سطحت رو بگو تا بریم سراغ درس!
            </m.p>
          </div>

          <m.div className="w-full" {...fadeLine(0.36)}>
            <MadLibsCanvas
              bare
              confirmAriaLabel="شروع یادگیری"
              confirmState={validationError ? "error" : "idle"}
              footerHint={
                validationError ? (
                  <span className="font-medium text-danger" role="alert">
                    {validationError}
                  </span>
                ) : partyHint ? (
                  "هووررا! بزن رو تیک آبی بریم تو درس 🎉"
                ) : (
                  "فقط اسم، سن و انتخاب بین مبتدی یا دوره و یادآوری"
                )
              }
              onConfirm={handleConfirm}
            >
              من
              <MadLibsTextSlot
                ariaLabel="نام شما"
                placeholder="اسمت"
                status={validationError && !nameDraft.trim() ? "wrong" : "idle"}
                value={nameDraft}
                onChange={(val) => {
                  setNameDraft(val);
                  setValidationError(null);
                  if (val.trim()) onSaveUserName(val.trim());
                }}
                onEnter={handleConfirm}
              />
              هستم،
              <MadLibsTextSlot
                ariaLabel="سن شما"
                maxLength={3}
                placeholder="سنت"
                status={
                  validationError && Boolean(nameDraft.trim())
                    ? "wrong"
                    : "idle"
                }
                value={ageDraft}
                onChange={(val) => {
                  setAgeDraft(val);
                  setValidationError(null);
                  onSaveUserAge?.(val.trim());
                }}
                onEnter={handleConfirm}
              />
              سالمه و
              <MadLibsPickerToken
                ariaLabel="سطح یادگیری"
                color="accent"
                options={TRACK_OPTIONS}
                selectedId={trackDraft}
                variant="soft"
                onSelect={(id) => {
                  const next = id as LofiLearnerTrackId;

                  setTrackDraft(next);
                  onSelectLearnerTrack?.(next);
                }}
              />
              .
              <MadLibsBurstSticker
                ariaLabel="انیمیشن جشن"
                emoji="🎉"
                onBurst={() => setPartyHint(true)}
              />
            </MadLibsCanvas>
          </m.div>
        </div>
      </div>
    </section>
  );
}
