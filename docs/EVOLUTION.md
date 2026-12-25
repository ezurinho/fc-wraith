# How FC Wraith grew

The game was built in three stages, like the "1 minute / 1 hour / 1 day" challenge. Each stage made it more alive.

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

## Try it

Open the game at the link in the README, or open `evolution.html` on the deployed site.
