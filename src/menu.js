// Menus: main menu, team select, controls, pause, result.
import { CLUBS, DIFFICULTY, LENGTHS, VERSION } from './config.js';
import { crestSvg } from './crests.js';
import { GLYPHS } from './input.js';

const $ = (id) => document.getElementById(id);

function statRow(label, val) {
  return `<div class="tc-stat"><span>${label}</span><span class="tc-bar"><i style="width:${val}%"></i></span><b>${val}</b></div>`;
}

export function teamCard(club, idx, selected) {
  return `<button class="team-card ${selected ? 'sel' : ''}" data-team="${idx}" type="button">
    <div class="tc-top">
      <span class="tc-crest">${crestSvg(club.crest)}</span>
      <span class="tc-meta"><span class="tc-name">${club.name}</span><span class="tc-city">${club.city}</span></span>
    </div>
    <div class="tc-stats">${statRow('ATT', club.rating.att)}${statRow('MID', club.rating.mid)}${statRow('DEF', club.rating.def)}</div>
    <div class="tc-kit"><i style="background:${club.colors.primary}"></i><i style="background:${club.colors.secondary}"></i><i style="background:${club.colors.shorts}"></i></div>
  </button>`;
}

export function controlsHtml() {
  const row = (a, k) => `<div class="ctrl-row"><span>${a}</span><kbd>${k}</kbd></div>`;
  return `
    <div class="ctrl-col">
      <h4>Keyboard · P1</h4>
      ${row('Move', 'W A S D')}
      ${row('Pass', 'SPACE / J')}
      ${row('Shoot (hold)', 'K')}
      ${row('Through ball', 'L / E')}
      ${row('Slide tackle', 'X / F')}
      ${row('Switch player', 'Q / TAB')}
      ${row('Sprint', 'SHIFT')}
      ${row('Pause', 'ESC / P')}
    </div>
    <div class="ctrl-col">
      <h4>Gamepad · Xbox / PS</h4>
      ${row('Move', 'LEFT STICK')}
      ${row('Pass', 'A / ✕')}
      ${row('Shoot (hold)', 'B / ○')}
      ${row('Through ball', 'Y / △')}
      ${row('Slide tackle', 'X / □')}
      ${row('Switch player', 'LB RB / L1 R1')}
      ${row('Sprint', 'RT / R2')}
      ${row('Pause', 'START / OPTIONS')}
    </div>
    <div class="ctrl-col">
      <h4>Local 2P + Touch</h4>
      ${row('P2 move', 'ARROWS')}
      ${row('P2 pass', ',')}
      ${row('P2 shoot', '.')}
      ${row('P2 through', '/')}
      ${row('P2 slide', ';')}
      ${row('P2 switch', "'")}
      ${row('P2 sprint', 'R-SHIFT')}
      <div class="ctrl-note">Touch: left stick to move, buttons on the right. Hold SHOOT to fill the power bar. Two gamepads work too: P1 uses the first, P2 the second.</div>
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
      else if (action === 'local') app.openSelect('local');
      else if (action === 'online') app.openOnline();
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
        <div class="team-grid" id="grid-home">${CLUBS.map((c, i) => teamCard(c, i, i === sel.home)).join('')}</div>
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
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(home.crest)}</span>${home.short}<span class="vs">VS</span>${sel.away === -1 ? 'RANDOM' : away.short}<span class="tc-crest" style="width:34px;height:34px">${crestSvg(sel.away === -1 ? CLUBS[(sel.home + 1) % CLUBS.length].crest : away.crest)}</span></div>
          <button class="btn-primary" id="btn-kickoff" type="button">KICK OFF</button>
        </div>
      </div>`;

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
        <div class="team-grid small" data-who="${who}">${CLUBS.map((c, i) => teamCard(c, i, i === teamIdx)).join('')}</div>
      </div>`;
    body.innerHTML = `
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
  ];
  $('result-stats').innerHTML = rows.map(([label, l, r, ln, rn]) => {
    const total = Math.max(1, Number(ln) + Number(rn));
    const lp = Math.round((Number(ln) / total) * 100);
    return `<div class="rstat"><b>${l}</b><span class="rbar"><i style="width:${lp}%"></i></span><span class="rl">${label}</span><span class="rbar r"><i style="width:${100 - lp}%"></i></span><b>${r}</b></div>`;
  }).join('');
  $('result-note').textContent = info.note || '';
  $('btn-rematch').disabled = !!info.rematchDisabled;
  $('btn-change-teams').classList.toggle('hidden', !!info.hideChange);
  $('screen-result').classList.remove('hidden');
}
export function hideResult() { $('screen-result').classList.add('hidden'); }
