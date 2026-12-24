"use client";

import type {
  LofiChoiceExercise,
  LofiContextResponseExercise,
  LofiExercise,
  LofiFillBlankExercise,
  LofiGrammarOrderExercise,
  LofiVocabularyMatchExercise,
} from "./lofi-mock-data";

import { useState } from "react";
import { Button } from "@heroui/react";

export interface LofiExerciseWidgetProps {
  exercise: LofiExercise;
  isSolved: boolean;
  onSubmitAnswer: (payload: {
    isCorrect: boolean;
    summaryText: string;
    ltrSummary?: string;
  }) => void;
}

function ChoiceWidget({
  exercise,
  isSolved,
  onSubmitAnswer,
}: {
  exercise: LofiChoiceExercise;
  isSolved: boolean;
  onSubmitAnswer: LofiExerciseWidgetProps["onSubmitAnswer"];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedId, setCheckedId] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!selectedId) return;
    const picked = exercise.options.find((o) => o.id === selectedId);
    const isCorrect = selectedId === exercise.correctOptionId;

    setCheckedId(selectedId);
    onSubmitAnswer({
      isCorrect,
      ltrSummary: picked?.text,
      summaryText: picked?.text ?? selectedId,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium leading-relaxed text-foreground">
        {exercise.promptFa}
      </p>

      <div className="flex flex-col gap-2" role="group">
        {exercise.options.map((opt) => {
          const isSelected = selectedId === opt.id;
          const isChecked = checkedId === opt.id;
          const isRight = isChecked && opt.id === exercise.correctOptionId;
          const isWrong = isChecked && opt.id !== exercise.correctOptionId;
          const looksGerman = /^[A-Za-zÄÖÜäöüß\s.,!?-]+$/.test(opt.text);

          return (
            <Button
              key={opt.id}
              aria-pressed={isSelected}
              className={`min-h-11 w-full justify-start rounded-2xl border-0 px-4 py-2.5 text-start shadow-none transition-colors motion-reduce:transition-none ${
                isRight
                  ? "bg-success/15 text-success"
                  : isWrong
                    ? "bg-danger/15 text-danger"
                    : isSelected
                      ? "bg-foreground text-background"
                      : "bg-surface-secondary text-foreground hover:bg-surface-tertiary"
              }`}
              isDisabled={isSolved}
              size="sm"
              variant="secondary"
              onPress={() => {
                setSelectedId(opt.id);
                setCheckedId(null);
              }}
            >
              <span
                className="text-sm font-medium"
                dir={looksGerman ? "ltr" : "rtl"}
                lang={looksGerman ? "de" : "fa"}
                style={
                  looksGerman ? { fontFeatureSettings: "normal" } : undefined
                }
              >
                {opt.text}
              </span>
            </Button>
          );
        })}
      </div>

      {!isSolved && (
        <Button
          className="min-h-11 self-end rounded-2xl border-0 bg-foreground px-5 text-xs font-semibold text-background shadow-none disabled:opacity-40"
          isDisabled={!selectedId}
          size="sm"
          variant="primary"
          onPress={handleSubmit}
        >
          بررسی
        </Button>
      )}
    </div>
  );
}

