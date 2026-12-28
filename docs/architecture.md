# Architecture

How the game is built internally. [game-rules.md](game-rules.md) defines what the game does and
[wordpress-integration.md](wordpress-integration.md) defines the surface it exposes to a page; this document defines
the structure between the two.

These are decisions for an implementation that does not exist yet. Names in code style describe intended contracts and
may be refined when the code is written. The dependency rules may not be changed without revisiting this document.

## Goals

1. **The rules are testable without a browser.** Every rule in [game-rules.md](game-rules.md) can be exercised headless.
2. **The frontend is replaceable.** A different renderer can be swapped in without touching the rules.
3. **The game is potentially skinnable.** A later iteration can change how it looks and sounds without changing how it
   plays.

All three follow from one constraint: **the simulation does not know how it is displayed.**

## Modules

| Module | Responsibility | May depend on |
| --- | --- | --- |
| Simulation | Rules, match state, phase state machine, phase timers | nothing |
| Renderer | Draws state, plays visual effects | Simulation's public types, theme |
| Audio | Plays sounds in response to events | Simulation's public types, theme |
| Input | Tracks held keys, maps them to player commands | Simulation's public types |
| Shell | Game loop, wiring, pause and focus handling, live region | all of the above |
| Block | Registration, attributes, editor placeholder, mounting | Shell |

The simulation imports no DOM, WordPress, timer or rendering API. Renderer, audio and input never import each other.

The PHP side stays thin: it registers the block, sanitises its attributes and enqueues assets. It contains no rules.

## Simulation

### State

- One plain, serialisable object holds the entire match. No class instances, DOM references or functions.
- The grid is a flat array indexed by `row * columns + column`, holding the tile states from rule 2.1. Ownership is
  stored separately, because it is not a tile state.
- Positions are in grid units, never pixels. Moving objects such as crosshairs and shells may use fractional units.
- State uses game terms only: tile states, owners, phases. It never contains colours, sprite names or display text.
- Randomness comes from a seeded generator whose state is part of the match state. The same seed and commands therefore
  always produce the same match, which makes failures reproducible in tests.

### Interface

The simulation advances one fixed step at a time. Each step takes the current commands and produces new state plus the
events that occurred, roughly:

```text
step(state, commands) -> { state, events }
```

Everything outside the simulation treats state as read-only. Commands are the only way to influence a match.

### Events

Events such as `shotLanded`, `wallDestroyed` and `phaseChanged` report what happened during a step. They drive visual
effects, sound and announcements. They are notifications, not a source of truth: a renderer that misses one still draws
the correct board from the next state.

## Game loop

- The simulation runs on a fixed timestep, and rendering runs on `requestAnimationFrame`. This satisfies rule 11.2.
- Phase timers count simulation steps rather than reading a clock. Pausing stops stepping, which freezes timers, shells
  and crosshairs together as rule 11.4 requires.
- The loop caps how many steps it catches up in one frame. A stall longer than that pauses the match rather than
  fast-forwarding it past the players.

The step rate is chosen during M2.

## Input

Input tracks held keys and converts them, once per step, into commands such as "move crosshair left" (rule 11.3). Key
mappings live here, so remapping keys affects neither the simulation nor the renderer.

## Renderer

A renderer implements a small contract:

| Method | Purpose |
| --- | --- |
| `mount(container, theme)` | Creates its surface inside the given element |
| `render(state, events)` | Draws the current state and starts effects for new events |
| `resize(width, height)` | Adapts to the available space |
| `destroy()` | Removes everything it created |

The first implementation uses **Canvas 2D**. WebGL is not warranted for a 48 × 32 grid, and the contract keeps that
decision reversible.

A renderer keeps only presentation state, such as the progress of an animation. It never decides an outcome.

### Accessibility stays outside the renderer

The container's accessible name and description, live-region announcements, focus handling and pausing belong to the
shell. Replacing the renderer therefore cannot silently remove them. The renderer remains responsible for what only it
can provide: contrast, non-colour player differentiation and respecting `prefers-reduced-motion`.

## Theme and skins

From the first renderer onwards, every visual and audible value comes from **one theme object**: palette, patterns,
sprites, sounds and fonts. Nothing is hard-coded in drawing code.

A skin is a different theme object. The following rules apply to any future skin:

- A skin is **data, not code**. A different way of drawing is a different renderer, not a skin.
- A skin cannot change timing, grid dimensions, hit areas or any other rule.
- Players must remain distinguishable by pattern or shape as well as colour, and contrast requirements still apply.
- Assets are original work, as required by [legal.md](legal.md).
- Player-facing text is not part of a skin. It stays translatable through `wp.i18n`.

## Tooling and tests

- **Build:** `@wordpress/scripts`, the standard toolchain for blocks.
- **JavaScript unit tests:** Jest through `@wordpress/scripts`, avoiding a second toolchain.
- **Simulation tests** run headless and make up the bulk of the suite.
- **Boundary check:** a headless test renderer runs a match through the renderer contract. It keeps the boundary honest
  without the cost of a second real frontend.
- **Playwright** covers what needs a browser: the block renders, the game boots, and the page passes the axe-core audit.

## Configuration

Balance values reach the simulation as a configuration object when a match starts. They come from block attributes. There
is no settings page until a concrete need for site-wide defaults appears.

## Deliberately not built yet

- A skin picker or more than one skin.
- A public API for third-party skins or renderers.
- A second production renderer.

With a single real skin and renderer, any public API would be a guess. The internal boundaries above are enough to add
these later.

## Still open

- Simulation step rate.
- Fullscreen mode and the minimum WordPress version — see
  [wordpress-integration.md](wordpress-integration.md).
- The gameplay questions in [game-rules.md](game-rules.md) §12. Contested regions (rule 4.6) should be settled first,
  because they affect the sealing algorithm.
