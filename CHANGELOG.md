# Changelog

All changes to WRAITH FC. Newest first. Older versions are in the git history and on the releases page.

## 1.23.0

### Added

- **Evolution page meta check and action.** New check `evolution_meta`: `public/evolution.html` must have `og:title`, `og:description`, `og:url` for the evolution page, `og:image` and `twitter:card` set to `summary_large_image`. New safe action `fix_evolution_meta` adds missing tags after the page description, fixes wrong values and reports an honest failure when the page is missing or has no `</head>`. On this repo it added all five tags to `public/evolution.html`.
- **Health version and wrangler.toml version spot.** The Worker health check now returns `version` from `env.APP_VERSION`, set in `wrangler.toml` under `[vars]`. The repo agent's `version_sync` check and `sync_version` action now cover `wrangler.toml` as well, so the Worker variable stays in sync with the other spots.
- **Recent form and confidence streak penalty.** New `recentForm(memory, window)` counts wins in the last 10 history outcomes; `memorySummary` and `status` include `recent_form`, and the CLI prints the recent form line. `confidence` now uses the same failure streak penalty as the score (`STREAK_PENALTY`, up to 30%), so shaky kinds show lower confidence before they are blocked.

### Tests

- 114 game unit tests and 83 repo agent tests pass (`npm test` runs both, 197 in total).
- New agent tests cover the evolution page meta check and action, wrong values and honest failures, the `wrangler.toml` version spot, recent form and the confidence streak penalty, and a real cycle that adds the evolution page meta tags.

## 1.22.0

### Added

- **Package metadata check and action.** New check `package_meta`: `package.json` must have `homepage` set to `https://fc-wraith.ezurinho.workers.dev/`, `repository` with `type: "git"` and `url: "git+https://github.com/ezurinho/fc-wraith.git"`, and `bugs.url` set to `https://github.com/ezurinho/fc-wraith/issues`. New safe action `fix_package_meta` adds the fields after `engines` in `package.json`, fixes wrong values and reports an honest failure when `package.json` is missing or not valid JSON. On this repo it added all three fields.
- **Streak penalty in scoring.** `decide` now lowers the score by `STREAK_PENALTY = 0.1` per consecutive failure up to three failures (30%), so a shaky action falls behind clean alternatives before it is blocked. A success clears the streak and the penalty. New `STREAK_PENALTY` export.
- **Worker security headers.** Every Worker response now carries `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin` and `permissions-policy: camera=(), microphone=(), geolocation=()`. Existing headers are kept and WebSocket upgrades pass through untouched. Exports `SECURITY_HEADERS` and `withSecurityHeaders` from `worker/index.js`.

### Tests

- 114 game unit tests and 78 repo agent tests pass (`npm test` runs both, 192 in total).
- New tests cover the package metadata check and action, wrong values and honest failures, the streak penalty and its reset, Worker security headers for health, assets and API routes, and a real cycle that adds the package metadata.

## 1.21.0

### Added

- **Social meta check and action.** New check `social_meta`: `index.html` must have `og:url` set to `https://fc-wraith.ezurinho.workers.dev/`, `og:image` set to `https://fc-wraith.ezurinho.workers.dev/shots/01-menu.jpg` and `twitter:card` set to `summary_large_image`. New safe action `fix_social_meta` adds missing tags after the other social meta tags, fixes wrong values and reports an honest failure when `index.html` is missing or has no `</head>`. On this repo it added `og:url` and `og:image` to `index.html`.
- **Editor and OS ignore rules.** `GITIGNORE_RULES` now also requires `.vscode/`, `.idea/` and `Thumbs.db`. `fix_gitignore` adds them when they are missing. On this repo it added all three to `.gitignore`.
- **Discounted UCB tries.** New `effectiveTries(tries, last, now)` fades the tries used in the `ucb` optimism bonus with the same 7 day half-life as the recency rate. An action that has not been tried in a while gets its optimism back, so the agent revisits quiet actions; the plain score still fades as before.

### Tests

- 111 game unit tests and 74 repo agent tests pass (`npm test` runs both, 185 in total).
- New agent tests cover the social meta check and action, wrong values and honest failures, the extra gitignore rules, discounted UCB tries and a real cycle that adds the social meta tags.

## 1.20.0

### Added

