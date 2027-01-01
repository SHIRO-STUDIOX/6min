"use client";

import { Button } from "@heroui/react";
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { KloochState } from "./klooch-clips";
import { LofiPostCardThread } from "./lofi-chat-thread";
import { LofiComposer } from "./lofi-composer";
import { LofiGuidedLesson, type RealVideoBridge } from "./lofi-guided-lesson";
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
import {
  LofiDockedSurfaceBar,
  LofiHorizontalLessonSwipe,
  LofiLoopySurface,
  LofiVideoSurfaceSlot,
} from "./lofi-surface-stage";
import { LofiVideoOverlay } from "./lofi-video-overlay";

import { LessonVideo } from "@/components/organisms/lesson-video";

const INTRO_STORAGE_KEY = "shish-lofi-intro-seen";
const NAME_STORAGE_KEY = "shish-lofi-user-name";
const AGE_STORAGE_KEY = "shish-lofi-user-age";
const TRACK_STORAGE_KEY = "shish-lofi-learner-track";
const GOAL_STORAGE_KEY = "shish-lofi-daily-goal";
const BRIEFED_STORAGE_KEY = "shish-lofi-briefed-lessons";

function buildInitialStates(): Record<number, LofiLessonState> {
  const map: Record<number, LofiLessonState> = {};

  for (const lesson of LOFI_LESSONS) {
    map[lesson.number] = createInitialLessonState(lesson.number);
  }

  return map;
}

