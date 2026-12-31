# How WRAITH FC grew

The game was built in stages, like the "1 minute / 1 hour / 1 day" challenge. Each stage made it more alive.

## Stage 1 — The engine

The rules of football in plain code, before any pixels.

- Ball physics: gravity, bounce, rolling friction, air drag, spin curve, posts, crossbar and net.
- 5v5 roles: keeper, two defenders, one mid, one striker.
- AI: press the ball, mark rivals, pass to open team mates, shoot when close, clear when in danger.
- Match flow: kick off, goal, half time with side swap, full time, stats.
- Unit tests for every rule (19 tests, no browser needed).

## Stage 2 — The world

The stadium and the players showed up.

- Pitch drawn in code: mowing stripes, lines, boxes, arcs, spots and center mark.
- Goals with frame, net and a ripple when the ball goes in.
- LED boards that scroll, stands with a crowd drawn in one instanced mesh, floodlights and a big screen.
- Low-poly players built from simple shapes, with run, kick, slide, dive and celebrate poses.
- Broadcast camera that follows the ball and zooms in near the goal.
- HUD: scoreboard, clock, player card, power bar, minimap and commentary.

## Stage 3 — The game

Everything around the match.

- Sound made in the browser: menu music, match beat, crowd, whistle, kicks, post hit, saves, goal horn and roar.
- Keyboard, gamepad (Xbox and PlayStation glyphs) and touch controls.
- Local 2P on one screen: keyboard plus gamepad, or two gamepads.
- Online 1v1 with a 4-letter room code or link, on Cloudflare Durable Objects.
- Goal camera, confetti, net ripple, screen shake and a big GOAL banner.
- Six clubs with their own crests, kits and ratings.
- Auto update: the page checks `version.json` and offers a reload when a new version is out.

## Stage 4 (v1.1) — The season

The game became a season.

- Six new clubs (Crown Athletic, Redstone Rovers, Azure Waves, Goldcrest City, Storm Rovers, Ivory Park) form the Dawn League next to the Night League: 12 clubs in 2 leagues.
- Cup run: 8 clubs, three rounds (quarter final, semi final, final). Win or go home. A draw goes to penalties. Your run is saved in the browser.
- Career screen: matches, wins, draws, losses, goals, clean sheets, best win, cups, top scorer, clubs you played and your last 8 matches. Saved in the browser.
- Goal show: fireworks over the stands, confetti, and the scorer and minute on the goal banner.
- Camera flashes in the crowd and half time stats on the big overlay.
- New crests, new kits, league tabs on the team select screen and a bigger menu.

## Stage 5 (v1.2) — The roar

The match got more like real football, and the stadium got louder.

- Cross and header: press X with the ball to swing a high cross into the box. The striker runs to meet it and can head it at goal. AI players cross too.
- Sprint with stamina: sprint is faster, but the blue stamina bar under the power bar drains. Empty legs cannot sprint until they rest.
- Smarter keeper: covers the near post, comes off his line for through balls and loose balls in the box, claims high crosses and throws the ball out fast.
- Fouls and free kicks: a late slide that hits a player away from the ball is a foul. The ref blows, the crowd boos, and the other team gets a free kick with a short grace.
- Stadium sound: clap patterns, chants and boos made with WebAudio, on top of the crowd loop.
- Live commentator: more lines for crosses, headers, saves, fouls, free kicks, tired legs, and score updates as the clock runs.
- Online: quick rematch from either player, auto reconnect with backoff, keepalive ping, and a short grace before the game says the other player left.
- New stats rows for crosses and fouls, and a stamina bar in the player card.

## Stage 6 (v1.3) — The league

The game got a real league, more stadium moods and a busier online world.

- League season: 6 clubs, 5 rounds, one table. Win for 3 points, draw for 1. The other two matches of the round are played at the same time. Win the Dawn League and you go up to the Night League. Finish last in the Night League and you go down. Your season is saved in the browser.
- Four stadium moods: Night, Dusk, Day and Rain. Pick one before a solo match, a cup round, a season round or an online match. Rain adds falling drops, a wet pitch and rain sound. Day has a bright sky and no floodlight glow.
- Four goal celebrations: corner run, knee slide, team group hug and jump. The scorer picks one at random on every goal.
- Online Quick Match: press PLAY QUICK MATCH and the Lobby Durable Object pairs you with another player. No code needed.
- Online Ranking: type your name and the winner of each online match goes on the board. The Board Durable Object keeps the top 50 players.
- Career screen now counts league titles too.

## Stage 7 (v1.4) — The skills

