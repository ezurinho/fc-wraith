// WRAITH FC online rooms. A Cloudflare Worker with one Durable Object per room.
// The room object relays messages between the host and the guest.
// The host runs the match and sends state. The guest sends input.
// Sockets use the hibernation API, so we always look up peers with ctx.getWebSockets().

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Every response gets small security headers. WebSocket upgrades pass through.
export const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

export function withSecurityHeaders(res) {
  if (!res || res.status === 101 || res.webSocket) return res;
  const headers = new Headers(res.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function makeCode() {
  const buf = crypto.getRandomValues(new Uint8Array(4));
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[buf[i] % CODE_CHARS.length];
  return s;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

function roleOf(ws) {
  const att = ws.deserializeAttachment() || {};
  return att.role === 'guest' ? 'guest' : 'host';
}

function isReplaced(ws) {
  const att = ws.deserializeAttachment() || {};
  return !!att.replaced;
}

function findPeer(ctx, role, except = null) {
  const want = role === 'host' ? 'guest' : 'host';
  for (const ws of ctx.getWebSockets()) {
    if (ws === except || isReplaced(ws)) continue;
    if (roleOf(ws) === want) return ws;
  }
  return null;
}

function findByRole(ctx, role, except = null) {
  for (const ws of ctx.getWebSockets()) {
    if (ws === except || isReplaced(ws)) continue;
    if (roleOf(ws) === role) return ws;
  }
  return null;
}

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/init') {
      await this.ctx.storage.put('created', true);
      return json({ ok: true });
    }
    if (url.pathname === '/info') {
      const created = await this.ctx.storage.get('created');
      const sockets = this.ctx.getWebSockets().filter((w) => !isReplaced(w));
      const host = sockets.some((w) => roleOf(w) === 'host');
      const guest = sockets.some((w) => roleOf(w) === 'guest');
      return json({ exists: !!created, full: host && guest, host, guest });
    }
    if (url.pathname === '/ws') {
      const role = url.searchParams.get('role') === 'guest' ? 'guest' : 'host';
      if (role === 'guest') {
        const created = await this.ctx.storage.get('created');
        if (!created) return new Response('Room not found', { status: 404 });
      }
      // a player who lost connection can come back: replace the old socket
      const old = findByRole(this.ctx, role);
      if (old) {
        try {
          old.serializeAttachment({ role, replaced: true });
          old.close(4001, 'replaced');
        } catch (e) { /* ignore */ }
      }
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ role });
      const other = findPeer(this.ctx, role, server);
      server.send(JSON.stringify({ t: 'welcome', role, peer: !!other }));
      if (other) {
        try { other.send(JSON.stringify({ t: 'peer-joined' })); } catch (e) { /* ignore */ }
      }
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws, message) {
    const role = roleOf(ws);
    let msg;
    try { msg = JSON.parse(message); } catch (e) { return; }
    if (msg.t === 'relay') {
      const other = findPeer(this.ctx, role, ws);
      if (other) {
        try { other.send(JSON.stringify({ t: 'msg', from: role, data: msg.data })); } catch (e) { /* ignore */ }
      }
    } else if (msg.t === 'ping') {
      try { ws.send(JSON.stringify({ t: 'pong', ts: msg.ts })); } catch (e) { /* ignore */ }
    }
  }

  async webSocketClose(ws) {
    if (isReplaced(ws)) return;
    const role = roleOf(ws);
    const other = findPeer(this.ctx, role, ws);
    if (other) {
      try { other.send(JSON.stringify({ t: 'peer-left' })); } catch (e) { /* ignore */ }
    }
    try { ws.close(1000, 'bye'); } catch (e) { /* ignore */ }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}

// ---------- quick match lobby ----------
// One global object. A player waits here until a second player shows up.
// Then both get a room code and connect to a normal Room.
export class Lobby {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname !== '/ws' && url.pathname !== '/ws/quick') return new Response('Not found', { status: 404 });
    let waiting = null;
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment() || {};
      if (att.waiting && !att.paired) { waiting = ws; break; }
    }
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    if (waiting) {
      const code = makeCode();
      const id = this.env.ROOMS.idFromName(code);
      const stub = this.env.ROOMS.get(id);
      await stub.fetch('https://room/init', { method: 'POST' });
      try { waiting.serializeAttachment({ waiting: false, paired: true }); } catch (e) { /* ignore */ }
      server.serializeAttachment({ waiting: false, paired: true });
      try { waiting.send(JSON.stringify({ t: 'matched', code, role: 'host' })); } catch (e) { /* ignore */ }
      try { server.send(JSON.stringify({ t: 'matched', code, role: 'guest' })); } catch (e) { /* ignore */ }
      return new Response(null, { status: 101, webSocket: client });
    }
    server.serializeAttachment({ waiting: true, paired: false });
    server.send(JSON.stringify({ t: 'waiting' }));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    let msg;
    try { msg = JSON.parse(message); } catch (e) { return; }
    if (msg.t === 'ping') {
      try { ws.send(JSON.stringify({ t: 'pong', ts: msg.ts })); } catch (e) { /* ignore */ }
    }
  }

  async webSocketClose(ws) {
    try { ws.close(1000, 'bye'); } catch (e) { /* ignore */ }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}

