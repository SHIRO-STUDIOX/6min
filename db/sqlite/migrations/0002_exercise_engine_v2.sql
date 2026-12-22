-- Exercise Engine v2 schema additions (parity with PostgreSQL 0014_exercise_engine_v2.sql).
-- lesson_revisions.content_hash already exists (NOT NULL) from 0001_mvp.sql.
-- stages.exercise_type and questions.grading_kind have no CHECK constraints in 0001_mvp.sql,
-- so no table rebuild is needed and all data, FKs, and immutability triggers remain intact.

ALTER TABLE lesson_revisions ADD COLUMN schema_version integer NOT NULL DEFAULT 1;
ALTER TABLE lesson_revisions ADD COLUMN policy JSON NOT NULL DEFAULT '{}' CHECK(json_valid(policy));

CREATE UNIQUE INDEX IF NOT EXISTS lesson_revisions_v2_content_hash_unique
  ON lesson_revisions(lesson_id, content_hash)
  WHERE schema_version >= 2;

ALTER TABLE stages ADD COLUMN cognitive_step text CHECK (cognitive_step IS NULL OR cognitive_step IN ('noticing', 'guided', 'transfer'));
ALTER TABLE stages ADD COLUMN ui_config JSON NOT NULL DEFAULT '{}' CHECK(json_valid(ui_config));

ALTER TABLE questions ADD COLUMN concept_id text;
ALTER TABLE questions ADD COLUMN feedback JSON NOT NULL DEFAULT '{}' CHECK(json_valid(feedback));
