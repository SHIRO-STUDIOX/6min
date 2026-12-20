# گزارش تغییرات موتور تمرین‌ها و محیط توسعه (Exercise Engine v2 — برش ۱)

- **شاخهٔ پایه:** `update/login`
- **شاخهٔ جدید:** `feat/exercise-engine-v2-slice1`
- **تاریخ:** `2026-12-20`
- **وضعیت دروازه‌های کیفیت:**
  - `npm run typecheck`: موفق (`exit 0`)
  - `npm test`: موفق (`exit 0` — ۲۵ فایل تست / ۸۰ تست قبول)

---

## ۱. تصمیم‌های تأییدشدهٔ معماری

1. **مهاجرت دیتابیس (برش ۲):** `lesson_revisions.content_hash` از قبل وجود دارد (`NOT NULL`)؛ در مهاجرت‌های `0014` و `0002` فقط ایندکس یکتای جزئی روی `(lesson_id, content_hash) WHERE schema_version >= 2` اضافه خواهد شد. همچنین ستون‌های موجود `stages.exercise_type` و `questions.grading_kind` حفظ می‌شوند و ستون تکراری ساخته نمی‌شود.
2. **گارد `submitAttempt` (برش ۳):** لیست مجاز به `choice`, `fill-blank`, `context-response` گسترش می‌یابد و سازگاری عقب‌رو با `vocabulary-match`, `grammar-order`, `dictation` حفظ می‌شود.
3. **فرمت گزینه‌ها:** در کل قرارداد و UI همان `{ id, text }` کدبیس فعلی حفظ شده است.
4. **یکتایی نسخه‌های جدید:** هنگام درج در DB از پیشوند `revisionId` برای `stage.id` و `question.id` استفاده می‌شود و ردیابی طولی روی `concept_id` خواهد بود.
5. **تعویض نسخهٔ دارای کاربر فعال:** تا تعریف سیاست رسمی مهاجرت `lesson_progress.current_revision`، تعویض نسخهٔ فعال روی درسی که زبان‌آموز فعال دارد با خطای `ACTIVE_LEARNERS_EXIST` مسدود می‌ماند.
6. **سازگاری عقب‌رو:** `gradeAnswer(kind, response, key)` به‌همراه پشتیبانی از `dictation` حفظ شد و تفسیر `policy`/`feedback` در TypeScript انجام خواهد شد (بدون عملگرهای JSONB در SQL).

---

## ۲. فایل‌های تغییریافته و اضافه‌شده

### قراردادها (`lib/contracts/`)
- `lib/contracts/content.ts`:
  - افزودن `cognitiveStepSchema` (`noticing | guided | transfer`)، `exerciseKindSchema` (`choice | vocabulary-match | grammar-order | fill-blank | context-response`)، `gradingTypeSchema` (`choice | token-order | text | slots`).
  - افزودن `isSafeMediaUrl` و `safeMediaUrlSchema` (پذیرش فقط مسیر نسبی امن با `/` بدون `..` یا `//`، یا HTTPS روی دامنه‌های مجاز `SHISH_ALLOWED_MEDIA_HOSTS`).
  - افزودن `questionMediaSchema` (`audio` | `video-segment`)، `contextTurnSchema`، `slotDefinitionSchema`، `questionFeedbackSchema`، `answerKeySchema`، `videoSegmentSchema`، `lessonPolicySchema`، `lessonPackageSchema` و `toPublicQuestion`.
  - حفظ `.strict()` روی `publicQuestionSchema` برای رد هرگونه `answerKey` و `feedback` در پاسخ‌های عمومی.
  - اختیاری‌کردن `options` برای سؤالات `text` و `slots` با حفظ اجباری‌بودن آن برای `choice`، `token-order` و سؤالات قدیمی بدون `gradingType`.
  - گسترش افزایشی `PublicStage` با `cognitiveStep`، `title` و `instruction`.
