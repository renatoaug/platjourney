# Notifications

What PlatJourney sends a player without being asked: when each notice is sent, where it goes, what it contains, which parts are written by the model and which are not, and the rules that keep notices from repeating.

## Overview

A background job, the **watcher**, visits every player every `POLL_MINUTES` (15 by default), reads their PSN title list and compares it with the last visit. What changed decides the notice: a game started, a trophy that stands out, a sitting that ended, a game opened. Two daily jobs add the notices about sales and about online servers shutting down.

The current game is the last one the title list shows. PSN lists a game only once the console syncs its trophies, often with the first one, so the watcher also reads the player's presence on every visit: a game the player is in that the list does not show yet, and that the catalog knows with its trophy list, becomes the current game at once (nothing earned, owned), and its start notice goes out then. Nothing is stored for it until PSN lists it; that first listing is not a start again, its trophies come as an unlock. With the player offline, the picked game stays until the list shows something played after it. Players who hide their online status keep the list's game.

Every notice is written to the web first (the bell and the history), then sent to the devices that turned push on: the apps and the browser. Telegram is only for talking to Nexo: no notice goes there.

Most of a notice needs no model at the moment it is sent. The data comes from PSN and from the game's structured guide ([features](02-features.md)), which was written once, when the guide was researched. The model writes only Nexo's comment on a start, an unlock or the close of a sitting, and only when the instance and the player allow it. No notice uses the deep guide or hybrid search ([retrieval](07-nexo.md)): those serve the chat.

```mermaid
flowchart LR
    psn[("PSN<br/>title list, presence")] --> watcher["Watcher<br/>every POLL_MINUTES"]
    guide[("Structured guide<br/>roadmap, missables,<br/>milestones")] --> watcher
    watcher --> news{"What changed?"}
    news -- "game started<br/>trophy that stands out<br/>sitting ended" --> nexo["Nexo's comment<br/>(model, optional)"]
    news -- "game opened<br/>roadmap step reached" --> tpl["Template"]
    nexo --> msg["One message:<br/>title, comment, checklist"]
    tpl --> msg
    store[("store_price")] --> deals["Daily deals job"] --> msg
    servers[("server_status")] --> shut["Daily server job"] --> msg
    gaps[("guide_request<br/>questions")] --> follow["answer-question script<br/>run by hand"] --> msg
    msg --> web["Web: bell and history"]
    msg --> push["Push"]
```

## Channels

| Channel | Condition | What it shows |
|---|---|---|
| Web | Always | The notice under the bell and in the history |
| Web Push | The device turned "On this device" on in the settings (`push_subscription`), and the instance has VAPID keys | A notification titled Nexo with the notice as plain text, cut at 900 characters; a tap opens the saved tip in the history |
| Native iOS push | The device enabled notifications, its registration has a live owner session, and APNs credentials are configured | The same Nexo notice and saved-tip route, delivered through APNs |

A notice counts as read once the player opens the bell on any device, or writes anything to Nexo on Telegram (a bot never learns when a message is read, so writing is the closest sign).

Web Push encrypts each message for the browser and signs it with the instance's VAPID key. It works in desktop browsers, on Android and, on iPhone, with PlatJourney added to the home screen (iOS 16.4 or later); in a Safari tab the settings point to the native app on the App Store instead. The native iOS app uses APNs independently of VAPID. Both transports share `push_subscription` and the delivery dispatcher. When the native app accepted the notice on at least one device, a phone's Web Push (its browser, or PlatJourney installed from it) is skipped, so the same notice does not arrive twice on one phone; if no native delivery was accepted, the phone's browser still gets it, and a computer always does. A channel that fails never stops the others, nor the sweep.

## Kinds of notice

