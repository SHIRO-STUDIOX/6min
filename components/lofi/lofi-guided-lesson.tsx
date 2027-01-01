"use client";

import type { QuestionSubmissionAnswer as Answer } from "@/lib/contracts/attempt";
import type { Learner } from "@/lib/contracts/experience";
import type { LessonVideoProps } from "@/components/organisms/lesson-video";
import type { KloochState } from "./klooch-clips";
import type { MistakeListItemDTO, RealLessonDTO } from "./lofi-real-types";
import type { Turn } from "./lesson-turns";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { ArrowLeft, PlayCircle, RotateCcw } from "lucide-react";

import {
  displayAnswer,
  Guide,
  InteractiveReplyDock,
  QuestionPrompt,
  Reply,
} from "./lofi-chat-question";
import {
  LofiComposer,
  type ComposerFileAttachment,
  type LofiComposerMode,
} from "./lofi-composer";
import { formatMmSs } from "./lofi-mock-data";
import { initialTurn, promptFor, successFor, submitTurn } from "./lesson-turns";
import { LofiVideoOverlay } from "./lofi-video-overlay";
import {
  LoopyTypingBubble,
  usePrefersReducedMotion,
} from "./loopy-typing-bubble";

import { scopedApi } from "@/lib/client/api";
import { loadLearner } from "@/lib/client/learner";
import { errorMessage } from "@/lib/client/messages";

export type RealVideoBridge = {
  player: LessonVideoProps;
  videoCredited: boolean;
  replay: () => void;
};

export interface LofiGuidedLessonProps {
  lessonId?: string;
  mobileFrame: boolean;
  userName?: string;
  briefed?: boolean;
  onConfirmBriefing?: () => void;
  onVideoBridgeChange?: (bridge: RealVideoBridge | null) => void;
  onVideoCreditChange?: (credited: boolean) => void;
  onMascotStateChange?: (state: KloochState) => void;
  onEnterChat?: () => void;
  onGoNextLesson?: () => void;
  onScrollToBottom?: () => void;
  onDockHeightChange?: (heightPx: number) => void;
}

type Loaded = { lesson: RealLessonDTO; learner: Learner; mistakes: string[] };
type Message = { from: "loopy" | "user"; text: string; time?: number };
type Conversation = {
  stage: number;
  turn: Turn;
  messages: Message[];
  pickedVerb: boolean;
  missed: string[];
  pending?: { answer: Answer; key: string };
};

function fresh(stage: number, missed: string[]): Conversation {
  return {
    stage,
    missed,
    turn: initialTurn(),
    messages: [],
    pickedVerb: false,
  };
}

export function LofiGuidedLesson(props: LofiGuidedLessonProps) {
  const { lessonId = "de-01" } = props;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failure, setFailure] = useState("");
  const [generation, reload] = useState(0);
  useEffect(() => {
    let ignore = false;
    async function load() {
      const learner = await loadLearner({ force: generation > 0 });
      if (ignore) return;
      const api = scopedApi(learner.scope);
      const [lesson, review] = await Promise.all([
        api<RealLessonDTO>("/lessons/" + encodeURIComponent(lessonId)),
        api<{ items: MistakeListItemDTO[] }>(
          "/mistakes?status=needsReview",
        ).catch(() => ({ items: [] })),
      ]);
      const mistakes = review.items
        .filter(
          (item) =>
            item.lessonId === lesson.id &&
            item.revisionId === lesson.currentRevisionId,
        )
        .map((item) => item.questionId);
      if (!ignore) setLoaded({ lesson, learner, mistakes });
    }
    void load().catch((err) => {
      if (!ignore)
        setFailure(
          errorMessage(err instanceof Error ? err.message : "REQUEST_FAILED"),
        );
    });
    return () => {
      ignore = true;
    };
  }, [lessonId, generation]);
  const retry = () => {
    setLoaded(null);
    setFailure("");
    reload((x) => x + 1);
  };
  return (
    <div
      data-lofi-guided-thread
      dir="rtl"
      className="flex w-full flex-col gap-3.5"
    >
      {loaded ? (
        <ConversationView {...props} {...loaded} onReload={retry} />
      ) : failure ? (
        <Guide text={failure}>
          <Button variant="secondary" onPress={retry}>
            تلاش دوباره
          </Button>
        </Guide>
      ) : props.briefed === false ? null : (
        <LoopyTypingBubble label="دارم درس رو آماده می‌کنم…" />
      )}
    </div>
  );
}

