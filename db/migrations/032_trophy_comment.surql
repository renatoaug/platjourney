-- What players write under a trophy for the ones who come after: tips, other routes, corrections.
-- Kept apart from the guide, which they never change. One row per comment.
DEFINE TABLE IF NOT EXISTS trophy_comment SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS user ON trophy_comment TYPE record<user>;
-- The trophy, as PSN names it: the list and the trophy's id on it.
DEFINE FIELD IF NOT EXISTS np_communication_id ON trophy_comment TYPE string;
DEFINE FIELD IF NOT EXISTS trophy_id ON trophy_comment TYPE int;
DEFINE FIELD IF NOT EXISTS text ON trophy_comment TYPE string ASSERT string::len($value) > 0 AND string::len($value) <= 500;
-- Out of sight: three players reported it, or the team hid it. `hidden_by` says which.
DEFINE FIELD IF NOT EXISTS hidden ON trophy_comment TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS hidden_by ON trophy_comment TYPE option<string> ASSERT $value = NONE OR $value IN ['reports', 'team'];
DEFINE FIELD IF NOT EXISTS created_at ON trophy_comment TYPE datetime DEFAULT time::now() READONLY;
DEFINE FIELD IF NOT EXISTS updated_at ON trophy_comment TYPE datetime DEFAULT time::now() VALUE time::now();
DEFINE INDEX IF NOT EXISTS trophy_comment_trophy ON trophy_comment FIELDS np_communication_id, trophy_id, created_at;
DEFINE INDEX IF NOT EXISTS trophy_comment_user ON trophy_comment FIELDS user, created_at;

-- A player reporting a comment (spam, a spoiler with no warning, something out of place): once each.
DEFINE TABLE IF NOT EXISTS trophy_comment_report SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS comment ON trophy_comment_report TYPE record<trophy_comment>;
DEFINE FIELD IF NOT EXISTS user ON trophy_comment_report TYPE record<user>;
DEFINE FIELD IF NOT EXISTS created_at ON trophy_comment_report TYPE datetime DEFAULT time::now() READONLY;
DEFINE INDEX IF NOT EXISTS trophy_comment_report_once ON trophy_comment_report FIELDS comment, user UNIQUE;
