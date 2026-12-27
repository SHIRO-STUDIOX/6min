"use client";

import type { ReactNode } from "react";

import { useState } from "react";
import { Button, Chip, Input } from "@heroui/react";

import { LoopyAvatar } from "./loopy-mascot";

export interface LoopyInlineRowProps {
  children: ReactNode;
  /** Optional interactive footer (chips or CTA buttons) rendered cleanly below the bubble. */
  footer?: ReactNode;
  tone?: "default" | "neutral" | "success" | "error";
  avatarSize?: number;
  avatarState?: "idle" | "wave";
  avatarLoop?: boolean;
  className?: string;
}

/**
 * Assistant chat row featuring Loopy's circular animated profile avatar
 * anchored to the bottom of the chat bubble with a 6px gap.
 * The bubble uses a full-pill radius matching the avatar diameter on single-line
 * messages and expands smoothly in height as multi-line text grows.
 */
export function LoopyInlineRow({
  children,
  footer,
  tone = "default",
  avatarSize = 42,
  avatarState = "wave",
  avatarLoop = true,
  className = "",
}: LoopyInlineRowProps) {
  const toneSurfaceClass =
    tone === "success"
      ? "bg-success-soft text-success-soft-foreground"
      : tone === "error"
        ? "bg-danger-soft text-danger-soft-foreground"
        : "bg-surface text-foreground";

  return (
    <div
      className={`flex flex-col gap-2 text-start ${className}`.trim()}
      data-loopy-inline-row
    >
      <div className="flex items-end gap-[6px]">
        <LoopyAvatar
          alt="لوپی"
          loop={avatarLoop}
          size={avatarSize}
          state={avatarState}
        />
        <div
          data-loopy-bubble
          className={`ios-squircle-bubble inline-flex h-auto w-fit flex-col justify-center break-words whitespace-pre-wrap border-0 px-4 py-2.5 text-[14.5px] leading-[1.75] shadow-none ${toneSurfaceClass}`}
          style={{
            maxWidth: `calc(100% - ${avatarSize + 6}px)`,
            minHeight: avatarSize,
          }}
        >
          {children}
        </div>
      </div>
      {footer && (
        <div
          className="flex flex-wrap items-center gap-2"
          style={{ paddingInlineStart: avatarSize + 6 }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}

export interface InlineChipInputProps {
  value: string;
  placeholder: string;
  submitLabel?: string;
  ariaLabel: string;
  onSubmit: (cleanValue: string) => void;
}

/**
 * Inline pill-shaped HeroUI Input paired with a tiny chip-sized submit Button
 * right next to Loopy's question. After submission, it becomes an editable Chip.
 */
export function InlineChipInput({
  value,
  placeholder,
  submitLabel = "ثبت",
  ariaLabel,
  onSubmit,
}: InlineChipInputProps) {
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(!value.trim());

  const cleanDraft = draft.trim();

  const handleSave = () => {
    if (!cleanDraft) return;
    onSubmit(cleanDraft);
    setEditing(false);
  };

  if (!editing && value.trim()) {
    return (
      <span className="inline-flex align-middle">
        <Button
          aria-label={`ویرایش ${ariaLabel}`}
          className="h-auto min-h-0 rounded-2xl border-0 bg-transparent p-0 shadow-none"
          size="sm"
          variant="ghost"
          onPress={() => {
            setDraft(value);
            setEditing(true);
          }}
        >
          <Chip color="default" size="lg" variant="secondary">
            <Chip.Label>{value} ✎</Chip.Label>
          </Chip>
        </Button>
      </span>
    );
  }

  return (
    <span
      className="inline-flex max-w-full flex-wrap items-center gap-1.5 align-middle"
      data-no-drag
    >
      <Input
        aria-label={ariaLabel}
        autoComplete="off"
        className="h-7 min-h-7 w-32 rounded-2xl border-0 bg-default-soft px-3 py-1 text-sm font-medium leading-5 text-default-soft-foreground shadow-none placeholder:opacity-70 focus:outline-2 focus:outline-offset-1 focus:outline-accent/60"
        dir="rtl"
        maxLength={24}
        placeholder={placeholder}
        type="text"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            handleSave();
          }
        }}
      />
      <Button
        className="h-auto min-h-0 w-fit min-w-0 shrink-0 rounded-2xl border-0 bg-transparent p-0 shadow-none transition-opacity disabled:opacity-45"
        data-inline-chip-submit
        isDisabled={!cleanDraft}
        size="sm"
        variant="ghost"
        onPress={handleSave}
      >
        <Chip color="accent" size="lg" variant="primary">
          <Chip.Label>{submitLabel}</Chip.Label>
        </Chip>
      </Button>
    </span>
  );
}

export interface InlineChipOption {
  id: string;
  label: string;
}

export interface InlineChoiceChipsProps {
  options: InlineChipOption[];
  selectedId?: string | null;
  onSelect: (optionId: string) => void;
  ariaLabel?: string;
}

/**
 * Interactive choice row rendering official HeroUI v3 <Chip> components.
 */
export function InlineChoiceChips({
  options,
  selectedId = null,
  onSelect,
  ariaLabel,
}: InlineChoiceChipsProps) {
  return (
    <div
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-2"
      data-no-drag
      role="group"
    >
      {options.map((option) => {
        const isSelected = selectedId === option.id;

        return (
          <Button
            key={option.id}
            aria-pressed={isSelected}
            className="h-auto min-h-0 w-fit min-w-0 rounded-2xl border-0 bg-transparent p-0 shadow-none transition-transform active:scale-95 motion-reduce:transition-none"
            size="sm"
            variant="ghost"
            onPress={() => onSelect(option.id)}
          >
            <Chip
              color={isSelected ? "accent" : "default"}
              size="lg"
              variant={isSelected ? "primary" : "secondary"}
            >
              <Chip.Label>{option.label}</Chip.Label>
            </Chip>
          </Button>
        );
      })}
    </div>
  );
}
