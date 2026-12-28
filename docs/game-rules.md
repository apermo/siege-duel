# Rules Reference

The normative rule set for Siege Duel. [game-design.md](game-design.md) explains the intent behind these rules; this
document is the one to argue with when an implementation disagrees with expected behaviour. Every rule here should be
expressible as a test.

Values marked **default** are the starting balance and are expected to change during tuning. Rules without a default are
structural and changing them changes the game.

## 1. The grid

1.1 The play field is a single rectangular grid of square tiles, shared by both players. There is no split screen.

1.2 **Default** dimensions: 48 columns × 32 rows.

1.3 Tile coordinates are `(column, row)`, origin top-left.

1.4 The grid is bounded. Nothing can be placed outside it, and everything outside it counts as open for sealing (rule
4).

1.5 A river of `Water` tiles separates the two players. Its course is defined by the layout and need not be straight.

1.6 Every tile that is not `Water` belongs to exactly one player's **side**. Sides are fixed for the whole match.

1.7 A **layout** defines the river, the sides and the castle positions. A valid layout satisfies all of the following:

- It has 180° rotational symmetry: the tile at `(c, r)` corresponds to the tile at `(columns - 1 - c, rows - 1 - r)`.
  Corresponding tiles are both water, or hold the same structure on opposite sides.
- Tiles of different sides never touch, not even at a corner.
- All water is connected to the edge of the grid through other water tiles. There are no inland ponds.
- Every castle has room on its own side for the complete starter ring in rule 5.4.
- One castle per side is marked as the default for rule 5.5, and the two correspond to each other.

1.8 **Default** layout selection: drawn at random from the available layouts using the match seed.

## 2. Tile states

2.1 Every tile holds exactly one state: `Ground`, `Wall`, `Castle`, `Cannon` or `Water`.

2.2 Two independent properties are derived from tile state:

| State | Buildable | Blocks the flood |
| --- | --- | --- |
| `Ground` | yes | no |
| `Wall` | no | yes |
| `Castle` | no | no |
| `Cannon` | no | no |
| `Water` | no | no |

2.3 *Buildable* means a wall piece or a cannon may be placed on the tile, provided it is on the placing player's side.
*Blocks the flood* means the tile stops the escape test in rule 4.

2.4 Only walls block the flood. A cannon standing in a gap does not close that gap, and neither a shoreline, the edge
of the grid nor the castle itself replaces a wall.

## 3. Structures

3.1 A castle occupies a contiguous block of tiles. **Default** footprint: 2 × 2.

3.2 Castles are placed by the layout, never by players. Each castle belongs to one side permanently. It is **unclaimed**
unless that side's player has sealed it, and the rival can never own it.

3.3 A cannon occupies a contiguous block of tiles. **Default** footprint: 2 × 2.

3.4 A cannon is destroyed after a number of hits. **Default**: 2. Damage persists between rounds and is not repaired.

3.5 **Default** castle count: 3 per side.

## 4. Sealing

The single most important rule in the game. It decides ownership, income and defeat.

4.1 A tile is **open** if the flood in rule 4.2 reaches it, and **enclosed** otherwise.

4.2 The flood starts from everything outside the grid and from every `Water` tile. It spreads across all tiles that do
not block it.

4.3 The flood spreads in all eight directions, including diagonally. Two walls touching only at a corner therefore do
**not** close a gap. A closed ring needs walls that touch side to side.

4.4 A castle is **sealed** if every tile of its footprint is enclosed. It then belongs to the player on whose side it
stands.

4.5 **Territory** is a connected area of enclosed tiles, other than walls, that contains at least one castle. It belongs
to the player on whose side it lies. Areas are connected in the same eight directions as the flood. An enclosed area
without a castle is not territory.

4.6 The size of a player's territory is the number of tiles in it. Walls are not counted.

4.7 Ownership is decided only at the `SCORE` step. A wall destroyed during `BOMBARD` does not cost a player their castle
if the gap is closed again before then.

4.8 During `REBUILD`, territory is recalculated after every placement and shown immediately, so players see at once
whether a ring is closed. This display does not decide ownership.

## 5. Phase: Claim

5.1 Runs once, at the start of a match only.

5.2 **Default** duration: 15 seconds.

5.3 Each player moves a selection cursor over the castles on their own side and confirms one.

5.4 On confirmation, a closed ring of `Wall` tiles is generated around the chosen castle. **Default**: 2 free tiles
between the castle and the ring on every side, which gives an 8 × 8 ring around a 2 × 2 castle. The layout guarantees
that the ring always fits (rule 1.7), so it never has gaps.

5.5 The phase ends when both players have confirmed or the timer expires. A player who has not confirmed is assigned the
default castle of their side.

5.6 Sealing and territory are calculated, and the match proceeds directly to `ARM`. Every subsequent round begins at
`ARM`.

## 6. Phase: Arm

6.1 **Default** duration: 8 seconds. The phase ends early once neither player can place another cannon, because the
allowance is used up or no legal position is left.

6.2 In round one, each player receives a fixed cannon allowance. **Default**: 3.

6.3 In every later round, the allowance equals the number of castles the player held at the previous `SCORE` step.
**Default** cap: 3 cannons per round.

6.4 A cannon may be placed only if every tile of its footprint is buildable and lies in the player's own territory.

6.5 An attempted placement that fails 6.4 is rejected. It does not consume the allowance, and the player may try again.

6.6 Unplaced allowance is forfeited at the end of the phase. It does not accumulate.

6.7 Cannons placed in previous rounds persist. The allowance is additional cannons, not a replacement.

6.8 A cannon is **active** if its whole footprint lies in its owner's territory, and **idle** otherwise. This is
determined at the `SCORE` step and stays fixed through the next `BOMBARD`. Newly placed cannons are active. An idle
cannon stays on the map, cannot fire, can still be hit, and becomes active again when it is enclosed at a later `SCORE`.

