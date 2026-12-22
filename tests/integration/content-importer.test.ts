import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { sql } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { sqliteDatabase } from "../../lib/server/database/sqlite";
import {
  computePackageFingerprint,
  importLessonRevision,
  validateLessonPackage,
} from "../../lib/server/content-importer";
import type { LessonPackage } from "../../lib/contracts/content";

const tempDirs: string[] = [];

function loadSampleFixture(): LessonPackage {
  const path = resolve(process.cwd(), "tests/fixtures/lesson-v2-sample.json");
  return JSON.parse(readFileSync(path, "utf8")) as LessonPackage;
}

async function createTempDb() {
  const dir = mkdtempSync(join(tmpdir(), "shish-importer-test-"));
  tempDirs.push(dir);
  const file = join(dir, "test.sqlite");
  const { pool, db } = sqliteDatabase(file);
  const client = await pool.connect();
  try {
    const m1 = readFileSync(
      resolve(process.cwd(), "db/sqlite/migrations/0001_mvp.sql"),
      "utf8",
    );
    const m2 = readFileSync(
      resolve(process.cwd(), "db/sqlite/migrations/0002_exercise_engine_v2.sql"),
      "utf8",
    );
    await client.query("BEGIN");
    await client.execScript(m1);
    await client.execScript(m2);
    await client.query(
      "INSERT INTO courses(id,title) VALUES ('shish-de-60','SHISH DE')",
    );
    await client.query(
      "INSERT INTO lessons(id,course_id,sequence_number,short_title) VALUES ('de-01','shish-de-60',1,'Begrüßung')",
    );
    await client.query(
      "INSERT INTO lessons(id,course_id,sequence_number,short_title) VALUES ('de-02','shish-de-60',2,'Vorstellen')",
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    client.release();
    await pool.end();
    throw error;
  }
  client.release();
  return { pool, db };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
  }
});

