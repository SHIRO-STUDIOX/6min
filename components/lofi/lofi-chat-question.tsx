"use client";

import type { PublicQuestion, SlotDefinition } from "@/lib/contracts/content";
import type { QuestionSubmissionAnswer as Answer } from "@/lib/contracts/attempt";

import { useRef, useState } from "react";
import { Button, Input } from "@heroui/react";
import { Send, PlayCircle, Mic } from "lucide-react";

import { LoopyInlineRow } from "./lofi-inline-chips";
import {
  formatUserAnswerSummary,
  resolveQuestionRendererKind,
} from "./lofi-real-types";

import { QuestionMediaBar } from "@/components/molecules/exercise/question-media-bar";
import { GermanCharBar } from "@/components/molecules/exercise/german-char-bar";
import { LocalVoiceCompare } from "@/components/molecules/exercise/local-voice-compare";

const pill =
  "min-h-11 min-w-11 max-w-full h-auto whitespace-normal break-words rounded-full bg-surface-secondary px-4 py-2 text-sm font-medium text-foreground shadow-none hover:bg-surface-tertiary";
const action =
  "min-h-11 min-w-11 rounded-full bg-accent text-accent-foreground shadow-none";

export function Guide({
  text,
  children,
}: {
  text: string;
  history?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <LoopyInlineRow className="min-w-0">
      <span dir="auto">{text}</span>
      {children}
    </LoopyInlineRow>
  );
}

export function Reply({ text }: { text: string }) {
  return (
    <div
      data-chat-reply
      className="ios-squircle-bubble max-w-[86%] self-start bg-accent px-4 py-2 text-sm leading-6 break-words text-accent-foreground"
      dir="auto"
    >
      {text}
    </div>
  );
}

