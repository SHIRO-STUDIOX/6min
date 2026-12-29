"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { LofiPostCardThread } from "./lofi-chat-thread";
import { LofiComposer } from "./lofi-composer";
import {
  LofiLupiIntro,
  type LofiLearnerTrackId,
  type LoopyToneId,
} from "./lofi-lupi-intro";
import {
  createInitialLessonState,
  LOFI_LESSONS,
  normalizeGermanText,
  pickPlayfulLoopyReply,
  type LofiChatBubble,
  type LofiLessonState,
} from "./lofi-mock-data";
import { LofiTopBar } from "./lofi-top-bar";
import { LofiStickyMiniBar, LofiVideoRail } from "./lofi-video-rail";

const INTRO_STORAGE_KEY = "shish-lofi-intro-seen";
const NAME_STORAGE_KEY = "shish-lofi-user-name";
const AGE_STORAGE_KEY = "shish-lofi-user-age";
const TRACK_STORAGE_KEY = "shish-lofi-learner-track";
const GOAL_STORAGE_KEY = "shish-lofi-daily-goal";

function buildInitialStates(): Record<number, LofiLessonState> {
  const map: Record<number, LofiLessonState> = {};

  for (const lesson of LOFI_LESSONS) {
    map[lesson.number] = createInitialLessonState(lesson.number);
  }

  return map;
}

