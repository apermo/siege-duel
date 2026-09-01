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

1.4 The grid is bounded. Tiles outside the grid are treated as `Water` for every rule below, including sealing.

1.5 The grid is divided into three vertical bands: player 1's home ground, the divide, player 2's home ground.
**Default** divide width: 6 columns, centred.

## 2. Tile states

2.1 Every tile holds exactly one state: `Ground`, `Wall`, `Castle`, `Cannon`, `Crater` or `Water`.

2.2 Two independent properties are derived from tile state:

| State | Buildable | Sealing |
| --- | --- | --- |
| `Ground` | yes | no |
| `Wall` | no | yes |
| `Castle` | no | yes |
| `Cannon` | no | no |
| `Crater` | no | no |
| `Water` | no | yes |

2.3 *Buildable* means a wall piece or a cannon may be placed on the tile. *Sealing* means the tile stops the escape
test in rule 4.

2.4 A `Cannon` tile is not sealing. A cannon standing in a gap does not close that gap.

2.5 A `Castle` is sealing, which means a castle can form part of its own perimeter where it touches the wall ring. It
still has to be enclosed to count — see rule 4.4.

## 3. Structures

3.1 A castle occupies a contiguous block of tiles. **Default** footprint: 2 × 2.

3.2 Castles are placed by the map generator, never by players. Players gain and lose castles only by sealing and
failing to seal them.

3.3 A cannon occupies exactly 1 tile.

3.4 **Default** castle layout: 3 castles on each home half, 2 neutral castles adjacent to the divide.

## 4. Sealing

The single most important rule in the game. It decides ownership, income and defeat.

4.1 A tile is **reachable** if a path of orthogonally adjacent (4-connected) non-sealing tiles connects it to any tile
outside the grid.

4.2 Reachability is computed by flooding inward from outside the grid boundary across non-sealing tiles only.

4.3 Connectivity is 4-connected, never 8-connected. This is deliberate and load-bearing: two walls touching only at a
corner *do* seal, because the flood cannot move diagonally. Players rely on this when closing a breach in the last
second of `REBUILD`.

4.4 A castle is **sealed** if none of the tiles orthogonally adjacent to its footprint are reachable. A castle whose
own tiles are the only barrier is not sealed — the ring must be closed around it.

4.5 A sealed castle belongs to the player whose walls seal it. Ownership of a wall tile is recorded when the tile is
placed and does not change.

4.6 If a sealed region's wall tiles belong to both players, the castles inside it are owned by the player who
contributed more wall tiles to that region's boundary. On an exact tie, the castle is owned by neither player for that
round.

4.7 Sealing is evaluated only at the `SCORE` step. Walls destroyed mid-`BOMBARD` do not cost a player their castle
until the round is scored, and gaps opened and re-closed within one round have no effect.

4.8 The divide and the grid boundary are sealing, so a perimeter may legitimately run along a shoreline instead of
being a closed ring of walls.

## 5. Phase: Claim

5.1 Runs once, at the start of a match only.

5.2 **Default** duration: 15 seconds.

5.3 Each player moves a selection cursor over the castles on their own home half and confirms one. Neutral castles
cannot be claimed in this phase.

5.4 On confirmation, a ring of `Wall` tiles is generated around the chosen castle, owned by that player. **Default**
ring offset: 2 tiles from the castle footprint. Tiles that would fall on non-buildable terrain are skipped, which can
leave a starter position with a gap; this is intended.

5.5 The phase ends when both players have confirmed or the timer expires. A player who has not confirmed is assigned
the unclaimed castle on their half closest to the outer map edge.

5.6 The match then proceeds directly to `ARM`. Every subsequent round begins at `ARM`.

## 6. Phase: Arm

6.1 **Default** duration: 8 seconds.

6.2 At phase start, each player receives a cannon allowance equal to the number of castles they held at the previous
`SCORE` step, or 1 in round one.

6.3 **Default** allowance cap: 3 cannons per round.

6.4 A cannon may be placed on a tile that is buildable (rule 2.2) *and* not reachable (rule 4.1). In practice: on free
ground inside a sealed area.

6.5 An attempted placement that fails 6.4 is rejected. It does not consume the allowance, and the player may try
again.

6.6 Unplaced allowance is forfeited at the end of the phase. It does not accumulate.

6.7 Cannons placed in previous rounds persist. The allowance is additional cannons, not a replacement.

## 7. Phase: Bombard

7.1 **Default** duration: 18 seconds.

7.2 Each player controls a crosshair that moves at a constant speed while a direction key is held. **Default** speed:
14 tiles per second. Diagonal movement is normalised so it is not faster than orthogonal movement.

7.3 The crosshair may be moved anywhere on the grid, including over the divide and over the player's own territory.

