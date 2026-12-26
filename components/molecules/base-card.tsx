"use client";

import React, { ReactNode } from "react";
import { Card, Button, ProgressBar } from "@heroui/react";
import { CircleCheck as CheckCircleIcon } from "lucide-react";
import { ArrowLeft as AltArrowLeftIcon } from "lucide-react";
import { Lock as LockIcon } from "lucide-react";

export interface BaseCardProps {
  /** برچسب متنی بالای کارت یا نوع درس */
  cardLabel?: string;
  /** عنوان اصلی کارت */
  title: string;
  /** توضیحات تکمیلی زیر عنوان */
  description?: string;
  /** محتوای اصلی بخش بدنه کارت (تزریق شده) */
  children: ReactNode;
  /** درصد پیشرفت (بین ۰ تا ۱۰۰) */
  progressPercentage?: number;
  /** برچسب وضعیت در حال پیشرفت */
  progressLabel?: string;
  /** متن سفارشی روبروی نوار پیشرفت */
  progressText?: string;
  /** وضعیت تکمیل بودن کل فعالیت کارت */
  isCompleted?: boolean;
  /** متن نشانگر وضعیت پس از اتمام فعالیت */
  completedStatusText?: string;
  /** وضعیت قفل بودن تعامل کل کارت */
  isLocked?: boolean;
  /** پیام راهنما در زمان قفل بودن جلسه */
  lockMessage?: string;
  /** برچسب دسترسی‌پذیری برای نوار پیشرفت */
  progressBarAriaLabel?: string;
  /** عناصر یا دکمه‌های سمت راست فوتر (مثل ریست، بج وضعیت، خطاها) */
  footerStart?: ReactNode;
  /** دکمه یا اکشن سفارشی سمت چپ فوتر */
  footerEnd?: ReactNode;
  /** متن دکمه انتقال به گام بعدی */
  nextButtonText?: string;
  /** رویداد کلیک جهت هدایت به کارت بعدی */
  onNext?: () => void;
  /** کلاس‌های اختیاری Tailwind جهت افزودن استایل */
  className?: string;
  /** Scroll the live lesson body while keeping the dev card frame fixed. */
  scrollContent?: boolean;
  /** اجازهٔ رشد طبیعی ارتفاع کارت (بدون قید مربعی aspect-square) برای دید کامل تمرین. */
  naturalHeight?: boolean;
  /** مخفی کردن هدر متنی بالای کارت (لیبل، تایتل و دیسکریپشن) */
  hideHeader?: boolean;
  /** پدینگ ۶ پیکسلی اطراف محتوای رسانه‌ای بالای کارت */
  compactPadding?: boolean;
}

/**
 * BaseCard — کامپوننت پایه و استاندارد کارت‌های آموزشی پلتفرم ۶دقیقه
 * کانتینر مشترک برای کلیه کارت‌ها با ابعاد استاندارد ۵۰۰px مربعی، هدر، نوار پیشرفت و فوتر ناوبری.
 */
