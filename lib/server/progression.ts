import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { ContentError } from "./errors";
import {
  canUnlockNextLesson,
  decimal,
  effectiveExercise,
  fraction,
  lessonScore,
  maximum,
  numeric,
  type Fraction,
} from "../domain/learning/scoring";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export async function recordMistake(
  tx: Transaction,
  subjectId: string,
  attemptId: string,
  questionId: string,
  revision: number,
  correct: boolean,
) {
  const state = await tx.execute(
    sql`SELECT status FROM mistake_current WHERE subject_id=${subjectId} AND question_id=${questionId} AND question_revision=${revision}`,
  );
  if (correct && state.rows[0]?.status !== "needsReview") return;
  const kind = correct
    ? "corrected"
    : state.rows[0]?.status === "corrected"
      ? "reopened"
      : "incorrect";
  await tx.execute(
    sql`INSERT INTO mistake_events(id,subject_id,question_id,question_revision,attempt_id,kind,event_at) VALUES (${randomUUID()},${subjectId},${questionId},${revision},${attemptId},${kind},clock_timestamp())`,
  );
  if (correct) {
    await tx.execute(
      sql`UPDATE mistake_current SET status='corrected',latest_valid_answer_at=clock_timestamp() WHERE subject_id=${subjectId} AND question_id=${questionId} AND question_revision=${revision}`,
    );
  } else {
    await tx.execute(sql`INSERT INTO mistake_current(subject_id,question_id,question_revision,status,latest_wrong_at) VALUES (${subjectId},${questionId},${revision},'needsReview',clock_timestamp())
      ON CONFLICT(subject_id,question_id,question_revision) DO UPDATE SET status='needsReview',latest_wrong_at=clock_timestamp()`);
  }
}