- **Node version check and action.** New check `node_version`: `.nvmrc` must pin Node `24` and `package.json` `engines.node` must be `>=24`. New safe action `fix_node_version` writes `.nvmrc`, adds `engines.node` after `license` in `package.json`, fixes wrong values and reports an honest failure when `package.json` is missing or not valid JSON. On this repo it added `.nvmrc` and `"engines": { "node": ">=24" }` to `package.json`.
- **Flip boost for the recency rate.** `applyLearning` now uses `FLIP_ALPHA = 0.5` instead of `RECENCY_ALPHA = 0.35` when an outcome flips from the last one stored in the trend (`lastOk`), so a win after a loss or a loss after a win moves the recency rate faster. Repeated outcomes keep the normal alpha.

### Tests

- 111 game unit tests and 69 repo agent tests pass (`npm test` runs both, 180 in total).
- New agent tests cover the Node version check and action, honest failures for a missing or invalid `package.json`, the flip boost and a real cycle that pins Node 24.

## 1.19.0

### Added

- **Package license check and action.** New check `package_license`: `package.json` must have `"license": "MIT"`, matching the MIT `LICENSE` file. New safe action `fix_package_license` adds the field when it is missing, replaces a wrong value and reports an honest failure when the `LICENSE` file is not MIT. On this repo it added `"license": "MIT"` to `package.json`.
- **Worker docs check and action.** New check `worker_docs`: `README` must list every route in `WORKER_ROUTES` (`/api/room`, `/ws`, `/ws/quick`, `/api/leaderboard`, `/api/health`) and `worker/index.js` must have each route. New safe action `fix_worker_docs` adds missing routes to the README Deploy paragraph and reports an honest failure when a route is missing from the worker. On this repo it added `/api/health` to the README.
- **UCB1 exploration.** The `ucb` score on every candidate now uses a UCB1 log term: `score + EXPLORE_C * base * sqrt(ln(total tries + 2) / (tries + 1))`. The optimism bonus grows slowly with the total number of outcomes and shrinks as an action gets tried.

### Tests

- 111 game unit tests and 65 repo agent tests pass (`npm test` runs both, 176 in total).
- New agent tests cover the package license check and action, the worker docs check and action, honest failures, the UCB1 log term and real cycles that add a missing package license and README worker route.

## 1.18.0

### Added

- **Editorconfig check and action.** New check `editorconfig`: `.editorconfig` must keep shared editor rules (`root = true`, `charset = utf-8`, `end_of_line = lf`, `indent_style = space`, `indent_size = 2`, `insert_final_newline = true`). New safe action `add_editorconfig` writes `.editorconfig` when it is missing and reports an honest failure when the file exists but is incomplete. On this repo it added the first `.editorconfig`.
- **UCB exploration.** New exported `EXPLORE_C` and a `ucb` field on every candidate in `decide`: the action score plus an optimism bonus (`EXPLORE_C * base / sqrt(tries + 1)`) that shrinks as the action gets tried. When the top action is blocked or shaky, `run_cycle` picks the clean alternative with the highest `ucb`, so an untried action can win over a tried one with a slightly higher plain score.

### Tests

- 111 game unit tests and 59 repo agent tests pass (`npm test` runs both, 170 in total).
- New agent tests cover the editorconfig check and action, the honest failure for an incomplete file, `ucb` scores, UCB exploration selection and a real cycle that adds a missing `.editorconfig`.

## 1.17.0

### Added

- **Gitignore check and action.** New check `gitignore`: `.gitignore` must keep `node_modules/`, `dist/`, `.wrangler/`, `*.log`, `shots/live/`, `.dev.vars`, `.env`, `.agent/memory.archive-*.json` and `.agent/tests-cache.json` out of git. New safe action `fix_gitignore` adds any missing rule. On this repo it added `.dev.vars` and `.env` so local Cloudflare secrets stay out of git.
- **Dist assets check.** New check `dist_assets`: `dist/` must have all required files (index, app, styles, fonts, evolution page, version and checksums), not only a fresh fingerprint. `build_dist` now rebuilds when a required dist file is missing.
- **Time-aware learning.** The recency rate decays over the quiet time between outcomes (7 day half-life) before each new outcome lands, so an old win or loss fades before the next try. Failures older than 7 days no longer stack into a failure streak or a block.

### Tests

- 111 game unit tests and 54 repo agent tests pass (`npm test` runs both, 165 in total).
- New agent tests cover the gitignore check and action, dist assets and the rebuild trigger, time-decayed recency, and stale failures not stacking into a block.

## 1.16.0

### Added