// ---------- online leaderboard ----------
const CLUB_IDS = ['wraith', 'harbor', 'peak', 'solaris', 'violette', 'emerald', 'crown', 'redstone', 'azure', 'goldcrest', 'storm', 'ivory'];

export class Board {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/list') {
      const list = (await this.ctx.storage.get('board')) || [];
      return json(list.slice(0, 20));
    }
    if (url.pathname === '/add' && req.method === 'POST') {
      let body;
      try { body = await req.json(); } catch (e) { return json({ ok: false }, 400); }
      const clean = (s, max) => String(s == null ? '' : s).replace(/[^\w .\-]/g, '').trim().slice(0, max).toUpperCase() || 'PLAYER';
      const winner = clean(body.winner, 12);
      const loser = clean(body.loser, 12);
      const winnerClub = CLUB_IDS.includes(body.winnerClub) ? body.winnerClub : '';
      const loserClub = CLUB_IDS.includes(body.loserClub) ? body.loserClub : '';
      const list = ((await this.ctx.storage.get('board')) || []).slice();
      const find = (name) => list.find((e) => e.name === name);
      let w = find(winner);
      if (!w) { w = { name: winner, wins: 0, losses: 0, club: winnerClub, at: 0 }; list.push(w); }
      w.wins++;
      if (winnerClub) w.club = winnerClub;
      w.at = Date.now();
      let l = find(loser);
      if (!l) { l = { name: loser, wins: 0, losses: 0, club: loserClub, at: 0 }; list.push(l); }
      l.losses++;
      if (loserClub) l.club = loserClub;
      l.at = Date.now();
      list.sort((a, b) => b.wins - a.wins || a.losses - b.losses || b.at - a.at);
      const top = list.slice(0, 50);
      await this.ctx.storage.put('board', top);
      return json(top.slice(0, 20));
    }
    return new Response('Not found', { status: 404 });
  }
}

async function handle(req, env) {
  const url = new URL(req.url);
  if (url.pathname === '/ws/quick') {
    const id = env.LOBBY.idFromName('global');
    return env.LOBBY.get(id).fetch(req);
  }
  if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
    const stub = env.BOARD.get(env.BOARD.idFromName('global'));
    const res = await stub.fetch('https://board/list');
    return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  if (url.pathname === '/api/leaderboard' && req.method === 'POST') {
    const stub = env.BOARD.get(env.BOARD.idFromName('global'));
    const res = await stub.fetch('https://board/add', { method: 'POST', headers: { 'content-type': 'application/json' }, body: await req.text() });
    return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  if (url.pathname === '/api/room' && req.method === 'POST') {
    const code = makeCode();
    const id = env.ROOMS.idFromName(code);
    const stub = env.ROOMS.get(id);
    await stub.fetch('https://room/init', { method: 'POST' });
    return json({ code });
  }
  if (url.pathname.startsWith('/api/room/')) {
    const code = decodeURIComponent(url.pathname.slice('/api/room/'.length)).toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) return json({ exists: false }, 404);
    const id = env.ROOMS.idFromName(code);
    const stub = env.ROOMS.get(id);
    const res = await stub.fetch('https://room/info');
    return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  if (url.pathname === '/ws') {
    const code = (url.searchParams.get('room') || '').toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) return new Response('Bad room code', { status: 400 });
    const id = env.ROOMS.idFromName(code);
    const stub = env.ROOMS.get(id);
    return stub.fetch(req);
  }
  if (url.pathname === '/api/health') return json({ ok: true, app: 'fc-wraith', version: env.APP_VERSION || 'unknown' });
  return env.ASSETS.fetch(req);
}

export default {
  async fetch(req, env) {
    return withSecurityHeaders(await handle(req, env));
  },
};
