// FC Wraith online rooms. A Cloudflare Worker with one Durable Object per room.
// The room object just relays messages between the host and the guest.
// The host runs the match and sends state. The guest sends input.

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

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.host = null;
    this.guest = null;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/init') {
      await this.ctx.storage.put('created', true);
      return json({ ok: true });
    }
    if (url.pathname === '/info') {
      const created = await this.ctx.storage.get('created');
      return json({ exists: !!created, full: !!(this.host && this.guest), host: !!this.host, guest: !!this.guest });
    }
    if (url.pathname === '/ws') {
      const role = url.searchParams.get('role') === 'guest' ? 'guest' : 'host';
      if (role === 'guest') {
        const created = await this.ctx.storage.get('created');
        if (!created) return new Response('Room not found', { status: 404 });
        if (this.guest) return new Response('Room is full', { status: 409 });
      } else if (this.host) {
        return new Response('Room already has a host', { status: 409 });
      }
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ role });
      if (role === 'host') this.host = server;
      else this.guest = server;
      const other = role === 'host' ? this.guest : this.host;
      server.send(JSON.stringify({ t: 'welcome', role, peer: !!other }));
      if (other) {
        try { other.send(JSON.stringify({ t: 'peer-joined' })); } catch (e) { /* ignore */ }
      }
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws, message) {
    const att = ws.deserializeAttachment() || {};
    const role = att.role === 'guest' ? 'guest' : 'host';
    let msg;
    try { msg = JSON.parse(message); } catch (e) { return; }
    if (msg.t === 'relay') {
      const other = role === 'host' ? this.guest : this.host;
      if (other) {
        try { other.send(JSON.stringify({ t: 'msg', from: role, data: msg.data })); } catch (e) { /* ignore */ }
      }
    } else if (msg.t === 'ping') {
      try { ws.send(JSON.stringify({ t: 'pong', ts: msg.ts })); } catch (e) { /* ignore */ }
    }
  }

  async webSocketClose(ws) {
    const att = ws.deserializeAttachment() || {};
    const role = att.role === 'guest' ? 'guest' : 'host';
    if (role === 'host') {
      if (this.host === ws) this.host = null;
      if (this.guest) { try { this.guest.send(JSON.stringify({ t: 'peer-left' })); } catch (e) { /* ignore */ } }
    } else {
      if (this.guest === ws) this.guest = null;
      if (this.host) { try { this.host.send(JSON.stringify({ t: 'peer-left' })); } catch (e) { /* ignore */ } }
    }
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
