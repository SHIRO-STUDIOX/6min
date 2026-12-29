"use client";

import type { OnboardingLevel } from "@/lib/client/onboarding";

import { Button, Card } from "@heroui/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import {
  Input,
  Label,
  Radio,
  RadioGroup,
  TextField,
} from "react-aria-components";

import { loadLearner } from "@/lib/client/learner";
import {
  loadOnboardingProfile,
  saveOnboardingProfile,
} from "@/lib/client/onboarding";
import { resumePath } from "@/lib/client/resume-path";

const LEVEL_OPTIONS: Array<{
  description: string;
  icon: typeof Sparkles;
  id: OnboardingLevel;
  title: string;
}> = [
  {
    description:
      "تازه یادگیری آلمانی را شروع می‌کنم و می‌خواهم قدم‌به‌قدم از پایه پیش بروم.",
    icon: BookOpen,
    id: "beginner",
    title: "مبتدی هستم",
  },
  {
    description:
      "قبلاً آلمانی خوانده‌ام و می‌خواهم نکته‌ها و واژه‌ها را دوره و یادآوری کنم.",
    icon: RotateCcw,
    id: "review",
    title: "می‌خواهم دوره و یادآوری کنم",
  },
];

function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function Entry({
  skipInitialFetch = false,
}: {
  skipInitialFetch?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(!skipInitialFetch);
  const [step, setStep] = useState<1 | 2>(1);
  const [level, setLevel] = useState<OnboardingLevel | null>(null);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadOnboardingProfile();

    if (saved) {
      setLevel(saved.level);
      setName(saved.name);
      setAge(String(saved.age));
    }
  }, []);

  useEffect(() => {
    if (skipInitialFetch) return;

    void loadLearner()
      .then((model) => {
        if (model.progress.lastActivity)
          router.replace(resumePath(model.progress));
        else setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router, skipInitialFetch]);

  const handleNextStep = () => {
    if (!level) {
      setError("لطفاً یکی از دو مسیر مبتدی یا مرور و یادآوری را انتخاب کنید.");

      return;
    }

    setError(null);
    setStep(2);
  };

  const handleFinish = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!level) {
      setStep(1);
      setError("لطفاً ابتدا سطح خود را انتخاب کنید.");

      return;
    }

    const trimmedName = name.trim();

    if (trimmedName.length === 0) {
      setError("لطفاً نام خود را وارد کنید.");

      return;
    }

    const normalizedAge = normalizeDigits(age.trim());
    const parsedAge = Number(normalizedAge);

    if (
      normalizedAge.length === 0 ||
      !Number.isInteger(parsedAge) ||
      parsedAge < 5 ||
      parsedAge > 120
    ) {
      setError("لطفاً یک سن معتبر بین ۵ تا ۱۲۰ سال وارد کنید.");

      return;
    }

    setError(null);
    saveOnboardingProfile({
      age: parsedAge,
      completedAt: new Date().toISOString(),
      level,
      name: trimmedName,
    });
    router.push("/classroom/de-01");
  };

  const selectedLevelLabel =
    level === "review" ? "مسیر دوره و یادآوری" : "مسیر مبتدی";

  return (
    <main
      className="flex min-h-dvh items-center justify-center overflow-auto bg-background p-4 sm:p-6"
      dir="rtl"
    >
      <Card className="w-full max-w-md gap-4 rounded-3xl border border-separator/80 bg-surface p-5 sm:p-6">
        <Card.Header className="flex flex-col gap-2">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-separator/70 bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-muted">
              <Sparkles aria-hidden="true" className="size-3.5 text-accent" />
              <span>یادگیری آلمانی با شیش</span>
            </span>
            <span
              className="text-[11px] font-medium text-muted font-tabular"
              data-onboarding-step={step}
            >
              {`گام ${step.toLocaleString("fa-IR")} از ۲`}
            </span>
          </div>

          <Card.Title className="text-lg font-bold text-foreground">
            {step === 1 ? "از کجا می‌خواهی شروع کنی؟" : "کمی با هم آشنا شویم"}
          </Card.Title>
          <p className="text-xs leading-relaxed text-muted">
            {step === 1
              ? "سه درس اول برای مهمان رایگان است. بر اساس انتخابت تجربهٔ شروع را برایت تنظیم می‌کنیم."
              : `${selectedLevelLabel} · فقط نام و سنت را وارد کن تا درس اول شروع شود.`}
          </p>
        </Card.Header>

        <Card.Content className="flex flex-col gap-4">
          {loading && (
            <p className="text-xs text-muted" role="status">
              در حال بررسی ادامه یادگیری…
            </p>
          )}

          {step === 1 ? (
            <RadioGroup
              aria-label="انتخاب مسیر یادگیری"
              className="flex flex-col gap-2.5"
              isDisabled={loading}
              value={level ?? ""}
              onChange={(value) => {
                setLevel(value as OnboardingLevel);
                setError(null);
              }}
            >
              {LEVEL_OPTIONS.map((option) => {
                const Icon = option.icon;

                return (
                  <Radio
                    key={option.id}
                    className={({ isFocusVisible, isSelected }) =>
                      `flex min-h-[68px] w-full cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-start transition-colors motion-reduce:transition-none ${
                        isSelected
                          ? "border-accent bg-accent/10 text-foreground"
                          : "border-separator/70 bg-surface-secondary/50 text-foreground hover:border-accent/50"
                      } ${isFocusVisible ? "ring-2 ring-accent/50 ring-offset-1" : ""} ${
                        loading ? "cursor-not-allowed opacity-70" : ""
                      }`
                    }
                    data-no-drag=""
                    data-onboarding-level={option.id}
                    value={option.id}
                  >
                    {({ isSelected }) => (
                      <>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border ${
                            isSelected
                              ? "border-accent bg-accent text-accent-foreground"
                              : "border-separator bg-surface text-muted"
                          }`}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-sm font-semibold text-foreground">
                            {option.title}
                          </span>
                          <span className="text-xs leading-relaxed text-muted">
                            {option.description}
                          </span>
                        </span>
                      </>
                    )}
                  </Radio>
                );
              })}
            </RadioGroup>
          ) : (
            <form
              className="flex flex-col gap-3.5"
              id="onboarding-profile-form"
              onSubmit={handleFinish}
            >
              <TextField
                className="flex flex-col gap-1.5"
                isDisabled={loading}
                value={name}
                onChange={(value) => {
                  setName(value);
                  setError(null);
                }}
              >
                <Label className="text-xs font-semibold text-foreground">
                  نام
                </Label>
                <Input
                  autoComplete="given-name"
                  className="min-h-[44px] w-full rounded-2xl border border-separator/80 bg-surface-secondary/50 px-3.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
                  data-no-drag=""
                  placeholder="مثلاً: سارا"
                />
              </TextField>

              <TextField
                className="flex flex-col gap-1.5"
                isDisabled={loading}
                value={age}
                onChange={(value) => {
                  setAge(value);
                  setError(null);
                }}
              >
                <Label className="text-xs font-semibold text-foreground">
                  سن
                </Label>
                <Input
                  className="min-h-[44px] w-full rounded-2xl border border-separator/80 bg-surface-secondary/50 px-3.5 text-sm text-foreground placeholder:text-muted font-tabular focus:border-accent focus:outline-none"
                  data-no-drag=""
                  inputMode="numeric"
                  placeholder="مثلاً: ۲۴"
                />
              </TextField>
            </form>
          )}

          {error && (
            <p
              className="rounded-xl border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-foreground"
              role="alert"
            >
              {error}
            </p>
          )}
        </Card.Content>

        <Card.Footer className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {step === 1 ? (
            <>
              <Button
                className="min-h-[44px] gap-1.5 rounded-2xl px-5 text-sm font-semibold"
                data-no-drag=""
                isDisabled={loading || !level}
                variant="primary"
                onPress={handleNextStep}
              >
                <span>ادامه</span>
                <ArrowLeft aria-hidden="true" className="size-4" />
              </Button>

              <Button
                className="min-h-[44px] rounded-2xl px-4 text-sm font-medium"
                data-no-drag=""
                isDisabled={loading}
                variant="secondary"
                onPress={() => router.push("/auth")}
              >
                ورود به حساب
              </Button>
            </>
          ) : (
            <>
              <Button
                className="min-h-[44px] gap-1.5 rounded-2xl px-4 text-sm font-medium"
                data-no-drag=""
                isDisabled={loading}
                variant="ghost"
                onPress={() => {
                  setError(null);
                  setStep(1);
                }}
              >
                <ArrowRight aria-hidden="true" className="size-4" />
                <span>بازگشت</span>
              </Button>

              <Button
                className="min-h-[44px] gap-1.5 rounded-2xl px-5 text-sm font-semibold"
                data-no-drag=""
                form="onboarding-profile-form"
                isDisabled={loading}
                type="submit"
                variant="primary"
              >
                <span>شروع یادگیری</span>
                <ArrowLeft aria-hidden="true" className="size-4" />
              </Button>
            </>
          )}
        </Card.Footer>
      </Card>
    </main>
  );
}
