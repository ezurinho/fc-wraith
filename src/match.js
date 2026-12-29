// Match simulation: rules, players, AI, ball control. No rendering here.
import { PITCH, PHYS, ROLES, NUMBERS, FORMATION, CLUBS, DIFFICULTY, HUMAN, COMMENTARY, TACTIC_IDS } from './config.js';
import { clamp, lerp, dampAngle, pick, pointSegment, makeRng } from './utils.js';
import { createBall, stepBall } from './physics.js';
import { newShootout, penaltyDecided, pickFreeKickSpot } from './practice.js';

export function normalizeTactic(id) {
  return TACTIC_IDS.includes(id) ? id : 'balanced';
}

export function makePlayer(team, idx, club, speedMul) {
  return {
    id: team * 5 + idx,
    team, idx,
    role: ROLES[idx],
    number: NUMBERS[idx],
    name: club.players[idx],
    x: 0, z: 0, vx: 0, vz: 0, tvx: 0, tvz: 0,
    yaw: 0, targetYaw: 0,
    state: 'idle', stateTime: 0, animPhase: Math.random() * 6,
    kickCd: 0, tackleCd: 0, decisionT: Math.random() * 0.3,
    charge: 0, charging: false, diveDir: 1, gkHold: 0, slideHit: false, skillCd: 0,
    sprint: false, sprinting: false, stamina: 1, tiredT: 0, rushing: false, speedMul,
  };
}

export class Match {
  constructor(opts = {}) {
    this.homeIdx = opts.home ?? 0;
    this.awayIdx = opts.away ?? 1;
    this.difficulty = opts.difficulty || 'pro';
    this.diff = DIFFICULTY[this.difficulty] || DIFFICULTY.pro;
    this.totalSeconds = opts.seconds || 240;
    this.mode = opts.mode || 'ai'; // 'ai' | 'local' | 'online' | 'penalty' | 'freekick'
    this.pen = null;
    this.fk = null;
    this.humanTeams = opts.humanTeams || [true, false];
    this.teamBoost = opts.teamBoost || [0, 0];
    this.clubs = opts.clubs || null;
    this.coop = !!opts.coop;
    this.tactics = [normalizeTactic(opts.tactic), normalizeTactic(opts.rivalTactic)];
    this.tactic = this.tactics[0];
    this.partnerIdx = 4;
    this.rng = opts.rng || Math.random;
    this.ball = createBall();
    this.events = [];
    this.goalLog = [];
    this.teams = [0, 1].map((i) => {
      const club = this.clubs ? this.clubs[i] : CLUBS[i === 0 ? this.homeIdx : this.awayIdx];
      const human = !!this.humanTeams[i];
      const boost = this.teamBoost[i] || 0;
      const speedMul = human ? 1 + boost : this.diff.speed;
      return {
        index: i, club, attackDir: i === 0 ? 1 : -1, score: 0,
        players: Array.from({ length: 5 }, (_, k) => makePlayer(i, k, club, speedMul)),
        active: 4, human, switchCd: 0, switchLock: 0,
        stats: { shots: 0, onTarget: 0, passes: 0, tackles: 0, saves: 0, possession: 0, fouls: 0, crosses: 0, through: 0, volleys: 0, finesse: 0, skills: 0, oneTwos: 0, assists: 0 },
      };
    });
    this.reset();
  }

  // Change a team's plan during a match. Bad ids fall back to balanced.
  setTactic(teamIdx, id) {
    const t = teamIdx === 1 ? 1 : 0;
    const next = normalizeTactic(id);
    this.tactics[t] = next;
    this.tactic = this.tactics[0];
    return next;
  }

  reset() {
    this.time = 0;
    this.half = 1;
    this.phase = 'kickoff';
    this.phaseTime = 0;
    this.carrier = null;
    this.lastTouch = null;
    this.lastShotKind = null;
    this.passTarget = null;
    this.passTimer = 0;
    this.oneTwo = null;
    this.lastPass = null;
    this.shotInFlight = null;
    this.goalScorer = null;
    this.goalSide = 0;
    this.celebration = 'corner';
    this.concedingTeam = 1;
    this.kickoffTeam = 0;
    this.freekick = null;
    this.crossTarget = null;
    this.crossTimer = 0;
    this.commT = 14;
    this.gkRushCd = 0;
    this.kickoffGrace = 0;
    this.events.length = 0;
    this.goalLog = [];
    this.replayBuf = [];
    this.replay = null;
    for (const t of this.teams) {
      t.score = 0;
      t.attackDir = t.index === 0 ? 1 : -1;
      t.active = 4;
      t.switchCd = 0; t.switchLock = 0;
      for (const k of Object.keys(t.stats)) t.stats[k] = 0;
    }
    this.startKickoff(0);
    if (this.mode === 'penalty') this.startShootout();
    else if (this.mode === 'freekick') this.startFreeKickPractice();
  }

  startKickoff(teamIdx) {
    this.kickoffTeam = teamIdx;
    this.phase = 'kickoff';
    this.phaseTime = 0;
    this.carrier = null;
    this.passTarget = null;
    this.passTimer = 0;
    this.freekick = null;
    this.crossTarget = null;
    this.crossTimer = 0;
    this.oneTwo = null;
    this.lastPass = null;
    this.shotInFlight = null;
    this.replayBuf = [];
    this.replay = null;
    const b = this.ball;
    b.x = 0; b.y = PITCH.ballR; b.z = 0; b.vx = b.vy = b.vz = 0; b.spin = 0; b.inNet = false; b.goalSide = 0;
    for (const team of this.teams) {
      for (const p of team.players) {
        const slot = FORMATION[p.idx];
        let lx = slot.x, lz = slot.z;
        if (p.idx === 4) {
          if (team.index === teamIdx) { lx = 0; lz = -0.95; } else { lx = 0; lz = -3.2; }
        }
        lz = Math.min(lz, -1.5);
        p.x = lx;
        p.z = lz * team.attackDir;
        p.vx = p.vz = p.tvx = p.tvz = 0;
        p.yaw = team.attackDir > 0 ? 0 : Math.PI;
        p.targetYaw = p.yaw;
        p.state = 'idle'; p.stateTime = 0;
        p.charging = false; p.charge = 0;
        p.tackleCd = 0; p.kickCd = 0; p.gkHold = 0; p.sprint = false; p.skillCd = 0;
        p.sprinting = false; p.stamina = 1; p.tiredT = 0; p.rushing = false;
      }
      team.active = 4;
      team.switchCd = 0; team.switchLock = 0;
    }
  }

  // ---------- main step ----------
  step(dt, inputs = [null, null]) {
    this.events.length = 0;
    this.phaseTime += dt;
    if (this.mode === 'penalty') { this.penaltyStep(dt, inputs); return; }
    if (this.mode === 'freekick') { this.freekickPracticeStep(dt, inputs); return; }

    if (this.phase === 'kickoff') {
      if (this.phaseTime >= 2.3) {
        this.phase = 'play';
        this.phaseTime = 0;
        const t = this.teams[this.kickoffTeam];
        const taker = t.players[4];
        this.carrier = taker;
        this.lastTouch = taker;
        this.kickoffGrace = 1.0;
        this.ball.x = taker.x; this.ball.z = taker.z + t.attackDir * 0.95; this.ball.y = PITCH.ballR;
        this.ball.vx = this.ball.vy = this.ball.vz = 0;
        this.events.push({ type: 'whistle', kind: 'short' });
        this.events.push({ type: 'commentary', text: pick(COMMENTARY.kickoff) });
      }
      this.passiveStep(dt);
      return;
    }

    if (this.phase === 'goal') {
      this.celebrationStep(dt);
      if (this.phaseTime >= 3.6) this.startKickoff(this.concedingTeam);
      return;
    }

    if (this.phase === 'halftime' || this.phase === 'fulltime') {
      this.passiveStep(dt);
      return;
    }

    // phase === 'play'
    this.time += dt;
    this.kickoffGrace = Math.max(0, (this.kickoffGrace || 0) - dt);
    const halfEnd = this.half === 1 ? this.totalSeconds / 2 : this.totalSeconds;
    if (this.time >= halfEnd) {
      if (this.half === 1) {
        this.phase = 'halftime';
        this.phaseTime = 0;
        this.events.push({ type: 'whistle', kind: 'long' });
        this.events.push({ type: 'halftime' });
      } else {
        this.phase = 'fulltime';
        this.phaseTime = 0;
        this.events.push({ type: 'whistle', kind: 'final' });
        this.events.push({ type: 'fulltime' });
      }
      return;
    }

    if (this.freekick) {
      this.freekickStep(dt);
      return;
    }

    this.commT -= dt;
    if (this.commT <= 0) {
      this.commT = 16 + this.rng() * 10;
      this.pushTicker();
    }
    if (this.crossTimer > 0) {
      this.crossTimer -= dt;
      if (this.crossTimer <= 0) this.crossTarget = null;
    }

    for (const team of this.teams) {
      if (team.human) this.controlTeam(team, inputs[team.index] || null, dt);
      if (this.coop && team.index === 0 && inputs[1]) this.controlTeam(team, inputs[1], dt, true);
    }
    for (const team of this.teams) this.aiTeam(team, dt);
    for (const team of this.teams) {
      for (const p of team.players) this.integratePlayer(p, dt);
    }
    this.separatePlayers();
    this.checkFouls();
    if (!this.freekick) {
      this.updateBall(dt);
      this.updatePossession(dt);
    }
    if (this.carrier) this.teams[this.carrier.team].stats.possession += dt;
    this.tickTimers(dt);
    this.recordReplay();
  }

  // Keep the last two seconds of play so the goal can be shown again.
  recordReplay() {
    const b = this.ball;
    const frame = { b: [+b.x.toFixed(2), +b.y.toFixed(2), +b.z.toFixed(2)], p: [] };
    for (const t of this.teams) {
      for (const pl of t.players) {
        frame.p.push([+pl.x.toFixed(2), +pl.z.toFixed(2), +pl.yaw.toFixed(2), pl.state, +pl.animPhase.toFixed(2), +pl.vx.toFixed(2), +pl.vz.toFixed(2), +pl.stateTime.toFixed(2), pl.diveDir || 1]);
      }
    }
    this.replayBuf.push(frame);
    if (this.replayBuf.length > 150) this.replayBuf.shift();
  }

