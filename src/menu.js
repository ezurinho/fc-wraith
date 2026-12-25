// Menus: main menu, team select, cup run, league season, career, controls, pause, result.
import { CLUBS, DIFFICULTY, LENGTHS, LEAGUES, THEMES, VERSION } from './config.js';
import { crestSvg } from './crests.js';
import { GLYPHS } from './input.js';
import { cupPath, playerOpponent, roundName, isFinal } from './cup.js';
import { DIVISIONS, sortTable, playerFixture } from './season.js';
import { squadRating, playerValue } from './squad.js';
import { levelInfo, trophyList, BALLS, ballUnlockTrophy } from './achievements.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function themeRow(sel, id) {
  const cur = THEMES.find((t) => t.id === sel.theme) || THEMES[0];
  return `<div class="panel-title">STADIUM</div>
    <div class="opt-row" id="${id}">${THEMES.map((t) => `<button class="pill ${t.id === cur.id ? 'sel' : ''}" data-theme="${t.id}" type="button">${t.label}</button>`).join('')}</div>
    <div class="opt-blurb">${cur.blurb}</div>`;
}

function bindTheme(body, app, rerender) {
  body.querySelectorAll('[data-theme]').forEach((el) => {
    el.addEventListener('click', () => {
      app.audio.ui();
      app.previewTheme(el.dataset.theme);
      rerender();
    });
  });
}

function statRow(label, val) {
  return `<div class="tc-stat"><span>${label}</span><span class="tc-bar"><i style="width:${val}%"></i></span><b>${val}</b></div>`;
}

export function teamCard(club, idx, selected) {
  return `<button class="team-card ${selected ? 'sel' : ''}" data-team="${idx}" type="button">
    <div class="tc-top">
      <span class="tc-crest">${crestSvg(club.crest)}</span>
      <span class="tc-meta"><span class="tc-name">${club.name}</span><span class="tc-city">${club.city} <em class="tc-league ${club.league}">${club.league === 'night' ? 'NIGHT' : 'DAWN'}</em></span></span>
    </div>
    <div class="tc-stats">${statRow('ATT', club.rating.att)}${statRow('MID', club.rating.mid)}${statRow('DEF', club.rating.def)}</div>
    <div class="tc-kit"><i style="background:${club.colors.primary}"></i><i style="background:${club.colors.secondary}"></i><i style="background:${club.colors.shorts}"></i></div>
  </button>`;
}

function leagueTabs(sel, id) {
  return `<div class="league-tabs" id="${id}">${LEAGUES.map((l) => `<button class="pill ${l.id === sel.league ? 'sel' : ''}" data-league="${l.id}" type="button">${l.name}</button>`).join('')}</div>`;
}

function clubsInLeague(league) {
  return CLUBS.map((c, i) => ({ c, i })).filter((x) => x.c.league === league);
}

export function controlsHtml() {
  const row = (a, k) => `<div class="ctrl-row"><span>${a}</span><kbd>${k}</kbd></div>`;
  return `
    <div class="ctrl-col">
      <h4>Keyboard · P1</h4>
      ${row('Move', 'W A S D')}
      ${row('Pass', 'SPACE / J')}
      ${row('Shoot (hold)', 'K')}
      ${row('Through ball (filtered)', 'L / E')}
      ${row('Skill move (stepover)', 'C / V')}
      ${row('Cross (with ball)', 'X / F')}
      ${row('Slide tackle (no ball)', 'X / F')}
      ${row('Switch player', 'Q / TAB')}
      ${row('Sprint (uses stamina)', 'SHIFT')}
      ${row('Pause', 'ESC / P')}
    </div>
    <div class="ctrl-col">
      <h4>Gamepad · Xbox / PS</h4>
      ${row('Move', 'LEFT STICK')}
      ${row('Pass', 'A / ✕')}
      ${row('Shoot (hold)', 'B / ○')}
      ${row('Through ball (filtered)', 'Y / △')}
      ${row('Skill move (stepover)', 'R3')}
      ${row('Cross (with ball)', 'X / □')}
      ${row('Slide tackle (no ball)', 'X / □')}
      ${row('Switch player', 'LB RB / L1 R1')}
      ${row('Sprint (uses stamina)', 'RT / R2')}
      ${row('Pause', 'START / OPTIONS')}
    </div>
    <div class="ctrl-col">
      <h4>Local 2P + Touch</h4>
      ${row('P2 move', 'ARROWS')}
      ${row('P2 pass', ',')}
      ${row('P2 shoot', '.')}
      ${row('P2 through', '/')}
      ${row('P2 skill', 'M')}
      ${row('P2 slide', ';')}
      ${row('P2 switch', "'")}
      ${row('P2 sprint', 'R-SHIFT')}
      <div class="ctrl-note">Touch: left stick to move, buttons on the right. Hold SHOOT to fill the power bar. The SLIDE button becomes CROSS when you have the ball. Press SKILL with the ball to do a stepover and leave a rival behind. Press SHOOT when the ball is in the air near you to hit a volley. THRU plays a filtered pass through the gap if one is open. Sprint drains the blue bar under the power bar. A late slide is a foul and gives a free kick. Two gamepads work too: P1 uses the first, P2 the second.</div>
    </div>`;
}

