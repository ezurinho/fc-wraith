// Keyboard, gamepad and touch input. One state object per source, updated once per frame.

export const KEYS = {
  p1: {
    up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
    pass: ['Space', 'KeyJ'], shoot: ['KeyK'], through: ['KeyL', 'KeyE'],
    tackle: ['KeyX', 'KeyF'], switch: ['KeyQ', 'Tab'], sprint: ['ShiftLeft'], skill: ['KeyC', 'KeyV'], pause: ['Escape', 'KeyP'],
  },
  p2: {
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    pass: ['Comma', 'Numpad1'], shoot: ['Period', 'Numpad2'], through: ['Slash', 'Numpad3'],
    tackle: ['Semicolon', 'Numpad0'], switch: ['Quote', 'Numpad5'], sprint: ['ShiftRight'], skill: ['KeyM'], pause: [],
  },
};

export const GLYPHS = {
  keyboard: { pass: 'SPACE', shoot: 'K', through: 'L', tackle: 'X', switch: 'Q', sprint: 'SHIFT', skill: 'C', pause: 'ESC', move: 'WASD' },
  keyboard2: { pass: ',', shoot: '.', through: '/', tackle: ';', switch: "'", sprint: 'R-SHIFT', skill: 'M', pause: 'ESC', move: 'ARROWS' },
  xbox: { pass: 'A', shoot: 'B', through: 'Y', tackle: 'X', switch: 'LB / RB', sprint: 'RT', skill: 'R3', pause: 'START', move: 'L-STICK' },
  ps: { pass: '✕', shoot: '○', through: '△', tackle: '□', switch: 'L1 / R1', sprint: 'R2', skill: 'R3', pause: 'OPTIONS', move: 'L-STICK' },
  touch: { pass: 'PASS', shoot: 'SHOOT', through: 'THRU', tackle: 'SLIDE', switch: 'SWAP', sprint: 'RUN', skill: 'SKILL', pause: 'II', move: 'STICK' },
};

export function padKind(id = '') {
  const s = String(id).toLowerCase();
  if (/054c|dualsense|dualshock|playstation|sony|ps[345]/.test(s)) return 'ps';
  return 'xbox';
}

export function emptyState(kind = 'none') {
  return {
    kind, moveX: 0, moveY: 0,
    pass: false, shoot: false, shootHeld: false, shootReleased: false,
    tackle: false, through: false, switch: false, switchPrev: false, switchNext: false, skill: false,
    sprint: false, pause: false,
  };
}

export const PAD_POLL_MS = 10;
export const PAD_IDLE_MS = 250;
export function padPollDelay(connected = 0) {
  return connected > 0 ? PAD_POLL_MS : PAD_IDLE_MS;
}

