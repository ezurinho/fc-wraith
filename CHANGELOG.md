# Changelog

All changes to WRAITH FC. Newest first. Older versions are in the git history and on the releases page.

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
