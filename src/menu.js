// Menus: main menu, team select, cup run, league season, career, controls, pause, result.
import { CLUBS, DIFFICULTY, LENGTHS, LEAGUES, THEMES, VERSION , TACTICS, tacticById } from './config.js';
import { crestSvg } from './crests.js';
import { GLYPHS } from './input.js';
import { cupPath, playerOpponent, roundName, isFinal } from './cup.js';
import { DIVISIONS, sortTable, playerFixture, objectiveProgress, TRAINING, championsPath, championsOpponent, championsRoundName, championsIsFinal, UPGRADES, MAX_UPGRADE, upgradeLevel, upgradeCost } from './season.js';
import { squadRating, playerValue } from './squad.js';
import { PACKS, SELL_PRICE, CHEM_STYLES, SBCS, sbcProgress, squadCards, teamRating, chemistry, utBoost, ownedCards, boostedCard, evolveCost } from './ultimate.js';
import { dailyById } from './daily.js';
import { NATIONS, worldPath, worldOpponent, worldRoundName, worldIsFinal } from './world.js';
import { CONFEDERATIONS } from './nations.js';
import { levelInfo, trophyList, BALLS, ballUnlockTrophy } from './achievements.js';
import { qualityLabel } from './perf.js';
import { starPlayer } from './match.js';
import { panelLine } from './agent.js';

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
  const lg = LEAGUES.find((l) => l.id === club.league);
  const badge = lg ? lg.short : club.league;
  const tier = lg ? 't' + lg.tier : '';
  return `<button class="team-card ${selected ? 'sel' : ''}" data-team="${idx}" type="button">
    <div class="tc-top">
      <span class="tc-crest">${crestSvg(club.crest)}</span>
      <span class="tc-meta"><span class="tc-name">${esc(club.name)}</span><span class="tc-city">${esc(club.city)} <em class="tc-league ${tier}">${esc(badge)}</em></span></span>
    </div>
    <div class="tc-stats">${statRow('ATT', club.rating.att)}${statRow('MID', club.rating.mid)}${statRow('DEF', club.rating.def)}</div>
    <div class="tc-kit"><i style="background:${club.colors.primary}"></i><i style="background:${club.colors.secondary}"></i><i style="background:${club.colors.shorts}"></i></div>
  </button>`;
}

function leagueTabs(sel, id, key = 'league') {
  return `<div class="league-tabs scroll" id="${id}">${LEAGUES.map((l) => `<button class="pill ${l.id === sel[key] ? 'sel' : ''}" data-league="${l.id}" type="button" title="${esc(l.name)}">${esc(l.short)}</button>`).join('')}</div>`;
}

function clubsInLeague(league) {
  return CLUBS.map((c, i) => ({ c, i })).filter((x) => x.c.league === league);
}

function filterClubs(league, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return clubsInLeague(league);
  return CLUBS.map((c, i) => ({ c, i })).filter(({ c }) => `${c.name} ${c.short} ${c.city} ${c.country}`.toLowerCase().includes(q));
}

function searchBox(id, value, placeholder) {
  return `<input class="pick-search" id="${id}" type="search" placeholder="${esc(placeholder)}" autocomplete="off" spellcheck="false" value="${esc(value || '')}" />`;
}

function bindSearch(body, id, app, apply, rerender) {
  const el = body.querySelector('#' + id);
  if (!el) return;
  el.addEventListener('input', () => {
    apply(el.value);
    rerender();
    const again = document.getElementById(id);
    if (again) {
      again.focus();
      try { again.setSelectionRange(again.value.length, again.value.length); } catch (e) { /* ignore */ }
    }
  });
}

function gridHtml(list, selected, emptyText) {
  if (!list.length) return `<p class="online-note grid-empty">${esc(emptyText)}</p>`;
  return list.map(({ c, i }) => teamCard(c, i, i === selected)).join('');
}

function nationCard(n, idx, selected) {
  const conf = CONFEDERATIONS.find((c) => c.id === n.conf);
  return `<button class="team-card ${selected ? 'sel' : ''}" data-nation="${idx}" type="button">
    <div class="tc-top">
      <span class="tc-crest">${crestSvg(n.crest)}</span>
      <span class="tc-meta"><span class="tc-name">${esc(n.name)}</span><span class="tc-city">${esc(n.code)} <em class="tc-league t2">${esc(conf ? conf.short : n.conf)}</em></span></span>
    </div>
    <div class="tc-stats">${statRow('ATT', n.rating.att)}${statRow('MID', n.rating.mid)}${statRow('DEF', n.rating.def)}</div>
    <div class="tc-kit"><i style="background:${n.colors.primary}"></i><i style="background:${n.colors.secondary}"></i><i style="background:${n.colors.accent}"></i></div>
  </button>`;
}

function filterNations(conf, query) {
  const q = String(query || '').trim().toLowerCase();
  const list = NATIONS.map((n, i) => ({ n, i }));
  if (q) return list.filter(({ n }) => `${n.name} ${n.code} ${n.conf}`.toLowerCase().includes(q));
  return list.filter(({ n }) => n.conf === conf);
}

function confTabs(sel, id) {
  return `<div class="league-tabs scroll" id="${id}">${CONFEDERATIONS.map((c) => `<button class="pill ${c.id === sel.worldConf ? 'sel' : ''}" data-conf="${c.id}" type="button">${esc(c.short)}</button>`).join('')}</div>`;
}

export function controlsHtml() {
  const row = (a, k) => `<div class="ctrl-row"><span>${a}</span><kbd>${k}</kbd></div>`;
  return `
    <div class="ctrl-col">
      <h4>Keyboard · P1</h4>
      ${row('Move', 'W A S D')}
      ${row('Pass', 'SPACE / J')}
      ${row('One-two (sprint + pass)', 'SHIFT + SPACE')}
      ${row('Shoot (hold)', 'K')}
      ${row('Finesse shot (sprint + shoot)', 'SHIFT + K')}
      ${row('Through ball (filtered)', 'L / E')}
      ${row('Skill move (stepover)', 'C / V')}
      ${row('Spin move (sprint + skill)', 'SHIFT + C')}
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
      ${row('One-two (sprint + pass)', 'RT + A / R2 + ✕')}
      ${row('Shoot (hold)', 'B / ○')}
      ${row('Finesse shot (sprint + shoot)', 'RT + B / R2 + ○')}
      ${row('Through ball (filtered)', 'Y / △')}
      ${row('Skill move (stepover)', 'R3')}
      ${row('Spin move (sprint + skill)', 'RT + R3')}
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
      <div class="ctrl-note">Touch: left stick to move, buttons on the right. Hold RUN to sprint. Hold SHOOT to fill the power bar. The SLIDE button becomes CROSS when you have the ball. Press SKILL with the ball to do a stepover and leave a rival behind. Hold SPRINT and press SKILL to do a full spin move. Hold SPRINT when you let go of SHOOT to bend a finesse shot toward the far corner. Press SHOOT when the ball is in the air near you to hit a volley. Hold RUN and tap PASS to play a one-two and sprint into space for the return. THRU plays a filtered pass through the gap if one is open. Sprint drains the blue bar under the power bar. A late slide is a foul and gives a free kick. Two gamepads work too: P1 uses the first, P2 the second.</div>
    </div>`;
}