export function LofiShell() {
  const [showIntro, setShowIntro] = useState(true);
  const [userName, setUserName] = useState("");
  const [userAge, setUserAge] = useState("");
  const [learnerTrack, setLearnerTrack] =
    useState<LofiLearnerTrackId>("beginner");
  const [dailyGoalId, setDailyGoalId] = useState<string | null>(null);
  const [loopyTone, setLoopyTone] = useState<LoopyToneId>("friendly");
  const [activeLessonNumber, setActiveLessonNumber] = useState(1);
  const [stickyMiniBar, setStickyMiniBar] = useState(true);
  const [mobileFrame, setMobileFrame] = useState(false);
  const [scrollCollapse, setScrollCollapse] = useState(0);
  const [lessonStates, setLessonStates] = useState<
    Record<number, LofiLessonState>
  >(() => buildInitialStates());

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const railAnchorRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef(0);

  const nextId = useCallback((prefix: string) => {
    msgCounterRef.current += 1;

    return `${prefix}-${msgCounterRef.current}`;
  }, []);

  // Restore saved onboarding picks without auto-skipping the intro screen while testing.
  useEffect(() => {
    try {
      const savedName = window.sessionStorage.getItem(NAME_STORAGE_KEY);
      const savedAge = window.sessionStorage.getItem(AGE_STORAGE_KEY);
      const savedTrack = window.sessionStorage.getItem(TRACK_STORAGE_KEY);
      const savedGoal = window.sessionStorage.getItem(GOAL_STORAGE_KEY);

      if (savedName) setUserName(savedName);
      if (savedAge) setUserAge(savedAge);
      if (savedTrack === "beginner" || savedTrack === "review") {
        setLearnerTrack(savedTrack);
      }
      if (savedGoal) setDailyGoalId(savedGoal);
    } catch {
      // Ignore storage access errors in restricted environments.
    }
  }, []);

  const handleSaveUserName = useCallback((name: string) => {
    setUserName(name);

    try {
      window.sessionStorage.setItem(NAME_STORAGE_KEY, name);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const handleSaveUserAge = useCallback((age: string) => {
    setUserAge(age);

    try {
      window.sessionStorage.setItem(AGE_STORAGE_KEY, age);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const handleSelectLearnerTrack = useCallback((track: LofiLearnerTrackId) => {
    setLearnerTrack(track);

    try {
      window.sessionStorage.setItem(TRACK_STORAGE_KEY, track);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const handleSelectDailyGoal = useCallback((goalId: string) => {
    setDailyGoalId(goalId);

    try {
      window.sessionStorage.setItem(GOAL_STORAGE_KEY, goalId);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const activeLesson =
    LOFI_LESSONS.find((lesson) => lesson.number === activeLessonNumber) ??
    LOFI_LESSONS[0]!;
  const activeState =
    lessonStates[activeLessonNumber] ??
    createInitialLessonState(activeLessonNumber);

  // Simulated video playback progress timer for active lesson.
  useEffect(() => {
    if (!activeState.isPlaying || showIntro) return;
    const timer = window.setInterval(() => {
      setLessonStates((prev) => {
        const current =
          prev[activeLessonNumber] ??
          createInitialLessonState(activeLessonNumber);
        const nextProgress = Math.min(100, current.videoProgress + 6);
        const reached80 = nextProgress >= 80;

        return {
          ...prev,
          [activeLessonNumber]: {
            ...current,
            isPlaying: nextProgress < 100,
            videoCompleted: current.videoCompleted || reached80,
            videoProgress: nextProgress,
          },
        };
      });
    }, 800);

    return () => window.clearInterval(timer);
  }, [activeLessonNumber, activeState.isPlaying, showIntro]);

  const handleStartFromIntro = (lessonNumber = 1) => {
    setShowIntro(false);
    setActiveLessonNumber(Math.max(1, Math.min(60, lessonNumber)));
    setScrollCollapse(0);

    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  };

  const handleReplayIntro = () => {
    setShowIntro(true);
    setScrollCollapse(0);
    setLessonStates((prev) => {
      const next = { ...prev };

      Object.keys(next).forEach((key) => {
        const num = Number(key);

        if (next[num]?.isPlaying) {
          next[num] = { ...next[num]!, isPlaying: false };
        }
      });

      return next;
    });

    try {
      window.sessionStorage.removeItem(INTRO_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  const handleSelectLesson = useCallback((lessonNumber: number) => {
    const clamped = Math.max(1, Math.min(60, lessonNumber));

    setShowIntro(false);
    setActiveLessonNumber(clamped);
    setScrollCollapse(0);
    setLessonStates((prev) => {
      const next = { ...prev };

      Object.keys(next).forEach((key) => {
        const num = Number(key);

        if (num !== clamped && next[num]?.isPlaying) {
          next[num] = { ...next[num]!, isPlaying: false };
        }
      });

      return next;
    });

    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({ behavior: "auto", top: 0 });
    }
  }, []);

  const handleTogglePlay = useCallback((lessonNumber: number) => {
    setLessonStates((prev) => {
      const current =
        prev[lessonNumber] ?? createInitialLessonState(lessonNumber);

      return {
        ...prev,
        [lessonNumber]: {
          ...current,
          isPlaying: !current.isPlaying,
        },
      };
    });
  }, []);

  const handleSimulate80 = useCallback((lessonNumber: number) => {
    setLessonStates((prev) => {
      const current =
        prev[lessonNumber] ?? createInitialLessonState(lessonNumber);

      return {
        ...prev,
        [lessonNumber]: {
          ...current,
          isPlaying: false,
          videoCompleted: true,
          videoProgress: Math.max(current.videoProgress, 80),
        },
      };
    });
  }, []);

  const handleSubmitExerciseAnswer = useCallback(
    (
      exerciseId: string,
      payload: { isCorrect: boolean; summaryText: string; ltrSummary?: string },
      overrideLessonNumber?: number,
    ) => {
      const lessonNum = overrideLessonNumber ?? activeLessonNumber;
      const lesson = LOFI_LESSONS.find((l) => l.number === lessonNum);
      const exercise = lesson?.exercises.find((e) => e.id === exerciseId);

      if (!lesson || !exercise) return;

      const userBubble: LofiChatBubble = {
        id: nextId("u"),
        isCorrect: payload.isCorrect,
        kind: "answer",
        ltrText: payload.ltrSummary,
        role: "user",
        text: payload.summaryText,
      };
      const lupiBubble: LofiChatBubble = {
        id: nextId("l"),
        role: "lupi",
        text: payload.isCorrect
          ? exercise.correctFeedbackFa
          : exercise.wrongFeedbackFa,
        tone: payload.isCorrect ? "success" : "error",
      };

      setLessonStates((prev) => {
        const current = prev[lessonNum] ?? createInitialLessonState(lessonNum);
        const alreadySolved = current.completedExerciseIds.includes(exerciseId);
        const nextSolved =
          payload.isCorrect && !alreadySolved
            ? [...current.completedExerciseIds, exerciseId]
            : current.completedExerciseIds;
        const nextStepIndex = payload.isCorrect
          ? Math.min(lesson.exercises.length - 1, current.stepIndex + 1)
          : current.stepIndex;
        const finished =
          current.lessonFinished ||
          (payload.isCorrect && nextSolved.length >= lesson.exercises.length);
        const existingBubbles = current.bubblesByStep[exerciseId] ?? [];

        return {
          ...prev,
          [lessonNum]: {
            ...current,
            bubblesByStep: {
              ...current.bubblesByStep,
              [exerciseId]: [...existingBubbles, userBubble, lupiBubble],
            },
            completedExerciseIds: nextSolved,
            failedAttemptCount: payload.isCorrect
              ? current.failedAttemptCount
              : {
                  ...current.failedAttemptCount,
                  [exerciseId]:
                    (current.failedAttemptCount[exerciseId] ?? 0) + 1,
                },
            lessonFinished: finished,
            stepIndex: nextStepIndex,
          },
        };
      });
    },
    [activeLessonNumber, nextId],
  );

  const handleSkipToNextExercise = useCallback(
    (exerciseId: string) => {
      const lesson = activeLesson;

      setLessonStates((prev) => {
        const current =
          prev[lesson.number] ?? createInitialLessonState(lesson.number);
        const nextSolved = current.completedExerciseIds.includes(exerciseId)
          ? current.completedExerciseIds
          : [...current.completedExerciseIds, exerciseId];
        const nextStep = Math.min(
          lesson.exercises.length - 1,
          current.stepIndex + 1,
        );
        const finished = nextSolved.length >= lesson.exercises.length;

        return {
          ...prev,
          [lesson.number]: {
            ...current,
            completedExerciseIds: nextSolved,
            lessonFinished: finished,
            stepIndex: nextStep,
          },
        };
      });
    },
    [activeLesson],
  );

  // Detect if active exercise is an unsolved context-response wired to bottom composer.
  const currentVisibleExercise =
    !showIntro &&
    activeLesson.status !== "coming-soon" &&
    activeState.videoCompleted
      ? activeLesson.exercises[activeState.stepIndex]
      : undefined;
  const activeContextExercise =
    currentVisibleExercise &&
    currentVisibleExercise.kind === "context-response" &&
    !activeState.completedExerciseIds.includes(currentVisibleExercise.id)
      ? currentVisibleExercise
      : undefined;

  const handleComposerText = (rawText: string) => {
    if (activeContextExercise) {
      const normalized = normalizeGermanText(rawText);
      const isCorrect = activeContextExercise.acceptedKeywords.some((kw) =>
        normalized.includes(normalizeGermanText(kw)),
      );

      handleSubmitExerciseAnswer(activeContextExercise.id, {
        isCorrect,
        ltrSummary: rawText,
        summaryText: rawText,
      });

      return;
    }

    const userBubble: LofiChatBubble = {
      id: nextId("fu"),
      kind: "text",
      role: "user",
      text: rawText,
    };
    const lupiReply: LofiChatBubble = {
      id: nextId("fl"),
      role: "lupi",
      text: pickPlayfulLoopyReply(userName, msgCounterRef.current),
    };

    setLessonStates((prev) => {
      const current =
        prev[activeLessonNumber] ??
        createInitialLessonState(activeLessonNumber);

      return {
        ...prev,
        [activeLessonNumber]: {
          ...current,
          freeMessages: [...current.freeMessages, userBubble, lupiReply],
        },
      };
    });
  };

  const handleComposerVoice = (durationSec: number) => {
    if (activeContextExercise) {
      handleSubmitExerciseAnswer(activeContextExercise.id, {
        isCorrect: true,
        summaryText: `ویس تستی (${durationSec} ثانیه)`,
      });

      return;
    }

    const voiceBubble: LofiChatBubble = {
      durationSec,
      id: nextId("vu"),
      kind: "voice",
      role: "user",
      text: "ویس تستی",
    };
    const lupiReply: LofiChatBubble = {
      id: nextId("vl"),
      role: "lupi",
      text: pickPlayfulLoopyReply(userName, msgCounterRef.current),
    };

    setLessonStates((prev) => {
      const current =
        prev[activeLessonNumber] ??
        createInitialLessonState(activeLessonNumber);

      return {
        ...prev,
        [activeLessonNumber]: {
          ...current,
          freeMessages: [...current.freeMessages, voiceBubble, lupiReply],
        },
      };
    });
  };

  const handleChatScroll = () => {
    const scrollEl = chatScrollRef.current;
    const railEl = railAnchorRef.current;

    if (!scrollEl || !railEl) return;
    const scrollRect = scrollEl.getBoundingClientRect();
    const railRect = railEl.getBoundingClientRect();
    // Start shrinking smoothly as the card top passes the scroll viewport top,
    // and dock into the compact sticky video card once ~45% of the card has scrolled past.
    const passedPx = scrollRect.top + 12 - railRect.top;
    const thresholdPx = Math.max(120, railRect.height * 0.45);
    const nextCollapse = Math.max(0, Math.min(1, passedPx / thresholdPx));
    const rounded = Math.round(nextCollapse * 20) / 20;

    if (rounded !== scrollCollapse) {
      setScrollCollapse(rounded);
    }
  };

  const handleScrollToCard = () => {
    const railEl = railAnchorRef.current;

    if (!railEl) return;
    railEl.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const showMiniBar = stickyMiniBar && scrollCollapse >= 0.85 && !showIntro;

  return (
    <div
      data-lofi-root
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground"
      dir="rtl"
    >
      {/* Full-bleed Hiroshi Nagai coastline background (pure, no scrim overlay) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-bottom bg-no-repeat"
        style={{
          backgroundImage: 'url("/images/hiroshi-nagai-coastline.webp")',
          backgroundPosition: "center bottom",
        }}
      />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <LofiTopBar
          activeLessonNumber={activeLessonNumber}
          mobileFrame={mobileFrame}
          stickyMiniBar={stickyMiniBar}
          onJumpToLesson={handleSelectLesson}
          onReplayIntro={handleReplayIntro}
          onToggleMobileFrame={() => setMobileFrame((prev) => !prev)}
          onToggleStickyMiniBar={() => setStickyMiniBar((prev) => !prev)}
        />

        <div
          className={`relative flex min-h-0 flex-1 flex-col overflow-hidden transition-all duration-300 motion-reduce:transition-none ${
            mobileFrame ? "mx-auto w-[390px] max-w-full" : "w-full"
          }`}
          data-lofi-frame={mobileFrame ? "mobile-390" : "full"}
        >
          {showIntro ? (
            <LofiLupiIntro
              dailyGoalId={dailyGoalId}
              learnerTrack={learnerTrack}
              loopyTone={loopyTone}
              userAge={userAge}
              userName={userName}
              onSaveUserAge={handleSaveUserAge}
              onSaveUserName={handleSaveUserName}
              onSelectDailyGoal={handleSelectDailyGoal}
              onSelectLearnerTrack={handleSelectLearnerTrack}
              onSelectTone={setLoopyTone}
              onStart={handleStartFromIntro}
            />
          ) : (
            <>
              <LofiStickyMiniBar
                isPlaying={activeState.isPlaying}
                lesson={activeLesson}
                mobileFrame={mobileFrame}
                progress={activeState.videoProgress}
                videoCompleted={activeState.videoCompleted}
                visible={showMiniBar}
                onScrollToCard={handleScrollToCard}
                onSelectLesson={handleSelectLesson}
                onTogglePlay={handleTogglePlay}
              />

              <div
                ref={chatScrollRef}
                data-lofi-chat-scroll
                className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-x-contain"
                style={{ touchAction: "pan-y" }}
                onScroll={handleChatScroll}
              >
                <div
                  aria-hidden="true"
                  className="w-full pt-3"
                  style={{
                    minHeight: mobileFrame
                      ? "max(0px, calc((100% - 350px - 80px) / 2))"
                      : "max(0px, calc((100% - min(500px, calc(100vw - 40px)) - 80px) / 2))",
                  }}
                />

                <div ref={railAnchorRef} className="w-full">
                  <LofiVideoRail
                    activeLessonNumber={activeLessonNumber}
                    lessonStates={lessonStates}
                    lessons={LOFI_LESSONS}
                    mobileFrame={mobileFrame}
                    scrollCollapse={stickyMiniBar ? scrollCollapse : 0}
                    onSelectLesson={handleSelectLesson}
                    onSimulate80={handleSimulate80}
                    onTogglePlay={handleTogglePlay}
                  />
                </div>

                <LofiPostCardThread
                  lesson={activeLesson}
                  mobileFrame={mobileFrame}
                  state={activeState}
                  userName={userName}
                  onGoNextLesson={() =>
                    handleSelectLesson(activeLessonNumber + 1)
                  }
                  onSkipToNextExercise={handleSkipToNextExercise}
                  onStartExercises={() => handleSimulate80(activeLessonNumber)}
                  onSubmitExerciseAnswer={(id, payload) =>
                    handleSubmitExerciseAnswer(id, payload)
                  }
                />
              </div>

              <LofiComposer
                contextHintFa={
                  activeContextExercise ? "پاسخ تمرین مکالمه فعال است" : null
                }
                disabled={activeLesson.status === "coming-soon"}
                germanMode={Boolean(activeContextExercise)}
                mobileFrame={mobileFrame}
                placeholder={
                  activeLesson.status === "coming-soon"
                    ? "در فاز دوم فعال می‌شود"
                    : activeContextExercise
                      ? activeContextExercise.placeholderDe
                      : "پیام تستی به لوپی..."
                }
                onSendText={handleComposerText}
                onSendVoice={handleComposerVoice}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
