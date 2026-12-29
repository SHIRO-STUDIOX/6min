"use client";

import type {
  ChatAttachmentItem,
  ChatSuggestionItem,
  QuestionnaireAnswerValue,
  QuestionnaireState,
  QuestionnaireStep,
} from "@/components/chat";

import { Button } from "@heroui/react";
import { Mic, Paperclip, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import {
  Attachment,
  AttachmentList,
  Bubble,
  ChatThinking,
  Marker,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
  MessageScroller,
  PromptInput,
  Questionnaire,
  Suggestion,
  Suggestions,
  cn,
} from "@/components/chat";

export type ChatUiKitPreviewState = "default" | "thinking" | "locked" | "empty";

export type ChatUiKitQuestionnaireControl =
  "ready" | "graded-success" | "graded-error" | "collapsed";

export interface ChatUiKitPreviewProps {
  previewState?: ChatUiKitPreviewState;
  questionnaireState?: ChatUiKitQuestionnaireControl;
  mobileWidth?: boolean;
}

interface LocalBubbleMessage {
  id: string;
  align: "start" | "end";
  text: string;
  dir?: "rtl" | "ltr";
  lang?: string;
  time: string;
}

const SAMPLE_ATTACHMENTS: ChatAttachmentItem[] = [
  {
    id: "att-audio-1",
    kind: "audio",
    title: "تلفظ عبارت سلام صبحگاهی",
    durationSec: 14,
    url: "/demo/synthetic.mp3",
  },
  {
    id: "att-video-1",
    kind: "video-segment",
    title: "بازهٔ سلام در کافه",
    startSec: 12,
    endSec: 28,
    url: "/demo/synthetic.mp4",
  },
];

const SAMPLE_SUGGESTIONS: ChatSuggestionItem[] = [
  { id: "s1", label: "معنی دقیق‌تر بگو" },
  {
    id: "s2",
    label: "Guten Morgen!",
    value: "Guten Morgen!",
    dir: "ltr",
    lang: "de",
  },
  { id: "s3", label: "مثال بعدی" },
];

const SAMPLE_STEPS: QuestionnaireStep[] = [
  {
    id: "step-1",
    kind: "single-choice",
    prompt: "برای سلام صبحگاهی در آلمانی کدام عبارت درست‌تر است؟",
    helperText: "فقط یک گزینه را انتخاب کنید.",
    options: [
      { id: "opt-a", label: "Guten Morgen", dir: "ltr", lang: "de" },
      { id: "opt-b", label: "Gute Nacht", dir: "ltr", lang: "de" },
      { id: "opt-c", label: "Auf Wiedersehen", dir: "ltr", lang: "de" },
    ],
  },
  {
    id: "step-2",
    kind: "short-text",
    prompt: "سلام دوستانهٔ کوتاه در آلمانی را بنویسید:",
    placeholder: "Hallo...",
    inputDir: "ltr",
    inputLang: "de",
  },
];

function mapControlToQuestionnaireState(
  control: ChatUiKitQuestionnaireControl,
  localState: QuestionnaireState | null,
): QuestionnaireState {
  if (control === "graded-success") return "correct";
  if (control === "graded-error") return "incorrect";
  if (control === "collapsed") return "collapsed-summary";

  return localState ?? "ready";
}

export function ChatUiKitPreview({
  previewState = "default",
  questionnaireState = "ready",
  mobileWidth = false,
}: ChatUiKitPreviewProps) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<LocalBubbleMessage[]>([
    {
      id: "m-user-1",
      align: "end",
      text: "Guten Morgen! امروز سلام و معرفی را مرور می‌کنیم؟",
      time: "۱۰:۴۲",
    },
  ]);
  const [attachments, setAttachments] =
    useState<ChatAttachmentItem[]>(SAMPLE_ATTACHMENTS);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [answers, setAnswers] = useState<
    Record<string, QuestionnaireAnswerValue>
  >({});
  const [localQuizState, setLocalQuizState] =
    useState<QuestionnaireState | null>(null);
  const [isSimulatingReply, setIsSimulatingReply] = useState(false);

  const effectiveQuizState = mapControlToQuestionnaireState(
    questionnaireState,
    localQuizState,
  );

  const composerStatus = useMemo(() => {
    if (previewState === "locked") return "disabled" as const;
    if (previewState === "thinking" || isSimulatingReply) {
      return "streaming" as const;
    }

    return "ready" as const;
  }, [previewState, isSimulatingReply]);

  const handleSend = (text: string) => {
    const trimmed = text.trim();

    if (!trimmed) return;

    const userMsg: LocalBubbleMessage = {
      id: `user-${Date.now()}`,
      align: "end",
      text: trimmed,
      dir: /^[A-Za-zÄÖÜäöüß0-9\s!?.,-]+$/.test(trimmed) ? "ltr" : "rtl",
      lang: /^[A-Za-zÄÖÜäöüß0-9\s!?.,-]+$/.test(trimmed) ? "de" : "fa",
      time: "الان",
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setIsSimulatingReply(true);

    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          align: "start",
          text: `عالی! عبارت «${trimmed}» ثبت شد. در نسخهٔ بعدی این پیام به پاسخ واقعی لوپی متصل می‌شود.`,
          time: "الان",
        },
      ]);
      setIsSimulatingReply(false);
    }, 650);
  };

  const feedbackText =
    effectiveQuizState === "correct"
      ? "پاسخ ثبت شد — «Guten Morgen» دقیقاً برای سلام صبحگاهی به‌کار می‌رود."
      : effectiveQuizState === "incorrect"
        ? "این پاسخ نیاز به مرور دارد؛ نکتهٔ تفاوت «Morgen» و «Nacht» را ببین."
        : undefined;

  return (
    <div
      className={cn(
        "flex h-[680px] min-h-[540px] flex-col overflow-hidden rounded-3xl border border-separator/80 bg-background text-foreground",
        mobileWidth ? "mx-auto w-[390px] max-w-full" : "w-full",
      )}
      data-chat-ui-kit-preview=""
      dir="rtl"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-separator/70 bg-surface/90 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <MessageAvatar alt="لوپی" fallback="لو" size="sm" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-bold text-foreground">
              لوپی · دستیار ۶دقیقه
            </span>
            <span className="truncate text-[11px] text-muted">
              پیش‌نمایش کتابخانهٔ چت (React Aria + HeroUI v3)
            </span>
          </div>
        </div>
        {previewNotice && (
          <span className="max-w-[160px] truncate rounded-full border border-separator bg-surface-secondary px-2.5 py-1 text-[11px] text-muted">
            {previewNotice}
          </span>
        )}
      </header>

      {previewState === "empty" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <Sparkles aria-hidden="true" className="size-8 text-accent" />
          <p className="text-sm font-semibold text-foreground">
            هنوز پیامی در این گفت‌وگو نیست
          </p>
          <p className="max-w-xs text-xs leading-relaxed text-muted">
            یکی از پیشنهادهای زیر را انتخاب کنید یا اولین پیام خود را بنویسید تا
            جریان چت شروع شود.
          </p>
        </div>
      ) : (
        <MessageScroller
          scrollDependency={`${messages.length}-${previewState}-${effectiveQuizState}`}
        >
          <Marker counter="۰۱" label="درس · سلام و معرفی" />

          <MessageGroup
            align="start"
            avatar={<MessageAvatar alt="لوپی" fallback="لو" size="sm" />}
            avatarPosition="first"
            footer={
              <MessageFooter>
                <span className="font-tabular">۱۰:۴۰</span>
                <span>·</span>
                <span>آموزش</span>
              </MessageFooter>
            }
            header={
              <MessageHeader>
                <span>لوپی</span>
              </MessageHeader>
            }
          >
            <Bubble align="start" variant="default">
              <MessageContent>
                سلام! آمادهٔ تمرین کوتاه آلمانی هستی؟ این پیام با واریانت{" "}
                <strong className="font-semibold">default</strong> رندر شده است.
              </MessageContent>
            </Bubble>

            <Bubble align="start" variant="subtle">
              <MessageContent dir="ltr" lang="de">
                Guten Morgen! Wie geht es dir heute?
              </MessageContent>
            </Bubble>

            <Bubble align="start" variant="outline">
              <MessageContent>
                نمونهٔ حباب <span className="font-semibold">outline</span> برای
                نکته‌های گرامری یا یادآوری سریع.
              </MessageContent>
            </Bubble>

            <Bubble align="start" variant="ghost">
              <MessageContent className="text-xs text-muted">
                نمونهٔ حباب ghost برای راهنمای کوتاه کم‌رنگ.
              </MessageContent>
            </Bubble>
          </MessageGroup>

          {attachments.length > 0 && (
            <Message align="start">
              <div className="w-full max-w-[92%] sm:max-w-[76%]">
                <AttachmentList>
                  {attachments.map((item) => (
                    <Attachment
                      key={item.id}
                      item={item}
                      onPreview={(selected) =>
                        setPreviewNotice(`پیش‌نمایش: ${selected.title}`)
                      }
                      onRemove={(removed) =>
                        setAttachments((prev) =>
                          prev.filter((x) => x.id !== removed.id),
                        )
                      }
                    />
                  ))}
                </AttachmentList>
              </div>
            </Message>
          )}

          <Message align="start">
            <div className="w-full max-w-[95%] sm:max-w-[82%]">
              <Questionnaire
                feedbackText={feedbackText}
                state={effectiveQuizState}
                steps={SAMPLE_STEPS}
                summaryText="تمرین سلام صبحگاهی انجام شد · ۲ پرسش"
                title="تمرین سریع در چت"
                onAnswersChange={setAnswers}
                onExpand={() => setLocalQuizState("ready")}
                onSubmit={() => setLocalQuizState("correct")}
              />
            </div>
          </Message>

          {messages.map((msg) => (
            <Message key={msg.id} align={msg.align}>
              <Bubble
                align={msg.align}
                variant={msg.align === "end" ? "user" : "default"}
              >
                <MessageContent dir={msg.dir} lang={msg.lang}>
                  {msg.text}
                </MessageContent>
              </Bubble>
            </Message>
          ))}

          {(previewState === "thinking" || isSimulatingReply) && (
            <Message align="start">
              <ChatThinking label="لوپی در حال نوشتن..." />
            </Message>
          )}
        </MessageScroller>
      )}

      <div className="flex shrink-0 flex-col gap-2 border-t border-separator/70 bg-surface/80 p-3">
        <Suggestions layout="scroll">
          {SAMPLE_SUGGESTIONS.map((item) => (
            <Suggestion
              key={item.id}
              isDisabled={previewState === "locked"}
              suggestion={item}
              onSelect={(selected) =>
                handleSend(selected.value ?? selected.label)
              }
            />
          ))}
        </Suggestions>

        <PromptInput
          headerSlot={
            <span className="text-[11px] text-muted">
              اسلات آماده برای نوار کاراکتر آلمانی یا وضعیت ضبط صوت
              {Object.keys(answers).length > 0
                ? ` · ${Object.keys(answers).length.toLocaleString("fa-IR")} پاسخ در فرم`
                : ""}
            </span>
          }
          leadingActions={
            <>
              <Button
                isIconOnly
                aria-label="پیوست فایل"
                className="min-h-11 min-w-11 rounded-full text-muted"
                data-no-drag=""
                isDisabled={previewState === "locked"}
                size="sm"
                variant="ghost"
                onPress={() => setPreviewNotice("اسلات پیوست")}
              >
                <Paperclip aria-hidden="true" className="size-4" />
              </Button>
              <Button
                isIconOnly
                aria-label="ضبط صوت"
                className="min-h-11 min-w-11 rounded-full text-muted"
                data-no-drag=""
                isDisabled={previewState === "locked"}
                size="sm"
                variant="ghost"
                onPress={() => setPreviewNotice("اسلات میکروفون")}
              >
                <Mic aria-hidden="true" className="size-4" />
              </Button>
            </>
          }
          status={composerStatus}
          value={draft}
          onStop={() => setIsSimulatingReply(false)}
          onSubmit={handleSend}
          onValueChange={setDraft}
        />
      </div>
    </div>
  );
}