describe("Exercise Engine v2 content importer (SQLite)", () => {
  it("runs dry-run without writing and imports/publishes idempotently", async () => {
    const { pool, db } = await createTempDb();
    try {
      const pkg = loadSampleFixture();
      const validation = validateLessonPackage(pkg);
      expect(validation.valid).toBe(true);
      expect(validation.fingerprint).toBe(computePackageFingerprint(pkg));

      const dry = await importLessonRevision(db, pkg, {
        dryRun: true,
        publish: true,
      });
      expect(dry.status).toBe("dry-run");
      expect(dry.stageCount).toBe(4);
      expect(dry.questionCount).toBe(4);
      expect(dry.published).toBe(false);
      expect(
        (await pool.query("SELECT count(*)::int AS c FROM lesson_revisions"))
          .rows[0].c,
      ).toBe(0);

      // Import unpublished first
      const draft = await importLessonRevision(db, pkg, {
        dryRun: false,
        publish: false,
      });
      expect(draft.status).toBe("imported");
      expect(draft.published).toBe(false);
      expect(
        (
          await pool.query(
            "SELECT published_at,schema_version FROM lesson_revisions WHERE id=$1",
            [draft.revisionId],
          )
        ).rows[0],
      ).toEqual({ published_at: null, schema_version: 2 });
      expect(
        (
          await pool.query("SELECT published FROM lessons WHERE id='de-01'")
        ).rows[0].published,
      ).toBe(false);

      // Re-importing exact same package is idempotent unchanged no-op
      const unchanged = await importLessonRevision(db, pkg, {
        dryRun: false,
        publish: true,
      });
      expect(unchanged.status).toBe("unchanged");
      expect(
        (await pool.query("SELECT count(*)::int AS c FROM lesson_revisions"))
          .rows[0].c,
      ).toBe(1);

      // Import and publish a new contentVersion reusing identical stage/question IDs
      const v2b: LessonPackage = {
        ...pkg,
        contentVersion: "v2-published",
        titleFa: "نسخهٔ منتشرشده",
      };
      const pub = await importLessonRevision(db, v2b, {
        dryRun: false,
        publish: true,
      });
      expect(pub.status).toBe("published");
      expect(pub.published).toBe(true);
      expect(pub.revisionId).toBe("de-01-v2-published");

      const lessonRow = (
        await pool.query(
          "SELECT published,current_revision_id FROM lessons WHERE id='de-01'",
        )
      ).rows[0];
      expect(lessonRow).toEqual({
        published: true,
        current_revision_id: "de-01-v2-published",
      });

      // Verify PK prefixing and concept_id persistence
      const questions = await pool.query(
        "SELECT id,concept_id,grading_kind FROM questions WHERE id LIKE 'de-01-v2-published:%' ORDER BY id",
      );
      expect(questions.rowCount).toBe(4);
      expect(questions.rows.map((r) => r.concept_id)).toEqual([
        "de.a1.greeting.time-of-day",
        "de.a1.verb-position.v2",
        "de.a1.separable-verb",
        "de.a1.umlaut.schoen",
      ]);

      // Verify immutability triggers remain intact on published revisions, stages, and questions
      await expect(
        pool.query(
          "UPDATE lesson_revisions SET video_url='/x.mp4' WHERE id='de-01-v2-published'",
        ),
      ).rejects.toThrow(/immutable/i);
      await expect(
        pool.query(
          "DELETE FROM stages WHERE revision_id='de-01-v2-published'",
        ),
      ).rejects.toThrow(/immutable/i);
      await expect(
        pool.query(
          "DELETE FROM questions WHERE id='de-01-v2-published:q-choice-1'",
        ),
      ).rejects.toThrow(/immutable/i);
    } finally {
      await pool.end();
    }
  });

  it("rejects CONTENT_VERSION_CONFLICT on same contentVersion with different hash", async () => {
    const { pool, db } = await createTempDb();
    try {
      const pkg = loadSampleFixture();
      await importLessonRevision(db, pkg, { dryRun: false, publish: false });

      const modified: LessonPackage = { ...pkg, titleFa: "متن تغییریافته" };
      const dryConflict = await importLessonRevision(db, modified, {
        dryRun: true,
        publish: false,
      });
      expect(dryConflict.status).toBe("conflict");

      await expect(
        importLessonRevision(db, modified, { dryRun: false, publish: false }),
      ).rejects.toMatchObject({ code: "CONTENT_VERSION_CONFLICT", status: 409 });
    } finally {
      await pool.end();
    }
  });

  it("blocks publishing over an active revision with learning_attempts or watch_sessions", async () => {
    const { pool, db } = await createTempDb();
    try {
      const pkg = loadSampleFixture();
      await importLessonRevision(db, pkg, { dryRun: false, publish: true });

      const guestId = randomUUID();
      await db.execute(
        sql`INSERT INTO subjects(id,kind) VALUES (${guestId},'guest')`,
      );
      await db.execute(
        sql`INSERT INTO watch_sessions(id,subject_id,revision_id,video_asset_id) VALUES (${randomUUID()},${guestId},'de-01-v2-sample','de-01-video')`,
      );

      const nextPkg: LessonPackage = {
        ...pkg,
        contentVersion: "v2-next",
        titleFa: "نسخهٔ بعدی",
      };
      const dryBlocked = await importLessonRevision(db, nextPkg, {
        dryRun: true,
        publish: true,
      });
      expect(dryBlocked.status).toBe("blocked_active_learners");

      await expect(
        importLessonRevision(db, nextPkg, { dryRun: false, publish: true }),
      ).rejects.toMatchObject({ code: "ACTIVE_LEARNERS_EXIST", status: 409 });

      // Ensure full rollback: v2-next must not exist
      expect(
        (
          await pool.query(
            "SELECT count(*)::int AS c FROM lesson_revisions WHERE id='de-01-v2-next'",
          )
        ).rows[0].c,
      ).toBe(0);
    } finally {
      await pool.end();
    }
  });
});