export function initMenu(app) {
  const input = app.input;
  $('ver-tag').textContent = `v${VERSION}`;
  $('controls-grid').innerHTML = controlsHtml();

  document.querySelectorAll('.menu-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.audio.resume();
      app.audio.uiBig();
      const action = btn.dataset.action;
      if (action === 'solo') app.openSelect('solo');
      else if (action === 'practice') app.openPractice();
      else if (action === 'season') app.openSeason();
      else if (action === 'cup') app.openCup();
      else if (action === 'local') app.openSelect('local');
      else if (action === 'online') app.openOnline();
      else if (action === 'stats') app.openStats();
      else if (action === 'controls') $('screen-controls').classList.remove('hidden');
    });
  });

  $('btn-sound-menu').addEventListener('click', () => {
    app.audio.resume();
    app.toggleSound();
  });
  $('btn-quality-menu').addEventListener('click', () => {
    app.audio.ui();
    app.toggleQuality();
  });
  $('btn-controls-close').addEventListener('click', () => {
    app.audio.ui();
    $('screen-controls').classList.add('hidden');
  });
  $('btn-select-back').addEventListener('click', () => {
    app.audio.ui();
    app.goMenu();
  });
  $('btn-cup-back').addEventListener('click', () => {
    app.audio.ui();
    app.goMenu();
  });
  $('btn-season-back').addEventListener('click', () => {
    app.audio.ui();
    app.goMenu();
  });
  $('btn-practice-back').addEventListener('click', () => {
    app.audio.ui();
    app.goMenu();
  });
  $('btn-stats-back').addEventListener('click', () => {
    app.audio.ui();
    app.goMenu();
  });
  $('btn-online-back').addEventListener('click', () => {
    app.audio.ui();
    app.leaveOnline();
  });

  // pause
  $('btn-pause').addEventListener('click', () => app.pause());
  $('btn-mute').addEventListener('click', () => { app.audio.resume(); app.toggleSound(); });
  $('btn-resume').addEventListener('click', () => { app.audio.ui(); app.resume(); });
  $('btn-restart').addEventListener('click', () => { app.audio.uiBig(); app.restart(); });
  $('btn-pause-controls').addEventListener('click', () => { app.audio.ui(); $('screen-controls').classList.remove('hidden'); });
  $('btn-quit').addEventListener('click', () => { app.audio.ui(); app.quitToMenu(); });

  // result
  $('btn-rematch').addEventListener('click', () => { app.audio.uiBig(); app.rematch(); });
  $('btn-change-teams').addEventListener('click', () => { app.audio.ui(); app.changeTeams(); });
  $('btn-result-menu').addEventListener('click', () => { app.audio.ui(); app.quitToMenu(); });

  // keyboard shortcuts for pause / confirm
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (app.state === 'match') {
        if (app.paused) app.resume(); else app.pause();
      } else if (!$('screen-controls').classList.contains('hidden')) {
        $('screen-controls').classList.add('hidden');
      }
    }
  });
}

export function updateMenuChips(app) {
  $('btn-sound-menu').textContent = `SOUND: ${app.audio.muted ? 'OFF' : 'ON'}`;
  $('btn-quality-menu').textContent = `QUALITY: ${app.quality.toUpperCase()}`;
  $('btn-mute').classList.toggle('off', app.audio.muted);
  const c = app.career;
  const line = $('menu-career');
  if (line) {
    const s = app.season;
    const seasonTxt = s && !s.done ? ` · SEASON R${s.round + 1}` : '';
    const lv = levelInfo((app.profile && app.profile.xp) || 0).level;
    if (c && c.matches > 0) {
      line.textContent = `CAREER: ${c.matches} MATCH${c.matches === 1 ? '' : 'ES'} · ${c.wins} WIN${c.wins === 1 ? '' : 'S'}${c.cups ? ` · ${c.cups} CUP${c.cups === 1 ? '' : 'S'}` : ''}${seasonTxt} · LV ${lv}`;
    } else {
      line.textContent = s && !s.done ? `SEASON: ROUND ${s.round + 1} OF ${s.fixtures.length} · LV ${lv}` : `No install. No download. Just play. · LV ${lv}`;
    }
  }
}

export function updatePadPill(app) {
  const pads = app.input.connectedPads();
  const pill = $('pad-pill');
  const txt = $('pad-pill-text');
  if (pads.length) {
    const kind = pads[0].padKind === 'ps' ? 'PlayStation' : 'Xbox';
    txt.textContent = pads.length > 1 ? `${pads.length} gamepads ready` : `${kind} gamepad ready`;
    pill.classList.add('pad-on');
  } else {
    txt.textContent = 'Keyboard ready';
    pill.classList.remove('pad-on');
  }
}

