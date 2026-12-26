"use client";

import type { ReactNode } from "react";

import { useState } from "react";
import { Button, Chip, Input } from "@heroui/react";

import { LoopyAvatar } from "./loopy-mascot";

export interface LoopyInlineRowProps {
  children: ReactNode;
  avatarSize?: number;
  avatarState?: "idle" | "wave";
  avatarLoop?: boolean;
  className?: string;
}

/**
 * Lightweight chat row featuring Loopy's animated circular white profile
 * avatar next to short, playful prose and inline HeroUI chips.
 */
export function LoopyInlineRow({
  children,
  avatarSize = 44,
  avatarState = "wave",
  avatarLoop = true,
  className = "",
}: LoopyInlineRowProps) {
  return (
    <div
      className={`flex items-start gap-2.5 text-start ${className}`.trim()}
      data-loopy-inline-row
    >
      <LoopyAvatar
        alt="لوپی"
        className="mt-0.5"
        loop={avatarLoop}
        size={avatarSize}
        state={avatarState}
      />
      <div className="min-w-0 flex-1 text-[15px] leading-[1.9] text-white [text-shadow:0_1px_3px_oklch(0_0_0/0.55)]">
        {children}
      </div>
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
