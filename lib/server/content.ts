import { sql } from "drizzle-orm";
import { db } from "./db";
import { commercialAllowed } from "./access";
import { lessonAccess } from "../domain/identity/access";
import { ContentError, type Subject } from "./errors";
import {
  demoContentAllowed,
  gradingTypeSchema,
  publicQuestionSchema,
  type CognitiveStep,
  type PublicStage,
} from "../contracts/content";

export type NextLessonStatus = "available" | "locked" | "coming_soon" | "none";

function parseRevisionPolicy(raw: unknown): {
  subtitleUrl?: string;
  segments?: unknown[];
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const record = raw as Record<string, unknown>;
  return {
    ...(typeof record.subtitleUrl === "string"
      ? { subtitleUrl: record.subtitleUrl }
      : {}),
    ...(Array.isArray(record.segments) ? { segments: record.segments } : {}),
  };
}

function parseStagePublicConfig(raw: unknown): {
  title?: string;
  instruction?: string;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const record = raw as Record<string, unknown>;
  return {
    ...(typeof record.title === "string" ? { title: record.title } : {}),
    ...(typeof record.instruction === "string"
      ? { instruction: record.instruction }
      : {}),
  };
}

function parseGradingType(raw: unknown) {
  const parsed = gradingTypeSchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

export { ContentError } from "./errors";

export async function catalog(subject: Subject | null = null) {
  const [entitled, rows] = await Promise.all([
    commercialAllowed(subject, 4),
    db.execute(sql`SELECT l.id,l.sequence_number,l.short_title,l.published,r.demo_only,p.unlocked_at,p.effective_score,p.video_credited
    FROM lessons l LEFT JOIN lesson_revisions r ON r.id=l.current_revision_id
    LEFT JOIN lesson_progress p ON p.lesson_id=l.id AND p.subject_id=${subject?.id ?? ""}
    WHERE l.course_id='shish-de-60' ORDER BY l.sequence_number`),
  ]);
  return rows.rows.map((row) => {
    const published =
      Boolean(row.published) && (!row.demo_only || demoContentAllowed());
    return {
      id: row.id as string,
      number: Number(row.sequence_number),
      title: row.short_title as string,
      published,
      demoOnly: Boolean(row.demo_only),
      score: Number(row.effective_score ?? 0),
      videoCredited: Boolean(row.video_credited),
      access: lessonAccess({
        number: Number(row.sequence_number),
        published,
        pedagogical: row.sequence_number === 1 || Boolean(row.unlocked_at),
        entitled,
      }),
    };
  });
}

export async function lessonPublic(id: string, subject: Subject | null = null) {
  const result =
    await db.execute(sql`SELECT l.id,l.course_id,l.sequence_number,l.short_title,l.published,
    r.id AS revision_id,r.demo_only,r.video_url,r.video_asset_id,r.duration_ms,r.policy
    FROM lessons l JOIN lesson_revisions r ON r.id=l.current_revision_id WHERE l.id=${id}`);
  const row = result.rows[0];
  if (!row || !row.published || (row.demo_only && !demoContentAllowed()))
    throw new ContentError("CONTENT_UNAVAILABLE", 404);
  const revisionId = String(row.revision_id);
  const subjectId = subject?.id ?? "";
  const nextSeq = Number(row.sequence_number) + 1;
  const [
    progressRows,
    entitled,
    completedRows,
    stageRows,
    questionRows,
    nextRows,
    nextEntitled,
  ] = await Promise.all([
    db.execute(
      sql`SELECT video_credited,unlocked_at,effective_score FROM lesson_progress WHERE subject_id=${subjectId} AND lesson_id=${id}`,
    ),
    commercialAllowed(subject, Number(row.sequence_number)),
    db.execute(
      sql`SELECT DISTINCT stage_id FROM learning_attempts WHERE subject_id=${subjectId} AND revision_id=${revisionId} AND kind='full'`,
    ),
    db.execute(
      sql`SELECT id,stage_order,kind,exercise_type,cognitive_step,public_config FROM stages WHERE revision_id=${revisionId} ORDER BY stage_order`,
    ),
    db.execute(
      sql`SELECT q.stage_id,q.id,q.revision,q.public_config,q.grading_kind,q.concept_id FROM questions q JOIN stages s ON s.id=q.stage_id WHERE s.revision_id=${revisionId} AND q.active ORDER BY s.stage_order,q.stable_order`,
    ),
    db.execute(
      sql`SELECT l.id,l.sequence_number,l.published,r.demo_only,p.unlocked_at FROM lessons l LEFT JOIN lesson_revisions r ON r.id=l.current_revision_id LEFT JOIN lesson_progress p ON p.lesson_id=l.id AND p.subject_id=${subjectId} WHERE l.course_id=${String(row.course_id)} AND l.sequence_number=${nextSeq} LIMIT 1`,
    ),
    commercialAllowed(subject, nextSeq),
  ]);
  const progress = progressRows.rows[0];
  const access = lessonAccess({
    number: Number(row.sequence_number),
    published: true,
    pedagogical:
      Number(row.sequence_number) === 1 || Boolean(progress?.unlocked_at),
    entitled,
  });
  if (!access.canStart)
    throw new ContentError(access.reason ?? "ACCESS_DENIED", 403);
  const completed = new Set(completedRows.rows.map((item) => item.stage_id));
  const questionsByStage = new Map<string, PublicStage["questions"]>();
  for (const q of questionRows.rows) {
    const stageId = String(q.stage_id);
    const list = questionsByStage.get(stageId) ?? [];
    const parsedQuestion = publicQuestionSchema.parse(q.public_config);
    const gradingType =
      parsedQuestion.gradingType ?? parseGradingType(q.grading_kind);
    const conceptId =
      parsedQuestion.conceptId ??
      (typeof q.concept_id === "string" ? q.concept_id : undefined);
    list.push({
      id: q.id as string,
      revision: q.revision as number,
      ...parsedQuestion,
      ...(gradingType !== undefined ? { gradingType } : {}),
      ...(conceptId !== undefined ? { conceptId } : {}),
    });
    questionsByStage.set(stageId, list);
  }
  const stages: PublicStage[] = stageRows.rows.map((stage) => {
    const stageId = stage.id as string;
    const stageMeta = parseStagePublicConfig(stage.public_config);
    const cognitiveStep = (stage.cognitive_step ?? null) as CognitiveStep | null;
    return {
      id: stageId,
      order: stage.stage_order as number,
      kind: stage.kind as "video" | "exercise",
      exerciseKind: stage.exercise_type as string | null,
      ...(cognitiveStep !== null ? { cognitiveStep } : {}),
      ...(stageMeta.title !== undefined ? { title: stageMeta.title } : {}),
      ...(stageMeta.instruction !== undefined
        ? { instruction: stageMeta.instruction }
        : {}),
      activityLocked:
        Number(stage.stage_order) > 0 &&
        (!progress?.video_credited ||
          stageRows.rows.some(
            (prior) =>
              prior.kind === "exercise" &&
              Number(prior.stage_order) < Number(stage.stage_order) &&
              !completed.has(prior.id),
          )),
      questions: questionsByStage.get(stageId) ?? [],
    };
  });
  const policyMeta = parseRevisionPolicy(row.policy);
  const nextRow = nextRows.rows[0];
  let nextLessonStatus: NextLessonStatus = "none";
  if (nextRow) {
    const nextPublished =
      Boolean(nextRow.published) && (!nextRow.demo_only || demoContentAllowed());
    if (!nextPublished) {
      nextLessonStatus = "coming_soon";
    } else {
      const nextAccess = lessonAccess({
        number: Number(nextRow.sequence_number),
        published: true,
        pedagogical: Boolean(nextRow.unlocked_at),
        entitled: nextEntitled,
      });
      nextLessonStatus = nextAccess.canStart ? "available" : "locked";
    }
  }
  return {
    id: String(row.id),
    sequenceNumber: Number(row.sequence_number),
    title: String(row.short_title),
    currentRevisionId: revisionId,
    demoOnly: Boolean(row.demo_only),
    nextLessonStatus,
    progress: {
      videoCredited: Boolean(progress?.video_credited),
      lessonScore: Number(progress?.effective_score ?? 0),
    },
    video: {
      assetId: String(row.video_asset_id ?? `${row.id}-video`),
      url: String(row.video_url),
      durationMs: Number(row.duration_ms),
      captionsUrl: policyMeta.subtitleUrl ?? "/demo/synthetic.vtt",
      ...(policyMeta.segments ? { segments: policyMeta.segments } : {}),
    },
    stages,
  };
}
