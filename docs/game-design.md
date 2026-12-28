# Game Design

Siege Duel is a local two-player arcade game for the browser. Both players share one keyboard, one screen and one
shared map. A match is a loop of short, timed phases in which players claim castles, arm them with cannons, shell each
other's fortifications and then race to rebuild their walls before the next volley.

This document describes *what the game is*. The normative, testable rules live in [game-rules.md](game-rules.md); how
the game reaches a WordPress page is covered in [wordpress-integration.md](wordpress-integration.md).

> Siege Duel is an original, independent fan homage to the castle-siege arcade genre of the early 1990s. It is not
> affiliated with, endorsed by or derived from any commercial game. See [legal.md](legal.md).

## Design pillars

1. **Two brains, one keyboard.** Local hot-seat play is the entire point. There is no AI opponent and no netcode in
   scope. Everything on screen must be readable by two people sitting side by side.
2. **Simultaneous, never turn-based.** Both players act at the same time in every phase. Nobody waits.
3. **Short phases, hard timers.** No phase lasts longer than roughly twenty seconds. Pressure, not deliberation, is the
   source of difficulty.
4. **One resource, earned by geometry.** Firepower is not bought or upgraded. It follows directly from how much
   territory you managed to seal last round. Building well *is* the economy.
5. **Losses are visible.** Every shell that lands leaves a mark on the shared map. Players should be able to read the
   state of the match at a glance, without a HUD.

## The core loop

A match is a sequence of rounds. Each round runs four phases, and both players play every phase simultaneously.

```
                      ┌─────────────── round ───────────────┐
   ┌─────────┐    ┌───────┐    ┌───────┐    ┌──────────┐    ┌─────────┐
   │  CLAIM  │───▶│  ARM  │───▶│BOMBARD│───▶│ REBUILD  │───▶│  SCORE  │
   │  once   │    │ ~8 s  │    │ ~18 s │    │  ~20 s   │    │ instant │
   └─────────┘    └───────┘    └───────┘    └──────────┘    └─────────┘
                      ▲                                          │
                      └────────── next round, if both live ──────┘
```

`CLAIM` runs once at the start of a match. Every later round starts directly at `ARM`.

### 1. Claim

Players pick their starting castle. Each player may only pick from the castles on their own half of the map. A starter
wall ring is drawn automatically around the chosen castle so that round one begins from a sealed position.

The phase ends as soon as both players have confirmed, or when the timer expires — in which case an unclaimed player is
assigned the castle nearest to their side's edge.

### 2. Arm

Each player receives a number of cannons equal to the number of castles they held at the last scoring step, capped at a
per-round maximum. Cannons must be dropped on free ground *inside* a sealed perimeter. A cannon dropped outside any
sealed area is rejected and the drop is not consumed.

Unplaced cannons are forfeited when the timer expires. This is deliberate: a player who over-expands and cannot place
their reward loses tempo.

### 3. Bombard

Each player steers a crosshair over the shared map at a constant speed and fires. A shot is not instantaneous — it has a
short flight time, so players lead moving intent rather than snapping to a target. Shots are limited to the number of
cannons the player has standing; a destroyed cannon takes its remaining shots with it.

Impacts destroy walls and cannons and leave craters. Craters matter, because they are unbuildable for the rest of the
round — a well-placed shell does not just open a hole, it makes that hole expensive to close.

Both players' shells fly at the same time. Friendly fire is possible: nothing prevents a player from cratering their own
territory.

### 4. Rebuild

The map stops moving and the puzzle starts. Each player is fed a queue of polyomino wall pieces, one at a time, and must
place them to close every breach opened during `BOMBARD`. Pieces can be moved and rotated; they can only be placed on
free ground.

The phase is the real skill test. Perfect play is not "wall off everything" but "decide, in twenty seconds, which
castles are worth saving and seal exactly those".

### 5. Score

An automatic step with no input. The game recomputes which castles each player has sealed, awards next round's cannons,
clears craters, and checks the loss condition. If both players still hold at least one sealed castle, the next round
begins at `ARM`.

## The map

A single shared grid, split into three vertical bands.