// ---------- team select ----------
export function renderSelect(app, mode) {
  const body = $('select-body');
  const sel = app.selection;
  const kicker = $('select-kicker');
  const title = $('select-title');
  const step = $('select-step');

  if (mode === 'solo') {
    kicker.textContent = 'SOLO MATCH';
    title.textContent = 'CHOOSE YOUR CLUB';
    step.textContent = 'VS COMPUTER';
    body.className = 'select-body';
    const home = CLUBS[sel.home];
    const away = CLUBS[sel.away];
    body.innerHTML = `
      <div class="panel">
        <div class="panel-title">YOUR CLUB <small>Pick the team you control</small></div>
        ${leagueTabs(sel, 'league-tabs')}
        <div class="team-grid" id="grid-home">${clubsInLeague(sel.league).map(({ c, i }) => teamCard(c, i, i === sel.home)).join('')}</div>
      </div>
      <div class="panel">
        <div class="panel-title">RIVAL <small>The computer plays as this club</small></div>
        <div class="rival-row" id="rival-row">
          ${CLUBS.map((c, i) => `<button class="rival-btn ${i === sel.away ? 'sel' : ''}" data-rival="${i}" type="button" title="${c.name}">${crestSvg(c.crest)}</button>`).join('')}
          <button class="rival-btn random ${sel.away === -1 ? 'sel' : ''}" data-rival="-1" type="button" title="Random rival">?</button>
        </div>
        <div class="panel-title" style="margin-top:6px">DIFFICULTY</div>
        <div class="opt-row" id="diff-row">
          ${Object.values(DIFFICULTY).map((d) => `<button class="pill ${d.id === sel.difficulty ? 'sel' : ''}" data-diff="${d.id}" type="button">${d.label}</button>`).join('')}
        </div>
        <div class="opt-blurb" id="diff-blurb">${DIFFICULTY[sel.difficulty].blurb}</div>
        <div class="panel-title">MATCH LENGTH</div>
        <div class="opt-row" id="len-row">
          ${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}
        </div>
        ${themeRow(sel, 'theme-row')}
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${home.short}<span class="vs">VS</span>${sel.away === -1 ? 'RANDOM' : away.short}<span class="tc-crest" style="width:34px;height:34px">${crestSvg(sel.away === -1 ? CLUBS[(sel.home + 1) % CLUBS.length].crest : away.crest)}</span></div>
          <button class="btn-primary" id="btn-kickoff" type="button">KICK OFF</button>
        </div>
      </div>`;

    body.querySelectorAll('#league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        if (CLUBS[sel.home].league !== sel.league) {
          const first = clubsInLeague(sel.league)[0].i;
          sel.home = first;
          if (sel.away === sel.home) sel.away = (sel.home + 1) % CLUBS.length;
        }
        renderSelect(app, 'solo');
      });
    });
    body.querySelectorAll('#grid-home .team-card').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.home = Number(el.dataset.team);
        if (sel.away === sel.home) sel.away = (sel.home + 1) % CLUBS.length;
        renderSelect(app, 'solo');
      });
    });
    body.querySelectorAll('#rival-row .rival-btn').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.away = Number(el.dataset.rival);
        renderSelect(app, 'solo');
      });
    });
    body.querySelectorAll('#diff-row .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.difficulty = el.dataset.diff;
        renderSelect(app, 'solo');
      });
    });
    body.querySelectorAll('#len-row .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.length = el.dataset.len;
        renderSelect(app, 'solo');
      });
    });
    bindTheme(body, app, () => renderSelect(app, 'solo'));
    $('btn-kickoff').addEventListener('click', () => {
      app.audio.uiBig();
      app.startMatch({ mode: 'solo' });
    });
  } else if (mode === 'local') {
    kicker.textContent = 'LOCAL 2P';
    title.textContent = 'PICK TWO CLUBS';
    step.textContent = 'P1 KEYBOARD · P2 GAMEPAD / KEYS';
    body.className = 'select-body two-col';
    const p1 = CLUBS[sel.home];
    const p2 = CLUBS[sel.away];
    const col = (who, teamIdx, club, label) => `
      <div class="panel">
        <div class="panel-title">${label} <small>${who === 1 ? 'Keyboard: WASD + Space / K / L / X' : 'Gamepad 1, or arrows + , . / ; \''}</small></div>
        <div class="team-grid small" data-who="${who}">${clubsInLeague(sel.league).map(({ c, i }) => teamCard(c, i, i === teamIdx)).join('')}</div>
      </div>`;
    body.innerHTML = `
      <div class="panel" style="grid-column:1/-1;flex-direction:row;align-items:center;flex-wrap:wrap;gap:12px">
        <div class="panel-title" style="margin:0">LEAGUE</div>
        ${leagueTabs(sel, 'league-tabs')}
        <span class="online-note" style="margin-left:auto">${LEAGUES.find((l) => l.id === sel.league).blurb}</span>
      </div>
      ${col(1, sel.home, p1, 'PLAYER 1 CLUB')}
      ${col(2, sel.away, p2, 'PLAYER 2 CLUB')}
      <div class="panel" style="grid-column:1/-1;flex-direction:row;align-items:center;flex-wrap:wrap;gap:14px">
        <div class="panel-title" style="margin:0">LENGTH</div>
        <div class="opt-row" id="len-row">
          ${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}
        </div>
        <div class="matchup-mini" style="margin-left:auto"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(p1.crest)}</span>${p1.short}<span class="vs">VS</span>${p2.short}<span class="tc-crest" style="width:34px;height:34px">${crestSvg(p2.crest)}</span></div>
        <button class="btn-primary" id="btn-kickoff" type="button">KICK OFF</button>
      </div>`;
    body.querySelectorAll('#league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        const list = clubsInLeague(sel.league);
        if (CLUBS[sel.home].league !== sel.league) sel.home = list[0].i;
        if (CLUBS[sel.away].league !== sel.league || sel.away === sel.home) sel.away = list.find((x) => x.i !== sel.home).i;
        renderSelect(app, 'local');
      });
    });
    body.querySelectorAll('.team-grid').forEach((grid) => {
      const who = Number(grid.dataset.who);
      grid.querySelectorAll('.team-card').forEach((el) => {
        el.addEventListener('click', () => {
          app.audio.ui();
          const idx = Number(el.dataset.team);
          if (who === 1) {
            if (idx === sel.away) sel.away = sel.home;
            sel.home = idx;
          } else {
            if (idx === sel.home) sel.home = sel.away;
            sel.away = idx;
          }
          renderSelect(app, 'local');
        });
      });
    });
    body.querySelectorAll('#len-row .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.length = el.dataset.len;
        renderSelect(app, 'local');
      });
    });
    $('btn-kickoff').addEventListener('click', () => {
      app.audio.uiBig();
      app.startMatch({ mode: 'local' });
    });
  }
}

// ---------- pause / result ----------
export function showPause(app) {
  const m = app.match;
  $('pause-score').textContent = `${m.teams[0].club.short} ${m.teams[0].score} : ${m.teams[1].score} ${m.teams[1].club.short}`;
  $('screen-pause').classList.remove('hidden');
}
export function hidePause() { $('screen-pause').classList.add('hidden'); }

