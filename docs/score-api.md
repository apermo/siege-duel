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
rankings from it. Ranking rules can then change and be reapplied to every result still stored.

| Field | Notes |
| --- | --- |
| Match ID | UUID created by the client; makes a repeated submission harmless |
| Player names | One display name per player, freely chosen, not tied to an account |
| Outcome | Player 1, player 2 or draw |
| End reason | Elimination or round limit |
| Rounds played | |
| Per player | Sealed castles, rival wall tiles destroyed and size of territory — the tiebreakers in rule 10.3 |
| Layout | Identifies the map layout that was played |
| Balance settings | The configuration the match was played with |
| Ruleset version | Identifies the rules and defaults in force |
| Submission time | Set by the server |
| IP address | Kept for abuse prevention only, cleared on its own schedule — see [Retention](#retention) |
| Status | Pending, approved or trashed; set by the server, never by the client |

Results live in a **custom database table**, because rankings need sorted and filtered queries over several columns.
Post types and options are not used for results.

Only matches played with the default balance settings are ranked, and only against the same ruleset version. Other
results are not comparable. A match that qualifies for no leaderboard is not accepted, and the game does not offer to
submit it.

## Leaderboards

There is no single ranking, because beating the rival quickly and building something together are different
achievements. This is a **provisional set**, to be reviewed once real matches can be played.

| Leaderboard | Style | Qualifies | Ranked by | Tiebreaker |
| --- | --- | --- | --- | --- |
| Blitz | Competitive | Win by elimination | Fewest rounds | Winner's territory |
| Landslide | Competitive | Any win | Lead in sealed castles | Lead in territory |
| Common Ground | Cooperative | Both survive to the round limit | The *lower* of the two territory sizes | Combined territory |
| Under Fire | Cooperative | Both survive to the round limit | The *lower* of the two counts of rival wall tiles destroyed | Combined territory |

- Competitive leaderboards list the winner, cooperative ones list both players as a pair.
- One match can appear on several leaderboards. Players do not choose a mode beforehand, and the rules stay the same.
- Cooperative rankings use the lower value so that both players have to contribute. One strong player cannot carry the
  pair.
- Under Fire rewards pairs who bombard each other heavily and still rebuild in time, so peaceful play is not the only
  cooperative strategy. Walls a player destroys themselves do not count.
- Blitz counts rounds rather than time, because phase durations are fixed and a defeat is only decided at `SCORE`.
- Remaining ties go to the earlier submission.

Working together is the point of the cooperative leaderboards. On the competitive ones, a player can still lose on
purpose; that cannot be detected and is accepted.

## Endpoints

The namespace is versioned from the start. Breaking changes require a new version.

| Request | Access | Purpose |
| --- | --- | --- |
| `POST /siege-duel/v1/scores` | public | Submits one finished match |
| `GET /siege-duel/v1/scores` | public | Lists approved results for one leaderboard, paginated |

Public responses contain only what a leaderboard displays, never data used for abuse prevention.

## Moderation

Moderation follows the model WordPress uses for comments, so site owners already know how it works.

- **Results need approval by default.** A new submission is pending and appears on no leaderboard until it is approved.
- A setting lets the site owner publish results immediately instead. Changing it affects new submissions only.
- The admin lists results by status, with single and bulk actions to approve, unapprove, trash and permanently delete.
  Access requires a capability.
- The response to a submission states whether the result is pending or published, and the game tells the players.

WordPress can also auto-approve commenters it has approved before. That does not carry over, because anonymous players
have no identity that could be recognised.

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
- Submissions are rate limited per IP address. **Default:** 10 per hour, editable by the site owner.

Verifying a match by replaying its seed and commands on the server is **not planned**. It would need a JavaScript
runtime next to WordPress or a second implementation of the rules in PHP.

## Privacy

Display names can be personal data, and so can IP addresses used for rate limiting.

- Players are told what is submitted and published before they confirm. Submission is never automatic.
- IP addresses are visible to moderators only and never appear in API responses.
- Any result can be deleted individually at any time.
- The plugin supplies suggested text for the site's privacy policy.
- Uninstalling removes the table and all related options.

## Retention

Results and IP addresses have **separate** retention settings, so an IP address can be removed without touching the
score. All values are editable by the site owner.

| Data | Default |
| --- | --- |
| Approved result, including names | Kept while it is on at least one leaderboard, then deleted |
| Leaderboard size | 100 entries per leaderboard and ruleset version |
| IP address | Cleared after 7 days; the result stays |
| Pending result | Kept until it is moderated |
| Trashed result | Deleted after 30 days, as WordPress does for comments |

- Names have no expiry of their own. They stay exactly as long as the result they belong to.
- The site owner can choose to keep results that have dropped off every leaderboard.
- The IP address is cleared on schedule whatever the status of the result, including pending ones.
- A scheduled daily task does the cleanup.

Deleting results that drop off is permanent. If a later version adds a leaderboard or changes a ranking, those results
are not available to it.

## Deletion requests

The first version has no self-service deletion and collects no email address. A player contacts the site owner, who
decides on the request and handles it manually in the admin.

Kept for later, and not designed yet:

- An optional email address with a submission, never published, so that a request sent from that address can be matched
  to its results.
- Removing only the personal data, meaning the email address and if necessary the name, while the result itself stays.

## Open questions

- Whether the provisional leaderboards hold up in real matches, in particular whether Common Ground has a practical
  maximum that many pairs reach.
- Whether layouts need separate leaderboards, because the available land can differ between them.
