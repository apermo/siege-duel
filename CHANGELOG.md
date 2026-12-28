# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial project setup, scaffolded from `apermo/template-wordpress`
- Game design document covering pillars, the four-phase loop, map, tiles and controls
- Normative rules reference with default balance values and open questions
- WordPress integration document covering the block surface, runtime boundary, i18n and accessibility
- Architecture document covering module boundaries, the replaceable renderer and the basis for later skins
- Score API document covering the optional REST backend for finished matches and standalone frontends
- Provisional competitive and cooperative leaderboards for submitted matches
- Playable frontend prototype as a standalone page, with a score client prepared for a later server
- Legal notice, heritage statement and original-assets-only contribution policy
- Roadmap from documentation to a first release

### Changed

- Reworked the rules after a design review: river layouts with rotational symmetry, building on one's own side only,
  corrected sealing, repeated cannon fire with single-tile hits, larger cannons, crumbling loose walls and new
  tiebreakers
- Raised the minimum PHP version to 8.2, matching the versions covered by CI
- Trimmed the Traduttore Registry guide to the plugin variant and corrected its namespace example
- Excluded `docs/`, `codecov.yml` and `package-lock.json` from the distributable archive
- Restored `.wp-env.json` for plugin mode; the E2E workflow requires it in both modes
