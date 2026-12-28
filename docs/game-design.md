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
5. **Losses are visible.** Every wall lost leaves a gap, and enclosed territory is filled in. Players should be able to
   read the state of the match at a glance, without a HUD.

## The core loop

A match is a sequence of rounds. Each round runs four phases, and both players play every phase simultaneously.

```
                      ┌─────────────── round ───────────────┐
   ┌─────────┐    ┌───────┐    ┌───────┐    ┌──────────┐    ┌─────────┐
   │  CLAIM  │───▶│  ARM  │───▶│BOMBARD│───▶│ REBUILD  │───▶│  SCORE  │
   │  once   │    │ ~8 s  │    │ ~12 s │    │  ~20 s   │    │ instant │
   └─────────┘    └───────┘    └───────┘    └──────────┘    └─────────┘
                      ▲                                          │
                      └────────── next round, if both live ──────┘
```

`CLAIM` runs once at the start of a match. Every later round starts directly at `ARM`.

### 1. Claim

Players pick their starting castle from those on their own side of the river. A closed wall ring is drawn automatically
around it, so that round one begins from a sealed position.

The phase ends as soon as both players have confirmed, or when the timer expires — in which case a player who has not
chosen is assigned the default castle of their side.

### 2. Arm

Each player starts with a fixed number of cannons. In later rounds they receive as many as the castles they held at the
last scoring step, capped at a per-round maximum. Cannons are large and must fit entirely inside the player's own
territory. A cannon dropped anywhere else is rejected and the drop is not consumed.

The phase ends early once both players are done. Unplaced cannons are forfeited, so space inside the walls is worth
planning for.

### 3. Bombard

Each player steers a crosshair over the shared map at a constant speed and fires. Every cannon can fire again as soon as
its previous shell has landed, so more cannons mean a faster barrage. A shot is not instantaneous — it has a flight
time, so players plan their targets instead of reacting.

A shell hits exactly one tile. Precision is the point: a few well-placed small holes are harder to repair than one large
breach, because the pieces in `REBUILD` rarely fit them. Cannons withstand more than one hit.

Both players' shells fly at the same time. Friendly fire is always possible and is a tool, not only a hazard: a player
can shoot away a badly placed section of their own wall in order to rebuild it properly.

### 4. Rebuild

The map stops moving and the puzzle starts. Each player is fed a queue of polyomino wall pieces, one at a time, and must
place them to close every breach opened during `BOMBARD`. Pieces can be moved and rotated; they can only be placed on
free ground on the player's own side.

Walls must touch side to side, because a corner is not a seal. Territory is filled in the moment a ring closes, so
players know immediately whether a repair worked. The same phase is how players expand: walling in another castle on
their side claims it and earns more cannons.

The phase is the real skill test. Perfect play is not "wall off everything" but "decide, in twenty seconds, which
castles are worth saving and seal exactly those".

### 5. Score

An automatic step with no input. Loose wall ends crumble first: every wall tile with fewer than two neighbours is
removed, so abandoned fragments disappear over a few rounds. The game then determines which castles each player has
sealed, activates or idles cannons, awards next round's cannons and checks the loss condition. If both players still
hold at least one sealed castle, the next round begins at `ARM`.

## The map

A single shared grid, divided by a river. The sketch shows the principle, not an actual layout.

```
 ┌───────────────────────────────────────────────┐
 │                         ~~~~~                 │
 │    ▣ castle            ~~~~~       ▣ castle   │
 │                       ~~~~~                   │
 │            ▣ castle  ~~~~~  ▣ castle          │
 │                     ~~~~~                     │
 │    ▣ castle        ~~~~~           ▣ castle   │
 │    PLAYER 1       ~~~~~            PLAYER 2   │
 └───────────────────────────────────────────────┘
```

- **Sides.** Each player builds only on their own side of the river. Both can shoot anywhere.
- **The river.** Nothing can be built on it, and it does not protect anyone: a ring has to be closed with walls along
  the shoreline too. Shells fly over it freely.
- **Layouts.** There are several, each with its own river. Every layout has 180° rotational symmetry, so both players
  always have the same ground. All layouts are original designs — see [legal.md](legal.md).
- **Castles.** Each castle belongs to one side but is unclaimed until that side's player encloses it. If its ring is
  open at `SCORE`, it becomes unclaimed again and can be won back later. The rival can break it open but never take it.

Players do not compete for the same castles. The conflict comes from bombardment, which is why destroying rival walls
counts when a match goes to the round limit.

## Tiles

| Tile | Buildable | Blocks a perimeter | Notes |
| --- | --- | --- | --- |
| Ground | yes | no | The default. Wall pieces and cannons go here. |
| Wall | no | yes | Placed during `REBUILD`. One hit turns it back into ground. |
| Castle | no | no | Multi-tile structure. Must be completely surrounded by walls. |
| Cannon | no | no | Multi-tile structure. Fires during `BOMBARD` if it stands in territory. |
| Water | no | no | The river. Permanent. |

Only walls close a perimeter. A cannon sitting in a breach does not seal it, and it blocks the space a wall would need.

## Winning and losing

- **Elimination.** A player who holds zero sealed castles at a `SCORE` step loses immediately. Any one castle is enough
  to stay in. If both players hit zero in the same step, the match is a draw.
- **Round limit.** If both players survive the configured round limit, the winner is decided by sealed castles, then by
  rival walls destroyed, then by size of territory. If all three tie, the match is a draw.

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
- Heavier cannons whose shells leave craters that cannot be built on. A candidate for a later version, not the first.

## Tuning parameters

Every number in this document is a starting point, not a constant. The values below are the ones to expose as tunables
so the game can be balanced without a rewrite. Concrete defaults live in [game-rules.md](game-rules.md).

- Phase durations for `ARM`, `BOMBARD` and `REBUILD`.
- Castle footprint and the size of the automatic starter ring.
- Starting cannons, cannons granted per sealed castle, and the per-round cap.
- Hits needed to destroy a cannon.
- Crosshair speed, shell flight time and minimum interval between shots.
- Piece set and queue length for `REBUILD`.
- Round limit.
