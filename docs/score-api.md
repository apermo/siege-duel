# Score API

How finished matches are collected and served. The WordPress plugin is the backend; the game is one client of it, and a
standalone frontend on another domain can be another.

Nothing described here exists yet. It is built in M5 — see [roadmap.md](roadmap.md).

## Principles

- **The game never depends on the API.** Without a backend, or with one that is unreachable, a match plays normally and
  only the submission is unavailable.
- **One request after the match, none during it.** Results are submitted once a match has ended and the players agree.
- **Results are unverified.** The game runs in a browser, so a client can submit anything. The API limits abuse; it does
  not prove that a match took place, and the interface must not claim otherwise.
- **Collection is opt-in for the site.** A site owner has to enable it before the API accepts submissions.

## What is stored

The game awards no points (see [game-design.md](game-design.md)), so the API stores the **raw result** and derives
rankings from it. Ranking rules can then change without losing data.

| Field | Notes |
| --- | --- |
| Match ID | UUID created by the client; makes a repeated submission harmless |
| Player names | One display name per player, freely chosen, not tied to an account |
| Outcome | Player 1, player 2 or draw |
| End reason | Elimination or round limit |
| Rounds played | |
| Per player | Sealed castles, sealed tiles, standing cannons — the tiebreakers in rule 10.3 |
| Balance settings | The configuration the match was played with |
| Ruleset version | Identifies the rules and defaults in force |
| Submission time | Set by the server |

Results live in a **custom database table**, because rankings need sorted and filtered queries over several columns.
Post types and options are not used for results.

Only matches played with the default balance settings are ranked, and only against the same ruleset version. Other
results are not comparable.

## Endpoints

The namespace is versioned from the start. Breaking changes require a new version.

| Request | Access | Purpose |
| --- | --- | --- |
| `POST /siege-duel/v1/scores` | public | Submits one finished match |
| `GET /siege-duel/v1/scores` | public | Lists visible results, paginated |

Moderation happens in the WordPress admin and requires a capability. Public responses contain only what a leaderboard
displays, never data used for abuse prevention.

## Access from other domains

- Submission is **anonymous**. WordPress cookies and nonces do not suit a frontend on another domain, and any key
  shipped in browser code is public.
- The site owner maintains a list of **allowed origins**. The site itself is always allowed.
- The origin list controls which websites can use the API from a browser. It is not authentication: a script outside a
  browser can send any origin it likes.
- These endpoints never rely on a logged-in user, so cross-origin requests are handled without credentials.

## Validation and abuse

- Every field is validated against a strict schema. Unknown fields, impossible values and contradictory results are
  rejected, for example a draw by elimination in which one player still holds a castle.
- Names have a length limit, are stored as plain text and are escaped on output.
- Submissions are rate limited per client.
- An administrator can hide and delete results.

Verifying a match by replaying its seed and commands on the server is **not planned**. It would need a JavaScript
runtime next to WordPress or a second implementation of the rules in PHP.

## Privacy

Display names can be personal data, and so can IP addresses used for rate limiting.

- Players are told what is submitted and published before they confirm. Submission is never automatic.
- IP addresses are not stored with results. Rate limiting uses a short-lived, keyed hash.
- Results have a configurable retention period and can be deleted individually.
- The plugin supplies suggested text for the site's privacy policy.
- Uninstalling removes the table and all related options.

## Open questions

- The ranking itself: what a leaderboard for a local two-player game should reward.
- Default retention period and rate limits.
- Whether results appear immediately or only after approval.
- How a player without an account can prove that a result is theirs when requesting deletion.
