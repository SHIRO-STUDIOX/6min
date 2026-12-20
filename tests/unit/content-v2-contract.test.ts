import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  isSafeMediaUrl,
  lessonPackageSchema,
  publicQuestionSchema,
  toPublicQuestion,
} from "../../lib/contracts/content";

function loadFixture() {
  const path = resolve(process.cwd(), "tests/fixtures/lesson-v2-sample.json");

  return JSON.parse(readFileSync(path, "utf8"));
}

describe("Exercise Engine v2 contracts", () => {
  it("validates the reference lesson-v2-sample.json fixture", () => {
    const parsed = lessonPackageSchema.safeParse(loadFixture());

    expect(parsed.success).toBe(true);
  });

  it("rejects packages missing noticing or transfer steps", () => {
    const noNoticing = loadFixture();

    noNoticing.stages[1].cognitiveStep = "guided";
    expect(lessonPackageSchema.safeParse(noNoticing).success).toBe(false);

    const noTransfer = loadFixture();

    noTransfer.stages[3].cognitiveStep = "guided";
    expect(lessonPackageSchema.safeParse(noTransfer).success).toBe(false);
  });

  it("rejects fewer than 2 or more than 4 exercise stages", () => {
    const tooFew = loadFixture();

    tooFew.stages = [tooFew.stages[0], tooFew.stages[1]];
    expect(lessonPackageSchema.safeParse(tooFew).success).toBe(false);

    const tooMany = loadFixture();

    tooMany.stages.push(
      {
        ...tooMany.stages[1],
        id: "stage-4",
        order: 4,
        questions: [
          {
            ...tooMany.stages[1].questions[0],
            id: "q-extra-4",
          },
        ],
      },
      {
        ...tooMany.stages[1],
        id: "stage-5",
        order: 5,
        questions: [
          {
            ...tooMany.stages[1].questions[0],
            id: "q-extra-5",
          },
        ],
      },
    );
    expect(lessonPackageSchema.safeParse(tooMany).success).toBe(false);
  });

  it("rejects video segments exceeding durationMs and unsafe media URLs", () => {
    const badSegment = loadFixture();

    badSegment.video.segments[0].endMs = 99999;
    expect(lessonPackageSchema.safeParse(badSegment).success).toBe(false);

    expect(isSafeMediaUrl("/demo/video.mp4")).toBe(true);
    expect(isSafeMediaUrl("/demo/../secret")).toBe(false);
    expect(isSafeMediaUrl("//evil.example/x.mp4")).toBe(false);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("data:text/html,hi")).toBe(false);
  });

  it("rejects invalid correctChoiceId and non-permutation acceptedOrders", () => {
    const badChoice = loadFixture();

    badChoice.stages[1].questions[0].answerKey.correctChoiceId = "missing";
    expect(lessonPackageSchema.safeParse(badChoice).success).toBe(false);

    const badOrder = loadFixture();

    badOrder.stages[1].questions[1].answerKey.acceptedOrders = [
      ["t-ich", "t-lerne"],
    ];
    expect(lessonPackageSchema.safeParse(badOrder).success).toBe(false);
  });

  it("strips private answerKey and feedback via toPublicQuestion and rejects them in publicQuestionSchema", () => {
    const pkg = lessonPackageSchema.parse(loadFixture());
    const stage = pkg.stages[1];

    if (stage.kind !== "exercise") throw new Error("Expected exercise stage");
    const q = stage.questions[0];
    const pub = toPublicQuestion(q);

    expect("answerKey" in pub).toBe(false);
    expect("feedback" in pub).toBe(false);
    expect(() =>
      publicQuestionSchema.parse({ ...pub, feedback: { explanationFa: "x" } }),
    ).toThrow();
    expect(() =>
      publicQuestionSchema.parse({
        ...pub,
        answerKey: { type: "choice", correctChoiceId: "opt-a" },
      }),
    ).toThrow();
  });

  it("allows text questions without options and validates slot placeholders strictly", () => {
    const ok = publicQuestionSchema.safeParse({
      prompt: "Schreibe schön",
      gradingType: "text",
    });

    expect(ok.success).toBe(true);

    const badSlots = publicQuestionSchema.safeParse({
      prompt: "Fill",
      gradingType: "slots",
      template: "Ich {{s1}} {{s2}}.",
      slots: [{ id: "s1", inputMode: "text" }],
    });

    expect(badSlots.success).toBe(false);
  });
});
