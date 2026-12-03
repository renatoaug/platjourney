-- Where the player opens PlatJourney on a phone: the native app, or the web app installed on the
-- home screen. The installed web app tells a player who has the native app that its icon can go,
-- and the native app tells a player who used the installed web app the same, once.
DEFINE FIELD IF NOT EXISTS app_seen_at ON user TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS pwa_seen_at ON user TYPE option<datetime>;
