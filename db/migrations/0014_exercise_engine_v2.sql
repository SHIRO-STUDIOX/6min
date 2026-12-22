-- Exercise Engine v2 schema additions (PostgreSQL 17).
-- lesson_revisions.content_hash already exists (NOT NULL) from 0001_foundation.sql.
-- stages.exercise_type and questions.grading_kind have no CHECK constraints in 0001..0013,
-- so choice, fill-blank, context-response, and slots are accepted without altering constraints.

ALTER TABLE lesson_revisions
  ADD COLUMN schema_version integer NOT NULL DEFAULT 1,
  ADD COLUMN policy jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS lesson_revisions_v2_content_hash_unique
  ON lesson_revisions (lesson_id, content_hash)
  WHERE schema_version >= 2;

ALTER TABLE stages
  ADD COLUMN cognitive_step text
    CHECK (cognitive_step IS NULL OR cognitive_step IN ('noticing', 'guided', 'transfer')),
  ADD COLUMN ui_config jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE questions
  ADD COLUMN concept_id text,
  ADD COLUMN feedback jsonb NOT NULL DEFAULT '{}'::jsonb;