function TextReply({
  onSend,
  label,
  voice,
}: {
  onSend: (text: string) => void;
  label: string;
  voice?: boolean;
}) {
  const [value, setValue] = useState("");
  const [record, setRecord] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex w-full flex-col gap-1.5">
      {record && <LocalVoiceCompare allowLocalRecording />}
      <form
        className="flex items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) onSend(value.trim());
        }}
      >
        <Input
          aria-label={label}
          ref={input}
          className="min-h-11 min-w-0 flex-1 rounded-full bg-surface-secondary text-base shadow-none"
          dir="ltr"
          lang="de"
          placeholder={label}
          autoComplete="off"
          maxLength={2000}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button
          type="submit"
          isIconOnly
          aria-label="ارسال پاسخ"
          className={action}
          isDisabled={!value.trim()}
        >
          <Send className="size-4 -scale-x-100" />
        </Button>
      </form>
      <div
        className="flex flex-wrap items-center justify-between gap-1 px-1"
        dir="ltr"
      >
        <GermanCharBar inputRef={input} value={value} onChange={setValue} />
        {voice && (
          <Button
            isIconOnly
            className="size-11 rounded-full"
            variant="ghost"
            aria-label="تمرین تلفظ"
            aria-expanded={record}
            onPress={() => setRecord(!record)}
          >
            <Mic className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

function Choices({
  options,
  select,
}: {
  options: NonNullable<PublicQuestion["options"]>;
  select: (id: string) => void;
}) {
  return (
    <div dir="ltr" className="flex flex-wrap justify-center gap-2" lang="de">
      {options.map((o) => (
        <Button
          key={o.id}
          className={pill}
          variant="secondary"
          onPress={() => select(o.id)}
        >
          {o.text}
        </Button>
      ))}
    </div>
  );
}

function Builder({
  question,
  onSend,
}: {
  question: PublicQuestion;
  onSend: (answer: Answer) => void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const options = question.options ?? [];
  // Don't present the sample's already ordered word list as a solution.
  const bank =
    options.length > 1 ? [...options.slice(1), options[0]!] : options;
  return (
    <div className="flex w-full flex-col gap-2">
      {ids.length > 0 && (
        <div
          dir="ltr"
          lang="de"
          aria-label="جملهٔ من"
          className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl bg-surface-secondary px-2 py-1"
        >
          {ids.map((id) => {
            const text = wordAt(question, id, ids.indexOf(id));
            return (
              <Button
                variant="ghost"
                key={id}
                aria-label={`برداشتن ${text}`}
                className="min-h-11 min-w-11 rounded-full bg-accent px-3 text-sm font-medium text-accent-foreground"
                onPress={() => setIds(ids.filter((x) => x !== id))}
              >
                {text}
              </Button>
            );
          })}
        </div>
      )}
      {ids.length === options.length ? (
        <Button
          className={action + " w-full"}
          onPress={() => onSend({ tokenIds: ids })}
        >
          ارسال جمله <Send className="size-4 -scale-x-100" />
        </Button>
      ) : (
        <Choices
          options={bank.filter((o) => !ids.includes(o.id))}
          select={(id) => setIds([...ids, id])}
        />
      )}
    </div>
  );
}

function slotText(slot: SlotDefinition, raw: string) {
  return slot.options?.find((o) => o.id === raw)?.text ?? raw;
}

function wordAt(q: PublicQuestion, id: string, index: number) {
  const text = q.options?.find((o) => o.id === id)?.text ?? id;
  if (
    q.conceptId !== "de.a1.verb-position.v2" ||
    !["ich", "heute"].includes(text.toLowerCase())
  )
    return text;
  return index === 0
    ? text[0]!.toUpperCase() + text.slice(1)
    : text.toLowerCase();
}

export function displayAnswer(q: PublicQuestion, a: Answer) {
  if ("tokenIds" in a)
    return a.tokenIds.map((id, index) => wordAt(q, id, index)).join(" ");
  if ("slots" in a && q.template)
    return q.template.replace(/\{\{([^{}]+)\}\}/g, (_, id: string) => {
      const slot = q.slots?.find((x) => x.id === id);
      return slot ? slotText(slot, a.slots[id] ?? "___") : "___";
    });
  return formatUserAnswerSummary(q, a);
}

function Blanks({
  question,
  onSend,
}: {
  question: PublicQuestion;
  onSend: (answer: Answer) => void;
}) {
  const defs = question.slots ?? [];
  const [values, setValues] = useState<Record<string, string>>({});
  const [active, setActive] = useState(defs[0]?.id);
  const current = defs.find((s) => s.id === active);
  if (!current) return null;
  function fill(value: string) {
    if (!current) return;
    const slots = { ...values, [current.id]: value };
    const next = defs.find((d) => !slots[d.id]);
    if (!next) {
      onSend({ slots });
      return;
    }
    setValues(slots);
    setActive(next.id);
  }
  const template =
    question.template ?? defs.map((d) => "{{" + d.id + "}}").join(" ");
  return (
    <div className="flex w-full flex-col gap-2">
      <div
        className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 rounded-2xl bg-surface-secondary px-3 py-2 text-sm text-foreground"
        dir="ltr"
        lang="de"
      >
        {template.split(/(\{\{[^{}]+\}\})/).map((part, i) => {
          const slot = defs.find((d) => part === "{{" + d.id + "}}");
          if (!slot) return <span key={i}>{part}</span>;
          return (
            <Button
              key={i}
              className={
                "min-h-11 min-w-14 rounded-2xl px-3 text-sm " +
                (slot.id === active
                  ? "bg-accent text-accent-foreground"
                  : "bg-surface text-foreground")
              }
              variant="secondary"
              aria-label={slot.label ?? slot.id}
              aria-pressed={slot.id === active}
              onPress={() => setActive(slot.id)}
            >
              {values[slot.id] ? slotText(slot, values[slot.id]!) : "…"}
            </Button>
          );
        })}
      </div>
      {current.inputMode === "choice" ? (
        <Choices options={current.options ?? []} select={fill} />
      ) : (
        <TextReply
          key={current.id}
          onSend={fill}
          label={current.label ?? "جای خالی"}
        />
      )}
    </div>
  );
}

/** Chat-thread side of a question: only Loopy's prompt and optional media bubbles. */
export function QuestionPrompt({
  question,
  prompt,
  onReplay,
}: {
  question: PublicQuestion;
  prompt: string;
  onReplay: (ms: number) => void;
}) {
  const media = question.media;
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      data-chat-question={question.id}
    >
      {question.contextTurns?.map((line, i) => (
        <div
          key={i}
          className="ios-squircle-bubble-sm w-fit max-w-[86%] self-end bg-surface-secondary px-4 py-2 text-foreground"
          dir="ltr"
          lang="de"
        >
          <span className="text-xs text-muted">{line.speaker} · </span>
          {line.text}
        </div>
      ))}
      <Guide text={prompt}>
        {media?.kind === "video-segment" && (
          <Button
            className="min-h-11 self-start rounded-full px-1 text-xs text-foreground"
            variant="ghost"
            onPress={() => onReplay(media.startMs)}
          >
            <PlayCircle className="size-4" />
            دیدن این بخش
          </Button>
        )}
        {media?.kind === "audio" && <QuestionMediaBar media={media} />}
      </Guide>
    </div>
  );
}

/** Fixed bottom interactive composer content tailored to the active question. */
export function InteractiveReplyDock({
  question,
  kind,
  onSend,
}: {
  question: PublicQuestion;
  kind: string | null;
  onSend: (a: Answer) => void;
}) {
  const renderer = resolveQuestionRendererKind(question, kind);
  if (renderer === "grammar-order") {
    return <Builder question={question} onSend={onSend} />;
  }
  if (question.gradingType === "slots") {
    return <Blanks question={question} onSend={onSend} />;
  }
  if (question.options?.length) {
    return (
      <Choices
        options={question.options}
        select={(choiceId) => onSend({ choiceId })}
      />
    );
  }
  return (
    <TextReply
      onSend={(text) => onSend({ text })}
      label="پاسخ آلمانی"
      voice={question.allowLocalRecording}
    />
  );
}

/** Legacy inline wrapper kept for compatibility. */
export function ChatQuestion({
  question,
  kind,
  prompt,
  onSend,
  onReplay,
}: {
  question: PublicQuestion;
  kind: string | null;
  prompt: string;
  onSend: (a: Answer) => void;
  onReplay: (ms: number) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <QuestionPrompt question={question} prompt={prompt} onReplay={onReplay} />
      <InteractiveReplyDock question={question} kind={kind} onSend={onSend} />
    </div>
  );
}
