# Siege Duel

[![PHP CI](https://github.com/apermo/siege-duel/actions/workflows/ci.yml/badge.svg)](https://github.com/apermo/siege-duel/actions/workflows/ci.yml)
[![License: GPL v2+](https://img.shields.io/badge/License-GPLv2+-blue.svg)](LICENSE)

A local 1v1 arcade game for WordPress. Two players share one keyboard and one map: claim a castle, arm it with cannons,
shell your rival's fortifications, then race a twenty-second timer to rebuild your walls from falling polyomino pieces.
Firepower comes from territory, so the only way to shoot more is to build better.

Player 1 plays on `W` `A` `S` `D`, player 2 on the arrow keys. Both play at the same time, in every phase.

> **An independent fan project.** Siege Duel is an original, non-commercial homage to the build-and-bombard castle-siege
> games of the early 1990s. It is **not affiliated with, endorsed by or derived from** any commercial game, and contains
> no code, art, audio or data from one. Game titles mentioned in the documentation belong to their respective owners.
> See [docs/legal.md](docs/legal.md).

## Status

**Prototype stage.** The game can be played as a standalone page. It is not embedded in WordPress yet, and the score
server does not exist: results are prepared for sending but go nowhere. See [docs/roadmap.md](docs/roadmap.md).

### Play the prototype

```bash
npm install
npm run build
```

Then open `frontend/index.html` in a browser. No web server is needed.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/game-design.md](docs/game-design.md) | Design pillars, the four-phase loop, map, tiles, controls, scope |
| [docs/game-rules.md](docs/game-rules.md) | Normative rule set with defaults — the testable reference |
| [docs/architecture.md](docs/architecture.md) | Module boundaries, simulation, replaceable renderer, skins |
| [docs/score-api.md](docs/score-api.md) | Optional score collection: REST API, storage, abuse, privacy |
| [docs/wordpress-integration.md](docs/wordpress-integration.md) | Block surface, runtime boundary, i18n, a11y |
| [docs/legal.md](docs/legal.md) | Fan-project statement, heritage, asset policy, contribution rules |
| [docs/roadmap.md](docs/roadmap.md) | Milestones from documentation to first release |
| [docs/traduttore-registry.md](docs/traduttore-registry.md) | Optional self-hosted translation delivery |

## Requirements

- PHP 8.2+
- WordPress 6.4+
- Composer
- Node.js 22.22.2+, 24.15+ or 26+ and npm (activates the husky hooks, runs Playwright)
- [DDEV](https://ddev.readthedocs.io/) (for local development)

## Development

```bash
composer install
npm install               # Activates husky hooks + installs Playwright
composer cs               # Run PHPCS
composer cs:fix           # Fix PHPCS violations
composer analyse          # Run PHPStan
composer test             # Run all tests
composer test:unit        # Run unit tests only
composer test:integration # Run integration tests only
npm run build             # Build the frontend
npm start                 # Rebuild the frontend on every change
npm run lint:js           # Lint the frontend
npm run test:js           # Run the frontend unit tests in watch mode (add -- --run for a single run)
npm run test:frontend     # Play the built frontend in a browser
npm run test:e2e          # Run Playwright E2E tests (incl. WCAG 2.1 AA a11y checks)
```

### Local WordPress environment

```bash
ddev start && ddev orchestrate
```

Uses [ddev-orchestrate](https://github.com/apermo/ddev-orchestrate) to download WordPress, create `wp-config.php`,
install it, and activate the plugin.

### Git hooks

The pre-commit hook (PHPCS + PHPStan) and the `commit-msg` hook (conventional commits, 50-character subject cap) are
managed by [husky](https://typicode.github.io/husky/) and activate automatically after `npm install`.

## Contributing

Contribute **original work only**. Assets, audio, code or data extracted from or traced over a commercial game will be
rejected, including as placeholders. The full policy is in [docs/legal.md](docs/legal.md).

## Template sync

This project is derived from [apermo/template-wordpress](https://github.com/apermo/template-wordpress). To pull
upstream template changes:

```bash
git remote add template https://github.com/apermo/template-wordpress.git
git fetch template
git checkout -b chore/sync-template
git merge template/main --allow-unrelated-histories
```

## License

[GPL-2.0-or-later](LICENSE)