7.4 A player may fire once per standing cannon per phase. Shots are drawn from a shared pool, not assigned to
individual cannons; the player does not choose which cannon fires.

7.5 **Default** cooldown between shots: 0.35 seconds. This prevents dumping the entire pool onto one tile.

7.6 A fired shell records its target tile and lands after a flight time. **Default** flight time: 0.7 seconds. The
target does not change after firing.

7.7 On impact the shell affects the target tile and its four orthogonal neighbours (a plus shape). **Default** blast
shape; tunable.

7.8 Effect per affected tile, by state before impact:

| State before | State after |
| --- | --- |
| `Wall` | `Crater` |
| `Cannon` | `Crater` |
| `Ground` | `Crater` |
| `Crater` | `Crater` (no change) |
| `Castle` | unchanged — castles are indestructible |
| `Water` | unchanged |

7.9 Castles cannot be destroyed. A player loses a castle only by failing to seal it.

7.10 A destroyed cannon is removed immediately. Any shots still in its owner's pool are reduced accordingly, and shells
already in flight still land.

7.11 There is no friendly-fire protection. A player may crater their own ground, and doing so is sometimes correct to
deny a neutral castle to the opponent.

## 8. Phase: Rebuild

8.1 **Default** duration: 20 seconds.

8.2 Each player has an independent piece queue. **Default** visible queue: the active piece plus 1 preview.

8.3 Pieces are polyominoes drawn from a fixed set with a fixed weighting, using a bag shuffle so the distribution is
fair over time rather than purely random.

8.4 **Default** piece set: single tile, domino, straight tromino, L-tromino, square tetromino, S/Z-tetromino,
L-tetromino, T-tetromino.

8.5 The active piece is moved one tile at a time and rotated in 90° steps around its own origin. Rotation that would
push the piece outside the grid is rejected rather than kicked.

8.6 A placement is legal only if *every* tile of the piece is buildable (rule 2.2) and inside the grid. There is no
partial placement.

8.7 On legal placement, all covered tiles become `Wall` owned by the placing player, and the next piece is drawn
immediately.

8.8 An illegal placement attempt is rejected without consuming the piece.

8.9 A player may not skip a piece. Getting a piece that does not fit where it is needed is part of the game.

8.10 Unplaced pieces are discarded at the end of the phase.

## 9. Phase: Score

9.1 Runs automatically with no player input and no timer.

9.2 Order of operations, which matters:

1. Recompute reachability for the whole grid (rule 4).
2. Determine the set of sealed castles and their owners (rules 4.4 to 4.6).
3. Remove cannons that are no longer inside any sealed region — they are captured and lost, not destroyed.
4. Set each player's cannon allowance for the next `ARM` phase from their sealed castle count.
5. Convert every `Crater` tile back to `Ground`.
6. Evaluate the end conditions (rule 10).
7. Increment the round counter.

9.3 Craters last exactly one round. A crater created during `BOMBARD` blocks the immediately following `REBUILD` and
is cleared before the next round's `ARM`.

## 10. End conditions

10.1 A player with zero sealed castles at the end of a `SCORE` step loses.

10.2 If both players reach zero in the same `SCORE` step, the match is a draw.

10.3 **Default** round limit: 10. If both players are still alive after the limit, the match ends and is decided by, in
order:

1. Number of sealed castles.
2. Total number of tiles inside sealed regions.
3. Number of standing cannons.

10.4 If all three tiebreakers are equal, the match is a draw.

10.5 There is no sudden death and no overtime.

## 11. Timing and input

11.1 All phase timers are wall-clock and shared. Both players see the same countdown.

11.2 Simulation must be frame-rate independent. A player on a 144 Hz display must not have a faster crosshair than a
player on 60 Hz.

11.3 Input is polled from held-key state, not from key-repeat events, so movement is smooth and both players can hold
keys simultaneously without one starving the other.

11.4 Pausing freezes the phase timer, all shells in flight and both crosshairs. Either player may pause; either player
may resume.

11.5 Losing window focus pauses the match automatically.

## 12. Open questions

Points the design does not yet settle. Each needs a decision before or during implementation planning.

- Should a player be able to place a cannon on a tile inside a region sealed by the *opponent's* walls, if they somehow
  reach it? Current reading of 6.4 says yes, which is probably wrong.
- Should the starter ring in 5.4 be guaranteed sealed, or is an imperfect ring the intended first puzzle?
- Rule 4.6 (contested regions) is the least tested rule in the set and may need to be replaced by a simpler "the player
  who owns the castle-adjacent wall tiles wins" heuristic.
- Is a 10-round limit long enough for the neutral castles to matter, or does the match end before expansion pays off?