- **License check and action.** New check `license`: the README License section and the `LICENSE` file must both say MIT. New safe action `add_license` writes the MIT license file and repairs the README License section. On this repo it fixed a real gap: the README linked a `LICENSE` file that was missing.
- **Sharper memory.** Old failure streaks expire after 7 days (`STREAK_TTL_MS`), so stale failures no longer force exploration or lower confidence. `status` now shows per-context confidence (`context_confidence`) next to the per-kind confidence, and every candidate in `decide` carries its confidence level.
- **Better choices.** When two actions tie on score, the one with fewer tries goes first, so untried checks get a chance.
- **Faster observation.** Text hashes are cached for the cycle, so shared source files are hashed once instead of twice. The observation now reports the source fingerprint and a check summary (`passed`, `failed`, `total`).

### Tests

- 111 game unit tests and 48 repo agent tests pass (`npm test` runs both, 159 in total).
- New agent tests cover the license check and action, stale streak expiry, per-context confidence, the tries tie-break, candidate confidence, cached text hashes, the observation summary and a real cycle that adds a missing license.

## 1.15.0

### Added

- **Smarter repo agent.** New check `deps_pinned`: every dependency is pinned to an exact version and matches the `package-lock.json` root. New check `menu_line`: the light paper agent strip in `index.html` and the `panelLine` hook in `src/menu.js`. New safe actions: `pin_deps` pins loose specs to the locked version and syncs the lock root, and `fix_menu_line` repairs the menu strip and its hook.
- **Sharper learning.** The learned rate blends the long-run context rate and the recency rate with weight `tries / (tries + 2)`: early outcomes lean on recency, proven actions lean on the long run. Recent trends fade toward 0.5 with a 7 day half-life, so old memory stops pulling the score.
- **Better retries and exploration.** A block that finishes its cooldown becomes a retry probe and is marked `retry` in the cycle report and history. When the top action is shaky, the agent explores the next clean action even if it was tried before. History records whether an action changed files.
- **Cleaner rules.** `CHANGELOG` must be newest first and `add_changelog_entry` moves a misplaced entry to the top. README release notes need at least one bullet. `tidy_memory` also prunes old orphan trends.
- **Faster and richer observation.** File reads are cached for the cycle, so shared files are read from disk once. Observation reports its own duration (`ms`). `status` shows failure streaks and the next retry time.

### Tests

- 111 game unit tests and 41 repo agent tests pass (`npm test` runs both, 152 in total).
- New agent tests cover the adaptive blend, time decay, retry probes, clean exploration, pinned deps, the menu line, changelog order, README bullets, orphan trends, streaks and the read cache.

## 1.14.0

### Added

- **Smarter repo agent.** New checks: `test_script` (the package scripts for tests, build and the agent) and `evolution_page` (the stage card and lead line on `public/evolution.html`). New safe actions: `fix_test_script`, `add_evolution_page` and `tidy_memory` (clears expired blocks and old context stats).
- **Better learning.** Scores now use a learned rate that mixes the Laplace rate, a recency-weighted rate (EWMA) and context-aware stats per check, so the agent reacts faster and remembers where an action worked. A failure streak resets on success.
- **Block cooldown and exploration.** An action that fails twice is blocked for 6 hours (the cooldown doubles on more failures, up to 7 days) and can be tried again after it. When the top action is blocked or shaky, the agent explores the next best action and marks the cycle as explored.
- **Faster observation.** Unit test results are cached in `.agent/tests-cache.json` by a source fingerprint, so a cycle with no source change skips the test run. Every cycle records its observation summary in `.agent/memory.json` (`cycles` and `last_cycle`), so the agent never sits idle.
- **Status details.** `status` and `status --json` show the recency rate and a confidence level and score for each action kind, plus the cooldown end for blocked actions.

### Tests

- 111 game unit tests and 29 repo agent tests pass (`npm test` runs both).
- New agent tests cover the recency-weighted rate, context-aware rates, failure streaks, block cooldown, exploration, the new checks and actions, memory tidy and the test result cache.

## 1.13.0

### Added