export function initMenu(app) {
  const input = app.input;
  $('ver-tag').textContent = `v${VERSION}`;
  const agentEl = $('agent-line-text');
  if (agentEl) agentEl.textContent = panelLine();
  $('controls-grid').innerHTML = controlsHtml();

  document.querySelectorAll('.menu-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.audio.resume();
      app.audio.uiBig();
      const action = btn.dataset.action;
      if (action === 'solo') app.openSelect('solo');
      else if (action === 'practice') app.openPractice();
      else if (action === 'ultimate') app.openUltimate();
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

  // sound mixer
  const mixer = $('screen-audio');
  const mixKeys = ['music', 'crowd', 'sfx'];
  const syncMixer = () => {
    for (const k of mixKeys) {
      const val = app.audio.volumes[k];
      const inp = $(`vol-${k}`);
      const lab = $(`vol-${k}-val`);
      if (inp) inp.value = String(val);
      if (lab) lab.textContent = String(val);
    }
  };
  const closeMixer = () => {
    app.audio.ui();
    mixer.classList.add('hidden');
  };
  $('btn-mixer-menu').addEventListener('click', () => {
    app.audio.ui();
    app.audio.resume();
    syncMixer();
    mixer.classList.remove('hidden');
  });
  $('btn-audio-close').addEventListener('click', closeMixer);
  $('btn-audio-reset').addEventListener('click', () => {
    app.audio.ui();
    app.resetAudioVolumes();
    syncMixer();
  });
  mixer.querySelectorAll('input[data-mix]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const k = inp.dataset.mix;
      app.audio.resume();
      app.setAudioVolume(k, inp.value);
      const lab = $(`vol-${k}-val`);
      if (lab) lab.textContent = String(app.audio.volumes[k]);
    });
  });
  mixer.addEventListener('pointerdown', (e) => { if (e.target === mixer) closeMixer(); });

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
  $('btn-ut-back').addEventListener('click', () => {
    app.audio.ui();
    app.goMenu();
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
      } else if (!$('screen-audio').classList.contains('hidden')) {
        closeMixer();
      }
    }
  });
}

export function renderDaily(app) {
  const card = $('daily-card');
  const d = app.daily;
  if (!card || !d) return;
  const ch = dailyById(d.id);
  card.classList.toggle('done', !!d.done);
  $('daily-text').textContent = ch.text;
  $('daily-prog').textContent = d.done ? 'DONE ✓' : `${d.progress}/${ch.goal}`;
  $('daily-reward').textContent = d.done ? 'COME BACK TOMORROW' : `+${ch.coins} COINS · +${ch.xp} XP`;
}

