import type { ReactNode } from "react";

export type ChatRole = "assistant" | "user" | "system";

export type ChatAlign = "start" | "end";

export type ChatTextDir = "rtl" | "ltr" | "auto";

export type ChatComposerStatus =
  "ready" | "submitting" | "streaming" | "disabled";

export type ChatAttachmentKind = "audio" | "video-segment" | "image" | "file";

export interface ChatAttachmentItem {
  id: string;
  kind: ChatAttachmentKind;
  title: string;
  subtitle?: string;
  url?: string;
  durationSec?: number;
  startSec?: number;
  endSec?: number;
  sizeLabel?: string;
}

export interface ChatSuggestionItem {
  id: string;
  label: string;
  value?: string;
  dir?: ChatTextDir;
  lang?: string;
}

export type QuestionnaireStepKind =
  "single-choice" | "multi-choice" | "short-text";

export type QuestionnaireState =
  | "ready"
  | "selected"
  | "submitting"
  | "correct"
  | "incorrect"
  | "collapsed-summary";

export interface QuestionnaireOption {
  id: string;
  label: string;
  dir?: ChatTextDir;
  lang?: string;
}

export interface QuestionnaireStep {
  id: string;
  prompt: string;
  promptDir?: ChatTextDir;
  promptLang?: string;
  helperText?: string;
  kind: QuestionnaireStepKind;
  options?: QuestionnaireOption[];
  placeholder?: string;
  inputDir?: ChatTextDir;
  inputLang?: string;
}

export type QuestionnaireAnswerValue = string | string[];

export interface ChatMessageTextPart {
  type: "text";
  id: string;
  text: string;
  dir?: ChatTextDir;
  lang?: string;
}

export interface ChatMessageAttachmentPart {
  type: "attachment";
  id: string;
  items: ChatAttachmentItem[];
}

export interface ChatMessageMarkerPart {
  type: "marker";
  id: string;
  label: string;
  counter?: string | number;
}

export interface ChatMessageSuggestionPart {
  type: "suggestions";
  id: string;
  items: ChatSuggestionItem[];
}

export interface ChatMessageQuestionnairePart {
  type: "questionnaire";
  id: string;
  title?: string;
  steps: QuestionnaireStep[];
  state?: QuestionnaireState;
  summaryText?: string;
  feedbackText?: string;
}

export interface ChatMessageCustomPart {
  type: "custom";
  id: string;
  rendererKey: string;
  payload: unknown;
}

export type ChatMessagePart =
  | ChatMessageTextPart
  | ChatMessageAttachmentPart
  | ChatMessageMarkerPart
  | ChatMessageSuggestionPart
  | ChatMessageQuestionnairePart
  | ChatMessageCustomPart;

export interface ChatMessageRecord {
  id: string;
  role: ChatRole;
  senderName?: string;
  timestamp?: string;
  avatarSrc?: string;
  avatarFallback?: string;
  parts: ChatMessagePart[];
}

/**
 * Extension point for future scripted flows (Loopy) or Generative UI runtimes
 * (e.g. `@openuidev/react-lang`) without rewriting chat primitives.
 */
export type ChatPartRendererMap = Partial<{
  [K in ChatMessagePart["type"]]: (
    part: Extract<ChatMessagePart, { type: K }>,
    message: ChatMessageRecord,
  ) => ReactNode;
}>;
