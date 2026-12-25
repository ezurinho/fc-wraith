# FC Wraith

**Pocket football. Full stadium.** A fast 5v5 football game that runs in the browser. No install, no download, no outside assets.

Play it here: **https://fc-wraith.ezurinho.workers.dev**

How it grew (stage 1 to 5): **https://fc-wraith.ezurinho.workers.dev/evolution.html**

![FC Wraith](docs/renders/01-menu.png)

## What is in the game

- **Night stadium in 3D**: mowing stripes, lines, goals with nets that move, LED boards, stands with a crowd that jumps and camera flashes, floodlights, a big screen with the live score and a starry sky.
- **Two teams of five**: keeper, two defenders, one mid and one striker. Your team mates and the rivals move on their own.
- **Ball physics**: gravity, bounce, roll, air drag, curve (spin), posts and crossbar, and a net that catches the ball.
- **Match rules**: kick off, goals, half time with side swap, full time, fouls and free kicks, added stats (possession, shots, on target, crosses, fouls, saves, passes, tackles).
- **Cross and header**: press X (or □) with the ball to swing a high cross into the box. The striker runs to meet it and can head it at goal. The keeper can come out and claim it.
- **Sprint with stamina**: hold sprint to run faster, but the blue stamina bar under the power bar goes down. When it is empty your legs are heavy. Rest to fill it back.
- **Smart keeper**: the keeper covers the near post, comes off his line for through balls and loose balls in the box, claims high crosses and throws the ball out fast.
- **Fouls and free kicks**: a late slide that hits a player away from the ball is a foul. The ref blows the whistle, the crowd boos, and the other team gets a free kick.
- **Four ways to play**:
  - **Solo match** vs the computer (Rookie, Pro or Legend).
  - **Cup run**: a knockout cup with 8 clubs. Win the quarter final, the semi final and the final to lift the Wraith Cup. A draw goes to penalties. Your run is saved in the browser.
  - **Local 2P** on one screen: keyboard + gamepad, or two gamepads.
  - **Online 1v1** with a 4-letter room code or a link. Host runs the match, guest sends input. Rooms run on a Cloudflare Durable Object. Either player can ask for a quick rematch, and the game reconnects by itself if the connection drops.
- **Career**: your record is saved in the browser. Matches, wins, draws, losses, goals, clean sheets, best win, cups, top scorer, clubs you played and your last 8 matches.
- **Three input types**: keyboard, gamepad (Xbox and PlayStation glyphs) and touch (stick + buttons).
- **Twelve clubs in two leagues** (Night League and Dawn League), each with its own crest, kit colors, kit pattern and player names.
- **Sound made in the browser**: menu music, match beat, crowd, claps and chants, boos, whistle, kicks, post hit, saves, goal horn and roar.
- **Live commentator**: short lines for kick off, crosses, headers, saves, fouls, free kicks, tired legs and the score as the clock runs.
- **Goal show**: goal camera, confetti, fireworks over the stands, net ripple, screen shake and a GOAL banner with the scorer and the minute.
- **HUD**: scoreboard, clock, active player card, power bar, stamina bar, commentary line, minimap and control hints that match the device you are using.
- **Auto update**: the page checks `version.json` and shows a RELOAD button when a new version is out.

## Controls

| Action | Keyboard (P1) | Keyboard (P2) | Gamepad (Xbox / PS) | Touch |
|---|---|---|---|---|
| Move | W A S D | Arrow keys | Left stick | Left stick |
| Pass | Space or J | , | A / ✕ | PASS |
| Shoot (hold for power) | K | . | B / ○ | SHOOT |
| Through ball | L or E | / | Y / △ | THRU |
| Cross (with ball) | X or F | ; | X / □ | SLIDE (turns into CROSS) |
| Slide tackle (no ball) | X or F | ; | X / □ | SLIDE |
| Switch player | Q or Tab | ' | LB / RB (L1 / R1) | SWAP |
| Sprint (uses stamina) | Left Shift | Right Shift | RT / R2 | (auto) |
| Pause | Esc or P | — | Start / Options | II button |