  tickTimers(dt) {
    if (this.oneTwo) { this.oneTwo.t -= dt; if (this.oneTwo.t <= 0) this.oneTwo = null; }
    if (this.lastPass) { this.lastPass.t -= dt; if (this.lastPass.t <= 0) this.lastPass = null; }
    if (this.shotInFlight) { this.shotInFlight.t -= dt; if (this.shotInFlight.t <= 0) this.shotInFlight = null; }
    for (const team of this.teams) {
      team.switchCd = Math.max(0, team.switchCd - dt);
      team.switchLock = Math.max(0, team.switchLock - dt);
      for (const p of team.players) {
        p.kickCd = Math.max(0, p.kickCd - dt);
        p.tackleCd = Math.max(0, p.tackleCd - dt);
        p.skillCd = Math.max(0, p.skillCd - dt);
        p.tiredT = Math.max(0, p.tiredT - dt);
        p.stateTime += dt;
        if (p.state === 'stunned' && p.stateTime > 0.45) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'slide' && p.stateTime > 0.62) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'kick' && p.stateTime > 0.34) {
          if (p.missedShot) { p.state = 'frustrated'; p.stateTime = 0; p.missedShot = false; }
          else { p.state = 'idle'; p.stateTime = 0; }
        }
        if ((p.state === 'skill' || p.state === 'roulette') && p.stateTime > HUMAN.skillTime) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'volley' && p.stateTime > 0.42) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'header' && p.stateTime > 0.42) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'dive' && p.stateTime > 0.75) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'charge' && !p.charging) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'tackle' && p.stateTime > 0.36) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'throw' && p.stateTime > 0.5) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'frustrated' && p.stateTime > 0.9) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'appeal' && p.stateTime > 1.1) { p.state = 'idle'; p.stateTime = 0; }
      }
    }
  }

  pushTicker() {
    const [h, a] = this.teams;
    let text;
    if (h.score === a.score) text = `Still level at ${h.score}-${a.score}.`;
    else {
      const lead = h.score > a.score ? h : a;
      text = `${lead.club.short} lead ${lead.score}-${a.score}.`;
    }
    if (this.rng() < 0.55) text += ' ' + pick(COMMENTARY.ticker);
    this.events.push({ type: 'commentary', text });
  }

  freekickStep(dt) {
    const fk = this.freekick;
    fk.t -= dt;
    for (const team of this.teams) {
      for (const p of team.players) {
        p.tvx = 0; p.tvz = 0; p.sprint = false;
        if (p.state === 'slide') { p.state = 'idle'; p.stateTime = 0; }
        this.integratePlayer(p, dt);
      }
    }
    const b = this.ball;
    b.x = fk.x; b.z = fk.z; b.y = PITCH.ballR; b.vx = b.vy = b.vz = 0; b.spin = 0;
    this.tickTimers(dt);
    if (fk.t <= 0) {
      const team = this.teams[fk.team];
      const taker = fk.taker || this.nearestTo(team, fk.x, fk.z, true);
      this.freekick = null;
      this.carrier = taker;
      this.lastTouch = taker;
      this.kickoffGrace = 0.8;
      this.kickoffTeam = fk.team;
      if (team.human && taker.idx !== 0) { team.active = taker.idx; team.switchLock = 1.0; }
      this.events.push({ type: 'freekick', team: fk.team });
      this.events.push({ type: 'commentary', text: pick(COMMENTARY.freekick) });
    }
  }


  // ---------- penalty shootout ----------
  startShootout() {
    this.pen = { ...newShootout(), phase: 'ready', timer: 0, result: '', charging: false, charge: 0, keeperDir: 0, sentDone: false };
    this.teams[0].score = 0;
    this.teams[1].score = 0;
    this.time = 0;
    this.half = 1;
    this.setupPenaltyKick();
  }

  setupPenaltyKick() {
    const pen = this.pen;
    const turn = pen.turn;
    const team = this.teams[turn];
    const opp = this.teams[1 - turn];
    const dir = team.attackDir;
    const goalZ = dir * PITCH.halfL;
    const spotZ = goalZ - dir * PITCH.spotD;
    const b = this.ball;
    b.x = 0; b.z = spotZ; b.y = PITCH.ballR; b.vx = b.vy = b.vz = 0; b.spin = 0; b.inNet = false; b.goalSide = 0;
    this.carrier = null; this.lastTouch = null; this.passTarget = null; this.passTimer = 0;
    this.freekick = null; this.crossTarget = null; this.crossTimer = 0;
    this.phase = 'play'; this.phaseTime = 0;
    const shooter = team.players[4];
    shooter.x = 0; shooter.z = spotZ - dir * 1.7; shooter.vx = shooter.vz = 0; shooter.tvx = shooter.tvz = 0;
    shooter.yaw = dir > 0 ? 0 : Math.PI; shooter.targetYaw = shooter.yaw;
    shooter.state = 'idle'; shooter.stateTime = 0; shooter.charging = false; shooter.charge = 0; shooter.kickCd = 0;
    const gk = opp.players[0];
    gk.x = 0; gk.z = goalZ - dir * 0.55; gk.vx = gk.vz = 0; gk.tvx = gk.tvz = 0;
    gk.yaw = dir > 0 ? Math.PI : 0; gk.targetYaw = gk.yaw;
    gk.state = 'idle'; gk.stateTime = 0; gk.diveDir = 1; gk.gkHold = 0;
    for (const t of this.teams) {
      for (const p of t.players) {
        if (p === shooter || p === gk) continue;
        const side = p.team === 0 ? 1 : -1;
        p.x = side * (10 + p.idx * 1.5); p.z = -dir * 8 + (p.idx - 2) * 2;
        p.vx = p.vz = p.tvx = p.tvz = 0; p.state = 'idle'; p.stateTime = 0; p.charging = false; p.charge = 0; p.kickCd = 0;
        p.yaw = dir > 0 ? 0 : Math.PI; p.targetYaw = p.yaw;
      }
    }
    team.active = 4;
    pen.phase = 'ready';
    pen.timer = turn === 1 ? 1.1 : 0;
    pen.charging = false; pen.charge = 0; pen.result = '';
    pen.keeperDir = 0;
    this.events.push({ type: 'pen-setup', turn, round: pen.kicks[turn].length });
  }

  penaltyShoot(turn, power, aimX, aimY) {
    const pen = this.pen;
    const team = this.teams[turn];
    const opp = this.teams[1 - turn];
    const dir = team.attackDir;
    const goalZ = dir * PITCH.halfL;
    const b = this.ball;
    const shooter = team.players[4];
    const gk = opp.players[0];
    const pw = clamp(power, 0.25, 1);
    let tx = clamp(aimX, -1, 1) * (PITCH.goalW / 2 - 0.35);
    tx += (this.rng() - 0.5) * 2 * 0.28 * (0.4 + pw * 0.6);
    const ty = clamp(0.45 + pw * 0.75 + (aimY || 0) * 0.55, 0.3, PITCH.goalH - 0.25);
    const dx = tx - b.x, dz = goalZ - b.z;
    const horiz = Math.hypot(dx, dz) || 1;
    const speed = 22 + pw * 9;
    const t = horiz / speed;
    const vy = (ty - b.y + 0.5 * PHYS.gravity * t * t) / t;
    b.vx = (dx / horiz) * speed;
    b.vz = (dz / horiz) * speed;
    b.vy = clamp(vy, -1, 12);
    b.spin = 0; b.inNet = false;
    this.carrier = null; this.lastTouch = shooter;
    shooter.state = 'kick'; shooter.stateTime = 0; shooter.kickCd = 0.4;
    shooter.charging = false; shooter.charge = 0;
    const readChance = this.difficulty === 'rookie' ? 0.3 : this.difficulty === 'legend' ? 0.62 : 0.46;
    let guess = this.rng() < readChance ? (tx >= 0 ? 1 : -1) : (this.rng() < 0.5 ? -1 : 1);
    pen.keeperDir = guess;
    gk.state = 'dive'; gk.stateTime = 0; gk.diveDir = guess;
    gk.tvx = guess * 8.5; gk.tvz = 0;
    pen.phase = 'flight';
    pen.timer = 0;
    this.events.push({ type: 'shot', player: shooter, power: pw, team: turn });
    this.events.push({ type: 'pen-kick', turn });
  }

  penaltyResult(res) {
    const pen = this.pen;
    const turn = pen.turn;
    pen.kicks[turn].push(res);
    if (res === 'goal') {
      pen.score[turn]++;
      this.teams[turn].score = pen.score[turn];
    }
    pen.result = res;
    pen.phase = 'result';
    pen.timer = 1.7;
    const w = penaltyDecided(pen);
    if (w >= 0) {
      pen.done = true;
      pen.winner = w;
      pen.timer = 2.0;
    }
    this.events.push({ type: 'pen-result', result: res, turn, score: [pen.score[0], pen.score[1]], done: pen.done, winner: pen.winner });
  }

  penaltyStep(dt, inputs) {
    const pen = this.pen;
    const input = inputs && inputs[0];
    const b = this.ball;
    const turn = pen.turn;
    const team = this.teams[turn];
    const opp = this.teams[1 - turn];
    const dir = team.attackDir;
    const goalZ = dir * PITCH.halfL;
    const shooter = team.players[4];
    const gk = opp.players[0];
    for (const t of this.teams) {
      for (const p of t.players) {
        p.tvx = 0; p.tvz = 0; p.sprint = false;
        this.integratePlayer(p, dt);
      }
    }
    this.tickTimers(dt);
    if (pen.phase === 'ready') {
      if (turn === 0) {
        const ix = input ? (input.moveX || 0) : 0;
        const iy = input ? (input.moveY || 0) : 0;
        if (input && input.shoot) {
          pen.charging = true; pen.charge = 0.25;
          shooter.charging = true; shooter.charge = 0.25;
          shooter.state = 'charge'; shooter.stateTime = 0;
        }
        if (pen.charging) {
          if (input && input.shootHeld) {
            pen.charge = Math.min(1, pen.charge + dt / HUMAN.chargeTime);
            shooter.charge = pen.charge;
          }
          if (!input || input.shootReleased || (!input.shootHeld && !input.shoot)) {
            this.penaltyShoot(0, pen.charge, ix, iy);
          }
        }
      } else {
        pen.timer -= dt;
        if (pen.timer <= 0) {
          const side = this.rng() < 0.5 ? -1 : 1;
          const aim = side * (0.35 + this.rng() * 0.55);
          const power = 0.55 + this.rng() * 0.4;
          this.penaltyShoot(1, power, aim, (this.rng() - 0.5) * 0.6);
        }
      }
      return;
    }
    if (pen.phase === 'flight') {
      pen.timer += dt;
      if (pen.keeperDir !== 0 && gk.state === 'dive') {
        gk.tvx = pen.keeperDir * 8.5; gk.tvz = 0;
      }
      this.updateBall(dt);
      this.updatePossession(dt);
      if (this.phase === 'goal' || b.inNet) { this.penaltyResult('goal'); return; }
      if (this.events.some((e) => e.type === 'save')) { this.penaltyResult('save'); return; }
      const out = Math.abs(b.x) > PITCH.goalW / 2 + 1.6 || Math.abs(b.z) > PITCH.halfL + 2.5 || pen.timer > 2.6;
      if (out) this.penaltyResult('miss');
      return;
    }
    if (pen.phase === 'result') {
      pen.timer -= dt;
      if (pen.timer <= 0) {
        if (pen.done) {
          if (!pen.sentDone) {
            pen.sentDone = true;
            this.events.push({ type: 'pen-done', winner: pen.winner, score: [pen.score[0], pen.score[1]] });
          }
          return;
        }
        if (pen.turn === 1) { pen.turn = 0; pen.round++; }
        else pen.turn = 1;
        pen.sudden = pen.kicks[0].length >= 5 && pen.kicks[1].length >= 5;
        this.setupPenaltyKick();
      }
    }
  }

  // ---------- free kick practice ----------
  startFreeKickPractice() {
    this.fk = { goals: 0, shots: 0, phase: 'ready', timer: 0, result: '', spot: null };
    this.time = 0;
    this.half = 1;
    this.setupFreeKickPractice();
  }

  setupFreeKickPractice() {
    const fk = this.fk;
    const team = this.teams[0];
    const opp = this.teams[1];
    const dir = team.attackDir;
    const goalZ = dir * PITCH.halfL;
    const spot = pickFreeKickSpot(this.rng);
    const x = spot.x, z = spot.z;
    fk.spot = { x, z };
    const b = this.ball;
    b.x = x; b.z = z; b.y = PITCH.ballR; b.vx = b.vy = b.vz = 0; b.spin = 0; b.inNet = false; b.goalSide = 0;
    this.carrier = null; this.lastTouch = null; this.passTarget = null; this.passTimer = 0;
    this.freekick = null; this.crossTarget = null; this.crossTimer = 0;
    this.phase = 'play'; this.phaseTime = 0;
    const taker = team.players[4];
    taker.x = x; taker.z = z - dir * 1.4; taker.vx = taker.vz = 0; taker.tvx = taker.tvz = 0;
    taker.yaw = dir > 0 ? 0 : Math.PI; taker.targetYaw = taker.yaw;
    taker.state = 'idle'; taker.stateTime = 0; taker.charging = false; taker.charge = 0; taker.kickCd = 0;
    team.active = 4;
    const gx = 0 - x, gz = goalZ - z;
    const gl = Math.hypot(gx, gz) || 1;
    const ux = gx / gl, uz = gz / gl;
    const px = -uz, pz = ux;
    const wall = [opp.players[1], opp.players[2], opp.players[3]];
    wall.forEach((p, i) => {
      const off = (i - 1) * 0.95;
      p.x = x + ux * 9.15 + px * off;
      p.z = z + uz * 9.15 + pz * off;
      p.vx = p.vz = p.tvx = p.tvz = 0;
      p.yaw = Math.atan2(-ux, -uz); p.targetYaw = p.yaw;
      p.state = 'idle'; p.stateTime = 0; p.kickCd = 0; p.tackleCd = 5;
    });
    const gk = opp.players[0];
    gk.x = 0; gk.z = goalZ - dir * 0.6; gk.vx = gk.vz = 0; gk.tvx = gk.tvz = 0;
    gk.yaw = dir > 0 ? Math.PI : 0; gk.targetYaw = gk.yaw;
    gk.state = 'idle'; gk.stateTime = 0; gk.gkHold = 0;
    for (const t of this.teams) {
      for (const p of t.players) {
        if (p === taker || p === gk || wall.includes(p)) continue;
        const side = p.team === 0 ? 1 : -1;
        p.x = side * (14 + p.idx); p.z = -dir * 12 + p.idx * 2;
        p.vx = p.vz = p.tvx = p.tvz = 0; p.state = 'idle'; p.stateTime = 0; p.charging = false; p.charge = 0;
      }
    }
    opp.players[4].x = 10; opp.players[4].z = -dir * 6;
    fk.phase = 'ready'; fk.timer = 0; fk.result = '';
    this.events.push({ type: 'fk-setup', shot: fk.shots, goals: fk.goals });
  }

  freekickResult(res) {
    const fk = this.fk;
    fk.shots++;
    if (res === 'goal') fk.goals++;
    fk.result = res;
    fk.phase = 'result';
    fk.timer = 1.5;
    this.events.push({ type: 'fk-result', result: res, goals: fk.goals, shots: fk.shots });
  }

  freekickPracticeStep(dt, inputs) {
    const fk = this.fk;
    const input = inputs && inputs[0];
    const team = this.teams[0];
    const taker = team.players[4];
    const b = this.ball;
    for (const t of this.teams) {
      for (const p of t.players) {
        p.tvx = 0; p.tvz = 0; p.sprint = false;
        this.integratePlayer(p, dt);
      }
    }
    this.tickTimers(dt);
    if (fk.phase === 'ready') {
      const ix = input ? (input.moveX || 0) : 0;
      const iy = input ? (input.moveY || 0) : 0;
      if (input && input.shoot) {
        taker.charging = true; taker.charge = 0.25;
        taker.state = 'charge'; taker.stateTime = 0;
      }
      if (taker.charging) {
        if (input && input.shootHeld) taker.charge = Math.min(1, taker.charge + dt / HUMAN.chargeTime);
        if (!input || input.shootReleased || (!input.shootHeld && !input.shoot)) {
          const power = Math.max(0.25, taker.charge);
          this.shoot(taker, power, { human: true, aimY: iy, curve: ix });
          fk.phase = 'flight';
          fk.timer = 0;
        }
      }
      return;
    }
    if (fk.phase === 'flight') {
      fk.timer += dt;
      this.updateBall(dt);
      this.updatePossession(dt);
      if (this.phase === 'goal' || b.inNet) { this.freekickResult('goal'); return; }
      if (this.events.some((e) => e.type === 'save')) { this.freekickResult('save'); return; }
      const out = Math.abs(b.z) > PITCH.halfL + 2.5 || fk.timer > 3.2;
      if (out) this.freekickResult('miss');
      return;
    }
    if (fk.phase === 'result') {
      fk.timer -= dt;
      if (fk.timer <= 0) this.setupFreeKickPractice();
    }
  }

  nearestTo(team, x, z, skipGK = false) {
    let best = null, bd = 1e9;
    for (const p of team.players) {
      if (skipGK && p.idx === 0) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bd) { bd = d; best = p; }
    }
    return best || team.players[4];
  }

  checkFouls() {
    if (this.freekick || this.kickoffGrace > 0) return;
    const b = this.ball;
    for (const team of this.teams) {
      for (const p of team.players) {
        if (p.state !== 'slide' || p.slideHit) continue;
        const opp = this.teams[1 - team.index];
        for (const o of opp.players) {
          if (o.idx === 0) continue;
          const d = Math.hypot(o.x - p.x, o.z - p.z);
          if (d > 1.0) continue;
          const ballD = Math.hypot(b.x - p.x, b.z - p.z);
          if (ballD <= 1.05) continue;
          this.callFoul(p, o, team);
          return;
        }
      }
    }
  }

  callFoul(offender, victim, team) {
    const fouled = 1 - team.index;
    const fTeam = this.teams[fouled];
    const b = this.ball;
    const x = clamp(b.x, -PITCH.halfW + 2, PITCH.halfW - 2);
    const z = clamp(b.z, -PITCH.halfL + 3, PITCH.halfL - 3);
    team.stats.fouls++;
    offender.state = 'idle'; offender.stateTime = 0;
    offender.vx = offender.vz = offender.tvx = offender.tvz = 0;
    offender.sprint = false;
    victim.state = 'idle'; victim.stateTime = 0;
    victim.vx = victim.vz = 0;
    this.carrier = null;
    this.crossTarget = null; this.crossTimer = 0;
    this.oneTwo = null; this.lastPass = null; this.shotInFlight = null;
    b.x = x; b.z = z; b.y = PITCH.ballR; b.vx = b.vy = b.vz = 0; b.spin = 0; b.inNet = false;
    const taker = this.nearestTo(fTeam, x, z, true);
    taker.x = x; taker.z = z - fTeam.attackDir * 0.8;
    taker.vx = taker.vz = taker.tvx = taker.tvz = 0;
    taker.yaw = fTeam.attackDir > 0 ? 0 : Math.PI; taker.targetYaw = taker.yaw;
    taker.state = 'idle'; taker.stateTime = 0;
    if (taker !== victim) { victim.state = 'appeal'; victim.stateTime = 0; }
    this.freekick = { team: fouled, x, z, t: 1.15, taker };
    this.events.push({ type: 'foul', team: fouled, offender: offender.id });
    this.events.push({ type: 'commentary', text: pick(COMMENTARY.foul) });
  }

  passiveStep(dt) {
    for (const team of this.teams) {
      for (const p of team.players) {
        p.tvx = 0; p.tvz = 0;
        this.integratePlayer(p, dt);
        p.stateTime += dt;
        if (p.state === 'kick' && p.stateTime > 0.34) { p.state = 'idle'; p.stateTime = 0; }
        if (p.state === 'header' && p.stateTime > 0.42) { p.state = 'idle'; p.stateTime = 0; }
      }
    }
  }

  celebrationStep(dt) {
    const team = this.teams.find((t) => t.players.includes(this.goalScorer)) || this.teams[0];
    const side = this.goalSide;
    const style = this.celebration || 'corner';
    const scorer = this.goalScorer;
    const cx = (scorer.x >= 0 ? 1 : -1) * 17;
    const cz = side * 30;
    const mob = style === 'group' || style === 'jump' || style === 'fistpump';
    for (const p of team.players) {
      let tx, tz;
      if (p === scorer) {
        if (style === 'corner' || style === 'slide') { tx = cx; tz = cz; }
        else { tx = scorer.x; tz = scorer.z; }
      } else if (mob) {
        const a = (p.idx / 5) * Math.PI * 2 + 0.4;
        tx = scorer.x + Math.cos(a) * 1.7; tz = scorer.z + Math.sin(a) * 1.7;
      } else {
        const a = (p.idx / 5) * Math.PI * 2;
        tx = cx + Math.cos(a) * 2.4; tz = cz + Math.sin(a) * 2.4;
      }
      const dx = tx - p.x, dz = tz - p.z;
      const l = Math.hypot(dx, dz);
      const sp = Math.min(6.2, l * 3);
      if (l > 0.6) { p.tvx = (dx / l) * sp; p.tvz = (dz / l) * sp; } else { p.tvx = 0; p.tvz = 0; }
      p.sprint = false;
      if (p === scorer && style === 'slide' && (this.phaseTime > 1.0 || l < 2.2)) {
        if (p.state !== 'knees') { p.state = 'knees'; p.stateTime = 0; }
        p.stateTime += dt;
        p.tvx = 0; p.tvz = 0;
      } else if (p.state !== 'knees') {
        p.state = p === scorer ? (style === 'fistpump' ? 'fistpump' : style === 'spin' ? 'spin' : 'celebrate') : 'celebrate';
        p.stateTime += dt;
      } else {
        p.stateTime += dt;
      }
      this.integratePlayer(p, dt);
    }
    for (const p of this.teams[1 - team.index].players) {
      p.tvx = 0; p.tvz = 0;
      p.state = 'idle';
      p.stateTime += dt;
      this.integratePlayer(p, dt);
    }
  }

  // ---------- human control ----------
  controlTeam(team, input, dt, partner = false) {
    const b = this.ball;
    let ctrl = team.players[team.active];
    if (partner) {
      // co-op: the guest controls the nearest team mate to the ball
      let best = null, bd = 1e9;
      for (const p of team.players) {
        if (p.idx === 0 || p.idx === team.active) continue;
        const d = Math.hypot(p.x - b.x, p.z - b.z);
        if (d < bd) { bd = d; best = p; }
      }
      if (!best) return;
      ctrl = best;
      this.partnerIdx = best.idx;
    } else if (this.carrier !== ctrl && team.switchLock <= 0) {
      // auto switch to the player nearest to the ball
      let best = null, bd = 1e9;
      for (const p of team.players) {
        if (p.idx === 0) continue;
        const d = Math.hypot(p.x - b.x, p.z - b.z);
        if (d < bd) { bd = d; best = p; }
      }
      if (best && best !== ctrl) {
        const cd = Math.hypot(ctrl.x - b.x, ctrl.z - b.z);
        if (bd + 1.6 < cd) { team.active = best.idx; ctrl = best; }
      }
    }
    if (!input) { ctrl.tvx = 0; ctrl.tvz = 0; ctrl.sprint = false; return; }
    if (ctrl.state === 'frustrated' || ctrl.state === 'appeal') { ctrl.state = 'idle'; ctrl.stateTime = 0; }

    let ix = input.moveX || 0, iy = input.moveY || 0;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; }
    const wx = iy, wz = ix; // screen up = +X (away from camera), screen right = +Z
    const hasBall = this.carrier === ctrl;
    const busy = ctrl.state === 'slide' || ctrl.state === 'stunned' || ctrl.state === 'kick' || ctrl.state === 'skill' || ctrl.state === 'roulette' || ctrl.state === 'volley' || ctrl.state === 'header' || ctrl.state === 'tackle' || ctrl.state === 'throw';

    if (input.switch && team.switchCd <= 0 && !partner) {
      team.switchCd = HUMAN.switchCooldown;
      team.switchLock = 1.1;
      this.switchPlayer(team);
      ctrl = team.players[team.active];
    }

    if (busy) {
      ctrl.sprint = false;
      if (ctrl.state !== 'slide') { ctrl.tvx = 0; ctrl.tvz = 0; }
      return;
    }

    ctrl.sprint = !!input.sprint && mag > 0.15;
    const slow = ctrl.charging ? 0.5 : 1;
    ctrl.tvx = wx * PHYS.playerMaxSpeed * (hasBall ? 0.96 : 1) * slow;
    ctrl.tvz = wz * PHYS.playerMaxSpeed * (hasBall ? 0.96 : 1) * slow;

    if (hasBall) {
      if (input.skill && ctrl.skillCd <= 0) {
        if (this.skillMove(team, input)) return;
      }
      if (input.shoot) {
        ctrl.charging = true;
        ctrl.charge = 0.22;
        ctrl.state = 'charge';
        ctrl.stateTime = 0;
      }
      if (ctrl.charging) {
        if (input.shootHeld) ctrl.charge = Math.min(1, ctrl.charge + dt / HUMAN.chargeTime);
        if (input.shootReleased || (!input.shootHeld && !input.shoot)) {
          const power = Math.max(0.25, ctrl.charge);
          this.shoot(ctrl, power, { human: true, aimY: iy, curve: ix, finesse: !!input.sprint });
          return;
        }
        const gz = team.attackDir * PITCH.halfL;
        ctrl.targetYaw = Math.atan2(0 - ctrl.x, gz - ctrl.z);
      }
      if (input.pass) {
        this.pass(ctrl, { dirX: wx, dirZ: wz, through: false, human: true, oneTwo: !!input.sprint });
        return;
      }
      if (input.through) {
        this.pass(ctrl, { dirX: wx, dirZ: wz, through: true, human: true });
        return;
      }
      if (input.tackle) {
        this.cross(ctrl, { dirX: wx, dirZ: wz, human: true });
        return;
      }
    } else {
      ctrl.charging = false;
      ctrl.charge = 0;
      if ((input.shoot || input.shootHeld) && ctrl.kickCd <= 0 && ctrl.state !== 'volley') {
        const b = this.ball;
        const bd = Math.hypot(b.x - ctrl.x, b.z - ctrl.z);
        if (b.y > 0.45 && b.y < 2.5 && bd < 1.9) {
          this.volley(ctrl, team, { human: true, aimY: iy, curve: ix });
          return;
        }
      }
      if (input.tackle && ctrl.tackleCd <= 0) {
        this.startSlide(ctrl, wx, wz);
      }
    }
  }

  skillMove(team, input) {
    const p = this.carrier;
    if (!p || p.team !== team.index || p.skillCd > 0) return false;
    const spin = !!(input && input.sprint);
    let dx = input ? (input.moveX || 0) : 0;
    let dz = input ? (input.moveY || 0) : 0;
    if (Math.hypot(dx, dz) < 0.2) {
      const gz = team.attackDir * PITCH.halfL;
      dx = clamp((0 - p.x) * 0.12, -1, 1);
      dz = Math.sign(gz - p.z) || team.attackDir;
    }
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    p.state = spin ? 'roulette' : 'skill';
    p.stateTime = 0;
    p.skillCd = HUMAN.skillCooldown * (spin ? 1.15 : 1);
    p.vx = dx * (spin ? 10.6 : HUMAN.skillSpeed);
    p.vz = dz * (spin ? 10.6 : HUMAN.skillSpeed);
    p.targetYaw = Math.atan2(dx, dz);
    p.yaw = p.targetYaw;
    p.charging = false; p.charge = 0;
    p.sprint = false;
    const b = this.ball;
    b.x = p.x + dx * 0.9; b.z = p.z + dz * 0.9; b.y = PITCH.ballR;
    b.vx = dx * (spin ? 8.4 : 7.5); b.vz = dz * (spin ? 8.4 : 7.5); b.vy = 0; b.spin = 0;
    const opp = this.teams[1 - team.index];
    const reach = spin ? 2.7 : 2.3;
    for (const o of opp.players) {
      if (o.idx === 0) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < reach && o.state !== 'slide') {
        o.state = 'stunned'; o.stateTime = 0;
        o.vx *= 0.2; o.vz *= 0.2; o.tvx = 0; o.tvz = 0;
        o.charging = false; o.charge = 0;
      }
    }
    team.stats.skills++;
    this.events.push({ type: 'skill', player: p, team: team.index, spin });
    this.events.push({ type: 'commentary', text: pick(spin ? COMMENTARY.roulette : COMMENTARY.skill) });
    return true;
  }

  volley(player, team, opts = {}) {
    const b = this.ball;
    const opp = this.teams[1 - team.index];
    const gk = opp.players[0];
    const goalZ = team.attackDir * PITCH.halfL;
    const dist = Math.hypot(0 - b.x, goalZ - b.z);
    let aimX;
    if (opts.human) {
      const ay = opts.aimY || 0;
      if (Math.abs(ay) > 0.25) aimX = clamp(ay * 1.5, -1, 1) * (PITCH.goalW / 2 - 0.55);
      else aimX = (gk.x > 0 ? -1 : 1) * (PITCH.goalW / 2 - 1.0);
    } else {
      const side = gk.x > 0 ? -1 : 1;
      aimX = side * (PITCH.goalW / 2 - 0.8) * (0.5 + this.rng() * 0.5);
    }
    const err = (opts.human ? HUMAN.shotErr : this.diff.shotErr) * 1.15;
    aimX += (this.rng() - 0.5) * 2 * err * (0.6 + dist / 40);
    aimX = clamp(aimX, -PITCH.goalW / 2 - 0.9, PITCH.goalW / 2 + 0.9);
    const aimY = 0.55 + this.rng() * 0.7 + (dist > 20 ? 0.2 : 0);
    const dx = aimX - b.x, dz = goalZ - b.z;
    const horiz = Math.hypot(dx, dz) || 1;
    const speed = 25 + this.rng() * 4;
    const t = horiz / speed;
    const vy = (aimY - b.y + 0.5 * PHYS.gravity * t * t) / t;
    b.vx = (dx / horiz) * speed;
    b.vz = (dz / horiz) * speed;
    b.vy = clamp(vy, -6, 10);
    b.spin = (opts.curve || 0) * 1.2 + (opts.human ? 0 : (this.rng() - 0.5) * 0.4);
    b.inNet = false;
    this.carrier = null;
    this.lastTouch = player;
    this.lastShotKind = 'volley';
    this.shotInFlight = { team: team.index, player, t: 4, kind: 'volley' };
    player.state = 'volley'; player.stateTime = 0; player.kickCd = 0.45;
    player.charging = false; player.charge = 0;
    player.tvx = 0; player.tvz = 0;
    team.stats.shots++;
    team.stats.volleys++;
    if (Math.abs(aimX) < PITCH.goalW / 2 - 0.25) team.stats.onTarget++;
    this.crossTarget = null; this.crossTimer = 0;
    this.events.push({ type: 'volley', player, team: team.index });
    this.events.push({ type: 'commentary', text: pick(COMMENTARY.volley) });
  }

  switchPlayer(team) {
    const b = this.ball;
    const order = team.players.filter((p) => p.idx !== 0).sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
    const cur = order.findIndex((p) => p.idx === team.active);
    const next = order[(cur + 1) % order.length];
    team.active = next.idx;
    this.events.push({ type: 'switch' });
  }

  startSlide(p, wx, wz) {
    let dx = wx, dz = wz;
    if (Math.hypot(dx, dz) < 0.2) {
      dx = this.ball.x - p.x; dz = this.ball.z - p.z;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
    }
    p.state = 'slide';
    p.stateTime = 0;
    p.tackleCd = HUMAN.tackleCooldown;
    p.slideHit = false;
    p.vx = dx * HUMAN.tackleSpeed;
    p.vz = dz * HUMAN.tackleSpeed;
    p.targetYaw = Math.atan2(dx, dz);
    p.charging = false; p.charge = 0;
    this.events.push({ type: 'slide', player: p });
  }

  // ---------- ball actions ----------
  shoot(player, power, opts = {}) {
    const team = this.teams[player.team];
    const opp = this.teams[1 - player.team];
    const gk = opp.players[0];
    const b = this.ball;
    const goalZ = team.attackDir * PITCH.halfL;
    const dist = Math.hypot(0 - b.x, goalZ - b.z);
    const finesse = !!opts.finesse;
    let side = gk.x > 0 ? -1 : 1;
    let aimX;
    if (finesse) {
      // curl it toward the far corner: aim inside the post and let the spin bend it out
      if (opts.human && Math.abs(opts.aimY || 0) > 0.25) side = opts.aimY > 0 ? 1 : -1;
      const aimIn = clamp(2.6 - dist * dist * 0.0052, -0.9, 2.3);
      aimX = side * aimIn;
    } else if (opts.human) {
      const ay = opts.aimY || 0;
      if (Math.abs(ay) > 0.25) aimX = clamp(ay * 1.5, -1, 1) * (PITCH.goalW / 2 - 0.55);
      else aimX = side * (PITCH.goalW / 2 - 1.0);
    } else {
      aimX = side * (PITCH.goalW / 2 - 0.75) * (0.55 + this.rng() * 0.45);
    }
    const err = (opts.human ? HUMAN.shotErr : this.diff.shotErr) * (1 - (this.teamBoost[player.team] || 0) * 1.5) * (finesse ? 0.55 : 1);
    aimX += (this.rng() - 0.5) * 2 * err * (0.6 + dist / 40);
    aimX = clamp(aimX, -PITCH.goalW / 2 - 0.9, PITCH.goalW / 2 + 0.9);
    const aimY = finesse ? 0.5 + power * 0.75 + (dist > 20 ? 0.15 : 0) : 0.35 + power * 0.95 + (dist > 20 ? 0.3 : 0);
    const dx = aimX - b.x, dz = goalZ - b.z;
    const horiz = Math.hypot(dx, dz) || 1;
    const speed = finesse ? 15 + power * 8 : 20 + power * 12;
    const t = horiz / speed;
    const vy = (aimY - b.y + 0.5 * PHYS.gravity * t * t) / t;
    b.vx = (dx / horiz) * speed;
    b.vz = (dz / horiz) * speed;
    b.vy = clamp(vy, -2, 14);
    b.spin = finesse ? -side * (1.5 + power * 1.1) + (opts.curve || 0) * 0.8 : (opts.curve || 0) * 1.5 + (opts.human ? 0 : (this.rng() - 0.5) * 0.5);
    b.inNet = false;
    this.carrier = null;
    this.lastTouch = player;
    this.lastShotKind = finesse ? 'finesse' : 'shot';
    this.shotInFlight = { team: team.index, player, t: 4, kind: this.lastShotKind };
    player.state = 'kick'; player.stateTime = 0; player.kickCd = 0.35;
    player.charging = false; player.charge = 0;
    player.missedShot = Math.abs(aimX) > PITCH.goalW / 2 - 0.1;
    team.stats.shots++;
    if (finesse) team.stats.finesse++;
    if (Math.abs(aimX) < PITCH.goalW / 2 - 0.25) team.stats.onTarget++;
    this.events.push({ type: 'shot', player, power, team: team.index, finesse });
    this.events.push({ type: 'commentary', text: finesse ? pick(COMMENTARY.finesse) : dist > 20 ? pick(COMMENTARY.longshot) : pick(COMMENTARY.chance) });
  }

  cross(player, opts = {}) {
    const team = this.teams[player.team];
    const opp = this.teams[1 - player.team];
    const gk = opp.players[0];
    const b = this.ball;
    this.lastShotKind = 'cross';
    const goalZ = team.attackDir * PITCH.halfL;
    const side = gk.x > 0 ? -1 : 1;
    let tx = side * (2.2 + this.rng() * 2.2);
    if (opts.dirX) tx += opts.dirX * 2.5;
    tx = clamp(tx, -PITCH.halfW + 4, PITCH.halfW - 4);
    let tz = goalZ - team.attackDir * (5.5 + this.rng() * 2.5);
    if (opts.dirZ) tz += opts.dirZ * 3 * team.attackDir;
    tz = clamp(tz, -PITCH.halfL + 3, PITCH.halfL - 3);
    const dx = tx - b.x, dz = tz - b.z;
    const dist = Math.hypot(dx, dz) || 1;
    const speed = clamp(13 + dist * 0.35, 14, 21);
    const err = (opts.human ? 0.5 : this.diff.passErr) * 0.5;
    const ang = (this.rng() - 0.5) * 2 * err;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ax = dx / dist, az = dz / dist;
    b.vx = (ax * ca - az * sa) * speed;
    b.vz = (ax * sa + az * ca) * speed;
    const t = dist / speed;
    b.vy = clamp((1.15 - b.y + 0.5 * PHYS.gravity * t * t) / t, 3, 13);
    b.spin = (opts.dirX || 0) * 0.6 + (this.rng() - 0.5) * 0.3;
    b.inNet = false;
    this.carrier = null;
    this.lastTouch = player;
    player.state = 'kick'; player.stateTime = 0; player.kickCd = 0.35;
    player.charging = false; player.charge = 0;
    team.stats.crosses++;
    this.crossTarget = { x: tx, z: tz, team: team.index };
    this.crossTimer = 1.8;
    this.lastPass = { from: player, to: null, team: team.index, cross: true, t: 5 };
    this.shotInFlight = null;
    if (team.human) {
      team.active = 4;
      team.switchLock = 0.9;
    }
    this.events.push({ type: 'cross', player, team: team.index });
    this.events.push({ type: 'commentary', text: pick(COMMENTARY.cross) });
  }

  header(p, team) {
    const b = this.ball;
    const opp = this.teams[1 - team.index];
    const gk = opp.players[0];
    const goalZ = team.attackDir * PITCH.halfL;
    const side = gk.x > 0 ? -1 : 1;
    let aimX = side * (PITCH.goalW / 2 - 0.9) * (0.5 + this.rng() * 0.5) + (this.rng() - 0.5) * 1.2;
    aimX = clamp(aimX, -PITCH.goalW / 2 - 0.5, PITCH.goalW / 2 + 0.5);
    const dx = aimX - b.x, dz = goalZ - b.z;
    const horiz = Math.hypot(dx, dz) || 1;
    const speed = 15 + this.rng() * 4;
    const t = horiz / speed;
    const aimY = 0.6 + this.rng() * 1.0;
    b.vx = (dx / horiz) * speed;
    b.vz = (dz / horiz) * speed;
    b.vy = clamp((aimY - b.y + 0.5 * PHYS.gravity * t * t) / t, -3, 6);
    b.spin = 0;
    b.inNet = false;
    this.carrier = null;
    this.lastTouch = p;
    p.state = 'header'; p.stateTime = 0; p.kickCd = 0.4;
    p.charging = false; p.charge = 0;
    this.lastShotKind = 'header';
    this.shotInFlight = { team: team.index, player: p, t: 4, kind: 'header' };
    team.stats.shots++;
    if (Math.abs(aimX) < PITCH.goalW / 2 - 0.25) team.stats.onTarget++;
    this.crossTarget = null; this.crossTimer = 0;
    this.events.push({ type: 'header', player: p, team: team.index });
    this.events.push({ type: 'commentary', text: pick(COMMENTARY.header) });
  }

  pass(player, opts = {}) {
    const team = this.teams[player.team];
    const b = this.ball;
    this.lastShotKind = null;
    const target = opts.target !== undefined ? opts.target : this.findPassTarget(player, team, opts);
    if (!target) {
      // clear the ball toward the other half
      this.lastPass = null; this.shotInFlight = null;
      b.vx = (this.rng() - 0.5) * 7;
      b.vz = team.attackDir * 17;
      b.vy = 5.5;
      b.spin = 0;
      b.inNet = false;
      this.carrier = null;
      this.lastTouch = player;
      player.state = 'kick'; player.stateTime = 0; player.kickCd = 0.3;
      player.charging = false; player.charge = 0;
      this.events.push({ type: 'kick', power: 0.65 });
      return;
    }
    const mate = target.mate;
    const tx = target.x, tz = target.z;
    const dx = tx - b.x, dz = tz - b.z;
    const dist = Math.hypot(dx, dz) || 1;
    let filtered = false;
    if (opts.through) {
      let lane = 99;
      for (const o of this.teams[1 - team.index].players) {
        if (o.idx === 0) continue;
        const seg = pointSegment(o.x, o.z, b.x, b.z, tx, tz);
        if (seg.t > 0.02 && seg.t < 0.98 && seg.d < lane) lane = seg.d;
      }
      filtered = lane > 1.35;
    }
    const speed = filtered ? clamp(15 + dist * 0.85, 16, 30) : clamp(11 + dist * 0.75, 12, 26);
    const err = (opts.human ? HUMAN.passErr : this.diff.passErr) * (0.5 + dist / 34) * (filtered ? 0.55 : 1) * (1 - (this.teamBoost[player.team] || 0) * 1.5);
    const ang = (this.rng() - 0.5) * 2 * err * 0.4;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ax = dx / dist, az = dz / dist;
    const rx = ax * ca - az * sa, rz = ax * sa + az * ca;
    b.vx = rx * speed;
    b.vz = rz * speed;
    b.vy = opts.through ? 1.4 : 0.35;
    b.spin = 0;
    b.inNet = false;
    this.carrier = null;
    this.lastTouch = player;
    player.state = 'kick'; player.stateTime = 0; player.kickCd = 0.3;
    player.charging = false; player.charge = 0;
    team.stats.passes++;
    if (opts.through) team.stats.through++;
    this.passTarget = mate;
    this.passTimer = 1.0;
    this.lastPass = { from: player, to: mate, team: team.index, t: 8 };
    this.shotInFlight = null;
    this.events.push({ type: 'pass', power: 0.5 });
    if (opts.oneTwo) {
      this.oneTwo = { player, team: team.index, t: 2.6 };
      team.stats.oneTwos++;
      this.events.push({ type: 'oneTwo', player, team: team.index });
      this.events.push({ type: 'commentary', text: pick(COMMENTARY.oneTwo) });
    } else if (filtered) this.events.push({ type: 'commentary', text: pick(COMMENTARY.filtered) });
    else if (opts.through && this.rng() < 0.6) this.events.push({ type: 'commentary', text: pick(COMMENTARY.through) });
    if (team.human && mate.idx !== 0) {
      team.active = mate.idx;
      team.switchLock = 0.6;
    }
  }

  findPassTarget(passer, team, opts = {}) {
    const opp = this.teams[1 - team.index];
    const dir = opts.dirX || opts.dirZ ? { x: opts.dirX, z: opts.dirZ } : null;
    let best = null, bestScore = -Infinity;
    for (const mate of team.players) {
      if (mate === passer) continue;
      if (mate.idx === 0 && !opts.allowGK) continue;
      const dx = mate.x - passer.x, dz = mate.z - passer.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.5 || d > 34) continue;
      const runner = !!this.oneTwo && this.oneTwo.team === team.index && this.oneTwo.player === mate;
      let open = 12;
      for (const o of opp.players) {
        if (o.idx === 0) continue;
        const od = Math.hypot(o.x - mate.x, o.z - mate.z);
        if (od < open) open = od;
        const seg = pointSegment(o.x, o.z, passer.x, passer.z, mate.x, mate.z);
        if (seg.d < 1.3 && seg.t > 0.05 && seg.t < 0.95) open -= 2.5;
      }
      const forward = dz * team.attackDir;
      let score = forward * 0.32 + Math.min(open, 9) * 0.95 - d * 0.1;
      if (mate.role === 'FWD') score += 1.5;
      if (mate.role === 'DEF') score -= 1.2;
      if (opts.through) score += forward * 0.45 + (mate.role === 'FWD' ? 2.5 : 0);
      if (runner) score += 9;
      if (dir) {
        const dl = Math.hypot(dir.x, dir.z) || 1;
        const align = (dx * dir.x + dz * dir.z) / (d * dl);
        score += align * 14;
        if (align < -0.15) score -= 8;
      }
      if (score > bestScore) {
        bestScore = score;
        let tx = mate.x, tz = mate.z;
        if (opts.through) {
          tx = clamp(mate.x + mate.vx * 0.45 + clamp(mate.x * 0.15, -3, 3), -PITCH.halfW + 1.5, PITCH.halfW - 1.5);
          tz = clamp(mate.z + team.attackDir * 6 + mate.vz * 0.35, -PITCH.halfL + 2.5, PITCH.halfL - 2.5);
        } else if (runner) {
          tx = clamp(mate.x + mate.vx * 0.3, -PITCH.halfW + 1.5, PITCH.halfW - 1.5);
          tz = clamp(mate.z + team.attackDir * 2.5 + mate.vz * 0.3, -PITCH.halfL + 2.5, PITCH.halfL - 2.5);
        }
        best = { mate, x: tx, z: tz, score: bestScore };
      }
    }
    return best;
  }

  winBall(p, team, knock = 0.5) {
    this.lastShotKind = null;
    if (this.lastPass && this.lastPass.team !== team.index) this.lastPass = null;
    if (this.oneTwo && this.oneTwo.team !== team.index) this.oneTwo = null;
    this.shotInFlight = null;
    const prev = this.carrier;
    if (prev && prev !== p) {
      prev.state = 'stunned'; prev.stateTime = 0;
      prev.charging = false; prev.charge = 0;
      prev.tvx = 0; prev.tvz = 0;
    }
    const b = this.ball;
    b.vx *= knock; b.vz *= knock; b.vy = 0; b.y = PITCH.ballR; b.spin = 0;
    this.carrier = p;
    this.lastTouch = p;
    team.stats.tackles++;
    if (team.human && p.idx !== 0) { team.active = p.idx; team.switchLock = 0.8; }
  }

  // ---------- AI ----------
  aiTeam(team, dt) {
    const b = this.ball;
    const hasBall = !!this.carrier && this.carrier.team === team.index;
    const oppHasBall = !!this.carrier && this.carrier.team !== team.index;
    const loose = !this.carrier;
    let presser = null, bestD = 1e9;
    for (const p of team.players) {
      if (p.idx === 0) continue;
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d < bestD) { bestD = d; presser = p; }
    }
    const hold = this.kickoffGrace > 0 && team.index !== this.kickoffTeam;
    const tactic = this.tactics[team.index];
    for (const p of team.players) {
      if (p.idx === 0) { this.aiGK(p, team, dt); continue; }
      if (team.human && p.idx === team.active) continue;
      if (p.state === 'slide' || p.state === 'stunned' || p.state === 'kick' || p.state === 'skill' || p.state === 'volley' || p.state === 'header' || p.state === 'tackle' || p.state === 'throw') { p.tvx = 0; p.tvz = 0; continue; }
      if (this.carrier === p) { this.aiCarrier(p, team, dt); continue; }
      if (!this.carrier && p.kickCd <= 0 && b.y > 0.55 && b.y < 2.4 && Math.hypot(b.x - p.x, b.z - p.z) < 1.7 && p.z * team.attackDir > -6 && this.rng() < 2.2 * dt) {
        this.volley(p, team, { ai: true });
        continue;
      }
      this.aiOffBall(p, team, dt, { hasBall, oppHasBall, loose, presser, hold, tactic });
    }
  }

  aiCarrier(p, team, dt) {
    const b = this.ball;
    const opp = this.teams[1 - team.index];
    const goalZ = team.attackDir * PITCH.halfL;
    const distGoal = Math.hypot(0 - p.x, goalZ - p.z);
    let nearest = 99, nearestOpp = null;
    for (const o of opp.players) {
      if (o.idx === 0) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < nearest) { nearest = d; nearestOpp = o; }
    }
    const gk = opp.players[0];
    if (nearest < 2.1 && nearestOpp && p.skillCd <= 0 && Math.hypot(p.vx, p.vz) > 2.5 && this.rng() < 0.03) {
      const side = p.x >= nearestOpp.x ? 1 : -1;
      if (this.skillMove(team, { moveX: side, moveY: 0.35 })) return;
    }
    p.decisionT -= dt;
    if (p.decisionT <= 0) {
      p.decisionT = this.diff.decision * (0.7 + this.rng() * 0.6);
      const shootRange = p.role === 'FWD' ? 20 : p.role === 'MID' ? 17 : 11;
      const angleOk = Math.abs(p.x) < 15 || distGoal < 12;
      if (distGoal < 27 && distGoal > 11 && Math.abs(p.x) > 5.5 && this.rng() < 0.5) {
        this.cross(p, { ai: true });
        return;
      }
      if (distGoal < shootRange && angleOk && (nearest > 1.7 || distGoal < 8) && this.rng() < 0.78) {
        const power = clamp(0.45 + distGoal / 38, 0.5, 1);
        const finesse = Math.abs(p.x) > 4.5 && distGoal > 11 && this.rng() < 0.4;
        this.shoot(p, power, { human: false, finesse });
        return;
      }
      const pressured = nearest < 2.7;
      const inOwnThird = p.z * team.attackDir < -PITCH.halfL * 0.42;
      if (pressured || inOwnThird || this.rng() < 0.2) {
        const wantThrough = !inOwnThird && this.rng() < 0.28;
        const tgt = this.findPassTarget(p, team, { through: wantThrough, dirX: 0, dirZ: 0 });
        if (tgt && (tgt.score > 2 || pressured || inOwnThird)) {
          const wantOneTwo = !inOwnThird && !wantThrough && !this.oneTwo && nearest < 4 && this.rng() < 0.4;
          this.pass(p, { through: wantThrough, ai: true, target: tgt, oneTwo: wantOneTwo });
          return;
        }
        if (pressured && inOwnThird) {
          this.pass(p, { ai: true, target: null });
          return;
        }
      }
    }
    // dribble toward goal and steer away from the nearest rival
    let tx = 0, tz = goalZ;
    if (nearestOpp && nearest < 5.5) {
      const side = p.x >= nearestOpp.x ? 1 : -1;
      tx = clamp(p.x + side * 5, -PITCH.halfW + 3, PITCH.halfW - 3);
      tz = p.z + team.attackDir * 6;
    } else if (distGoal < 12) {
      tx = (gk.x > 0 ? -1 : 1) * 1.6;
    }
    const dx = tx - p.x, dz = tz - p.z;
    const l = Math.hypot(dx, dz) || 1;
    const sp = PHYS.playerMaxSpeed * p.speedMul * 0.95;
    p.tvx = (dx / l) * sp;
    p.tvz = (dz / l) * sp;
    p.sprint = nearest > 3.5;
  }

  aiOffBall(p, team, dt, ctx) {
    const b = this.ball;
    const opp = this.teams[1 - team.index];
    const attackDir = team.attackDir;
    const ownGoalZ = -attackDir * PITCH.halfL;
    const localBallZ = b.z * attackDir;
    const slot = FORMATION[p.idx];
    let tx = slot.x + clamp(b.x * 0.3, -8, 8);
    let tz = (slot.z + clamp(localBallZ * 0.5, -12, 16)) * attackDir;
    let sprint = false;
    // the ball can change hands while we loop over players, so read it fresh
    const hasBall = !!this.carrier && this.carrier.team === team.index;
    const oppHasBall = !!this.carrier && this.carrier.team !== team.index;
    const tactic = ctx.tactic || 'balanced';
    const oneTwoRun = !!this.oneTwo && this.oneTwo.team === team.index && this.oneTwo.player === p;

    if (oneTwoRun && !ctx.hold) {
      tx = clamp(p.x + (p.x >= 0 ? -2.5 : 2.5), -PITCH.halfW + 3, PITCH.halfW - 3);
      tz = clamp(p.z + attackDir * 14, -PITCH.halfL + 4, PITCH.halfL - 4);
      sprint = true;
    } else if (ctx.hold) {
      // after kickoff the other team waits for a moment
      tx = clamp(tx, -PITCH.halfW + 3, PITCH.halfW - 3);
      tz = clamp(tz, -PITCH.halfL + 3, PITCH.halfL - 3);
    } else if (hasBall) {
      if (this.crossTimer > 0 && this.crossTarget && this.crossTarget.team === team.index && (p.role === 'FWD' || p.role === 'MID')) {
        tx = this.crossTarget.x + (p.role === 'MID' ? (p.x > 0 ? 2.5 : -2.5) : 0);
        tz = this.crossTarget.z + (p.role === 'FWD' ? 0 : -attackDir * 2);
        sprint = true;
      } else if (p.role === 'FWD') {
        tx = clamp(slot.x + clamp(b.x * 0.5, -10, 10) + (p.x > 0 ? 2 : -2), -PITCH.halfW + 3, PITCH.halfW - 3);
        tz = clamp((b.z * attackDir + (tactic === 'counter' ? 16 : 12)) * attackDir, -PITCH.halfL + 4, PITCH.halfL - 4);
        let nd = 99, no = null;
        for (const o of opp.players) {
          if (o.idx === 0) continue;
          const d = Math.hypot(o.x - tx, o.z - tz);
          if (d < nd) { nd = d; no = o; }
        }
        if (no && nd < 4) tx += (tx >= no.x ? 1 : -1) * 4;
        sprint = true;
      } else if (p.role === 'MID') {
        const c = this.carrier;
        tx = clamp(c.x + (c.x > 0 ? -5 : 5), -PITCH.halfW + 3, PITCH.halfW - 3);
        const run = tactic === 'attack' ? 9 : tactic === 'counter' ? 3 : 5;
        tz = clamp(c.z + attackDir * run, -PITCH.halfL + 4, PITCH.halfL - 4);
        sprint = Math.hypot(tx - p.x, tz - p.z) > 8;
      } else {
        tz = clamp(tz, -PITCH.halfL + 3, attackDir * (tactic === 'attack' ? 12 : 6));
        tx = clamp(tx, -PITCH.halfW + 3, PITCH.halfW - 3);
      }
    } else if (oppHasBall) {
      const carrier = this.carrier;
      const holdCounter = tactic === 'counter' && localBallZ > 2;
      if (p === ctx.presser && !holdCounter) {
        const gx = 0 - carrier.x, gz = ownGoalZ - carrier.z;
        const gl = Math.hypot(gx, gz) || 1;
        tx = carrier.x + (gx / gl) * 1.1;
        tz = carrier.z + (gz / gl) * 1.1;
        sprint = true;
        const reach = tactic === 'press' ? 2.0 : 1.75;
        const rate = this.diff.tackleRate * (tactic === 'press' ? 1.15 : 1);
        if ((carrier.state === 'skill' || carrier.state === 'roulette') && carrier.stateTime < 0.3) {
          // the feint left him behind
        } else if (Math.hypot(p.x - carrier.x, p.z - carrier.z) < reach && p.tackleCd <= 0) {
          p.tackleCd = 0.75 + this.rng() * 0.5;
          p.state = 'tackle'; p.stateTime = 0;
          if (this.rng() < rate) {
            this.winBall(p, team, 0.5);
            this.events.push({ type: 'tackle' });
            this.events.push({ type: 'commentary', text: pick(COMMENTARY.tackle) });
            return;
          }
        }
      } else {
        let nd = 99, mark = null;
        for (const o of opp.players) {
          if (o.idx === 0 || o === carrier) continue;
          const d = Math.hypot(o.x - p.x, o.z - p.z);
          if (d < nd) { nd = d; mark = o; }
        }
        if (mark && nd < 14) {
          const gx = 0 - mark.x, gz = ownGoalZ - mark.z;
          const gl = Math.hypot(gx, gz) || 1;
          const mx = mark.x + (gx / gl) * 2.2;
          const mz = mark.z + (gz / gl) * 2.2;
          tx = lerp(mx, slot.x + clamp(b.x * 0.3, -8, 8), 0.35);
          tz = lerp(mz, (slot.z + clamp(localBallZ * 0.45, -10, 10)) * attackDir, 0.35);
        }
        const line = tactic === 'press' ? 14 : tactic === 'attack' ? 14 : 10;
        tz = clamp(tz, -PITCH.halfL + 3, attackDir * line);
        if (tactic === 'press') tz = clamp(tz + attackDir * 4, -PITCH.halfL + 3, attackDir * 14);
        else if (tactic === 'counter') tz = clamp(tz - attackDir * 4, -PITCH.halfL + 3, attackDir * 10);
        else if (tactic === 'attack') tz = clamp(tz + attackDir * 3, -PITCH.halfL + 3, attackDir * 14);
      }
    } else if (p === ctx.presser) {
      tx = b.x + b.vx * 0.35;
      tz = b.z + b.vz * 0.35;
      sprint = true;
    } else {
      tx = clamp(tx, -PITCH.halfW + 3, PITCH.halfW - 3);
      tz = clamp(tz, -PITCH.halfL + 3, PITCH.halfL - 3);
    }

    // keep some space from teammates
    for (const m of team.players) {
      if (m === p) continue;
      const dx = p.x - m.x, dz = p.z - m.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.4 && d > 0.01) { tx += (dx / d) * (2.4 - d) * 1.2; tz += (dz / d) * (2.4 - d) * 1.2; }
    }
    tx = clamp(tx, -PITCH.halfW + 1.5, PITCH.halfW - 1.5);
    tz = clamp(tz, -PITCH.halfL + 1.2, PITCH.halfL - 1.2);
    const dx = tx - p.x, dz = tz - p.z;
    const l = Math.hypot(dx, dz);
    const speed = PHYS.playerMaxSpeed * p.speedMul * (sprint ? 1.08 : 0.92);
    if (l > 0.4) {
      const s = Math.min(speed, l * 4);
      p.tvx = (dx / l) * s;
      p.tvz = (dz / l) * s;
    } else { p.tvx = 0; p.tvz = 0; }
    p.sprint = sprint;
  }

  aiGK(gk, team, dt) {
    const b = this.ball;
    const attackDir = team.attackDir;
    const ownGoalZ = -attackDir * PITCH.halfL;
    const dz = (b.z - ownGoalZ) * attackDir;
    const gkSpeed = this.diff.gkSpeed;
    this.gkRushCd = Math.max(0, (this.gkRushCd || 0) - dt);

    if (this.carrier === gk) {
      gk.gkHold -= dt;
      const tx = clamp(gk.x, -4, 4), tz = ownGoalZ + attackDir * 4;
      const dx = tx - gk.x, dzz = tz - gk.z;
      const l = Math.hypot(dx, dzz);
      if (l > 0.3) { gk.tvx = (dx / l) * 3; gk.tvz = (dzz / l) * 3; } else { gk.tvx = 0; gk.tvz = 0; }
      gk.targetYaw = Math.atan2(0 - gk.x, attackDir * 20 - gk.z);
      if (gk.gkHold <= 0) {
        const tgt = this.findPassTarget(gk, team, { dirX: 0, dirZ: 0 });
        if (tgt) { this.pass(gk, { ai: true, target: tgt }); gk.state = 'throw'; gk.stateTime = 0; }
        else {
          const fwd = team.players[4];
          b.vx = clamp((fwd.x - gk.x) * 0.5 + (this.rng() - 0.5) * 6, -10, 10);
          b.vz = attackDir * 22;
          b.vy = 7.5; b.spin = 0; b.inNet = false;
          this.carrier = null; this.lastTouch = gk;
          gk.state = 'kick'; gk.stateTime = 0; gk.kickCd = 0.4;
          this.events.push({ type: 'kick', power: 0.8 });
        }
      }
      return;
    }

    let targetX = clamp(b.x * 0.4 + Math.sign(b.x) * clamp((Math.abs(b.x) - 5) * 0.14, 0, 1.3), -PITCH.goalW / 2 + 0.45, PITCH.goalW / 2 - 0.45);
    let targetZ = ownGoalZ + attackDir * 1.1;
    let diving = false;
    let rushing = false;
    const vzToward = b.vz * -attackDir;
    if (vzToward > 4 && dz > 0.5) {
      const t = (ownGoalZ - b.z) / b.vz;
      if (t > 0 && t < 1.6) {
        const px = b.x + b.vx * t;
        const py = b.y + b.vy * t - 0.5 * PHYS.gravity * t * t;
        if (Math.abs(px) < PITCH.goalW / 2 + 1.6 && py < PITCH.goalH + 0.6) {
          targetX = clamp(px, -PITCH.goalW / 2 - 0.6, PITCH.goalW / 2 + 0.6);
          targetZ = ownGoalZ + attackDir * 0.9;
          diving = Math.abs(targetX - gk.x) > 1.0;
        }
      }
    }
    if (!diving && dz > 0 && dz < 22) {
      const wide = clamp((Math.abs(b.x) - 5) / 10, 0, 1);
      const nearPost = Math.sign(b.x) * (PITCH.goalW / 2 - 0.55);
      targetX = lerp(targetX, nearPost, wide * 0.6);
    }
    if (!diving && dz > 0.3 && dz < 15) {
      const oppCarrier = this.carrier && this.carrier.team !== team.index;
      if (!this.carrier) {
        const ballSpeed = Math.hypot(b.vx, b.vz);
        const inBox = Math.abs(b.x) < PITCH.boxW / 2 && dz < PITCH.boxD + 1;
        if (inBox && ballSpeed < 12) {
          let oppD = 99;
          for (const o of this.teams[1 - team.index].players) {
            if (o.idx === 0) continue;
            const od = Math.hypot(o.x - b.x, o.z - b.z);
            if (od < oppD) oppD = od;
          }
          const myD = Math.hypot(gk.x - b.x, gk.z - b.z);
          if (myD < oppD + 1.2) {
            targetX = clamp(b.x, -PITCH.boxW / 2 + 1, PITCH.boxW / 2 - 1);
            const zNear = ownGoalZ + attackDir * 0.8;
            const zFar = ownGoalZ + attackDir * (PITCH.boxD - 0.5);
            targetZ = clamp(b.z, Math.min(zNear, zFar), Math.max(zNear, zFar));
            rushing = true;
          }
        }
      } else if (oppCarrier) {
        const c = this.carrier;
        const cd = Math.hypot(c.x, c.z - ownGoalZ);
        if (cd < 12) {
          const out = clamp(1.2 + (12 - cd) * 0.45, 1.2, 5.2);
          targetZ = ownGoalZ + attackDir * out;
          targetX = clamp(c.x * 0.75, -PITCH.goalW / 2 - 1.2, PITCH.goalW / 2 + 1.2);
          rushing = true;
        }
      }
    }
    if (rushing && !gk.rushing && this.gkRushCd <= 0) {
      this.gkRushCd = 6;
      this.events.push({ type: 'commentary', text: pick(COMMENTARY.gkRush) });
    }
    gk.rushing = rushing;
    const dx = targetX - gk.x, dzz = targetZ - gk.z;
    const l = Math.hypot(dx, dzz);
    const sp = diving ? gkSpeed * 1.25 : rushing ? gkSpeed * 1.15 : gkSpeed;
    if (l > 0.15) {
      const s = Math.min(sp, l * 6);
      gk.tvx = (dx / l) * s;
      gk.tvz = (dzz / l) * s;
    } else { gk.tvx = 0; gk.tvz = 0; }
    gk.targetYaw = Math.atan2(b.x - gk.x, b.z - gk.z);
    if (diving && gk.state !== 'dive') { gk.state = 'dive'; gk.stateTime = 0; gk.diveDir = dx >= 0 ? 1 : -1; }
    if (!diving && gk.state === 'dive' && gk.stateTime > 0.4) { gk.state = 'idle'; gk.stateTime = 0; }
  }

  // ---------- movement ----------
  integratePlayer(p, dt) {
    if (p.state === 'slide') {
      const f = Math.exp(-1.6 * dt);
      p.vx *= f; p.vz *= f;
      p.sprinting = false;
      p.stamina = Math.min(1, p.stamina + PHYS.staminaRecover * dt);
    } else if (p.state === 'knees') {
      const f = Math.exp(-2.4 * dt);
      p.vx *= f; p.vz *= f;
      p.sprinting = false;
      p.stamina = Math.min(1, p.stamina + PHYS.staminaRecover * dt);
    } else if (p.state === 'skill' || p.state === 'roulette') {
      const f = Math.exp(-2.2 * dt);
      p.vx *= f; p.vz *= f;
      p.sprinting = false;
      p.stamina = Math.min(1, p.stamina + PHYS.staminaRecover * dt);
    } else if (p.state === 'stunned') {
      const f = Math.exp(-6 * dt);
      p.vx *= f; p.vz *= f;
      p.sprinting = false;
      p.stamina = Math.min(1, p.stamina + PHYS.staminaRecover * dt);
    } else {
      const canSprint = p.sprint && (p.sprinting ? p.stamina > PHYS.sprintMinStamina : p.stamina > PHYS.sprintStartStamina);
      const maxS = PHYS.playerMaxSpeed * p.speedMul * (canSprint ? PHYS.sprintMul : 1);
      let tvx = p.tvx, tvz = p.tvz;
      const tl = Math.hypot(tvx, tvz);
      if (tl > maxS) { tvx = (tvx / tl) * maxS; tvz = (tvz / tl) * maxS; }
      const dvx = tvx - p.vx, dvz = tvz - p.vz;
      const dl = Math.hypot(dvx, dvz);
      const maxDv = PHYS.playerAccel * dt;
      if (dl > maxDv) { p.vx += (dvx / dl) * maxDv; p.vz += (dvz / dl) * maxDv; }
      else { p.vx = tvx; p.vz = tvz; }
      const moving = Math.hypot(p.tvx, p.tvz) > 1;
      p.sprinting = canSprint && moving;
      if (p.sprinting) {
        const drain = PHYS.staminaDrain * (this.tactics[p.team] === 'press' ? 1.25 : 1);
        p.stamina = Math.max(0, p.stamina - drain * dt);
        if (p.stamina <= 0.15 && p.tiredT <= 0 && this.teams[p.team].human) {
          p.tiredT = 12;
          this.events.push({ type: 'commentary', text: pick(COMMENTARY.tired) });
        }
      } else {
        p.stamina = Math.min(1, p.stamina + PHYS.staminaRecover * dt);
      }
    }
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    const bx = PITCH.wallX - 0.6;
    const bz = PITCH.halfL - 0.15;
    if (p.x < -bx) { p.x = -bx; p.vx = Math.max(0, p.vx); }
    if (p.x > bx) { p.x = bx; p.vx = Math.min(0, p.vx); }
    if (p.z < -bz) { p.z = -bz; p.vz = Math.max(0, p.vz); }
    if (p.z > bz) { p.z = bz; p.vz = Math.min(0, p.vz); }
    const sp = Math.hypot(p.vx, p.vz);
    if (p.state !== 'slide' && sp > 0.6) p.targetYaw = Math.atan2(p.vx, p.vz);
    p.yaw = dampAngle(p.yaw, p.targetYaw, 12, dt);
  }

  separatePlayers() {
    const all = this.teams[0].players.concat(this.teams[1].players);
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i], c = all[j];
        let dx = c.x - a.x, dz = c.z - a.z;
        const d = Math.hypot(dx, dz);
        const min = 0.85;
        if (d < min && d > 0.0001) {
          const push = (min - d) * 0.5;
          dx /= d; dz /= d;
          a.x -= dx * push; a.z -= dz * push;
          c.x += dx * push; c.z += dz * push;
        }
      }
    }
  }

  // ---------- ball + possession ----------
  updateBall(dt) {
    const b = this.ball;
    if (this.carrier) {
      const p = this.carrier;
      const dirX = Math.sin(p.yaw), dirZ = Math.cos(p.yaw);
      const ahead = p.charging ? 0.65 : PHYS.dribbleAhead;
      const tx = p.x + dirX * ahead, tz = p.z + dirZ * ahead;
      const k = 10;
      b.vx = p.vx + (tx - b.x) * k;
      b.vz = p.vz + (tz - b.z) * k;
      b.vy = 0;
      b.y = PITCH.ballR;
      b.spin *= 0.85;
      const sp = Math.hypot(b.vx, b.vz);
      const maxSp = Math.max(9, Math.hypot(p.vx, p.vz) * 1.5 + 2);
      if (sp > maxSp) { b.vx *= maxSp / sp; b.vz *= maxSp / sp; }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const bx = PITCH.wallX - PITCH.wallT / 2 - PITCH.ballR;
      const bz = PITCH.wallZ - PITCH.wallT / 2 - PITCH.ballR;
      b.x = clamp(b.x, -bx, bx);
      b.z = clamp(b.z, -bz, bz);
      if (Math.hypot(b.x - p.x, b.z - p.z) > 2.0) this.carrier = null;
      // dribbled into the goal
      if (Math.abs(b.z) > PITCH.halfL + PITCH.ballR * 0.5 && Math.abs(b.x) < PITCH.goalW / 2 - 0.2 && b.y < PITCH.goalH) {
        b.inNet = true;
        b.goalSide = Math.sign(b.z);
        this.onGoal(b.goalSide);
      }
    } else {
      const ev = stepBall(b, dt);
      if (ev.post) {
        this.events.push({ type: 'post' });
        this.events.push({ type: 'commentary', text: pick(COMMENTARY.post) });
      }
      if (ev.bounce && Math.hypot(b.vx, b.vz) > 2) this.events.push({ type: 'bounce', power: Math.min(1, Math.abs(b.vy) / 8) });
      if (ev.wall && Math.hypot(b.vx, b.vz) > 3) this.events.push({ type: 'wall', power: Math.min(1, Math.hypot(b.vx, b.vz) / 20) });
      if (ev.goal) this.onGoal(ev.goal);
      else if (this.shotInFlight && !b.inNet && !ev.post && Math.abs(b.z) > PITCH.halfL + PITCH.ballR) {
        const missTeam = this.shotInFlight.team;
        this.shotInFlight = null;
        this.events.push({ type: 'miss', team: missTeam });
        this.events.push({ type: 'commentary', text: pick(COMMENTARY.miss) });
      }
    }
  }

  updatePossession(dt) {
    const b = this.ball;
    const speed = Math.hypot(b.vx, b.vy, b.vz);
    if (this.passTimer > 0) {
      this.passTimer -= dt;
      if (this.passTimer <= 0) this.passTarget = null;
    }
    for (const team of this.teams) {
      for (const p of team.players) {
        if (this.carrier === p) continue;
        const d = Math.hypot(p.x - b.x, p.z - b.z);
        if (p.idx === 0) {
          if (d <= 1.6 && this.gkSave(p, team, d)) continue;
        }
        if (d > 1.25 || b.y > 1.6) continue;
        if (p.state === 'slide') {
          if (!p.slideHit) {
            p.slideHit = true;
            this.winBall(p, team, 0.55);
          }
          continue;
        }
        if (this.carrier && this.carrier.team !== p.team) continue;
        if (b.y > 0.85 && speed > 6 && p.kickCd <= 0 && p.state !== 'kick' && p.state !== 'stunned' && p.state !== 'volley' && p.state !== 'skill' && p.state !== 'roulette' && p.state !== 'header') {
          this.header(p, team);
          return;
        }
        if (speed < 11.5) {
          if (this.carrier && this.carrier.team !== p.team) this.events.push({ type: 'tackle' });
          if (this.lastPass && this.lastPass.team !== p.team) this.lastPass = null;
          if (this.oneTwo && (this.oneTwo.team !== p.team || this.oneTwo.player === p)) this.oneTwo = null;
          this.shotInFlight = null;
          this.carrier = p;
          this.lastTouch = p;
          b.vx *= 0.35; b.vz *= 0.35; b.vy = 0; b.spin = 0;
          if (team.human && p.idx !== 0) { team.active = p.idx; team.switchLock = 0.5; }
        } else if (p.idx !== 0) {
          const nx = (b.x - p.x) / (d || 1), nz = (b.z - p.z) / (d || 1);
          const vn = b.vx * nx + b.vz * nz;
          if (vn < 0) {
            b.vx -= 1.5 * vn * nx;
            b.vz -= 1.5 * vn * nz;
            b.vx *= 0.55; b.vz *= 0.55;
            b.vy = Math.max(b.vy, 1.5);
            this.lastTouch = p;
            this.events.push({ type: 'bounce', power: 0.4 });
          }
        }
      }
    }
  }

  gkSave(gk, team, d) {
    const b = this.ball;
    const speed = Math.hypot(b.vx, b.vy, b.vz);
    const towardGoal = b.vz * -team.attackDir > 3;
    if (b.y > 0.7 && b.y < 2.7 && d < 1.45 && !this.carrier && speed < 26) {
      this.shotInFlight = null; this.lastPass = null; this.oneTwo = null;
      this.carrier = gk;
      this.lastTouch = gk;
      gk.gkHold = 0.55;
      b.vx = b.vz = b.vy = 0;
      this.crossTarget = null; this.crossTimer = 0;
      this.events.push({ type: 'save' });
      this.events.push({ type: 'commentary', text: pick(COMMENTARY.gkClaim) });
      return true;
    }
    if (!towardGoal) {
      if (speed < 9 && d < 1.0 && !this.carrier) {
        this.shotInFlight = null; this.lastPass = null; this.oneTwo = null;
        this.carrier = gk;
        this.lastTouch = gk;
        gk.gkHold = 0.55;
        b.vx = b.vz = b.vy = 0;
        return true;
      }
      return false;
    }
    if (speed >= 8 && d < this.diff.gkReach) {
      this.shotInFlight = null; this.lastPass = null; this.oneTwo = null;
      team.stats.saves++;
      this.events.push({ type: 'save' });
      this.events.push({ type: 'commentary', text: pick(COMMENTARY.save) });
      if (speed < 17 && this.rng() < 0.65) {
        this.carrier = gk;
        this.lastTouch = gk;
        gk.gkHold = 0.55;
        b.vx = b.vz = b.vy = 0;
      } else {
        const dir = team.attackDir;
        b.vz = dir * (7 + this.rng() * 6);
        b.vx = (b.x >= 0 ? 1 : -1) * (3 + this.rng() * 5) + (this.rng() - 0.5) * 4;
        b.vy = 2.5 + this.rng() * 2.5;
        b.spin = 0;
        b.inNet = false;
        this.lastTouch = gk;
        gk.state = 'dive'; gk.stateTime = 0; gk.diveDir = b.vx >= 0 ? 1 : -1;
      }
      return true;
    }
    return false;
  }

  onGoal(side) {
    const team = this.teams.find((t) => t.attackDir === side) || this.teams[0];
    team.score++;
    this.phase = 'goal';
    this.phaseTime = 0;
    this.concedingTeam = 1 - team.index;
    const scorer = this.lastTouch && this.lastTouch.team === team.index ? this.lastTouch : team.players[4];
    const lp = this.lastPass;
    const assist = lp && lp.team === team.index && lp.from && lp.from !== scorer && (lp.to === scorer || lp.cross) ? lp.from : null;
    if (assist) team.stats.assists++;
    this.goalScorer = scorer;
    this.goalSide = side;
    const styles = ['corner', 'slide', 'group', 'jump', 'fistpump', 'spin'];
    this.celebration = styles[Math.floor(this.rng() * styles.length)];
    this.carrier = null;
    this.ball.inNet = true;
    this.ball.goalSide = side;
    this.goalLog.push({ team: team.index, playerId: scorer.id, name: scorer.name, minute: Math.floor(this.time / 60) + 1, kind: this.lastShotKind || 'shot', assistId: assist ? assist.id : -1, assistName: assist ? assist.name : '' });
    this.lastShotKind = null;
    this.lastPass = null;
    this.oneTwo = null;
    this.shotInFlight = null;
    this.replay = this.replayBuf.slice(-110);
    this.events.push({ type: 'goal', team: team.index, scorer, side, assist });
    this.events.push({ type: 'commentary', text: pick(COMMENTARY.goal) + ' ' + scorer.name.toUpperCase() + '!' });
    for (const p of team.players) {
      p.state = 'celebrate'; p.stateTime = 0;
      p.charging = false; p.charge = 0;
    }
    for (const p of this.teams[1 - team.index].players) {
      p.state = 'idle'; p.stateTime = 0;
      p.tvx = 0; p.tvz = 0;
      p.charging = false; p.charge = 0;
    }
  }

  // called by the UI at half time
  startSecondHalf() {
    if (this.phase !== 'halftime') return;
    this.half = 2;
    for (const t of this.teams) t.attackDir *= -1;
    this.startKickoff(1);
  }

  possession() {
    const a = this.teams[0].stats.possession;
    const b = this.teams[1].stats.possession;
    if (a + b < 0.5) return [50, 50];
    const p = Math.round((a / (a + b)) * 100);
    return [p, 100 - p];
  }

  // ---------- network snapshots ----------
  getSnapshot() {
    const players = [];
    for (const t of this.teams) {
      for (const p of t.players) {
        players.push([+p.x.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(2), p.state, +p.animPhase.toFixed(2), +p.vx.toFixed(2), +p.vz.toFixed(2), p.charging ? +p.charge.toFixed(2) : 0, +p.stamina.toFixed(2)]);
      }
    }
    const b = this.ball;
    return {
      t: +this.time.toFixed(2),
      half: this.half,
      phase: this.phase,
      pt: +this.phaseTime.toFixed(2),
      score: [this.teams[0].score, this.teams[1].score],
      ball: [+b.x.toFixed(2), +b.y.toFixed(2), +b.z.toFixed(2), +b.vx.toFixed(2), +b.vy.toFixed(2), +b.vz.toFixed(2), +b.spin.toFixed(2), b.inNet ? 1 : 0],
      players,
      active: [this.teams[0].active, this.teams[1].active],
      partner: this.coop ? this.partnerIdx : -1,
      carrier: this.carrier ? this.carrier.id : -1,
      kickoffTeam: this.kickoffTeam,
      goalSide: this.goalSide,
      goalScorer: this.goalScorer ? this.goalScorer.id : -1,
      fk: this.freekick ? [this.freekick.team, +this.freekick.t.toFixed(2), +this.freekick.x.toFixed(2), +this.freekick.z.toFixed(2), this.freekick.taker ? this.freekick.taker.id : -1] : null,
      stats: this.teams.map((t) => ({ ...t.stats })),
    };
  }

  applySnapshot(s) {
    this.time = s.t;
    this.half = s.half;
    this.phase = s.phase;
    this.phaseTime = s.pt;
    this.teams[0].score = s.score[0];
    this.teams[1].score = s.score[1];
    const b = this.ball;
    b.x = s.ball[0]; b.y = s.ball[1]; b.z = s.ball[2];
    b.vx = s.ball[3]; b.vy = s.ball[4]; b.vz = s.ball[5]; b.spin = s.ball[6]; b.inNet = !!s.ball[7];
    let k = 0;
    for (const t of this.teams) {
      for (const p of t.players) {
        const a = s.players[k++];
        p.x = a[0]; p.z = a[1]; p.yaw = a[2]; p.state = a[3]; p.animPhase = a[4]; p.vx = a[5]; p.vz = a[6]; p.charge = a[7]; p.charging = a[7] > 0;
        p.stamina = a[8] ?? 1;
      }
      t.active = s.active[t.index];
      Object.assign(t.stats, s.stats[t.index]);
    }
    if (this.coop && s.partner >= 0) {
      this.partnerIdx = s.partner;
      if (this.coopGuest) this.teams[0].active = s.partner;
    }
    this.carrier = s.carrier >= 0 ? this.teams[s.carrier >= 5 ? 1 : 0].players[s.carrier % 5] : null;
    this.kickoffTeam = s.kickoffTeam;
    this.goalSide = s.goalSide;
    this.goalScorer = s.goalScorer >= 0 ? this.teams[s.goalScorer >= 5 ? 1 : 0].players[s.goalScorer % 5] : null;
    this.freekick = null;
    if (s.fk) {
      const taker = s.fk[4] >= 0 ? this.teams[s.fk[4] >= 5 ? 1 : 0].players[s.fk[4] % 5] : null;
      this.freekick = { team: s.fk[0], t: s.fk[1], x: s.fk[2], z: s.fk[3], taker };
    }
  }
}

// Pick the best player of a team from the goal log. Goals count more than assists.
export function starPlayer(goalLog, teamIndex = 0) {
  const map = new Map();
  for (const g of goalLog || []) {
    if (g.team !== teamIndex) continue;
    const scorer = map.get(g.name) || { name: g.name, goals: 0, assists: 0 };
    scorer.goals++;
    map.set(g.name, scorer);
    if (g.assistName && g.assistName !== g.name) {
      const helper = map.get(g.assistName) || { name: g.assistName, goals: 0, assists: 0 };
      helper.assists++;
      map.set(g.assistName, helper);
    }
  }
  let best = null;
  for (const p of map.values()) {
    const score = p.goals * 3 + p.assists * 2;
    if (!best || score > best.score || (score === best.score && p.goals > best.goals)) best = { ...p, score };
  }
  return best;
}
