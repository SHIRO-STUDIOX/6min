import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  lessonPackageSchema,
  toPublicQuestion,
  type LessonPackage,
} from "../contracts/content";
import type { DataStore } from "./database/types";
import { ContentError } from "./errors";

export type PackageValidationResult = {
  valid: boolean;
  fingerprint?: string;
  errors: string[];
  warnings: string[];
  pkg?: LessonPackage;
};

export type ImportLessonOptions = {
  dryRun: boolean;
  publish: boolean;
};

export type ImportLessonStatus =
  | "dry-run"
  | "imported"
  | "published"
  | "unchanged"
  | "conflict"
  | "blocked_active_learners"
  | "invalid";

export type ImportLessonResult = {
  status: ImportLessonStatus;
  lessonId?: string;
  revisionId?: string;
  contentVersion?: string;
  fingerprint?: string;
  stageCount: number;
  questionCount: number;
  published: boolean;
  dryRun: boolean;
  errors: string[];
  warnings: string[];
};

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const entry = (value as Record<string, unknown>)[key];
      if (entry !== undefined) {
        sorted[key] = canonicalize(entry);
      }
    }
    return sorted;
  }
  return value;
}

export function computePackageFingerprint(pkg: LessonPackage): string {
  const canonicalJson = JSON.stringify(canonicalize(pkg));
  return createHash("sha256").update(canonicalJson).digest("hex");
}

export function validateLessonPackage(input: unknown): PackageValidationResult {
  const parsed = lessonPackageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map((issue) => {
        const path = issue.path.length ? issue.path.join(".") : "root";
        return `${path}: ${issue.message}`;
      }),
      warnings: [],
    };
  }

  const pkg = parsed.data;
  const warnings: string[] = [];
  if (pkg.demoOnly) {
    warnings.push("Package is marked demoOnly=true and will only be served in dev/test demo mode.");
  }
  if (!pkg.video.subtitleUrl) {
    warnings.push("Package has no video.subtitleUrl configured.");
  }

  return {
    valid: true,
    fingerprint: computePackageFingerprint(pkg),
    errors: [],
    warnings,
    pkg,
  };
}

function countPackageItems(pkg: LessonPackage) {
  const stageCount = pkg.stages.length;
  const questionCount = pkg.stages.reduce(
    (total, stage) =>
      stage.kind === "exercise" ? total + stage.questions.length : total,
    0,
  );
  return { stageCount, questionCount };
}

function buildRevisionId(pkg: LessonPackage): string {
  return `${pkg.lessonId}-${pkg.contentVersion}`;
}