export function updateMenuChips(app) {
  renderDaily(app);
  $('btn-sound-menu').textContent = `SOUND: ${app.audio.muted ? 'OFF' : 'ON'}`;
  $('btn-quality-menu').textContent = `QUALITY: ${qualityLabel(app.quality, app.autoLow)}`;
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
    const rivalLeague = LEAGUES.some((l) => l.id === sel.rivalLeague) ? sel.rivalLeague : sel.league;
    const rivals = clubsInLeague(rivalLeague);
    const list = filterClubs(sel.league, sel.search);
    body.innerHTML = `
      <div class="panel">
        <div class="panel-title">YOUR CLUB <small>Pick the team you control</small></div>
        ${leagueTabs(sel, 'league-tabs')}
        ${searchBox('club-search', sel.search, 'Search any club…')}
        <div class="team-grid" id="grid-home">${gridHtml(list, sel.home, 'No club has that name. Try another search.')}</div>
      </div>
      <div class="panel">
        <div class="panel-title">RIVAL <small>The computer plays as this club</small></div>
        ${leagueTabs({ league: rivalLeague }, 'rival-league-tabs')}
        <div class="rival-row" id="rival-row">
          ${rivals.map(({ c, i }) => `<button class="rival-btn ${i === sel.away ? 'sel' : ''}" data-rival="${i}" type="button" title="${esc(c.name)}">${crestSvg(c.crest)}</button>`).join('')}
          <button class="rival-btn random ${sel.away === -1 ? 'sel' : ''}" data-rival="-1" type="button" title="Random rival">?</button>
        </div>
        <div class="panel-title" style="margin-top:6px">DIFFICULTY</div>
        <div class="opt-row" id="diff-row">
          ${Object.values(DIFFICULTY).map((d) => `<button class="pill ${d.id === sel.difficulty ? 'sel' : ''}" data-diff="${d.id}" type="button">${d.label}</button>`).join('')}
        </div>
        <div class="opt-blurb" id="diff-blurb">${DIFFICULTY[sel.difficulty].blurb}</div>
        <div class="panel-title">TACTIC</div>
        <div class="opt-row" id="tactic-row">
          ${TACTICS.map((x) => `<button class="pill ${x.id === (sel.tactic || 'balanced') ? 'sel' : ''}" data-tactic="${x.id}" type="button">${x.label}</button>`).join('')}
        </div>
        <div class="opt-blurb" id="tactic-blurb">${tacticById(sel.tactic).blurb}</div>
        <div class="panel-title">MATCH LENGTH</div>
        <div class="opt-row" id="len-row">
          ${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}
        </div>
        ${themeRow(sel, 'theme-row')}
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${esc(home.short)}<span class="vs">VS</span>${sel.away === -1 ? 'RANDOM' : esc(away.short)}<span class="tc-crest" style="width:34px;height:34px">${crestSvg(sel.away === -1 ? CLUBS[(sel.home + 1) % CLUBS.length].crest : away.crest)}</span></div>
          <button class="btn-primary" id="btn-kickoff" type="button">KICK OFF</button>
        </div>
      </div>`;

    body.querySelectorAll('#league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        sel.search = '';
        if (CLUBS[sel.home].league !== sel.league) {
          const first = clubsInLeague(sel.league)[0].i;
          sel.home = first;
          if (sel.away === sel.home) sel.away = (sel.home + 1) % CLUBS.length;
        }
        renderSelect(app, 'solo');
      });
    });
    body.querySelectorAll('#rival-league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.rivalLeague = el.dataset.league;
        const pool = clubsInLeague(sel.rivalLeague);
        if (!pool.some((x) => x.i === sel.away)) {
          let pick = pool[0].i;
          if (pick === sel.home && pool[1]) pick = pool[1].i;
          sel.away = pick;
        }
        renderSelect(app, 'solo');
      });
    });
    bindSearch(body, 'club-search', app, (v) => { sel.search = v; }, () => renderSelect(app, 'solo'));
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
    body.querySelectorAll('#tactic-row .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.tactic = el.dataset.tactic;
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
    const list = filterClubs(sel.league, sel.search);
    const col = (who, teamIdx, club, label) => `
      <div class="panel">
        <div class="panel-title">${label} <small>${who === 1 ? 'Keyboard: WASD + Space / K / L / X' : 'Gamepad 1, or arrows + , . / ; \''}</small></div>
        <div class="team-grid small" data-who="${who}">${gridHtml(list, teamIdx, 'No club has that name. Try another search.')}</div>
      </div>`;
    body.innerHTML = `
      <div class="panel" style="grid-column:1/-1;gap:8px">
        <div class="panel-title" style="margin:0">LEAGUE <small>${esc((LEAGUES.find((l) => l.id === sel.league) || LEAGUES[0]).blurb)}</small></div>
        ${leagueTabs(sel, 'league-tabs')}
        ${searchBox('club-search', sel.search, 'Search any club…')}
      </div>
      ${col(1, sel.home, p1, 'PLAYER 1 CLUB')}
      ${col(2, sel.away, p2, 'PLAYER 2 CLUB')}
      <div class="panel" style="grid-column:1/-1;flex-direction:row;align-items:center;flex-wrap:wrap;gap:14px">
        <div class="panel-title" style="margin:0">LENGTH</div>
        <div class="opt-row" id="len-row">
          ${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}
        </div>
        <div class="matchup-mini" style="margin-left:auto"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(p1.crest)}</span>${esc(p1.short)}<span class="vs">VS</span>${esc(p2.short)}<span class="tc-crest" style="width:34px;height:34px">${crestSvg(p2.crest)}</span></div>
        <button class="btn-primary" id="btn-kickoff" type="button">KICK OFF</button>
      </div>`;
    body.querySelectorAll('#league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        sel.search = '';
        const pool = clubsInLeague(sel.league);
        if (CLUBS[sel.home].league !== sel.league) sel.home = pool[0].i;
        if (CLUBS[sel.away].league !== sel.league || sel.away === sel.home) sel.away = pool.find((x) => x.i !== sel.home).i;
        renderSelect(app, 'local');
      });
    });
    bindSearch(body, 'club-search', app, (v) => { sel.search = v; }, () => renderSelect(app, 'local'));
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
  const box = $('pause-tactic');
  const row = $('pause-tactic-row');
  const blurb = $('pause-tactic-blurb');
  const team = app.localTeam ?? 0;
  const canPick = !!box && !!row && app.matchMode !== 'online' && app.matchMode !== 'local' && app.matchMode !== 'penalty' && app.matchMode !== 'freekick';
  if (box) box.classList.toggle('hidden', !canPick);
  if (canPick) {
    const cur = m.tactics[team] || 'balanced';
    row.innerHTML = TACTICS.map((x) => `<button class="pill ${x.id === cur ? 'sel' : ''}" data-tactic="${x.id}" type="button">${x.label}</button>`).join('');
    if (blurb) blurb.textContent = tacticById(cur).blurb;
    row.querySelectorAll('.pill').forEach((el) => {
      el.addEventListener('click', () => {
        const next = app.setMatchTactic(el.dataset.tactic);
        if (!next) return;
        app.audio.ui();
        row.querySelectorAll('.pill').forEach((b) => b.classList.toggle('sel', b.dataset.tactic === next));
        if (blurb) blurb.textContent = tacticById(next).blurb;
      });
    });
  }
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
    ['ASSISTS', h.stats.assists || 0, a.stats.assists || 0, h.stats.assists || 0, a.stats.assists || 0],
    ['SAVES', h.stats.saves, a.stats.saves, h.stats.saves, a.stats.saves],
    ['TACKLES', h.stats.tackles, a.stats.tackles, h.stats.tackles, a.stats.tackles],
    ['CROSSES', h.stats.crosses || 0, a.stats.crosses || 0, h.stats.crosses || 0, a.stats.crosses || 0],
    ['THROUGH BALLS', h.stats.through || 0, a.stats.through || 0, h.stats.through || 0, a.stats.through || 0],
    ['ONE-TWOS', h.stats.oneTwos || 0, a.stats.oneTwos || 0, h.stats.oneTwos || 0, a.stats.oneTwos || 0],
    ['VOLLEYS', h.stats.volleys || 0, a.stats.volleys || 0, h.stats.volleys || 0, a.stats.volleys || 0],
    ['FINESSE', h.stats.finesse || 0, a.stats.finesse || 0, h.stats.finesse || 0, a.stats.finesse || 0],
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
    const best = starPlayer(m.goalLog || [], local);
    const bits = best ? [
      best.goals ? `${best.goals} GOAL${best.goals === 1 ? '' : 'S'}` : '',
      best.assists ? `${best.assists} ASSIST${best.assists === 1 ? '' : 'S'}` : '',
    ].filter(Boolean) : [];
    starEl.innerHTML = best ? `<span class="star-mark">★</span> STAR PLAYER <b>${esc(best.name)}</b> <span>${bits.join(' · ')}</span>` : '';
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
  const step = $('cup-step');
  const tab = app.cupTab === 'world' ? 'world' : 'club';
  const titleEl = $('cup-title');
  if (titleEl) titleEl.textContent = tab === 'world' ? 'THE WORLD CUP' : 'THE WRAITH CUP';
  const kickEl = document.querySelector('#screen-cup .kicker');
  if (kickEl) kickEl.textContent = tab === 'world' ? 'WORLD CUP' : 'CUP RUN';
  const tabs = `<div class="season-tabs cup-tabs" id="cup-tabs">
      <button class="pill ${tab === 'club' ? 'sel' : ''}" data-ctab="club" type="button">CLUB CUP</button>
      <button class="pill ${tab === 'world' ? 'sel' : ''}" data-ctab="world" type="button">WORLD CUP</button>
      <span class="season-rep">${tab === 'world' ? `${NATIONS.length} NATIONS · 3 ROUNDS` : '8 CLUBS · 3 ROUNDS'}</span>
    </div>`;
  const bindTabs = () => {
    body.querySelectorAll('[data-ctab]').forEach((el) => el.addEventListener('click', () => { app.audio.ui(); app.setCupTab(el.dataset.ctab); }));
  };
  if (tab === 'world') { renderWorldCup(app, body, step, tabs, bindTabs); return; }
  const cup = app.cup;
  if (!cup) {
    const pool = clubsInLeague(sel.league);
    const list = filterClubs(sel.league, sel.search);
    step.textContent = `${pool.length} CLUBS · 3 ROUNDS`;
    body.className = 'select-body';
    const home = CLUBS[sel.home];
    body.innerHTML = `${tabs}
      <div class="panel">
        <div class="panel-title">YOUR CLUB <small>Pick the club you lead</small></div>
        ${leagueTabs(sel, 'cup-league-tabs')}
        ${searchBox('cup-search', sel.search, 'Search any club…')}
        <div class="team-grid" id="cup-grid">${gridHtml(list, sel.home, 'No club has that name. Try another search.')}</div>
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
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${esc(home.short)}<span class="vs">+7</span>RIVALS</div>
          <button class="btn-primary" id="btn-cup-start" type="button">START CUP</button>
        </div>
      </div>`;
    body.querySelectorAll('#cup-league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        sel.search = '';
        if (CLUBS[sel.home].league !== sel.league) sel.home = clubsInLeague(sel.league)[0].i;
        renderCup(app);
      });
    });
    bindSearch(body, 'cup-search', app, (v) => { sel.search = v; }, () => renderCup(app));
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
    bindTabs();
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
  body.innerHTML = `${tabs}
    <div class="panel">
      <div class="panel-title">YOUR RUN <small>${myClub.name}</small></div>
      <div class="cup-path">${pathHtml}</div>
      <div class="panel-title" style="margin-top:6px">STILL IN THE CUP</div>
      <div class="cup-teams">${teamsHtml}</div>
    </div>
    ${right}`;
  bindTabs();
  const newBtn = $('btn-cup-new');
  if (newBtn) newBtn.addEventListener('click', () => { app.audio.ui(); app.abandonCup(); });
  const playBtn = $('btn-cup-play');
  if (playBtn) playBtn.addEventListener('click', () => { app.audio.uiBig(); app.startCupMatch(); });
  const onlineBtn = $('btn-cup-online');
  if (onlineBtn) onlineBtn.addEventListener('click', () => { app.audio.uiBig(); app.startCupOnline(); });
}