export async function recomputeProgress(
  tx: Transaction,
  subjectId: string,
  lessonId: string,
) {
  const policy = await tx.execute(
    sql`SELECT l.course_id,l.sequence_number,r.id,r.video_weight,r.unlock_threshold,r.policy FROM lessons l JOIN lesson_revisions r ON r.id=l.current_revision_id WHERE l.id=${lessonId}`,
  );
  const lesson = policy.rows[0];
  if (
    !lesson ||
    lesson.video_weight === null ||
    lesson.unlock_threshold === null
  )
    throw new ContentError("SCORING_POLICY_REQUIRED", 503);
  const priorRows = await tx.execute(
    sql`SELECT * FROM lesson_progress WHERE subject_id=${subjectId} AND lesson_id=${lessonId} FOR UPDATE`,
  );
  const prior = priorRows.rows[0];
  if (prior?.current_revision && prior.current_revision !== lesson.id)
    throw new ContentError("PROGRESS_REVISION_CONFLICT", 409);
  const stages = await tx.execute(
    sql`SELECT id,cognitive_step FROM stages WHERE revision_id=${lesson.id as string} AND kind='exercise' ORDER BY stage_order`,
  );
  const currentFractions: Fraction[] = [];
  const earnedFractions: Fraction[] = [];
  let hasFull = false;
  const bestByStage = new Map<string, string>();
  const lastByStage = new Map<string, string>();
  const storedByStage = new Map<string, { earned_n: string; earned_d: string }>();
  const questionsByAttempt = new Map<string, Record<string, unknown>[]>();
  const correctionsByStage = new Map<string, Record<string, unknown>[]>();
  if (stages.rows.length > 0) {
    const bestAttemptRows = await tx.execute(
      sql`SELECT stage_id,id FROM learning_attempts WHERE subject_id=${subjectId} AND revision_id=${lesson.id as string} AND kind='full' ORDER BY score DESC,completed_at,id`,
    );
    for (const row of bestAttemptRows.rows) {
      const stageId = row.stage_id as string;
      if (!bestByStage.has(stageId)) bestByStage.set(stageId, row.id as string);
    }
    const lastAttemptRows = await tx.execute(
      sql`SELECT stage_id,id FROM learning_attempts WHERE subject_id=${subjectId} AND revision_id=${lesson.id as string} AND kind='full' ORDER BY completed_at DESC,id DESC`,
    );
    for (const row of lastAttemptRows.rows) {
      const stageId = row.stage_id as string;
      if (!lastByStage.has(stageId)) lastByStage.set(stageId, row.id as string);
    }
    const storedRows = await tx.execute(
      sql`SELECT ep.stage_id,ep.earned_n,ep.earned_d FROM exercise_progress ep JOIN stages s ON s.id=ep.stage_id WHERE ep.subject_id=${subjectId} AND s.revision_id=${lesson.id as string}`,
    );
    for (const row of storedRows.rows) {
      storedByStage.set(row.stage_id as string, {
        earned_n: String(row.earned_n),
        earned_d: String(row.earned_d),
      });
    }
    const bestEntries = Array.from(bestByStage.entries());
    if (bestEntries.length > 0) {
      const attemptPred = sql.join(
        bestEntries.map(([, attemptId]) => sql`attempt_id=${attemptId}`),
        sql` OR `,
      );
      const questionRows = await tx.execute(
        sql`SELECT attempt_id,question_id,question_revision,correct FROM question_results WHERE ${attemptPred}`,
      );
      for (const row of questionRows.rows) {
        const attemptId = row.attempt_id as string;
        const list = questionsByAttempt.get(attemptId) ?? [];
        list.push(row);
        questionsByAttempt.set(attemptId, list);
      }
      const correctionPred = sql.join(
        bestEntries.map(
          ([stageId, attemptId]) =>
            sql`(q.stage_id=${stageId} AND la.id=${attemptId})`,
        ),
        sql` OR `,
      );
      const correctionRows = await tx.execute(
        sql`SELECT q.stage_id,e.question_id,e.question_revision FROM mistake_events e JOIN questions q ON q.id=e.question_id AND q.revision=e.question_revision JOIN learning_attempts la ON (${correctionPred}) WHERE e.subject_id=${subjectId} AND e.kind='corrected' AND e.event_at>la.completed_at`,
      );
      for (const row of correctionRows.rows) {
        const stageId = row.stage_id as string;
        const list = correctionsByStage.get(stageId) ?? [];
        list.push(row);
        correctionsByStage.set(stageId, list);
      }
    }
  }
  const key = (row: Record<string, unknown>) =>
    `${row.question_id}@${row.question_revision}`;
  for (const stage of stages.rows) {
    const stageId = stage.id as string;
    const bestId = bestByStage.get(stageId) ?? null;
    let current = fraction(0);
    if (bestId) {
      hasFull = true;
      const questions = questionsByAttempt.get(bestId) ?? [];
      const corrections = correctionsByStage.get(stageId) ?? [];
      current = effectiveExercise(
        questions.map(key),
        questions.filter((row) => row.correct).map(key),
        corrections.map(key),
      );
    }
    const stored = storedByStage.get(stageId);
    const earned = maximum(
      stored ? fraction(stored.earned_n, stored.earned_d) : fraction(0),
      current,
    );
    const lastId = lastByStage.get(stageId) ?? null;
    await tx.execute(sql`INSERT INTO exercise_progress(subject_id,stage_id,best_attempt_id,last_attempt_id,earned_fraction,earned_n,earned_d)
      VALUES (${subjectId},${stageId},${bestId},${lastId},${numeric(earned)},${earned.n.toString()},${earned.d.toString()})
      ON CONFLICT(subject_id,stage_id) DO UPDATE SET best_attempt_id=excluded.best_attempt_id,last_attempt_id=excluded.last_attempt_id,earned_fraction=excluded.earned_fraction,earned_n=excluded.earned_n,earned_d=excluded.earned_d`);
    currentFractions.push(current);
    earnedFractions.push(earned);
  }
  const videoWeight = decimal(String(lesson.video_weight));
  const current = lessonScore(
    videoWeight,
    Boolean(prior?.video_credited),
    currentFractions,
  );
  const earned = maximum(
    prior
      ? fraction(prior.earned_n as string, prior.earned_d as string)
      : fraction(0),
    lessonScore(videoWeight, Boolean(prior?.video_credited), earnedFractions),
  );
  const revisionPolicy =
    lesson.policy && typeof lesson.policy === "object" && !Array.isArray(lesson.policy)
      ? (lesson.policy as Record<string, unknown>)
      : {};
  const requireTransferAttempt = Boolean(revisionPolicy.requireTransferAttempt);
  const hasTransferAttempt = stages.rows.some(
    (stage) =>
      stage.cognitive_step === "transfer" && bestByStage.has(stage.id as string),
  );
  const reached = canUnlockNextLesson({
    videoCredited: Boolean(prior?.video_credited),
    hasFullAttempt: hasFull,
    earned,
    unlockThreshold: decimal(String(lesson.unlock_threshold)),
    requireTransferAttempt,
    hasTransferAttempt,
  });
  await tx.execute(sql`INSERT INTO lesson_progress(subject_id,lesson_id,effective_score,current_score,current_revision,earned_n,earned_d,threshold_reached_at,last_activity_at)
    VALUES (${subjectId},${lessonId},${numeric(earned)},${numeric(current)},${lesson.id as string},${earned.n.toString()},${earned.d.toString()},CASE WHEN ${reached} THEN now() ELSE NULL END,now())
    ON CONFLICT(subject_id,lesson_id) DO UPDATE SET effective_score=excluded.effective_score,current_score=excluded.current_score,current_revision=excluded.current_revision,earned_n=excluded.earned_n,earned_d=excluded.earned_d,
      threshold_reached_at=COALESCE(lesson_progress.threshold_reached_at,excluded.threshold_reached_at),last_activity_at=now()`);
  let unlockEvent: { lessonId: string } | null = null;
  if (reached) {
    const next = await tx.execute(
      sql`SELECT id FROM lessons WHERE course_id=${lesson.course_id as string} AND sequence_number=${Number(lesson.sequence_number) + 1}`,
    );
    if (next.rows[0]) {
      const nextId = next.rows[0].id as string;
      const granted =
        await tx.execute(sql`INSERT INTO lesson_progress(subject_id,lesson_id,unlocked_at) VALUES (${subjectId},${nextId},now())
        ON CONFLICT(subject_id,lesson_id) DO UPDATE SET unlocked_at=now() WHERE lesson_progress.unlocked_at IS NULL RETURNING lesson_id`);
      if (granted.rows.length) unlockEvent = { lessonId: nextId };
    }
  }
  return {
    lessonScore: numeric(earned),
    currentLessonScore: numeric(current),
    unlockEvent,
  };
}
