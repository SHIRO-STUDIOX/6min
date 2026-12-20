import { z } from "zod";

export const cognitiveStepSchema = z.enum(["noticing", "guided", "transfer"]);
export type CognitiveStep = z.infer<typeof cognitiveStepSchema>;

export const exerciseKindSchema = z.enum([
  "choice",
  "vocabulary-match",
  "grammar-order",
  "fill-blank",
  "context-response",
]);
export type ExerciseKind = z.infer<typeof exerciseKindSchema>;

export const gradingTypeSchema = z.enum([
  "choice",
  "token-order",
  "text",
  "slots",
]);
export type GradingType = z.infer<typeof gradingTypeSchema>;

export const optionSchema = z
  .object({
    id: z.string().min(1),
    text: z.string(),
  })
  .strict();
export type QuestionOption = z.infer<typeof optionSchema>;

function allowedMediaHosts(): Set<string> {
  const raw = process.env.SHISH_ALLOWED_MEDIA_HOSTS ?? "";

  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isSafeMediaUrl(value: string): boolean {
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value)) return false;
  if (value.startsWith("/")) {
    if (value.startsWith("//")) return false;
    const pathPart = value.split(/[?#]/, 1)[0] ?? "";
    const segments = pathPart.split("/");

    if (segments.some((segment) => segment === "..")) return false;

    return true;
  }
  try {
    const parsed = new URL(value);

    if (parsed.protocol !== "https:") return false;

    return allowedMediaHosts().has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export const safeMediaUrlSchema = z
  .string()
  .min(1)
  .max(1000)
  .refine(isSafeMediaUrl, {
    message:
      "Media URL must be a safe relative path starting with / or an allowed HTTPS host",
  });

export const questionMediaSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("audio"),
      url: safeMediaUrlSchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal("video-segment"),
      assetId: z.string().min(1).max(120),
      startMs: z.number().int().nonnegative(),
      endMs: z.number().int().positive(),
    })
    .strict()
    .refine((value) => value.endMs > value.startMs, {
      message: "Video segment endMs must be greater than startMs",
      path: ["endMs"],
    }),
]);
export type QuestionMedia = z.infer<typeof questionMediaSchema>;

export const contextTurnSchema = z
  .object({
    speaker: z.string().min(1).max(80),
    text: z.string().min(1).max(1000),
  })
  .strict();
export type ContextTurn = z.infer<typeof contextTurnSchema>;

export const slotDefinitionSchema = z
  .object({
    id: z.string().min(1).max(80),
    label: z.string().min(1).max(120).optional(),
    inputMode: z.enum(["choice", "text"]),
    options: z.array(optionSchema).min(1).optional(),
  })
  .strict()
  .superRefine((slot, ctx) => {
    if (
      slot.inputMode === "choice" &&
      (!slot.options || slot.options.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Choice slot requires non-empty options",
      });
    }
    if (slot.options) {
      const seen = new Set<string>();

      for (const option of slot.options) {
        if (seen.has(option.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["options"],
            message: `Duplicate option id "${option.id}" in slot "${slot.id}"`,
          });
        }
        seen.add(option.id);
      }
    }
  });
export type SlotDefinition = z.infer<typeof slotDefinitionSchema>;

export function extractTemplateSlotIds(template: string): string[] {
  const matches = template.matchAll(/\{\{([^{}\s]+)\}\}/g);

  return Array.from(matches, (match) => match[1]!);
}