// ---------- world cup ----------
function renderWorldCup(app, body, step, tabs, bindTabs) {
  const sel = app.selection;
  const w = app.world;
  if (!w) {
    const pick = Number.isInteger(sel.nation) && sel.nation >= 0 && sel.nation < NATIONS.length ? sel.nation : 0;
    const home = NATIONS[pick];
    const conf = CONFEDERATIONS.some((c) => c.id === sel.worldConf) ? sel.worldConf : home.conf;
    const list = filterNations(conf, sel.search);
    step.textContent = `${NATIONS.length} NATIONS · 3 ROUNDS`;
    body.className = 'select-body';
    body.innerHTML = `${tabs}
      <div class="panel">
        <div class="panel-title">YOUR NATION <small>${NATIONS.length} countries · pick the one you lead</small></div>
        ${confTabs({ worldConf: conf }, 'world-conf-tabs')}
        ${searchBox('world-search', sel.search, 'Search any country…')}
        <div class="team-grid" id="world-grid">${list.length ? list.map(({ n, i }) => nationCard(n, i, i === pick)).join('') : '<p class="online-note grid-empty">No country has that name. Try another search.</p>'}</div>
      </div>
      <div class="panel">
        <div class="panel-title">HOW IT WORKS <small>Win or go home</small></div>
        <p class="online-note">${NATIONS.length} nations. Three rounds: quarter final, semi final and the final. Win every match to lift the World Cup. A draw goes to penalties. Your run is saved in the browser.</p>
        <div class="panel-title">DIFFICULTY</div>
        <div class="opt-row" id="world-diff-row">${Object.values(DIFFICULTY).map((d) => `<button class="pill ${d.id === sel.difficulty ? 'sel' : ''}" data-diff="${d.id}" type="button">${d.label}</button>`).join('')}</div>
        <div class="opt-blurb">${DIFFICULTY[sel.difficulty].blurb}</div>
        <div class="panel-title">MATCH LENGTH</div>
        <div class="opt-row" id="world-len-row">${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}</div>
        ${themeRow(sel, 'world-theme-row')}
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${esc(home.short)}<span class="vs">+7</span>NATIONS</div>
          <button class="btn-primary" id="btn-world-start" type="button">START WORLD CUP</button>
        </div>
      </div>`;
    body.querySelectorAll('#world-conf-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.worldConf = el.dataset.conf;
        sel.search = '';
        if (NATIONS[pick].conf !== sel.worldConf) {
          const first = NATIONS.findIndex((n) => n.conf === sel.worldConf);
          if (first >= 0) sel.nation = first;
        }
        renderCup(app);
      });
    });
    bindSearch(body, 'world-search', app, (v) => { sel.search = v; }, () => renderCup(app));
    body.querySelectorAll('#world-grid .team-card').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.nation = Number(el.dataset.nation); sel.worldConf = NATIONS[sel.nation].conf; renderCup(app); });
    });
    body.querySelectorAll('#world-diff-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.difficulty = el.dataset.diff; renderCup(app); });
    });
    body.querySelectorAll('#world-len-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.length = el.dataset.len; renderCup(app); });
    });
    bindTheme(body, app, () => renderCup(app));
    bindTabs();
    $('btn-world-start').addEventListener('click', () => { app.audio.uiBig(); app.startNewWorld(pick); });
    return;
  }
  const my = NATIONS[w.nation];
  const rows = worldPath(w);
  const opp = w.alive && !w.champion ? NATIONS[worldOpponent(w)] : null;
  const diff = DIFFICULTY[sel.difficulty] || DIFFICULTY.pro;
  const len = LENGTHS.find((l) => l.id === sel.length) || LENGTHS[1];
  step.textContent = w.champion ? 'WORLD CHAMPIONS' : w.alive ? worldRoundName(w) : 'KNOCKED OUT';
  body.className = 'select-body';
  const pathHtml = rows.map((r) => `
    <div class="cup-row ${r.next ? 'next' : ''} ${r.done ? (r.won ? 'won' : 'lost') : ''}">
      <span class="cup-round">${r.short}</span>
      <span class="cup-opp">${r.opp >= 0 ? `<span class="cup-crest">${crestSvg(NATIONS[r.opp].crest)}</span>${NATIONS[r.opp].short}` : '—'}</span>
      <span class="cup-res">${r.done ? `${r.gf}-${r.ga}${r.pens ? ' PENS' : ''}` : r.next ? 'NEXT' : '—'}</span>
    </div>`).join('');
  const teamsHtml = w.winners.map((i) => `<span class="cup-team ${i === w.nation ? 'me' : ''}"><span class="cup-crest">${crestSvg(NATIONS[i].crest)}</span>${NATIONS[i].short}</span>`).join('');
  let right;
  if (w.champion) {
    right = `
      <div class="panel cup-final">
        <div class="cup-trophy">★</div>
        <div class="panel-title">WORLD CHAMPIONS! <small>${my.name}</small></div>
        <p class="online-note">You won all three rounds and lifted the World Cup with ${my.name}. The whole world is watching.</p>
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(my.crest)}</span>${my.short}<span class="vs">★</span>WORLD CHAMPIONS</div>
          <button class="btn-primary" id="btn-world-new" type="button">NEW WORLD CUP</button>
        </div>
      </div>`;
  } else if (w.alive) {
    right = `
      <div class="panel">
        <div class="panel-title">${worldRoundName(w)} <small>${worldIsFinal(w) ? 'Win this and you lift the World Cup' : 'Win and you go through'}</small></div>
        <div class="cup-next">
          <div class="cup-next-team"><span class="cup-crest big">${crestSvg(my.crest)}</span><b>${my.short}</b></div>
          <span class="vs">VS</span>
          <div class="cup-next-team"><span class="cup-crest big">${crestSvg(opp.crest)}</span><b>${opp.short}</b></div>
        </div>
        <div class="opt-blurb">${opp.name} · ${diff.label} · ${len.label}</div>
        <p class="online-note">Play the computer. Win and you go through to the next round.</p>
        <div class="select-foot">
          <button class="btn-ghost" id="btn-world-new" type="button">NEW WORLD CUP</button>
          <button class="btn-primary" id="btn-world-play" type="button">PLAY ${worldRoundName(w)}</button>
        </div>
      </div>`;
  } else {
    const last = w.history[w.history.length - 1];
    right = `
      <div class="panel">
        <div class="panel-title">KNOCKED OUT <small>${my.name}</small></div>
        <p class="online-note">You went out in the ${last.round.toLowerCase()}. Start a new World Cup and go again.</p>
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(my.crest)}</span>${my.short}<span class="vs">OUT</span>${NATIONS[last.opp].short}</div>
          <button class="btn-primary" id="btn-world-new" type="button">NEW WORLD CUP</button>
        </div>
      </div>`;
  }
  body.innerHTML = `${tabs}
    <div class="panel">
      <div class="panel-title">YOUR RUN <small>${my.name}</small></div>
      <div class="cup-path">${pathHtml}</div>
      <div class="panel-title" style="margin-top:6px">STILL IN THE WORLD CUP</div>
      <div class="cup-teams">${teamsHtml}</div>
    </div>
    ${right}`;
  bindTabs();
  const newBtn = $('btn-world-new');
  if (newBtn) newBtn.addEventListener('click', () => { app.audio.ui(); app.abandonWorld(); });
  const playBtn = $('btn-world-play');
  if (playBtn) playBtn.addEventListener('click', () => { app.audio.uiBig(); app.startWorldMatch(); });
}

// ---------- ultimate team ----------
function utCardHtml(c, slotIdx, extra = '') {
  const role = c ? c.role : ['GK', 'DEF', 'DEF', 'MID', 'FWD'][slotIdx];
  if (!c) return `<div class="ut-card empty ${extra}"><span class="ut-pos">${role}</span><span class="ut-empty-text">EMPTY</span></div>`;
  return `<div class="ut-card ${c.tier} ${extra}">
    <div class="ut-card-top"><b class="ut-ovr">${c.rating}${c.boost ? `<i class="ut-boost">+${c.boost}</i>` : ''}</b><span class="ut-pos">${c.role}</span></div>
    <div class="ut-card-name">${esc(c.name)}</div>
    <div class="ut-card-club">${c.icon ? 'ICON' : esc(CLUBS[c.club].short)} · ${esc(c.nation)}</div>
    <div class="ut-card-stats"><span>PAC ${c.pace}</span><span>SHO ${c.shoot}</span><span>PAS ${c.pass}</span><span>DEF ${c.def}</span><span>PHY ${c.phy}</span></div>
  </div>`;
}

