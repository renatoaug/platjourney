-- A browser or installed app that receives notices as push (Web Push). One row per device: the
-- endpoint its push service gave and the keys that encrypt each message for it. A push service
-- that answers 404 or 410 has dropped the device, and its row goes.
DEFINE TABLE IF NOT EXISTS push_subscription SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS user ON push_subscription TYPE record<user>;
DEFINE FIELD IF NOT EXISTS endpoint ON push_subscription TYPE string;
DEFINE FIELD IF NOT EXISTS p256dh ON push_subscription TYPE string;
DEFINE FIELD IF NOT EXISTS auth ON push_subscription TYPE string;
-- Whether the device is a phone's browser or the app installed from it: with the native app's
-- notices on, a phone's Web Push is skipped, so a notice does not arrive twice on one phone. Older
-- rows have none, and an Apple endpoint counts as a phone.
DEFINE FIELD IF NOT EXISTS phone ON push_subscription TYPE option<bool>;
DEFINE FIELD IF NOT EXISTS created_at ON push_subscription TYPE datetime DEFAULT time::now() READONLY;
DEFINE FIELD IF NOT EXISTS updated_at ON push_subscription TYPE datetime DEFAULT time::now() VALUE time::now();
DEFINE INDEX IF NOT EXISTS push_subscription_endpoint ON push_subscription FIELDS endpoint UNIQUE;
DEFINE INDEX IF NOT EXISTS push_subscription_user ON push_subscription FIELDS user;
