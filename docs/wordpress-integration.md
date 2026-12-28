# WordPress Integration

How Siege Duel reaches a page. This document defines the *surface* the plugin exposes and the constraints any
implementation has to satisfy. Module layout, state representation and render strategy are covered in
[architecture.md](architecture.md).

## Delivery surface

The game is embedded through a **block**. There is no shortcode, and none will be added.

- Block name: `siege-duel/game`.
- Category: `widgets` (or `embed`; to be confirmed when the block is built).
- The block renders a container element on the front end. The game itself is driven entirely by client-side JavaScript
  inside that container.
- Block attributes cover presentation and balance overrides only — grid size, round limit, phase durations.

Editor behaviour: the block shows a static placeholder in the editor rather than a running game. An editor that starts
capturing arrow keys and `Space` for a game is an editor that has stopped working.

## Runtime boundary

Playing is a purely client-side affair. The server is involved only once a match is over.

- No REST requests, admin-ajax calls or page reloads happen during a match.
- No in-progress match state ever reaches the server.
- After a match, the players may submit its result to the score API. That API, its storage and its security model are
  defined in [score-api.md](score-api.md).
- The game stays fully playable when the score API is disabled or unreachable.
- `localStorage` holds per-browser conveniences such as the last chosen key mapping. It must be optional, wrapped so
  that a browser blocking site data still runs the game, and never treated as authoritative.

The game itself does not depend on WordPress. The block is one host for it; a standalone page is another. See
[architecture.md](architecture.md).

## Assets

- Scripts and styles are enqueued only when the block is actually present on the page.
- No external CDN, font or analytics request at runtime. Everything ships with the plugin.
- All game art and audio are original work created for this project. See [legal.md](legal.md).

## Internationalisation

- Text domain: `siege-duel`.
- Every player-facing string is translatable, including in-canvas UI text such as phase names and the countdown label.
  JavaScript strings go through `@wordpress/i18n`, with the script's translations registered so they are actually
  loaded.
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

- The plugin sets no cookies.
- Personal data is collected only through the optional score API — see the privacy section of
  [score-api.md](score-api.md).
- No third-party requests are made from the front end.
- `uninstall.php` removes every option and table the plugin creates.

## Security notes

The score API has its own security model in [score-api.md](score-api.md). For everything else:

- Block attributes are author-supplied and must be sanitised and bounds-checked on render. A grid of 100000 columns is
  an author mistake, not an attack, and should still fail safely.
- Any value that reaches the DOM is escaped at output.
- Nothing in the game loop reaches the server. Submitted results do, and are treated as untrusted input.

## Open questions

To be resolved during implementation planning:

- Whether the block should offer a fullscreen presentation mode, and what that does to focus management.
- Minimum WordPress version. The template baseline is 6.4; block API requirements may push this up.
