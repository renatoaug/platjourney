# Database

SurrealDB, one table per file in `db/migrations`. Everything stored is snake_case, the keys inside stored objects too.

Every table has `created_at`, set once by the database. Tables whose rows change after they are created also have `updated_at`, set on every write; `tip`, `message`, `guide_chunk`, `auth_session`, `recommendation`, `llm_call` and `journey_model` are written once and keep `created_at` only. Other dates (`earned_at`, `last_updated_at`, `read_at`, `last_seen_at`, `recommended_at`, `next_pick_at`, `batch_at`, `released_at`) mean something of their own. Every date field ends in `_at`, the ones stored as a plain day (`YYYY-MM-DD`) too: `guide_chunk.page_updated_at` and `server_status.shutdown_at`. Links between tables are record links (`record<user>`, `record<game>`), not join tables; the only edges are the graph between catalog games, `similar_to` and `expansion_of` (relation tables, `game -> edge -> game`), which are written once and deleted, so they keep `created_at` only.

SurrealDB 3 reads an index for `field = $value` but scans the whole table for `field IN $list` and `CONTAINSANY`, even on an indexed field. A lookup by a list of values goes through `qEach` (`apps/server/src/db.ts`), which asks one `=` subquery per value in a single round trip. On an indexed array field, `=` matches a row holding the value among others (`np_communication_ids = $np`), because each element is an index entry.