export function showResult(app, info = {}) {
  const m = app.match;
  const [h, a] = m.teams;
  $('result-kicker').textContent = info.kicker || 'FULL TIME';
  $('result-title').textContent = info.title || 'FULL TIME';
  $('res-crest-home').innerHTML = crestSvg(h.club.crest);
  $('res-crest-away').innerHTML = crestSvg(a.club.crest);
  $('res-name-home').textContent = h.club.short;
  $('res-name-away').textContent = a.club.short;
  $('res-score-home').textContent = String(h.score);
  $('res-score-away').textContent = String(a.score);
  const poss = m.possession();
  const rows = [
    ['POSSESSION', `${poss[0]}%`, `${poss[1]}%`, poss[0], poss[1]],
    ['SHOTS', h.stats.shots, a.stats.shots, h.stats.shots, a.stats.shots],
    ['ON TARGET', h.stats.onTarget, a.stats.onTarget, h.stats.onTarget, a.stats.onTarget],
    ['PASSES', h.stats.passes, a.stats.passes, h.stats.passes, a.stats.passes],
    ['SAVES', h.stats.saves, a.stats.saves, h.stats.saves, a.stats.saves],
    ['TACKLES', h.stats.tackles, a.stats.tackles, h.stats.tackles, a.stats.tackles],
    ['CROSSES', h.stats.crosses || 0, a.stats.crosses || 0, h.stats.crosses || 0, a.stats.crosses || 0],
    ['THROUGH BALLS', h.stats.through || 0, a.stats.through || 0, h.stats.through || 0, a.stats.through || 0],
    ['VOLLEYS', h.stats.volleys || 0, a.stats.volleys || 0, h.stats.volleys || 0, a.stats.volleys || 0],
    ['FOULS', h.stats.fouls || 0, a.stats.fouls || 0, h.stats.fouls || 0, a.stats.fouls || 0],
  ];
  $('result-stats').innerHTML = rows.map(([label, l, r, ln, rn]) => {
    const total = Math.max(1, Number(ln) + Number(rn));
    const lp = Math.round((Number(ln) / total) * 100);
    return `<div class="rstat"><b>${l}</b><span class="rbar"><i style="width:${lp}%"></i></span><span class="rl">${label}</span><span class="rbar r"><i style="width:${100 - lp}%"></i></span><b>${r}</b></div>`;
  }).join('');
  $('result-stats').classList.toggle('hidden', !!info.hideStats);
  $('result-note').textContent = info.note || '';
  const starEl = $('result-star');
  if (starEl) {
    const local = app.localTeam ?? 0;
    const map = new Map();
    for (const g of m.goalLog || []) if (g.team === local) map.set(g.name, (map.get(g.name) || 0) + 1);
    let best = null;
    for (const [name, goals] of map) if (!best || goals > best.goals) best = { name, goals };
    starEl.innerHTML = best ? `<span class="star-mark">★</span> STAR PLAYER <b>${esc(best.name)}</b> <span>${best.goals} GOAL${best.goals === 1 ? '' : 'S'}</span>` : '';
    starEl.classList.toggle('hidden', !best);
  }
  const trEl = $('result-trophies');
  if (trEl) {
    const parts = [];
    if (info.xpGain) parts.push(`<span class="rx-xp">+${info.xpGain} XP</span>`);
    if (info.leveledUp) parts.push(`<span class="rx-level">LEVEL ${info.level}!</span>`);
    for (const t of info.trophies || []) {
      parts.push(`<span class="rx-trophy ${t.tier}"><b>★ ${esc(t.name)}</b>${t.xp ? ` +${t.xp} XP` : ''}${t.reward ? ` · ${t.reward.ball.toUpperCase()} BALL` : ''}</span>`);
    }
    trEl.innerHTML = parts.join('');
    trEl.classList.toggle('hidden', parts.length === 0);
  }
  $('btn-rematch').textContent = info.primaryLabel || 'REMATCH';
  $('btn-rematch').disabled = !!info.rematchDisabled;
  $('btn-change-teams').classList.toggle('hidden', !!info.hideChange);
  $('screen-result').classList.remove('hidden');
}
export function hideResult() { $('screen-result').classList.add('hidden'); }

