import { sql } from "drizzle-orm";
import { db } from "./db";
import { commercialAllowed } from "./access";
import { lessonAccess } from "../domain/identity/access";
import { ContentError, type Subject } from "./errors";
import {
  demoContentAllowed,
  publicQuestionSchema,
  type PublicStage,
} from "../contracts/content";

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
    await db.execute(sql`SELECT l.id,l.sequence_number,l.short_title,l.published,
    r.id AS revision_id,r.demo_only,r.video_url,r.video_asset_id,r.duration_ms
    FROM lessons l JOIN lesson_revisions r ON r.id=l.current_revision_id WHERE l.id=${id}`);
  const row = result.rows[0];
  if (!row || !row.published || (row.demo_only && !demoContentAllowed()))
    throw new ContentError("CONTENT_UNAVAILABLE", 404);
  const revisionId = String(row.revision_id);
  const subjectId = subject?.id ?? "";
  const [progressRows, entitled, completedRows, stageRows, questionRows] =
    await Promise.all([
      db.execute(
        sql`SELECT video_credited,unlocked_at,effective_score FROM lesson_progress WHERE subject_id=${subjectId} AND lesson_id=${id}`,
      ),
      commercialAllowed(subject, Number(row.sequence_number)),
      db.execute(
        sql`SELECT DISTINCT stage_id FROM learning_attempts WHERE subject_id=${subjectId} AND revision_id=${revisionId} AND kind='full'`,
      ),
      db.execute(
        sql`SELECT id,stage_order,kind,exercise_type FROM stages WHERE revision_id=${revisionId} ORDER BY stage_order`,
      ),
      db.execute(
        sql`SELECT q.stage_id,q.id,q.revision,q.public_config FROM questions q JOIN stages s ON s.id=q.stage_id WHERE s.revision_id=${revisionId} AND q.active ORDER BY s.stage_order,q.stable_order`,
      ),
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
    list.push({
      id: q.id as string,
      revision: q.revision as number,
      ...publicQuestionSchema.parse(q.public_config),
    });
    questionsByStage.set(stageId, list);
  }
  const stages: PublicStage[] = stageRows.rows.map((stage) => {
    const stageId = stage.id as string;
    return {
      id: stageId,
      order: stage.stage_order as number,
      kind: stage.kind as "video" | "exercise",
      exerciseKind: stage.exercise_type as string | null,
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
  return {
    id: String(row.id),
    sequenceNumber: Number(row.sequence_number),
    title: String(row.short_title),
    currentRevisionId: revisionId,
    demoOnly: Boolean(row.demo_only),
    progress: {
      videoCredited: Boolean(progress?.video_credited),
      lessonScore: Number(progress?.effective_score ?? 0),
    },
    video: {
      assetId: String(row.video_asset_id ?? `${row.id}-video`),
      url: String(row.video_url),
      durationMs: Number(row.duration_ms),
      captionsUrl: "/demo/synthetic.vtt",
    },
    stages,
  };
}