function VocabularyMatchWidget({
  exercise,
  isSolved,
  onSubmitAnswer,
}: {
  exercise: LofiVocabularyMatchExercise;
  isSolved: boolean;
  onSubmitAnswer: LofiExerciseWidgetProps["onSubmitAnswer"];
}) {
  const [selectedDe, setSelectedDe] = useState<string | null>(null);
  const [matched, setMatched] = useState<Record<string, string>>({});
  const [wrongChecked, setWrongChecked] = useState(false);

  const faOrder = [...exercise.pairs].reverse();

  const handleSelectFa = (faPairId: string) => {
    if (!selectedDe || isSolved) return;
    setWrongChecked(false);
    setMatched((prev) => {
      const next: Record<string, string> = {};

      Object.entries(prev).forEach(([k, v]) => {
        if (k !== selectedDe && v !== faPairId) {
          next[k] = v;
        }
      });
      next[selectedDe] = faPairId;

      return next;
    });
    setSelectedDe(null);
  };

  const handleRemovePair = (deId: string) => {
    if (isSolved) return;
    setWrongChecked(false);
    setMatched((prev) => {
      const next = { ...prev };

      delete next[deId];

      return next;
    });
  };

  const pairedCount = Object.keys(matched).length;
  const allPaired = pairedCount === exercise.pairs.length;

  const handleCheck = () => {
    const isCorrect = exercise.pairs.every((p) => matched[p.id] === p.id);

    setWrongChecked(!isCorrect);
    onSubmitAnswer({
      isCorrect,
      summaryText: isCorrect
        ? `تطبیق ${pairedCount} جفت واژه`
        : "ترکیب نادرست جفت‌ها",
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium leading-relaxed text-foreground">
        {exercise.promptFa}
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-2">
          {exercise.pairs.map((pair) => {
            const isSelected = selectedDe === pair.id;
            const pairedFaId = matched[pair.id];
            const pairNumber = pairedFaId
              ? Object.keys(matched).indexOf(pair.id) + 1
              : null;
            const isWrong = wrongChecked && pairedFaId !== pair.id;

            return (
              <Button
                key={pair.id}
                aria-pressed={isSelected}
                className={`min-h-11 w-full justify-between rounded-2xl border-0 px-3 text-xs font-medium shadow-none ${
                  isSolved
                    ? "bg-success/15 text-success"
                    : isWrong
                      ? "bg-danger/15 text-danger"
                      : isSelected
                        ? "bg-foreground text-background"
                        : pairedFaId
                          ? "bg-surface-tertiary text-foreground"
                          : "bg-surface-secondary text-foreground"
                }`}
                dir="ltr"
                isDisabled={isSolved}
                lang="de"
                size="sm"
                style={{ fontFeatureSettings: "normal" }}
                variant="secondary"
                onPress={() => {
                  if (pairedFaId && !isSelected) {
                    handleRemovePair(pair.id);
                  } else {
                    setSelectedDe(isSelected ? null : pair.id);
                  }
                }}
              >
                <span>{pair.de}</span>
                {pairNumber && (
                  <span className="font-tabular text-[11px] opacity-70">
                    {pairNumber}
                  </span>
                )}
              </Button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2">
          {faOrder.map((pair) => {
            const matchedDeId = Object.keys(matched).find(
              (k) => matched[k] === pair.id,
            );
            const pairNumber = matchedDeId
              ? Object.keys(matched).indexOf(matchedDeId) + 1
              : null;
            const isWrong =
              wrongChecked && matchedDeId && matchedDeId !== pair.id;

            return (
              <Button
                key={`fa-${pair.id}`}
                className={`min-h-11 w-full justify-between rounded-2xl border-0 px-3 text-xs font-medium shadow-none ${
                  isSolved
                    ? "bg-success/15 text-success"
                    : isWrong
                      ? "bg-danger/15 text-danger"
                      : matchedDeId
                        ? "bg-surface-tertiary text-foreground"
                        : "bg-surface-secondary text-foreground"
                }`}
                isDisabled={isSolved}
                size="sm"
                variant="secondary"
                onPress={() => {
                  if (matchedDeId && !selectedDe) {
                    handleRemovePair(matchedDeId);
                  } else {
                    handleSelectFa(pair.id);
                  }
                }}
              >
                <span>{pair.fa}</span>
                {pairNumber && (
                  <span className="font-tabular text-[11px] opacity-70">
                    {pairNumber}
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      </div>

      {!isSolved && (
        <div className="flex items-center justify-between gap-2">
          <span className="font-tabular text-xs text-muted">
            {pairedCount} / {exercise.pairs.length}
          </span>
          <Button
            className="min-h-11 rounded-2xl border-0 bg-foreground px-5 text-xs font-semibold text-background shadow-none disabled:opacity-40"
            isDisabled={!allPaired}
            size="sm"
            variant="primary"
            onPress={handleCheck}
          >
            بررسی
          </Button>
        </div>
      )}
    </div>
  );
}

function GrammarOrderWidget({
  exercise,
  isSolved,
  onSubmitAnswer,
}: {
  exercise: LofiGrammarOrderExercise;
  isSolved: boolean;
  onSubmitAnswer: LofiExerciseWidgetProps["onSubmitAnswer"];
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [lastResult, setLastResult] = useState<"idle" | "correct" | "wrong">(
    "idle",
  );

  const handleCheck = () => {
    const isCorrect = exercise.acceptedOrders.some(
      (order) =>
        order.length === picked.length &&
        order.every((tokenId, idx) => tokenId === picked[idx]),
    );
    const sentence = picked
      .map((id) => exercise.tokens.find((t) => t.id === id)?.text ?? id)
      .join(" ");

    setLastResult(isCorrect ? "correct" : "wrong");
    onSubmitAnswer({
      isCorrect,
      ltrSummary: sentence,
      summaryText: sentence,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium leading-relaxed text-foreground">
        {exercise.promptFa}
      </p>

      <div
        className={`flex min-h-14 flex-wrap items-center gap-2 rounded-2xl p-3 ${
          isSolved || lastResult === "correct"
            ? "bg-success/15"
            : lastResult === "wrong"
              ? "bg-danger/15"
              : "bg-surface-secondary"
        }`}
        dir="ltr"
        lang="de"
        style={{ fontFeatureSettings: "normal" }}
      >
        {picked.length === 0 ? (
          <span className="w-full text-center text-xs text-muted" dir="rtl">
            کلمات را به ترتیب انتخاب کن
          </span>
        ) : (
          picked.map((id) => {
            const label = exercise.tokens.find((t) => t.id === id)?.text ?? id;

            return (
              <Button
                key={id}
                aria-label={`حذف ${label}`}
                className="min-h-11 rounded-xl border-0 bg-foreground px-3.5 text-sm font-medium text-background shadow-none"
                isDisabled={isSolved}
                size="sm"
                variant="primary"
                onPress={() => {
                  setPicked((prev) => prev.filter((item) => item !== id));
                  setLastResult("idle");
                }}
              >
                {label}
              </Button>
            );
          })
        )}
      </div>

      <div
        className="flex flex-wrap gap-2"
        dir="ltr"
        lang="de"
        style={{ fontFeatureSettings: "normal" }}
      >
        {exercise.tokens.map((token) => {
          const used = picked.includes(token.id);

          if (used) {
            return (
              <span
                key={`ghost-${token.id}`}
                aria-hidden="true"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-surface-secondary/40 px-3.5 text-sm font-medium text-transparent select-none"
              >
                {token.text}
              </span>
            );
          }

          return (
            <Button
              key={token.id}
              className="min-h-11 rounded-xl border-0 bg-surface-secondary px-3.5 text-sm font-medium text-foreground shadow-none hover:bg-surface-tertiary"
              isDisabled={isSolved}
              size="sm"
              variant="secondary"
              onPress={() => {
                setPicked((prev) => [...prev, token.id]);
                setLastResult("idle");
              }}
            >
              {token.text}
            </Button>
          );
        })}
      </div>

      {!isSolved && (
        <div className="flex items-center justify-end gap-2">
          {picked.length > 0 && (
            <Button
              className="min-h-11 rounded-2xl border-0 bg-surface-secondary px-4 text-xs text-muted shadow-none hover:text-foreground"
              size="sm"
              variant="secondary"
              onPress={() => {
                setPicked([]);
                setLastResult("idle");
              }}
            >
              پاک کردن
            </Button>
          )}
          <Button
            className="min-h-11 rounded-2xl border-0 bg-foreground px-5 text-xs font-semibold text-background shadow-none disabled:opacity-40"
            isDisabled={picked.length !== exercise.tokens.length}
            size="sm"
            variant="primary"
            onPress={handleCheck}
          >
            بررسی
          </Button>
        </div>
      )}
    </div>
  );
}

function FillBlankWidget({
  exercise,
  isSolved,
  onSubmitAnswer,
}: {
  exercise: LofiFillBlankExercise;
  isSolved: boolean;
  onSubmitAnswer: LofiExerciseWidgetProps["onSubmitAnswer"];
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [activeSlotId, setActiveSlotId] = useState<string>(
    exercise.slots[0]?.id ?? "",
  );
  const [lastResult, setLastResult] = useState<"idle" | "correct" | "wrong">(
    "idle",
  );

  const parts = exercise.templateDe.split(/(\{\{[^}]+\}\})/g);
  const allFilled = exercise.slots.every((s) => (values[s.id] ?? "").trim());

  const handleCheck = () => {
    const isCorrect = exercise.slots.every(
      (s) =>
        (values[s.id] ?? "").trim().toLowerCase() ===
        s.correctValue.toLowerCase(),
    );
    const rendered = exercise.templateDe.replace(/\{\{([^}]+)\}\}/g, (_, id) =>
      (values[id] ?? "___").trim(),
    );

    setLastResult(isCorrect ? "correct" : "wrong");
    onSubmitAnswer({
      isCorrect,
      ltrSummary: rendered,
      summaryText: rendered,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium leading-relaxed text-foreground">
        {exercise.promptFa}
      </p>

      <div
        className={`flex flex-wrap items-center gap-2 rounded-2xl p-3.5 text-sm font-medium ${
          isSolved || lastResult === "correct"
            ? "bg-success/15"
            : lastResult === "wrong"
              ? "bg-danger/15"
              : "bg-surface-secondary"
        }`}
        dir="ltr"
        lang="de"
        style={{ fontFeatureSettings: "normal" }}
      >
        {parts.map((part, idx) => {
          const match = part.match(/^\{\{([^}]+)\}\}$/);

          if (!match) return <span key={`t-${idx}`}>{part}</span>;
          const slotId = match[1]!;
          const slot = exercise.slots.find((s) => s.id === slotId);
          const current = (values[slotId] ?? "").trim();
          const isActive = activeSlotId === slotId;

          return (
            <button
              key={`s-${slotId}`}
              className={`inline-flex min-h-9 min-w-[4.25rem] items-center justify-center rounded-xl border-0 px-3 text-sm font-semibold ${
                isActive
                  ? "bg-foreground text-background"
                  : current
                    ? "bg-surface-tertiary text-foreground"
                    : "bg-surface text-muted"
              }`}
              disabled={isSolved}
              type="button"
              onClick={() => setActiveSlotId(slotId)}
            >
              {current || slot?.label || "___"}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2.5">
        {exercise.slots.map((slot) => {
          const val = values[slot.id] ?? "";

          if (slot.mode === "choice") {
            return (
              <div
                key={slot.id}
                className="flex flex-wrap items-center gap-2"
                dir="ltr"
                lang="de"
                style={{ fontFeatureSettings: "normal" }}
              >
                {(slot.options ?? []).map((opt) => {
                  const selected = val === opt.id;

                  return (
                    <Button
                      key={opt.id}
                      aria-pressed={selected}
                      className={`min-h-11 rounded-2xl border-0 px-4 text-sm font-medium shadow-none ${
                        selected
                          ? "bg-foreground text-background"
                          : "bg-surface-secondary text-foreground hover:bg-surface-tertiary"
                      }`}
                      isDisabled={isSolved}
                      size="sm"
                      variant="secondary"
                      onPress={() => {
                        setActiveSlotId(slot.id);
                        setLastResult("idle");
                        setValues((prev) => ({ ...prev, [slot.id]: opt.id }));
                      }}
                    >
                      {opt.text}
                    </Button>
                  );
                })}
              </div>
            );
          }

          return (
            <input
              key={slot.id}
              aria-label={slot.label}
              autoComplete="off"
              className="min-h-11 w-full rounded-2xl border-0 bg-surface-secondary px-4 text-sm text-foreground placeholder:text-muted focus:bg-surface-tertiary focus:outline-none"
              dir="ltr"
              disabled={isSolved}
              lang="de"
              placeholder={slot.label}
              spellCheck={false}
              style={{ fontFeatureSettings: "normal" }}
              type="text"
              value={val}
              onChange={(event) => {
                setLastResult("idle");
                setValues((prev) => ({
                  ...prev,
                  [slot.id]: event.target.value,
                }));
              }}
              onFocus={() => setActiveSlotId(slot.id)}
            />
          );
        })}
      </div>

      {!isSolved && (
        <Button
          className="min-h-11 self-end rounded-2xl border-0 bg-foreground px-5 text-xs font-semibold text-background shadow-none disabled:opacity-40"
          isDisabled={!allFilled}
          size="sm"
          variant="primary"
          onPress={handleCheck}
        >
          بررسی
        </Button>
      )}
    </div>
  );
}

function ContextResponseWidget({
  exercise,
  isSolved,
}: {
  exercise: LofiContextResponseExercise;
  isSolved: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        className="flex flex-col gap-1 rounded-2xl bg-surface-secondary p-3.5"
        dir="ltr"
        lang="de"
        style={{ fontFeatureSettings: "normal" }}
      >
        {exercise.dialogue.map((turn, idx) => (
          <p
            key={`${turn.speaker}-${idx}`}
            className="text-sm font-medium text-foreground"
          >
            <span className="me-2 text-xs text-muted">{turn.speaker}:</span>
            {turn.text}
          </p>
        ))}
      </div>

      <p className="text-sm font-medium leading-relaxed text-foreground">
        {exercise.promptFa}
      </p>

      <p className="text-xs text-muted">
        {isSolved
          ? "پاسخ ثبت شد."
          : "از نوار پایین متن بنویس یا ویس تستی بفرست."}
      </p>
    </div>
  );
}

export function LofiExerciseWidget({
  exercise,
  isSolved,
  onSubmitAnswer,
}: LofiExerciseWidgetProps) {
  return (
    <div
      className="rounded-3xl bg-surface/80 p-4 backdrop-blur-2xl"
      data-lofi-exercise={exercise.kind}
      dir="rtl"
    >
      {exercise.kind === "choice" ? (
        <ChoiceWidget
          exercise={exercise}
          isSolved={isSolved}
          onSubmitAnswer={onSubmitAnswer}
        />
      ) : exercise.kind === "vocabulary-match" ? (
        <VocabularyMatchWidget
          exercise={exercise}
          isSolved={isSolved}
          onSubmitAnswer={onSubmitAnswer}
        />
      ) : exercise.kind === "grammar-order" ? (
        <GrammarOrderWidget
          exercise={exercise}
          isSolved={isSolved}
          onSubmitAnswer={onSubmitAnswer}
        />
      ) : exercise.kind === "fill-blank" ? (
        <FillBlankWidget
          exercise={exercise}
          isSolved={isSolved}
          onSubmitAnswer={onSubmitAnswer}
        />
      ) : (
        <ContextResponseWidget exercise={exercise} isSolved={isSolved} />
      )}
    </div>
  );
}