// ---------- cup run ----------
export function renderCup(app) {
  const body = $('cup-body');
  const sel = app.selection;
  const cup = app.cup;
  const step = $('cup-step');
  if (!cup) {
    step.textContent = '8 CLUBS · 3 ROUNDS';
    body.className = 'select-body';
    const home = CLUBS[sel.home];
    body.innerHTML = `
      <div class="panel">
        <div class="panel-title">YOUR CLUB <small>Pick the club you lead</small></div>
        ${leagueTabs(sel, 'cup-league-tabs')}
        <div class="team-grid" id="cup-grid">${clubsInLeague(sel.league).map(({ c, i }) => teamCard(c, i, i === sel.home)).join('')}</div>
      </div>
      <div class="panel">
        <div class="panel-title">HOW IT WORKS <small>Win or go home</small></div>
        <p class="online-note">8 clubs. Three rounds: quarter final, semi final and the final. Win every match to lift the cup. A draw goes to penalties. Play the computer, or press PLAY ONLINE in any round to face a real player.</p>
        <div class="panel-title">DIFFICULTY</div>
        <div class="opt-row" id="cup-diff-row">${Object.values(DIFFICULTY).map((d) => `<button class="pill ${d.id === sel.difficulty ? 'sel' : ''}" data-diff="${d.id}" type="button">${d.label}</button>`).join('')}</div>
        <div class="opt-blurb" id="cup-diff-blurb">${DIFFICULTY[sel.difficulty].blurb}</div>
        <div class="panel-title">MATCH LENGTH</div>
        <div class="opt-row" id="cup-len-row">${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}</div>
        ${themeRow(sel, 'cup-theme-row')}
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${home.short}<span class="vs">+7</span>RIVALS</div>
          <button class="btn-primary" id="btn-cup-start" type="button">START CUP</button>
        </div>
      </div>`;
    body.querySelectorAll('#cup-league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        if (CLUBS[sel.home].league !== sel.league) sel.home = clubsInLeague(sel.league)[0].i;
        renderCup(app);
      });
    });
    body.querySelectorAll('#cup-grid .team-card').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.home = Number(el.dataset.team); renderCup(app); });
    });
    body.querySelectorAll('#cup-diff-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.difficulty = el.dataset.diff; renderCup(app); });
    });
    body.querySelectorAll('#cup-len-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.length = el.dataset.len; renderCup(app); });
    });
    bindTheme(body, app, () => renderCup(app));
    $('btn-cup-start').addEventListener('click', () => { app.audio.uiBig(); app.startNewCup(); });
    return;
  }
  const rows = cupPath(cup);
  const myClub = CLUBS[cup.club];
  const opp = cup.alive && !cup.champion ? CLUBS[playerOpponent(cup)] : null;
  const diff = DIFFICULTY[sel.difficulty] || DIFFICULTY.pro;
  const len = LENGTHS.find((l) => l.id === sel.length) || LENGTHS[1];
  step.textContent = cup.champion ? 'CHAMPIONS' : cup.alive ? roundName(cup) : 'KNOCKED OUT';
  body.className = 'select-body';
  const pathHtml = rows.map((r) => `
    <div class="cup-row ${r.next ? 'next' : ''} ${r.done ? (r.won ? 'won' : 'lost') : ''}">
      <span class="cup-round">${r.short}</span>
      <span class="cup-opp">${r.opp >= 0 ? `<span class="cup-crest">${crestSvg(CLUBS[r.opp].crest)}</span>${CLUBS[r.opp].short}` : '—'}</span>
      <span class="cup-res">${r.done ? `${r.gf}-${r.ga}${r.pens ? ' PENS' : ''}` : r.next ? 'NEXT' : '—'}</span>
    </div>`).join('');
  const teamsHtml = cup.winners.map((i) => `<span class="cup-team ${i === cup.club ? 'me' : ''}"><span class="cup-crest">${crestSvg(CLUBS[i].crest)}</span>${CLUBS[i].short}</span>`).join('');
  let right;
  if (cup.champion) {
    right = `
      <div class="panel cup-final">
        <div class="cup-trophy">★</div>
        <div class="panel-title">CHAMPIONS! <small>${myClub.name}</small></div>
        <p class="online-note">You won all three rounds and lifted the Wraith Cup with ${myClub.name}. The city is yours.</p>
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(myClub.crest)}</span>${myClub.short}<span class="vs">★</span>CUP WINNERS</div>
          <button class="btn-primary" id="btn-cup-new" type="button">NEW CUP</button>
        </div>
      </div>`;
  } else if (cup.alive) {
    right = `
      <div class="panel">
        <div class="panel-title">${roundName(cup)} <small>${isFinal(cup) ? 'Win this and you lift the cup' : 'Win and you go through'}</small></div>
        <div class="cup-next">
          <div class="cup-next-team"><span class="cup-crest big">${crestSvg(myClub.crest)}</span><b>${myClub.short}</b></div>
          <span class="vs">VS</span>
          <div class="cup-next-team"><span class="cup-crest big">${crestSvg(opp.crest)}</span><b>${opp.short}</b></div>
        </div>
        <div class="opt-blurb">${opp.name} · ${opp.city} · ${diff.label} · ${len.label}</div>
        <p class="online-note">Play the computer, or press PLAY ONLINE and quick match finds a real player for this round.</p>
        <div class="select-foot">
          <button class="btn-ghost" id="btn-cup-new" type="button">NEW CUP</button>
          <button class="btn-ghost" id="btn-cup-online" type="button">PLAY ONLINE</button>
          <button class="btn-primary" id="btn-cup-play" type="button">PLAY ${roundName(cup)}</button>
        </div>
      </div>`;
  } else {
    const last = cup.history[cup.history.length - 1];
    right = `
      <div class="panel">
        <div class="panel-title">KNOCKED OUT <small>${myClub.name}</small></div>
        <p class="online-note">You went out in the ${last.round.toLowerCase()}. Start a new cup and go again.</p>
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(myClub.crest)}</span>${myClub.short}<span class="vs">OUT</span>${CLUBS[last.opp].short}</div>
          <button class="btn-primary" id="btn-cup-new" type="button">NEW CUP</button>
        </div>
      </div>`;
  }
  body.innerHTML = `
    <div class="panel">
      <div class="panel-title">YOUR RUN <small>${myClub.name}</small></div>
      <div class="cup-path">${pathHtml}</div>
      <div class="panel-title" style="margin-top:6px">STILL IN THE CUP</div>
      <div class="cup-teams">${teamsHtml}</div>
    </div>
    ${right}`;
  const newBtn = $('btn-cup-new');
  if (newBtn) newBtn.addEventListener('click', () => { app.audio.ui(); app.abandonCup(); });
  const playBtn = $('btn-cup-play');
  if (playBtn) playBtn.addEventListener('click', () => { app.audio.uiBig(); app.startCupMatch(); });
  const onlineBtn = $('btn-cup-online');
  if (onlineBtn) onlineBtn.addEventListener('click', () => { app.audio.uiBig(); app.startCupOnline(); });
}