function validatePublicQuestionFields(
  question: {
    gradingType?: GradingType;
    options?: QuestionOption[];
    template?: string;
    slots?: SlotDefinition[];
  },
  ctx: z.RefinementCtx,
) {
  const gradingType = question.gradingType;

  if (gradingType === "choice" || gradingType === "token-order") {
    if (!question.options || question.options.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: `options is required when gradingType is "${gradingType}"`,
      });
    }
  }

  if (gradingType === undefined) {
    if (!question.options || question.options.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "options is required for legacy questions without gradingType",
      });
    }
  }

  if (question.options) {
    const seen = new Set<string>();

    for (const option of question.options) {
      if (seen.has(option.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: `Duplicate option id "${option.id}"`,
        });
      }
      seen.add(option.id);
    }
  }

  if (gradingType === "slots") {
    if (!question.template || !question.template.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["template"],
        message: 'template is required when gradingType is "slots"',
      });
    }
    if (!question.slots || question.slots.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["slots"],
        message: 'slots is required when gradingType is "slots"',
      });
    }
    if (question.template && question.slots && question.slots.length > 0) {
      const templateIds = extractTemplateSlotIds(question.template);
      const slotIds = question.slots.map((slot) => slot.id);
      const templateSet = new Set(templateIds);
      const slotSet = new Set(slotIds);

      if (templateSet.size !== templateIds.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["template"],
          message: "Duplicate placeholder in template",
        });
      }
      if (slotSet.size !== slotIds.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["slots"],
          message: "Duplicate slot id in slots",
        });
      }
      for (const id of templateIds) {
        if (!slotSet.has(id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["template"],
            message: `Template placeholder "{{${id}}}" has no matching slot definition`,
          });
        }
      }
      for (const id of slotIds) {
        if (!templateSet.has(id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["slots"],
            message: `Slot "${id}" is missing from template`,
          });
        }
      }
    }
  }
}

export const publicQuestionSchema = z
  .object({
    prompt: z.string().min(1),
    instruction: z.string().min(1).max(500).optional(),
    conceptId: z.string().min(1).max(160).optional(),
    gradingType: gradingTypeSchema.optional(),
    media: questionMediaSchema.optional(),
    contextTurns: z.array(contextTurnSchema).min(1).optional(),
    options: z.array(optionSchema).min(1).optional(),
    template: z.string().min(1).max(1000).optional(),
    slots: z.array(slotDefinitionSchema).min(1).optional(),
    allowLocalRecording: z.boolean().optional(),
  })
  .strict()
  .superRefine(validatePublicQuestionFields);

export type PublicQuestion = z.infer<typeof publicQuestionSchema> & {
  id: string;
  revision: number;
};

export type PublicStage = {
  id: string;
  order: number;
  kind: "video" | "exercise";
  exerciseKind: string | null;
  cognitiveStep?: CognitiveStep | null;
  title?: string;
  instruction?: string;
  activityLocked: boolean;
  questions: PublicQuestion[];
};

export const questionFeedbackSchema = z
  .object({
    explanationFa: z.string().min(1).max(1500).optional(),
    commonMistakeHintFa: z.string().min(1).max(1000).optional(),
    reviewTimestampMs: z.number().int().nonnegative().optional(),
  })
  .strict();
export type QuestionFeedback = z.infer<typeof questionFeedbackSchema>;

export const slotChoiceAnswerKeySchema = z
  .object({
    inputMode: z.literal("choice"),
    correctChoiceId: z.string().min(1),
  })
  .strict();

export const slotTextAnswerKeySchema = z
  .object({
    inputMode: z.literal("text"),
    acceptedAnswers: z.array(z.string().min(1)).min(1),
    caseSensitive: z.boolean().optional(),
    stripPunctuation: z.boolean().optional(),
  })
  .strict();

export const answerKeySchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("choice"),
      correctChoiceId: z.string().min(1),
    })
    .strict(),
  z
    .object({
      type: z.literal("token-order"),
      acceptedOrders: z.array(z.array(z.string().min(1)).min(1)).min(1),
    })
    .strict(),
  z
    .object({
      type: z.literal("text"),
      acceptedAnswers: z.array(z.string().min(1)).min(1),
      caseSensitive: z.boolean(),
      stripPunctuation: z.boolean(),
    })
    .strict(),
  z
    .object({
      type: z.literal("slots"),
      slots: z.record(
        z.string().min(1),
        z.discriminatedUnion("inputMode", [
          slotChoiceAnswerKeySchema,
          slotTextAnswerKeySchema,
        ]),
      ),
    })
    .strict(),
]);
export type AnswerKey = z.infer<typeof answerKeySchema>;