```
 ┌──────────────────────┬────────────┬──────────────────────┐
 │                      │            │                      │
 │   PLAYER 1 GROUND    │   DIVIDE   │   PLAYER 2 GROUND     │
 │                      │  (water)   │                      │
 │   ▣ castle           │            │           castle ▣   │
 │        ▣ castle      │     ▣      │      castle ▣        │
 │                      │  neutral   │                      │
 └──────────────────────┴────────────┴──────────────────────┘
```

- **Home ground.** Each player's starting half. Castles here can only be claimed by that player in the `CLAIM` phase.
- **The divide.** An impassable water channel. Nothing can be built on it, and it seals a perimeter exactly as a wall
  does — a shoreline is a legitimate wall. Cannonballs fly over it freely.
- **Neutral castles.** Castles placed on or near the divide belong to nobody at the start. Any player who fully seals
  one owns it, and its cannon income, from the next `SCORE` step onward. They are the reason to expand toward danger
  instead of turtling.

Ownership of a castle is not a flag a player plants — it is a consequence of who has walls around it. A castle can
change hands purely because the other player sealed it first.

## Tiles

| Tile | Buildable | Blocks a perimeter | Notes |
| --- | --- | --- | --- |
| Ground | yes | no | The default. Wall pieces and cannons go here. |
| Wall | no | yes | Placed during `REBUILD`, destroyed by shells. |
| Castle | no | yes | Multi-tile structure. Must be *surrounded*, not covered. |
| Cannon | no | no | Fires during `BOMBARD`. Destroyed by a direct hit. |
| Crater | no | no | Left by an impact. Unbuildable until the next `SCORE` step clears it. |
| Water | no | yes | The divide and the map border. Permanent. |

The distinction between *blocks a perimeter* and *buildable* is the heart of the puzzle: craters leave a hole in your
wall that you cannot immediately plug, and cannons sitting in a breach do not seal it.

## Winning and losing

- **Elimination.** A player who holds zero sealed castles at a `SCORE` step loses immediately. If both players hit zero
  in the same step, the match is a draw.
- **Round limit.** If both players survive the configured round limit, the winner is decided by sealed castles, then by
  total sealed area, then by standing cannons. If all three tie, the match is a draw.

There is no score in points. The map is the scoreboard. Finished matches can be submitted to an optional leaderboard,
which records how they ended — see [score-api.md](score-api.md).

## Controls

Both players use the same physical keyboard. Player 1 sits on the left hand, player 2 on the right.

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move cursor / crosshair / piece | `W` `A` `S` `D` | `↑` `←` `↓` `→` |
| Confirm — claim castle, drop cannon, fire, place piece | `Space` | `Enter` |
| Rotate piece counter-clockwise | `Q` | `,` |
| Rotate piece clockwise | `E` | `.` |
| Pause / resume (either player) | `Esc` | `Esc` |

Constraints this mapping has to respect:

- **Arrow keys and `Space` scroll the page.** The game must suppress default scrolling while it has focus, and must
  release the keyboard again when it does not.
- **Cheap keyboards ghost.** Two players holding three keys each can exceed the rollover limit of a membrane keyboard.
  The control scheme keeps each player's simultaneous keys on one hand and one keyboard region, and remapping must be
  offered rather than assumed unnecessary.
- **Keyboard-only is the only mode.** There is no mouse, touch or gamepad path in scope. That makes the game natively
  keyboard-accessible, which is convenient, but it also means every action must be reachable without a pointer.

## Deliberately out of scope

Recording these keeps the first implementation honest:

- Online or split-device multiplayer.
- A computer opponent.
- More than two players.
- Player accounts, matchmaking or verified competitive play. The optional leaderboard is anonymous and unverified.
- Campaign or level progression.

## Tuning parameters

Every number in this document is a starting point, not a constant. The values below are the ones to expose as tunables
so the game can be balanced without a rewrite. Concrete defaults live in [game-rules.md](game-rules.md).

- Phase durations for `ARM`, `BOMBARD` and `REBUILD`.
- Grid dimensions and the width of the divide.
- Castle footprint and the size of the automatic starter ring.
- Cannons granted per sealed castle, and the per-round cap.
- Crosshair speed, shell flight time and blast shape.
- Crater lifetime.
- Piece set and queue length for `REBUILD`.
- Round limit.