// ---------- league season ----------
export function renderSeason(app) {
  const body = $('season-body');
  const sel = app.selection;
  const s = app.season;
  const step = $('season-step');
  if (!s) {
    step.textContent = '6 CLUBS · 5 ROUNDS';
    body.className = 'select-body';
    const home = CLUBS[sel.home];
    const div = sel.division === 'dawn' ? 'dawn' : 'night';
    const divInfo = DIVISIONS.find((d) => d.id === div) || DIVISIONS[0];
    body.innerHTML = `
      <div class="panel">
        <div class="panel-title">YOUR CLUB <small>Pick the club you lead</small></div>
        ${leagueTabs(sel, 'season-league-tabs')}
        <div class="team-grid" id="season-grid">${clubsInLeague(sel.league).map(({ c, i }) => teamCard(c, i, i === sel.home)).join('')}</div>
      </div>
      <div class="panel">
        <div class="panel-title">HOW IT WORKS <small>Five rounds, one table</small></div>
        <p class="online-note">Six clubs play each other once. Win for 3 points, draw for 1. Win the Dawn League and you go up to the Night League. Finish last in the Night League and you go down. Your players grow after every match, and at the end of the season you get a budget to sign new players. Your season is saved in the browser.</p>
        <div class="panel-title">DIVISION</div>
        <div class="opt-row" id="season-div-row">${DIVISIONS.map((d) => `<button class="pill ${d.id === div ? 'sel' : ''}" data-div="${d.id}" type="button">${d.name}</button>`).join('')}</div>
        <div class="opt-blurb">${divInfo.blurb}</div>
        <div class="panel-title">DIFFICULTY</div>
        <div class="opt-row" id="season-diff-row">${Object.values(DIFFICULTY).map((d) => `<button class="pill ${d.id === sel.difficulty ? 'sel' : ''}" data-diff="${d.id}" type="button">${d.label}</button>`).join('')}</div>
        <div class="opt-blurb">${DIFFICULTY[sel.difficulty].blurb}</div>
        <div class="panel-title">MATCH LENGTH</div>
        <div class="opt-row" id="season-len-row">${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}</div>
        ${themeRow(sel, 'season-theme-row')}
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${home.short}<span class="vs">+5</span>RIVALS</div>
          <button class="btn-primary" id="btn-season-start" type="button">START SEASON</button>
        </div>
      </div>`;
    body.querySelectorAll('#season-league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        if (CLUBS[sel.home].league !== sel.league) sel.home = clubsInLeague(sel.league)[0].i;
        renderSeason(app);
      });
    });
    body.querySelectorAll('#season-grid .team-card').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.home = Number(el.dataset.team); renderSeason(app); });
    });
    body.querySelectorAll('#season-div-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.division = el.dataset.div; renderSeason(app); });
    });
    body.querySelectorAll('#season-diff-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.difficulty = el.dataset.diff; renderSeason(app); });
    });
    body.querySelectorAll('#season-len-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.length = el.dataset.len; renderSeason(app); });
    });
    bindTheme(body, app, () => renderSeason(app));
    $('btn-season-start').addEventListener('click', () => { app.audio.uiBig(); app.startNewSeason(div); });
    return;
  }
  const sorted = sortTable(s.table);
  const fx = playerFixture(s);
  const myClub = CLUBS[s.club];
  const div = DIVISIONS.find((d) => d.id === s.division) || DIVISIONS[0];
  step.textContent = s.done ? 'SEASON OVER' : `ROUND ${s.round + 1} / ${s.fixtures.length}`;
  body.className = 'select-body';
  const head = `<div class="tbl-row tbl-head"><span class="tbl-pos">#</span><span class="tbl-club">CLUB</span><span class="tbl-n">P</span><span class="tbl-n">W</span><span class="tbl-n">D</span><span class="tbl-n">L</span><span class="tbl-n">GD</span><span class="tbl-pts">PTS</span></div>`;
  const rows = sorted.map((r, i) => {
    const c = CLUBS[r.club];
    const gd = r.gf - r.ga;
    const posCls = i === 0 ? 'top' : i === sorted.length - 1 ? 'bottom' : '';
    return `<div class="tbl-row ${r.club === s.club ? 'me' : ''} ${posCls}">
      <span class="tbl-pos">${i + 1}</span>
      <span class="tbl-club"><span class="cup-crest">${crestSvg(c.crest)}</span>${c.short}</span>
      <span class="tbl-n">${r.played}</span><span class="tbl-n">${r.w}</span><span class="tbl-n">${r.d}</span><span class="tbl-n">${r.l}</span>
      <span class="tbl-n">${gd > 0 ? '+' : ''}${gd}</span><span class="tbl-pts">${r.pts}</span>
    </div>`;
  }).join('');
  let right;
  if (s.done) {
    const outTitle = s.outcome === 'champion' ? 'CHAMPIONS!' : s.outcome === 'relegated' ? 'RELEGATED' : 'SEASON OVER';
    const outNote = s.outcome === 'champion'
      ? (s.nextDivision !== s.division ? `You won the ${div.name} and go up to the Night League next season.` : `You won the ${div.name} with ${myClub.name}.`)
      : s.outcome === 'relegated' ? 'You finished last in the Night League. Next season you play in the Dawn League.'
      : `You finished ${s.position + 1} of 6 in the ${div.name}.`;
    const nextDiv = DIVISIONS.find((d) => d.id === s.nextDivision) || div;
    right = `<div class="panel cup-final">
      <div class="cup-trophy">${s.outcome === 'champion' ? '★' : s.outcome === 'relegated' ? '↓' : '●'}</div>
      <div class="panel-title">${outTitle} <small>${myClub.name}</small></div>
      <p class="online-note">${outNote}</p>
      <div class="opt-blurb">Next season: ${nextDiv.name} · Season ${(s.seasonNo || 1) + 1}</div>
      <div class="select-foot">
        <button class="btn-ghost" id="btn-season-new" type="button">NEW SEASON</button>
        <button class="btn-primary" id="btn-season-next" type="button">NEXT SEASON</button>
      </div>
    </div>`;
  } else {
    const opp = CLUBS[fx.opp];
    const diff = DIFFICULTY[sel.difficulty] || DIFFICULTY.pro;
    const len = LENGTHS.find((l) => l.id === sel.length) || LENGTHS[1];
    right = `<div class="panel">
      <div class="panel-title">ROUND ${s.round + 1} <small>${div.name}</small></div>
      <div class="cup-next">
        <div class="cup-next-team"><span class="cup-crest big">${crestSvg(myClub.crest)}</span><b>${myClub.short}</b></div>
        <span class="vs">VS</span>
        <div class="cup-next-team"><span class="cup-crest big">${crestSvg(opp.crest)}</span><b>${opp.short}</b></div>
      </div>
      <div class="opt-blurb">${opp.name} · ${opp.city} · ${diff.label} · ${len.label}</div>
      ${themeRow(sel, 'season-theme-row')}
      <div class="select-foot">
        <button class="btn-ghost" id="btn-season-new" type="button">NEW SEASON</button>
        <button class="btn-primary" id="btn-season-play" type="button">PLAY ROUND ${s.round + 1}</button>
      </div>
    </div>`;
  }
  const squad = s.squad || [];
  const squadRows = squad.map((p, i) => `<div class="squad-row">
      <span class="sq-role">${p.role}</span>
      <span class="sq-name">${p.name}</span>
      <span class="sq-meta">${p.age}y · ${p.goals}G · ${p.apps}P</span>
      <span class="sq-rating">${Math.round(p.rating)}</span>
      ${s.done ? `<button class="sq-btn" data-sell="${i}" type="button">SELL ${playerValue(p)}</button>` : ''}
    </div>`).join('');
  const market = s.market || [];
  const marketHtml = s.done && market.length ? `<div class="panel">
      <div class="panel-title">TRANSFERS <small>Budget ${s.budget ?? 0}</small></div>
      <p class="online-note">Sign a player and he takes the place of the weakest player in the same role. Sell a player to make money and bring in a young kid from the academy.</p>
      <div class="market-list">${market.map((o) => `<div class="market-row">
        <span class="sq-role">${o.role}</span>
        <span class="sq-name">${o.name}</span>
        <span class="sq-meta">${o.age}y</span>
        <span class="sq-rating">${o.rating}</span>
        <button class="sq-btn buy" data-sign="${o.id}" type="button" ${(s.budget ?? 0) < o.price ? 'disabled' : ''}>SIGN ${o.price}</button>
      </div>`).join('')}</div>
    </div>` : '';
  body.innerHTML = `
    <div class="panel">
      <div class="panel-title">${div.name} <small>Season ${s.seasonNo || 1} · ${myClub.name}</small></div>
      <div class="tbl">${head}${rows}</div>
      <div class="tbl-key"><span><i class="dot top"></i>${s.division === 'dawn' ? 'Champion · goes up' : 'Champion'}</span><span><i class="dot bottom"></i>${s.division === 'night' ? 'Last · goes down' : 'Last place'}</span></div>
      <div class="panel-title squad-title">SQUAD <small>Rating ${squadRating(squad)} · Budget ${s.budget ?? 0}</small></div>
      <div class="squad-list">${squadRows}</div>
    </div>
    <div class="season-right">${right}${marketHtml}</div>`;
  bindTheme(body, app, () => renderSeason(app));
  const newBtn = $('btn-season-new');
  if (newBtn) newBtn.addEventListener('click', () => { app.audio.ui(); app.abandonSeason(); });
  const playBtn = $('btn-season-play');
  if (playBtn) playBtn.addEventListener('click', () => { app.audio.uiBig(); app.startSeasonMatch(); });
  const nextBtn = $('btn-season-next');
  if (nextBtn) nextBtn.addEventListener('click', () => { app.audio.uiBig(); app.nextSeason(); });
  body.querySelectorAll('[data-sign]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.seasonSign(Number(el.dataset.sign)); });
  });
  body.querySelectorAll('[data-sell]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.seasonSell(Number(el.dataset.sell)); });
  });
}


