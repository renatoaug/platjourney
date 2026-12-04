-- Indexes for lookups that read whole tables. The operator panel counts each table over a date
-- range (WHERE created_at >= $from), and without an index on the date every one of them read all
-- the rows, whatever the range; a game's players are found by its trophy list. CONCURRENTLY builds
-- each one in the background, so a large table does not hold the database while it is indexed.
DEFINE INDEX IF NOT EXISTS message_created ON message FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS tip_created ON tip FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS notification_created ON notification FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS interest_created ON interest FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS auth_session_created ON auth_session FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS dismissal_created ON dismissal FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS reaction_created ON reaction FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS follow_created ON follow FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS session_plan_created ON session_plan FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS guide_request_created ON guide_request FIELDS created_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS medal_earned ON medal FIELDS earned_at CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS title_np ON title FIELDS np_communication_id CONCURRENTLY;
DEFINE INDEX IF NOT EXISTS title_updated ON title FIELDS last_updated_at CONCURRENTLY;
