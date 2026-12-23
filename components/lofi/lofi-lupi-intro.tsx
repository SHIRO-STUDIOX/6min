"use client";

import { Button } from "@heroui/react";
import { m, useReducedMotion } from "motion/react";

export interface LofiLupiIntroProps {
  onStart: () => void;
}

export function LofiLupiIntro({ onStart }: LofiLupiIntroProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section
      data-lofi-intro
      aria-label="خوش‌آمد لوپی"
      className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center"
      dir="rtl"
    >
      <div className="flex w-full max-w-xs flex-col items-center gap-8">
        <div className="relative flex items-center justify-center">
          <m.div
            animate={
              prefersReduced
                ? undefined
                : {
                    opacity: [0.35, 0.7, 0.35],
                    scale: [1, 1.12, 1],
                  }
            }
            aria-hidden="true"
            className="absolute size-28 rounded-full bg-surface-secondary"
            transition={{
              duration: 3.6,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
          <m.div
            animate={
              prefersReduced
                ? undefined
                : {
                    scale: [1, 1.04, 1],
                  }
            }
            className="relative size-20 rounded-full bg-surface-tertiary"
            transition={{
              duration: 3.6,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-lg font-semibold text-foreground">
            سلام، من لوپی هستم.
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            ویدیوی کوتاه هر درس در بالاست و ادامهٔ متن و تمرین‌ها همین‌جا پایین
            قرار می‌گیرند.
          </p>
        </div>

        <Button
          data-lofi-start
          className="font-tabular min-h-12 w-full rounded-2xl border-0 bg-foreground px-6 text-sm font-semibold text-background shadow-none hover:opacity-90"
          size="md"
          variant="primary"
          onPress={onStart}
        >
          شروع کنیم — درس 01
        </Button>
      </div>
    </section>
  );
}