function ConversationView({
  lesson,
  learner,
  mistakes,
  userName,
  mobileFrame,
  briefed = true,
  onConfirmBriefing,
  onGoNextLesson,
  onVideoBridgeChange,
  onVideoCreditChange,
  onMascotStateChange,
  onEnterChat,
  onScrollToBottom,
  onDockHeightChange,
  onReload,
}: Loaded & LofiGuidedLessonProps & { onReload: () => void }) {
  const prefersReduced = usePrefersReducedMotion();
  const stages = lesson.stages.filter(
    (s) => s.kind === "exercise" && s.questions.length > 0,
  );
  const storageKey =
    "loopy:dialog:v1:" + learner.scope + ":" + lesson.currentRevisionId;
  const [credited, setCredited] = useState(lesson.progress.videoCredited);
  const [replay, setReplay] = useState<number | null>(null);
  const [status, setStatus] = useState(lesson.nextLessonStatus);
  const [busy, setBusy] = useState(false);
  const [typingLabel, setTypingLabel] = useState<string | null>(null);
  const [freeOverride, setFreeOverride] = useState(false);
  const typingTimer = useRef<number | null>(null);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  const [chat, setChat] = useState<Conversation>(() => {
    if (!lesson.progress.videoCredited) return fresh(-1, mistakes);
    const incomplete = stages.findIndex(
      (s) =>
        !learner.progress.exercises.some(
          (x) => x.stageId === s.id && x.lastFullScore !== null,
        ),
    );
    const index = incomplete < 0 ? stages.length : incomplete;
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved: Conversation = JSON.parse(raw);
        if (
          saved.stage >= 0 &&
          saved.stage < stages.length &&
          stages[saved.stage]?.questions[saved.turn.questionIndex] &&
          Array.isArray(saved.messages) &&
          Array.isArray(saved.missed)
        )
          return saved;
      }
    } catch {}
    return fresh(index === 0 ? -1 : index, mistakes);
  });
  const stage = stages[chat.stage];
  const question = stage?.questions[chat.turn.questionIndex];
  const finished = chat.stage >= stages.length;
  const replayVideo = useCallback(() => {
    if (!credited) {
      document
        .querySelector("[data-video-frame='1']")
        ?.scrollIntoView({ block: "center" });
      return;
    }
    document
      .querySelector<HTMLVideoElement>("[data-video-frame='1'] video")
      ?.pause();
    setReplay(0);
  }, [credited]);
  useEffect(() => {
    onVideoCreditChange?.(credited);
  }, [credited, onVideoCreditChange]);

  // Publish live Kolokh state upward so the docked circular orb & status chip stay synced.
  useEffect(() => {
    if (!onMascotStateChange) return;
    if (!briefed) {
      onMascotStateChange("welcome");
    } else if (!credited) {
      onMascotStateChange("waiting");
    } else if (typingLabel || busy) {
      onMascotStateChange("thinking");
    } else if (finished) {
      onMascotStateChange("celebrating");
    } else if (chat.stage < 0) {
      onMascotStateChange("asking");
    } else if (freeOverride) {
      onMascotStateChange("listening");
    } else if (chat.turn.retry) {
      onMascotStateChange("encouraging");
    } else {
      onMascotStateChange("asking");
    }
  }, [
    briefed,
    busy,
    chat.stage,
    chat.turn.retry,
    credited,
    finished,
    freeOverride,
    onMascotStateChange,
    typingLabel,
  ]);

  useEffect(() => {
    onVideoBridgeChange?.({
      videoCredited: credited,
      replay: replayVideo,
      player: {
        lessonId: lesson.id,
        revisionId: lesson.currentRevisionId,
        assetId: lesson.video.assetId,
        src: lesson.video.url,
        captionsUrl: lesson.video.captionsUrl,
        durationMs: lesson.video.durationMs,
        subjectScope: learner.scope,
        onCredit: () => setCredited(true),
      },
    });
    return () => onVideoBridgeChange?.(null);
  }, [lesson, learner.scope, credited, replayVideo, onVideoBridgeChange]);

  const thread = useRef<HTMLDivElement>(null);
  const scroll = useRef(onScrollToBottom);
  scroll.current = onScrollToBottom;
  useEffect(() => {
    return () => {
      if (typingTimer.current !== null) {
        window.clearTimeout(typingTimer.current);
      }
    };
  }, []);

  const waitTyping = (label: string, ms: number) =>
    new Promise<void>((resolve) => {
      if (prefersReduced || ms <= 0) {
        resolve();
        return;
      }
      setTypingLabel(label);
      if (typingTimer.current !== null) {
        window.clearTimeout(typingTimer.current);
      }
      typingTimer.current = window.setTimeout(() => {
        typingTimer.current = null;
        setTypingLabel(null);
        resolve();
      }, ms);
    });

  useEffect(() => {
    if (chat.stage < 0 && !credited) return;
    const frame = requestAnimationFrame(() => scroll.current?.());
    return () => cancelAnimationFrame(frame);
  }, [chat, credited, error, typingLabel]);

  // Reset manual toggle back to interactive mode whenever the active step changes.
  useEffect(() => {
    setFreeOverride(false);
  }, [chat.stage, chat.turn.questionIndex, chat.turn.retry, chat.pickedVerb]);

  const inChat = chat.stage >= 0;
  useEffect(() => {
    const el = thread.current;
    if (!inChat || !el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => scroll.current?.());
    observer.observe(el);
    return () => observer.disconnect();
  }, [inChat]);

  function save(state: Conversation) {
    setChat(state);
    try {
      if (state.stage >= stages.length) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {}
  }
  function start() {
    document
      .querySelector<HTMLVideoElement>("[data-video-frame='1'] video")
      ?.pause();
    onEnterChat?.();
    const nextState = fresh(0, chat.missed);
    if (prefersReduced) {
      save(nextState);
      return;
    }
    save({ ...nextState, messages: [] });
    setTypingLabel("دارم تمرین رو آماده می‌کنم…");
    if (typingTimer.current !== null) {
      window.clearTimeout(typingTimer.current);
    }
    typingTimer.current = window.setTimeout(() => {
      typingTimer.current = null;
      setTypingLabel(null);
    }, 600);
  }
  useEffect(() => {
    if (!finished) return;
    let ignore = false;
    void scopedApi(learner.scope)<RealLessonDTO>(
      "/lessons/" + encodeURIComponent(lesson.id),
    )
      .then((data) => {
        if (!ignore) setStatus(data.nextLessonStatus);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [finished, learner.scope, lesson.id]);

  function reloadLesson() {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {}
    onReload();
  }
  function reviewMissed() {
    const id = chat.missed[0];
    const index = stages.findIndex((s) => s.questions.some((q) => q.id === id));
    if (index < 0) return reloadLesson();
    const questionIndex = stages[index]!.questions.findIndex(
      (q) => q.id === id,
    );
    save({
      ...chat,
      stage: index,
      pickedVerb: true,
      turn: { ...initialTurn(), questionIndex, reviewOnly: true },
    });
  }

  async function answer(value: Answer) {
    if (!stage || !question || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      // randomUUID is unavailable when testing a phone over a LAN HTTP URL.
      const pending = chat.pending ?? {
        answer: value,
        key: Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
      };
      save({ ...chat, pending });
      const [turnResult] = await Promise.all([
        submitTurn(
          learner.scope,
          lesson,
          stage,
          chat.turn,
          pending.answer,
          pending.key,
        ),
        waitTyping("کلوخ در حال نوشتن…", 650),
      ]);
      const { check, next, outcome, stageDone } = turnResult;
      if (outcome?.unlockEvent) setStatus("available");
      const feedback = check.correct
        ? successFor(question, chat.turn.retry)
        : next.retry
          ? question.conceptId === "de.a1.greeting.time-of-day"
            ? "این رو موقع خواب می‌گیم. برای صبح کدومه؟"
            : (check.hint ??
              (question.gradingType === "token-order"
                ? "جای فعل رو دوباره نگاه کن. توی این جمله، فعل دوم میاد."
                : "یه بار دیگه امتحان کن."))
          : (check.explanation ?? "این یکی رو برای مرور نگه می‌داریم.");
      const messages: Message[] = [
        ...chat.messages,
        ...(!chat.turn.retry
          ? [{ from: "loopy" as const, text: promptFor(question) }]
          : []),
        { from: "user", text: displayAnswer(question, value) },
        {
          from: "loopy",
          text: feedback,
          time: !check.correct && !next.retry ? check.time : undefined,
        },
      ];
      const missed = chat.missed.filter((id) => id !== question.id);
      if (!check.correct && !next.retry) missed.push(question.id);
      save({
        messages,
        missed,
        stage:
          stageDone && chat.turn.reviewOnly
            ? stages.length
            : chat.stage + (stageDone ? 1 : 0),
        turn: stageDone ? initialTurn() : next,
        pickedVerb: chat.pickedVerb,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      if (typingTimer.current !== null) {
        window.clearTimeout(typingTimer.current);
        typingTimer.current = null;
      }
      setTypingLabel(null);
      submitting.current = false;
      setBusy(false);
    }
  }

  const verbPrompt = "قبل از جمله‌سازی، روی فعل این جمله بزن.";
  const verbTurn =
    question?.conceptId === "de.a1.verb-position.v2" && !chat.pickedVerb;
  function pickWord(word: string) {
    if (typingLabel) return;
    const correct = word === "spielen";
    const clue = correct
      ? "درسته، spielen یعنی بازی کردن."
      : word === "Wir"
        ? "Wir یعنی «ما». داریم چه کاری می‌کنیم؟"
        : word === "heute"
          ? "heute یعنی «امروز». دنبال کاری بگرد که انجام می‌دیم."
          : "Fußball اسم بازیه. کدوم کلمه کار رو نشون می‌ده؟";
    const withUser: Conversation = {
      ...chat,
      messages: [
        ...chat.messages,
        { from: "loopy", text: "Wir spielen heute Fußball." },
        { from: "user", text: word },
      ],
    };
    if (prefersReduced) {
      save({
        ...withUser,
        pickedVerb: correct,
        messages: [...withUser.messages, { from: "loopy", text: clue }],
      });
      return;
    }
    save(withUser);
    setTypingLabel("کلوخ در حال نوشتن…");
    if (typingTimer.current !== null) {
      window.clearTimeout(typingTimer.current);
    }
    typingTimer.current = window.setTimeout(() => {
      typingTimer.current = null;
      setTypingLabel(null);
      save({
        ...withUser,
        pickedVerb: correct,
        messages: [...withUser.messages, { from: "loopy", text: clue }],
      });
    }, 550);
  }
  const introName = userName?.trim() ? userName.trim() + "، " : "";
  const prompt = question ? promptFor(question) : "";
  const needsReload =
    error === "STALE_CONTENT" || error === "QUESTION_NOT_REVIEWABLE";
  const pendingText =
    question && chat.pending
      ? displayAnswer(question, chat.pending.answer)
      : "";
  const handleFreeText = (text: string) => {
    save({
      ...chat,
      messages: [...chat.messages, { from: "user", text }],
    });
  };
  const handleFreeVoice = (durationSec: number) => {
    save({
      ...chat,
      messages: [
        ...chat.messages,
        { from: "user", text: `پیام صوتی · ${formatMmSs(durationSec)}` },
      ],
    });
  };
  const handleFreeFile = (file: ComposerFileAttachment) => {
    const sizeLabel =
      file.sizeBytes < 1024
        ? `${file.sizeBytes} B`
        : `${Math.round(file.sizeBytes / 1024)} KB`;
    save({
      ...chat,
      messages: [
        ...chat.messages,
        { from: "user", text: `فایل · ${file.name} (${sizeLabel})` },
      ],
    });
  };

  const hasInteractiveQuestion =
    chat.stage >= 0 && Boolean(stage && question && !chat.pending);

  let composerMode: LofiComposerMode = "free";
  let composerHint: string | null = null;
  let waitingLabel = "در حال آماده‌سازی…";
  let interactiveContent: React.ReactNode = null;
  let canToggleMode = false;

  if (!briefed && onConfirmBriefing) {
    composerMode = "interactive";
    interactiveContent = (
      <Button
        data-lofi-briefing-confirm
        className="min-h-11 w-full rounded-full bg-accent text-sm font-semibold text-accent-foreground shadow-none"
        onPress={onConfirmBriefing}
      >
        گرفتم
      </Button>
    );
  } else if (chat.stage < 0) {
    if (credited) {
      composerMode = "interactive";
      interactiveContent = (
        <Button
          data-start-exercises-btn
          className="min-h-11 w-full rounded-full bg-accent text-accent-foreground shadow-none"
          onPress={start}
        >
          شروع تمرین <ArrowLeft className="size-4" />
        </Button>
      );
    } else {
      composerMode = "waiting";
      waitingLabel = "اول ویدیوی بالا را ببینید تا تمرین‌ها باز شوند";
    }
  } else if (typingLabel || busy) {
    composerMode = "waiting";
    waitingLabel = typingLabel ?? "کلوخ در حال نوشتن…";
  } else if (chat.pending && stage && question) {
    composerMode = "interactive";
    interactiveContent = (
      <Button
        variant="primary"
        className="min-h-11 w-full rounded-full bg-accent text-accent-foreground shadow-none"
        onPress={() =>
          needsReload ? reloadLesson() : void answer(chat.pending!.answer)
        }
      >
        {needsReload ? "باز کردن درس" : "ارسال دوباره"}
      </Button>
    );
  } else if (finished) {
    canToggleMode = true;
    composerMode = freeOverride ? "free" : "interactive";
    interactiveContent = (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {status === "available" && onGoNextLesson && (
          <Button
            className="min-h-11 flex-1 rounded-full bg-accent text-accent-foreground shadow-none"
            onPress={onGoNextLesson}
          >
            درس بعدی <ArrowLeft className="size-4" />
          </Button>
        )}
        {chat.missed.length > 0 && (
          <Button
            variant={status === "available" ? "secondary" : "primary"}
            className="min-h-11 flex-1 rounded-full shadow-none"
            onPress={reviewMissed}
          >
            مرور اشتباهات
          </Button>
        )}
        <Button
          className="min-h-11 rounded-full shadow-none"
          variant={
            status === "available" || chat.missed.length ? "ghost" : "primary"
          }
          onPress={start}
        >
          <RotateCcw className="size-4" />
          تمرین دوباره
        </Button>
      </div>
    );
  } else if (hasInteractiveQuestion && stage && question) {
    canToggleMode = true;
    composerMode = freeOverride ? "free" : "interactive";
    composerHint = freeOverride
      ? "حالت آزاد · پیام، ویس یا فایل"
      : verbTurn
        ? "روی فعل جمله بزن"
        : "پاسخت را از پایین بساز و بفرست";
    interactiveContent = verbTurn ? (
      <div
        dir="ltr"
        lang="de"
        className="flex flex-wrap justify-center gap-2"
        data-verb-turn
      >
        {["Wir", "spielen", "heute", "Fußball"].map((w) => (
          <Button
            key={w}
            className="min-h-11 min-w-11 rounded-full bg-surface-secondary px-4 text-sm font-medium text-foreground shadow-none hover:bg-surface-tertiary"
            variant="secondary"
            onPress={() => pickWord(w)}
          >
            {w}
          </Button>
        ))}
      </div>
    ) : (
      <InteractiveReplyDock
        key={question.id + String(chat.turn.retry)}
        question={question}
        kind={stage.exerciseKind}
        onSend={(value) => void answer(value)}
      />
    );
  }

  const showBottomComposer = briefed && credited;

  return (
    <>
      {showBottomComposer && chat.stage >= 0 && (
        <div
          ref={thread}
          role="log"
          aria-label="گفت‌وگو با کلوخ"
          className="flex flex-col gap-2.5"
        >
          {chat.messages.map((m, i) =>
            m.from === "user" ? (
              <Reply key={i} text={m.text} />
            ) : (
              <Guide history key={i} text={m.text}>
                {m.time !== undefined && (
                  <Button
                    className="min-h-11 self-start rounded-full"
                    variant="ghost"
                    onPress={() => setReplay(m.time ?? 0)}
                  >
                    <PlayCircle className="size-4" />
                    توضیح مدرس
                  </Button>
                )}
              </Guide>
            ),
          )}
          {stage &&
            question &&
            (typingLabel && !chat.pending ? (
              <LoopyTypingBubble label={typingLabel} />
            ) : chat.pending ? (
              <>
                <Guide text={prompt} />
                <Reply text={pendingText} />
                {busy ? (
                  <LoopyTypingBubble
                    label={typingLabel ?? "کلوخ در حال نوشتن…"}
                  />
                ) : (
                  <Guide
                    text={
                      needsReload
                        ? "درس تغییر کرده. نسخهٔ تازه رو باز کنیم؟"
                        : error
                          ? errorMessage(error)
                          : "جوابت آماده‌ست. بفرستیم؟"
                    }
                  />
                )}
              </>
            ) : verbTurn ? (
              <Guide text={verbPrompt}>
                <p
                  className="mt-1 font-medium text-foreground"
                  dir="ltr"
                  lang="de"
                >
                  Wir spielen heute Fußball.
                </p>
              </Guide>
            ) : (
              <QuestionPrompt
                question={question}
                prompt={prompt}
                onReplay={setReplay}
              />
            ))}
          {finished && (
            <div data-lofi-lesson-summary>
              <Guide
                text={
                  chat.missed.length
                    ? `تمرین‌ها تموم شد. ${chat.missed.length.toLocaleString("fa-IR")} سؤال رو می‌تونیم با هم مرور کنیم.`
                    : "تمرین‌های این درس تموم شد. خسته نباشی!"
                }
              >
                {status === "coming_soon" && (
                  <span className="text-sm">درس بعدی به‌زودی آماده می‌شه.</span>
                )}
                {status === "locked" && (
                  <span className="text-sm">
                    با تمرین بیشتر می‌تونی درس بعدی رو باز کنی.
                  </span>
                )}
              </Guide>
            </div>
          )}
        </div>
      )}
      {showBottomComposer && (
        <LofiComposer
          canToggleMode={canToggleMode}
          contextHintFa={composerHint}
          germanMode={false}
          interactiveContent={interactiveContent}
          mobileFrame={mobileFrame}
          mode={composerMode}
          placeholder="پیام آزاد، ویس یا فایل…"
          waitingLabel={waitingLabel}
          onHeightChange={onDockHeightChange}
          onSendFile={handleFreeFile}
          onSendText={handleFreeText}
          onSendVoice={handleFreeVoice}
          onToggleMode={() => setFreeOverride((prev) => !prev)}
        />
      )}
      {replay !== null && (
        <LofiVideoOverlay
          open
          videoUrl={lesson.video.url}
          captionsUrl={lesson.video.captionsUrl}
          mobileFrame={mobileFrame}
          durationMs={lesson.video.durationMs}
          startMs={replay}
          titleFa={lesson.title}
          onClose={() => setReplay(null)}
        />
      )}
    </>
  );
}
