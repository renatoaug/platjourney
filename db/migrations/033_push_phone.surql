-- Whether a Web Push device is a phone's browser or the app installed from it. When the player has
-- the native app's notices on, a phone's Web Push is skipped, so the same notice does not arrive
-- twice on one phone. Older rows have none: an Apple endpoint counts as a phone, others as not.
DEFINE FIELD IF NOT EXISTS phone ON push_subscription TYPE option<bool>;
