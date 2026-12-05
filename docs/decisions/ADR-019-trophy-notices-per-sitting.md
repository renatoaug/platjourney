# ADR-019: Trophies are told once per sitting, only the ones that stand out right away

- **Status**: Accepted
- **Date**: 2026-12-05
- **Related**: `apps/server/src/sitting.ts`, `apps/server/src/watcher.ts`, [05-notifications](../design/05-notifications.md#sittings), the `title` table in [04-database](../design/04-database.md)

## Context
The watcher sent a notice for every sweep that found new trophies. Most notices were these, and they were the least read; the rare ones that matter (the platinum, an answer Nexo owed, a guide that got ready, a missable ahead) were buried under them.

## Decision
- A trophy gets a notice the moment the watcher sees it only when it stands out: the platinum, the hardest (the guide's `hardest`, shown in its tips tab) or one under 2% of players, both celebrated, the most laborious (the guide's `mostTedious`, a grind by the guide's kinds, or a PSN counter of 20 or more the guide does not call natural), or the trophy that opens a stretch of the guide's route with a missable or a warning.
- Every other trophy joins the sitting, stored on its title, and sends nothing. When the sitting ends, one `recap` notice lists every trophy of it and what comes next.
- A sitting ends after the journey's gap between sittings (four hours without a trophy), after one hour when PSN presence shows the player out of the game, or at once when the player moves to another game.
- The rules read only the trophy, the list and the guide, so they say the same every time; the push follows the notice, so an ordinary trophy never makes a push either.

## Alternatives considered
- A per-player switch for trophy notices: leaves the noise as the default, and most players never open settings.
- Batching on a timer (one notice per hour): splits a sitting in arbitrary places and still interrupts while playing.
- Keeping the sitting in memory: a restart would lose its trophies before they were told.

## Consequences
- Fewer notices, so fewer model calls and a plugin that counts notices counts fewer; the close of a sitting is one notice, prepared like the others.
- The close can arrive hours after the last trophy for a player who hides their status: the four-hour gap is then the only sign the sitting ended.
- A game whose console name differs from its trophy list's name reads as "out of the game", so its sittings can close after an hour without a trophy.