export const videoSegmentSchema = z
  .object({
    id: z.string().min(1).max(120),
    startMs: z.number().int().nonnegative(),
    endMs: z.number().int().positive(),
    label: z.string().min(1).max(160).optional(),
  })
  .strict()
  .refine((segment) => segment.endMs > segment.startMs, {
    message: "Segment endMs must be greater than startMs",
    path: ["endMs"],
  });

export const lessonQuestionPackageSchema = z
  .object({
    id: z.string().min(1).max(120),
    revision: z.number().int().positive().default(1),
    conceptId: z.string().min(1).max(160),
    prompt: z.string().min(1),
    instruction: z.string().min(1).max(500).optional(),
    gradingType: gradingTypeSchema,
    media: questionMediaSchema.optional(),
    contextTurns: z.array(contextTurnSchema).min(1).optional(),
    options: z.array(optionSchema).min(1).optional(),
    template: z.string().min(1).max(1000).optional(),
    slots: z.array(slotDefinitionSchema).min(1).optional(),
    allowLocalRecording: z.boolean().optional(),
    answerKey: answerKeySchema,
    feedback: questionFeedbackSchema.optional(),
  })
  .strict()
  .superRefine((question, ctx) => {
    validatePublicQuestionFields(question, ctx);
    if (question.answerKey.type !== question.gradingType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["answerKey", "type"],
        message: `answerKey.type "${question.answerKey.type}" must match gradingType "${question.gradingType}"`,
      });

      return;
    }

    if (question.answerKey.type === "choice") {
      const optionIds = new Set((question.options ?? []).map((o) => o.id));

      if (!optionIds.has(question.answerKey.correctChoiceId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["answerKey", "correctChoiceId"],
          message: `correctChoiceId "${question.answerKey.correctChoiceId}" is not in options`,
        });
      }
    }

    if (question.answerKey.type === "token-order") {
      const optionIds = (question.options ?? []).map((o) => o.id);
      const expectedSorted = [...optionIds].sort();

      for (const [idx, order] of question.answerKey.acceptedOrders.entries()) {
        const orderSorted = [...order].sort();
        const exactPermutation =
          orderSorted.length === expectedSorted.length &&
          orderSorted.every((id, i) => id === expectedSorted[i]);

        if (!exactPermutation) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["answerKey", "acceptedOrders", idx],
            message:
              "Each accepted order must be an exact permutation of options",
          });
        }
      }
    }

    if (question.answerKey.type === "slots") {
      const slotDefs = question.slots ?? [];
      const slotDefMap = new Map(slotDefs.map((slot) => [slot.id, slot]));
      const keyIds = Object.keys(question.answerKey.slots);

      for (const slot of slotDefs) {
        if (!Object.hasOwn(question.answerKey.slots, slot.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["answerKey", "slots", slot.id],
            message: `Missing answerKey entry for slot "${slot.id}"`,
          });
        }
      }

      for (const keyId of keyIds) {
        const slotDef = slotDefMap.get(keyId);
        const slotKey = question.answerKey.slots[keyId]!;

        if (!slotDef) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["answerKey", "slots", keyId],
            message: `answerKey references unknown slot "${keyId}"`,
          });
          continue;
        }
        if (slotDef.inputMode !== slotKey.inputMode) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["answerKey", "slots", keyId, "inputMode"],
            message: `Slot "${keyId}" answerKey inputMode "${slotKey.inputMode}" does not match slot inputMode "${slotDef.inputMode}"`,
          });
          continue;
        }
        if (slotKey.inputMode === "choice") {
          const validIds = new Set((slotDef.options ?? []).map((o) => o.id));

          if (!validIds.has(slotKey.correctChoiceId)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["answerKey", "slots", keyId, "correctChoiceId"],
              message: `correctChoiceId "${slotKey.correctChoiceId}" is not in slot "${keyId}" options`,
            });
          }
        }
      }
    }
  });
