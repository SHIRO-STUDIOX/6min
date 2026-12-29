"use client";

import type { ReactNode } from "react";

import { useState } from "react";
import { Button, Chip, Input, Popover } from "@heroui/react";
import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { m, useReducedMotion } from "motion/react";

import { LoopyAvatar } from "./loopy-mascot";

export interface MadLibsOption {
  id: string;
  label: string;
  dir?: "ltr" | "rtl";
}

export interface MadLibsCanvasProps {
  children: ReactNode;
  title?: string;
  confirmAriaLabel?: string;
  canConfirm?: boolean;
  confirmState?: "idle" | "success" | "error";
  onConfirm: () => void;
  footerHint?: ReactNode;
  className?: string;
  bare?: boolean;
}

/**
 * Clean solid opaque sentence stage using official HeroUI v3 Chips inline on
 * the sentence baseline, paired with a single circular ✓ confirm button.
 */
export function MadLibsCanvas({
  children,
  title,
  confirmAriaLabel = "تأیید و ادامه",
  canConfirm = true,
  confirmState = "idle",
  onConfirm,
  footerHint,
  className = "",
  bare = false,
}: MadLibsCanvasProps) {
  return (
    <div
      className={`${
        bare
          ? "relative flex w-full flex-col gap-5 bg-transparent p-0 text-foreground"
          : "ios-squircle-card relative flex w-full flex-col gap-5 border-0 bg-surface p-6 pb-7 text-foreground shadow-none"
      } ${className}`.trim()}
      data-madlibs-canvas
      dir="rtl"
    >
      {title && (
        <p className="text-center text-xs font-semibold text-muted">{title}</p>
      )}

      <div className="min-h-[120px] text-start text-lg leading-[2.3] font-medium text-foreground sm:text-xl sm:leading-[2.3]">
        {children}
      </div>

      <div className="flex items-end justify-between gap-3 pt-1">
        <div className="min-w-0 flex-1 text-xs leading-relaxed text-muted">
          {footerHint}
        </div>

        <Button
          isIconOnly
          aria-label={confirmAriaLabel}
          className={`size-11 min-h-11 min-w-11 shrink-0 rounded-full border-0 shadow-none transition-transform active:scale-95 motion-reduce:transition-none ${
            confirmState === "success"
              ? "bg-success text-success-foreground"
              : confirmState === "error"
                ? "bg-danger text-danger-foreground"
                : "bg-accent text-accent-foreground"
          }`}
          data-madlibs-confirm
          isDisabled={!canConfirm}
          variant="primary"
          onPress={onConfirm}
        >
          <Check aria-hidden="true" className="size-5 stroke-[2.5]" />
        </Button>
      </div>
    </div>
  );
}

export interface MadLibsTextSlotProps {
  value: string;
  placeholder: string;
  ariaLabel: string;
  dir?: "rtl" | "ltr";
  lang?: string;
  maxLength?: number;
  status?: "idle" | "correct" | "wrong";
  onChange: (next: string) => void;
  onEnter?: () => void;
}

/**
 * Inline editable text input styled to match official HeroUI v3 Chip (size lg).
 */
export function MadLibsTextSlot({
  value,
  placeholder,
  ariaLabel,
  dir = "rtl",
  lang,
  maxLength = 20,
  status = "idle",
  onChange,
  onEnter,
}: MadLibsTextSlotProps) {
  const charCount = Math.max(value.length, placeholder.length, 4);
  const widthCh = Math.min(charCount + 3, 15);

  const toneClass =
    status === "correct"
      ? "bg-success-soft text-success-soft-foreground"
      : status === "wrong"
        ? "bg-danger-soft text-danger-soft-foreground"
        : "bg-default-soft text-default-soft-foreground focus:outline-2 focus:outline-offset-1 focus:outline-accent/60";

  return (
    <span className="mx-1 inline-flex align-middle" data-no-drag>
      <Input
        aria-label={ariaLabel}
        autoComplete="off"
        className={`h-7 min-h-7 rounded-2xl border-0 px-3 py-1 text-center text-sm font-medium leading-5 shadow-none transition-colors placeholder:opacity-70 ${toneClass}`}
        data-madlibs-text-slot
        dir={dir}
        lang={lang}
        maxLength={maxLength}
        placeholder={placeholder}
        spellCheck={false}
        style={{
          fontFeatureSettings: dir === "ltr" ? "normal" : undefined,
          width: `${widthCh}ch`,
        }}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onEnter) {
            e.preventDefault();
            onEnter();
          }
        }}
      />
    </span>
  );
}