The players got new moves, the game got a practice room, and the league became a real career.

- Stepover: press SKILL with the ball to feint past a close rival. Nearby defenders are left behind for a moment. AI players use it too.
- Filtered pass: press THRU and, if the lane is open, the ball is threaded fast through the gap between defenders. New THROUGH BALLS and VOLLEYS rows in the stats.
- Volley: press SHOOT when a high ball drops near you to hit it first time out of the air. AI players volley too.
- Practice room: a penalty shootout (best of five, then sudden death, with the rival taking kicks too) and free kick practice (a wall of three, a new spot every time, goals and shots on the clock).
- Career season: your squad has five players with rating, age, goals and matches. Players grow after every match, young players and scorers grow more. At the end of the season you get prize money and a transfer window to sign and sell players. Your squad rating gives a small speed and accuracy boost on the pitch.

## Stage 8 (v1.5) — The trophies

The game got trophies with rewards, an online cup and a lot more life on the pitch.

- Trophies: 20 trophies in the CAREER screen, from FIRST KICK to WRAITH LEGEND. Each one shows its progress, its XP and its reward.
- XP and levels: every match and every trophy gives XP. Your profile levels up and the menu shows your level.
- Rewards: some trophies unlock new match balls. GOLD for your first win, NEON for 10 stepovers and EMBER for the cup. Pick your ball in the TROPHIES tab.
- Online cup: in the cup run press PLAY ONLINE and quick match finds a real player for that round. Win and you go through in your cup. Both players can play for their own cup in the same match.
- Result screen: shows your XP, the trophies you just won and the star player of the match.
- More life on the pitch: two new celebrations (fist pump and spin), a jump for headers, players who watch the ball, lean into a sprint and rest their hands on their knees when tired.
- Camera: a swoop in at kick off, a wider view near the goal, a zoom on the scorer during the goal show and a small kick on shots and post hits. A white flash on every goal.

## Stage 9 (v1.6) — The big one

The game got a new name and a full upgrade: new models, new animations, more graphics, Ultimate Team, a complete career mode and goal replays.

- New name: WRAITH FC. New title, logo mark WFC, menu, HUD, version file and docs.
- New player models: smooth bodies and faces, real proportions, clean kits with numbers, socks, boots, hair styles, keeper gloves and a captain armband.
- New animations: a real run cycle, a kick with wind up and follow through, a full stretch dive, celebrations with weight and smooth blending between every pose.
- More graphics: a richer grass texture, a WRAITH FC sign on the stands, fan flags, a film grade pass (vignette, contrast, grain) and a TV style scoreboard with a LIVE pill and a channel bug.
- Ultimate Team: bronze, silver and gold packs, 120 cards, a five player squad, chemistry, coins, card selling and Ultimate Team matches.
- Complete career mode: contracts with wages, training focus every round, an academy with young prospects, money in and out every round, board objectives with rewards, board trust, transfer offers, injuries, form, awards and a history of every season.
- Goal replays: every goal is shown again from a low tracking camera with a REPLAY badge.
- Spin move: hold sprint and press skill to do a full roulette.
- Aim marker for penalties and free kicks.

## Stage 10 (v1.7) — The world stage

The game got a third league, a Champions Cup, a World Cup, a deeper Ultimate Team and online co-op.

- Elite League: six new top clubs (Titan, Phoenix, Onyx, Lumen, Vortex and Kraken) and a third division. 18 clubs in three leagues: Elite, Night and Dawn. The last club of the Elite League goes down and the Night League champion goes up.
- Champions Cup: finish top two in the Elite League or win the Night League and you qualify for next season. Three knockout rounds against the best clubs: quarter final, semi final and final. Every win pays budget and the trophy adds reputation and a line in your history.
- World Cup: pick one of 8 nations and play a knockout run: quarter final, semi final and final. A draw goes to penalties. Your run is saved in the browser.
- Ultimate Team: two new packs (Rare Gold and Icon), 12 new Icon cards that link with every team mate, 192 cards in total, four chemistry styles (Balanced, Attack, Defense and Speed) and four SBC challenges that trade five cards for coins and a pack.
- Online 2v2 co-op: the host switches a room to 2v2 CO-OP. Both players play on the same team against the computer. The guest controls the team mate nearest to the ball.
- New animations: a lunge tackle pose, a keeper throw, a frustrated pose after a missed shot and an appeal to the ref after a foul.
- More graphics: LED boards flash on every goal, sprinting players kick up dust, shorts show the number and socks have a stripe.

## Stage 11 (v1.8) — The matchday

