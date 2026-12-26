"use client";

import { useState } from "react";

import {
  MadLibsActionToken,
  MadLibsBurstSticker,
  MadLibsCanvas,
  MadLibsPickerToken,
  MadLibsTextSlot,
  type MadLibsOption,
} from "./lofi-madlibs";
import { LoopyMascot } from "./loopy-mascot";
import { LOFI_DAILY_GOALS, padLessonNumber } from "./lofi-mock-data";

export type LoopyToneId = "friendly" | "serious" | "funny";

const GOAL_OPTIONS: MadLibsOption[] = LOFI_DAILY_GOALS.map((g) => ({
  id: g.id,
  label: g.label,
}));

const TONE_OPTIONS: MadLibsOption[] = [
  { id: "friendly", label: "رفاقتی 😎" },
  { id: "funny", label: "شوخ و فان 🤪" },
  { id: "serious", label: "سریع و جمع‌وجور ⚡" },
];

const START_LESSONS = [1, 12, 25] as const;

export interface LofiLupiIntroProps {
  userName: string;
  dailyGoalId: string | null;
  loopyTone: LoopyToneId;
  onSaveUserName: (name: string) => void;
  onSelectDailyGoal: (goalId: string) => void;
  onSelectTone: (tone: LoopyToneId) => void;
  onStart: (lessonNumber: number) => void;
}

export function LofiLupiIntro({
  userName,
  dailyGoalId,
  loopyTone,
  onSaveUserName,
  onSelectDailyGoal,
  onSelectTone,
  onStart,
}: LofiLupiIntroProps) {
  const [nameDraft, setNameDraft] = useState(userName);
  const [startLesson, setStartLesson] = useState<number>(1);
  const [partyHint, setPartyHint] = useState(false);

  const activeGoal = dailyGoalId ?? "5m";

  const cycleStartLesson = () => {
    const idx = START_LESSONS.indexOf(
      startLesson as (typeof START_LESSONS)[number],
    );
    const next = START_LESSONS[(idx + 1) % START_LESSONS.length]!;

    setStartLesson(next);
  };

  const handleConfirm = () => {
    const clean = nameDraft.trim();

    if (clean) onSaveUserName(clean);
    onSelectDailyGoal(activeGoal);
    onStart(startLesson);
  };

  return (
    <section
      aria-label="خوش‌آمد تعاملی لوپی"
      className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pt-3 pb-12"
      data-lofi-intro
      dir="rtl"
    >
      <div className="flex w-full max-w-md flex-col items-center gap-3">
        {/* Loopy greets & asks the question before the user fills in their own sentence */}
        <div className="flex w-full flex-col items-center">
          <div className="relative z-10 -mb-3">
            <LoopyMascot
              loop
              alt="لوپی در حال دست تکان دادن"
              size={124}
              state="wave"
            />
          </div>
          <p className="text-center text-sm font-semibold text-white [text-shadow:0_1px_3px_oklch(0_0_0/0.6)]">
            سلام! 👋 من لوپی‌ام — این جمله‌رو دربارهٔ خودت پر کن تا شروع کنیم!
          </p>
        </div>

        <MadLibsCanvas
          confirmAriaLabel="شروع یادگیری"
          footerHint={
            partyHint
              ? "هووررا! بزن رو تیک آبی بریم تو درس 🎉"
              : "اسمت رو بنویس و روی چیپ‌ها بزن تا انتخاب‌هات عوض شن"
          }
          title="پاسخ تو ✨"
          onConfirm={handleConfirm}
        >
          من
          <MadLibsTextSlot
            ariaLabel="نام شما"
            placeholder="اسمت"
            value={nameDraft}
            onChange={(val) => {
              setNameDraft(val);
              if (val.trim()) onSaveUserName(val.trim());
            }}
          />
          هستم. می‌خوام روزی
          <MadLibsPickerToken
            ariaLabel="هدف روزانه"
            color="accent"
            options={GOAL_OPTIONS}
            selectedId={activeGoal}
            variant="soft"
            onSelect={onSelectDailyGoal}
          />
          آلمانی بخونم، با لحن
          <MadLibsPickerToken
            ariaLabel="لحن لوپی"
            color="warning"
            options={TONE_OPTIONS}
            selectedId={loopyTone}
            variant="soft"
            onSelect={(id) => onSelectTone(id as LoopyToneId)}
          />
          حال می‌کنم و دوست دارم از
          <MadLibsActionToken
            ariaLabel="تغییر درس شروع"
            label={`درس ${padLessonNumber(startLesson)}`}
            onPress={cycleStartLesson}
          />
          شروع کنم. یه کم
          <MadLibsBurstSticker
            ariaLabel="انیمیشن جشن"
            emoji="🎉"
            onBurst={() => setPartyHint(true)}
          />
          هم بذار تنگش!
        </MadLibsCanvas>
      </div>
    </section>
  );
}