export type LessonQuestionPackage = z.infer<typeof lessonQuestionPackageSchema>;

export const videoStagePackageSchema = z
  .object({
    id: z.string().min(1).max(120),
    order: z.literal(0),
    kind: z.literal("video"),
    title: z.string().min(1).max(160).optional(),
    instruction: z.string().min(1).max(500).optional(),
  })
  .strict();

export const exerciseStagePackageSchema = z
  .object({
    id: z.string().min(1).max(120),
    order: z.number().int().min(1).max(4),
    kind: z.literal("exercise"),
    title: z.string().min(1).max(160),
    instruction: z.string().min(1).max(500).optional(),
    cognitiveStep: cognitiveStepSchema,
    exerciseKind: exerciseKindSchema,
    questions: z.array(lessonQuestionPackageSchema).min(1),
  })
  .strict();

export const lessonPolicySchema = z
  .object({
    videoWeight: z.number().int().min(0).max(100),
    unlockThreshold: z.number().int().min(1).max(100),
    requireTransferAttempt: z.boolean().optional().default(false),
  })
  .strict();
export type LessonPolicy = z.infer<typeof lessonPolicySchema>;

export const lessonPackageSchema = z
  .object({
    schemaVersion: z.literal(2),
    courseId: z.string().min(1).max(80).default("shish-de-60"),
    lessonId: z.string().regex(/^de-(0[1-9]|[1-5][0-9]|60)$/),
    sequenceNumber: z.number().int().min(1).max(60),
    contentVersion: z.string().min(1).max(64),
    titleFa: z.string().min(1).max(160),
    titleDe: z.string().min(1).max(160),
    demoOnly: z.boolean().optional().default(false),
    policy: lessonPolicySchema,
    video: z
      .object({
        assetId: z.string().min(1).max(120),
        url: safeMediaUrlSchema,
        durationMs: z.number().int().positive(),
        subtitleUrl: safeMediaUrlSchema.optional(),
        sourceLicense: z.string().min(1).max(200),
        segments: z.array(videoSegmentSchema).default([]),
      })
      .strict(),
    stages: z
      .array(
        z.discriminatedUnion("kind", [
          videoStagePackageSchema,
          exerciseStagePackageSchema,
        ]),
      )
      .min(3)
      .max(5),
  })
  .strict()
  .superRefine((pkg, ctx) => {
    const expectedId = `de-${String(pkg.sequenceNumber).padStart(2, "0")}`;

    if (pkg.lessonId !== expectedId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lessonId"],
        message: `lessonId "${pkg.lessonId}" does not match sequenceNumber ${pkg.sequenceNumber} (expected "${expectedId}")`,
      });
    }

    const segmentMap = new Map<string, { startMs: number; endMs: number }>();

    for (const [idx, seg] of pkg.video.segments.entries()) {
      if (seg.endMs > pkg.video.durationMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["video", "segments", idx, "endMs"],
          message: `Segment "${seg.id}" endMs (${seg.endMs}) exceeds video.durationMs (${pkg.video.durationMs})`,
        });
      }
      if (segmentMap.has(seg.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["video", "segments", idx, "id"],
          message: `Duplicate video segment id "${seg.id}"`,
        });
      } else {
        segmentMap.set(seg.id, { startMs: seg.startMs, endMs: seg.endMs });
      }
    }

    const videoStages = pkg.stages.filter((stage) => stage.kind === "video");
    const exerciseStages = pkg.stages.filter(
      (stage) => stage.kind === "exercise",
    );

    if (videoStages.length !== 1 || videoStages[0]?.order !== 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stages"],
        message: 'Package must contain exactly 1 video stage at order 0',
      });
    }
    if (exerciseStages.length < 2 || exerciseStages.length > 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stages"],
        message: "Package must contain between 2 and 4 exercise stages",
      });
    }

    const sortedOrders = exerciseStages
      .map((stage) => stage.order)
      .sort((a, b) => a - b);

    sortedOrders.forEach((order, index) => {
      if (order !== index + 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stages"],
          message: "Exercise stage orders must be contiguous starting at 1",
        });
      }
    });

    if (!exerciseStages.some((stage) => stage.cognitiveStep === "noticing")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stages"],
        message: 'At least one exercise stage must have cognitiveStep "noticing"',
      });
    }
    if (!exerciseStages.some((stage) => stage.cognitiveStep === "transfer")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stages"],
        message: 'At least one exercise stage must have cognitiveStep "transfer"',
      });
    }

    const stageIds = new Set<string>();
    const questionIds = new Set<string>();

    for (const [stageIdx, stage] of pkg.stages.entries()) {
      if (stageIds.has(stage.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stages", stageIdx, "id"],
          message: `Duplicate stage id "${stage.id}"`,
        });
      }
      stageIds.add(stage.id);

      if (stage.kind !== "exercise") continue;
      for (const [qIdx, q] of stage.questions.entries()) {
        if (questionIds.has(q.id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["stages", stageIdx, "questions", qIdx, "id"],
            message: `Duplicate question id "${q.id}" in package`,
          });
        }
        questionIds.add(q.id);

        if (q.media?.kind === "video-segment") {
          const media = q.media;

          if (media.assetId !== pkg.video.assetId) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["stages", stageIdx, "questions", qIdx, "media", "assetId"],
              message: `Question media assetId "${media.assetId}" does not match video.assetId "${pkg.video.assetId}"`,
            });
          }
          if (media.endMs > pkg.video.durationMs) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["stages", stageIdx, "questions", qIdx, "media", "endMs"],
              message: `Question video segment endMs exceeds video.durationMs (${pkg.video.durationMs})`,
            });
          }
          const matchesSegment = pkg.video.segments.some(
            (seg) =>
              seg.startMs === media.startMs && seg.endMs === media.endMs,
          );

          if (!matchesSegment) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["stages", stageIdx, "questions", qIdx, "media"],
              message:
                "Question video-segment must match one of video.segments",
            });
          }
        }

        if (
          q.feedback?.reviewTimestampMs !== undefined &&
          q.feedback.reviewTimestampMs > pkg.video.durationMs
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "stages",
              stageIdx,
              "questions",
              qIdx,
              "feedback",
              "reviewTimestampMs",
            ],
            message: `reviewTimestampMs exceeds video.durationMs (${pkg.video.durationMs})`,
          });
        }
      }
    }
  });
