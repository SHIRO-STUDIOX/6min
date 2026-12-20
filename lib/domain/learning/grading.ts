export type Answer =
  | { choiceId: string }
  | { tokenIds: string[] }
  | { text: string }
  | { slots: Record<string, string> };

export type NormalizeOptions = {
  caseSensitive?: boolean;
  stripPunctuation?: boolean;
};

export type SlotAnswerKey =
  | { inputMode: "choice"; correctChoiceId: string }
  | {
      inputMode: "text";
      acceptedAnswers: string[];
      caseSensitive?: boolean;
      stripPunctuation?: boolean;
    };

export type V2AnswerKey =
  | { type: "choice"; correctChoiceId: string }
  | { type: "token-order"; acceptedOrders: string[][] }
  | {
      type: "text";
      acceptedAnswers: string[];
      caseSensitive: boolean;
      stripPunctuation: boolean;
    }
  | { type: "slots"; slots: Record<string, SlotAnswerKey> };

type LegacyAnswerKey = {
  choiceId?: string;
  tokenIds?: string[];
  accepted?: string[];
};

const TRAILING_PUNCTUATION_RE = /[.!?،؛]+$/u;

export function normalizeAnswerText(
  raw: string,
  options: NormalizeOptions = {},
): string {
  let value = raw.normalize("NFC").trim().replace(/\s+/g, " ");

  if (options.stripPunctuation) {
    value = value.replace(TRAILING_PUNCTUATION_RE, "").trim();
  }
  if (options.caseSensitive === false) {
    value = value.toLocaleLowerCase("de-DE");
  }

  return value;
}

function arrayEquals(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;

  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }

  return true;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toV2Key(key: unknown, fallbackKind?: string): V2AnswerKey | null {
  if (!isObjectRecord(key)) return null;

  if (key.type === "choice" && typeof key.correctChoiceId === "string") {
    return { type: "choice", correctChoiceId: key.correctChoiceId };
  }
  if (key.type === "token-order" && Array.isArray(key.acceptedOrders)) {
    return {
      type: "token-order",
      acceptedOrders: key.acceptedOrders as string[][],
    };
  }
  if (key.type === "text" && Array.isArray(key.acceptedAnswers)) {
    return {
      type: "text",
      acceptedAnswers: key.acceptedAnswers as string[],
      caseSensitive: Boolean(key.caseSensitive),
      stripPunctuation: Boolean(key.stripPunctuation),
    };
  }
  if (key.type === "slots" && isObjectRecord(key.slots)) {
    return {
      type: "slots",
      slots: key.slots as Record<string, SlotAnswerKey>,
    };
  }

  // Backward compatibility for v1 keys created by db-seed.ts.
  const legacy = key as LegacyAnswerKey;

  if (
    (fallbackKind === "vocabulary-match" || fallbackKind === "choice") &&
    typeof legacy.choiceId === "string"
  ) {
    return { type: "choice", correctChoiceId: legacy.choiceId };
  }
  if (
    (fallbackKind === "grammar-order" || fallbackKind === "token-order") &&
    Array.isArray(legacy.tokenIds)
  ) {
    return { type: "token-order", acceptedOrders: [legacy.tokenIds] };
  }
  if (
    (fallbackKind === "dictation" ||
      fallbackKind === "text" ||
      fallbackKind === "fill-blank" ||
      fallbackKind === "context-response") &&
    Array.isArray(legacy.accepted)
  ) {
    return {
      type: "text",
      acceptedAnswers: legacy.accepted,
      caseSensitive: true,
      stripPunctuation: false,
    };
  }

  return null;
}

export function gradeQuestion(answerKey: unknown, userAnswer: Answer): boolean {
  const key = toV2Key(answerKey);

  if (!key) throw new Error("GRADING_UNAVAILABLE");

  if (key.type === "choice") {
    return (
      "choiceId" in userAnswer && userAnswer.choiceId === key.correctChoiceId
    );
  }
  if (key.type === "token-order") {
    return (
      "tokenIds" in userAnswer &&
      key.acceptedOrders.some((order) => arrayEquals(userAnswer.tokenIds, order))
    );
  }
  if (key.type === "text") {
    if (!("text" in userAnswer)) return false;
    const opts = {
      caseSensitive: key.caseSensitive,
      stripPunctuation: key.stripPunctuation,
    };
    const actual = normalizeAnswerText(userAnswer.text, opts);

    return key.acceptedAnswers.some(
      (accepted) => normalizeAnswerText(accepted, opts) === actual,
    );
  }
  if (key.type === "slots") {
    if (!("slots" in userAnswer) || !isObjectRecord(userAnswer.slots)) {
      return false;
    }
    const entries = Object.entries(key.slots);

    if (entries.length === 0) return false;
    for (const [slotId, slotKey] of entries) {
      if (!Object.hasOwn(userAnswer.slots, slotId)) return false;
      const rawValue = userAnswer.slots[slotId];

      if (typeof rawValue !== "string") return false;
      if (slotKey.inputMode === "choice") {
        if (rawValue !== slotKey.correctChoiceId) return false;
      } else {
        const opts = {
          caseSensitive: slotKey.caseSensitive ?? false,
          stripPunctuation: slotKey.stripPunctuation ?? true,
        };
        const actual = normalizeAnswerText(rawValue, opts);
        const ok = slotKey.acceptedAnswers.some(
          (accepted) => normalizeAnswerText(accepted, opts) === actual,
        );

        if (!ok) return false;
      }
    }

    return true;
  }

  throw new Error("GRADING_UNAVAILABLE");
}

const SUPPORTED_LEGACY_KINDS = new Set([
  "vocabulary-match",
  "choice",
  "grammar-order",
  "token-order",
  "dictation",
  "text",
  "fill-blank",
  "context-response",
  "slots",
]);

export function gradeAnswer(
  kind: string,
  response: Answer,
  key: unknown,
): boolean {
  if (!SUPPORTED_LEGACY_KINDS.has(kind)) {
    throw new Error("GRADING_UNAVAILABLE");
  }
  const normalizedKey = toV2Key(key, kind);

  if (!normalizedKey) {
    // Preserve previous behavior for empty/malformed legacy keys on supported kinds.
    if (kind === "vocabulary-match" || kind === "choice") {
      return false;
    }
    if (kind === "grammar-order" || kind === "token-order") {
      return false;
    }
    if (kind === "dictation" || kind === "text") {
      return false;
    }
    throw new Error("GRADING_UNAVAILABLE");
  }

  return gradeQuestion(normalizedKey, response);
}