// ---------- practice ----------
export function renderPractice(app) {
  const body = $('practice-body');
  const sel = app.selection;
  const home = CLUBS[sel.home];
  const diff = DIFFICULTY[sel.difficulty] || DIFFICULTY.pro;
  body.className = 'select-body';
  body.innerHTML = `
    <div class="panel">
      <div class="panel-title">PENALTIES <small>Best of five, then sudden death</small></div>
      <p class="online-note">You take five kicks. Aim with the stick, hold SHOOT to pick the power and release to strike. The keeper guesses a side. If the score is level after five kicks each, it goes to sudden death. The rival takes their kicks too.</p>
      <div class="cup-next">
        <div class="cup-next-team"><span class="cup-crest big">${crestSvg(home.crest)}</span><b>${home.short}</b></div>
        <span class="vs">VS</span>
        <div class="cup-next-team"><span class="cup-crest big">${crestSvg(CLUBS[sel.away === -1 || sel.away === sel.home ? (sel.home + 1) % CLUBS.length : sel.away].crest)}</span><b>${CLUBS[sel.away === -1 || sel.away === sel.home ? (sel.home + 1) % CLUBS.length : sel.away].short}</b></div>
      </div>
      <div class="panel-title">DIFFICULTY</div>
      <div class="opt-row" id="practice-diff-row">${Object.values(DIFFICULTY).map((d) => `<button class="pill ${d.id === sel.difficulty ? 'sel' : ''}" data-diff="${d.id}" type="button">${d.label}</button>`).join('')}</div>
      <div class="opt-blurb">${diff.blurb}</div>
      ${themeRow(sel, 'practice-theme-row')}
      <div class="select-foot">
        <span class="opt-blurb">Five kicks each</span>
        <button class="btn-primary" id="btn-penalty-start" type="button">START SHOOTOUT</button>
      </div>
    </div>
    <div class="practice-right">
      <div class="panel">
        <div class="panel-title">FREE KICKS <small>Beat the wall and the keeper</small></div>
        <p class="online-note">A new free kick every time, 18 to 24 metres from goal. A wall of three stands in your way. Aim over or around the wall, bend the ball with left and right, and hold SHOOT for power. The score shows your goals and shots.</p>
        <div class="select-foot">
          <span class="opt-blurb">Endless practice</span>
          <button class="btn-primary" id="btn-freekick-start" type="button">START FREE KICKS</button>
        </div>
      </div>
      <div class="panel">
        <div class="panel-title">SKILLS <small>Three new moves</small></div>
        <div class="skill-list">
          <div class="skill-row"><b>STEPOVER</b><span><kbd>C</kbd> / <kbd>R3</kbd> / SKILL — with the ball, feint past a close rival and leave him behind.</span></div>
          <div class="skill-row"><b>FILTERED PASS</b><span><kbd>L</kbd> / <kbd>Y</kbd> / THRU — a fast pass through the gap when the lane is open.</span></div>
          <div class="skill-row"><b>VOLLEY</b><span><kbd>K</kbd> / <kbd>B</kbd> / SHOOT — hit a high ball first time when it drops near you.</span></div>
        </div>
      </div>
    </div>`;
  body.querySelectorAll('#practice-diff-row .pill').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); sel.difficulty = el.dataset.diff; renderPractice(app); });
  });
  bindTheme(body, app, () => renderPractice(app));
  $('btn-penalty-start').addEventListener('click', () => { app.audio.uiBig(); app.startPenaltyMatch(); });
  $('btn-freekick-start').addEventListener('click', () => { app.audio.uiBig(); app.startFreekickPractice(); });
}