export function BaseCard({
  cardLabel,
  title,
  description,
  children,
  progressPercentage = 0,
  progressLabel = "میزان پیشرفت:",
  progressText,
  isCompleted = false,
  completedStatusText = "آماده برای کارت بعدی",
  isLocked = false,
  lockMessage = "برای شروع این بخش باید پیش‌نیازهای قبلی را کامل کنید.",
  progressBarAriaLabel = "میزان پیشرفت کارت",
  footerStart,
  footerEnd,
  nextButtonText = "کارت بعدی",
  onNext,
  className = "",
  scrollContent = false,
  naturalHeight = false,
  hideHeader = false,
  compactPadding = false,
}: BaseCardProps) {
  const clampedProgress = Math.min(100, Math.max(0, progressPercentage));

  return (
    <Card
      className={`w-full max-w-[500px] ${
        naturalHeight ? "min-h-[340px]" : "aspect-square"
      } flex flex-col justify-between ${compactPadding ? "p-2" : "p-5 sm:p-6"} bg-surface/90 backdrop-blur-xl border border-separator/40 shadow-none rounded-3xl overflow-hidden transition-all duration-300 motion-reduce:transition-none select-none relative ${className}`}
    >
      {/* ======================================================== */}
      {/* ۱. هدر کارت (Card Header) */}
      {/* ======================================================== */}
      {hideHeader ? (
        <h4 className="sr-only">{title}</h4>
      ) : (
        <Card.Header className="p-0 flex flex-col gap-1 shrink-0 text-start">
          {cardLabel && (
            <span className="text-[11px] font-medium text-muted leading-none">
              {cardLabel}
            </span>
          )}
          <Card.Title
            render={(props) => <h4 {...props}>{props.children}</h4>}
            className={`${
              naturalHeight
                ? "text-lg sm:text-xl leading-snug"
                : "text-xl leading-[1.33] line-clamp-1"
            } font-semibold text-foreground tracking-tight`}
          >
            {title}
          </Card.Title>
          {description && (
            <Card.Description
              className={`text-xs font-normal text-muted ${
                naturalHeight ? "leading-relaxed" : "leading-tight line-clamp-1"
              }`}
            >
              {description}
            </Card.Description>
          )}
        </Card.Header>
      )}

      {/* ======================================================== */}
      {/* ۲. بدنه محتوایی کارت (Injected Content Area) */}
      {/* ======================================================== */}
      <div
        className={
          scrollContent
            ? `relative flex w-full min-h-0 flex-1 flex-col ${hideHeader ? "mt-0 mb-3" : "my-3"}`
            : `relative flex w-full flex-col justify-center ${hideHeader ? "mt-0 mb-auto" : "my-3 sm:my-4"}`
        }
      >
        <Card.Content
          className={
            scrollContent
              ? "p-0 w-full min-h-0 flex-1 overflow-y-auto"
              : "p-0 w-full flex flex-col justify-center"
          }
          data-app-scroll={scrollContent || undefined}
        >
          {children}
        </Card.Content>

        {/* لایه قفل خارج از کانتینر اسکرول‌پذیر تا هنگام اسکرول ثابت بماند */}
        {isLocked && lockMessage && (
          <div
            data-lock-overlay
            className="absolute inset-0 z-40 bg-background/85 backdrop-blur-md rounded-2xl border border-separator/50 flex flex-col items-center justify-center p-4 text-center"
          >
            <div className="size-11 rounded-full bg-surface-secondary border border-separator flex items-center justify-center text-muted mb-2.5">
              <LockIcon className="size-5" />
            </div>
            <span className="text-xs font-bold text-foreground mb-1">
              جلسه قفل است
            </span>
            <span className="text-[11px] text-muted max-w-[240px] leading-relaxed">
              {lockMessage}
            </span>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* ۳. بخش پیشرفت (Progress Indicator) */}
      {/* ======================================================== */}
      <div className={`shrink-0 flex flex-col gap-1.5 my-1 ${compactPadding ? "px-4" : ""}`}>
        <div className="w-full flex items-center justify-between text-[11px] sm:text-xs">
          <span className="font-medium text-muted flex items-center gap-1">
            {isCompleted ? (
              <span className="text-success font-bold flex items-center gap-1">
                <CheckCircleIcon className="size-3.5" />
                {completedStatusText}
              </span>
            ) : (
              <span>{progressLabel}</span>
            )}
          </span>

          <span
            className={`font-mono font-bold font-tabular ${
              isCompleted ? "text-success" : "text-accent"
            }`}
            dir="ltr"
          >
            {progressText || `${Math.round(clampedProgress)}%`}
          </span>
        </div>

        {/* نوار پیشرفت با HeroUI ProgressBar */}
        <ProgressBar
          aria-label={progressBarAriaLabel}
          minValue={0}
          maxValue={100}
          value={clampedProgress}
          color={isCompleted ? "success" : "accent"}
          className="w-full"
          dir="ltr"
        >
          <ProgressBar.Track className="h-1.5 sm:h-2 bg-surface-secondary rounded-full overflow-hidden w-full">
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      </div>

      {/* ======================================================== */}
      {/* ۴. فوتر و اکشن‌های ناوبری کارت (Card Actions / Navigation) */}
      {/* ======================================================== */}
      <Card.Footer className={`p-0 pt-2 flex items-center justify-between shrink-0 ${compactPadding ? "px-4 pb-3" : ""}`}>
        {/* سمت راست: اکشن‌های شروع مجدد یا وضعیت */}
        <div className="flex items-center gap-1.5">{footerStart}</div>

        {/* سمت چپ: دکمه ناوبری به کارت بعدی */}
        <div className="flex items-center gap-2">
          {footerEnd || (
            <Button
              variant={isCompleted ? "primary" : "secondary"}
              size="sm"
              isDisabled={!isCompleted || isLocked}
              onPress={onNext}
            >
              <span>{nextButtonText}</span>
              <AltArrowLeftIcon className="size-3.5 sm:size-4 ms-1 transition-transform group-hover:translate-x-0.5" />
            </Button>
          )}
        </div>
      </Card.Footer>
    </Card>
  );
}
