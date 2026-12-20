import { expect, it } from "vitest";
import {
  gradeAnswer,
  gradeQuestion,
  normalizeAnswerText,
} from "../../lib/domain/learning/grading";
import { attemptSchema } from "../../lib/contracts/attempt";

it("grades matching, ordered token identities and normalized German text", () => {
  expect(
    gradeAnswer("vocabulary-match", { choiceId: "a" }, { choiceId: "a" }),
  ).toBe(true);
  expect(
    gradeAnswer("vocabulary-match", { choiceId: "b" }, { choiceId: "a" }),
  ).toBe(false);
  expect(
    gradeAnswer(
      "grammar-order",
      { tokenIds: ["1", "2"] },
      { tokenIds: ["2", "1"] },
    ),
  ).toBe(false);
  expect(
    gradeAnswer(
      "grammar-order",
      { tokenIds: ["2", "1"] },
      { tokenIds: ["2", "1"] },
    ),
  ).toBe(true);
  expect(
    gradeAnswer(
      "dictation",
      { text: "  Gru\u0308ße   Anna " },
      { accepted: ["Grüße Anna"] },
    ),
  ).toBe(true);
  expect(
    gradeAnswer(
      "dictation",
      { text: "Grusse Anna" },
      { accepted: ["Grüße Anna"] },
    ),
  ).toBe(false);
});
it("never invents pronunciation credit", () => {
  expect(() => gradeAnswer("pronunciation", { text: "Hallo" }, {})).toThrow(
    "GRADING_UNAVAILABLE",
  );
});
it("rejects client-computed grade and partial attempts", () => {
  const input = {
    lessonId: "de-01",
    revisionId: "de-01-v1",
    stageId: "de-01-1",
    kind: "full",
    completed: true,
    answers: [{ questionId: "q", revision: 1, response: { choiceId: "a" } }],
  };
  expect(attemptSchema.safeParse({ ...input, score: 1 }).success).toBe(false);
  expect(attemptSchema.safeParse({ ...input, completed: false }).success).toBe(
    false,
  );
});

it("grades v2 choice, multi-order token-order, text, and slots deterministically", () => {
  expect(
    gradeQuestion({ type: "choice", correctChoiceId: "a" }, { choiceId: "a" }),
  ).toBe(true);
  expect(
    gradeQuestion(
      {
        type: "token-order",
        acceptedOrders: [
          ["ich", "lerne", "heute"],
          ["heute", "lerne", "ich"],
        ],
      },
      { tokenIds: ["heute", "lerne", "ich"] },
    ),
  ).toBe(true);
  expect(
    gradeQuestion(
      {
        type: "token-order",
        acceptedOrders: [
          ["ich", "lerne", "heute"],
          ["heute", "lerne", "ich"],
        ],
      },
      { tokenIds: ["ich", "heute", "lerne"] },
    ),
  ).toBe(false);

  // Umlaut and sharp-s strictness + case sensitivity + trailing punctuation
  expect(
    normalizeAnswerText("  7,20  E-Mail! ", {
      caseSensitive: false,
      stripPunctuation: true,
    }),
  ).toBe("7,20 e-mail");
  expect(
    gradeQuestion(
      {
        type: "text",
        acceptedAnswers: ["schön"],
        caseSensitive: true,
        stripPunctuation: true,
      },
      { text: "schon" },
    ),
  ).toBe(false);
  expect(
    gradeQuestion(
      {
        type: "text",
        acceptedAnswers: ["schön"],
        caseSensitive: true,
        stripPunctuation: true,
      },
      { text: "schön!" },
    ),
  ).toBe(true);
  expect(
    gradeQuestion(
      {
        type: "text",
        acceptedAnswers: ["Morgen"],
        caseSensitive: true,
        stripPunctuation: false,
      },
      { text: "morgen" },
    ),
  ).toBe(false);
  expect(
    gradeQuestion(
      {
        type: "text",
        acceptedAnswers: ["Morgen"],
        caseSensitive: false,
        stripPunctuation: true,
      },
      { text: "morgen." },
    ),
  ).toBe(true);

  const slotKey = {
    type: "slots" as const,
    slots: {
      s1: { inputMode: "choice" as const, correctChoiceId: "stehe" },
      s2: {
        inputMode: "text" as const,
        acceptedAnswers: ["auf"],
        caseSensitive: false,
        stripPunctuation: true,
      },
    },
  };

  expect(
    gradeQuestion(slotKey, { slots: { s1: "stehe", s2: "Auf." } }),
  ).toBe(true);
  expect(gradeQuestion(slotKey, { slots: { s1: "stehe" } })).toBe(false);
  expect(
    gradeQuestion(slotKey, { slots: { s1: "stehst", s2: "auf" } }),
  ).toBe(false);
});

it("accepts slots responses in attemptSchema", () => {
  const input = {
    lessonId: "de-01",
    revisionId: "de-01-v2",
    stageId: "de-01-v2-guided",
    kind: "full",
    completed: true,
    answers: [
      {
        questionId: "q-slots-1",
        revision: 1,
        response: { slots: { s1: "stehe", s2: "auf" } },
      },
    ],
  };

  expect(attemptSchema.safeParse(input).success).toBe(true);
});
