"use client";

import { useMemo, useRef, useState } from "react";
import { Button, InputGroup, Label, TextField } from "@heroui/react";
import { X } from "lucide-react";
import type { PublicQuestion, SlotDefinition } from "@/lib/contracts/content";
import { QuestionMediaBar } from "@/components/molecules/exercise/question-media-bar";
import { GermanCharBar } from "@/components/molecules/exercise/german-char-bar";
import type { ExerciseReviewState } from "./choice-exercise";

type TemplatePart =
  | { type: "text"; value: string }
  | { type: "slot"; id: string };

function parseTemplateParts(template: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  const regex = /\{\{([^{}\s]+)\}\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: template.slice(lastIndex, match.index) });
    }
    parts.push({ type: "slot", id: match[1]! });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < template.length) {
    parts.push({ type: "text", value: template.slice(lastIndex) });
  }

  return parts;
}

export interface FillBlankExerciseProps {
  question: PublicQuestion;
  textValue?: string;
  slotsValue?: Record<string, string>;
  onTextChange?: (nextText: string) => void;
  onSlotsChange?: (nextSlots: Record<string, string>) => void;
  videoUrl?: string;
  isDisabled?: boolean;
  reviewState?: ExerciseReviewState;
  className?: string;
}

export function FillBlankExercise({
  question,
  textValue = "",
  slotsValue = {},
  onTextChange,
  onSlotsChange,
  videoUrl,
  isDisabled = false,
  reviewState = "idle",
  className = "",
}: FillBlankExerciseProps) {
  const isSlotsMode =
    question.gradingType === "slots" &&
    Boolean(question.template) &&
    Boolean(question.slots && question.slots.length > 0);

  const slots = question.slots ?? [];
  const slotMap = useMemo(() => {
    const map = new Map<string, SlotDefinition>();
    for (const slot of slots) map.set(slot.id, slot);
    return map;
  }, [slots]);

  const [activeSlotId, setActiveSlotId] = useState<string | null>(
    slots[0]?.id ?? null,
  );
  const plainInputRef = useRef<HTMLInputElement | null>(null);
  const slotInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const activeSlotInputRef = useRef<HTMLInputElement | null>(null);

  const activeSlot = activeSlotId ? slotMap.get(activeSlotId) : undefined;
  if (activeSlot?.inputMode === "text") {
    activeSlotInputRef.current = slotInputRefs.current[activeSlot.id] ?? null;
  } else {
    activeSlotInputRef.current = null;
  }

  const templateParts = useMemo(
    () => (question.template ? parseTemplateParts(question.template) : []),
    [question.template],
  );

  const updateSlot = (slotId: string, value: string) => {
    if (!onSlotsChange) return;
    onSlotsChange({ ...slotsValue, [slotId]: value });
  };

  const clearSlot = (slotId: string) => {
    if (!onSlotsChange) return;
    const next = { ...slotsValue };
    delete next[slotId];
    onSlotsChange(next);
  };

  const hasAnyTextSlot = slots.some((slot) => slot.inputMode === "text");
  const focusedTextSlot =
    activeSlot?.inputMode === "text"
      ? activeSlot
      : slots.find((slot) => slot.inputMode === "text");
  const activeTextSlotRef = useRef<HTMLInputElement | null>(null);
  activeTextSlotRef.current = focusedTextSlot
    ? (slotInputRefs.current[focusedTextSlot.id] ?? null)
    : null;

  const sentenceFrameClass =
    reviewState === "correct"
      ? "border-success/50 bg-success/8"
      : reviewState === "wrong"
        ? "border-danger/50 bg-danger/8"
        : "border-separator/70 bg-surface-secondary/45";

  return (
    <div
      data-no-drag
      data-exercise-view="fill-blank"
      className={`flex flex-col gap-3.5 ${className}`.trim()}
    >
      {question.media && (
        <QuestionMediaBar
          media={question.media}
          videoUrl={videoUrl}
          isDisabled={isDisabled}
        />
      )}

      <div className="flex flex-col gap-1 text-start" dir="rtl">
        <p className="text-sm sm:text-[15px] font-semibold text-foreground leading-relaxed">
          {question.prompt}
        </p>
        {question.instruction && (
          <p className="text-xs text-muted leading-relaxed">{question.instruction}</p>
        )}
      </div>

      {!isSlotsMode ? (
        <div
          className="flex flex-col gap-2 rounded-2xl border border-separator/70 bg-surface-secondary/40 p-3"
          data-no-drag
        >
          <TextField
            value={textValue}
            onChange={(next) => onTextChange?.(next)}
            isDisabled={isDisabled}
          >
            <Label className="text-xs font-medium text-muted">پاسخ آلمانی</Label>
            <InputGroup>
              <InputGroup.Input
                ref={plainInputRef}
                dir="ltr"
                lang="de"
                autoComplete="off"
                spellCheck={false}
                data-no-drag
                style={{ fontFeatureSettings: "normal" }}
                className={`min-h-11 text-sm ${
                  reviewState === "correct"
                    ? "border-success/60"
                    : reviewState === "wrong"
                      ? "border-danger/60"
                      : ""
                }`}
                placeholder="Antwort eingeben..."
              />
            </InputGroup>
          </TextField>

          <GermanCharBar
            inputRef={plainInputRef}
            value={textValue}
            onChange={(next) => onTextChange?.(next)}
            isDisabled={isDisabled}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3" data-no-drag>
          <div
            dir="ltr"
            lang="de"
            style={{ fontFeatureSettings: "normal" }}
            className={`flex flex-wrap items-center gap-x-2 gap-y-2.5 rounded-2xl border p-4 text-[15px] font-medium leading-loose text-foreground transition-colors motion-reduce:transition-none ${sentenceFrameClass}`}
          >
            {templateParts.map((part, index) => {
              if (part.type === "text") {
                return <span key={`txt-${index}`}>{part.value}</span>;
              }
              const slot = slotMap.get(part.id);
              if (!slot) return null;
              const isActive = activeSlotId === slot.id;
              const currentValue = slotsValue[slot.id] ?? "";
              const displayLabel =
                slot.inputMode === "choice"
                  ? (slot.options?.find((opt) => opt.id === currentValue)?.text ??
                    slot.label ??
                    "___")
                  : currentValue || slot.label || "___";

              return (
                <Button
                  key={`slot-${slot.id}`}
                  aria-label={
                    currentValue
                      ? `${slot.label ?? slot.id}: ${displayLabel}`
                      : `جای خالی ${slot.label ?? slot.id}`
                  }
                  className={`inline-flex h-auto min-h-11 min-w-[4.5rem] items-center justify-center gap-1 rounded-xl border-2 px-3 py-1 text-sm font-semibold shadow-none transition-all motion-reduce:transition-none ${
                    isActive
                      ? "border-accent bg-accent/15 text-accent ring-2 ring-accent/25"
                      : currentValue
                        ? "border-separator bg-surface text-foreground hover:border-accent/50"
                        : "border-dashed border-separator bg-surface/70 text-muted hover:border-accent/40"
                  }`}
                  data-active={isActive ? "true" : "false"}
                  data-no-drag
                  data-slot-id={slot.id}
                  isDisabled={isDisabled}
                  size="sm"
                  variant="ghost"
                  onPress={() => {
                    if (isActive && currentValue) {
                      clearSlot(slot.id);
                      return;
                    }
                    setActiveSlotId(slot.id);
                    if (slot.inputMode === "text") {
                      slotInputRefs.current[slot.id]?.focus();
                    }
                  }}
                >
                  <span>{displayLabel}</span>
                  {currentValue && !isDisabled && (
                    <X className="size-3 shrink-0 opacity-60" aria-hidden="true" />
                  )}
                </Button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5" data-no-drag>
            {slots.map((slot) => {
              const isActive = activeSlotId === slot.id;
              const currentValue = slotsValue[slot.id] ?? "";

              if (slot.inputMode === "text") {
                return (
                  <div
                    key={slot.id}
                    className={`flex flex-col gap-2 rounded-2xl border p-3 transition-colors motion-reduce:transition-none ${
                      isActive
                        ? "border-accent/60 bg-accent/6"
                        : "border-separator/70 bg-surface-secondary/35"
                    }`}
                  >
                    <TextField
                      value={currentValue}
                      onChange={(next) => updateSlot(slot.id, next)}
                      isDisabled={isDisabled}
                    >
                      <Label className="text-xs font-medium text-muted">
                        {slot.label ?? slot.id}
                      </Label>
                      <InputGroup>
                        <InputGroup.Input
                          ref={(el: HTMLInputElement | null) => {
                            slotInputRefs.current[slot.id] = el;
                          }}
                          dir="ltr"
                          lang="de"
                          autoComplete="off"
                          spellCheck={false}
                          data-no-drag
                          data-slot-input={slot.id}
                          style={{ fontFeatureSettings: "normal" }}
                          onFocus={() => setActiveSlotId(slot.id)}
                          className="min-h-11 text-sm"
                          placeholder="..."
                        />
                      </InputGroup>
                    </TextField>

                    {focusedTextSlot?.id === slot.id && hasAnyTextSlot && (
                      <GermanCharBar
                        inputRef={activeTextSlotRef}
                        value={slotsValue[slot.id] ?? ""}
                        onChange={(next) => updateSlot(slot.id, next)}
                        isDisabled={isDisabled}
                      />
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={slot.id}
                  className={`flex flex-col gap-2 rounded-2xl border p-3 transition-colors motion-reduce:transition-none ${
                    isActive
                      ? "border-accent/60 bg-accent/6"
                      : "border-separator/70 bg-surface-secondary/35"
                  }`}
                >
                  <span className="text-start text-xs font-medium text-muted" dir="rtl">
                    انتخاب برای «{slot.label ?? slot.id}»
                  </span>
                  <div className="flex flex-wrap gap-2" dir="ltr">
                    {(slot.options ?? []).map((opt) => {
                      const selected = currentValue === opt.id;
                      return (
                        <Button
                          key={opt.id}
                          size="sm"
                          variant={selected ? "primary" : "secondary"}
                          isDisabled={isDisabled}
                          data-no-drag
                          onPress={() => {
                            setActiveSlotId(slot.id);
                            updateSlot(slot.id, opt.id);
                          }}
                          style={{ fontFeatureSettings: "normal" }}
                          className={`min-h-11 min-w-20 rounded-xl border px-4 text-sm font-semibold shadow-none transition-all motion-reduce:transition-none ${
                            selected
                              ? "border-accent bg-accent text-accent-foreground"
                              : "border-separator/70 bg-surface text-foreground hover:border-accent/50"
                          }`}
                        >
                          {opt.text}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