export interface MadLibsPickerTokenProps {
  options: MadLibsOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  ariaLabel: string;
  color?: "default" | "accent" | "success" | "warning" | "danger";
  variant?: "primary" | "secondary" | "soft" | "tertiary";
  status?: "idle" | "correct" | "wrong";
  showChevron?: boolean;
  dir?: "rtl" | "ltr";
}

/**
 * Interactive inline token rendering an official HeroUI v3 <Chip> inside a
 * transparent <Button> trigger with a lightweight <Popover> Chip selector.
 */
export function MadLibsPickerToken({
  options,
  selectedId,
  onSelect,
  ariaLabel,
  color = "accent",
  variant = "soft",
  status = "idle",
  showChevron = true,
  dir = "rtl",
}: MadLibsPickerTokenProps) {
  const [open, setOpen] = useState(false);
  const selected =
    options.find((item) => item.id === selectedId) ?? options[0]!;
  const effectiveDir = selected.dir ?? dir;

  const chipColor =
    status === "correct"
      ? "success"
      : status === "wrong"
        ? "danger"
        : color;
  const chipVariant = status === "idle" ? variant : "soft";

  return (
    <span className="mx-1 inline-flex align-middle" data-no-drag>
      <Popover isOpen={open} onOpenChange={setOpen}>
        <Button
          aria-label={ariaLabel}
          className="h-auto min-h-0 w-fit min-w-0 rounded-2xl border-0 bg-transparent p-0 shadow-none transition-transform active:scale-95 motion-reduce:transition-none"
          data-madlibs-picker={ariaLabel}
          size="sm"
          variant="ghost"
        >
          <Chip color={chipColor} size="lg" variant={chipVariant}>
            {status === "correct" && (
              <Check aria-hidden="true" className="size-3.5 shrink-0" />
            )}
            <Chip.Label
              dir={effectiveDir}
              lang={effectiveDir === "ltr" ? "de" : "fa"}
              style={
                effectiveDir === "ltr"
                  ? { fontFeatureSettings: "normal" }
                  : undefined
              }
            >
              {selected.label}
            </Chip.Label>
            {showChevron && (
              <ChevronDown
                aria-hidden="true"
                className="size-3.5 shrink-0 opacity-80"
              />
            )}
          </Chip>
        </Button>

        <Popover.Content className="ios-squircle-surface border-0 bg-surface p-2.5 shadow-none">
          <Popover.Dialog className="flex flex-wrap gap-2" dir="rtl">
            {options.map((opt) => {
              const active = opt.id === selectedId;
              const optDir = opt.dir ?? dir;

              return (
                <Button
                  key={opt.id}
                  aria-pressed={active}
                  className="h-auto min-h-0 w-fit min-w-0 rounded-2xl border-0 bg-transparent p-0 shadow-none"
                  size="sm"
                  variant="ghost"
                  onPress={() => {
                    onSelect(opt.id);
                    setOpen(false);
                  }}
                >
                  <Chip
                    color={active ? chipColor : "default"}
                    size="lg"
                    variant={active ? "primary" : "soft"}
                  >
                    <Chip.Label
                      dir={optDir}
                      lang={optDir === "ltr" ? "de" : "fa"}
                      style={
                        optDir === "ltr"
                          ? { fontFeatureSettings: "normal" }
                          : undefined
                      }
                    >
                      {opt.label}
                    </Chip.Label>
                  </Chip>
                </Button>
              );
            })}
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </span>
  );
}