More life on the pitch and more to do around it.

- Snow mood: a fifth stadium mood with falling flakes, a white pitch and a cold sky.
- Referee: a referee in yellow and black runs with the play.
- Ultimate Team EVOLVE: spend coins to add +1 rating to a card, up to 3 times. A walkout glow for 88+ stars.
- SPEED SQUAD SBC: a new challenge that needs five fast cards.
- Club upgrades: buy stadium, training ground and youth academy levels with your budget. Three levels each.
- Online rank: Bronze, Silver, Gold and Legend tiers as you win online matches.
- Daily challenge: one small goal every day with a coin and XP reward.
- WORLD TOUR trophy: play in all five stadium moods.

## Stage 12 (v1.9) — Real world

The whole football world in your browser.

- 318 real clubs from 16 leagues: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Primeira Liga, Eredivisie, Brasileirao, Liga Profesional, MLS, Liga MX, Saudi Pro League, Super Lig, Pro League, Scottish Premiership and the Championship. Every club has its own crest, kit colors, kit pattern, city, rating and five players.
- 219 national teams: all 211 FIFA members plus 8 countries outside FIFA (Monaco, Vatican City, Marshall Islands, Kiribati, Tuvalu, Micronesia, Nauru and Palau), grouped by confederation: UEFA, CONMEBOL, CONCACAF, CAF, AFC and OFC.
- New pickers: league tabs, confederation tabs, a search box and a crest grid for the rival.
- Career mode with real leagues: full round-robin seasons, the champion qualifies for the Champions Cup, the bottom three lose board trust.
- World Cup with every country: pick any of the 219 nations.
- Ultimate Team: 3,192 cards from all 318 clubs plus 12 legends, five SBC challenges (CLUB XI, LEAGUE MIX, GOLD SQUAD, DREAM TEAM and SPEED SQUAD).
- New page title and description: WRAITH FC — Free 3D Football Game · Real Clubs & All Countries.

## Stage 13 (v1.10) — The dugout

Pick a game plan before the match and watch the team play it.

- Tactics: BALANCED, HIGH PRESS, COUNTER and ALL-OUT ATTACK in the solo picker, under the difficulty row, with a plain blurb for each plan.
- HIGH PRESS pushes the off-ball line higher, tackles from further and wins the ball more often, but sprinting drains 25% more stamina.
- COUNTER sits deeper when the rival has the ball, holds shape in the rival half instead of chasing and keeps the striker high to break fast.
- ALL-OUT ATTACK pushes the mid up with the striker and keeps the line high, leaving gaps at the back.
- The HUD shows the plan next to the difficulty, and the tactic carries into career rounds, cup ties, World Cup ties and Ultimate Team matches.

## Stage 14 (v1.11) — The edge

More control on the ball, in the dugout and in your ears.

- Finesse shot: hold SPRINT when you let go of SHOOT to curl a slower shot toward the far corner. Aim up or down to pick the side. AI strikers use it from a wide angle, and the match stats count it.
- Tactic changes in the pause menu: pause any solo, career, cup, World Cup, Champions Cup or Ultimate Team match and switch between BALANCED, HIGH PRESS, COUNTER and ALL-OUT ATTACK. The change starts at once, the HUD shows the new plan, and the next match keeps it.
- Sound mixer: a MIXER button on the menu with sliders for music, crowd and effects. Levels are saved in the browser and RESET puts them back to 100.
- Auto quality: the quality button cycles AUTO, HIGH and LOW. AUTO starts on high and drops to low by itself when the frame rate stays low. The pick is saved in the browser.
- Touch RUN button: touch players can hold RUN to sprint, do a spin move and bend a finesse shot.

## Stage 15 (v1.12) — The link-up

Quick passes, helpers and a lighter idle load.

- One-two: hold SPRINT and press PASS to give the ball and run into space. The return pass looks for the runner. AI players use it too when a rival is close, and the match stats count it.
- Assists: every goal remembers the pass or cross that set it up. The goal banner shows the assist, the stats count assists, and the star player is picked by goals and assists.
- Matchday sound: a short goal jingle after the horn, and a crowd groan with a commentary line when a shot goes wide.
- Faster idle: gamepad polling slows down when no pad is connected, the minimap reuses a cached pitch and updates at 30 fps, and the renderer stops while the tab is hidden.

## Stage 16 (v1.13) — The repo agent

A small autonomous agent that watches the repo and learns from its own results.

