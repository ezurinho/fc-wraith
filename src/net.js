// Online 1v1: WebSocket client, snapshot interpolation and the room lobby UI.
import { CLUBS, LEAGUES, LENGTHS, THEMES } from './config.js';
import { crestSvg } from './crests.js';
import { clamp, lerp, angleDiff } from './utils.js';
import { showResult } from './menu.js';
import { playerOpponent, roundName } from './cup.js';
import { onlineRank } from './career.js';

const $ = (id) => document.getElementById(id);

export class OnlineClient {
  constructor(app) {
    this.app = app;
    this.ws = null;
    this.role = null;
    this.code = '';
    this.peer = false;
    this.handlers = new Map();
    this.snapA = null;
    this.snapB = null;
    this.lastInputSent = 0;
    this.pendingEdges = { pass: false, shoot: false, shootReleased: false, tackle: false, through: false, switch: false };
    this.guestInput = { moveX: 0, moveY: 0, pass: false, shoot: false, shootHeld: false, shootReleased: false, tackle: false, through: false, switch: false, sprint: false };
    this.lastStateSent = 0;
    this.connected = false;
    this.manualClose = false;
    this.reconnectTries = 0;
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.everOpen = false;
  }

  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, []);
    this.handlers.get(type).push(fn);
  }

  emit(type, data) {
    const list = this.handlers.get(type);
    if (list) for (const fn of list) fn(data);
  }

  async createRoom() {
    const res = await fetch('/api/room', { method: 'POST' });
    if (!res.ok) throw new Error('Could not create a room');
    const data = await res.json();
    this.connect(data.code, 'host');
    return data.code;
  }

  async joinRoom(code) {
    const res = await fetch(`/api/room/${encodeURIComponent(code)}`);
    if (!res.ok) throw new Error('Room not found');
    const data = await res.json();
    if (!data.exists) throw new Error('Room not found');
    if (data.full) throw new Error('Room is full');
    this.connect(code, 'guest');
  }

  connect(code, role, isReconnect = false) {
    if (!isReconnect) {
      this.close();
      this.reconnectTries = 0;
      this.peer = false;
      this.everOpen = false;
      this.snapA = this.snapB = null;
    }
    this.code = code;
    this.role = role;
    this.manualClose = false;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${location.host}/ws?room=${encodeURIComponent(code)}&role=${role}`;
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.connected = true;
      this.everOpen = true;
      this.reconnectTries = 0;
      this.startPing();
      this.emit(isReconnect ? 'reconnected' : 'open', { code, role });
    };
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      let msg;
      try { msg = JSON.parse(e.data); } catch (err) { return; }
      if (msg.t === 'welcome') {
        this.peer = !!msg.peer;
        this.emit('welcome', msg);
      } else if (msg.t === 'peer-joined') {
        this.peer = true;
        this.emit('peer-joined');
      } else if (msg.t === 'peer-left') {
        this.peer = false;
        this.emit('peer-left');
      } else if (msg.t === 'msg') {
        const d = msg.data || {};
        if (d.k === 'state') {
          this.onState(d);
        } else if (d.k === 'input') {
          this.onGuestInput(d);
        } else {
          this.emit(d.k, d);
        }
      } else if (msg.t === 'error') {
        this.emit('error', msg);
      }
    };
    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.connected = false;
      this.stopPing();
      if (e && e.code === 4001) {
        this.manualClose = true;
        this.emit('replaced');
        return;
      }
      this.emit('closed');
      if (!this.manualClose && this.everOpen) this.scheduleReconnect();
    };
    ws.onerror = () => {
      if (this.ws !== ws) return;
      this.emit('error', { message: 'Connection error' });
    };
  }

  scheduleReconnect() {
    if (this.reconnectTimer || !this.code || !this.role || this.manualClose) return;
    if (this.reconnectTries >= 6) {
      this.emit('gave-up');
      return;
    }
    const delay = Math.min(4000, 500 * Math.pow(1.7, this.reconnectTries));
    this.reconnectTries++;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.manualClose) return;
      this.connect(this.code, this.role, true);
    }, delay);
  }

  startPing() {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === 1) {
        try { this.ws.send(JSON.stringify({ t: 'ping', ts: Date.now() })); } catch (e) { /* ignore */ }
      }
    }, 15000);
  }

  stopPing() {
    if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
  }

  close() {
    this.manualClose = true;
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    this.stopPing();
    if (this.ws) {
      try { this.ws.onclose = null; this.ws.close(); } catch (e) { /* ignore */ }
      this.ws = null;
    }
    this.connected = false;
    this.peer = false;
  }

  send(data) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify({ t: 'relay', data }));
    }
  }

  onState(d) {
    const now = performance.now();
    const snap = d.s;
    if (!this.snapB) {
      this.snapA = { ...snap, at: now };
      this.snapB = { ...snap, at: now };
    } else {
      this.snapA = this.snapB;
      this.snapB = { ...snap, at: now };
    }
    if (d.e && d.e.length) this.emit('events', d.e);
  }

  onGuestInput(d) {
    const g = this.guestInput;
    g.moveX = d.moveX || 0;
    g.moveY = d.moveY || 0;
    g.sprint = !!d.sprint;
    g.shootHeld = !!d.shootHeld;
    g.pass = g.pass || !!d.pass;
    g.shoot = g.shoot || !!d.shoot;
    g.shootReleased = g.shootReleased || !!d.shootReleased;
    g.tackle = g.tackle || !!d.tackle;
    g.through = g.through || !!d.through;
    g.switch = g.switch || !!d.switch;
  }

  clearGuestEdges() {
    const g = this.guestInput;
    g.pass = g.shoot = g.shootReleased = g.tackle = g.through = g.switch = false;
  }

  sendInput(st) {
    const now = performance.now();
    const e = this.pendingEdges;
    e.pass = e.pass || !!st.pass;
    e.shoot = e.shoot || !!st.shoot;
    e.shootReleased = e.shootReleased || !!st.shootReleased;
    e.tackle = e.tackle || !!st.tackle;
    e.through = e.through || !!st.through;
    e.switch = e.switch || !!st.switch;
    const hasEdge = e.pass || e.shoot || e.shootReleased || e.tackle || e.through || e.switch;
    if (!hasEdge && now - this.lastInputSent < 33) return;
    this.lastInputSent = now;
    this.send({
      k: 'input',
      moveX: +st.moveX.toFixed(2), moveY: +st.moveY.toFixed(2),
      sprint: !!st.sprint, shootHeld: !!st.shootHeld,
      pass: e.pass, shoot: e.shoot, shootReleased: e.shootReleased,
      tackle: e.tackle, through: e.through, switch: e.switch,
    });
    e.pass = e.shoot = e.shootReleased = e.tackle = e.through = e.switch = false;
  }

  sendState(snap, events) {
    this.send({ k: 'state', s: snap, e: events });
  }

  // interpolated snapshot for the guest
  sample(now) {
    if (!this.snapB) return null;
    const A = this.snapA, B = this.snapB;
    const span = Math.max(1, B.at - A.at);
    let a = (now - 90 - A.at) / span;
    a = clamp(a, 0, 1.35);
    const out = { ...B };
    out.ball = B.ball.slice();
    for (let i = 0; i < 3; i++) out.ball[i] = lerp(A.ball[i], B.ball[i], a);
    for (let i = 3; i < 6; i++) out.ball[i] = lerp(A.ball[i], B.ball[i], Math.min(a, 1));
    out.players = B.players.map((bp, i) => {
      const ap = A.players[i] || bp;
      const x = lerp(ap[0], bp[0], a);
      const z = lerp(ap[1], bp[1], a);
      const yaw = ap[2] + angleDiff(ap[2], bp[2]) * Math.min(a, 1);
      return [x, z, yaw, bp[3], bp[4], bp[5], bp[6], bp[7], bp[8]];
    });
    return out;
  }
}

export function serializeEvent(ev) {
  const out = { type: ev.type };
  if (ev.kind) out.kind = ev.kind;
  if (ev.text) out.text = ev.text;
  if (ev.power != null) out.power = ev.power;
  if (ev.team != null) out.team = ev.team;
  if (ev.player) { out.team = ev.player.team; out.playerId = ev.player.id; }
  if (ev.scorer) { out.scorerId = ev.scorer.id; out.team = ev.scorer.team; }
  if (ev.assist) out.assistId = ev.assist.id;
  if (ev.side != null) out.side = ev.side;
  return out;
}

// ---------- lobby UI ----------
const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanName = (s) => String(s == null ? '' : s).replace(/[^\w .\-]/g, '').trim().slice(0, 12).toUpperCase() || 'PLAYER';

export function initOnline(app) {
  const net = new OnlineClient(app);
  app.net = net;
  const body = $('online-body');
  const statusEl = $('online-status');
  const NAME_KEY = 'fcw_name';
  const loadName = () => { try { return cleanName(window.localStorage.getItem(NAME_KEY) || ''); } catch (e) { return 'PLAYER'; } };
  const saveName = (n) => { try { window.localStorage.setItem(NAME_KEY, n); } catch (e) { /* ignore */ } };
  let myName = loadName();
  const lobby = { hostTeam: app.selection.home, guestTeam: app.selection.away, hostLeague: CLUBS[app.selection.home].league, guestLeague: CLUBS[app.selection.away].league, length: app.selection.length, theme: app.selection.theme || 'night', hostName: myName, guestName: 'GUEST', cup: false, coop: false };
  const activeCup = () => (app.cup && app.cup.alive && !app.cup.champion ? app.cup : null);
  let view = 'choose';
  let errText = '';
  let board = [];
  let boardLoaded = false;
  let quick = null;
  let quickSearching = false;
  let cupSearch = false;

  function setStatus(t) { statusEl.textContent = t; }

  function pickRow(selected, disabled, attr, league) {
    return CLUBS.map((c, i) => ({ c, i })).filter((x) => x.c.league === league).map(({ c, i }) => `<button class="pick-crest ${i === selected ? 'sel' : ''}" data-${attr}="${i}" type="button" title="${escHtml(c.name)}" ${disabled ? 'disabled' : ''}>${crestSvg(c.crest)}</button>`).join('');
  }

  function pickLeagueTabs(league, attr) {
    return `<div class="league-tabs scroll pick-league-tabs">${LEAGUES.map((l) => `<button class="pill ${l.id === league ? 'sel' : ''}" data-${attr}="${l.id}" type="button" title="${escHtml(l.name)}">${escHtml(l.short)}</button>`).join('')}</div>`;
  }

  function firstInLeague(league, notTeam) {
    const list = CLUBS.map((c, i) => ({ c, i })).filter((x) => x.c.league === league);
    const pick = list.find((x) => x.i !== notTeam) || list[0];
    return pick ? pick.i : notTeam;
  }

  function themePills(id, selected) {
    return `<div class="opt-row" id="${id}">${THEMES.map((t) => `<button class="pill ${t.id === selected ? 'sel' : ''}" data-theme="${t.id}" type="button">${t.label}</button>`).join('')}</div>`;
  }

  function boardHtml() {
    if (!board.length) {
      return `<p class="online-note">${boardLoaded ? 'No online wins yet. Be the first name on the board.' : 'Loading the board…'}</p>`;
    }
    return board.slice(0, 10).map((e, i) => {
      const club = CLUBS.find((c) => c.id === e.club);
      return `<div class="lb-row ${i === 0 ? 'first' : ''}"><span class="lb-pos">${i + 1}</span>${club ? `<span class="cup-crest">${crestSvg(club.crest)}</span>` : '<span class="cup-crest"></span>'}<b>${escHtml(e.name)}</b><span class="lb-w">${e.wins} W</span><span class="lb-l">${e.losses} L</span></div>`;
    }).join('');
  }

  async function loadBoard() {
    try {
      const res = await fetch('/api/leaderboard', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) board = data;
      }
    } catch (e) { /* offline is fine */ }
    boardLoaded = true;
    const el = body.querySelector('.lb-list');
    if (el && view === 'choose') el.innerHTML = boardHtml();
  }

  function cancelQuick() {
    if (quick) {
      const ws = quick.ws;
      quick = null;
      try { ws.onclose = null; ws.onmessage = null; ws.close(); } catch (e) { /* ignore */ }
    }
    quickSearching = false;
  }

  function startQuick() {
    cancelQuick();
    app.audio.resume();
    app.audio.uiBig();
    errText = '';
    quickSearching = true;
    renderChoose();
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws/quick`);
    quick = { ws };
    ws.onmessage = (e) => {
      let msg;
      try { msg = JSON.parse(e.data); } catch (err) { return; }
      if (msg.t === 'matched' && msg.code) {
        const role = msg.role === 'host' ? 'host' : 'guest';
        const myCup = activeCup();
        const cupWanted = cupSearch || !!myCup;
        cancelQuick();
        lobby.cup = cupWanted;
        lobby.coop = false;
        const other = app.selection.away === app.selection.home ? (app.selection.home + 1) % CLUBS.length : app.selection.away;
        if (role === 'host') {
          lobby.hostTeam = myCup ? myCup.club : app.selection.home;
          lobby.guestTeam = myCup ? playerOpponent(myCup) : (other === lobby.hostTeam ? (lobby.hostTeam + 1) % CLUBS.length : other);
          lobby.hostName = myName;
          lobby.guestName = 'GUEST';
        } else {
          lobby.hostTeam = app.selection.home;
          lobby.guestTeam = myCup ? myCup.club : other;
          lobby.hostName = 'HOST';
          lobby.guestName = myName;
        }
        lobby.hostLeague = CLUBS[lobby.hostTeam].league;
        lobby.guestLeague = CLUBS[lobby.guestTeam].league;
        lobby.length = app.selection.length;
        lobby.theme = app.selection.theme || 'night';
        net.connect(msg.code, role);
      }
    };
    ws.onclose = () => {
      if (quick && quick.ws === ws && quickSearching) {
        quick = null;
        quickSearching = false;
        errText = 'Quick match closed. Try again.';
        renderChoose();
      }
    };
    ws.onerror = () => { /* onclose handles it */ };
  }

  function renderChoose() {
    view = 'choose';
    const cup = activeCup();
    setStatus(quickSearching ? (cupSearch ? 'CUP SEARCH…' : 'SEARCHING…') : 'OFFLINE');
    const pre = (app.pendingRoom || '').toUpperCase();
    const rank = onlineRank((app.career && app.career.stats && app.career.stats.onlineWins) || 0);
    body.className = 'online-body';
    const cupBanner = cupSearch && cup ? `<div class="panel wide cup-banner">
        <div class="panel-title">ONLINE CUP <small>${roundName(cup)} · ${CLUBS[cup.club].name}</small></div>
        <p class="online-note">Quick match is looking for a real player. When one joins, you play this round against them. Win and you go through in your cup.</p>
      </div>` : '';
    body.innerHTML = `
      ${cupBanner}
      <div class="panel">
        <div class="panel-title">QUICK MATCH <small>Play a random player</small></div>
        ${quickSearching
          ? `<div class="wait-line"><span class="spin"></span><span>Looking for another player…</span></div><button class="btn-ghost" id="btn-quick-cancel" type="button">CANCEL</button>`
          : `<p class="online-note">Press PLAY and we find another player for you. No code needed. You get a room like normal.</p><button class="btn-primary" id="btn-quick" type="button">PLAY QUICK MATCH</button>`}
        <div class="panel-title" style="margin-top:6px">YOUR NAME <small>Rank <b class="rank-${rank.id}">${rank.name}</b> · ${rank.next ? `${rank.toNext} win${rank.toNext === 1 ? '' : 's'} to ${rank.next}` : 'top rank'}</small></div>
        <input class="name-input" id="player-name" maxlength="12" placeholder="PLAYER" autocomplete="off" spellcheck="false" value="${escHtml(myName)}" />
        <div class="online-err" id="online-err">${escHtml(errText)}</div>
      </div>
      <div class="panel">
        <div class="panel-title">CREATE A ROOM <small>You get a code to share</small></div>
        <p class="online-note">Make a room and send the code (or the link) to a friend. They open this page, click ONLINE 1v1 and join. You are the home team and you start the match.</p>
        <button class="btn-primary" id="btn-create-room" type="button">CREATE ROOM</button>
      </div>
      <div class="panel">
        <div class="panel-title">HOW IT WORKS <small>Three easy steps</small></div>
        <ol class="how-list">
          <li><b>1</b><span>Type your name. It shows on the board.</span></li>
          <li><b>2</b><span>Play quick match, or send a room code to a friend.</span></li>
          <li><b>3</b><span>The host picks the clubs and starts. The winner goes on the board.</span></li>
        </ol>
      </div>
      <div class="panel">
        <div class="panel-title">JOIN A ROOM <small>Type the 4-letter code</small></div>
        <input class="code-input" id="join-code" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${pre}" />
        <button class="btn-primary" id="btn-join-room" type="button">JOIN ROOM</button>
        <p class="online-note">The room code has 4 letters or numbers. Ask your friend for it.</p>
      </div>
      <div class="panel wide">
        <div class="panel-title">ONLINE RANKING <small>Top players by online wins</small></div>
        <div class="lb-list">${boardHtml()}</div>
      </div>`;
    const nameInput = $('player-name');
    nameInput.addEventListener('input', (e) => {
      const v = e.target.value.toUpperCase().replace(/[^A-Z0-9 .\-]/g, '').slice(0, 12);
      e.target.value = v;
      myName = cleanName(v);
      saveName(myName);
      if (net.connected) net.send({ k: 'name', name: myName });
    });
    if (quickSearching) {
      $('btn-quick-cancel').addEventListener('click', () => { app.audio.ui(); const wasCup = cupSearch; cancelQuick(); cupSearch = false; if (wasCup) app.openCup(); else renderChoose(); });
    } else {
      $('btn-quick').addEventListener('click', () => startQuick());
    }
    $('btn-create-room').addEventListener('click', async () => {
      app.audio.resume(); app.audio.uiBig();
      errText = '';
      try {
        const code = await net.createRoom();
        lobby.hostTeam = app.selection.home;
        lobby.guestTeam = app.selection.away === lobby.hostTeam ? (lobby.hostTeam + 1) % CLUBS.length : app.selection.away;
        lobby.hostLeague = CLUBS[lobby.hostTeam].league;
        lobby.guestLeague = CLUBS[lobby.guestTeam].league;
        lobby.length = app.selection.length;
        lobby.theme = app.selection.theme || 'night';
        lobby.hostName = myName;
        lobby.guestName = 'GUEST';
      } catch (e) {
        errText = e.message || 'Could not create a room';
        renderChoose();
      }
    });
    const join = async () => {
      app.audio.resume(); app.audio.uiBig();
      const code = ($('join-code').value || '').trim().toUpperCase();
      if (code.length !== 4) { errText = 'Type the 4-letter room code.'; renderChoose(); return; }
      errText = '';
      try {
        await net.joinRoom(code);
      } catch (e) {
        errText = e.message || 'Room not found';
        renderChoose();
      }
    };
    $('btn-join-room').addEventListener('click', join);
    $('join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
    $('join-code').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); });
    loadBoard();
  }

  function sendLobby() {
    net.send({ k: 'lobby', hostTeam: lobby.hostTeam, guestTeam: lobby.guestTeam, length: lobby.length, theme: lobby.theme, hostName: myName, cup: !!lobby.cup, coop: !!lobby.coop });
  }

  function renderHost() {
    view = 'host';
    const url = `${location.origin}${location.pathname}?room=${net.code}`;
    const cup = activeCup();
    const cupNote = lobby.coop
      ? 'CO-OP 2v2. You and your friend play on the same team vs the computer. You control the active player, your friend controls the nearest team mate.'
      : lobby.cup
      ? (cup ? `ONLINE CUP · ${roundName(cup)}. Your friend's club comes from their own cup run. Win and you go through.` : 'CUP MATCH. Your friend plays this round for their cup.')
      : '';
    setStatus(net.peer ? 'OPPONENT JOINED' : 'WAITING FOR OPPONENT');
    body.className = 'online-body';
    body.innerHTML = `
      <div class="panel">
        <div class="panel-title">ROOM CODE</div>
        <div class="room-code" id="room-code">${net.code}</div>
        <div class="room-link"><input id="room-url" readonly value="${url}" /><button class="btn-ghost" id="btn-copy-link" type="button">COPY LINK</button></div>
        <div class="wait-line" id="host-wait">${net.peer ? '<span style="color:var(--lime)">●</span><span>Opponent joined! Pick clubs and start.</span>' : '<span class="spin"></span><span>Waiting for opponent…</span>'}</div>
        <p class="online-note">Send the code or the link to your friend. You play as the home team. Press START MATCH when they are in.</p>
      </div>
      <div class="panel">
        <div class="panel-title">MODE <small>${lobby.coop ? '2 players vs the computer' : '1 vs 1'}</small></div>
        <div class="opt-row" id="online-mode">
          <button class="pill ${lobby.coop ? '' : 'sel'}" data-mode="1v1" type="button">1v1</button>
          <button class="pill ${lobby.coop ? 'sel' : ''}" data-mode="coop" type="button">2v2 CO-OP</button>
        </div>
        <div class="panel-title">YOUR CLUB <small>${lobby.coop ? 'Both players' : 'Home team'} · ${escHtml(myName)}</small></div>
        ${pickLeagueTabs(lobby.hostLeague, 'hostleague')}
        <div class="pick-row" id="host-picks">${pickRow(lobby.hostTeam, false, 'hostpick', lobby.hostLeague)}</div>
        <div class="panel-title">${lobby.coop ? 'AI CLUB' : 'OPPONENT CLUB'} <small id="guest-pick-label">${lobby.coop ? `Computer · ${CLUBS[lobby.guestTeam].name}` : net.peer ? `${escHtml(lobby.guestName)} · ${CLUBS[lobby.guestTeam].name}` : 'Waiting…'}</small></div>
        ${pickLeagueTabs(lobby.guestLeague, 'guestleague')}
        <div class="pick-row" id="guest-picks">${pickRow(lobby.guestTeam, !lobby.coop, 'guestpick', lobby.guestLeague)}</div>
        ${cupNote ? `<p class="online-note cup-note">${cupNote}</p>` : ''}
        <div class="panel-title">MATCH LENGTH</div>
        <div class="opt-row" id="online-len">${LENGTHS.map((l) => `<button class="pill ${l.id === lobby.length ? 'sel' : ''}" data-len="${l.id}" type="button">${l.label}</button>`).join('')}</div>
        <div class="panel-title">STADIUM</div>
        ${themePills('online-theme', lobby.theme)}
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(CLUBS[lobby.hostTeam].crest)}</span>${CLUBS[lobby.hostTeam].short}<span class="vs">VS</span>${CLUBS[lobby.guestTeam].short}<span class="tc-crest" style="width:34px;height:34px">${crestSvg(CLUBS[lobby.guestTeam].crest)}</span></div>
          <button class="btn-primary" id="btn-online-start" type="button" ${net.peer ? '' : 'disabled'}>START MATCH</button>
        </div>
      </div>`;
    $('btn-copy-link').addEventListener('click', async () => {
      app.audio.ui();
      try {
        await navigator.clipboard.writeText(url);
        $('btn-copy-link').textContent = 'COPIED!';
      } catch (e) {
        const inp = $('room-url');
        inp.select();
        try { document.execCommand('copy'); $('btn-copy-link').textContent = 'COPIED!'; } catch (err) { /* ignore */ }
      }
      setTimeout(() => { const b = $('btn-copy-link'); if (b) b.textContent = 'COPY LINK'; }, 1600);
    });
    body.querySelectorAll('#online-mode .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        lobby.coop = el.dataset.mode === 'coop';
        if (lobby.coop) lobby.cup = false;
        sendLobby();
        renderHost();
      });
    });
    body.querySelectorAll('[data-hostleague]').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        lobby.hostLeague = el.dataset.hostleague;
        if (CLUBS[lobby.hostTeam].league !== lobby.hostLeague) lobby.hostTeam = firstInLeague(lobby.hostLeague, lobby.guestTeam);
        if (lobby.guestTeam === lobby.hostTeam) lobby.guestTeam = firstInLeague(lobby.guestLeague, lobby.hostTeam);
        sendLobby();
        renderHost();
      });
    });
    body.querySelectorAll('[data-guestleague]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!lobby.coop) return;
        app.audio.ui();
        lobby.guestLeague = el.dataset.guestleague;
        if (CLUBS[lobby.guestTeam].league !== lobby.guestLeague) lobby.guestTeam = firstInLeague(lobby.guestLeague, lobby.hostTeam);
        sendLobby();
        renderHost();
      });
    });
    body.querySelectorAll('#host-picks .pick-crest').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        lobby.hostTeam = Number(el.dataset.hostpick);
        if (lobby.guestTeam === lobby.hostTeam) lobby.guestTeam = firstInLeague(lobby.guestLeague, lobby.hostTeam);
        sendLobby();
        renderHost();
      });
    });
    body.querySelectorAll('#guest-picks .pick-crest').forEach((el) => {
      el.addEventListener('click', () => {
        if (!lobby.coop) return;
        app.audio.ui();
        lobby.guestTeam = Number(el.dataset.guestpick);
        if (lobby.guestTeam === lobby.hostTeam) lobby.guestTeam = firstInLeague(lobby.guestLeague, lobby.hostTeam);
        sendLobby();
        renderHost();
      });
    });
    body.querySelectorAll('#online-len .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        lobby.length = el.dataset.len;
        sendLobby();
        renderHost();
      });
    });
    body.querySelectorAll('#online-theme .pill').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        lobby.theme = el.dataset.theme;
        sendLobby();
        renderHost();
      });
    });
    $('btn-online-start').addEventListener('click', () => {
      if (!net.peer) return;
      app.audio.uiBig();
      const len = LENGTHS.find((l) => l.id === lobby.length) || LENGTHS[1];
      const config = { home: lobby.hostTeam, away: lobby.guestTeam, seconds: len.seconds, difficulty: 'pro', theme: lobby.theme, hostName: myName, guestName: lobby.guestName, cup: !!lobby.cup, coop: !!lobby.coop };
      net.send({ k: 'start', config });
      app.startOnlineMatch(config, 'host');
    });
  }

  function renderGuest() {
    view = 'guest';
    const cup = activeCup();
    const cupNote = lobby.coop
      ? 'CO-OP 2v2. You and the host play on the same team vs the computer. You control the nearest team mate to the ball.'
      : lobby.cup
      ? (cup ? `ONLINE CUP · ${roundName(cup)}. This round counts for your cup run. Win and you go through.` : 'CUP MATCH. Your friend plays this round for their cup.')
      : '';
    setStatus('CONNECTED');
    body.className = 'online-body';
    const themeLabel = (THEMES.find((t) => t.id === lobby.theme) || THEMES[0]).label;
    body.innerHTML = `
      <div class="panel">
        <div class="panel-title">CONNECTED TO ROOM</div>
        <div class="room-code">${net.code}</div>
        <div class="wait-line"><span class="spin"></span><span id="guest-wait">Waiting for the host to start…</span></div>
        <p class="online-note">Pick your club. You play as the away team. The host starts the match when both players are ready.</p>
        <div class="opt-blurb">Host: ${escHtml(lobby.hostName)} · Stadium: ${themeLabel}</div>
        ${cupNote ? `<p class="online-note cup-note">${cupNote}</p>` : ''}
      </div>
      <div class="panel">
        <div class="panel-title">${lobby.coop ? 'YOUR TEAM' : 'YOUR CLUB'} <small>${lobby.coop ? 'Co-op with ' + escHtml(lobby.hostName) : 'Away team · ' + escHtml(myName)}</small></div>
        ${lobby.coop ? '' : pickLeagueTabs(lobby.guestLeague, 'guestleague')}
        <div class="pick-row" id="guest-picks">${pickRow(lobby.coop ? lobby.hostTeam : lobby.guestTeam, lobby.coop || !!(lobby.cup && cup), 'guestpick', lobby.coop ? CLUBS[lobby.hostTeam].league : lobby.guestLeague)}</div>
        <div class="panel-title">${lobby.coop ? 'AI CLUB' : 'HOST CLUB'} <small id="host-pick-label">${lobby.coop ? 'Computer · ' + CLUBS[lobby.guestTeam].name : escHtml(lobby.hostName) + ' · ' + CLUBS[lobby.hostTeam].name}</small></div>
        <div class="pick-row" id="host-picks">${pickRow(lobby.guestTeam, true, 'hostpick', CLUBS[lobby.guestTeam].league)}</div>
        <div class="select-foot">
          <div class="matchup-mini"><span class="tc-crest" style="width:34px;height:34px">${crestSvg(CLUBS[lobby.hostTeam].crest)}</span>${CLUBS[lobby.hostTeam].short}<span class="vs">VS</span>${CLUBS[lobby.guestTeam].short}<span class="tc-crest" style="width:34px;height:34px">${crestSvg(CLUBS[lobby.guestTeam].crest)}</span></div>
        </div>
      </div>`;
    body.querySelectorAll('[data-guestleague]').forEach((el) => {
      el.addEventListener('click', () => {
        if (lobby.coop || (lobby.cup && cup)) return;
        app.audio.ui();
        lobby.guestLeague = el.dataset.guestleague;
        if (CLUBS[lobby.guestTeam].league !== lobby.guestLeague) lobby.guestTeam = firstInLeague(lobby.guestLeague, lobby.hostTeam);
        net.send({ k: 'pick', team: lobby.guestTeam });
        renderGuest();
      });
    });
    body.querySelectorAll('#guest-picks .pick-crest').forEach((el) => {
      el.addEventListener('click', () => {
        app.audio.ui();
        lobby.guestTeam = Number(el.dataset.guestpick);
        net.send({ k: 'pick', team: lobby.guestTeam });
        renderGuest();
      });
    });
  }

  net.on('open', () => {
    if (app.state !== 'online') return;
    if (net.role === 'host') {
      lobby.hostName = myName;
      renderHost();
      sendLobby();
    } else {
      lobby.guestName = myName;
      const myCup = activeCup();
      net.send({ k: 'name', name: myName, cupClub: myCup ? myCup.club : -1 });
      renderGuest();
    }
  });
  net.on('reconnected', () => {
    if (app.state === 'match' && app.matchMode === 'online') {
      app.hud.toast('Reconnected!', null, null, 2000);
      if (net.role === 'host') net.lastStateSent = 0;
    } else if (app.state === 'online') {
      if (net.role === 'host') renderHost();
      else renderGuest();
    }
  });
  net.on('welcome', (msg) => {
    if (app.state !== 'online') return;
    if (net.role === 'host') renderHost();
    else renderGuest();
  });
  net.on('peer-joined', () => {
    if (app.state === 'match' && app.matchMode === 'online') {
      app.onlinePeerBack?.();
      return;
    }
    if (view === 'host') {
      sendLobby();
      renderHost();
    } else if (view === 'guest') renderGuest();
  });
  net.on('peer-left', () => {
    if (app.state === 'match' && app.matchMode === 'online') {
      app.onlinePeerLeft();
    } else if (view === 'host') {
      renderHost();
    } else if (view === 'guest') {
      setStatus('HOST LEFT');
      const w = $('guest-wait');
      if (w) w.textContent = 'The host left the room.';
    }
  });
  net.on('lobby', (d) => {
    if (d.hostTeam !== lobby.hostTeam) lobby.hostLeague = CLUBS[d.hostTeam].league;
    if (d.guestTeam !== lobby.guestTeam) lobby.guestLeague = CLUBS[d.guestTeam].league;
    lobby.hostTeam = d.hostTeam;
    lobby.guestTeam = d.guestTeam;
    lobby.length = d.length || lobby.length;
    lobby.theme = d.theme || lobby.theme;
    lobby.cup = !!d.cup;
    lobby.coop = !!d.coop;
    if (d.hostName) lobby.hostName = d.hostName;
    if (view === 'guest') renderGuest();
  });
  net.on('pick', (d) => {
    if (view === 'host') {
      lobby.guestTeam = d.team;
      lobby.guestLeague = CLUBS[d.team].league;
      renderHost();
    }
  });
  net.on('name', (d) => {
    if (net.role === 'host') {
      lobby.guestName = cleanName(d.name);
      const cc = Number(d.cupClub);
      if (!lobby.coop && Number.isInteger(cc) && cc >= 0 && cc < CLUBS.length) {
        lobby.cup = true;
        if (cc !== lobby.hostTeam) lobby.guestTeam = cc;
        sendLobby();
      }
      if (view === 'host') renderHost();
    } else {
      lobby.hostName = cleanName(d.name);
      if (view === 'guest') renderGuest();
    }
  });
  net.on('start', (d) => {
    if (net.role === 'guest' && d.config) app.startOnlineMatch(d.config, 'guest');
  });
  net.on('rematch', () => {
    if (net.role === 'guest') app.onlineRematchStart();
  });
  net.on('rematch-ask', () => {
    if (net.role === 'host' && app.state === 'match' && app.matchMode === 'online') {
      net.send({ k: 'rematch' });
      app.onlineRematchStart();
    }
  });
  net.on('quit', () => {
    if (app.state === 'match') app.onlinePeerLeft();
  });
  net.on('closed', () => {
    if (app.state === 'match' && app.matchMode === 'online') {
      app.onlineConnectionLost?.();
    } else if (app.state === 'online') {
      setStatus('RECONNECTING…');
    }
  });
  net.on('replaced', () => {
    if (app.state === 'match' && app.matchMode === 'online') {
      app.paused = true;
      showResult(app, { kicker: 'ONLINE 1V1', title: 'SESSION MOVED', note: 'This room is open in another tab.', rematchDisabled: true, hideChange: true });
    } else if (app.state === 'online') {
      errText = 'This room is open in another tab.';
      renderChoose();
    }
  });
  net.on('gave-up', () => {
    if (app.state === 'match' && app.matchMode === 'online') {
      app.paused = true;
      showResult(app, { kicker: 'ONLINE 1V1', title: 'CONNECTION LOST', note: 'Could not reach the room. Check your internet and try again.', rematchDisabled: true, hideChange: true });
    } else if (app.state === 'online') {
      errText = 'Connection lost. Try again.';
      renderChoose();
    }
  });
  net.on('error', (msg) => {
    if (app.state === 'online' && net.reconnectTries === 0) {
      errText = msg.message || 'Connection error';
      renderChoose();
    }
  });

  function startCupSearch() {
    const cup = activeCup();
    if (!cup) { renderChoose(); return; }
    cupSearch = true;
    lobby.cup = true;
    lobby.hostTeam = cup.club;
    lobby.guestTeam = playerOpponent(cup);
    lobby.hostLeague = CLUBS[lobby.hostTeam].league;
    lobby.guestLeague = CLUBS[lobby.guestTeam].league;
    lobby.length = app.selection.length;
    lobby.theme = app.selection.theme || 'night';
    lobby.hostName = myName;
    lobby.guestName = 'GUEST';
    startQuick();
  }

  app.onlineUI = {
    open() {
      errText = '';
      $('screen-online').classList.remove('hidden');
      renderChoose();
    },
    close() {
      cancelQuick();
      cupSearch = false;
      net.close();
      $('screen-online').classList.add('hidden');
    },
    startCupSearch,
    renderChoose,
    renderHost,
    renderGuest,
    lobby,
    net,
  };
  return net;
}