export async function importLessonRevision(
  store: DataStore,
  input: unknown,
  options: ImportLessonOptions,
): Promise<ImportLessonResult> {
  const validation = validateLessonPackage(input);
  if (!validation.valid || !validation.pkg || !validation.fingerprint) {
    if (options.dryRun) {
      return {
        status: "invalid",
        stageCount: 0,
        questionCount: 0,
        published: false,
        dryRun: true,
        errors: validation.errors,
        warnings: validation.warnings,
      };
    }
    throw new ContentError("INVALID_LESSON_PACKAGE", 422);
  }

  const pkg = validation.pkg;
  const fingerprint = validation.fingerprint;
  const revisionId = buildRevisionId(pkg);
  const { stageCount, questionCount } = countPackageItems(pkg);

  if (options.dryRun) {
    const slotRows = await store.execute(
      sql`SELECT id,sequence_number,current_revision_id,published FROM lessons WHERE id=${pkg.lessonId} AND course_id=${pkg.courseId}`,
    );
    const slot = slotRows.rows[0];
    if (!slot || Number(slot.sequence_number) !== pkg.sequenceNumber) {
      return {
        status: "invalid",
        lessonId: pkg.lessonId,
        revisionId,
        contentVersion: pkg.contentVersion,
        fingerprint,
        stageCount,
        questionCount,
        published: false,
        dryRun: true,
        errors: [
          `Lesson slot ${pkg.lessonId} (sequenceNumber=${pkg.sequenceNumber}) was not found in course ${pkg.courseId}`,
        ],
        warnings: validation.warnings,
      };
    }

    const sameHashRows = await store.execute(
      sql`SELECT id,published_at FROM lesson_revisions WHERE lesson_id=${pkg.lessonId} AND content_hash=${fingerprint} AND schema_version>=2 LIMIT 1`,
    );
    if (sameHashRows.rows[0]) {
      return {
        status: "unchanged",
        lessonId: pkg.lessonId,
        revisionId: String(sameHashRows.rows[0].id),
        contentVersion: pkg.contentVersion,
        fingerprint,
        stageCount,
        questionCount,
        published: Boolean(sameHashRows.rows[0].published_at),
        dryRun: true,
        errors: [],
        warnings: validation.warnings,
      };
    }

    const sameVersionRows = await store.execute(
      sql`SELECT id,content_hash FROM lesson_revisions WHERE id=${revisionId} LIMIT 1`,
    );
    if (
      sameVersionRows.rows[0] &&
      sameVersionRows.rows[0].content_hash !== fingerprint
    ) {
      return {
        status: "conflict",
        lessonId: pkg.lessonId,
        revisionId,
        contentVersion: pkg.contentVersion,
        fingerprint,
        stageCount,
        questionCount,
        published: false,
        dryRun: true,
        errors: [
          `CONTENT_VERSION_CONFLICT: revision "${revisionId}" already exists with a different content hash`,
        ],
        warnings: validation.warnings,
      };
    }

    if (options.publish && slot.current_revision_id) {
      const currentRevId = String(slot.current_revision_id);
      const [attemptCheck, watchCheck] = await Promise.all([
        store.execute(
          sql`SELECT 1 FROM learning_attempts WHERE revision_id=${currentRevId} LIMIT 1`,
        ),
        store.execute(
          sql`SELECT 1 FROM watch_sessions WHERE revision_id=${currentRevId} LIMIT 1`,
        ),
      ]);
      if (attemptCheck.rows.length > 0 || watchCheck.rows.length > 0) {
        return {
          status: "blocked_active_learners",
          lessonId: pkg.lessonId,
          revisionId,
          contentVersion: pkg.contentVersion,
          fingerprint,
          stageCount,
          questionCount,
          published: false,
          dryRun: true,
          errors: [
            `ACTIVE_LEARNERS_EXIST: active revision "${currentRevId}" has learning attempts or watch sessions`,
          ],
          warnings: validation.warnings,
        };
      }
    }

    return {
      status: "dry-run",
      lessonId: pkg.lessonId,
      revisionId,
      contentVersion: pkg.contentVersion,
      fingerprint,
      stageCount,
      questionCount,
      published: false,
      dryRun: true,
      errors: [],
      warnings: validation.warnings,
    };
  }

  return store.transaction(async (tx) => {
    const slotRows = await tx.execute(
      sql`SELECT id,sequence_number,current_revision_id,published FROM lessons WHERE id=${pkg.lessonId} AND course_id=${pkg.courseId} FOR UPDATE`,
    );
    const slot = slotRows.rows[0];
    if (!slot || Number(slot.sequence_number) !== pkg.sequenceNumber) {
      throw new ContentError("LESSON_SLOT_NOT_FOUND", 404);
    }

    const sameHashRows = await tx.execute(
      sql`SELECT id,published_at FROM lesson_revisions WHERE lesson_id=${pkg.lessonId} AND content_hash=${fingerprint} AND schema_version>=2 LIMIT 1`,
    );
    if (sameHashRows.rows[0]) {
      return {
        status: "unchanged",
        lessonId: pkg.lessonId,
        revisionId: String(sameHashRows.rows[0].id),
        contentVersion: pkg.contentVersion,
        fingerprint,
        stageCount,
        questionCount,
        published: Boolean(sameHashRows.rows[0].published_at),
        dryRun: false,
        errors: [],
        warnings: validation.warnings,
      };
    }

    const sameVersionRows = await tx.execute(
      sql`SELECT id,content_hash FROM lesson_revisions WHERE id=${revisionId} LIMIT 1`,
    );
    if (sameVersionRows.rows[0]) {
      throw new ContentError("CONTENT_VERSION_CONFLICT", 409);
    }

    // Step 1: Block publishing if the currently active revision has active learners.
    if (options.publish && slot.current_revision_id) {
      const currentRevId = String(slot.current_revision_id);
      const attemptCheck = await tx.execute(
        sql`SELECT 1 FROM learning_attempts WHERE revision_id=${currentRevId} LIMIT 1`,
      );
      const watchCheck = await tx.execute(
        sql`SELECT 1 FROM watch_sessions WHERE revision_id=${currentRevId} LIMIT 1`,
      );
      if (attemptCheck.rows.length > 0 || watchCheck.rows.length > 0) {
        throw new ContentError("ACTIVE_LEARNERS_EXIST", 409);
      }
    }

    // Step 2: Insert the new lesson_revision in unpublished state.
    const maxVersionRows = await tx.execute(
      sql`SELECT MAX(version) AS max_version FROM lesson_revisions WHERE lesson_id=${pkg.lessonId}`,
    );
    const nextVersion = Number(maxVersionRows.rows[0]?.max_version ?? 0) + 1;

    const storedPolicy = {
      videoWeight: pkg.policy.videoWeight,
      unlockThreshold: pkg.policy.unlockThreshold,
      requireTransferAttempt: pkg.policy.requireTransferAttempt ?? false,
      ...(pkg.video.subtitleUrl ? { subtitleUrl: pkg.video.subtitleUrl } : {}),
      ...(pkg.video.segments.length > 0 ? { segments: pkg.video.segments } : {}),
      sourceLicense: pkg.video.sourceLicense,
    };

    await tx.execute(sql`INSERT INTO lesson_revisions(
      id,lesson_id,version,video_asset_id,video_url,duration_ms,
      video_weight,unlock_threshold,content_hash,demo_only,schema_version,policy
    ) VALUES (
      ${revisionId},${pkg.lessonId},${nextVersion},${pkg.video.assetId},${pkg.video.url},${pkg.video.durationMs},
      ${pkg.policy.videoWeight},${pkg.policy.unlockThreshold},${fingerprint},${pkg.demoOnly ?? false},2,${JSON.stringify(storedPolicy)}::jsonb
    )`);

    // Step 3: Insert stages and questions with revisionId prefix for PK uniqueness across revisions.
    for (const stage of pkg.stages) {
      const stageDbId = `${revisionId}:${stage.id}`;
      const stagePublicConfig = {
        ...(stage.title !== undefined ? { title: stage.title } : {}),
        ...(stage.instruction !== undefined
          ? { instruction: stage.instruction }
          : {}),
      };
      const exerciseType = stage.kind === "exercise" ? stage.exerciseKind : null;
      const cognitiveStep =
        stage.kind === "exercise" ? stage.cognitiveStep : null;

      await tx.execute(sql`INSERT INTO stages(
        id,revision_id,stage_order,kind,exercise_type,cognitive_step,public_config,ui_config
      ) VALUES (
        ${stageDbId},${revisionId},${stage.order},${stage.kind},${exerciseType},${cognitiveStep},${JSON.stringify(stagePublicConfig)}::jsonb,${JSON.stringify({})}::jsonb
      )`);

      if (stage.kind !== "exercise") continue;

      for (let qIndex = 0; qIndex < stage.questions.length; qIndex++) {
        const question = stage.questions[qIndex]!;
        const questionDbId = `${revisionId}:${question.id}`;
        const publicConfig = toPublicQuestion(question);
        const feedback = question.feedback ?? {};

        await tx.execute(sql`INSERT INTO questions(
          id,revision,stage_id,stable_order,public_config,answer_key,grading_kind,active,concept_id,feedback
        ) VALUES (
          ${questionDbId},${question.revision},${stageDbId},${qIndex},${JSON.stringify(publicConfig)}::jsonb,${JSON.stringify(question.answerKey)}::jsonb,${question.gradingType},true,${question.conceptId},${JSON.stringify(feedback)}::jsonb
        )`);
      }
    }

    // Step 4: Publish only when requested and active-learner check has passed.
    if (options.publish) {
      await tx.execute(
        sql`UPDATE lesson_revisions SET published_at=now() WHERE id=${revisionId}`,
      );
      await tx.execute(
        sql`UPDATE lessons SET published=true,current_revision_id=${revisionId} WHERE id=${pkg.lessonId}`,
      );
    }

    return {
      status: options.publish ? "published" : "imported",
      lessonId: pkg.lessonId,
      revisionId,
      contentVersion: pkg.contentVersion,
      fingerprint,
      stageCount,
      questionCount,
      published: options.publish,
      dryRun: false,
      errors: [],
      warnings: validation.warnings,
    };
  });
}