- Repo agent core in `src/agent.js`: OBSERVE, DECIDE, ACT and LEARN with plain rules. No LLM and no chatbot.
- Real checks: version spots, changelog, README notes, docs index, English docs, unit tests, dist build, checksums and memory health.
- Safe, idempotent actions: sync version files, build dist, refresh checksums, fix docs, re-run tests and repair memory.
- Learning: every outcome is saved in `.agent/memory.json`. An action that fails twice for the same check is blocked, and the score of each action follows its success rate.
- The main menu shows one light paper line with the last decision, the hit rate and the blocked count.

## Stage 17 (v1.14) — The repo agent, round two

The repo agent gets faster, checks more and learns sharper.

- New checks: package scripts for tests, build and the agent (`test_script`), and the stage card and lead line on `public/evolution.html` (`evolution_page`).
- New safe actions: `fix_test_script`, `add_evolution_page` and `tidy_memory` for expired blocks and old context stats.
- Learning: scores mix the Laplace rate, a recency-weighted rate and context-aware stats per check. A failure streak resets on success.
- Blocks now cool down: an action that fails twice waits 6 hours before a retry, and the cooldown doubles on more failures (up to 7 days). When the top action is blocked or shaky, the agent explores the next best action.
- Faster observation: unit test results are cached in `.agent/tests-cache.json` by a source fingerprint. Every cycle records its observation summary in memory.
- Status shows the recency rate and a confidence level and score for each action kind.

## Stage 18 (v1.15) — The repo agent, round three

The repo agent gets sharper rules, smarter memory and faster checks.

- New checks: `deps_pinned` (dependencies pinned to exact versions and in sync with the `package-lock.json` root) and `menu_line` (the light paper agent strip in `index.html` and the `panelLine` hook in `src/menu.js`).
- New safe actions: `pin_deps` pins loose specs to the locked version and syncs the lock root, and `fix_menu_line` repairs the menu strip and its hook.
- Learning: the learned rate blends the long-run context rate and the recency rate with weight `tries / (tries + 2)`. Recent trends fade toward 0.5 with a 7 day half-life.
- Retries and exploration: a block that finishes its cooldown becomes a retry probe marked in the report. When the top action is shaky, the agent explores the next clean action even if it was tried before.
- Cleaner rules: `CHANGELOG` must be newest first, README release notes need a bullet, and `tidy_memory` prunes old orphan trends.
- Faster observation: file reads are cached for the cycle and observation reports its own duration. `status` shows failure streaks and the next retry time.

## Stage 19 (v1.16) — The repo agent, round four

The repo agent checks the license, forgets old failures and shows more confidence.

- New check `license`: the README License section and the `LICENSE` file must both say MIT. New safe action `add_license` writes the MIT license file and repairs the README License section.
- Learning: old failure streaks expire after 7 days, so a failure from last week no longer forces exploration.
- Status shows per-context confidence next to per-kind confidence, and candidates in `decide` show their confidence level.
- Ties go to the action with fewer tries. Observation caches text hashes and reports the source fingerprint and a check summary.

## Stage 20 (v1.17) — The repo agent, round five

The repo agent guards the ignore rules, checks the built assets and learns with time.

- New check `gitignore`: `.gitignore` must keep build output, logs, local secrets and the agent cache out of git. New safe action `fix_gitignore` adds any missing rule.
- New check `dist_assets`: `dist/` must have all required files, and `build_dist` rebuilds when one is missing.
- Learning: the recency rate decays over the quiet time between outcomes before each new outcome lands, and failures older than 7 days no longer stack into a failure streak or a block.

## Stage 21 (v1.18) — The repo agent, round six

The repo agent checks the editor config, adds one when it is missing and explores with an optimism bonus.

- New check `editorconfig`: `.editorconfig` must keep shared editor rules (`root = true`, `charset = utf-8`, `end_of_line = lf`, `indent_style = space`, `indent_size = 2`, `insert_final_newline = true`). New safe action `add_editorconfig` writes `.editorconfig` when it is missing and reports an honest failure when the file exists but is incomplete.
- UCB exploration: every candidate in `decide` carries a `ucb` score with an optimism bonus that shrinks as the action gets tried, and `run_cycle` picks the clean alternative with the highest `ucb` when the top action is blocked or shaky.
- Real run: the agent rebuilt `dist/` for v1.18.0 and added `.editorconfig`.

## Stage 22 (v1.19) — The repo agent, round seven

The repo agent checks the package license and the README worker routes, and explores with a UCB1 log bonus.