A table counted over a date range (`WHERE created_at >= $from`, the operator panel's numbers) has an index on that date, or every count reads all its rows whatever the range: `message`, `tip`, `notification`, `interest`, `auth_session`, `dismissal`, `reaction`, `follow`, `session_plan`, `guide_request` and `llm_call` on `created_at`, `medal` on `earned_at` and `title` on `last_updated_at`. `title` is also indexed on `np_communication_id`, for a game's players by its trophy list (`db/migrations/033_query_indexes.surql`).

## Why SurrealDB

The data is a graph with vectors in it: players, games, trophy lists, guides and passages point at each other, and Nexo and the recommendations search by meaning. SurrealDB holds both in one place ([ADR-002](../decisions/ADR-002-surrealdb.md)):

- **Record links instead of joins.** A field typed `record<game>` holds the game itself; `SELECT game.name FROM title` follows it without a join table, and `type::record($id)` turns an id from the API back into a link.
- **Vectors next to the data.** `game.embedding` and `guide_chunk.embedding` are plain arrays, compared with `vector::similarity::cosine` in the same query that filters by game or excludes what the player owns (see [retrieval](07-nexo.md)). No separate vector store to keep in sync.
- **Schema in files, still flexible where it helps.** Tables are `SCHEMAFULL`, with types and checks (`ASSERT`) per field, defined by idempotent `.surql` files; objects that change shape with the model's output (a guide, a session plan, a trophy list) are `FLEXIBLE`.
- **One process to run.** Locally it is one Docker container; the server and the AI service talk to it over the same RPC, from TypeScript and Python.

What it costs: vectors from different embedding models do not compare, so changing the model means embedding again (`bun run embed --all`), and the Python client speaks CBOR so strings are never read as record ids.

## Diagrams

One diagram per area, with every field. Each field shows its name, then its type (`option(string)` is `option<string>`, `record(user)` is `record<user>`), and a table drawn with only its `id` belongs to another area. Arrows join a table to the record its `FK` fields point to. `verification` stands alone: it is keyed by the PSN id typed at sign-up, before an account exists.

### Players and their games

The account, what PSN says about each game in the library, and the session plans made for them.

```mermaid
erDiagram
    user ||--o{ title : "owns copies"
    game ||--o{ title : "is played as"
    user ||--o{ platinum : "earned"
    game ||--o{ platinum : "of"
    user ||--o{ unlock : "earned trophies"
    user ||--o{ map_collected : "marked on a map"
    game ||--o{ map_collected : "spots of"
    user ||--o{ follow : "follows"
    user ||--o{ follow : "is followed by"
    user ||--o{ reaction : "reacts"
    user ||--o{ trophy_comment : "wrote"
    trophy_comment ||--o{ trophy_comment_report : "reported in"
    user ||--o{ trophy_comment_report : "reported"
    user ||--o{ medal : "earned medals"
    user ||--o{ playtime : "played"
    game ||--o{ playtime : "for"
    user ||--o{ session_plan : "planned"
    game ||--o{ session_plan : "planned for"
    user {
        id record(user) PK
        psn_online_id string
        psn_online_id_lower string "unique"
        psn_account_id string "unique"
        password_hash option(string)
        avatar_url option(string)
        telegram_chat_id option(string) "unique"
        telegram_link_code option(string)
        telegram_link_expires_at option(datetime)
        goal_targets object
        revealed_trophy_games array
        taste_profile option(object)
        taste_prefs option(object)
        include_dlc_progress bool
        ai_notices bool
        notify_telegram bool
        community_visible bool
        ps_plus option(string)
        accent option(string)
        skin option(string)
        buddy option(string)
        buddy_name option(string)
        locale option(string)
        demo bool
        onboarded_at option(datetime)
        app_seen_at option(datetime)
        pwa_seen_at option(datetime)
        session_notice_at option(datetime)
        created_at datetime
        updated_at datetime
        last_seen_at datetime
    }
    title {
        id record(title) PK
        user record(user) FK
        game record(game) FK
        np_communication_id string
        name string
        platform string
        icon_url string
        progress int
        earned int
        total int
        earned_ids array(int)
        groups option(object)
        trophies option(array(object))
        last_updated_at datetime
        last_tip_at option(datetime)
        sitting_ids array(int)
        sitting_told_ids array(int)
        created_at datetime
        updated_at datetime
    }
    platinum {
        id record(platinum) PK
        user record(user) FK
        game record(game) FK
        np_communication_id string
        trophy_name string
        earned_at datetime
        rarity_rate float
        created_at datetime
        updated_at datetime
    }
    map_collected {
        id record(map_collected) PK
        user record(user) FK
        game record(game) FK
        spots array(string)
        created_at datetime
        updated_at datetime
    }
    unlock {
        id record(unlock) PK
        user record(user) FK
        np_communication_id string
        trophy_id int
        earned_at datetime
        created_at datetime
    }
    trophy_rarity {
        id record(trophy_rarity) PK
        np_communication_id string
        trophy_id int
        type string
        name string
        name_en string
        earned_rate number
        created_at datetime
        updated_at datetime
    }
    follow {
        id record(follow) PK
        user record(user) FK
        target record(user) FK
        created_at datetime
    }
    reaction {
        id record(reaction) PK
        user record(user) FK
        event string
        kind string
        created_at datetime
    }
    trophy_comment {
        id record(trophy_comment) PK
        user record(user) FK
        np_communication_id string
        trophy_id int
        text string
        hidden bool
        hidden_by option(string)
        created_at datetime
        updated_at datetime
    }
    trophy_comment_report {
        id record(trophy_comment_report) PK
        comment record(trophy_comment) FK
        user record(user) FK
        created_at datetime
    }
    medal {
        id record(medal) PK
        user record(user) FK
        kind string
        earned_at datetime
        created_at datetime
    }
    playtime {
        id record(playtime) PK
        user record(user) FK
        game record(game) FK
        seconds int
        play_count int
        first_played_at option(datetime)
        last_played_at option(datetime)
        created_at datetime
        updated_at datetime
    }
    session_plan {
        id record(session_plan) PK
        user record(user) FK
        game record(game) FK
        game_name string
        np_communication_id option(string)
        minutes number
        summary string
        steps array(object)
        total_minutes number
        warnings array(string)
        if_time_left option(string)
        assistant option(string)
        status string
        reason option(string)
        created_at datetime
        ended_at option(datetime)
    }
    game {
        id record(game) PK
    }
```

### Interests and recommendations

What the player wants to platinum next, what Nexo recommended and what was dismissed.

```mermaid
erDiagram
    user ||--o{ interest : "wants to platinum"
    game ||--o{ interest : "wanted"
    user ||--o{ recommendation : "was recommended"
    game ||--o{ recommendation : "recommended"
    user ||--o{ dismissal : "dismissed"
    game ||--o{ dismissal : "dismissed"
    interest {
        id record(interest) PK
        user record(user) FK
        game record(game) FK
        year int
        position int
        recommended_at option(datetime)
        next_pick_at option(datetime)
        owned_at option(datetime)
        source option(string)
        created_at datetime
        updated_at datetime
    }
    recommendation {
        id record(recommendation) PK
        user record(user) FK
        game record(game) FK
        source option(string)
        platform option(string)
        difficulty option(float)
        hours option(float)
        has_missables bool
        trophy_kinds option(array(object))
        playthroughs option(int)
        has_difficulty_trophy option(bool)
        why string
        similar_to array(string)
        batch_at option(datetime)
        first_step option(string)
        mood option(string)
        scope option(string)
        owned_only option(bool)
        fits option(bool)
        recommender string
        created_at datetime
    }
    dismissal {
        id record(dismissal) PK
        user record(user) FK
        game record(game) FK
        reason option(string)
        created_at datetime
        updated_at datetime
    }
    user {
        id record(user) PK
    }
    game {
        id record(game) PK
    }
```

### Nexo, notices and chat

What Nexo wrote, the chat, the bell and the devices that get notices as push.

```mermaid
erDiagram
    user ||--o{ tip : "got"
    game |o--o{ tip : "about"
    user ||--o{ message : "chats"
    game |o--o{ message : "about"
    user ||--o{ notification : "is notified"
    game |o--o{ notification : "about"
    tip |o--o{ notification : "carries"
    user ||--o{ push_subscription : "is pushed to"
    tip {
        id record(tip) PK
        user record(user) FK
        kind string
        content string
        game option(record(game)) FK
        assistant option(string)
        created_at datetime
    }
    message {
        id record(message) PK
        user record(user) FK
        role string
        content string
        game option(record(game)) FK
        card option(object)
        created_at datetime
    }
    notification {
        id record(notification) PK
        user record(user) FK
        kind string
        content string
        game option(record(game)) FK
        tip option(record(tip)) FK
        read_at option(datetime)
        created_at datetime
        updated_at datetime
    }
    push_subscription {
        id record(push_subscription) PK
        user record(user) FK
        transport string "webpush, apns or fcm; legacy defaults webpush"
        endpoint option(string) "webpush only, unique"
        p256dh option(string) "webpush only"
        auth option(string) "webpush only"
        phone option(bool) "webpush only: a phone browser or the app installed from it"
        installation option(string) "apns and fcm, random secret"
        token option(string) "apns and fcm"
        environment option(string) "apns: sandbox or production"
        session_hash option(string) "apns and fcm: live auth session required"
        destination_key string "derived endpoint, environment:token or fcm:token"
        registration_key string "derived endpoint or installation"
        created_at datetime
        updated_at datetime
    }
    user {
        id record(user) PK
    }
    game {
        id record(game) PK
    }
```

### Catalog and guides

The shared side: every player reads the same games, guides and passages.

```mermaid
erDiagram
    game ||--o| guide : "has a guide"
    game ||--o{ guide_chunk : "has passages"
    game ||--o| guide_request : "is asked for"
    game ||--o| server_status : "online status"
    game ||--o{ store_price : "PS Store price per region"
    game ||--o| game_tint : "its color"
    game ||--o{ similar_to : "is similar to (in)"
    similar_to }o--|| game : "out"
    game ||--o| expansion_of : "expands (in)"
    expansion_of }o--|| game : "base game (out)"
    user }o--o{ game_request : "asks for a missing game"
    game {
        id record(game) PK
        name string
        slug string "unique"
        aliases array(string)
        platforms array(string)
        igdb_id option(int) "unique"
        np_communication_ids array(string)
        cover_url option(string)
        art_url option(string)
        genres array(string)
        themes array(string)
        modes array(string)
        summary option(string)
        release_year option(int)
        rating option(float)
        series option(array(int))
        screenshot_ids array(string)
        developers array(string)
        website option(string)
        released_at option(datetime)
        hypes option(int)
        store_url option(string)
        embedding option(array(float))
        created_at datetime
        updated_at datetime
    }
    guide {
        id record(guide) PK
        game record(game) FK "unique"
        guide_pt option(object)
        guide_en option(object)
        outdated option(string)
        fetched_at datetime
        indexed_at option(datetime)
        trophy_total option(int)
        pages array(string)
        passages int
        created_at datetime
        updated_at datetime
    }
    guide_chunk {
        id record(guide_chunk) PK
        game record(game) FK
        source string
        url string
        heading string
        content string
        position int
        page_updated_at option(string)
        embedding array(float)
        created_at datetime
    }
    guide_request {
        id record(guide_request) PK
        game record(game) FK "unique"
        users array(record)
        requests int
        questions array(object)
        created_at datetime
        updated_at datetime
    }
    game_request {
        id record(game_request) PK
        key string "unique"
        name string
        users array(record(user)) FK
        requests int
        created_at datetime
        updated_at datetime
    }
    store_price {
        id record(store_price) PK
        game record(game) FK
        region string
        base int
        price int
        discount int
        ends_at option(datetime)
        plus bool
        plus_price option(int)
        plus_tier option(string)
        currency string
        created_at datetime
        updated_at datetime
    }
    game_tint {
        id record(game_tint) PK
        game record(game) FK "unique"
        color string
        picture string
        created_at datetime
        updated_at datetime
    }
    similar_to {
        id record(similar_to) PK
        in record(game) FK "unique with out"
        out record(game) FK
        rank int
        created_at datetime
    }
    expansion_of {
        id record(expansion_of) PK
        in record(game) FK "unique with out"
        out record(game) FK
        created_at datetime
    }
    server_status {
        id record(server_status) PK
        game record(game) FK "unique"
        status string
        shutdown_at option(string)
        note option(string)
        created_at datetime
        updated_at datetime
    }

```

### Sign-in, access and costs

Sessions, the pending sign-up code, where accounts are used from, the assistants connected through MCP and what each model call cost.

```mermaid
erDiagram
    user ||--o{ auth_session : "signs in with"
    user |o--o{ llm_call : "costs"
    user ||--o{ access : "is used from"
    user ||--o{ oauth_token : "connects"
    oauth_client ||--o{ oauth_token : "holds"
    oauth_client ||--o{ oauth_code : "is given"
    user ||--o{ oauth_code : "allows"
    auth_session {
        id record(auth_session) PK
        user record(user) FK
        token_hash string "unique"
        created_at datetime
        expires_at datetime
    }
    verification {
        id record(verification) PK
        psn_online_id_lower string "unique"
        psn_online_id string
        psn_account_id string
        avatar_url option(string)
        code string
        secret_hash option(string)
        created_at datetime
        updated_at datetime
        expires_at datetime
    }
    access {
        id record(access) PK
        user record(user) FK
        ip_hash string
        count int
        created_at datetime
        updated_at datetime
    }
    oauth_client {
        id record(oauth_client) PK
        client_id string "unique"
        name string
        redirect_uris array(string)
        created_at datetime
    }
    oauth_code {
        id record(oauth_code) PK
        code_hash string "unique"
        client record(oauth_client) FK
        user record(user) FK
        redirect_uri string
        challenge string
        expires_at datetime
    }
    oauth_token {
        id record(oauth_token) PK
        client record(oauth_client) FK
        user record(user) FK
        access_hash string "unique"
        access_expires_at datetime
        refresh_hash string "unique"
        refresh_expires_at datetime
        used_at option(datetime)
        created_at datetime
    }
    llm_call {
        id record(llm_call) PK
        user option(record(user)) FK
        action string
        model string
        input_tokens int
        cached_tokens int
        output_tokens int
        web_searches int
        cost_usd float
        ms int
        created_at datetime
    }
    user {
        id record(user) PK
    }
```

## Around the player

| Table | One row per | Unique on | Notes |
|---|---|---|---|
| `user` | account | `psn_online_id_lower`, `psn_account_id`, `telegram_chat_id` (when set) | The PSN account id is the identity; `telegram_chat_id` is the linked Telegram chat, on one account at most (linking it takes it off any other), set from a `telegram_link_code` that works until `telegram_link_expires_at`. `session_notice_at` is when the last session-start notice went out, or was skipped because the player had earned a trophy in the last few hours (the trophy notices already told them). settings, goals and the current session live here as objects. `revealed_trophy_games` is an optional list of catalog game IDs whose hidden trophies the account explicitly reveals; absent means hidden. The authenticated account endpoint atomically adds/removes one game, preserving other games and accounts; `/api/me` restores the choice on other devices. `taste_profile` is what Nexo read from the library; `taste_prefs` is what the player changed in it (genres, traits and things to avoid added or removed, and rules such as no missables or a maximum of hours). `ps_plus` is the PS Plus tier the player says they have (`essential`, `extra`, `deluxe`), since PSN does not tell. `accent` is the app's accent color the player picked in Settings (one of `shared/accent.ts`: `lime`, `cyan`, `cobalt`, `violet`, `magenta`, `amber`, `red`); absent means lime. `skin` is the app's skin the player picked in Settings (one of `shared/skin.ts`: `default`, `neon`, `pixel`, `vice_city`, `christmas`); absent, or a value no longer on the list, means the default look. `buddy` is who keeps the player company in the app, picked in Settings (one of `shared/buddy.ts`: `nexo` or one of the living objects); absent means Nexo. `buddy_name` is the name the player gave it (at most 20 characters), shown wherever the app's texts, notices and the model's instructions say Nexo; absent means Nexo. `notify_telegram` is no longer read: notices never go to Telegram, which is only for talking to Nexo; the field stays on old rows. `community_visible` (on by default, filled for players who existed before it) puts the player's platinums, rare trophies and medals in the community's feed and rankings; off, others see none of it, and the player still sees the community and their own events `app_seen_at` and `pwa_seen_at`: the last time the player opened the native app, and the web app installed on a phone's home screen (the page tells the server on every load); they drive the note in the installed web app that its icon can go, and the native app's welcome that says the same. |
| `title` | game in the player's PSN library | `user, np_communication_id` | Progress, earned trophy ids and the trophy list snapshot from PSN. `sitting_ids` are the trophies the watcher saw earned on it since the last notice that closed a sitting, and `sitting_told_ids` those of them that already had a notice of their own (the platinum, the hardest, the most laborious, the one that opened a stretch with a missable ahead); both are written by the watcher and emptied when the closing `recap` notice goes out; a title stored before they existed gets `[]` from `034_title_sitting_backfill.surql` ([notifications](05-notifications.md#sittings)) |
| `platinum` | platinum earned | `user, np_communication_id` | Real unlock date and rarity |
| `unlock` | trophy a player earned, with its PSN unlock time | `user, np_communication_id, trophy_id` | Written whenever the server fetches a game's trophy list from PSN (`keepUnlocks`: the watcher, a game's page, the chat, a session plan, and the profile's platinum dates for every platinumed game of a new account) and once for the whole library by `bun run backfill-unlocks`; only read back as aggregates: where players usually close a long trophy (ADR-015). Never updated, deleted with the account |
| `map_collected` | player and game with a spot of its interactive map marked as collected | `user, game` | `spots` are the ids of the game's map spots (its `map.json`, served from `MAP_DATA_DIR`) the player marked; the server writes them from the map page. Wiped with the player's data |
| `trophy_rarity` | trophy on a PSN list | `np_communication_id, trophy_id` | Its share of players on PSN (`earned_rate`, in %), with its grade and names, from the last list a player who owns the game opened (a catalog list has no rates); kept at most every six hours per list by `keepRarities` (`community.ts`). Shared, not personal. Feeds the community's rare trophies and medals |
| `follow` | player and a player they follow in the community | `user, target` | Written by `POST /api/community/follow`, only for a player who shows up in the community; deleted with either account |
| `reaction` | player, feed event and kind | `user, event, kind` | `kind`: `like`, `gg`, `fire`, `wow`, `skull`. `event` is the feed event's stable key (`plat:<user>:<np>`, `rare:<user>:<np>:<trophy>`, `start:<user>:<np>`, `medal:<user>:<kind>`): the feed itself is never stored, it is read from `unlock`, `platinum`, `trophy_rarity` and `medal`. Deleted with the account |
| `trophy_comment` | comment a player wrote under a trophy | | The trophy is the PSN list (`np_communication_id`) and the trophy's id on it. `text` is 1 to 500 characters, kept apart from the guide, which it never changes. Written by `POST /api/trophy-comments`, at most 10 a day per player; the author deletes their own. `hidden` takes it out of sight: `hidden_by` is `reports` when three players reported it, `team` when the team hid it. Deleted with the account, with the reports on it |
| `trophy_comment_report` | player reporting a comment | `comment, user` | Written by `POST /api/trophy-comments/report`, never for one's own comment; the third report hides the comment. Deleted with the comment or the reporting player's data |
| `medal` | player and medal | `user, kind` | `kind`: `rare_hunter` (five trophies under 5% of players), `quick_platinum` (a platinum within seven days of the game's first trophy), `no_day_off` (trophies on seven days in a row), `year_goal` (the year's platinum goal reached). `earned_at` is the trophy or platinum that earned it. Written by the server, at most hourly, the first time it finds one earned; deleted with the account |
| `playtime` | game played | `user, game` | Seconds and play count from PSN, matched to a catalog game by the store name without its console and edition tags; a name neither the player's trophy lists, the catalog nor IGDB knows is left out, never added as a game |
| `interest` | game the player wants to platinum | `user, game` | Ordered by `position`, per `year`. `recommended_at`: when Nexo last recommended the game before it was saved, set by the server and never overwritten. `source`: where the player saved it from (`releases`, the home's calendar; `recommendations`, Nexo's picks; `similar`, the lists of similar games; `title`, a game's page; `search`, the add panel), shown under the game on Interests, kept from the first save; none for older saves and Telegram. `next_pick_at`: when Nexo picked it as the next platinum on request (a pick among the interests, kept in `recommendation`), on one interest of the player at a time. `owned_at`: when the player said they already have it ("I have it" on a deal), for a game bought but never started, which PSN does not list yet; it is no longer shown as a deal nor in deal notices |
| `recommendation` | game Nexo recommended (in a Discover batch, or one pick asked for), or a connected assistant suggested | | `source`: `discover` for a batch's rows (none on rows from before it, read the same), `pick` for a game picked on request (Discover's "What to play now?" and `/pick` on Telegram). `recommender`: who, an enum: `nexo` (the default) or an assistant connected through MCP, `claude`, `chatgpt` or `other` (one the app does not know by name); the app shows its name. **Assistants**: a game an assistant suggests (`save_suggestion`) is a `pick` of its own, with its reason in `why`; suggesting the game again replaces the row. Discover shows them with Nexo's picks in "What to play now?", under the assistant's name; `first_step` is optional for them. They do not count for Nexo's next pick nor its start notice ("the game Nexo recommended"), but like Nexo's they keep new batches from repeating the game. **Batches**: every batch of the last year, with why and what it is similar to; `batch_at` groups a batch's rows. Discover shows the latest batch; the older ones keep new batches to games not shown yet, and shown games come back, the oldest first, only when those run out. Rows from before batches were kept have no `batch_at` and count as one batch. **Picks**: one game with `why`, `first_step` (where to start), what the player asked (`mood`, in their words; `scope`, `interests` or `any`; `owned_only`, only games they have) and `fits` (false when nothing matched the mood and Nexo chose the closest); no `batch_at`, and `platform`, `difficulty` and `hours` only when known. Discover shows the latest pick and the earlier ones; asking again leaves out the games picked in the last 24 hours in the same scope. A game started within 30 days of being recommended, either way, opens its start notice glad the player followed it. Rows older than a year are deleted with the batches |
| `dismissal` | game the player dismissed | `user, game` | Never recommended again |
| `tip` | notice or tip Nexo wrote, or a tip an assistant saved | | `kind`: `start`, `unlock`, `platinum` (a trophy notice that brings the platinum; the app offers to share it), `session`, `route` (a tip on the game's route), `chat` (help on one trophy), `server`, `deal` (a saved game went on sale), `recap` (the notice that closes a sitting: every trophy earned in it, and what comes next), `answer` (the answer to a question Nexo could not answer before), `guide` (a game the player opened while it had no guide now has one; one game, or several in `games`), `assistant` (saved by an assistant connected through MCP with `save_tip`; `assistant` says which, `claude`, `chatgpt` or `other`; never a notification) |
| `message` | chat message | | `role`: user or assistant. `card`: what an answer shows besides its text, written with it: for a next pick, `kind` (`game`), `game`, `name`, `cover_url`, `art_url`, `difficulty`, `hours` and `progress` |
| `notification` | item in the bell | | `kind`: `start`, `unlock`, `session`, `route`, `server`, `deal`, `answer`, `guide`, `platinum`, `recap`. Points at the `tip` it shows, when there is one. `read_at` is set when the player opens the bell, writes to Nexo on Telegram, or, for an `answer`, opens that game's conversation; an `answer` still unread is what the floating Nexo calls attention to |
| `session_plan` | session plan | `user, status` | One row per plan, Nexo's or a connected assistant's (`assistant`: `claude`, `chatgpt`, `other`). `status`: `active` while on screen, `ended` (the player ended the session before its time), `dismissed` (closed once it was over), `replaced` (a new plan took its place) or `expired` (its time, the minutes asked plus an hour, ran out with no action; it still shows as a recap until the next day, and an hourly check marks it). The plan on screen is the player's latest `active` or `expired` one. Reviewed steps additionally retain `journey: {edition, version, objective}` inside the existing flexible `steps` object; their `minutes` are reserved blocks, not task-duration estimates. The API derives `timing: budget`, current eligibility and spoiler masking without storing additional root fields. This needs no schema migration. Each step keeps its trophy and `trophy_id` on `np_communication_id`, and `done` (earned by `ended_at`; for an expired plan, checked against the trophies the last sync stored). A step with `partial: true` alone takes longer than the session: its goal is progress, and the plan does not promise the trophy. When the odds leave nothing to promise in the time asked, the plan is a progress session: every step is `partial` with `earns: false` (the steps are not folded into one another), and its `minutes` are the time it gets this session, not the trophy's. The shortest session that would promise a trophy (`fitsIn`) comes with the answer to the request that made it and is not stored. A step with `chance` (0 to 1) was chosen by the app from the odds the AI service weighed when the plan was made (ADR-017): the chance its trophy pops this session; a step without it was the model's choice (older plans, the decision model off, an assistant's plan). A step with `core: false` is an extra for spare time, stored after the others: the plan is done when the steps without it are (older plans and an assistant's have none, so every step counts). The closed plans of a trophy list (`expired`, `ended`, `dismissed`) are read back when the next plan of that list is asked: per trophy, in how many plans it was and in how many it was earned, and what this player left undone in their latest three. `reason` is why the player closed a plan with no step done, when they answered the optional question: `not_useful`, `too_long`, `other_game` or `no_time`. Kept with the account and wiped with it |
| `push_subscription` | Push destination owned by a user, discriminated by `transport` (`webpush`, `apns` for the iPhone app or `fcm` for the Android app) | (`transport`, `destination_key`); (`transport`, `registration_key`); legacy Web Push `endpoint` | Flat typed fields with transport-specific assertions, never a free JSON payload. Web Push keeps endpoint/p256dh/auth and account ownership without inventing a session or installation. APNs requires installation/token/environment/session_hash; only live owner sessions deliver. Derived keys are always populated: Web Push uses its endpoint for both, APNs uses environment:token for destination and installation for registration. Token reuse on a new installation transfers ownership atomically; invalid-token cleanup matches installation/token/environment. FCM (the Android app) has the same installation/token/session_hash as APNs and no environment; its destination is `fcm:` plus the token. Existing Web Push rows are upgraded in place by migration 028. Automatic rollback to older servers is not supported: their sender does not filter by transport; see ADR-012. The ops device metric now includes both transports. `phone` says a Web Push device is a phone's browser or the app installed from it (sent by the browser when it saves the device and again on every visit); when a native delivery of the same notice was accepted, a phone's Web Push is skipped, so a notice does not arrive twice on one phone. A row saved before has none, and an Apple endpoint counts as a phone. |
| `auth_session` | signed-in browser | `token_hash` | Only the hash of the cookie is stored |
| `verification` | pending "About me" code | `psn_online_id_lower` | Expires; no account yet. `secret_hash` is the hash of the claim cookie: only its holder can finish the claim or get the same code again, and nobody else can replace the row until `expires_at` |
| `access` | address an account is used from | `user, ip_hash` | An HMAC of the IP, only with `ACCESS_HASH_SECRET` |

## Catalog and guides

| Table | One row per | Unique on | Notes |
|---|---|---|---|
| `game` | catalog game | `slug`, `igdb_id` | From IGDB; `np_communication_ids` ties it to PSN lists; `embedding` for recommendations. The game page's gallery and "about" card read `screenshot_ids` (IGDB image ids of its scenes, artwork when it has none), `developers`, `website` (the official site) and `released_at` (the first release day, at midnight UTC); `bun run catalog:media` fills them for games already in the catalog. `hypes` is how many people follow the game on IGDB before release: the home's calendar lists the most awaited first. `store_url` is its PlayStation Store page, where its price is read. A store edition is the game itself, its name kept in `aliases`; a PS4/PS5 remaster of a game that never came to them is its own record. `series` holds the ids of the IGDB collections the game belongs to (games sharing one are the same series), written by `bun run catalog:similar`. Indexed on `np_communication_ids` (a game by its trophy list), `released_at` (the calendar's date range) and `series` (a series' games) |
| `guide` | game with a researched guide | `game` | The guide itself is an object, one per language: `guide_pt` for pt-BR readers and `guide_en` for English ones (`guide_pt.storyline`, the game's steps, and `trophy_places`, the step where each base-game trophy unlocks or the range a count is worked on, and `trophy_graph`, the quests and choices each trophy depends on as `nodes` and `edges` of kind `unlocks`, `anyOf` or `closes` (values, kept as written), are optional; `storyline.order` is `free` when the steps can be played in any order; `predicted_steps` is `[{ trophy, step }]`, where a decision model expects each trophy without a single moment to fall, written by the content pipeline right after it saves the guide, through the AI service's `steps.predict`, in both languages, and dropped when the guide is saved again); also the deep guide's pages and passage count. Either language can be the one researched and the other its translation: a guide the app researches itself is written in English, from the English guides it reads, and translated to pt-BR in the same call, and both are saved together with `outdated` NONE (only English, with the pt-BR one marked outdated, when the translation does not keep each text's lines and bold names); trophy fields name trophies in either language (trophies match by their pt-BR or English name). The server serves the reader's language and the other one when it has none. Saving one language never drops the other: `outdated` names the language left behind (`en` or `pt-BR`) until it is translated again, NONE when both agree. Until November 2026 the pt-BR guide was the field `guide`; migration 003 moved it into `guide_pt` Filters and summaries read through `GUIDE_READ` (`repository/guide.ts` and `guidestore.py`), which picks the English guide when the pt-BR one is `outdated`. |
| `guide_chunk` | passage of a deep guide | | Text, heading path, source page and its date, and the vector |
| `guide_request` | game asked for without a guide | `game` | The players who opened it without a guide (`users`, written by the server; reloading or opening it again adds no one), how many they are (`requests`) and the questions Nexo could not answer from the deep guide (`questions[*]`: `question`, `asked_at`, `user` who asked, `searched` when it searched the web for it, `urls` the pages behind the answer (those it cited, then those the search opened), `answered` whether Nexo still answered it, written by the AI service; `notified_at` when the answer reached the player, written by `scripts/answer-question.ts`), for whoever runs the instance |
| `game_request` | name searched on Guides that neither the catalog nor IGDB had | `key` (the name normalized for search) | Who asked, each account once, and how many; for whoever runs the instance to add by hand |
| `store_price` | game someone saved in their interests, per store region | `game, region` | Its PlayStation Store price in a region (`region`, upper case; only `BR` is read today), in cents, read every day at 10:00 (Brazil time) and overwritten: price, full price, percent off, when the sale ends, whether PS Plus includes it and what members pay when the store gives them a lower price (`plus_price`), and the lowest tier whose catalog includes it (`plus_tier`). A game the player's own tier includes is a `deal` notice too, once. A new or deeper sale is a `deal` notice to everyone who saved the game |
| `game_tint` | catalog game whose picture was read for its color | `game` | `color` is the strongest hue of the game's cover (`cover_url`, else `art_url`), as a light, vivid hex color the pages tint their background and labels with; `picture` is the address it was read from with the reading's version (`…jpg#v2`). The server reads it in the background the first time it sends the game and reads it again when the picture or the way of reading it changes. Kept apart from `game` so reading it is not a change to the catalog row |
| `similar_to` | IGDB "similar game" link between two catalog games (`in -> similar_to -> out`) | `in, out` | A relation table. `rank` is the position of `out` in IGDB's list of `in` (0 the most similar). `bun run catalog:similar` deletes a game's outgoing edges and writes them again, only to games in the catalog; the server does it at 4:30 every night for games without edges yet and for the whole catalog on Sundays, so older games also point at new ones. The recommendations by similarity walk the player's games through these edges |
| `expansion_of` | standalone expansion or episode in the catalog (`expansion -> expansion_of -> base game`) | `in, out` | A relation table, from IGDB's `parent_game` of games that add to another one (a remaster or a port is not an expansion). Written by `bun run catalog:similar`; read in both directions for the "same series" picks and a game's page |
| `server_status` | game whose online servers were checked | `game` | `status`: `active`, `announced`, `closed` or `unknown`; shared by everyone, and who was already warned is in `notification` |

## Costs

| Table | One row per | Notes |
|---|---|---|
| `llm_call` | model call | Tokens, web searches, price and time, tagged with the player and action; kept without the player when the account is deleted |

## Migrations

- `db/migrations` has one `.surql` per table, applied in order by `bun run migrate` and on every server start.
- Every statement is idempotent (`DEFINE … IF NOT EXISTS`), so they run any number of times.
- Additive optional fields go in the existing table file with `DEFINE FIELD IF NOT EXISTS`. Because every file is reapplied on startup (there is no migration-version ledger), this adds a missing field to existing databases as well as clean ones. Changing the definition of an existing field requires an explicit, reviewed `DEFINE FIELD OVERWRITE` and any necessary data conversion; replaying `IF NOT EXISTS` does not change an existing definition.

The per-game trophy visibility preference is defined in `011_user.surql`. Normal startup applies it automatically. If an operator needs to prepare an existing database before starting the new server, the exact idempotent statement, in that instance's namespace/database, is:

```surql
DEFINE FIELD IF NOT EXISTS revealed_trophy_games ON user TYPE option<array<string>>;
```

This statement adds only the schema field, without populating or replacing account preferences. Missing values mean hidden. A database that already received the same definition keeps it and its values; no separate numbered migration or manual operation is required for normal startup. This documentation does not execute the statement.

## Seeds and catalog

| Command | What it does |
|---|---|
| `bun run seed [path]` | Drops the database, applies the migrations and loads the demo (`db/demo-seed.json`), or another seed file (paths from the repository root) |
| `bun run db:reset [path]` | `seed`, then the catalog expansion and the embeddings |
| `bun run catalog:expand` | Pulls the game catalog from IGDB (safe to re-run) |
| `bun run catalog:releases` | Adds the PS4 and PS5 games out in the last two weeks or in the next six, for the home's calendar; the server does it once a day |
| `bun run catalog:media [--all]` | Fills the gallery and "about" facts of catalog games that lack them, `--all` for every game (safe to re-run; holds `updated_at`) |
| `bun run embed [--all]` | Embeds the catalog; `--all` embeds every game and guide passage again, after changing the embedding model |
| `bun run build-seed [path] [--psn]` | Rebuilds `db/demo-seed.json` from the database (details below) |

`build-seed` reads the games, guides and trophy list facts from the database and makes up the player's progress from a fixed plan and a fixed day, so the same database gives the same file. Every game in the plan (top of `apps/server/scripts/build-seed.ts`) needs a guide and a stored trophy list. `--psn` also reads each game's full trophy list from PSN, so the demo shows trophies and names its unlocks.

**Personal data.** A seed with real players has chat history, PSN account ids and Telegram chat ids. `db/seed.json` is never committed: keep yours there or outside the repository. `db/demo-seed.json` is the only committed seed and has no personal data.
