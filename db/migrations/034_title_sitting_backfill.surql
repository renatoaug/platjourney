-- The sitting fields (002_title.surql) default to [] only on new titles; a title stored before them
-- had no value, and SurrealDB refused any write to it. Both are set together: writing one checks
-- the other. Idempotent: once every title has them, it touches nothing.
UPDATE title SET sitting_ids = sitting_ids ?? [], sitting_told_ids = sitting_told_ids ?? []
  WHERE sitting_ids = NONE OR sitting_told_ids = NONE RETURN NONE;