- `lib/contracts/attempt.ts`:
  - افزودن `questionSubmissionAnswerSchema` و تایپ `QuestionSubmissionAnswer` با پشتیبانی از `{ slots: Record<string, string> }` در `attemptSchema`.

### منطق دامنه (`lib/domain/learning/`)
- `lib/domain/learning/grading.ts`:
  - افزودن `normalizeAnswerText` (نرمال‌سازی `NFC`، حذف فاصله‌های اضافه، حذف علائم نگارشی پایانی بدون آسیب به `,` داخل اعداد مانند `7,20` یا `-` در کلمات مرکب، حفظ سخت‌گیرانهٔ `ä, ö, ü, Ä, Ö, Ü, ß` و اعمال `toLocaleLowerCase("de-DE")` فقط وقتی `caseSensitive === false`).
  - افزودن `gradeQuestion` برای ارزیابی قطعی سروری هر ۴ شکل پاسخ (`choice`، `token-order` چندترتیبه، `text`، `slots`).
  - حفظ `gradeAnswer(kind, response, key)` به‌عنوان رپر سازگار عقب‌رو (شامل `dictation` و خطای `GRADING_UNAVAILABLE` برای انواع نامعتبر مانند `pronunciation`).
- `lib/domain/learning/scoring.ts`:
  - افزودن `canUnlockNextLesson` با مقایسهٔ دقیق کسری `BigInt` و پشتیبانی اختیاری از `requireTransferAttempt` (بدون تغییر رفتار پیش‌فرض).

### سازگاری UI و محیط توسعه
- `components/molecules/question-renderer.tsx`: ایمن‌سازی دسترسی به `question.options ?? []` پس از اختیاری‌شدن `options`.
- `components/organisms/lesson-exercise.tsx`: ایمن‌سازی دسترسی به `question.options ?? []`.
- `lib/server/identity.ts`: اصلاح `requireSameOrigin` فقط در محیط غیرپروداکشن برای پذیرش تطابق loopback بین `localhost` و `127.0.0.1` روی همان پروتکل، پورت و هدر `Host` (رفع خطای `403 ORIGIN_REQUIRED` روی `POST /api/v1/guest/bootstrap` هنگام بازکردن پروژه از `http://localhost:6006`).

### فیکچر و تست‌های واحد
- `tests/fixtures/lesson-v2-sample.json`: بستهٔ مرجع شامل ۱ ویدیو + ۳ تمرین روی هر ۳ پلهٔ شناختی (`noticing`, `guided`, `transfer`) و تمام ۴ شکل پاسخ.
- `tests/unit/content-v2-contract.test.ts`: ۷ تست واحد برای قرارداد `lessonPackageSchema`، امنیت URL، حذف/رد `answerKey` و `feedback` و تطابق placeholderهای `slots`.
- `tests/unit/grading.test.ts`: افزودن تست‌های `gradeQuestion`، چندترتیبه‌بودن `token-order`، حساسیت به اوملاوت و بزرگی/کوچکی حروف، `slots` و `attemptSchema`.
- `tests/unit/scoring.test.ts`: افزودن تست محاسبهٔ دقیق `BigInt` برای درس‌های ۲، ۳ و ۴ تمرینی و `requireTransferAttempt`.

---

## ۳. گام‌های بعدی

- **برش ۲:** مهاجرت‌های `db/migrations/0014_exercise_engine_v2.sql` و `db/sqlite/migrations/0002_exercise_engine_v2.sql`، سرویس `lib/server/content-importer.ts`، CLI `scripts/content-import.ts` و تست‌های یکپارچه روی SQLite.
- **برش ۳:** به‌روزرسانی افزایشی `content.ts`، `attempts.ts` (گسترش گارد `submitAttempt`)، `mistakes.ts`، `drafts`، `guest-import.ts` و `progress-query.ts`.
- **برش ۴ تا ۶:** کامپوننت‌های UI تمرینی در Sandbox، اتصال به `LessonExercise`/`Classroom`/`/mistakes` و تست E2E.