export function clearEdges(s) {
  return {
    ...s,
    pass: false, shoot: false, shootReleased: false, tackle: false, through: false, skill: false,
    switch: false, switchPrev: false, switchNext: false, pause: false,
  };
}

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.tapped = new Set();
    this.kbHeld = { p1: {}, p2: {} };
    this.kb1 = emptyState('keyboard');
    this.kb2 = emptyState('keyboard');
    this.padStates = [null, null, null, null];
    this.padPrev = new Map();
    this.padTapped = new Map();
    this.padReleased = new Map();
    this.padIds = new Map();
    this.lastDevice = 'keyboard';
    this.touch = { active: false, moveX: 0, moveY: 0, held: {}, edges: {}, released: {} };
    this.touchState = emptyState('touch');
    this.onGamepadChange = null;
    this.onAny = null;
    this._attached = false;
  }

  attach(win) {
    if (this._attached) return;
    this._attached = true;
    win.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      this.keys.add(e.code);
      this.tapped.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      this.lastDevice = 'keyboard';
      this.onAny?.('keyboard');
    });
    win.addEventListener('keyup', (e) => this.keys.delete(e.code));
    win.addEventListener('blur', () => { this.keys.clear(); this.tapped.clear(); });
    win.addEventListener('gamepadconnected', (e) => {
      if (!e.gamepad) return;
      this.padIds.set(e.gamepad.index, e.gamepad.id);
      this.onGamepadChange?.(e.gamepad, true);
      this.schedulePadPoll();
    });
    win.addEventListener('gamepaddisconnected', (e) => {
      if (!e.gamepad) return;
      this.padIds.delete(e.gamepad.index);
      this.padPrev.delete(e.gamepad.index);
      this.padTapped.delete(e.gamepad.index);
      this.padReleased.delete(e.gamepad.index);
      this.onGamepadChange?.(e.gamepad, false);
      this.schedulePadPoll();
    });
    // Poll pads fast while one is connected, and slowly when none is around.
    this.schedulePadPoll();
  }

  schedulePadPoll() {
    if (!this._attached || typeof setTimeout !== 'function') return;
    if (this._padTimer) clearTimeout(this._padTimer);
    const connected = this.padIds.size || this.padStates.filter(Boolean).length;
    this._padTimer = setTimeout(() => {
      this.pollPads();
      this.schedulePadPoll();
    }, padPollDelay(connected));
  }

  pollPads() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const pad = pads && pads[i];
      if (!pad || !pad.connected) {
        if (this.padIds.has(i)) {
          this.padIds.delete(i);
          this.padPrev.delete(i);
          this.padTapped.delete(i);
          this.padReleased.delete(i);
          this.onGamepadChange?.({ index: i, id: '' }, false);
        }
        this.padStates[i] = null;
        continue;
      }
      if (!this.padIds.has(i)) {
        this.padIds.set(i, pad.id);
        this.onGamepadChange?.(pad, true);
      }
      const prev = this.padPrev.get(i) || [];
      const cur = [];
      for (let n = 0; n < 17; n++) {
        const b = pad.buttons && pad.buttons[n];
        cur.push(!!(b && (b.pressed || b.value > 0.5)));
      }
      const tapped = this.padTapped.get(i) || new Set();
      const releasedSet = this.padReleased.get(i) || new Set();
      for (let n = 0; n < 17; n++) {
        if (cur[n] && !prev[n]) tapped.add(n);
        if (!cur[n] && prev[n]) releasedSet.add(n);
      }
      const ax = (pad.axes && pad.axes[0]) || 0;
      const ay = (pad.axes && pad.axes[1]) || 0;
      const dz = 0.18;
      let mx = Math.abs(ax) > dz ? (ax - Math.sign(ax) * dz) / (1 - dz) : 0;
      let my = Math.abs(ay) > dz ? (ay - Math.sign(ay) * dz) / (1 - dz) : 0;
      if (cur[14]) mx = -1;
      if (cur[15]) mx = 1;
      if (cur[12]) my = -1;
      if (cur[13]) my = 1;
      const pressed = (n) => tapped.has(n);
      const released = (n) => releasedSet.has(n);
      const st = {
        kind: 'pad', index: i, padId: pad.id, padKind: padKind(pad.id),
        moveX: mx, moveY: -my,
        pass: pressed(0), shoot: pressed(1), shootHeld: cur[1], shootReleased: released(1),
        tackle: pressed(2), through: pressed(3), skill: pressed(11) || pressed(10),
        switchPrev: pressed(4), switchNext: pressed(5),
        switch: pressed(4) || pressed(5),
        sprint: cur[7] || cur[6],
        pause: pressed(9),
      };
      if (cur.some(Boolean) || Math.hypot(mx, my) > 0.35) {
        this.lastDevice = 'gamepad';
        this.onAny?.('gamepad');
      }
      this.padStates[i] = st;
      this.padPrev.set(i, cur);
      this.padTapped.set(i, tapped);
      this.padReleased.set(i, releasedSet);
    }
  }

  readKeys(map, prevHeld, which) {
    const down = (codes) => codes.some((c) => this.keys.has(c));
    const tap = (codes) => codes.some((c) => this.tapped.has(c));
    const held = {
      pass: down(map.pass), shoot: down(map.shoot), tackle: down(map.tackle),
      through: down(map.through), switch: down(map.switch), skill: down(map.skill), pause: down(map.pause),
    };
    const p = prevHeld || {};
    const st = {
      kind: 'keyboard',
      moveX: (down(map.right) ? 1 : 0) - (down(map.left) ? 1 : 0),
      moveY: (down(map.up) ? 1 : 0) - (down(map.down) ? 1 : 0),
      pass: (held.pass && !p.pass) || tap(map.pass),
      shoot: (held.shoot && !p.shoot) || tap(map.shoot),
      shootHeld: held.shoot,
      shootReleased: !held.shoot && !!p.shoot,
      tackle: (held.tackle && !p.tackle) || tap(map.tackle),
      through: (held.through && !p.through) || tap(map.through),
      skill: (held.skill && !p.skill) || tap(map.skill),
      switch: (held.switch && !p.switch) || tap(map.switch),
      switchPrev: false, switchNext: false,
      sprint: down(map.sprint),
      pause: (held.pause && !p.pause) || tap(map.pause),
    };
    this.kbHeld[which] = held;
    if (st.moveX || st.moveY || held.pass || held.shoot || held.tackle || held.through || held.switch || held.skill || st.sprint) {
      this.lastDevice = 'keyboard';
    }
    return st;
  }

  poll() {
    this.kb1 = this.readKeys(KEYS.p1, this.kbHeld.p1, 'p1');
    this.kb2 = this.readKeys(KEYS.p2, this.kbHeld.p2, 'p2');
    this.tapped.clear();

    if (!this._attached || this.padIds.size || this.padStates.some(Boolean)) this.pollPads();
    this.padTapped.clear();
    this.padReleased.clear();

    // touch
    const t = this.touch;
    const held = t.held;
    const prevT = this.touchPrev || {};
    const tap = t.tapped || {};
    const ts = {
      kind: 'touch',
      moveX: t.moveX, moveY: t.moveY,
      pass: (!!held.pass && !prevT.pass) || !!tap.pass,
      shoot: (!!held.shoot && !prevT.shoot) || !!tap.shoot,
      shootHeld: !!held.shoot,
      shootReleased: (!held.shoot && !!prevT.shoot) || !!tap.shoot,
      tackle: (!!held.tackle && !prevT.tackle) || !!tap.tackle,
      through: (!!held.through && !prevT.through) || !!tap.through,
      skill: (!!held.skill && !prevT.skill) || !!tap.skill,
      switch: (!!held.switch && !prevT.switch) || !!tap.switch,
      switchPrev: false, switchNext: false,
      sprint: !!held.sprint,
      pause: (!!held.pause && !prevT.pause) || !!tap.pause,
    };
    t.tapped = {};
    this.touchPrev = { ...held };
    this.touchState = ts;
  }

  connectedPads() {
    const out = [];
    for (let i = 0; i < 4; i++) if (this.padStates[i]) out.push(this.padStates[i]);
    return out;
  }

  padGlyphKind(index = 0) {
    const st = this.padStates[index];
    return st ? st.padKind : 'xbox';
  }
}
