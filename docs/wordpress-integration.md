# WordPress Integration

How Siege Duel reaches a page. This document defines the *surface* the plugin exposes and the constraints any
implementation has to satisfy. It deliberately stops short of architecture — module layout, state representation and
render strategy are decided in the implementation planning step, not here.

## Delivery surface

The game is embedded through a **block**. There is no shortcode, and none will be added.

- Block name: `siege-duel/game`.
- Category: `widgets` (or `embed`; to be confirmed when the block is built).
- The block renders a container element on the front end. The game itself is driven entirely by client-side JavaScript
  inside that container.
- Block attributes cover presentation and balance overrides only — grid size, round limit, phase durations. Nothing
  about a match is stored server-side.

Editor behaviour: the block shows a static placeholder in the editor rather than a running game. An editor that starts
capturing arrow keys and `Space` for a game is an editor that has stopped working.

## Runtime boundary

A match is a purely client-side affair.

- No REST requests, admin-ajax calls or page reloads happen during a match.
- No match state is written to the database. There is no post type, no option and no user meta for game state.
- The only persistence in scope is `localStorage` for per-browser conveniences such as the last chosen key mapping or a
  local best-round count. It must be optional, wrapped so that a browser blocking site data still runs the game, and
  never treated as authoritative.

This boundary is what keeps the plugin cheap to host and free of the security surface a score-submission endpoint would
carry. If a shared leaderboard is ever wanted, it is a separate feature with its own design: authenticated writes,
nonces, capability checks, rate limiting and a server-side validation story for scores that a client can trivially
fabricate.

## Assets

- Scripts and styles are enqueued only when the block is actually present on the page.
- No external CDN, font or analytics request at runtime. Everything ships with the plugin.
- All game art and audio are original work created for this project. See [legal.md](legal.md).

## Internationalisation

- Text domain: `siege-duel`.
- Every player-facing string is translatable, including in-canvas UI text such as phase names and the countdown label.
  JavaScript strings go through `wp.i18n`, with the script's translations registered so they are actually loaded.
- Numbers, timers and any score display must be formatted for the active locale rather than hard-coded to English
  conventions.
- Optional self-hosted translation delivery is available through the template's Traduttore scaffold; see
  [traduttore-registry.md](traduttore-registry.md).

## Accessibility

CI runs axe-core against pages containing the block (WCAG 2.1 AA). A canvas cannot be audited by axe, so the burden is
on the surrounding markup and on design choices inside the canvas that no automated tool will catch.

Requirements:

- The game container has an accessible name and a text description of what it is, so the block is not an unlabelled
  black box in the accessibility tree.
- Phase changes and match results are announced through a polite live region. A player who cannot read the canvas still
  learns that the phase changed and who won.
- **Player identity is never conveyed by colour alone.** Territory, walls and crosshairs must differ in pattern or
  shape as well as hue, and the palette has to survive the common forms of colour vision deficiency.
- Text rendered inside the canvas meets the same contrast ratios as text in the DOM. Being drawn rather than marked up
  does not exempt it.
- `prefers-reduced-motion` is respected: screen shake, particle effects and non-essential animation are suppressed.
  Phase timing is gameplay and stays as it is.
- The game never traps keyboard focus. Tabbing away releases the keyboard and pauses the match (rule 11.5 in
  [game-rules.md](game-rules.md)).
- Key mappings are remappable. The default scheme assumes two hands on one keyboard, which is not universally usable.

The game is keyboard-driven by nature, which removes an entire class of accessibility problems. It does not make the
game accessible to a player who cannot see it, and the documentation should not claim otherwise.

## Privacy and compliance

- The plugin sets no cookies and collects no personal data.
- No third-party requests are made from the front end.
- `uninstall.php` removes any option the plugin creates. As long as the runtime boundary above holds, there is very
  little to remove.

## Security notes

Small surface, but not zero:

- Block attributes are author-supplied and must be sanitised and bounds-checked on render. A grid of 100000 columns is
  an author mistake, not an attack, and should still fail safely.
- Any value that reaches the DOM is escaped at output.
- Nothing in the game loop trusts client input, because nothing in the game loop reaches the server.

## Open questions

To be resolved during implementation planning:

- Canvas versus DOM rendering, and whether the grid warrants WebGL. A 48 × 32 grid almost certainly does not.
- Whether balance tunables belong in block attributes, a settings page, or both — and whether a settings page is worth
  its own maintenance cost.
- Whether the block should offer a fullscreen presentation mode, and what that does to focus management.
- Build tooling: `@wordpress/scripts` versus a hand-rolled build. The template ships neither today.
- Minimum WordPress version. The template baseline is 6.4; block API requirements may push this up.