Tips: hold SHOOT to fill the power bar. Push the stick up or down while shooting to pick the far or near corner. Push left or right to bend the ball. With the ball, press X to cross into the box and your striker runs to meet it. On defense, press SLIDE to lunge at the ball. Hit the player and not the ball and the ref gives a free kick. Sprint is fast, but watch the blue stamina bar.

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

| Foul and free kick |
|---|
| ![Free kick](docs/renders/21-freekick.png) |

## Play online

1. Click **ONLINE 1v1** and then **CREATE ROOM**. You get a 4-letter code and a link.
2. Send the code or link to a friend. They open the link, or click **ONLINE 1v1** and type the code.
3. Pick your clubs. The host presses **START MATCH**.
4. After the match either player can press **REMATCH**. If the guest asks, the host starts the new match right away.
5. If the connection drops, the game reconnects by itself and the match keeps going. The other player sees a short "waiting for your friend" note instead of losing the game.

## Run it locally

```bash
npm install
npm run build      # builds dist/
npm start          # serves dist/ at http://127.0.0.1:5173
```

For online rooms locally, run the worker in a second terminal:

```bash
npm run rooms      # wrangler dev on http://127.0.0.1:8787 (serves the game + rooms)
```

Then open http://127.0.0.1:8787.

## Tests

```bash
npm test           # unit tests: physics, rules, AI, input mapping (no browser)
npm run test:e2e   # headless browser: solo, gameplay, cup, gamepad, local 2P, touch, online
npm run shots      # screenshots into shots/
npm run live       # check the live site (set LIVE_URL for another URL)
```

The online part of `test:e2e` needs `npm run rooms` running first. Set `ONLINE_URL` to test another URL. Run one part with `ONLY=solo`, `ONLY=gameplay`, `ONLY=cup`, `ONLY=gamepad`, `ONLY=local`, `ONLY=touch` or `ONLY=online`.

`npm run live` checks the live site: health, version, home page, evolution page, images and console errors.

## Deploy

The game and the rooms worker deploy together as one Cloudflare Worker with static assets.

```bash
CLOUDFLARE_API_TOKEN=... npm run deploy
```

This runs `wrangler deploy` with `wrangler.toml`. The worker serves `dist/` and handles `/api/room` and `/ws` for online rooms.

## How it is built

- **Rendering**: Three.js (WebGL). ACES tone mapping, soft shadows, bloom on high quality. Low quality turns bloom off and lowers the shadow map.
- **Simulation**: `src/match.js` runs at a fixed 60 Hz step. Players steer with acceleration and turn limits. AI reads roles, ball position and pressure to press, mark, pass, shoot or clear.
- **Ball**: `src/physics.js` is plain math with no rendering, so it is easy to test.
- **Players**: low-poly models built from simple shapes in `src/player.js`, with a run cycle, kick, slide, dive and celebration made in code.
- **Stadium**: `src/stadium.js` draws the pitch texture, goals, boards, stands, crowd (one instanced mesh with a small shader), floodlights and big screen.
- **Sound**: `src/audio.js` makes music, crowd and effects with WebAudio. No audio files.
- **Online**: `worker/index.js` is a Durable Object per room that relays messages. The host sends snapshots at 20 Hz. The guest sends input and renders interpolated snapshots. A player who reconnects replaces their old socket, so the match goes on. The client retries with a short backoff and pings the room to keep the link alive.
- **UI**: plain HTML, CSS and DOM. Fonts are Barlow and Barlow Condensed (SIL Open Font License), stored in `public/fonts`.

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
  career.js         career stats saved in the browser
  config.js         clubs, leagues, difficulty, lengths, constants
  crests.js         club crests as SVG
  utils.js          small math helpers
  styles.css        all UI styles
worker/index.js     Cloudflare Worker + Room Durable Object
scripts/            build, serve, deploy
tests/              unit, e2e, screenshots
docs/EVOLUTION.md   how the game grew (v1.0 -> v1.2)
```

## License

MIT. See [LICENSE](LICENSE).