- **Repo agent.** WRAITH FC now has its own small self-learning agent in `src/agent.js` with a Node CLI in `tools/agent-cli.mjs`. No LLM and no chatbot: it runs on plain rules. It observes the repo, decides with rules, runs safe fixes and learns from every outcome.
- **Real checks.** Version spots (`package.json`, `package-lock.json`, `src/config.js`, `index.html`, `public/evolution.html`), CHANGELOG and README notes for the current version, README Repo agent section and project layout, EVOLUTION stage and docs index, English docs, unit tests, dist build freshness (source fingerprint in `dist/version.json`), `dist/SHA256SUMS` and memory health.
- **Safe, idempotent actions.** Sync version files, build dist, refresh dist checksums, add a CHANGELOG entry, update README notes, add an EVOLUTION stage, fix the README docs index, update the README Repo agent section and project layout, re-run unit tests, repair memory.
- **Learning memory.** Every decision and outcome is saved in `.agent/memory.json` with atomic writes. Scores follow `base * (0.25 + 0.75 * rate)` with a Laplace prior, and an action that fails twice for the same check is blocked and skipped until a success clears it.
- **Menu line.** The main menu shows one light paper line with the last decision, the hit rate and the blocked count.
- **Build output.** `scripts/build.mjs` embeds the saved memory in the bundle, writes a source fingerprint in `dist/version.json` and writes `dist/SHA256SUMS`.

### Tests

- 111 game unit tests and 19 repo agent tests pass (`npm test` runs both).
- New end to end step `ONLY=agent` checks the menu line and its light style.

## 1.12.0

### Added

- **One-two (give and go).** Hold SPRINT and press PASS to give the ball and sprint into space. The return pass looks for your run. AI players use it too when a rival is close. Match stats count one-twos and the controls screen explains the move.
- **Assists.** Every goal keeps the pass or cross that set it up. The goal banner shows the assist, the match stats count assists, and the star player on the result screen is picked by goals and assists.
- **Crowd reaction to wide shots.** A shot that goes wide or over gets a groan from the crowd and a line from the commentator.
- **Goal jingle.** Every goal plays a short jingle after the horn.
- **Faster idle.** Gamepad polling runs 25 times slower when no pad is connected and speeds up when one connects. The minimap draws the pitch once and updates at 30 fps. The game stops drawing while the tab is hidden.

### Tests

- 111 unit tests pass (7 new).
- New end to end step `ONLY=onetwo` covers the one-two from the keyboard, the assist on the goal banner, the miss reaction and the new result stats.

## 1.11.0

### Added

- **Finesse shot.** Hold SPRINT when you let go of SHOOT to curl a slower shot toward the far corner. The ball bends around the keeper and stays inside the post. Push up or down while shooting to pick the side.
- **AI finesse shots.** AI strikers curl the ball from a wide angle.
- **FINESSE stat.** Half-time and full-time stats now show the finesse shots for both teams.
- **Tactic changes in the pause menu.** Pause a solo match, career round, cup tie, World Cup tie, Champions Cup tie or Ultimate Team match and pick a new plan. It starts right away and the next match keeps it.
- **Sound mixer.** New MIXER button on the menu with three sliders: music, crowd and effects. Levels are saved in the browser. RESET puts them back to 100.
- **Auto quality.** The quality button cycles AUTO, HIGH and LOW. AUTO starts on high and drops to low by itself when the frame rate stays low. The pick is saved in the browser.
- **Touch RUN button.** Touch players can hold RUN to sprint, do a spin move and bend a finesse shot.

### Fixed

- The pose unit test no longer fails when a rival AI player does a skill move near the shooter.

### Tests

- 104 unit tests pass (6 new).
- New end to end step `ONLY=craft` covers the finesse shot, pause tactics, mixer, quality cycle and saved levels.
- The touch end to end test checks the RUN button.

## 1.10.0

### Added

- **Tactics.** Pick a game plan before a solo match, a career round, a cup tie, a World Cup tie or an Ultimate Team match: BALANCED, HIGH PRESS, COUNTER or ALL-OUT ATTACK.
- **HIGH PRESS** pushes the off-ball line higher, tackles from further and wins the ball more often, but sprinting drains 25% more stamina.
- **COUNTER** sits deeper when the rival has the ball, holds shape in the rival half and keeps the striker high to break fast.
- **ALL-OUT ATTACK** pushes the mid up with the striker and keeps the line high, leaving gaps at the back.
- The HUD shows the plan next to the difficulty.

### Tests

- 98 unit tests pass (6 new).

## 1.9.0

### Added

- 318 real clubs from 16 leagues, each with its own crest, kit colors, kit pattern, city, rating and five players.
- 219 national teams: all 211 FIFA members plus 8 countries outside FIFA, grouped by confederation.
- New pickers: league tabs, confederation tabs, a search box and a crest grid for the rival.
- Career mode with real leagues, the Champions Cup and club upgrades for the stadium, training ground and youth academy.
- World Cup with every country.
- Ultimate Team with 3,192 cards, five SBC challenges, EVOLVE and the walkout glow.
- Snow mood, referee, daily challenge and online rank tiers.
