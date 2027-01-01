import { randomInt, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { LessonPackage } from "../../lib/contracts/content";

const localDataDir = resolve(process.cwd(), ".local-data");
mkdirSync(localDataDir, { recursive: true });
const tempDbName = `shish-v2-cycle-${randomUUID()}.sqlite`;
const tempSqliteFile = join(localDataDir, tempDbName);
const originalDbUrl = process.env.DATABASE_URL;
const originalDriver = process.env.SHISH_DB_DRIVER;
let activePool: { end(): Promise<void> } | null = null;

afterAll(async () => {
  if (activePool) {
    await activePool.end();
  }
  if (originalDbUrl !== undefined) process.env.DATABASE_URL = originalDbUrl;
  else delete process.env.DATABASE_URL;
  if (originalDriver !== undefined)
    process.env.SHISH_DB_DRIVER = originalDriver;
  else delete process.env.SHISH_DB_DRIVER;
  for (const suffix of ["", "-wal", "-shm"]) {
    rmSync(`${tempSqliteFile}${suffix}`, {
      force: true,
      maxRetries: 3,
      retryDelay: 50,
    });
  }
});

function loadSampleFixture(): LessonPackage {
  const path = resolve(process.cwd(), "tests/fixtures/lesson-v2-sample.json");
  return JSON.parse(readFileSync(path, "utf8")) as LessonPackage;
}

describe("Exercise Engine v2 Slice 3 full server cycle (SQLite)", () => {
  it("runs guest -> 4 answer shapes + feedback -> drafts -> mistakes review -> import -> coming_soon", async () => {
    vi.resetModules();
    process.env.SHISH_DB_DRIVER = "sqlite";
    process.env.DATABASE_URL = `sqlite:./.local-data/${tempDbName}`;
    process.env.SHISH_ENV = "test";
    process.env.SHISH_DEMO_MODE = "1";
    process.env.SHISH_SMS_PROVIDER = "mock";

    const { db, pool } = await import("../../lib/server/db");
    activePool = pool;
    const { importLessonRevision } =
      await import("../../lib/server/content-importer");
    const { lessonPublic } = await import("../../lib/server/content");
    const { submitAttempt, checkPracticeAnswer } =
      await import("../../lib/server/attempts");
    const { mistakes, reviewQuestions } =
      await import("../../lib/server/mistakes");
    const { saveDraft, readDraft } =
      await import("../../lib/server/navigation");
    const { importGuest } = await import("../../lib/server/guest-import");
    const { subjectProgress } = await import("../../lib/server/progress-query");
    const { requestOtp, verifyOtp } = await import("../../lib/server/auth");
    const { authenticatedSession } = await import("../../lib/server/sessions");
    const { startWatch, updateWatch } = await import("../../lib/server/watch");

    // Migrate isolated SQLite database
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.execScript(
        readFileSync(
          resolve(process.cwd(), "db/sqlite/migrations/0001_mvp.sql"),
          "utf8",
        ),
      );
      await client.execScript(
        readFileSync(
          resolve(
            process.cwd(),
            "db/sqlite/migrations/0002_exercise_engine_v2.sql",
          ),
          "utf8",
        ),
      );
      await client.query(
        "INSERT INTO courses(id,title) VALUES ('shish-de-60','SHISH DE')",
      );
      for (let i = 1; i <= 4; i++) {
        await client.query(
          "INSERT INTO lessons(id,course_id,sequence_number,short_title) VALUES ($1,'shish-de-60',$2,$3)",
          [`de-0${i}`, i, `Lesson ${i}`],
        );
      }
      await client.query("COMMIT");
    } finally {
      client.release();
    }

    // Import & publish v2 sample into de-01; de-02 remains unpublished (coming_soon)
    const pkg = loadSampleFixture();
    const imported = await importLessonRevision(db, pkg, {
      dryRun: false,
      publish: true,
    });
    expect(imported.status).toBe("published");
    const revId = imported.revisionId!;

    // Create guest with a real credited watch session
    const guestId = randomUUID();
    const guest = { id: guestId, kind: "guest" as const };
    await pool.query("INSERT INTO subjects(id,kind) VALUES($1,'guest')", [
      guestId,
    ]);
    const watch = await startWatch(guest, {
      lessonId: "de-01",
      revisionId: revId,
      videoAssetId: "de-01-video",
    });
    await pool.query(
      "UPDATE watch_sessions SET updated_at=now()-interval '10 seconds' WHERE id=$1",
      [watch.watchSessionId],
    );
    await updateWatch(guest, watch.watchSessionId, {
      sequence: 1,
      playedIntervals: [{ fromMs: 0, toMs: 10000 }],
      lastPositionMs: 10000,
    });

    // 1. Public lesson projection (no answerKey or feedback leakage)
    const pub = await lessonPublic("de-01", guest);
    expect(pub.nextLessonStatus).toBe("coming_soon");
    expect(pub.stages.map((s) => s.cognitiveStep ?? null)).toEqual([
      null,
      "noticing",
      "guided",
      "transfer",
    ]);
    expect(pub.stages[2]!.questions[0]!.gradingType).toBe("slots");
    expect(pub.stages[3]!.questions[0]!.gradingType).toBe("text");
    expect(pub.stages[3]!.questions[0]!.conceptId).toBe("de.a1.umlaut.schoen");
    expect(JSON.stringify(pub)).not.toMatch(/answer_key|answerKey|feedback/);

    // 2. Submit all 4 response shapes across the 3 exercise stages
    const stage1Id = `${revId}:stage-noticing`;
    const stage2Id = `${revId}:stage-guided`;
    const stage3Id = `${revId}:stage-transfer`;
    const qChoice = `${revId}:q-choice-1`;
    const qOrder = `${revId}:q-order-1`;
    const qSlots = `${revId}:q-slots-1`;
    const qText = `${revId}:q-text-1`;

    const check = {
      lessonId: "de-01",
      revisionId: revId,
      stageId: stage1Id,
      answer: {
        questionId: qChoice,
        revision: 1,
        response: { choiceId: "opt-b" },
      },
    };
    expect(await checkPracticeAnswer(guest, check)).toEqual({
      correct: false,
      hint: expect.any(String),
    });
    expect(
      await checkPracticeAnswer(guest, {
        ...check,
        answer: { ...check.answer, response: { choiceId: "opt-a" } },
      }),
    ).toEqual({ correct: true });
    await expect(
      checkPracticeAnswer(guest, {
        ...check,
        stageId: stage2Id,
        answer: { ...check.answer, questionId: qSlots },
      }),
    ).rejects.toMatchObject({ code: "STAGE_PREREQUISITE_REQUIRED" });
    await expect(
      checkPracticeAnswer(guest, {
        ...check,
        answer: { ...check.answer, revision: 2 },
      }),
    ).rejects.toMatchObject({ code: "STALE_CONTENT" });
    const attempts = await pool.query(
      "SELECT id FROM learning_attempts WHERE subject_id=$1",
      [guest.id],
    );
    expect(attempts.rows).toHaveLength(0);

    const res1 = await submitAttempt(
      guest,
      {
        lessonId: "de-01",
        revisionId: revId,
        stageId: stage1Id,
        kind: "full",
        completed: true,
        answers: [
          {
            questionId: qChoice,
            revision: 1,
            response: { choiceId: "opt-b" }, // wrong
          },
          {
            questionId: qOrder,
            revision: 1,
            // Alternative valid German V2 order!
            response: {
              tokenIds: ["t-heute", "t-lerne", "t-ich", "t-deutsch"],
            },
          },
        ],
      },
      randomUUID(),
    );
    expect(res1.exerciseScore).toBe(0.5);
    const choiceResult = res1.gradedResults.find(
      (r) => r.questionId === qChoice,
    );
    expect(choiceResult?.correct).toBe(false);
    expect(choiceResult?.feedback?.explanationFa).toContain("Guten Morgen");
    expect(
      res1.gradedResults.find((r) => r.questionId === qOrder)?.correct,
    ).toBe(true);

    const res2 = await submitAttempt(
      guest,
      {
        lessonId: "de-01",
        revisionId: revId,
        stageId: stage2Id,
        kind: "full",
        completed: true,
        answers: [
          {
            questionId: qSlots,
            revision: 1,
            response: { slots: { s1: "stehst", s2: "auf" } }, // wrong
          },
        ],
      },
      randomUUID(),
    );
    expect(res2.exerciseScore).toBe(0);
    expect(res2.gradedResults[0]?.feedback?.commonMistakeHintFa).toContain(
      "ich",
    );

    const res3 = await submitAttempt(
      guest,
      {
        lessonId: "de-01",
        revisionId: revId,
        stageId: stage3Id,
        kind: "full",
        completed: true,
        answers: [
          {
            questionId: qText,
            revision: 1,
            response: { text: "schon" }, // wrong umlaut
          },
        ],
      },
      randomUUID(),
    );
    expect(res3.exerciseScore).toBe(0);
    expect(res3.gradedResults[0]?.feedback?.explanationFa).toContain("ö");

    // 3. Save and read drafts containing slots and text
    await saveDraft(guest, {
      lessonId: "de-01",
      revisionId: revId,
      stageId: stage2Id,
      version: 1,
      input: { slots: { s1: "stehe", s2: "au" } },
    });
    const readBack = await readDraft(guest, "de-01", revId, stage2Id);
    expect(readBack).toMatchObject({
      version: 1,
      input: { slots: { s1: "stehe", s2: "au" } },
    });

    // 4. Mistakes list and review session (no answerKey/choiceId/feedback leak)
    const guestMistakes = await mistakes(guest);
    expect(guestMistakes.items.map((i) => i.questionId).sort()).toEqual(
      [qChoice, qSlots, qText].sort(),
    );
    const review = await reviewQuestions(guest, {
      questionRefs: [
        { id: qSlots, revision: 1 },
        { id: qText, revision: 1 },
      ],
    });
    expect(review.items).toHaveLength(2);
    expect(review.items[0]?.gradingType).toBe("slots");
    expect(review.items[0]?.slots).toHaveLength(2);
    expect(review.items[1]?.gradingType).toBe("text");
    expect(review.items[1]?.contextTurns).toHaveLength(2);
    expect(JSON.stringify(review)).not.toMatch(
      /answer_key|answerKey|choiceId|feedback/,
    );

    // 5. Merge guest history + slots/text drafts into authenticated account
    const phone = "+999" + randomInt(100000000, 999999999);
    const challenge = await requestOtp(
      { phone, purpose: "login" },
      randomUUID(),
    );
    const login = await verifyOtp(
      { challengeId: challenge.challengeId, code: "0000" },
      guestId,
    );
    const session = await authenticatedSession(
      new Request("http://localhost/", {
        headers: { Cookie: `shish_session=${login.token}` },
      }),
    );
    const user = session.subject;
    const summary = await importGuest(
      user.id,
      guestId,
      {
        guestBatchId: randomUUID(),
        mergeConsent: true,
        drafts: [
          {
            scope: guestId,
            lessonId: "de-01",
            revisionId: revId,
            stageId: stage2Id,
            input: { slots: { s1: "stehe", s2: "au" } },
            version: 1,
            updatedAt: new Date().toISOString(),
          },
          {
            scope: guestId,
            lessonId: "de-01",
            revisionId: revId,
            stageId: stage3Id,
            input: { text: "schö" },
            version: 1,
            updatedAt: new Date().toISOString(),
          },
        ],
      },
      true,
    );
    expect(summary.importedAttempts).toBe(3);
    expect(summary.archivedDrafts).toBe(2);

    // 6. Correct slots and text mistakes in review mode as authenticated user
    const fixSlots = await submitAttempt(
      user,
      {
        lessonId: "de-01",
        revisionId: revId,
        stageId: stage2Id,
        kind: "review",
        completed: true,
        answers: [
          {
            questionId: qSlots,
            revision: 1,
            response: { slots: { s1: "stehe", s2: "Auf." } },
          },
        ],
      },
      randomUUID(),
    );
    expect(fixSlots.exerciseScore).toBe(1);

    const fixText = await submitAttempt(
      user,
      {
        lessonId: "de-01",
        revisionId: revId,
        stageId: stage3Id,
        kind: "review",
        completed: true,
        answers: [
          {
            questionId: qText,
            revision: 1,
            response: { text: "schön!" },
          },
        ],
      },
      randomUUID(),
    );
    expect(fixText.exerciseScore).toBe(1);

    const remainingMistakes = await mistakes(user);
    expect(remainingMistakes.items.map((i) => i.questionId)).toEqual([qChoice]);

    // 7. Verify nextLessonStatus: "coming_soon" in subjectProgress
    const progress = await subjectProgress(user);
    expect(progress.nextLessonStatus).toBe("coming_soon");
  });
});