## 7. Phase: Bombard

7.1 **Default** duration: 12 seconds.

7.2 Each player controls a crosshair that moves at a constant speed while a direction key is held. **Default** speed:
14 tiles per second. Diagonal movement is normalised so it is not faster than orthogonal movement.

7.3 The crosshair may be moved anywhere on the grid, including over the river and over the player's own side.

7.4 Each active cannon may have one shell in flight. It can fire again as soon as that shell has landed, for as long as
the phase lasts. The player does not choose which cannon fires; the game uses any one that is ready.

7.5 A fired shell records its target tile and lands after a flight time. **Default** flight time: 1.5 seconds. The
target does not change after firing.

7.6 **Default** minimum interval between two shots by the same player: 0.2 seconds. It must stay well below the flight
time, otherwise additional cannons would not increase firepower.

7.7 A shell affects exactly the tile it lands on:

| State before | Effect |
| --- | --- |
| `Wall` | Becomes `Ground` |
| `Cannon` | The cannon takes one hit. When destroyed, its whole footprint becomes `Ground` |
| `Ground` | None |
| `Castle` | None — castles are indestructible |
| `Water` | None |

7.8 A destroyed wall leaves normal ground, which can be built on in the following `REBUILD`.

7.9 A destroyed cannon stops firing immediately. A shell it already has in flight still lands.

7.10 Firing stops when the timer expires. Shells still in flight land before `REBUILD` begins.

7.11 Friendly fire is always allowed. Shells hit the player's own walls and cannons exactly as they hit the rival's.
Clearing a badly placed section of one's own wall to rebuild it properly is an intended tactic.

7.12 For each player, the game counts the **rival wall tiles destroyed** by that player's shells over the whole match.
Walls destroyed by their owner are not counted.

## 8. Phase: Rebuild

8.1 **Default** duration: 20 seconds.

8.2 Each player has an independent piece queue. **Default** visible queue: the active piece plus 1 preview.

8.3 Pieces are polyominoes drawn from a fixed set with a fixed weighting, using a bag shuffle so the distribution is
fair over time rather than purely random.

8.4 **Default** piece set: single tile, domino, straight tromino, L-tromino, square tetromino, S/Z-tetromino,
L-tetromino, T-tetromino.

8.5 The active piece is moved one tile at a time and rotated in 90° steps around its own origin. Rotation that would
push the piece outside the grid is rejected rather than kicked.

8.6 A placement is legal only if *every* tile of the piece is inside the grid, buildable (rule 2.2) and on the placing
player's own side. There is no partial placement.

8.7 On legal placement, all covered tiles become `Wall`, and the next piece is drawn immediately.

8.8 An illegal placement attempt is rejected without consuming the piece.

8.9 A player may not skip a piece. Getting a piece that does not fit where it is needed is part of the game.

8.10 Unplaced pieces are discarded at the end of the phase.

## 9. Phase: Score

9.1 Runs automatically with no player input and no timer.

9.2 Order of operations, which matters:

1. Remove loose walls (rule 9.4).
2. Recalculate the flood for the whole grid (rules 4.1 to 4.3).
3. Determine sealed castles and territory (rules 4.4 to 4.6).
4. Set every cannon to active or idle (rule 6.8).
5. Evaluate the end conditions for the current round (rule 10). If the match has ended, stop here.
6. Set each player's cannon allowance for the next `ARM` phase from their sealed castle count.
7. Increment the round counter.

9.3 The round counter starts at 1.

9.4 A wall tile with fewer than two orthogonally adjacent wall tiles is **loose** and becomes `Ground`. All loose tiles
are determined first and then removed together, in a single pass per `SCORE` step. Tiles that only become loose through
this removal stay until the next one. Example: a free-standing line of four loses both end tiles in the first round and
the remaining two in the next.

9.5 Removing loose walls never opens a closed ring, because every tile of a ring touches at least two others. Loose
walls do not count as destroyed for rule 7.12.

## 10. End conditions

10.1 A player with zero sealed castles at the end of a `SCORE` step loses. Any sealed castle keeps a player in the
match; it does not have to be the one chosen in `CLAIM`.

10.2 If both players reach zero in the same `SCORE` step, the match is a draw.

10.3 **Default** round limit: 10. If both players are still alive after the `SCORE` step of that round, the match ends
and is decided by, in order:

1. Number of sealed castles.
2. Rival wall tiles destroyed (rule 7.12).
3. Size of territory (rule 4.6).

10.4 If all three tiebreakers are equal, the match is a draw.

10.5 There is no sudden death and no overtime.

## 11. Timing and input

11.1 All phase timers are shared and run in real time while the match is not paused. Both players see the same
countdown.

11.2 Simulation must be frame-rate independent. A player on a 144 Hz display must not have a faster crosshair than a
player on 60 Hz.

11.3 Input is polled from held-key state, not from key-repeat events, so movement is smooth and both players can hold
keys simultaneously without one starving the other.

11.4 Pausing freezes the phase timer, all shells in flight and both crosshairs. Either player may pause; either player
may resume. The board is hidden while the match is paused, so that a pause cannot be used for planning.

11.5 Losing window focus pauses the match automatically.

## 12. Open questions

Points the design does not yet settle. The first needs a decision during implementation planning; the others need real
matches.

- How do cursors and pieces move while a key is held: how long until the first repeat, and how fast after that? Confirm
  and rotate should react once per key press.
- Do attack and defence balance? The defaults for flight time, phase length, cannon allowance and cannon hits are
  estimates.
- Is a 10-round limit the right match length?
- Should wall pieces become larger or more awkward in later rounds, to keep long matches from settling into a stalemate?