| Kind | Trigger | Content | Written by |
|---|---|---|---|
| `start` | A game played for the first time, still early (under 10% of its trophies). PSN lists a game only once its first trophy pops, so it usually comes with one | The trophies it came with as the title and the first-trophy mark, Nexo's take on the platinum (never a question about the game minutes in), the suggested next trophy, the guide's missables still open (up to three by name; hidden ones only counted), a list of what to keep at the whole game (the journey's "Throughout the journey", up to three, written by us after Nexo's words), the guide's note on what comes first and the first chapter's checklist | Nexo, or a template |
| `unlock` | A trophy that stands out, right when the watcher sees it on the game being played (see [Sittings](#sittings)): the hardest, the most laborious, or the one that opens a stretch where the guide warns of a missable or a point of no return. Every other trophy waits for the `recap` | The trophies that stand out as the title, then Nexo's comment, a line for a missable just earned, the progress mark, the suggested next trophy, the guide's note and the next chapter's checklist when a roadmap step was reached | Nexo, or a template |
| `platinum` | The platinum, right away, like an `unlock` | The same, closed with the invitation to share it and no next trophy | Nexo, or a template |
| `recap` | A sitting ends (see [Sittings](#sittings)) with at least one trophy that did not have its own notice | Every trophy of the sitting, one per line in the order they popped (the ones already told too), the progress mark the sitting reached, a line for each missable earned, then Nexo's word on the sitting and the suggested next trophy (none when the platinum was in it) | Nexo, or a template |
| `session` | The player opens a game (PSN presence), at most once every 2 days, and only when push reaches them (in the bell alone it would arrive too late) | What is left for the platinum, the suggested next trophy and its tip, the checklist of the stretch the player is in, a missable still open and a trophy almost done. Opening the same game again within a day with nothing earned since gets one line (the game and the suggestion) and the checklist | Template |
| `route` | A roadmap step reached without new trophies (a sync that caught up) | The guide's note on what comes next and the chapter's checklist | Template |
| `deal` | Daily PlayStation Store check: a saved game goes on sale or its sale gets deeper, or enters the PS Plus catalog of the tier the player picked; owned games are left out | One notice a day per player: one game as a sentence (price and until when, or that it entered PS Plus), several as a list | Template |
| `answer` | Whoever runs the instance filled the deep guide with the answer to a question Nexo could not answer (it said it would look into it) and sent it with `scripts/answer-question.ts` | The answer Nexo wrote from the guide, opening with a line that it came back with it, reviewed before sending; also added to that game's conversation. Until the player opens that conversation (or the bell), the floating Nexo shows a count, a soft pulse and, once, a note with how the answer starts; a tap opens the conversation | Nexo |
| `server` | A game in the library has its online servers shutting down (daily check, only with `AI_RESEARCH` on) | The warning with the date and the stored note | Template |

One sweep sends at most one trophy notice per player (what happened, then what comes next, in the same text), plus the close of a sitting that ended before it.

## Sittings

A sitting is a stretch of play: the trophies a player earns until a long pause. Most trophies are not news on their own (in practice they were most of the notices and the least read ones), so they are told together when the sitting ends, and only a few get a notice the moment they pop.

- **What stands out.** The platinum; the hardest trophy (the guide's `hardest`, the one its tips tab shows as the biggest challenge) or one fewer than 2% of players have, both celebrated in the notice; the most laborious (the guide's `mostTedious`, a trophy the guide's kinds call a grind, or a PSN counter of at least 20 that the guide does not call natural); and the trophy that opens a stretch of the guide's route whose open tips hold a missable or a warning (the missable ahead, the point of no return). The rules read only the trophy, the list and the guide (`sitting.ts`), so they give the same answer every time.
- **What waits.** Every other trophy joins the sitting, stored on the title (`sitting_ids`, with the ones already told in `sitting_told_ids`). It sends nothing, on the bell or by push.
- **When a sitting ends.** Four hours without a trophy (the gap the journey's trophy times use between sittings), or one hour when PSN presence shows the player out of the game (offline, in another game, or hiding their status). Trophies that come after four hours begin another sitting, and the last one closes first. A sitting on a game the player left (another game is now the latest, or the one being played is not listed yet) closes at once. Its trophies stay stored until the close is written: a close that fails (the notice or its history could not be stored) leaves the sitting on the title and the next sweep tries again, while the game being played keeps getting its own notices.
- **The close.** One `recap` notice lists every trophy of the sitting, then what comes next. A sitting whose trophies all had their own notice (the platinum alone) closes without one. The first trophies of a game came in its start notice and count as told.
- **The session start** keeps the next step: at most one a day, and none while a sitting is under way (a trophy in the last three hours), so a sitting never gets two.
- **Usage.** The close is one notice for the whole sitting, prepared like the others (`aroundNotice`, the `notice` projection, `noticeSettled`), so a plugin that counts notices counts it once; ordinary trophies no longer make notices of their own, so the count only goes down.

## Who writes what

| Part of a notice | Source | Model at send time |
|---|---|---|
| Trophy names, counts, progress, rarity | PSN | No |
| Suggested next trophy, its tip, missables, point of no return | The structured guide (roadmap, tricks, missables) | No |
| Chapter checklist (collectibles, items, missables with their steps) | The guide's milestones | No |
| Progress mark line ("Halfway through the base game: 20 of 40 trophies.") | Fixed texts, one of three picked at random per mark | No |
| Missable relief line ("🔒 **X** was missable and now it's yours for good.") | Fixed texts, one of four picked per trophy | No |
| Session, route, deal and server notices | Templates in the player's language | No |
| Nexo's comment on a start, an unlock or the close of a sitting | The model, from PSN data and the relevant parts of the structured guide | Yes, when allowed |
| Server status and its note | A daily model check with web search, stored in `server_status`; the notice reads the stored row | No at send time |

### Nexo's comment

Nexo writes the comment of a `start`, `unlock` or `recap` notice when `AI_NOTICES` is on for the instance and the player kept "Notices written by Nexo" on in the profile. If either is off, a plugin refused the model work, or the model failed (quota, outage), the template is used: a player always hears about a trophy, whatever happens to the AI service.

What the model receives:

- the player's progress on the game: earned trophies (most recent first), missing ones, the guide's missables and roadmap, and the tricks and bugs of the trophies the notice is about;
- the instruction for the kind of notice: a start (Nexo's take on the platinum and the suggested next trophy the server chose, at most three lines, no tips about stretches further ahead), an unlock (comment the trophies, keep the suggested next trophy the server chose, never pick another), the close of a sitting (sum the sitting up in a line without listing the trophies again, then the suggested next trophy), a progress mark (first trophy, halfway, final stretch, platinum, each with its own ask);
- the guide's note on what comes next, when a roadmap step was reached, to say in its own words without translating names.

What it does not receive: the deep guide passages. Notices are short and about what the player just did; the structured guide covers that. Web search is available to the model when `AI_WEB_SEARCH` is on, as in the chat. The model cites no source in a notice; a source line it adds anyway is removed.

Two things are kept out of the model's hands and appended as written, because the model would shorten them: the chapter checklist and the missable relief line.

## The chapter checklist

For linear games the guide has **milestones**: one per chapter, opened by the trophy for finishing the previous chapter, with that chapter's checklist. Each item is a collectible, an item the player needs (a knife for a secret chest), or a missable trophy, with its name, the sub-chapter and objective, the steps to it and how to recover it when missed.

The checklist goes into three notices:

- **Unlock** of a chapter trophy that opens a stretch with a missable or a warning (a chapter trophy that stands out for another reason brings its checklist too): the next chapter's checklist, after Nexo's comment. A chapter with only collectibles waits for the session notice.
- **Session**: the checklist of the stretch the player is in, every time they open the game, until the trophies it counts for are earned.
- **Route**: when the step was reached without new trophies.

Format (here in English; the player gets it in their language):

```
📍 Where you are in the game
8 things to pick up here: 2 souvenirs, 2 tool chests, 2 knives, 1 secret chest and 1 flower. Plus the trophy Mercy, which is missable. In order:

1. Flower 3/5: Gentian
Sub-chapter Night work, objective "Reach the Order's ship"
• On the beach with the big ships docked, keep to the right side.
• Pick the purple flower near the end of the path.

…

7. ⚠️ Mercy: do not kill the guard at the docks
Sub-chapter Forced cooperation, objective "Reach the Order's ship"
• While he stands talking in front of you, hit him with Ignifer.
• Shoot tar at him to feed the fire and keep the rats away.
↩️ If you kill the guard or fail the escape, restart the section.
```

Rules:

- **Summary first.** The opening line counts the items by type, in the plural, and names the missable trophies, so the player knows what the chapter holds before the list.
- **Game order.** Items come in the order the player meets them; a missable sits where it happens, marked ⚠️.
- **Earned items drop out.** A tip about a trophy the player already has is not shown; a milestone with nothing left is not shown.
- **Missables by the guide's list.** A tip about a trophy the guide lists as missable is shown as missable whatever kind the milestone gave it.
- **Guides without steps.** A milestone written before the checklist format has one-line tips; they are shown with the name in bold and the directions below.
- **Always the next trophy.** Every start and unlock notice names the suggested next trophy, except the platinum's. When the checklist of the next chapter is in the message and the suggestion is only that chapter's story trophy, it goes without a trick: the checklist says more.
- **A missable from a later phase is not news.** Only a missable in the roadmap phase the player is in is named as the session's missable; one planned for New Game+ waits for its phase.

## Progress marks

Some unlocks reach a point of the journey, and the notice that tells them marks it: the trophy's own notice when it stands out, otherwise the close of its sitting (the platinum has its own notice, so a close never marks it again). The count is the base game without the platinum (DLC trophies do not count), and a mark fires once, on the unlock that crosses it.

| Mark | Reached when | Nexo is asked to |
|---|---|---|
| First trophy | The first trophy of the game | Welcome the player to the journey and say in one sentence how the platinum usually goes |
| Halfway | The base game passes half (for example 20 of 40) | Mark the halfway point and say what weighs most in what is left |
| Final stretch | At most 3 trophies left, or a tenth of the list on long games | List what is left by name, one per line, each with its shortest tip |
| Platinum | The platinum | Celebrate in two or three lines (rarity when rare, hours played), say goodbye to the game, point at no next trophy |

When one unlock reaches two marks (a short list), the later one wins: platinum, then final stretch, then halfway, then first trophy.

Right under the 🏆 title, the notice opens with a line in PlatJourney's own voice, one of three per mark picked at random (for example "The gates are open! One trophy after another until the platinum."). A missable just earned adds its relief line in the same place. Nexo's words follow, told not to celebrate again. The plain notice opens with the same lines, followed by a fixed line for the mark ("Halfway through the base game: 20 of 40 trophies.").

## Rules that keep it clean

- **Seen trophies are saved** after every sweep, even when push fails, so the next sweep never sends or pays for the same notice twice.
- **One check per player at a time**: a sign-in and the sweep running together wait for each other, so the same unlock is not announced twice.
- **A first sync does not greet old games**: an account connected with progress already made gets no start notice for every game it has, and a title stored with trophies but no ids seen (it was never the game in front) gets no trophy notice for them. A title stored with none earned is watched: its first trophy is news.
- **The suggestion follows the roadmap's plan**: a trophy the roadmap names again in a later phase (chapter select, New Game+) is not the suggested next one while the current phase has other trophies open.
- **The trophy name shows once**, as the 🏆 title; a heading Nexo repeats is dropped.
- **The chat's game is not the game played**: `/game` and links into the chat change only the conversation; the notices follow the game PSN shows.
- **Loading a game prepares the chat**: when the watcher loads a game for a player, it also asks for the game's deep guide to be indexed, so a question about it in the chat finds passages. The notice itself does not wait for it.

Native iOS devices use APNs through the same delivery dispatcher, independently of VAPID. Registration, session binding, token revocation, notification routing and the beta checklist are described in [Mobile](09-mobile.md#ios-notifications). APNs is disabled without provider credentials; it never borrows the browser subscription.
