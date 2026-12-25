// FC Wraith online rooms. A Cloudflare Worker with one Durable Object per room.
// The room object relays messages between the host and the guest.
// The host runs the match and sends state. The guest sends input.
// Sockets use the hibernation API, so we always look up peers with ctx.getWebSockets().

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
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
    if (url.pathname === '/api/health') return json({ ok: true, app: 'fc-wraith' });
    return env.ASSETS.fetch(req);
  },
};