export function renderUltimate(app) {
  const body = $('ut-body');
  const step = $('ut-step');
  const st = app.ultimate;
  if (!app.utSel) app.utSel = { slot: 4, reveal: null, tab: 'packs' };
  const sel = app.utSel;
  const tab = sel.tab === 'club' ? 'club' : 'packs';
  const cards = squadCards(st).map((c) => boostedCard(st, c));
  const rating = teamRating(st);
  const chem = chemistry(st);
  const boost = Math.round(utBoost(st) * 100);
  const style = st.chemStyle || 'balanced';
  const styleInfo = CHEM_STYLES.find((s) => s.id === style) || CHEM_STYLES[0];
  step.textContent = `COINS ${st.coins} · RATING ${rating} · CHEM ${chem}`;
  body.className = 'select-body';
  const slotPos = [[50, 86], [24, 64], [76, 64], [50, 42], [50, 16]];
  const order = [4, 3, 1, 2, 0];
  const slotsHtml = order.map((i) => `<button class="ut-slot ${sel.slot === i ? 'sel' : ''}" data-slot="${i}" type="button" style="left:${slotPos[i][0]}%;top:${slotPos[i][1]}%">${utCardHtml(cards[i], i)}</button>`).join('');
  const packsHtml = PACKS.map((p) => `<div class="ut-pack ${p.id}">
      <div class="ut-pack-info"><b>${p.name}</b><span>${p.blurb}</span><small>OVR ${p.min}-${p.max} · ${p.count} CARDS</small></div>
      <button class="sq-btn buy" data-pack="${p.id}" type="button" ${st.coins < p.price ? 'disabled' : ''}>OPEN ${p.price}</button>
    </div>`).join('');
  const clubHtml = ownedCards(st).map((c) => {
    const inSquad = st.squad.includes(c.id);
    const cost = evolveCost(st, c.id);
    return `<div class="ut-row ${c.tier} ${inSquad ? 'in' : ''}">
      <span class="ut-row-ovr">${c.rating}${c.boost ? `<i class="ut-boost">+${c.boost}</i>` : ''}</span>
      <span class="ut-row-name">${esc(c.name)}<small>${c.role} · ${c.icon ? 'ICON' : esc(CLUBS[c.club].short)}</small></span>
      <button class="sq-btn" data-pick="${c.id}" type="button" ${inSquad ? 'disabled' : ''}>${inSquad ? 'IN SQUAD' : 'USE'}</button>
      <button class="sq-btn evo" data-evolve="${c.id}" type="button" ${cost === null || st.coins < cost ? 'disabled' : ''}>${cost === null ? 'MAX' : '+1 · ' + cost}</button>
      ${inSquad ? '' : `<button class="sq-btn" data-sellcard="${c.id}" type="button">SELL ${SELL_PRICE[c.tier]}</button>`}
    </div>`;
  }).join('');
  const sbcHtml = SBCS.map((s) => {
    const pr = sbcProgress(st, s);
    return `<div class="ut-sbc ${pr.ok ? 'ready' : ''}">
      <div class="ut-sbc-info"><b>${s.name}</b><small>${s.blurb}</small><small>${pr.text} · REWARD ${s.reward.coins} COINS + ${s.reward.pack.toUpperCase()} PACK</small></div>
      <button class="sq-btn buy" data-sbc="${s.id}" type="button" ${pr.ok ? '' : 'disabled'}>${pr.ok ? 'SUBMIT' : 'LOCKED'}</button>
    </div>`;
  }).join('');
  const walk = !!sel.reveal && sel.reveal.some((r) => r.card.rating >= 88);
  const reveal = sel.reveal ? `<div class="ut-reveal" id="ut-reveal">
      <div class="ut-reveal-box${walk ? ' walkout' : ''}">
        <div class="kicker">${sel.sbc ? 'CHALLENGE DONE' : walk ? 'WALKOUT!' : 'PACK OPENED'}</div>
        <h3 class="ut-reveal-title">${sel.sbc ? `+${sel.sbc.coins} COINS · ${sel.sbc.pack.toUpperCase()} PACK` : walk ? 'A STAR IS HERE' : 'NEW CARDS'}</h3>
        <div class="ut-reveal-cards">${sel.reveal.map((r, i) => `<div class="ut-reveal-item${r.card.rating >= 88 ? ' walkout' : ''}" style="animation-delay:${(i * 0.16).toFixed(2)}s">${utCardHtml(r.card, 0, r.fresh ? 'fresh' : '')}${r.fresh ? '<span class="ut-new">NEW</span>' : '<span class="ut-dup">DUPLICATE</span>'}</div>`).join('')}</div>
        <button class="btn-primary" id="btn-ut-reveal-ok" type="button">CONTINUE</button>
      </div>
    </div>` : '';
  body.innerHTML = `
    <div class="panel ut-squad-panel">
      <div class="panel-title">SQUAD <small>Pick a slot, then pick a card</small></div>
      <div class="ut-pitch">
        <div class="ut-pitch-lines"></div>
        ${slotsHtml}
      </div>
      <div class="ut-chem">
        <span>CHEMISTRY <b>${chem}</b></span>
        <span>TEAM RATING <b>${rating}</b></span>
        <span>MATCH BOOST <b>+${boost}%</b></span>
      </div>
      <div class="ut-styles" id="ut-styles">${CHEM_STYLES.map((s) => `<button class="pill ${s.id === style ? 'sel' : ''}" data-style="${s.id}" type="button">${s.label}</button>`).join('')}</div>
      <p class="online-note">${styleInfo.blurb} Chemistry grows when neighbours share a club, a league or a city. Icons link with everyone.</p>
      <div class="select-foot">
        <button class="btn-ghost" id="btn-ut-auto" type="button">AUTO FILL</button>
        <button class="btn-primary" id="btn-ut-play" type="button">PLAY MATCH</button>
      </div>
    </div>
    <div class="season-right ut-right">
      <div class="ut-tabs" id="ut-tabs">
        <button class="pill ${tab === 'packs' ? 'sel' : ''}" data-uttab="packs" type="button">PACKS & CHALLENGES</button>
        <button class="pill ${tab === 'club' ? 'sel' : ''}" data-uttab="club" type="button">CLUB · ${st.cards.length}</button>
      </div>
      ${tab === 'club' ? `<div class="panel ut-club-panel">
        <div class="panel-title">CLUB <small>${st.cards.length} cards · ${st.coins} coins · ${st.evolves || 0} upgrades</small></div>
        <div class="ut-club">${clubHtml}</div>
      </div>` : `<div class="panel">
        <div class="panel-title">PACKS <small>${st.packs} opened · ${st.wins} wins in ${st.matches} matches</small></div>
        <div class="ut-packs">${packsHtml}</div>
      </div>
      <div class="panel">
        <div class="panel-title">CHALLENGES <small>${st.sbcs || 0} done · SBC</small></div>
        <div class="ut-sbcs">${sbcHtml}</div>
      </div>`}
    </div>
    ${reveal}`;
  body.querySelectorAll('[data-slot]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); sel.slot = Number(el.dataset.slot); renderUltimate(app); });
  });
  body.querySelectorAll('[data-pack]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.utOpenPack(el.dataset.pack); });
  });
  body.querySelectorAll('[data-pick]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.utPick(el.dataset.pick); });
  });
  body.querySelectorAll('[data-sellcard]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.utSell(el.dataset.sellcard); });
  });
  body.querySelectorAll('[data-style]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.utChemStyle(el.dataset.style); });
  });
  body.querySelectorAll('[data-sbc]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.utSbc(el.dataset.sbc); });
  });
  body.querySelectorAll('[data-uttab]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); sel.tab = el.dataset.uttab; renderUltimate(app); });
  });
  body.querySelectorAll('[data-evolve]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.utEvolve(el.dataset.evolve); });
  });
  const autoBtn = $('btn-ut-auto');
  if (autoBtn) autoBtn.addEventListener('click', () => { app.audio.ui(); app.utAuto(); });
  const playBtn = $('btn-ut-play');
  if (playBtn) playBtn.addEventListener('click', () => { app.audio.uiBig(); app.startUtMatch(); });
  const okBtn = $('btn-ut-reveal-ok');
  if (okBtn) okBtn.addEventListener('click', () => { app.audio.ui(); sel.reveal = null; sel.sbc = null; renderUltimate(app); });
}