export type LessonPackage = z.infer<typeof lessonPackageSchema>;

export function toPublicQuestion(
  question: LessonQuestionPackage,
): Omit<PublicQuestion, "id" | "revision"> {
  const payload = {
    prompt: question.prompt,
    ...(question.instruction !== undefined
      ? { instruction: question.instruction }
      : {}),
    ...(question.conceptId !== undefined
      ? { conceptId: question.conceptId }
      : {}),
    ...(question.gradingType !== undefined
      ? { gradingType: question.gradingType }
      : {}),
    ...(question.media !== undefined ? { media: question.media } : {}),
    ...(question.contextTurns !== undefined
      ? { contextTurns: question.contextTurns }
      : {}),
    ...(question.options !== undefined ? { options: question.options } : {}),
    ...(question.template !== undefined ? { template: question.template } : {}),
    ...(question.slots !== undefined ? { slots: question.slots } : {}),
    ...(question.allowLocalRecording !== undefined
      ? { allowLocalRecording: question.allowLocalRecording }
      : {}),
  };

  return publicQuestionSchema.parse(payload);
}

export function demoContentAllowed() {
  return (
    process.env.SHISH_DEMO_MODE === "1" &&
    (process.env.SHISH_ENV === "development" ||
      process.env.SHISH_ENV === "test")
  );
}