export interface MadLibsActionTokenProps {
  label: string;
  onPress: () => void;
  ariaLabel?: string;
}

/**
 * Official HeroUI v3 <Chip> action token with trailing arrow icon.
 */
export function MadLibsActionToken({
  label,
  onPress,
  ariaLabel,
}: MadLibsActionTokenProps) {
  return (
    <span className="mx-1 inline-flex align-middle" data-no-drag>
      <Button
        aria-label={ariaLabel ?? label}
        className="h-auto min-h-0 w-fit min-w-0 rounded-2xl border-0 bg-transparent p-0 shadow-none transition-transform active:scale-95 motion-reduce:transition-none"
        data-madlibs-action
        size="sm"
        variant="ghost"
        onPress={onPress}
      >
        <Chip color="default" size="lg" variant="secondary">
          <Chip.Label className="font-tabular">{label}</Chip.Label>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
        </Chip>
      </Button>
    </span>
  );
}

const BURST_PARTICLES = [
  { x: -24, y: -26, emoji: "✨" },
  { x: 22, y: -24, emoji: "🎉" },
  { x: -28, y: 4, emoji: "⭐" },
  { x: 26, y: 2, emoji: "🎊" },
  { x: 0, y: -32, emoji: "💜" },
];

export interface MadLibsBurstStickerProps {
  emoji?: string;
  ariaLabel?: string;
  onBurst?: () => void;
}

/**
 * Celebratory sticker wrapped inside an official soft HeroUI v3 <Chip>.
 */
export function MadLibsBurstSticker({
  emoji = "🎉",
  ariaLabel = "جشن و انیمیشن",
  onBurst,
}: MadLibsBurstStickerProps) {
  const prefersReduced = useReducedMotion();
  const [burstId, setBurstId] = useState(0);

  return (
    <span
      className="relative mx-1 inline-flex items-center justify-center align-middle"
      data-no-drag
    >
      <Button
        aria-label={ariaLabel}
        className="h-auto min-h-0 w-fit min-w-0 rounded-2xl border-0 bg-transparent p-0 shadow-none transition-transform hover:scale-105 active:scale-95 motion-reduce:transition-none"
        data-madlibs-burst
        size="sm"
        variant="ghost"
        onPress={() => {
          setBurstId((n) => n + 1);
          onBurst?.();
        }}
      >
        <Chip color="warning" size="lg" variant="soft">
          <Chip.Label aria-hidden="true">{emoji}</Chip.Label>
        </Chip>
      </Button>

      {!prefersReduced && burstId > 0 && (
        <span
          key={burstId}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {BURST_PARTICLES.map((p, idx) => (
            <m.span
              key={idx}
              animate={{ opacity: 0, scale: 1.15, x: p.x, y: p.y }}
              className="absolute text-sm select-none"
              initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
              transition={{ duration: 0.72, ease: "easeOut" }}
            >
              {p.emoji}
            </m.span>
          ))}
        </span>
      )}
    </span>
  );
}

const CHOICE_OPTIONS: MadLibsOption[] = [
  { dir: "ltr", id: "du", label: "Wie heißt du?" },
  { dir: "ltr", id: "sie", label: "Wie heißen Sie?" },
];

const VERB_OPTIONS: MadLibsOption[] = [
  { dir: "ltr", id: "stehe", label: "stehe" },
  { dir: "ltr", id: "stehst", label: "stehst" },
];

/**
 * Interactive test card inside Lesson 01 demonstrating official HeroUI v3
 * <Chip> tokens inline inside mixed Persian/German sentences.
 */
