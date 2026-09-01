# Roadmap

Where the project stands and what order the work happens in. This is a sequence of milestones, not a schedule — there
are no dates.

## Current status

**M0 — Documentation.** Complete. The repository is scaffolded from the WordPress plugin template and the design is
written down: [game-design.md](game-design.md), [game-rules.md](game-rules.md),
[wordpress-integration.md](wordpress-integration.md), [legal.md](legal.md).

No game code exists yet, by intent. Implementation planning is a separate, deliberate step that has not happened.

## M1 — Implementation planning

Turns the rules into a build plan. Nothing here ships.

- Resolve the open questions in [game-rules.md](game-rules.md) §12 and
  [wordpress-integration.md](wordpress-integration.md).
- Decide the grid and match state representation.
- Decide the render approach and the build tooling.
- Define the module boundaries: simulation, rendering, input, phase orchestration.
- Decide how the simulation is tested without a browser, and where the JavaScript test runner comes from — the template
  ships PHPUnit and Playwright, but no unit test runner for JavaScript.

The exit criterion is a plan detailed enough that M2 can start with tests.

## M2 — Simulation core

The rules, headless and fully tested. No rendering, no keyboard, no WordPress.

- Grid, tile states and structures ([game-rules.md](game-rules.md) §1–3).
- The sealing algorithm ([game-rules.md](game-rules.md) §4) — the highest-value test target in the project, including
  the 4-connected diagonal case in rule 4.3 and the contested-region case in rule 4.6.
- Phase state machine and the `SCORE` step's ordered operations (§9).
- End conditions and tiebreakers (§10).

## M3 — Playable prototype

Ugly, but a real game. Two people can sit down and finish a match.

- Rendering of grid, structures, crosshairs and shells.
- Dual keyboard input with correct held-key handling and scroll suppression.
- Phase timers, countdown display and phase transitions.
- Piece queue, movement, rotation and placement.
- Ends when a full match can be played from `CLAIM` to a win, loss or draw.

## M4 — WordPress surface

The prototype becomes a plugin someone can install.

- The `siege-duel/game` block with its editor placeholder.
- Conditional asset enqueueing.
- Block attributes for the balance tunables, sanitised and bounds-checked.
- Internationalisation of every player-facing string.
- E2E coverage: the block renders, the game boots, and the page passes the axe-core audit.

## M5 — Presentation and accessibility pass

The point at which the game stops looking like a prototype.

- Original art and audio.
- The accessibility requirements in [wordpress-integration.md](wordpress-integration.md): live-region announcements,
  non-colour player differentiation, contrast, `prefers-reduced-motion`, remappable keys.
- Balance tuning against the defaults in [game-rules.md](game-rules.md).
- First tagged release.

## Later, maybe

Explicitly not in the path to a release, and not to be designed for in advance:

- A shared leaderboard, which would break the client-only runtime boundary and needs its own security design.
- Alternative maps or a map editor.
- More than two players.
- Online play.

## Non-goals

The list in [game-design.md](game-design.md) under "Deliberately out of scope" stays out of scope. Reopening any of it
is a new project decision, not a roadmap item.