- New check `package_license`: `package.json` must have `"license": "MIT"`. New safe action `fix_package_license` adds the field or fixes a wrong value and reports an honest failure when `LICENSE` is not MIT.
- New check `worker_docs`: the README Deploy section lists every route in `WORKER_ROUTES` and `worker/index.js` has each route. New safe action `fix_worker_docs` adds missing routes to the README.
- Learning: the `ucb` score now uses a classic UCB1 log term (`EXPLORE_C * base * sqrt(ln(total tries + 2) / (tries + 1))`), so the optimism bonus grows slowly with all outcomes and shrinks as an action gets tried.
- Real run: the agent rebuilt `dist/` for v1.19.0, added `"license": "MIT"` to `package.json` and added `/api/health` to the README.

## Stage 23 (v1.20) — The repo agent, round eight

The repo agent checks the Node version pins and moves the recency rate faster when an outcome flips.

- New check `node_version`: `.nvmrc` must pin Node `24` and `package.json` `engines.node` must be `>=24`. New safe action `fix_node_version` writes `.nvmrc`, adds or fixes `engines.node` after `license` in `package.json`, and reports an honest failure when `package.json` is missing or not valid JSON.
- Learning: the recency rate uses a flip boost (`FLIP_ALPHA = 0.5` instead of `RECENCY_ALPHA = 0.35`) when an outcome flips from the last one stored in the trend, so a win after a loss or a loss after a win moves the rate faster.
- Real run: the agent rebuilt `dist/` for v1.20.0 and pinned Node 24 in `.nvmrc` and `package.json`.

## Stage 24 (v1.21) — The repo agent, round nine

The repo agent checks the social preview tags in `index.html`, guards editor and OS files in `.gitignore`, and discounts old tries in its UCB bonus.

- New check `social_meta`: `index.html` must have `og:url` set to the live site URL, `og:image` set to the menu shot and `twitter:card` set to `summary_large_image`. New safe action `fix_social_meta` adds missing tags, fixes wrong values and reports an honest failure when `index.html` is missing or has no `</head>`.
- New ignore rules: `GITIGNORE_RULES` now also requires `.vscode/`, `.idea/` and `Thumbs.db`. `fix_gitignore` adds them when they are missing.
- Learning: new `effectiveTries(tries, last, now)` fades the tries used in the `ucb` optimism bonus with the same 7 day half-life as the recency rate, so an action that has not been tried in a while gets its optimism back. The plain score still fades as before.
- Real run: the agent rebuilt `dist/` for v1.21.0, added `.vscode/`, `.idea/` and `Thumbs.db` to `.gitignore`, added `og:url` and `og:image` to `index.html` and rebuilt `dist/` again.

## Stage 25 (v1.22) — The repo agent, round ten

The repo agent checks the package metadata, lowers the score of actions on a failure streak, and the Worker adds small security headers to every response.

- New check `package_meta`: `package.json` must have `homepage`, `repository` (`type: "git"` and the GitHub URL) and `bugs.url`. New safe action `fix_package_meta` adds the fields after `engines`, fixes wrong values and reports an honest failure when `package.json` is missing or not valid JSON.
- Learning: `decide` lowers the score by `STREAK_PENALTY = 0.1` per consecutive failure up to three failures, so a shaky action falls behind clean ones before it is blocked. A success clears the streak and the penalty.
- Worker: every response gets `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin` and `permissions-policy: camera=(), microphone=(), geolocation=()`. Existing headers are kept and WebSocket upgrades pass through.
- Real run: the agent rebuilt `dist/` for v1.22.0 and added `homepage`, `repository` and `bugs` to `package.json`.

## Stage 26 (v1.23) — The repo agent, round eleven

The repo agent checks the evolution page social tags and the Worker version, shows recent form, and makes confidence honest for shaky actions.

- New check `evolution_meta`: `public/evolution.html` must have `og:title`, `og:description`, `og:url` for the evolution page, `og:image` and `twitter:card`. New safe action `fix_evolution_meta` adds missing tags after the page description, fixes wrong values and reports an honest failure when the page is missing or has no `</head>`.
- Version sync: `version_sync` and `sync_version` now cover `wrangler.toml` (`APP_VERSION`), and the Worker `/api/health` returns that version from `env.APP_VERSION`.
- Status and learning: new `recentForm` shows the last 10 outcomes in `status`, and `confidence` drops with a failure streak by the same `STREAK_PENALTY` as the score, up to 30%.
- Real run: the agent rebuilt `dist/` for v1.23.0, added the five social meta tags to `public/evolution.html` and rebuilt `dist/` again.

## Try it

Open the game at the link in the README, or open `evolution.html` on the deployed site.