export function InlineExerciseMadLibsSample({
  onClose,
}: {
  onClose?: () => void;
}) {
  const [formalPick, setFormalPick] = useState("du");
  const [verbPick, setVerbPick] = useState("stehst");
  const [prefix, setPrefix] = useState("");
  const [checked, setChecked] = useState(false);

  const formalOk = formalPick === "sie";
  const verbOk = verbPick === "stehe";
  const prefixOk = prefix.trim().toLowerCase() === "auf";
  const allOk = formalOk && verbOk && prefixOk;

  const handleCheck = () => {
    setChecked(true);
  };

  const resetChecked = () => {
    if (checked) setChecked(false);
  };

  return (
    <div className="flex flex-col gap-2.5" data-madlibs-exercise-demo>
      <div className="flex items-end justify-between gap-2">
        <div className="flex items-end gap-[6px]">
          <LoopyAvatar loop={allOk} size={36} state="wave" />
          <p className="ios-squircle-bubble-sm inline-flex min-h-[36px] items-center border-0 bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-none">
            تست جمله‌ساز با Chip رسمی HeroUI ✨
          </p>
        </div>
        {onClose && (
          <Button
            className="h-auto min-h-0 rounded-2xl border-0 bg-transparent p-0 shadow-none"
            size="sm"
            variant="ghost"
            onPress={onClose}
          >
            <Chip color="default" size="md" variant="secondary">
              <Chip.Label>بستن</Chip.Label>
            </Chip>
          </Button>
        )}
      </div>

      <MadLibsCanvas
        confirmAriaLabel="بررسی جمله‌ها"
        confirmState={!checked ? "idle" : allOk ? "success" : "error"}
        footerHint={
          !checked ? (
            <span>روی چیپ‌ها بزن تا انتخاب کنی، بعد تیک آبی رو بزن</span>
          ) : allOk ? (
            <Chip color="success" size="md" variant="soft">
              <Check aria-hidden="true" className="size-3.5" />
              <Chip.Label>ایوللل! هر دو جمله دقیق درست شدن 🎉</Chip.Label>
            </Chip>
          ) : (
            <Chip color="danger" size="md" variant="soft">
              <Chip.Label>
                {!formalOk
                  ? "برای غریبه از «Sie» استفاده کن!"
                  : !verbOk
                    ? "برای «ich» صرف فعل می‌شه «stehe»."
                    : "پیشوند فعل aufstehen ته جمله «auf» می‌شه."}
              </Chip.Label>
            </Chip>
          )
        }
        onConfirm={handleCheck}
      >
        <p className="mb-2">
          به یه غریبه تو محیط رسمی می‌گم
          <MadLibsPickerToken
            ariaLabel="انتخاب عبارت رسمی"
            color="accent"
            options={CHOICE_OPTIONS}
            selectedId={formalPick}
            status={checked ? (formalOk ? "correct" : "wrong") : "idle"}
            variant="soft"
            onSelect={(id) => {
              resetChecked();
              setFormalPick(id);
            }}
          />
          <MadLibsBurstSticker
            ariaLabel="تشویق"
            emoji={allOk ? "🥳" : "🎉"}
          />
        </p>

        <p
          className="text-start"
          dir="ltr"
          lang="de"
          style={{ fontFeatureSettings: "normal" }}
        >
          Ich
          <MadLibsPickerToken
            ariaLabel="انتخاب فعل"
            color="warning"
            dir="ltr"
            options={VERB_OPTIONS}
            selectedId={verbPick}
            status={checked ? (verbOk ? "correct" : "wrong") : "idle"}
            variant="soft"
            onSelect={(id) => {
              resetChecked();
              setVerbPick(id);
            }}
          />
          um 7 Uhr
          <MadLibsTextSlot
            ariaLabel="پیشوند فعل"
            dir="ltr"
            lang="de"
            maxLength={10}
            placeholder="auf?"
            status={checked ? (prefixOk ? "correct" : "wrong") : "idle"}
            value={prefix}
            onChange={(val) => {
              resetChecked();
              setPrefix(val);
            }}
            onEnter={handleCheck}
          />
          .
        </p>
      </MadLibsCanvas>
    </div>
  );
}
