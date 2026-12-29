// HUD: scoreboard, clock, player card, commentary, minimap, hints, overlays, touch pad.
import { PITCH, CLUBS, ROLES } from './config.js';
import { crestSvg } from './crests.js';
import { formatClock } from './utils.js';
import { penaltyKickNumber } from './practice.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor(input) {
    this.input = input;
    this.el = $('hud');
    this.scoreHome = $('sb-score-home');
    this.scoreAway = $('sb-score-away');
    this.timeEl = $('sb-time');
    this.halfEl = $('sb-half');
    this.crestHome = $('sb-crest-home');
    this.crestAway = $('sb-crest-away');
    this.nameHome = $('sb-name-home');
    this.nameAway = $('sb-name-away');
    this.modeText = $('hud-mode-text');
    this.pcNum = $('pc-num');
    this.pcName = $('pc-name');
    this.pcRole = $('pc-role');
    this.pcPower = $('pc-power');
    this.pcStamina = $('pc-stamina');
    this.slideBtn = document.querySelector('.tbtn.t-slide');
    this.playerCard = $('player-card');
    this.commText = $('commentary-text');
    this.commEl = $('commentary');
    this.overlay = $('center-overlay');
    this.toastEl = $('toast');
    this.hintsEl = $('hints');
    this.mini = $('minimap');
    this.mctx = this.mini.getContext('2d');
    this.muteBtn = $('btn-mute');
    this.pauseBtn = $('btn-pause');
    this.overlayTimers = [];
    this.commTimer = 0;
    this.lastComm = '';
    this.toastTimer = 0;
    this.miniBg = null;
    this.miniT = 0;
    this.bindTouch();
  }

  show() { this.el.classList.remove('hidden'); }
  hide() { this.el.classList.add('hidden'); this.clearOverlay(); }

  setMatch(match, info = {}) {
    const [h, a] = match.teams;
    this.crestHome.innerHTML = crestSvg(h.club.crest);
    this.crestAway.innerHTML = crestSvg(a.club.crest);
    this.nameHome.textContent = h.club.short;
    this.nameAway.textContent = a.club.short;
    this.modeText.textContent = info.modeLabel || '1 PLAYER';
    this.scoreHome.textContent = '0';
    this.scoreAway.textContent = '0';
    this.timeEl.textContent = '0:00';
    this.halfEl.textContent = '1ST HALF';
    this.commText.textContent = 'Welcome to the Night League.';
    this.playerCard.classList.toggle('p2', !!info.p2Active);
    this.clearOverlay();
  }

  update(match, dt, teamIndex = 0) {
    const [h, a] = match.teams;
    if (this.scoreHome.textContent !== String(h.score)) { this.scoreHome.textContent = String(h.score); this.popScore(this.scoreHome); }
    if (this.scoreAway.textContent !== String(a.score)) { this.scoreAway.textContent = String(a.score); this.popScore(this.scoreAway); }
    if (match.mode === 'penalty' && match.pen) {
      const pen = match.pen;
      this.timeEl.textContent = 'PENS';
      this.halfEl.textContent = pen.done ? 'FULL TIME' : pen.sudden ? 'SUDDEN DEATH' : `KICK ${penaltyKickNumber(pen)}/5`;
    } else if (match.mode === 'freekick' && match.fk) {
      this.timeEl.textContent = `${match.fk.goals}/${match.fk.shots}`;
      this.halfEl.textContent = 'FREE KICKS';
    } else {
      const halfEnd = match.half === 1 ? match.totalSeconds / 2 : match.totalSeconds;
      const left = Math.max(0, halfEnd - match.time);
      this.timeEl.textContent = formatClock(left);
      this.halfEl.textContent = match.half === 1 ? '1ST HALF' : '2ND HALF';
    }

    // player card: show the human team's active player (team 0 first)
    const team = match.teams[teamIndex] || match.teams[0];
    const p = team.players[team.active];
    if (p) {
      this.pcNum.textContent = String(p.number);
      this.pcName.textContent = p.name.toUpperCase();
      this.pcRole.textContent = `${p.role} · ${team.club.short}`;
      const charging = p.charging ? p.charge : 0;
      this.pcPower.style.width = `${Math.round(charging * 100)}%`;
      const st = p.stamina ?? 1;
      if (this.pcStamina) {
        this.pcStamina.style.width = `${Math.round(st * 100)}%`;
        this.pcStamina.classList.toggle('low', st < 0.25);
      }
      const carrying = match.carrier === p;
      const tackleLabel = carrying ? 'CROSS' : 'SLIDE';
      if (this.slideBtn && this.slideBtn.textContent !== tackleLabel) this.slideBtn.textContent = tackleLabel;
      const hintLabel = document.querySelector('#hints .hint-tackle .hint-label');
      if (hintLabel && hintLabel.textContent !== tackleLabel) hintLabel.textContent = tackleLabel;
    }
    this.playerCard.classList.toggle('p2', team.index === 1);

    // timers
    if (this.commTimer > 0) {
      this.commTimer -= dt;
      if (this.commTimer <= 0) {
        this.commEl.style.opacity = '0.35';
      }
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
    this.miniT = (this.miniT || 0) - dt;
    if (this.miniT <= 0) {
      this.miniT = 1 / 30;
      this.drawMinimap(match);
    }
  }

  popScore(el) {
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  commentary(text) {
    if (!text || text === this.lastComm) return;
    this.lastComm = text;
    this.commText.textContent = text;
    this.commEl.style.opacity = '1';
    this.commEl.classList.remove('flash');
    void this.commEl.offsetWidth;
    this.commEl.classList.add('flash');
    this.commTimer = 4.5;
  }

  clearOverlay() {
    this.overlay.innerHTML = '';
    this.overlayTimers = [];
  }

  showOverlay(html, ms = 0) {
    this.overlay.innerHTML = html;
    if (ms > 0) {
      const t = setTimeout(() => { if (this.overlay.innerHTML === html) this.overlay.innerHTML = ''; }, ms);
      this.overlayTimers.push(t);
    }
  }

  countdown(n) {
    if (n > 0) this.showOverlay(`<div class="count-num">${n}</div>`, 950);
    else this.showOverlay(`<div class="count-num" style="color:var(--cyan)">GO!</div>`, 700);
  }

  goalBanner(team, scorer, minute, assistName = '') {
    this.showOverlay(`<div class="goal-banner">
      <h2>GOAL!</h2>
      <div class="gb-team" style="color:${team.club.colors.primary}">${team.club.name}</div>
      <div class="gb-scorer">${scorer ? scorer.name : ''} · ${scorer ? scorer.role : ''}${minute ? ` · ${minute}'` : ''}</div>
      ${assistName ? `<div class="gb-assist">ASSIST · ${assistName}</div>` : ''}
    </div>`, 3000);
  }

  statsHtml(match) {
    const [h, a] = match.teams;
    const poss = match.possession();
    const rows = [
      ['POSSESSION', `${poss[0]}%`, `${poss[1]}%`],
      ['SHOTS', h.stats.shots, a.stats.shots],
      ['ON TARGET', h.stats.onTarget, a.stats.onTarget],
      ['ASSISTS', h.stats.assists || 0, a.stats.assists || 0],
      ['CROSSES', h.stats.crosses || 0, a.stats.crosses || 0],
      ['THROUGH BALLS', h.stats.through || 0, a.stats.through || 0],
      ['ONE-TWOS', h.stats.oneTwos || 0, a.stats.oneTwos || 0],
      ['VOLLEYS', h.stats.volleys || 0, a.stats.volleys || 0],
      ['FINESSE', h.stats.finesse || 0, a.stats.finesse || 0],
      ['FOULS', h.stats.fouls || 0, a.stats.fouls || 0],
    ];
    return `<div class="ht-stats">${rows.map(([l, x, y]) => `<div class="ht-row"><b>${x}</b><span>${l}</span><b>${y}</b></div>`).join('')}</div>`;
  }

  bigMessage(title, sub, ms = 2200, color = 'var(--paper)') {
    this.showOverlay(`<div class="big-msg"><h2 style="color:${color}">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`, ms);
  }

  toast(text, actionLabel, onAction, ms = 4000) {
    this.toastEl.innerHTML = `<span>${text}</span>${actionLabel ? `<button id="toast-btn">${actionLabel}</button>` : ''}`;
    this.toastEl.classList.add('show');
    this.toastTimer = ms / 1000;
    if (actionLabel && onAction) {
      const b = $('toast-btn');
      if (b) b.onclick = () => { onAction(); this.toastEl.classList.remove('show'); };
    }
  }

  setHints(html) {
    this.hintsEl.innerHTML = html;
  }

  buildMinimapBg(W, H) {
    const bg = document.createElement('canvas');
    bg.width = W; bg.height = H;
    const g = bg.getContext('2d');
    const pad = 8;
    const pw = W - pad * 2, ph = H - pad * 2;
    const mx = (z) => pad + ((z + 34) / 68) * pw;
    const my = (x) => pad + ((x + 22) / 44) * ph;
    // grass
    g.fillStyle = 'rgba(30, 110, 62, 0.55)';
    g.fillRect(pad, pad, pw, ph);
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1;
    g.strokeRect(pad, pad, pw, ph);
    g.beginPath(); g.moveTo(mx(0), pad); g.lineTo(mx(0), pad + ph); g.stroke();
    g.beginPath(); g.arc(mx(0), my(0), (6 / 68) * pw, 0, Math.PI * 2); g.stroke();
    // boxes
    for (const s of [-1, 1]) {
      const z0 = s > 0 ? 25 : -34;
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.strokeRect(mx(z0), my(-11), (9 / 68) * pw, (22 / 44) * ph);
      g.strokeStyle = 'rgba(200,255,46,0.8)';
      g.strokeRect(mx(s > 0 ? 34 : -34) - (s > 0 ? 0 : 3), my(-3.2), 3, (6.4 / 44) * ph);
    }
    return bg;
  }

  drawMinimap(match) {
    const g = this.mctx;
    const W = this.mini.width, H = this.mini.height;
    if (!this.miniBg) this.miniBg = this.buildMinimapBg(W, H);
    g.clearRect(0, 0, W, H);
    g.drawImage(this.miniBg, 0, 0);
    const pad = 8;
    const pw = W - pad * 2, ph = H - pad * 2;
    const mx = (z) => pad + ((z + 34) / 68) * pw;
    const my = (x) => pad + ((x + 22) / 44) * ph;
    // players
    for (const t of match.teams) {
      for (const p of t.players) {
        const px = mx(p.z), py = my(p.x);
        const active = t.human && p.idx === t.active;
        g.beginPath();
        g.arc(px, py, active ? 4.2 : 3, 0, Math.PI * 2);
        g.fillStyle = t.club.colors.primary;
        g.fill();
        g.lineWidth = active ? 2 : 1;
        g.strokeStyle = active ? '#ffffff' : 'rgba(0,0,0,0.6)';
        g.stroke();
        if (p.idx === 0) {
          g.fillStyle = '#ffffff';
          g.fillRect(px - 1.5, py - 1.5, 3, 3);
        }
      }
    }
    // ball
    const b = match.ball;
    g.beginPath();
    g.arc(mx(b.z), my(b.x), 2.6, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.strokeStyle = '#060a12';
    g.lineWidth = 1;
    g.stroke();
  }

  bindTouch() {
    const input = this.input;
    const zone = $('stick-zone');
    const knob = $('stick-knob');
    const base = zone.querySelector('.stick-base');
    let stickId = null;
    const setStick = (e) => {
      const r = base.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const max = r.width * 0.38;
      const l = Math.hypot(dx, dy);
      if (l > max) { dx = (dx / l) * max; dy = (dy / l) * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      input.touch.moveX = dx / max;
      input.touch.moveY = -dy / max;
      input.touch.active = true;
      input.lastDevice = 'touch';
    };
    const resetStick = () => {
      stickId = null;
      knob.style.transform = 'translate(0,0)';
      input.touch.moveX = 0;
      input.touch.moveY = 0;
    };
    zone.addEventListener('pointerdown', (e) => {
      stickId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      setStick(e);
      e.preventDefault();
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === stickId) setStick(e);
    });
    const up = (e) => { if (e.pointerId === stickId) resetStick(); };
    zone.addEventListener('pointerup', up);
    zone.addEventListener('pointercancel', up);

    document.querySelectorAll('.tbtn[data-touch]').forEach((btn) => {
      const name = btn.dataset.touch;
      const down = (e) => {
        e.preventDefault();
        input.touch.held[name] = true;
        if (!input.touch.tapped) input.touch.tapped = {};
        input.touch.tapped[name] = true;
        input.touch.active = true;
        input.lastDevice = 'touch';
        btn.classList.add('down');
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      };
      const upBtn = (e) => {
        input.touch.held[name] = false;
        btn.classList.remove('down');
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', upBtn);
      btn.addEventListener('pointercancel', upBtn);
      btn.addEventListener('lostpointercapture', upBtn);
    });
  }
}

export function hintHtml(glyphs, label = '', cls = '', keys = null) {
  const all = [
    ['move', 'MOVE', glyphs.move], ['pass', 'PASS', glyphs.pass], ['shoot', 'SHOOT', glyphs.shoot], ['through', 'THRU', glyphs.through],
    ['skill', 'SKILL', glyphs.skill], ['tackle', 'SLIDE', glyphs.tackle], ['switch', 'SWAP', glyphs.switch], ['sprint', 'RUN', glyphs.sprint],
  ];
  const items = keys ? all.filter((x) => keys.includes(x[0])) : all;
  return items.map(([key, a, k]) => `<span class="hint ${cls}${key === 'tackle' ? ' hint-tackle' : ''}">${label ? `<b style="color:var(--lime);font-family:var(--font-d);font-style:italic">${label}</b>` : ''}<kbd>${k}</kbd><span class="hint-label">${a}</span></span>`).join('');
}
