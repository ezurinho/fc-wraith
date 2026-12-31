# WRAITH FC

**Pocket football. Full stadium.** A fast 5v5 football game that runs in the browser. No install, no download, no outside assets. The repo is still called `fc-wraith`.

Play it here: **https://fc-wraith.ezurinho.workers.dev**

How it grew (stage 1 to 26): **https://fc-wraith.ezurinho.workers.dev/evolution.html**

![WRAITH FC](docs/renders/01-menu.png)

## What is new in v1.23.0

- **Evolution page meta tags.** The repo agent now checks that `public/evolution.html` has social preview tags: `og:title`, `og:description`, `og:url` for the evolution page, `og:image` and `twitter:card` set to `summary_large_image`. New safe action `fix_evolution_meta` adds missing tags after the page description, fixes wrong values and reports an honest failure when the page is missing or has no `</head>`. On this repo it added all five tags to `public/evolution.html`.
- **Health version and wrangler sync.** The Worker health check now returns the deployed version from `wrangler.toml` (`APP_VERSION`), and the repo agent's version check now covers `wrangler.toml` too, so `sync_version` keeps the Worker variable in sync with the other spots.
- **Recent form and honest confidence.** `status` now shows recent form over the last 10 outcomes (`recentForm`), and confidence drops by 10% per failure streak up to 30% so shaky kinds look low in status before they are blocked.
- **Sharper real run.** On this repo the agent rebuilt `dist/` for v1.23.0, added the five social meta tags to `public/evolution.html`, then rebuilt `dist/` again. The menu line is `agent: build dist · hit rate 100% (32/32) · 0 blocked`.
- **Tests.** New tests cover the evolution page meta check and action, the `wrangler.toml` version spot, recent form and the confidence streak penalty, the Worker health version and a real cycle that adds the evolution page meta tags. See [Repo agent](#repo-agent).

## What was new in v1.22.0

- **Package metadata.** The repo agent now checks that `package.json` has `homepage` set to `https://fc-wraith.ezurinho.workers.dev/`, `repository` with `type: "git"` and the GitHub URL, and `bugs.url` set to the GitHub issues URL. New safe action `fix_package_meta` adds the fields after `engines`, fixes wrong values and reports an honest failure when `package.json` is missing or not valid JSON. On this repo it added `homepage`, `repository` and `bugs` to `package.json`.
- **Streak penalty.** `decide` now lowers the score by `STREAK_PENALTY = 0.1` per consecutive failure up to three failures (30%), so a shaky action falls behind clean alternatives before it is blocked. A success clears the streak and the penalty.
- **Worker security headers.** Every Worker response now carries `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin` and `permissions-policy: camera=(), microphone=(), geolocation=()`. Existing headers are kept and WebSocket upgrades pass through untouched.
- **Sharper real run.** On this repo the agent rebuilt `dist/` for v1.22.0 and added `homepage`, `repository` and `bugs` to `package.json`. The menu line is `agent: add package metadata · hit rate 100% (29/29) · 0 blocked`.
- **Tests.** New tests cover the package metadata check and action, wrong values and honest failures, the streak penalty and its reset, Worker security headers and a real cycle that adds the package metadata. See [Repo agent](#repo-agent).

## What was new in v1.21.0

- **Social meta tags.** The repo agent now checks that `index.html` has social preview tags: `og:url` with the live site URL, `og:image` with the menu shot and `twitter:card` set to `summary_large_image`. New safe action `fix_social_meta` adds missing tags after the other social meta tags, fixes wrong values and reports an honest failure when `index.html` is missing or has no `</head>`. On this repo it added `og:url` and `og:image` to `index.html`.
- **Editor and OS ignores.** The gitignore check now also requires `.vscode/`, `.idea/` and `Thumbs.db`, so local editor and Windows files stay out of git. On this repo `fix_gitignore` added the three rules to `.gitignore`.
- **Discounted UCB tries.** Effective tries in the `ucb` bonus now fade with the same 7 day half-life as the recency rate (`effectiveTries`). An action that has not been tried for a while gets its optimism back, so the agent revisits quiet actions while plain scores still fade as before.
- **Sharper real run.** On this repo the agent rebuilt `dist/` for v1.21.0, added `.vscode/`, `.idea/` and `Thumbs.db` to `.gitignore`, added `og:url` and `og:image` to `index.html`, then rebuilt `dist/` again. The menu line is `agent: build dist · hit rate 100% (27/27) · 0 blocked`.
- **Tests.** New agent tests cover the social meta check and action, wrong values and honest failures, the extra gitignore rules, discounted UCB tries and a real cycle that adds the social meta tags. See [Repo agent](#repo-agent).

## What was new in v1.20.0

- **Node version pins.** The repo agent now checks that `.nvmrc` pins Node `24` and `package.json` `engines.node` is `>=24`. New safe action `fix_node_version` writes `.nvmrc`, adds `engines.node` after `license` in `package.json`, fixes wrong values and reports an honest failure when `package.json` is missing or not valid JSON. On this repo it added `.nvmrc` and `"engines": { "node": ">=24" }` to `package.json`.
- **Flip boost.** The recency rate in `applyLearning` now moves faster when an outcome flips from the last one: a win after a loss or a loss after a win uses `FLIP_ALPHA = 0.5` instead of `RECENCY_ALPHA = 0.35`. Trends store `lastOk`, so the agent reacts quicker to a change in luck while repeated outcomes stay steady.
- **Sharper real run.** On this repo the agent rebuilt `dist/` for v1.20.0 and pinned Node 24 in `.nvmrc` and `package.json`. The menu line is `agent: pin Node version · hit rate 100% (23/23) · 0 blocked`.
- **Tests.** New agent tests cover the Node version check and action, honest failures, the flip boost and a real cycle that pins Node 24. See [Repo agent](#repo-agent).

## What was new in v1.19.0

- **Package license check.** The repo agent now checks that `package.json` has `"license": "MIT"`, matching the MIT `LICENSE` file. New safe action `fix_package_license` adds the field when it is missing and reports an honest failure when the `LICENSE` file is not MIT. On this repo it added `"license": "MIT"` to `package.json`.
- **Worker docs check.** The repo agent now checks that `README` lists every route the worker answers, and that `worker/index.js` has each route. New safe action `fix_worker_docs` adds missing routes to the README Deploy paragraph and reports an honest failure when a route is missing from the worker. On this repo it added `/api/health` to the README.
- **UCB1 exploration.** The `ucb` score on every candidate now uses a classic UCB1 log term: `EXPLORE_C * base * sqrt(ln(total tries + 2) / (tries + 1))`. The optimism bonus grows slowly with the total number of outcomes and shrinks as an action gets tried.
- **Sharper real run.** On this repo the agent rebuilt `dist/` for v1.19.0, added `"license": "MIT"` to `package.json` and added `/api/health` to the README Deploy section. The menu line is `agent: update README worker routes · hit rate 100% (21/21) · 0 blocked`.
- **Tests.** New agent tests cover the package license check and action, the worker docs check and action, honest failures and the UCB1 log term. See [Repo agent](#repo-agent).

## What was new in v1.18.0

- **Editorconfig check.** The repo agent now checks that `.editorconfig` keeps shared editor rules: `root = true`, `charset = utf-8`, `end_of_line = lf`, `indent_style = space`, `indent_size = 2` and `insert_final_newline = true`. New safe action `add_editorconfig` writes `.editorconfig` when it is missing and reports an honest failure when the file exists but is incomplete. On this repo it added the first `.editorconfig`.
- **UCB exploration.** Every candidate in `decide` now carries a `ucb` score: the action score plus an optimism bonus (`EXPLORE_C * base / sqrt(tries + 1)`) that shrinks as the action gets tried. When the top action is blocked or shaky, `run_cycle` explores the clean alternative with the highest `ucb` score, so an untried action can win over a tried one with a slightly higher plain score.
- **Sharper real run.** On this repo the agent rebuilt `dist/` for v1.18.0 and added `.editorconfig`. The menu line is `agent: add .editorconfig · hit rate 100% (18/18) · 0 blocked`.
- **Tests.** New agent tests cover the editorconfig check and action, the honest failure for an incomplete file, `ucb` scores and UCB exploration picks. See [Repo agent](#repo-agent).

## What was new in v1.17.0

- **Gitignore check.** The repo agent now checks `.gitignore` keeps build output, logs, `node_modules`, `.wrangler`, local secrets and the agent cache out of git. New safe action `fix_gitignore` adds any missing rule. On this repo it added `.dev.vars` and `.env` so local Cloudflare secrets stay out of git.
- **Dist assets check.** The repo agent now checks `dist/` has all required files (app, styles, fonts, evolution page, version and checksums), not only a fresh fingerprint. `build_dist` rebuilds when a required dist file is missing.
- **Time-aware learning.** The recency rate now decays over the quiet time between outcomes before each new outcome lands, so an old win or loss fades before the next try. Failures older than 7 days no longer stack into a failure streak or a block.
- **Real run.** On this repo the agent rebuilt `dist/` for v1.17.0 and fixed `.gitignore` (added `.dev.vars` and `.env`). The menu line is `agent: fix .gitignore rules · hit rate 100% (16/16) · 0 blocked`.
- **Tests.** New agent tests cover the gitignore check and action, dist assets and the rebuild trigger, time-decayed recency, and stale failures not stacking into a block. See [Repo agent](#repo-agent).

## What was new in v1.16.0

- **License check.** The repo agent now checks that the README License section and the `LICENSE` file both say MIT, and it caught a real gap: the README pointed to a `LICENSE` file that did not exist. New safe action `add_license` writes the MIT license file and repairs the README License section. The agent ran it for real on this repo.
- **Sharper memory.** Old failure streaks expire after 7 days, so a failure from last week no longer pushes the agent to explore. `status` shows a confidence level and score for each action kind and each check context (`context_confidence`), and every candidate in `decide` carries its confidence level.
- **Better choices.** When two actions tie on score, the one with fewer tries goes first, so untried checks get a chance.
- **Faster observation.** Text hashes are cached for the cycle, so shared source files are hashed once instead of twice. The observation also reports the source fingerprint and a check summary (`passed`, `failed`, `total`).
- **Real run.** On this repo the agent built `dist/` and added the missing MIT `LICENSE` file. The menu line is `agent: add MIT license · hit rate 100% (14/14) · 0 blocked`.
- **Tests.** New agent tests cover the license check and action, stale streak expiry, per-context confidence, the tries tie-break, candidate confidence, cached hashes, the observation summary and the real license cycle. See [Repo agent](#repo-agent).

## What was new in v1.15.0

- **Smarter repo agent.** Two new checks: `deps_pinned` (every dependency is pinned to an exact version and matches the `package-lock.json` root) and `menu_line` (the light paper agent strip in `index.html` and the `panelLine` hook in `src/menu.js`). Two new safe actions: `pin_deps` fixes loose specs and lock drift, and `fix_menu_line` repairs the menu strip.
- **Sharper learning.** The learned rate now blends the long-run context rate and the recency rate with weight `tries / (tries + 2)`: early outcomes lean on recency, proven actions lean on the long run. Recent trends fade toward 0.5 with a 7 day half-life, so old memory stops pulling the score.
- **Better retries and exploration.** A block that finishes its cooldown becomes a retry probe and is marked `retry` in the cycle report. When the top action is shaky, the agent explores the next clean action even if it was tried before.
- **Cleaner rules.** `CHANGELOG` must be newest first and `add_changelog_entry` moves a misplaced entry to the top. README release notes need at least one bullet. `tidy_memory` also prunes old orphan trends.
- **Faster and richer observation.** File reads are cached for the cycle, so shared files are read from disk once. Observation reports its own duration (`ms`). `status` shows failure streaks and the next retry time.
- **Real run.** On this repo the agent built `dist/` and fixed the `package-lock.json` root specs with `pin_deps`. The menu line is `agent: pin dependencies · hit rate 100% (12/12) · 0 blocked`.
- **Tests.** New agent tests cover the adaptive blend, time decay, retry probes, clean exploration, pinned deps, the menu line, changelog order, README bullets, orphan trends, streaks and the read cache. See [Repo agent](#repo-agent).

## What was new in v1.14.0

- **Smarter repo agent.** New checks for the package scripts (`test_script`) and the EVOLUTION page (`evolution_page`), plus new safe actions: `fix_test_script`, `add_evolution_page` and `tidy_memory` for expired blocks and old context stats.
- **Better learning.** Scores now use a learned rate that mixes the Laplace rate, a recency-weighted rate (EWMA) and context-aware stats per check, so the agent reacts faster and remembers where an action worked. A failure streak resets on success.
- **Block cooldown and exploration.** An action that fails twice is blocked for 6 hours (the cooldown doubles on more failures, up to 7 days) and can be tried again after it. When the top action is blocked or shaky, the agent explores the next best action.
- **Faster observation.** Unit test results are cached in `.agent/tests-cache.json` by a source fingerprint, so a cycle with no source change skips the test run. Every cycle records its observation summary in `.agent/memory.json` (`cycles` and `last_cycle`), so the agent never sits idle.
- **Status details.** `status` shows the recency rate and a confidence level and score for each action kind, plus the cooldown end for blocked actions.
- **Real run.** On this repo the agent built `dist/`, synced `package-lock.json`, added the Stage 17 card to `public/evolution.html` and rebuilt `dist/`. The menu line is `agent: build dist · hit rate 100% (10/10) · 0 blocked`.
- **Tests.** New agent tests cover the recency-weighted rate, context-aware rates, failure streaks, block cooldown, exploration, the new checks and actions, memory tidy and the test result cache. See [Repo agent](#repo-agent).

## What was new in v1.13.0

- **Repo agent.** WRAITH FC now has its own small self-learning agent. No LLM and no chatbot: it runs on plain rules. It observes the repo (version spots, tests, docs, dist build, checksums, dependencies, memory), decides with rules, runs safe fixes and learns from every outcome. See [Repo agent](#repo-agent).
- **Real checks.** Version consistency across `package.json`, `package-lock.json`, `src/config.js`, `index.html` and `public/evolution.html`; changelog and README notes for the current version; docs index and EVOLUTION stage; English docs; unit tests; dist build freshness by source fingerprint; `dist/SHA256SUMS`; memory health.
- **Safe, idempotent actions.** Sync version files, build `dist/`, refresh `dist/SHA256SUMS`, add a CHANGELOG entry, update README notes, add an EVOLUTION stage, fix the README docs index, update the README Repo agent section and project layout, re-run unit tests, repair memory. Running an action twice changes nothing the second time.
- **Learning memory.** Every decision and outcome is saved in `.agent/memory.json`. Scores follow the success rate (`base * (0.25 + 0.75 * rate)`), and an action that fails twice for the same check is blocked and skipped until a success clears it.
- **Menu line.** The main menu shows one light paper line with the last decision, the hit rate and the blocked count: `agent: build dist · hit rate 100% (5/5) · 0 blocked`.
- **Build output.** `node scripts/build.mjs` now writes a source fingerprint in `dist/version.json` and a `SHA256SUMS` file in `dist/`.
- **Tests.** New `tests/agent.test.mjs` covers the learning loop (initial rate, rate growth, block after two failures, block cleared by success, history cap, memory persistence), dry-run, every real action on a temp copy of the repo, the real run cycle and the CLI. New end to end step `ONLY=agent` checks the menu line and its light style.

## What was new in v1.12.0

- **One-two (give and go).** Hold SPRINT and press PASS to give the ball and sprint into space. The return pass looks for your run. AI players use it too when a rival is close. The match stats count one-twos and the controls screen explains the move.
- **Assists and a smarter star player.** Every goal keeps the pass or cross that set it up. The goal banner shows the assist, the match stats count assists, and the star player on the result screen is picked by goals and assists.
- **Crowd reacts to wide shots.** A shot that goes wide or over gets a groan from the crowd and a line from the commentator.
- **Goal jingle.** Every goal plays a short jingle after the horn.
- **Lighter load when idle.** Gamepad polling runs 25 times slower when no pad is connected and speeds up when one connects. The minimap draws the pitch once and updates at 30 fps. The game stops drawing while the tab is hidden.
- **Tests.** Seven new unit tests cover the one-two, the AI one-two, assists from passes and crosses, wide-shot misses, the star player picker, idle gamepad polling and the new sound effects. A new end to end step (`ONLY=onetwo`) checks the one-two from the keyboard, the assist on the goal banner, the miss reaction and the new result stats.

## What was new in v1.11.0

- **Finesse shot.** Hold SPRINT when you let go of SHOOT to curl a slower shot toward the far corner. The ball bends around the keeper and stays inside the post. Push up or down while shooting to pick the side. AI strikers use it too when they shoot from a wide angle. The controls screen, commentary and match stats now cover it.
- **Change your tactic in the pause menu.** Pause any solo match, career round, cup tie, World Cup tie, Champions Cup tie or Ultimate Team match and pick a new plan: BALANCED, HIGH PRESS, COUNTER or ALL-OUT ATTACK. The change starts right away, the HUD shows the new plan, and the next match keeps it.
- **Sound mixer.** New MIXER button on the menu. Set the level for music, crowd and effects with three sliders. Your levels are saved in the browser, and RESET puts them all back to 100.
- **Auto quality.** The quality button now cycles AUTO, HIGH and LOW. AUTO starts on high and drops to low by itself when the frame rate stays low, with a note that lets you keep high. Your pick is saved in the browser.
- **Touch RUN button.** Touch players now have a RUN button for sprint, spin moves and finesse shots.
- **Tests.** Six new unit tests cover the finesse shot curl and stats, the sprint plus shoot release, the AI finesse shot, changing the tactic during a match, the mixer volumes and the auto quality guard. A new end to end step (`ONLY=craft`) checks the finesse shot, pause tactics, mixer, quality cycle and saved levels.

## What was new in v1.10.0

- **Tactics.** Pick a game plan before a solo match, a career round, a cup tie, a World Cup tie or an Ultimate Team match: BALANCED, HIGH PRESS, COUNTER or ALL-OUT ATTACK. The picker sits under the difficulty row with a plain blurb for each plan, and the HUD shows the plan next to the difficulty.
- **HIGH PRESS** pushes your team mates and the off-ball line higher up the pitch, tackles from a little further and wins the ball more often, but sprinting drains 25% more stamina.
- **COUNTER** sits deeper when the rival has the ball and holds shape in the rival half instead of chasing, then the striker stays higher to break fast when you win it.
- **ALL-OUT ATTACK** pushes the mid up with the striker and keeps the line high, which leaves gaps at the back.
- **BALANCED** keeps the default shape from v1.9.0.
- **Tests.** Six new unit tests cover the tactic list, the per-team storage and the fallback to balanced, the off-ball line height, the counter hold, the stamina drain and the mid run. The solo end to end test picks HIGH PRESS and checks the HUD label.

## What was new in v1.9.0

- **Real clubs.** 318 real clubs from 16 leagues: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Primeira Liga, Eredivisie, Brasileirao, Liga Profesional, MLS, Liga MX, Saudi Pro League, Super Lig, Pro League, Scottish Premiership and the Championship. Every club has its own crest, kit colors, kit pattern, city, rating and five players.
- **All countries of the world.** 219 national teams: all 211 FIFA members plus 8 countries outside FIFA (Monaco, Vatican City, Marshall Islands, Kiribati, Tuvalu, Micronesia, Nauru and Palau). Every nation has its own crest, kit and players. They are grouped by confederation: UEFA, CONMEBOL, CONCACAF, CAF, AFC and OFC.
- **New pickers.** Pick a club or a country by league or confederation tab, or type a name in the search box. The rival picker has its own league tabs and a crest grid.
- **Career mode with real leagues.** Pick any real league and club and play a full round-robin season (20 clubs = 19 rounds). Win the league to lift the trophy and qualify for the Champions Cup next season. Finish in the bottom three and the board loses trust. New club upgrades: stadium, training ground and youth academy, three levels each.
- **World Cup with every country.** Pick any of the 219 nations and play the knockout run: quarter final, semi final and final.
- **Ultimate Team.** 3,192 cards from all 318 clubs plus 12 legends. Five SBC challenges: CLUB XI, LEAGUE MIX, GOLD SQUAD, DREAM TEAM and SPEED SQUAD. EVOLVE a card up to 3 times for +1 rating each time. A walkout glow for 88+ stars.
- **Snow mood.** A fifth stadium mood: falling snow, a white pitch and a cold sky.
- **Referee.** A referee in yellow and black runs with the play.
- **Daily challenge.** One small goal every day with a coin and XP reward.
- **Online rank.** Bronze, Silver, Gold and Legend tiers as you win online matches.

## What is in the game

- **Stadium in 3D with five moods**: pick Night, Dusk, Day, Rain or Snow before a match. Night has floodlights and a starry sky. Dusk has a warm sunset. Day has a bright blue sky. Rain has falling drops, a wet pitch and rain sound. Snow has falling flakes, a white pitch and a cold sky. Every stadium has mowing stripes, lines, goals with nets that move, LED boards, stands with a crowd that jumps and camera flashes, and a big screen with the live score.
- **Two teams of five**: keeper, two defenders, one mid and one striker. Your team mates and the rivals move on their own.
- **Ball physics**: gravity, bounce, roll, air drag, curve (spin), posts and crossbar, and a net that catches the ball.
- **Match rules**: kick off, goals, half time with side swap, full time, fouls and free kicks, added stats (possession, shots, on target, crosses, one-twos, assists, fouls, saves, passes, tackles). A referee in yellow and black runs with the play.
- **Assists and star player**: every goal keeps the pass or cross that set it up. The goal banner shows the assist, the stats count assists, and the result screen picks the star player by goals and assists.
- **Cross and header**: press X (or □) with the ball to swing a high cross into the box. The striker runs to meet it and can head it at goal. The keeper can come out and claim it.
- **Sprint with stamina**: hold sprint to run faster, but the blue stamina bar under the power bar goes down. When it is empty your legs are heavy. Rest to fill it back.
- **Smart keeper**: the keeper covers the near post, comes off his line for through balls and loose balls in the box, claims high crosses and throws the ball out fast.
- **Fouls and free kicks**: a late slide that hits a player away from the ball is a foul. The ref blows the whistle, the crowd boos, and the other team gets a free kick.
- **Ways to play**:
  - **Solo match** vs the computer (Rookie, Pro or Legend).
  - **Ultimate Team**: open five kinds of packs with coins (Bronze, Silver, Gold, Rare Gold and Icon), collect 3,192 cards from all 318 clubs plus 12 legends, build a squad with chemistry, pick a chemistry style (Balanced, Attack, Defense or Speed), EVOLVE a card up to 3 times for +1 rating each time, sell spare cards, finish five SBC challenges for coins and packs, and play matches for more coins. Your club, squad and coins are saved in the browser.
  - **Career mode**: pick any real league and club and play a full round-robin season (20 clubs = 19 rounds). Win for 3 points, draw for 1. Win the league to lift the trophy and qualify for the Champions Cup next season: three knockout rounds against the best clubs. Finish in the bottom three and the board loses trust. Between rounds pick a training focus, renew contracts, promote academy kids and watch the money. The board sets three objectives with rewards. Buy club upgrades for the stadium, the training ground and the youth academy. At the end of the season you get prize money, awards, transfer offers and a transfer window. Every season goes into your history. Your career is saved in the browser.
  - **Cup run**: a knockout cup with 8 clubs from your league. Win the quarter final, the semi final and the final to lift the Wraith Cup. A draw goes to penalties. Your run is saved in the browser. Press **PLAY ONLINE** in any round and quick match finds a real player for that match. Win and you go through in your cup.
  - **World Cup**: pick any of the 219 nations and play a knockout run: quarter final, semi final and final. A draw goes to penalties. Your run is saved in the browser.
  - **Local 2P** on one screen: keyboard + gamepad, or two gamepads.
  - **Online 1v1** with a 4-letter room code or a link, or **Quick Match** to play a random player with no code. Host runs the match, guest sends input. Rooms run on a Cloudflare Durable Object. Either player can ask for a quick rematch, and the game reconnects by itself if the connection drops. Type your name and the winner goes on the Online Ranking board.
  - **Online 2v2 co-op**: in a room the host switches the mode to 2v2 CO-OP. Both players play on the same team against the computer. The guest controls the team mate nearest to the ball.
  - **Practice**: a penalty shootout (best of five, then sudden death) and free kick practice (a wall of three, a new spot every time).
- **Skills**: press SKILL with the ball to do a stepover and leave a close rival behind. Hold SPRINT and press SKILL to do a full spin move (roulette). Hold SPRINT when you let go of SHOOT to bend a finesse shot toward the far corner. Hold SPRINT and press PASS to play a one-two: you give the ball, sprint into space and the return pass looks for your run. Press THRU to play a filtered pass through the gap when the lane is open. Press SHOOT when the ball is in the air near you to hit a volley.
- **Career**: your record is saved in the browser. Matches, wins, draws, losses, goals, clean sheets, best win, cups, league titles, top scorer, clubs you played and your last 8 matches. In the league season your squad has five players with rating, age, goals and matches. Players grow after every match and you sign and sell players in the transfer window.
- **Trophies and rewards**: 20 trophies to win in the CAREER screen. Every match and every trophy gives XP and levels up your profile. Some trophies unlock new match balls: GOLD for your first win, NEON for 10 stepovers and EMBER for the cup. Pick your ball in the TROPHIES tab. The result screen shows your XP, new trophies and the star player of the match.
- **Daily challenge**: one small goal every day on the menu, like win a match, score 3 goals or open a pack. Claim coins and XP once a day.
- **Online rank**: Bronze, Silver, Gold and Legend tiers. Win online matches to move up.
- **Three input types**: keyboard, gamepad (Xbox and PlayStation glyphs) and touch (stick + buttons, with a RUN button for sprint).
- **Tactics**: pick BALANCED, HIGH PRESS, COUNTER or ALL-OUT ATTACK before a solo match, a career round, a cup tie, a World Cup tie, a Champions Cup tie or an Ultimate Team match. The plan changes the off-ball line, the press, the tackle rate, the mid runs and the stamina drain, and the HUD shows it next to the difficulty. You can also change the plan from the pause menu during the match.
- **318 real clubs in 16 leagues** (Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Primeira Liga, Eredivisie, Brasileirao, Liga Profesional, MLS, Liga MX, Saudi Pro League, Super Lig, Pro League, Scottish Premiership and the Championship), each with its own crest, kit colors, kit pattern, city, rating and five players. Plus **219 national teams**: all 211 FIFA members and 8 countries outside FIFA, each with its own crest, kit and players.
- **Sound made in the browser**: menu music, match beat, crowd, claps and chants, boos, whistle, kicks, post hit, saves, goal horn, a short goal jingle, a groan when a shot goes wide, and roar. The MIXER on the menu sets the level for music, crowd and effects, and saves it in the browser.
- **Live commentator**: short lines for kick off, crosses, headers, saves, fouls, free kicks, tired legs and the score as the clock runs.
- **Goal show**: goal camera that zooms in on the scorer, confetti, fireworks over the stands, net ripple, a white goal flash, screen shake, LED boards that flash and a GOAL banner with the scorer and the minute. Then a **replay** shows the goal again from a low tracking camera with a REPLAY badge. The scorer celebrates with a corner run, a knee slide, a team group hug, a jump, a fist pump or a spin. Players watch the ball, lean into a sprint, jump for headers, lunge in to tackle, throw the ball out, look frustrated after a miss, appeal to the ref after a foul and put their hands on their knees when they are tired. Sprinting players kick up dust, shorts show the number and socks have a stripe. The camera swoops in at kick off and opens up near the goal.
- **TV style HUD**: a broadcast scoreboard with a WFC channel bug, a LIVE pill, team color strips, a score pop on every goal, clock, active player card, power bar, stamina bar, commentary line, minimap and control hints that match the device you are using. Penalties and free kicks show an aim marker on the goal.
- **Auto update**: the page checks `version.json` and shows a RELOAD button when a new version is out.

## Controls

| Action | Keyboard (P1) | Keyboard (P2) | Gamepad (Xbox / PS) | Touch |
|---|---|---|---|---|
| Move | W A S D | Arrow keys | Left stick | Left stick |
| Pass | Space or J | , | A / ✕ | PASS |
| One-two (sprint + pass) | Shift + Space | R-Shift + , | RT + A / R2 + ✕ | RUN + PASS |
| Shoot (hold for power) | K | . | B / ○ | SHOOT |
| Finesse shot (sprint + shoot) | Shift + K | R-Shift + . | RT + B / R2 + ○ | RUN + SHOOT |
| Through ball (filtered pass) | L or E | / | Y / △ | THRU |
| Skill move (stepover) | C or V | M | R3 | SKILL |
| Spin move (sprint + skill) | Shift + C | R-Shift + M | RT + R3 | RUN + SKILL |
| Cross (with ball) | X or F | ; | X / □ | SLIDE (turns into CROSS) |
| Slide tackle (no ball) | X or F | ; | X / □ | SLIDE |
| Switch player | Q or Tab | ' | LB / RB (L1 / R1) | SWAP |
| Sprint (uses stamina) | Left Shift | Right Shift | RT / R2 | RUN |
| Pause | Esc or P | — | Start / Options | II button |

Tips: hold SHOOT to fill the power bar. Push the stick up or down while shooting to pick the far or near corner. Push left or right to bend the ball. Hold SPRINT when you let go of SHOOT to curl a finesse shot toward the far corner. Hold SPRINT and press PASS to play a one-two and sprint into space for the return. With the ball, press X to cross into the box and your striker runs to meet it. Press SKILL with the ball to feint past a close defender. Press THRU to thread a fast filtered pass through an open gap. Press SHOOT when a high ball drops near you to hit a volley. On defense, press SLIDE to lunge at the ball. Hit the player and not the ball and the ref gives a free kick. Sprint is fast, but watch the blue stamina bar. Pause the match to change your tactic.

## Screens

| Menu | Team select |
|---|---|
| ![Menu](docs/renders/01-menu.png) | ![Team select](docs/renders/02-select.png) |

| Match | Goal |
|---|---|
| ![Match](docs/renders/04-play.png) | ![Goal](docs/renders/13-goal-celebration.png) |

| Cup run | Career |
|---|---|
| ![Cup run](docs/renders/16-cup.png) | ![Career](docs/renders/18-career.png) |

| Stamina bar | Cross into the box |
|---|---|
| ![Stamina](docs/renders/19-stamina.png) | ![Cross](docs/renders/20-cross.png) |

| Foul and free kick | League season |
|---|---|
| ![Free kick](docs/renders/21-freekick.png) | ![League season](docs/renders/22-season.png) |

| Day stadium | Rain stadium |
|---|---|
| ![Day stadium](docs/renders/23-day.png) | ![Rain stadium](docs/renders/24-rain.png) |

| Knee slide | Online 1v1 |
|---|---|
| ![Knee slide](docs/renders/25-knee-slide.png) | ![Online 1v1](docs/renders/15-online.png) |

| Practice | Penalties |
|---|---|
| ![Practice](docs/renders/26-practice.png) | ![Penalties](docs/renders/27-penalty.png) |

| Free kicks | Transfers |
|---|---|
| ![Free kicks](docs/renders/28-freekick.png) | ![Transfers](docs/renders/29-transfers.png) |

| Stepover | Volley |
|---|---|
| ![Stepover](docs/renders/30-stepover.png) | ![Volley](docs/renders/31-volley.png) |

| Trophies | Trophy unlocked |
|---|---|
| ![Trophies](docs/renders/32-trophies.png) | ![Trophy unlocked](docs/renders/33-trophy-unlock.png) |

| Online cup | Fist pump |
|---|---|
| ![Online cup](docs/renders/34-online-cup.png) | ![Fist pump](docs/renders/35-fist-pump.png) |

| Ultimate Team | Pack opening |
|---|---|
| ![Ultimate Team](docs/renders/36-ultimate.png) | ![Pack opening](docs/renders/37-pack-open.png) |

| Career club | Goal replay |
|---|---|
| ![Career club](docs/renders/38-career-club.png) | ![Goal replay](docs/renders/39-replay.png) |

| New player models |
|---|
| ![Player models](docs/renders/40-models.png) |

| World Cup | World Cup match |
|---|---|
| ![World Cup](docs/renders/41-world-cup.png) | ![World Cup match](docs/renders/43-world-match.png) |

| Rare pack | SBC challenge |
|---|---|
| ![Rare pack](docs/renders/44-rare-pack.png) | ![SBC challenge](docs/renders/45-sbc.png) |

| Real league | Champions Cup |
|---|---|
| ![Real league](docs/renders/46-real-league.png) | ![Champions Cup](docs/renders/47-champions.png) |

| Online 2v2 co-op | Tackle lunge |
|---|---|
| ![Co-op](docs/renders/48-coop.png) | ![Tackle lunge](docs/renders/49-tackle.png) |

| Real clubs | All countries |
|---|---|
| ![Real clubs](docs/renders/50-real-clubs.png) | ![All countries](docs/renders/51-world-nations.png) |

| Snow stadium | Referee |
|---|---|
| ![Snow stadium](docs/renders/52-snow.png) | ![Referee](docs/renders/53-referee.png) |

| EVOLVE cards | Walkout |
|---|---|
| ![EVOLVE](docs/renders/54-evolve.png) | ![Walkout](docs/renders/55-walkout.png) |

| Daily challenge |
|---|
| ![Daily challenge](docs/renders/56-daily.png) |

## Play online

1. Click **ONLINE 1v1** and type your name. It shows on the board.
2. Press **PLAY QUICK MATCH** to play a random player, or press **CREATE ROOM** to get a 4-letter code and a link. To join a friend, open the link or type the code in **JOIN A ROOM**.
3. Pick your clubs and the stadium. The host presses **START MATCH**.
4. After the match either player can press **REMATCH**. If the guest asks, the host starts the new match right away.
5. If the connection drops, the game reconnects by itself and the match keeps going. The other player sees a short "waiting for your friend" note instead of losing the game.
6. When the match ends with a winner, the host sends the result to the **Online Ranking** board. The board shows the top players by wins.

## Run it locally

```bash
npm install
npm run build      # builds dist/
npm start          # serves dist/ at http://127.0.0.1:5173
```

You need Node 24. See `.nvmrc`.

For online rooms locally, run the worker in a second terminal:

```bash
npm run rooms      # wrangler dev on http://127.0.0.1:8787 (serves the game + rooms)
```

Then open http://127.0.0.1:8787.

## Tests

```bash
npm test           # unit tests: physics, rules, AI, input mapping (no browser) + repo agent tests
npm run test:unit  # unit tests only
npm run test:agent # repo agent tests only
npm run test:e2e   # headless browser: solo, gameplay, season, themes, skills, practice, trophies, cup, gamepad, local 2P, touch, ultimate, career, replay, daily, world, champions, utdeep, online, quick match, online cup, co-op, craft, onetwo, agent
npm run shots      # screenshots into shots/
npm run live       # check the live site (set LIVE_URL for another URL)
```

The online part of `test:e2e` needs `npm run rooms` running first. Set `ONLINE_URL` to test another URL. Run one part with `ONLY=solo`, `ONLY=gameplay`, `ONLY=season`, `ONLY=themes`, `ONLY=skills`, `ONLY=practice`, `ONLY=trophies`, `ONLY=cup`, `ONLY=gamepad`, `ONLY=local`, `ONLY=touch`, `ONLY=ultimate`, `ONLY=career`, `ONLY=replay`, `ONLY=world`, `ONLY=champions`, `ONLY=utdeep`, `ONLY=online`, `ONLY=quick`, `ONLY=onlinecup`, `ONLY=coop`, `ONLY=daily`, `ONLY=craft`, `ONLY=onetwo` or `ONLY=agent`.

`npm run live` checks the live site: health, version, home page, evolution page, images and console errors.

## Deploy

The game and the rooms worker deploy together as one Cloudflare Worker with static assets.

```bash
CLOUDFLARE_API_TOKEN=... npm run deploy
```

This runs `wrangler deploy` with `wrangler.toml`. The worker serves `dist/` and handles `/api/room` and `/ws` for online rooms, `/ws/quick` for quick match, and `/api/leaderboard` for the online ranking. It also answers `/api/health` for health checks and returns the deployed version from `wrangler.toml`. Every response also gets small security headers: `nosniff`, a referrer policy and a permissions policy. The worker has three Durable Objects: Room (one per room), Lobby (quick match queue) and Board (online ranking).

## How it is built

- **Rendering**: Three.js (WebGL). ACES tone mapping, soft shadows, bloom and a film grade pass (vignette, contrast, grain) on high quality. Low quality turns the composer off and lowers the shadow map. Quality has three modes: AUTO, HIGH and LOW. AUTO starts high and drops to low by itself when the frame rate stays low; your pick is saved in the browser. The minimap draws its pitch once and updates at 30 fps, and the loop skips drawing while the tab is hidden.
- **Performance**: gamepad polling runs 100 times a second while a pad is connected and 4 times a second when none is around, so idle play uses less CPU.
- **Simulation**: `src/match.js` runs at a fixed 60 Hz step. Players steer with acceleration and turn limits. AI reads roles, ball position and pressure to press, mark, pass, shoot or clear.
- **Ball**: `src/physics.js` is plain math with no rendering, so it is easy to test.
- **Players**: smooth models built from clean shapes in `src/player.js` (cached materials and textures), with a face texture, hair styles, kits, boots and gloves. Poses blend into each other for smooth motion: run cycle, kick with follow through, volley, header, slide, dive, spin move and six celebrations.
- **Stadium**: `src/stadium.js` draws the grass texture, goals, boards, stands, crowd (one instanced mesh with a small shader), fan flags, the WRAITH FC stand sign, floodlights and big screen.
- **Sound**: `src/audio.js` makes music, crowd and effects with WebAudio. No audio files. It has three buses (music, crowd, effects) with a mixer that is saved in the browser.
- **Online**: `worker/index.js` has a Durable Object per room that relays messages, a Lobby Durable Object that pairs quick match players, and a Board Durable Object that keeps the top 50 players. The host sends snapshots at 20 Hz. The guest sends input and renders interpolated snapshots. A player who reconnects replaces their old socket, so the match goes on. The client retries with a short backoff and pings the room to keep the link alive.
- **UI**: plain HTML, CSS and DOM. Fonts are Barlow and Barlow Condensed (SIL Open Font License), stored in `public/fonts`.
- **Repo agent**: `src/agent.js` holds the pure core (checks, rules, scoring, memory). The game bundle embeds the last saved memory for the menu line. `tools/agent-cli.mjs` runs the same core from Node.

## Repo agent

WRAITH FC has its own small repo agent. No LLM and no chatbot: it runs on plain rules and learns from what worked.

The loop has four steps:

- **OBSERVE**: read the repo signals: version spots (including `wrangler.toml`), tests, docs, dist build and dist assets, checksums, package scripts, pinned dependencies, the EVOLUTION page, the evolution page meta tags, the menu agent line, the MIT license, the package license field, the package metadata, the worker routes in the README, the Node version pins, the social meta tags in `index.html`, `.gitignore`, `.editorconfig`, dependencies and memory. File reads and text hashes are cached for the cycle, and unit test results are cached in `.agent/tests-cache.json` by a source fingerprint, so a cycle with no source change is fast. The observation also reports its duration, the source fingerprint and a check summary.
- **DECIDE**: rank safe actions with rules. Each score is `base * (0.25 + 0.75 * learned rate)`. The learned rate blends the long-run context rate and the recency rate with weight `tries / (tries + 2)`, so early outcomes lean on recency and proven actions lean on the long run. Recent trends fade toward 0.5 with a 7 day half-life, and an outcome that flips from the last one moves the recency rate faster (alpha 0.5 instead of 0.35). A failure streak lowers the score by 10% per failure up to 30%, so a shaky action falls behind clean ones before it is blocked. Ties go to the action with fewer tries, so untried checks get a chance. Every candidate also carries a `ucb` score: the action score plus a UCB1 optimism bonus `EXPLORE_C * base * sqrt(ln(total tries + 2) / (effective tries + 1))`. Effective tries fade with the same 7 day half-life, so an action that has not been tried in a while gets its optimism back.
- **ACT**: run the best action (sync version files, build dist, pin dependencies, add the MIT license, add the package license, add package metadata, pin the Node version, add social meta tags, add evolution page meta tags, fix `.gitignore`, add `.editorconfig`, update the README worker routes, refresh checksums, fix docs, update the EVOLUTION page, fix package scripts, fix the menu agent line, tidy memory, re-run tests). Actions are idempotent and safe.
- **LEARN**: save every outcome in `.agent/memory.json`. A failure streak resets on success and old streaks expire after 7 days; failures older than 7 days no longer stack into a block. The recency rate decays over the quiet time between outcomes before each new outcome lands, and a flip between wins and losses moves it faster. A failure streak lowers the score and the confidence until a success clears it. Recent form in `status` shows the last 10 outcomes. An action that fails twice for the same check is blocked for a cooldown (6 hours, doubling on more failures) and then retried as a probe. When the top action is blocked or shaky, the agent explores the clean action with the highest `ucb` score. `status` shows per-kind and per-context confidence, recent rate, streaks and the next retry time.

CLI:

```bash
node tools/agent-cli.mjs run             # one cycle: observe, decide, act, learn
node tools/agent-cli.mjs run --dry-run   # show what it would do, no writes
node tools/agent-cli.mjs status          # hit rate, per-kind stats, confidence, streaks and blocked list
node tools/agent-cli.mjs observe         # print the current observation
node tools/agent-cli.mjs decide          # print the ranked candidates
node tools/agent-cli.mjs reset-memory    # archive memory and start fresh
```

Add `--json` to `run`, `status`, `observe` or `decide` for machine output.

The memory file is `.agent/memory.json` (stats, context stats, trends, blocked list and the last 200 actions). The main menu shows the same line in the game:

```
agent: build dist · hit rate 100% (32/32) · 0 blocked
```

## Project layout

```
index.html          page shell and screens
src/
  main.js           app loop, camera, input routing, events
  match.js          rules, players, AI, snapshots
  physics.js        ball physics
  player.js         low-poly player model + animation
  stadium.js        pitch, goals, boards, stands, crowd, lights
  ball.js           ball mesh, trail, shadow
  fx.js             confetti, dust puffs and fireworks
  audio.js          WebAudio music and effects
  input.js          keyboard, gamepad, touch
  hud.js            scoreboard, minimap, hints, overlays
  menu.js           main menu, team select, pause, result
  net.js            online client, interpolation, room lobby
  cup.js            cup run: draw, rounds, AI results, penalties
  world.js          world cup: 219 nations, knockout rounds, penalties, saved run
  season.js         career mode: fixtures, table, real leagues, Champions Cup, objectives, training, contracts, academy, offers, upgrades, history
  squad.js          squad, player growth, contracts, wages, academy, transfer market and prize money
  ultimate.js       ultimate team: cards, icons, packs, squad, chemistry, styles, SBCs, evolve, coins
  daily.js          daily challenge: one goal every day with a coin and XP reward
  practice.js       penalty shootout and free kick practice logic
  achievements.js   trophies, XP, levels and match ball rewards
  career.js         career stats and online rank saved in the browser
  clubs.js          real clubs and leagues of the world
  nations.js        all countries of the world and their confederations
  config.js         difficulty, lengths, constants
  agent.js          repo agent: observe, decide, act and learn
  crests.js         club and nation crests as SVG
  utils.js          small math helpers
  perf.js           quality modes and the slow frame guard
  styles.css        all UI styles
worker/index.js     Cloudflare Worker + Room, Lobby and Board Durable Objects
wrangler.toml       Worker config: assets, Durable Objects and the app version
tools/agent-cli.mjs  repo agent command line (run, status, reset-memory)
tools/agent-env.mjs  repo agent file and command helpers
.agent/memory.json  repo agent memory (scores and history)
.editorconfig       shared editor rules: utf-8, lf and 2 spaces
.nvmrc              Node version for nvm (24)
scripts/            build, serve, deploy
tests/              unit, agent, e2e, screenshots
docs/EVOLUTION.md   how the game grew (v1.0 -> v1.23)
```

## License

MIT. See [LICENSE](LICENSE).