// ---------- career + trophies ----------
export function renderStats(app) {
  const c = app.career;
  const p = app.profile || { xp: 0, ball: 'classic', balls: ['classic'], claimed: [] };
  const body = $('stats-body');
  const tab = app.statsTab === 'trophies' ? 'trophies' : 'career';
  const lv = levelInfo(p.xp);
  const list = trophyList(c, p);
  const doneCount = list.filter((t) => t.done).length;
  const tabsHtml = `<div class="stats-tabs" id="stats-tabs">
      <button class="pill ${tab === 'career' ? 'sel' : ''}" data-tab="career" type="button">CAREER</button>
      <button class="pill ${tab === 'trophies' ? 'sel' : ''}" data-tab="trophies" type="button">TROPHIES ${doneCount}/${list.length}</button>
      <span class="stats-level">LEVEL ${lv.level} · ${p.xp} XP</span>
    </div>`;
  if (tab === 'trophies') {
    const ballCards = BALLS.map((b) => {
      const unlocked = p.balls.includes(b.id);
      const sel = p.ball === b.id;
      const need = unlocked ? b.blurb : (() => { const t = ballUnlockTrophy(b.id); return t ? `Unlock: ${t.name}` : 'Locked'; })();
      return `<button class="ball-card ${sel ? 'sel' : ''} ${unlocked ? '' : 'locked'}" data-ball="${b.id}" type="button" ${unlocked ? '' : 'disabled'}>
        <span class="ball-dot" style="background: radial-gradient(circle at 35% 30%, ${b.base}, ${b.panel} 78%); border-color:${b.band}"></span>
        <span class="ball-name">${b.name}</span>
        <span class="ball-blurb">${need}</span>
      </button>`;
    }).join('');
    const trophyCards = list.map((t) => `<div class="trophy-card ${t.done ? 'done' : ''} ${t.tier}">
        <div class="trophy-top"><span class="trophy-icon">${t.done ? '★' : '☆'}</span><span class="trophy-tier">${t.tier.toUpperCase()}</span></div>
        <div class="trophy-name">${t.name}</div>
        <div class="trophy-desc">${t.desc}</div>
        <div class="trophy-bar"><i style="width:${t.pct}%"></i></div>
        <div class="trophy-foot"><span>${t.done ? 'UNLOCKED' : `${t.value} / ${t.goal}`}</span><span class="trophy-reward">${t.xp ? `+${t.xp} XP` : ''}${t.reward ? ` · ${t.reward.ball.toUpperCase()} BALL` : ''}</span></div>
      </div>`).join('');
    body.innerHTML = `${tabsHtml}
      <div class="trophy-head">
        <div class="trophy-level">
          <div class="tl-badge">${lv.level}</div>
          <div class="tl-info">
            <div class="tl-title">LEVEL ${lv.level} <small>${p.xp} XP · ${doneCount} of ${list.length} trophies</small></div>
            <div class="tl-bar"><i style="width:${lv.pct}%"></i></div>
            <div class="tl-next">${lv.need - lv.into} XP to level ${lv.level + 1}</div>
          </div>
        </div>
        <div class="ball-pick">
          <div class="panel-title">MATCH BALL <small>Pick the ball you play with</small></div>
          <div class="ball-row" id="ball-row">${ballCards}</div>
        </div>
      </div>
      <div class="trophy-grid">${trophyCards}</div>`;
    body.querySelectorAll('#stats-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); app.statsTab = el.dataset.tab; renderStats(app); });
    });
    body.querySelectorAll('[data-ball]').forEach((el) => {
      el.addEventListener('click', () => {
        if (app.setBall(el.dataset.ball)) { app.audio.uiBig(); renderStats(app); }
      });
    });
    return;
  }
  const pct = c.matches ? Math.round((c.wins / c.matches) * 100) : 0;
  const cards = [
    ['MATCHES', c.matches, `${c.wins} W · ${c.draws} D · ${c.losses} L`],
    ['WIN RATE', `${pct}%`, c.matches ? `${c.wins} win${c.wins === 1 ? '' : 's'} in ${c.matches} match${c.matches === 1 ? '' : 'es'}` : 'Play a match to start'],
    ['GOALS', c.goalsFor, `${c.goalsAgainst} against · ${c.cleanSheets} clean sheets`],
    ['BEST WIN', c.bestWin > 0 ? `+${c.bestWin}` : '—', c.bestWinText || 'Win by two or more'],
    ['CUPS', c.cups, `${c.cupRuns} cup run${c.cupRuns === 1 ? '' : 's'} · ${c.titles || 0} league title${(c.titles || 0) === 1 ? '' : 's'}`],
    ['TOP SCORER', c.topScorer.goals || '—', c.topScorer.name || 'No goals yet'],
  ];
  const recent = c.recent.length ? c.recent.map((r) => {
    const club = CLUBS[r.club];
    const opp = CLUBS[r.opp];
    const res = r.gf > r.ga ? 'W' : r.gf < r.ga ? 'L' : 'D';
    const mode = r.mode === 'cup' ? 'CUP' : r.mode === 'season' ? 'SEASON' : r.mode === 'local' ? 'LOCAL 2P' : r.mode === 'online' ? 'ONLINE' : 'SOLO';
    return `<div class="recent-row"><span class="recent-res ${res}">${res}</span><span class="recent-crest">${crestSvg(club.crest)}</span><b>${club.short}</b><span class="recent-score">${r.gf} - ${r.ga}</span><b>${opp.short}</b><span class="recent-crest">${crestSvg(opp.crest)}</span><span class="recent-mode">${mode}${r.cup === 'champion' ? ' · CUP WINNER' : ''}</span></div>`;
  }).join('') : '<p class="online-note">No matches yet. Play a solo match or a cup run and your record shows up here.</p>';
  const clubRows = Object.entries(c.clubs).map(([id, s]) => {
    const club = CLUBS.find((x) => x.id === id);
    if (!club) return '';
    return `<div class="club-row"><span class="recent-crest">${crestSvg(club.crest)}</span><b>${club.short}</b><span>${s.played} P</span><span>${s.wins} W</span><span>${s.draws} D</span><span>${s.losses} L</span><span>${s.gf}:${s.ga}</span></div>`;
  }).join('');
  body.innerHTML = `${tabsHtml}
    <div class="stats-grid">${cards.map(([label, big, sub]) => `<div class="stat-card"><div class="stat-label">${label}</div><div class="stat-big">${big}</div><div class="stat-sub">${sub}</div></div>`).join('')}</div>
    <div class="stats-cols">
      <div class="panel"><div class="panel-title">RECENT MATCHES</div><div class="recent-list">${recent}</div></div>
      <div class="panel"><div class="panel-title">CLUBS YOU PLAYED <small>P · W · D · L · GF:GA</small></div><div class="club-list">${clubRows || '<p class="online-note">No clubs yet.</p>'}</div></div>
    </div>`;
  body.querySelectorAll('#stats-tabs .pill').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.statsTab = el.dataset.tab; renderStats(app); });
  });
}