// ---------- career mode ----------
function formTag(p) {
  const f = p.form ?? 60;
  if (f >= 75) return '<em class="sq-form hot">HOT</em>';
  if (f <= 45) return '<em class="sq-form cold">COLD</em>';
  return '';
}

export function renderSeason(app) {
  const body = $('season-body');
  const sel = app.selection;
  const s = app.season;
  const step = $('season-step');
  if (!s) {
    const pool = clubsInLeague(sel.league);
    const list = filterClubs(sel.league, sel.search);
    const lg = LEAGUES.find((l) => l.id === sel.league) || LEAGUES[0];
    step.textContent = `${pool.length} CLUBS · ${pool.length - 1} ROUNDS`;
    body.className = 'select-body';
    const home = CLUBS[sel.home];
    body.innerHTML = `
      <div class="panel">
        <div class="panel-title">YOUR CLUB <small>Pick the club you lead</small></div>
        ${leagueTabs(sel, 'season-league-tabs')}
        ${searchBox('season-search', sel.search, 'Search any club…')}
        <div class="team-grid" id="season-grid">${gridHtml(list, sel.home, 'No club has that name. Try another search.')}</div>
      </div>
      <div class="panel">
        <div class="panel-title">HOW IT WORKS <small>${pool.length} clubs, one table</small></div>
        <p class="online-note">Every club in the league plays every other club once. Win for 3 points, draw for 1. Win the league to lift the trophy and play in the Champions Cup next season. Finish in the bottom three and the board loses trust. Your players grow after every match, and at the end of the season you get a budget to sign new players. Your season is saved in the browser.</p>
        <div class="panel-title">LEAGUE</div>
        <div class="opt-blurb">${esc(lg.name)} · ${esc(lg.country)}. ${esc(lg.blurb)}</div>
        <div class="panel-title">DIFFICULTY</div>
        <div class="opt-row" id="season-diff-row">${Object.values(DIFFICULTY).map((d) => `<button class="pill ${d.id === sel.difficulty ? 'sel' : ''}" data-diff="${d.id}" type="button">${d.label}</button>`).join('')}</div>
        <div class="opt-blurb">${DIFFICULTY[sel.difficulty].blurb}</div>
        <div class="panel-title">MATCH LENGTH</div>
        <div class="opt-row" id="season-len-row">${LENGTHS.map((l) => `<button class="pill ${l.id === sel.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}</div>
        ${themeRow(sel, 'season-theme-row')}
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${esc(home.short)}<span class="vs">+${pool.length - 1}</span>RIVALS</div>
          <button class="btn-primary" id="btn-season-start" type="button">START CAREER</button>
        </div>
      </div>`;
    body.querySelectorAll('#season-league-tabs .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        sel.league = el.dataset.league;
        sel.search = '';
        if (CLUBS[sel.home].league !== sel.league) sel.home = clubsInLeague(sel.league)[0].i;
        renderSeason(app);
      });
    });
    bindSearch(body, 'season-search', app, (v) => { sel.search = v; }, () => renderSeason(app));
    body.querySelectorAll('#season-grid .team-card').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.home = Number(el.dataset.team); renderSeason(app); });
    });
    body.querySelectorAll('#season-diff-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.difficulty = el.dataset.diff; renderSeason(app); });
    });
    body.querySelectorAll('#season-len-row .pill').forEach((el) => {
      el.addEventListener('click', () => { app.audio.ui(); sel.length = el.dataset.len; renderSeason(app); });
    });
    bindTheme(body, app, () => renderSeason(app));
    $('btn-season-start').addEventListener('click', () => { app.audio.uiBig(); app.startNewSeason(sel.league); });
    return;
  }
  const tab = app.seasonTab === 'club' ? 'club' : 'league';
  const sorted = sortTable(s.table);
  const fx = playerFixture(s);
  const myClub = CLUBS[s.club];
  const div = DIVISIONS.find((d) => d.id === s.division) || DIVISIONS[0];
  step.textContent = s.done ? 'SEASON OVER' : `ROUND ${s.round + 1} / ${s.fixtures.length}`;
  body.className = 'select-body season-body';
  const tabs = `<div class="season-tabs" id="season-tabs">
      <button class="pill ${tab === 'league' ? 'sel' : ''}" data-stab="league" type="button">LEAGUE</button>
      <button class="pill ${tab === 'club' ? 'sel' : ''}" data-stab="club" type="button">CLUB · MONEY, TRAINING, ACADEMY</button>
      <span class="season-rep">BOARD TRUST <b>${s.reputation ?? 40}</b> · BUDGET <b>${s.budget ?? 0}</b> · SEASON ${s.seasonNo || 1}</span>
    </div>`;
  const squad = s.squad || [];
  const objectives = objectiveProgress(s);
  const objHtml = objectives.map((o) => `<div class="obj-row ${o.done ? 'done' : ''}">
      <span class="obj-check">${o.done ? '✓' : '○'}</span>
      <span class="obj-text">${esc(o.text)}</span>
      <span class="obj-bar"><i style="width:${o.pct}%"></i></span>
      <span class="obj-cur">${o.cur}${o.type === 'position' ? '' : '/' + o.target}</span>
      <span class="obj-reward">+${o.reward}</span>
    </div>`).join('');
  const offersHtml = (s.offers || []).length ? `<div class="panel">
      <div class="panel-title">OFFERS <small>Other clubs want your players</small></div>
      <div class="market-list">${s.offers.map((o) => `<div class="market-row">
        <span class="sq-role">${o.role}</span>
        <span class="sq-name">${esc(o.name)}</span>
        <span class="sq-meta">${esc(CLUBS[o.clubIdx].short)} · ${o.rating}</span>
        <span class="sq-rating">${o.fee}</span>
        <span class="offer-btns"><button class="sq-btn buy" data-accept="${o.id}" type="button">ACCEPT</button><button class="sq-btn" data-reject="${o.id}" type="button">NO</button></span>
      </div>`).join('')}</div>
    </div>` : '';
  let content = '';
  if (tab === 'club') {
    const wageBill = Math.round(squad.reduce((n, p) => n + (p.wage || 0), 0) / 5);
    const fin = s.finances || { income: 0, wages: 0, lastNet: 0 };
    const acad = s.academy || [];
    const hist = s.history || [];
    const upgradesHtml = UPGRADES.map((u) => {
      const lvl = upgradeLevel(s, u.id);
      const cost = upgradeCost(s, u.id);
      const dots = Array.from({ length: MAX_UPGRADE }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      return `<div class="upg-row">
        <span class="upg-name">${u.name}<small>${u.blurb} · ${u.effect}</small></span>
        <span class="upg-dots">${dots}</span>
        <button class="sq-btn buy" data-upgrade="${u.id}" type="button" ${cost === null || (s.budget ?? 0) < cost ? 'disabled' : ''}>${cost === null ? 'MAX' : 'BUY ' + cost}</button>
      </div>`;
    }).join('');
    content = `<div class="panel club-panel">
      <div class="club-grid">
        <section class="club-card">
          <div class="panel-title">MONEY <small>Budget ${s.budget ?? 0}</small></div>
          <div class="fin-big">${s.budget ?? 0}<small>COINS</small></div>
          <div class="fin-rows">
            <div><span>Income this season</span><b class="up">+${fin.income}</b></div>
            <div><span>Wages this season</span><b class="down">-${fin.wages}</b></div>
            <div><span>Last round</span><b class="${fin.lastNet >= 0 ? 'up' : 'down'}">${fin.lastNet >= 0 ? '+' : ''}${fin.lastNet}</b></div>
            <div><span>Wages per round</span><b class="down">-${wageBill}</b></div>
            <div><span>Board trust</span><b>${s.reputation ?? 40}/100</b></div>
          </div>
          <div class="rep-bar"><i style="width:${s.reputation ?? 40}%"></i></div>
          <p class="online-note">Every round you get gate money and a bonus for a win. Wages are paid every round. Prize money and board rewards come at the end of the season.</p>
        </section>
        <section class="club-card">
          <div class="panel-title">TRAINING <small>${s.trained ? 'Done this round' : 'Pick one focus'}</small></div>
          <div class="train-grid">${TRAINING.map((t) => `<button class="train-btn ${s.trained === t.id ? 'sel' : ''}" data-train="${t.id}" type="button" ${s.done || s.trained ? 'disabled' : ''}><b>${t.label}</b><span>${t.blurb}</span></button>`).join('')}</div>
        </section>
        <section class="club-card">
          <div class="panel-title">BOARD OBJECTIVES <small>Rewards go to the budget</small></div>
          <div class="obj-list">${objHtml}</div>
        </section>
        <section class="club-card">
          <div class="panel-title">ACADEMY <small>Young kids, low price, big future</small></div>
          <div class="acad-list">${acad.length ? acad.map((p) => `<div class="acad-row">
            <span class="sq-role">${p.role}</span>
            <span class="sq-name">${esc(p.name)}<small>${p.age}y · POT ${p.potential}</small></span>
            <span class="sq-rating">${p.rating}</span>
            <button class="sq-btn buy" data-promote="${p.id}" type="button" ${(s.budget ?? 0) < p.price ? 'disabled' : ''}>SIGN ${p.price}</button>
          </div>`).join('') : '<p class="online-note">No kids right now. New kids come at the end of the season.</p>'}</div>
        </section>
        <section class="club-card wide">
          <div class="panel-title">CLUB UPGRADES <small>Spend budget to grow the club</small></div>
          <div class="upg-list">${upgradesHtml}</div>
        </section>
        <section class="club-card wide">
          <div class="panel-title">CONTRACTS <small>Renew before the season ends</small></div>
          <div class="squad-list">${squad.map((p, i) => `<div class="squad-row">
            <span class="sq-role">${p.role}</span>
            <span class="sq-name">${esc(p.name)}${p.injury ? ' <em class="sq-hurt">HURT</em>' : ''}</span>
            <span class="sq-meta">${p.contract ?? 2}Y · WAGE ${p.wage ?? 0} · FORM ${p.form ?? 60}</span>
            <span class="sq-rating">${Math.round(p.rating)}</span>
            <button class="sq-btn" data-renew="${i}" type="button" ${s.done || (s.budget ?? 0) < Math.max(8, (p.wage || 0) * 2) ? 'disabled' : ''}>RENEW ${Math.max(8, (p.wage || 0) * 2)}</button>
          </div>`).join('')}</div>
        </section>
        ${offersHtml.replace('class="panel"', 'class="club-card wide"')}
        <section class="club-card wide">
          <div class="panel-title">HISTORY <small>${hist.length} season${hist.length === 1 ? '' : 's'}</small></div>
          ${hist.length ? `<div class="hist-list">${hist.slice().reverse().map((h) => `<div class="hist-row">
            <b>S${h.seasonNo}</b>
            <span>${(DIVISIONS.find((d) => d.id === h.division) || { name: h.division }).name}</span>
            <span>#${h.pos + 1} · ${h.pts} pts</span>
            <span class="hist-out ${h.outcome}">${h.outcome === 'champion' ? 'CHAMPIONS' : h.outcome === 'bottom' ? 'BOTTOM 3' : 'SAFE'}</span>
            <span>${h.topScorer ? esc(h.topScorer.name) + ' · ' + h.topScorer.goals + 'G' : ''}</span>
            <span>${h.objectives ?? 0}/${h.objectivesTotal ?? 3} objectives</span>
            ${h.champions ? `<span class="hist-ch">★ ${h.champions} Champions Cup</span>` : ''}
          </div>`).join('')}</div>` : '<p class="online-note">No seasons finished yet. Your story starts here.</p>'}
        </section>
      </div>
    </div>`;
  } else {
    const head = `<div class="tbl-row tbl-head"><span class="tbl-pos">#</span><span class="tbl-club">CLUB</span><span class="tbl-n">P</span><span class="tbl-n">W</span><span class="tbl-n">D</span><span class="tbl-n">L</span><span class="tbl-n">GD</span><span class="tbl-pts">PTS</span></div>`;
    const rows = sorted.map((r, i) => {
      const c = CLUBS[r.club];
      const gd = r.gf - r.ga;
      const posCls = i === 0 ? 'top' : i >= sorted.length - 3 ? 'bottom' : '';
      return `<div class="tbl-row ${r.club === s.club ? 'me' : ''} ${posCls}">
        <span class="tbl-pos">${i + 1}</span>
        <span class="tbl-club"><span class="cup-crest">${crestSvg(c.crest)}</span>${c.short}</span>
        <span class="tbl-n">${r.played}</span><span class="tbl-n">${r.w}</span><span class="tbl-n">${r.d}</span><span class="tbl-n">${r.l}</span>
        <span class="tbl-n">${gd > 0 ? '+' : ''}${gd}</span><span class="tbl-pts">${r.pts}</span>
      </div>`;
    }).join('');
    let right;
    if (s.done) {
      const outTitle = s.outcome === 'champion' ? 'CHAMPIONS!' : s.outcome === 'bottom' ? 'BOTTOM THREE' : 'SEASON OVER';
      const nextDiv = DIVISIONS.find((d) => d.id === s.nextDivision) || div;
      const divTitle = (d) => d.name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
      const outNote = s.outcome === 'champion'
        ? `You won the ${divTitle(div)} with ${myClub.name}. What a season!`
        : s.outcome === 'bottom' ? `You finished in the bottom three of the ${divTitle(div)}. The board wants a big step up next season.`
        : `You finished ${s.position + 1} of ${sorted.length} in the ${divTitle(div)}.`;
      const aw = s.awards;
      const awardsHtml = aw ? `<div class="awards-row">
          <span>★ GOLDEN BOOT <b>${esc(aw.goldenBoot ? aw.goldenBoot.name : '-')}</b> ${aw.goldenBoot ? aw.goldenBoot.goals : 0}G</span>
          <span>◆ MVP <b>${esc(aw.mvp ? aw.mvp.name : '-')}</b> ${Math.round(aw.mvp ? aw.mvp.rating : 0)}</span>
          <span>✓ OBJECTIVES <b>${aw.objectives}/3</b> +${aw.objectiveBonus}</span>
        </div>` : '';
      right = `<div class="panel cup-final">
        <div class="cup-trophy">${s.outcome === 'champion' ? '★' : s.outcome === 'bottom' ? '↓' : '●'}</div>
        <div class="panel-title">${outTitle} <small>${myClub.name}</small></div>
        <p class="online-note">${outNote}</p>
        ${awardsHtml}
        <div class="opt-blurb">Next season: ${div.name} · Season ${(s.seasonNo || 1) + 1} · Board trust ${s.reputation ?? 40}</div>
        <div class="select-foot">
          <button class="btn-ghost" id="btn-season-new" type="button">NEW CAREER</button>
          <button class="btn-primary" id="btn-season-next" type="button">NEXT SEASON</button>
        </div>
      </div>`;
    } else {
      const opp = CLUBS[fx.opp];
      const diff = DIFFICULTY[sel.difficulty] || DIFFICULTY.pro;
      const len = LENGTHS.find((l) => l.id === sel.length) || LENGTHS[1];
      const hurt = squad.filter((p) => (p.injury || 0) > 0);
      const hurtNote = hurt.length ? `<div class="opt-blurb hurt-note">HURT: ${hurt.map((p) => esc(p.name) + ' (' + p.role + ')').join(', ')} — a young kid plays in that spot.</div>` : '';
      right = `<div class="panel">
        <div class="panel-title">ROUND ${s.round + 1} <small>${div.name}</small></div>
        <div class="cup-next">
          <div class="cup-next-team"><span class="cup-crest big">${crestSvg(myClub.crest)}</span><b>${myClub.short}</b></div>
          <span class="vs">VS</span>
          <div class="cup-next-team"><span class="cup-crest big">${crestSvg(opp.crest)}</span><b>${opp.short}</b></div>
        </div>
        <div class="opt-blurb">${opp.name} · ${opp.city} · ${diff.label} · ${len.label}</div>
        ${hurtNote}
        ${themeRow(sel, 'season-theme-row')}
        <div class="select-foot">
          <button class="btn-ghost" id="btn-season-new" type="button">NEW CAREER</button>
          <button class="btn-primary" id="btn-season-play" type="button">PLAY ROUND ${s.round + 1}</button>
        </div>
      </div>`;
    }
    const squadRows = squad.map((p, i) => `<div class="squad-row ${p.injury ? 'hurt' : ''}">
        <span class="sq-role">${p.role}</span>
        <span class="sq-name">${esc(p.name)}${p.injury ? ' <em class="sq-hurt">HURT</em>' : ''}${formTag(p)}</span>
        <span class="sq-meta">${p.age}y · ${p.goals}G · ${p.apps}P · ${p.contract ?? 2}Y</span>
        <span class="sq-rating">${Math.round(p.rating)}</span>
        ${s.done ? `<button class="sq-btn" data-sell="${i}" type="button">SELL ${playerValue(p)}</button>` : ''}
      </div>`).join('');
    const market = s.market || [];
    const marketHtml = s.done && market.length ? `<div class="panel">
        <div class="panel-title">TRANSFERS <small>Budget ${s.budget ?? 0}</small></div>
        <p class="online-note">Sign a player and he takes the place of the weakest player in the same role. Sell a player to make money and bring in a young kid from the academy.</p>
        <div class="market-list">${market.map((o) => `<div class="market-row">
          <span class="sq-role">${o.role}</span>
          <span class="sq-name">${esc(o.name)}</span>
          <span class="sq-meta">${o.age}y</span>
          <span class="sq-rating">${o.rating}</span>
          <button class="sq-btn buy" data-sign="${o.id}" type="button" ${(s.budget ?? 0) < o.price ? 'disabled' : ''}>SIGN ${o.price}</button>
        </div>`).join('')}</div>
      </div>` : '';
    const ch = s.champions;
    const chHtml = ch ? `<div class="panel ch-panel">
        <div class="panel-title">CHAMPIONS CUP <small>${ch.champion ? 'WINNERS' : ch.alive ? championsRoundName(ch) : 'OUT'}</small></div>
        <div class="cup-path">${championsPath(ch).map((r) => `
          <div class="cup-row ${r.next ? 'next' : ''} ${r.done ? (r.won ? 'won' : 'lost') : ''}">
            <span class="cup-round">${r.short}</span>
            <span class="cup-opp">${r.opp >= 0 ? `<span class="cup-crest">${crestSvg(CLUBS[r.opp].crest)}</span>${CLUBS[r.opp].short}` : '—'}</span>
            <span class="cup-res">${r.done ? `${r.gf}-${r.ga}${r.pens ? ' PENS' : ''}` : r.next ? 'NEXT' : '—'}</span>
          </div>`).join('')}</div>
        ${ch.alive && !ch.champion ? `<div class="select-foot"><button class="btn-primary" id="btn-ch-play" type="button">PLAY ${championsRoundName(ch)}</button></div>` : `<p class="online-note">${ch.champion ? 'You are the champions of the land! +120 coins and board trust.' : 'Out of the Champions Cup this season.'}</p>`}
      </div>` : (s.championsQualified ? `<div class="panel ch-panel"><div class="panel-title">CHAMPIONS CUP <small>NEXT SEASON</small></div><p class="online-note">You qualified for the Champions Cup! It starts next season.</p></div>` : '');
    content = `
      <div class="panel">
        <div class="panel-title">${div.name} <small>Season ${s.seasonNo || 1} · ${myClub.name}</small></div>
        <div class="tbl">${head}${rows}</div>
        <div class="tbl-key"><span><i class="dot top"></i>Champion · Champions Cup</span><span><i class="dot bottom"></i>Bottom three</span></div>
        <div class="panel-title squad-title">SQUAD <small>Rating ${squadRating(squad)} · Budget ${s.budget ?? 0}</small></div>
        <div class="squad-list">${squadRows}</div>
        <div class="panel-title squad-title">BOARD OBJECTIVES <small>Rewards go to the budget</small></div>
        <div class="obj-list">${objHtml}</div>
      </div>
      <div class="season-right">${right}${chHtml}${offersHtml}${marketHtml}</div>`;
  }
  body.innerHTML = tabs + content;
  bindTheme(body, app, () => renderSeason(app));
  body.querySelectorAll('[data-stab]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.setSeasonTab(el.dataset.stab); });
  });
  const newBtn = $('btn-season-new');
  if (newBtn) newBtn.addEventListener('click', () => { app.audio.ui(); app.abandonSeason(); });
  const playBtn = $('btn-season-play');
  if (playBtn) playBtn.addEventListener('click', () => { app.audio.uiBig(); app.startSeasonMatch(); });
  const nextBtn = $('btn-season-next');
  if (nextBtn) nextBtn.addEventListener('click', () => { app.audio.uiBig(); app.nextSeason(); });
  const chBtn = $('btn-ch-play');
  if (chBtn) chBtn.addEventListener('click', () => { app.audio.uiBig(); app.startChampionsMatch(); });
  body.querySelectorAll('[data-sign]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.seasonSign(Number(el.dataset.sign)); });
  });
  body.querySelectorAll('[data-sell]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.seasonSell(Number(el.dataset.sell)); });
  });
  body.querySelectorAll('[data-train]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.seasonTrain(el.dataset.train); });
  });
  body.querySelectorAll('[data-renew]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.seasonRenew(Number(el.dataset.renew)); });
  });
  body.querySelectorAll('[data-upgrade]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.seasonUpgrade(el.dataset.upgrade); });
  });
  body.querySelectorAll('[data-promote]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.seasonPromote(el.dataset.promote); });
  });
  body.querySelectorAll('[data-accept]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.uiBig(); app.seasonAcceptOffer(el.dataset.accept); });
  });
  body.querySelectorAll('[data-reject]').forEach((el) => {
    el.addEventListener('click', () => { app.audio.ui(); app.seasonRejectOffer(el.dataset.reject); });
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