export function LofiShell() {
  const [showIntro, setShowIntro] = useState(false);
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
  const [videoOverlayOpen, setVideoOverlayOpen] = useState(false);
  const [realVideoBridge, setRealVideoBridge] =
    useState<RealVideoBridge | null>(null);
  const [realVideoCredited, setRealVideoCredited] = useState(false);
  const [liveMascotState, setLiveMascotState] = useState<KloochState>("idle");
  const [briefedLessons, setBriefedLessons] = useState<Record<number, boolean>>(
    {},
  );
  const [dockHeight, setDockHeight] = useState(88);
  const [lessonStates, setLessonStates] = useState<
    Record<number, LofiLessonState>
  >(() => buildInitialStates());

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const railAnchorRef = useRef<HTMLDivElement | null>(null);
  const chatSurfaceRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef(0);

  const nextId = useCallback((prefix: string) => {
    msgCounterRef.current += 1;

    return `${prefix}-${msgCounterRef.current}`;
  }, []);

  // Restore saved onboarding picks; open directly on the lesson onboarding card unless ?intro=1.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("intro") === "1") setShowIntro(true);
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
      const savedBriefed = window.sessionStorage.getItem(BRIEFED_STORAGE_KEY);
      if (savedBriefed) {
        const parsed = JSON.parse(savedBriefed);
        if (parsed && typeof parsed === "object") setBriefedLessons(parsed);
      }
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
    setVideoOverlayOpen(false);

    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  };

  const handleReplayIntro = () => {
    setShowIntro(true);
    setScrollCollapse(0);
    setVideoOverlayOpen(false);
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
      window.sessionStorage.removeItem(BRIEFED_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setBriefedLessons({});
    setRealVideoCredited(false);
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

    if (!scrollEl) return;
    const isScrollUnlocked =
      activeLessonNumber === 1 ? realVideoCredited : activeState.videoCompleted;
    if (!isScrollUnlocked) {
      if (scrollCollapse !== 0) setScrollCollapse(0);
      return;
    }

    const thresholdPx = Math.max(
      180,
      Math.min(340, Math.round(scrollEl.clientHeight * 0.36)),
    );
    const nextCollapse = Math.max(
      0,
      Math.min(1, scrollEl.scrollTop / thresholdPx),
    );
    const rounded = Math.round(nextCollapse * 20) / 20;

    if (rounded !== scrollCollapse) {
      setScrollCollapse(rounded);
      if (rounded < 0.8 && videoOverlayOpen) {
        setVideoOverlayOpen(false);
      }
    }
  };

  const isLessonBriefed = Boolean(briefedLessons[activeLessonNumber]);

  const handleConfirmBriefing = useCallback((lessonNumber: number) => {
    setBriefedLessons((prev) => {
      const next = { ...prev, [lessonNumber]: true };
      try {
        window.sessionStorage.setItem(
          BRIEFED_STORAGE_KEY,
          JSON.stringify(next),
        );
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, []);

  const canScrollToChat =
    activeLessonNumber === 1
      ? isLessonBriefed && realVideoCredited
      : isLessonBriefed && activeLesson.status !== "coming-soon";
  const showDockedBar = stickyMiniBar && scrollCollapse >= 0.8 && !showIntro;

  const handleExpandLoopy = useCallback(() => {
    setVideoOverlayOpen(false);
    chatScrollRef.current?.scrollTo({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      top: 0,
    });
  }, []);

  const handleEnterChatSurface = useCallback(() => {
    const scrollEl = chatScrollRef.current;
    if (!scrollEl) return;
    const targetTop = Math.max(240, Math.round(scrollEl.clientHeight * 0.44));
    scrollEl.scrollTo({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      top: targetTop,
    });
  }, []);

  return (
    <div
      data-lofi-root
      className="relative isolate flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground"
      dir="rtl"
    >
      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Top header temporarily disabled while tuning the docked Klooch orb */}
        {/* {!showIntro && (
          <LofiTopBar
            activeLessonNumber={activeLessonNumber}
            mobileFrame={mobileFrame}
            stickyMiniBar={stickyMiniBar}
            onJumpToLesson={handleSelectLesson}
            onReplayIntro={handleReplayIntro}
            onToggleMobileFrame={() => setMobileFrame((prev) => !prev)}
            onToggleStickyMiniBar={() => setStickyMiniBar((prev) => !prev)}
          />
        )} */}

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
              <LofiDockedSurfaceBar
                isPlaying={activeState.isPlaying}
                lesson={activeLesson}
                mascotState={
                  activeLessonNumber === 1
                    ? liveMascotState
                    : activeLesson.status === "coming-soon"
                      ? "sleeping"
                      : activeState.lessonFinished
                        ? "celebrating"
                        : activeState.videoCompleted
                          ? "asking"
                          : "waiting"
                }
                mobileFrame={mobileFrame}
                visible={showDockedBar}
                onExpandLoopy={handleExpandLoopy}
                onOpenVideoOverlay={() => setVideoOverlayOpen(true)}
                onSelectLesson={handleSelectLesson}
                onTogglePlay={() => handleTogglePlay(activeLesson.number)}
              />

              <div
                ref={chatScrollRef}
                data-lofi-chat-scroll
                className={`min-h-0 flex-1 overflow-x-hidden overscroll-x-contain ${
                  canScrollToChat
                    ? "overflow-y-auto"
                    : "flex flex-col overflow-y-hidden"
                }`}
                style={{
                  maskImage: showDockedBar
                    ? "linear-gradient(transparent 132px, black 172px)"
                    : undefined,
                  paddingBottom: canScrollToChat
                    ? `${Math.max(88, dockHeight + 24)}px`
                    : "12px",
                  touchAction: "pan-y",
                }}
                onScroll={handleChatScroll}
              >
                <LofiHorizontalLessonSwipe
                  activeLessonNumber={activeLessonNumber}
                  disabled={showDockedBar}
                  fillHeight={!canScrollToChat}
                  onSelectLesson={handleSelectLesson}
                >
                  <div
                    ref={railAnchorRef}
                    className={`mx-auto flex w-full flex-col gap-1.5 px-3 pt-1 ${
                      canScrollToChat ? "" : "min-h-0 flex-1"
                    }`}
                    style={{
                      maxWidth: mobileFrame
                        ? "374px"
                        : "min(524px, calc(100vw - 16px))",
                    }}
                  >
                    {/* Surface 1: Fills everything above Video in briefing/watch phase, settles to ~40dvh once chat unlocks */}
                    <LofiLoopySurface
                      briefed={isLessonBriefed}
                      collapseProgress={stickyMiniBar ? scrollCollapse : 0}
                      credited={
                        activeLessonNumber === 1
                          ? realVideoCredited
                          : activeState.videoCompleted
                      }
                      fillAvailable={!canScrollToChat}
                      isComingSoon={activeLesson.status === "coming-soon"}
                      lessonNumber={activeLesson.number}
                      lessonTitleFa={activeLesson.titleFa}
                      liveMascotState={
                        activeLessonNumber === 1 ? liveMascotState : undefined
                      }
                      userName={userName}
                      onConfirmBriefing={() =>
                        handleConfirmBriefing(activeLessonNumber)
                      }
                    />

                    {/* Surface 2: Frameless 16:9 video surface — hidden during lesson onboarding so only the agent card shows */}
                    {isLessonBriefed && (
                      <LofiVideoSurfaceSlot
                        collapseProgress={stickyMiniBar ? scrollCollapse : 0}
                      >
                        <div
                          className="ios-squircle-card relative aspect-video w-full overflow-hidden bg-surface-secondary"
                          data-no-drag
                          data-video-frame={activeLesson.number}
                        >
                          {activeLessonNumber === 1 ? (
                            realVideoBridge ? (
                              <LessonVideo
                                {...realVideoBridge.player}
                                hideStatus
                                inline
                                persist
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <Play
                                  aria-hidden="true"
                                  className="size-8 fill-current text-muted"
                                />
                              </div>
                            )
                          ) : (
                            <Button
                              aria-label={
                                activeLesson.status === "coming-soon"
                                  ? `${activeLesson.titleFa} به‌زودی`
                                  : activeState.isPlaying
                                    ? "توقف ویدیو"
                                    : "پخش ویدیو"
                              }
                              className="flex h-full w-full items-center justify-center border-0 bg-surface-secondary p-0 shadow-none hover:bg-surface-tertiary"
                              isDisabled={activeLesson.status === "coming-soon"}
                              variant="ghost"
                              onPress={() =>
                                handleTogglePlay(activeLesson.number)
                              }
                            >
                              {activeLesson.status !== "coming-soon" && (
                                <span className="inline-flex size-14 items-center justify-center rounded-full bg-foreground text-background">
                                  {activeState.isPlaying ? (
                                    <Pause
                                      aria-hidden="true"
                                      className="size-6 fill-current"
                                    />
                                  ) : (
                                    <Play
                                      aria-hidden="true"
                                      className="size-6 translate-x-[1px] fill-current"
                                    />
                                  )}
                                </span>
                              )}
                            </Button>
                          )}
                        </div>
                      </LofiVideoSurfaceSlot>
                    )}

                    {/* Surface 3: Chat & exercises surface — invisible wrapper until briefing confirmed & video credited (avoids remounting LofiGuidedLesson) */}
                    {activeLessonNumber === 1 ? (
                      <section
                        ref={chatSurfaceRef}
                        aria-label="سطح چت و تمرین"
                        className={
                          canScrollToChat
                            ? "ios-squircle-card flex min-h-[220px] w-full flex-col gap-3 bg-surface p-4"
                            : "contents"
                        }
                        data-lofi-surface={canScrollToChat ? "chat" : undefined}
                        data-no-drag
                      >
                        <LofiGuidedLesson
                          briefed={isLessonBriefed}
                          lessonId="de-01"
                          mobileFrame={mobileFrame}
                          userName={userName}
                          onConfirmBriefing={() =>
                            handleConfirmBriefing(activeLessonNumber)
                          }
                          onDockHeightChange={setDockHeight}
                          onEnterChat={handleEnterChatSurface}
                          onGoNextLesson={() => handleSelectLesson(2)}
                          onScrollToBottom={() => {
                            const el = chatScrollRef.current;

                            if (el) {
                              el.scrollTo({
                                behavior: window.matchMedia(
                                  "(prefers-reduced-motion: reduce)",
                                ).matches
                                  ? "instant"
                                  : "smooth",
                                top: el.scrollHeight,
                              });
                            }
                          }}
                          onVideoBridgeChange={setRealVideoBridge}
                          onVideoCreditChange={setRealVideoCredited}
                          onMascotStateChange={setLiveMascotState}
                        />
                      </section>
                    ) : canScrollToChat ? (
                      <section
                        ref={chatSurfaceRef}
                        aria-label="سطح چت و تمرین"
                        className="ios-squircle-card flex min-h-[220px] w-full flex-col gap-3 bg-surface p-4"
                        data-lofi-surface="chat"
                        data-no-drag
                      >
                        <LofiPostCardThread
                          lesson={activeLesson}
                          mobileFrame={mobileFrame}
                          state={activeState}
                          userName={userName}
                          onGoNextLesson={() =>
                            handleSelectLesson(activeLessonNumber + 1)
                          }
                          onSkipToNextExercise={handleSkipToNextExercise}
                          onStartExercises={() =>
                            handleSimulate80(activeLessonNumber)
                          }
                          onSubmitExerciseAnswer={(id, payload) =>
                            handleSubmitExerciseAnswer(id, payload)
                          }
                        />
                      </section>
                    ) : null}
                  </div>
                </LofiHorizontalLessonSwipe>
              </div>

              {videoOverlayOpen && (
                <LofiVideoOverlay
                  open
                  captionsUrl={realVideoBridge?.player.captionsUrl ?? ""}
                  durationMs={
                    activeLessonNumber === 1 && realVideoBridge
                      ? realVideoBridge.player.durationMs
                      : activeLesson.durationSec * 1000
                  }
                  mobileFrame={mobileFrame}
                  startMs={0}
                  titleFa={activeLesson.titleFa}
                  videoUrl={
                    activeLessonNumber === 1 && realVideoBridge
                      ? realVideoBridge.player.src
                      : "/demo/synthetic.mp4"
                  }
                  onClose={() => setVideoOverlayOpen(false)}
                />
              )}

              {activeLessonNumber !== 1 && canScrollToChat && (
                <LofiComposer
                  contextHintFa={
                    activeContextExercise ? "پاسخ تمرین مکالمه فعال است" : null
                  }
                  disabled={activeLesson.status === "coming-soon"}
                  germanMode={Boolean(activeContextExercise)}
                  mobileFrame={mobileFrame}
                  mode="free"
                  placeholder={
                    activeContextExercise
                      ? activeContextExercise.placeholderDe
                      : "پیام آزاد، ویس یا فایل…"
                  }
                  onHeightChange={setDockHeight}
                  onSendText={handleComposerText}
                  onSendVoice={handleComposerVoice}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
