# Roadmap

Where the project stands and what order the work happens in. This is a sequence of milestones, not a schedule — there
are no dates.

## Current status

**M0 — Documentation.** Complete. The repository is scaffolded from the WordPress plugin template and the design is
written down: [game-design.md](game-design.md), [game-rules.md](game-rules.md),
[wordpress-integration.md](wordpress-integration.md), [legal.md](legal.md).

A playable frontend prototype covers most of M2 and M3. It runs as a standalone page, without WordPress and without a
server. It has not been balanced, has no sound, and is not embedded in the plugin yet.

## M1 — Implementation planning

Turns the rules into a build plan. Nothing here ships.

- Resolve the open questions in [game-rules.md](game-rules.md) §12 and
  [wordpress-integration.md](wordpress-integration.md).
- Settle the remaining points in [architecture.md](architecture.md). State representation, rendering, module boundaries,
  build tooling and the JavaScript test runner are already decided there.
- Break M2 down into testable steps.

The exit criterion is a plan detailed enough that M2 can start with tests.

## M2 — Simulation core

The rules, headless and fully tested. No rendering, no keyboard, no WordPress.

- Grid, tile states and structures ([game-rules.md](game-rules.md) §1–3).
- The sealing algorithm ([game-rules.md](game-rules.md) §4) — the highest-value test target in the project, including
  the diagonal case in rule 4.3 and rings that run along the shoreline or the edge of the grid.
- Layout format and validation, with one original layout.
- Removal of loose walls (rule 9.4), including that it never opens a closed ring.
- Phase state machine and the `SCORE` step's ordered operations (§9).
- End conditions and tiebreakers (§10).

## M3 — Playable prototype

Ugly, but a real game. Two people can sit down and finish a match.

- Rendering of grid, structures, crosshairs and shells.
- Dual keyboard input with correct held-key handling and scroll suppression.
- Phase timers, countdown display and phase transitions.
- Piece queue, movement, rotation and placement.
- Further original layouts.
- A first balance pass on attack against defence, since the defaults are estimates.
- Ends when a full match can be played from `CLAIM` to a win, loss or draw.

## M4 — WordPress surface

The prototype becomes a plugin someone can install.

- The `siege-duel/game` block with its editor placeholder.
- Conditional asset enqueueing.
- Block attributes for the balance tunables, sanitised and bounds-checked.
- Internationalisation of every player-facing string.
- E2E coverage: the block renders, the game boots, and the page passes the axe-core audit.

## M5 — Score backend

Finished matches can be collected and listed. Defined in [score-api.md](score-api.md).

- Settle the open questions there and review the provisional leaderboards against real matches.
- Custom table, REST endpoints, validation and rate limiting, covered by integration tests.
- Settings for enabling collection, allowed origins, approval, rate limit and retention, plus moderation in the
  admin.
- Score client and the submission step after a match.
- Privacy policy text and complete removal on uninstall.

## M6 — Presentation and accessibility pass

The point at which the game stops looking like a prototype.

- Original art and audio.
- The accessibility requirements in [wordpress-integration.md](wordpress-integration.md): live-region announcements,
  non-colour player differentiation, contrast, `prefers-reduced-motion`, remappable keys.
- Balance tuning against the defaults in [game-rules.md](game-rules.md).
- First tagged release.

## Later, maybe

Explicitly not in the path to a release, and not to be designed for in advance:

- A standalone frontend outside WordPress, using the same game build and the score API. The boundaries in
  [architecture.md](architecture.md) keep it possible; nothing further is built for it.
- Easier handling of deletion requests for submitted scores — see [score-api.md](score-api.md).
- Heavier cannons whose shells leave craters that cannot be built on.
- A map editor.
- More than two players.
- Online play.

## Non-goals

The list in [game-design.md](game-design.md) under "Deliberately out of scope" stays out of scope. Reopening any of it
is a new project decision, not a roadmap item.
