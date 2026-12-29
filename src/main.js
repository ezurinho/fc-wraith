// WRAITH FC - main app. Ties the match, the 3D world, the HUD and the menus together.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { PITCH, CLUBS, DIFFICULTY, LENGTHS, VERSION, FORMATION, ROLES, tacticById } from './config.js';
import { clamp, damp, lerp, smoothstep, angleDiff, dampAngle } from './utils.js';
import { Match } from './match.js';
import { buildStadium } from './stadium.js';
import { buildPlayer, animatePlayer } from './player.js';
import { createBall, updateBallVisual, setBallSkin } from './ball.js';
import { createFx } from './fx.js';
import { GameAudio, MIX_DEFAULTS } from './audio.js';
import { QualityGuard, nextQuality, normalizeQuality } from './perf.js';
import { InputManager, GLYPHS, clearEdges, emptyState } from './input.js';
import { Hud, hintHtml } from './hud.js';
import { initMenu, renderSelect, renderCup, renderSeason, renderPractice, renderStats, renderUltimate, updateMenuChips, updatePadPill, showPause, hidePause, showResult, hideResult, renderDaily } from './menu.js';
import { initOnline, serializeEvent } from './net.js';
import { newCup, finishRound, playerOpponent, roundName } from './cup.js';
import { loadCareer, saveCareer, recordMatch, recordCupStart, scorersFromLog, volleyGoalsFromLog, recordTransfer, recordPenaltyWin, recordFreeKick, recordUt, recordPack, recordSbc, onlineRank } from './career.js';
import { loadProfile, saveProfile, addXp, matchXp, checkTrophies, setBall, levelInfo } from './achievements.js';
import { loadSeason, saveSeason, newSeason, finishSeasonRound, playerFixture, startNextSeason, seasonSign, seasonSell, seasonBoost, seasonTrain, seasonRenew, seasonPromote, seasonAcceptOffer, seasonRejectOffer, finishChampionsRound, championsOpponent, championsRoundName, DIVISIONS, buyUpgrade } from './season.js';
import { loadUltimate, saveUltimate, openPack, setSquadSlot, autoFill, sellCard, utBoost, recordUtMatch, getCard, squadCards, completeSbc, setChemStyle, evolveCard } from './ultimate.js';
import { NATIONS, loadWorld, saveWorld, newWorld, finishWorldRound, worldOpponent, worldRoundName } from './world.js';
import { loadDaily, saveDaily, dailyEvent } from './daily.js';

const $ = (id) => document.getElementById(id);

// ---------- renderer + scene ----------
const canvas = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(37, window.innerWidth / window.innerHeight, 0.4, 420);
camera.position.set(-46, 24, 0);
camera.lookAt(0, 1, 0);

const stadium = buildStadium(scene, renderer);
const fx = createFx(scene);
const ballObj = createBall();
scene.add(ballObj.group);
const goalFlashEl = $('goal-flash');

let composer = null;
let bloomPass = null;
let gradePass = null;
let useComposer = true;
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.3 }, uGrain: { value: 0.03 }, uSat: { value: 1.08 }, uCon: { value: 1.05 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uVig; uniform float uGrain; uniform float uSat; uniform float uCon; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSat);
      col = (col - 0.5) * uCon + 0.5;
      float v = smoothstep(0.92, 0.28, length(vUv - 0.5));
      col *= mix(1.0 - uVig, 1.0, v);
      col += (hash(vUv * vec2(1280.0, 720.0) + uTime) - 0.5) * uGrain;
      gl_FragColor = vec4(col, c.a);
    }`,
};
function setupComposer() {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.42, 0.55, 0.82);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  gradePass = new ShaderPass(GradeShader);
  composer.addPass(gradePass);
}
setupComposer();

// ---------- app state ----------
const audio = new GameAudio();
const input = new InputManager();
input.attach(window);
const hud = new Hud(input);

const store = (() => { try { return window.localStorage; } catch (e) { return null; } })();
const CUP_KEY = 'fcw_cup_v1';
function loadCup() {
  try {
    const raw = store && store.getItem(CUP_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (!c || typeof c.club !== 'number' || !Array.isArray(c.winners) || c.winners.length < 2) return null;
    return c;
  } catch (e) { return null; }
}
function saveCup() {
  try { if (store) store.setItem(CUP_KEY, JSON.stringify(app.cup)); } catch (e) { /* ignore */ }
}

const QUALITY_KEY = 'fcw_quality_v1';
const AUDIO_KEY = 'fcw_audio_v1';
function loadQuality() {
  try { return normalizeQuality(store && store.getItem(QUALITY_KEY)); } catch (e) { return 'auto'; }
}
function saveQuality() {
  try { if (store) store.setItem(QUALITY_KEY, app.quality); } catch (e) { /* ignore */ }
}
function loadVolumes() {
  try {
    const raw = store && store.getItem(AUDIO_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function saveVolumes() {
  try { if (store) store.setItem(AUDIO_KEY, JSON.stringify(audio.volumes)); } catch (e) { /* ignore */ }
}

const app = {
  state: 'menu',
  mode: 'solo',
  matchMode: 'solo',
  onlineRole: null,
  onlineConfig: null,
  paused: false,
  quality: loadQuality(),
  autoLow: false,
  qualityGuard: new QualityGuard(),
  modeLabelBase: '',
  showTacticLabel: false,
  selection: { home: 0, away: 1, difficulty: 'pro', length: '4', tactic: 'balanced', league: CLUBS[0].league, rivalLeague: CLUBS[1].league, theme: 'night', division: CLUBS[0].league, nation: Math.max(0, NATIONS.findIndex((n) => n.code === 'ARG')), worldConf: 'CONMEBOL', search: '' },
  match: null,
  localTeam: 0,
  pendingRoom: '',
  cup: loadCup(),
  season: loadSeason(store),
  career: loadCareer(store),
  profile: loadProfile(store),
  daily: loadDaily(store),
  ultimate: loadUltimate(store),
  world: loadWorld(store),
  cupTab: 'club',
  seasonTab: 'league',
  utSel: { slot: 4, reveal: null, sbc: null },
  cupOnline: false,
  statsTab: 'career',
  onlineNames: { host: 'HOST', guest: 'GUEST' },
  audio, input, hud,
};

let playerMeshes = [];
let refRp = null;
const REF_CLUB = { colors: { primary: '#facc15', secondary: '#111827', shorts: '#111827', socks: '#facc15', accent: '#111827', gk: '#facc15', gk2: '#111827' } };
let camPos = new THREE.Vector3(-46, 24, 0);
let camLook = new THREE.Vector3(0, 1, 0);
let shake = 0;
let menuTime = 0;
let lastCountdown = -1;
let overlayKind = '';
let lastHintKey = '';
let lastPadKey = '';
let pendingNetEvents = [];
let goalFlashT = 0;
let chantT = 6;
let replay = null;
const replayBall = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, inNet: false };
const replayBadge = $('replay-badge');
const aimMarker = new THREE.Mesh(
  new THREE.RingGeometry(0.15, 0.23, 28),
  new THREE.MeshBasicMaterial({ color: 0xc8ff2e, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, depthTest: false })
);
aimMarker.visible = false;
aimMarker.renderOrder = 5;
scene.add(aimMarker);

function disposeMesh(root) {
  root.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
}

function disposePlayerMesh(root) {
  root.traverse((o) => {
    if (o.isMesh && o.geometry) o.geometry.dispose();
  });
}

function buildPlayerMeshes(match) {
  for (const m of playerMeshes) {
    scene.remove(m);
    disposePlayerMesh(m);
  }
  playerMeshes = [];
  for (const t of match.teams) {
    for (const p of t.players) {
      const mesh = buildPlayer(t.club, p.idx, { seed: t.index * 3 + 1, number: p.number });
      scene.add(mesh);
      p.mesh = mesh;
      p.rp = { mesh, vx: 0, vz: 0, state: 'idle', stateTime: 0, animPhase: 0, stamina: 1, sprinting: false, lookYaw: 0, pose: null, spinCur: 0, diveDir: 1 };
      playerMeshes.push(mesh);
    }
  }
  const refMesh = buildPlayer(REF_CLUB, 1, { seed: 11, number: '' });
  scene.add(refMesh);
  refRp = { mesh: refMesh, vx: 0, vz: 0, state: 'idle', stateTime: 0, animPhase: 0, stamina: 1, sprinting: false, lookYaw: 0, pose: null, spinCur: 0, diveDir: 1, x: 0, z: 6, yaw: 0, targetYaw: 0 };
  playerMeshes.push(refMesh);
}

function updateRef(m, dt) {
  if (!refRp) return;
  const show = app.state === 'match' && app.matchMode !== 'penalty' && app.matchMode !== 'freekick';
  refRp.mesh.visible = show;
  if (!show) return;
  const b = m.ball;
  const tx = clamp(b.x * 0.5 - 2.4, -PITCH.halfW + 1.6, PITCH.halfW - 1.6);
  const tz = clamp(b.z * 0.7 - (b.z >= 0 ? 3.2 : -3.2), -PITCH.halfL + 2.2, PITCH.halfL - 2.2);
  const dx = tx - refRp.x, dz = tz - refRp.z;
  const d = Math.hypot(dx, dz);
  const speed = d > 0.35 ? Math.min(6.4, d * 2.6) : 0;
  const nx = d > 0.001 ? dx / d : 0, nz = d > 0.001 ? dz / d : 0;
  refRp.vx = nx * speed; refRp.vz = nz * speed;
  refRp.x += refRp.vx * dt; refRp.z += refRp.vz * dt;
  refRp.sprinting = speed > 5.4;
  const wantYaw = speed > 0.4 ? Math.atan2(nx, nz) : Math.atan2(b.x - refRp.x, b.z - refRp.z);
  refRp.yaw = dampAngle(refRp.yaw, wantYaw, 7, dt);
  refRp.targetYaw = refRp.yaw;
  refRp.state = speed > 0.4 ? 'run' : 'idle';
  refRp.stateTime += dt;
  refRp.lookYaw = 0;
  refRp.mesh.position.set(refRp.x, 0, refRp.z);
  refRp.mesh.rotation.y = refRp.yaw;
  animatePlayer(refRp, dt);
}

function makeMenuMatch() {
  const m = new Match({ home: app.selection.home, away: app.selection.away === -1 ? 1 : app.selection.away, difficulty: 'pro', seconds: 240, mode: 'ai', humanTeams: [false, false] });
  m.phase = 'menu';
  for (const t of m.teams) {
    for (const p of t.players) {
      const slot = FORMATION[p.idx];
      p.x = slot.x * 0.9;
      p.z = slot.z * t.attackDir * 0.9;
      p.yaw = t.attackDir > 0 ? 0 : Math.PI;
      p.targetYaw = p.yaw;
      p.state = 'idle';
    }
  }
  m.ball.x = 0; m.ball.z = 0; m.ball.y = PITCH.ballR;
  return m;
}

// ---------- input helpers ----------
function hasActivity(s) {
  if (!s) return false;
  return Math.hypot(s.moveX || 0, s.moveY || 0) > 0.12 || s.pass || s.shoot || s.shootHeld || s.tackle || s.through || s.skill || s.switch || s.sprint || s.pause;
}

function mergeStates(list) {
  for (const s of list) if (hasActivity(s)) return s;
  return list[0] || emptyState();
}

function localInput() {
  const pads = input.padStates;
  const states = [input.kb1];
  if (pads[0]) states.push(pads[0]);
  if (input.touch.active) states.push(input.touchState);
  return mergeStates(states);
}

function buildInputs() {
  const pads = input.padStates;
  if (app.matchMode === 'local') {
    const padCount = (pads[0] ? 1 : 0) + (pads[1] ? 1 : 0);
    const p1 = padCount >= 2 ? mergeStates([input.kb1, pads[0]]) : mergeStates([input.kb1]);
    const p2 = padCount >= 2 ? mergeStates([pads[1], input.kb2]) : mergeStates([pads[0], input.kb2]);
    return [p1, p2];
  }
  if (app.matchMode === 'online') {
    if (app.onlineRole === 'host') return [localInput(), app.net.guestInput];
    return [localInput(), null];
  }
  return [localInput(), null];
}

function clearInputEdges(list) {
  for (let i = 0; i < list.length; i++) {
    if (list[i]) list[i] = clearEdges(list[i]);
  }
  if (app.matchMode === 'online' && app.onlineRole === 'host') app.net.clearGuestEdges();
}

// ---------- match lifecycle ----------
function applyMatchVisuals(match) {
  buildPlayerMeshes(match);
  updateBallVisual(ballObj, match.ball, 0);
  for (const t of match.teams) for (const p of t.players) syncPlayerMesh(p, match, 0);
}

function syncPlayerMesh(p, match, dt) {
  const mesh = p.mesh;
  if (!mesh) return;
  mesh.position.set(p.x, 0, p.z);
  mesh.rotation.y = p.yaw;
  const parts = mesh.userData.parts;
  const team = match.teams[p.team];
  const isActive = team.human && p.idx === team.active && p.idx !== 0 && app.state === 'match';
  parts.ring.visible = isActive;
  parts.arrow.visible = isActive && app.matchMode !== 'penalty' && app.matchMode !== 'freekick';
  const b = match.ball;
  if (b) {
    const d = Math.hypot(b.x - p.x, b.z - p.z);
    p.lookYaw = d < 30 ? angleDiff(p.yaw, Math.atan2(b.x - p.x, b.z - p.z)) : 0;
  }
  if (isActive) {
    const col = p.team === 0 ? 0xc8ff2e : 0xff3b4e;
    parts.ring.material.color.setHex(col);
    parts.arrow.material.color.setHex(col);
    const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.08;
    parts.ring.scale.setScalar(pulse);
    parts.arrow.position.y = 2.3 + Math.sin(performance.now() * 0.004) * 0.08;
  }
  animatePlayer(p, dt);
}

function currentModeLabel(match = app.match) {
  const base = app.modeLabelBase || '';
  if (!match || !app.showTacticLabel) return base;
  return `${base} · ${tacticById(match.tactics[app.localTeam ?? 0]).label}`;
}

function refreshModeLabel() {
  if (!app.match) return;
  hud.modeText.textContent = currentModeLabel();
}

function enterMatch(match, opts) {
  app.match = match;
  app.matchMode = opts.matchMode;
  app.onlineRole = opts.onlineRole || null;
  app.localTeam = opts.localTeam ?? 0;
  app.cupOnline = !!opts.cupOnline;
  app.modeLabelBase = opts.modeLabel || '';
  app.showTacticLabel = !!opts.showTactic;
  app.state = 'match';
  app.paused = false;
  app.mode = opts.matchMode;
  app.qualityGuard.reset();
  lastCountdown = -1;
  overlayKind = '';
  pendingNetEvents = [];
  shake = 0;
  chantT = 6;
  fx.clear();
  if (app.onlinePeerTimer) { clearTimeout(app.onlinePeerTimer); app.onlinePeerTimer = null; }
  applyMatchVisuals(match);
  $('screen-menu').classList.add('hidden');
  $('screen-select').classList.add('hidden');
  $('screen-online').classList.add('hidden');
  $('screen-cup').classList.add('hidden');
  $('screen-season').classList.add('hidden');
  $('screen-practice').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-stats').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  hidePause();
  hideResult();
  replay = null;
  aimMarker.visible = false;
  if (replayBadge) replayBadge.classList.remove('show');
  hud.show();
  hud.setMatch(match, { modeLabel: currentModeLabel(match), p2Active: app.localTeam === 1 });
  audio.resume();
  audio.setMusic('match');
  audio.startCrowd();
  audio.setCrowd(0.3);
  const theme = opts.theme || app.selection.theme || 'night';
  stadium.setTheme(theme);
  if (theme === 'rain') audio.startRain(); else audio.stopRain();
  if (theme === 'snow') audio.startWind(); else audio.stopWind();
  updateHints(true);
  camPos.set(-42.5, 27.5, 0);
  camLook.set(0, 0.4, 0);
  if (match.mode === 'penalty') {
    const dir = match.teams[0].attackDir;
    camPos.set(0, 3.4, dir * (PITCH.halfL - PITCH.spotD) - dir * 7.5);
    camLook.set(0, 1.1, dir * PITCH.halfL);
  } else if (match.mode === 'freekick') {
    camPos.set(match.ball.x * 0.35, 3.0, match.ball.z - 6.5);
    camLook.set(0, 1.1, PITCH.halfL);
  }
}

app.startMatch = ({ mode }) => {
  const sel = app.selection;
  let away = sel.away;
  if (away === -1 || away === sel.home) {
    const pool = CLUBS.map((_, i) => i).filter((i) => i !== sel.home);
    away = pool[Math.floor(Math.random() * pool.length)];
  }
  const len = LENGTHS.find((l) => l.id === sel.length) || LENGTHS[1];
  const matchMode = mode === 'local' ? 'local' : 'solo';
  const humanTeams = matchMode === 'local' ? [true, true] : [true, false];
  const match = new Match({ home: sel.home, away, difficulty: sel.difficulty, seconds: len.seconds, mode: matchMode, humanTeams, tactic: sel.tactic });
  const diff = DIFFICULTY[sel.difficulty];
  enterMatch(match, {
    matchMode,
    localTeam: 0,
    modeLabel: matchMode === 'local' ? 'LOCAL 2P' : `1 PLAYER · ${diff.label}`,
    showTactic: matchMode !== 'local',
    theme: app.selection.theme,
  });
};

app.startOnlineMatch = (config, role) => {
  app.onlineConfig = config;
  app.onlineNames = { host: config.hostName || 'HOST', guest: config.guestName || 'GUEST' };
  const coop = !!config.coop;
  const match = new Match({ home: config.home, away: config.away, difficulty: config.difficulty || 'pro', seconds: config.seconds || 240, mode: 'online', humanTeams: coop ? [true, false] : [true, true], coop });
  if (coop && role === 'guest') match.coopGuest = true;
  const cupOn = !coop && !!(config.cup && app.cup && app.cup.alive && !app.cup.champion);
  const label = coop ? (role === 'host' ? 'ONLINE 2v2 CO-OP · HOST' : 'ONLINE 2v2 CO-OP · GUEST') : cupOn ? 'ONLINE CUP · ' + roundName(app.cup) : (role === 'host' ? 'ONLINE 1V1 · HOME' : 'ONLINE 1V1 · AWAY');
  enterMatch(match, {
    matchMode: 'online',
    onlineRole: role,
    localTeam: coop ? 0 : (role === 'host' ? 0 : 1),
    modeLabel: label,
    theme: config.theme || 'night',
    cupOnline: cupOn,
  });
};

app.startCupOnline = () => {
  if (!app.cup || !app.cup.alive || app.cup.champion) return;
  app.cupOnline = true;
  app.openOnline();
  app.onlineUI.startCupSearch();
};

app.onlineRematchStart = () => {
  if (!app.onlineConfig) return;
  hideResult();
  const coop = !!app.onlineConfig.coop;
  const match = new Match({ home: app.onlineConfig.home, away: app.onlineConfig.away, difficulty: app.onlineConfig.difficulty || 'pro', seconds: app.onlineConfig.seconds || 240, mode: 'online', humanTeams: coop ? [true, false] : [true, true], coop });
  if (coop && app.onlineRole === 'guest') match.coopGuest = true;
  enterMatch(match, {
    matchMode: 'online',
    onlineRole: app.onlineRole,
    localTeam: coop ? 0 : (app.onlineRole === 'host' ? 0 : 1),
    modeLabel: coop ? (app.onlineRole === 'host' ? 'ONLINE 2v2 CO-OP · HOST' : 'ONLINE 2v2 CO-OP · GUEST') : (app.onlineRole === 'host' ? 'ONLINE 1V1 · HOME' : 'ONLINE 1V1 · AWAY'),
    theme: app.onlineConfig.theme || 'night',
  });
};

app.onlinePeerLeft = () => {
  if (app.state !== 'match') return;
  if (app.onlinePeerTimer) return;
  if (!$('screen-result').classList.contains('hidden')) {
    hud.toast('Your friend left the room.', null, null, 2200);
    return;
  }
  hud.toast('Connection lost. Waiting for your friend…', null, null, 3000);
  app.onlinePeerTimer = setTimeout(() => {
    app.onlinePeerTimer = null;
    if (app.state !== 'match') return;
    app.paused = true;
    showResult(app, { kicker: 'ONLINE 1V1', title: 'OPPONENT LEFT', note: 'The other player closed the game.', rematchDisabled: true, hideChange: true });
  }, 3000);
};

app.onlinePeerBack = () => {
  if (app.onlinePeerTimer) {
    clearTimeout(app.onlinePeerTimer);
    app.onlinePeerTimer = null;
    hud.toast('Opponent is back!', null, null, 2200);
  }
};

app.onlineConnectionLost = () => {
  if (app.onlinePeerTimer) return;
  hud.toast('Connection lost. Reconnecting…', null, null, 3000);
};

function leaveMatchUi() {
  hud.hide();
  audio.stopCrowd();
  audio.stopRain();
  audio.stopWind();
  audio.setMusic('menu');
  stadium.setTheme('night');
}

app.openSelect = (mode) => {
  app.mode = mode;
  app.state = 'select';
  leaveMatchUi();
  $('screen-menu').classList.add('hidden');
  $('screen-online').classList.add('hidden');
  $('screen-cup').classList.add('hidden');
  $('screen-season').classList.add('hidden');
  $('screen-practice').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-stats').classList.add('hidden');
  $('screen-select').classList.remove('hidden');
  renderSelect(app, mode);
};

app.openPractice = () => {
  app.state = 'practice';
  leaveMatchUi();
  $('screen-menu').classList.add('hidden');
  $('screen-select').classList.add('hidden');
  $('screen-online').classList.add('hidden');
  $('screen-cup').classList.add('hidden');
  $('screen-season').classList.add('hidden');
  $('screen-stats').classList.add('hidden');
  $('screen-practice').classList.remove('hidden');
  renderPractice(app);
};

app.startPenaltyMatch = () => {
  const sel = app.selection;
  const away = sel.away === -1 || sel.away === sel.home ? (sel.home + 1) % CLUBS.length : sel.away;
  const len = LENGTHS.find((l) => l.id === sel.length) || LENGTHS[1];
  const match = new Match({ home: sel.home, away, difficulty: sel.difficulty, seconds: len.seconds, mode: 'penalty', humanTeams: [true, false] });
  enterMatch(match, {
    matchMode: 'penalty',
    localTeam: 0,
    modeLabel: `PENALTIES · ${DIFFICULTY[sel.difficulty].label}`,
    theme: sel.theme,
  });
};

app.startFreekickPractice = () => {
  const sel = app.selection;
  const away = sel.away === -1 || sel.away === sel.home ? (sel.home + 1) % CLUBS.length : sel.away;
  const len = LENGTHS.find((l) => l.id === sel.length) || LENGTHS[1];
  const match = new Match({ home: sel.home, away, difficulty: sel.difficulty, seconds: len.seconds, mode: 'freekick', humanTeams: [true, false] });
  enterMatch(match, {
    matchMode: 'freekick',
    localTeam: 0,
    modeLabel: `FREE KICK PRACTICE · ${DIFFICULTY[sel.difficulty].label}`,
    theme: sel.theme,
  });
};

app.openOnline = () => {
  app.state = 'online';
  leaveMatchUi();
  $('screen-menu').classList.add('hidden');
  $('screen-select').classList.add('hidden');
  $('screen-cup').classList.add('hidden');
  $('screen-season').classList.add('hidden');
  $('screen-practice').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-stats').classList.add('hidden');
  app.onlineUI.open();
};

app.openCup = () => {
  app.state = 'cup';
  leaveMatchUi();
  $('screen-menu').classList.add('hidden');
  $('screen-select').classList.add('hidden');
  $('screen-online').classList.add('hidden');
  $('screen-season').classList.add('hidden');
  $('screen-practice').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-stats').classList.add('hidden');
  $('screen-cup').classList.remove('hidden');
  renderCup(app);
};

app.openSeason = () => {
  app.state = 'season';
  leaveMatchUi();
  $('screen-menu').classList.add('hidden');
  $('screen-select').classList.add('hidden');
  $('screen-online').classList.add('hidden');
  $('screen-cup').classList.add('hidden');
  $('screen-practice').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-stats').classList.add('hidden');
  $('screen-season').classList.remove('hidden');
  renderSeason(app);
};

app.startNewSeason = (division) => {
  const div = division || (app.season && (app.season.nextDivision || app.season.division)) || CLUBS[app.selection.home].league;
  app.season = newSeason(app.selection.home, div);
  saveSeason(app.season, store);
  renderSeason(app);
};

app.abandonSeason = () => {
  app.season = null;
  saveSeason(null, store);
  renderSeason(app);
};

app.nextSeason = () => {
  if (!app.season) return;
  app.season = startNextSeason(app.season);
  saveSeason(app.season, store);
  renderSeason(app);
};

app.seasonSign = (offerId) => {
  if (!app.season) return;
  const next = seasonSign(app.season, offerId);
  if (!next) return;
  app.season = next;
  saveSeason(app.season, store);
  app.career = recordTransfer(app.career);
  saveCareer(app.career, store);
  app.checkTrophies();
  renderSeason(app);
};

app.seasonSell = (idx) => {
  if (!app.season) return;
  const next = seasonSell(app.season, idx);
  if (!next) return;
  app.season = next;
  saveSeason(app.season, store);
  app.career = recordTransfer(app.career);
  saveCareer(app.career, store);
  app.checkTrophies();
  renderSeason(app);
};

app.setSeasonTab = (tab) => {
  app.seasonTab = tab === 'club' ? 'club' : 'league';
  renderSeason(app);
};

app.seasonUpgrade = (id) => {
  if (!app.season) return false;
  const next = buyUpgrade(app.season, id);
  if (!next) return false;
  app.season = next;
  saveSeason(app.season, store);
  renderSeason(app);
  return true;
};

app.seasonTrain = (focus) => {
  if (!app.season) return false;
  const next = seasonTrain(app.season, focus);
  if (!next) return false;
  app.season = next;
  saveSeason(app.season, store);
  renderSeason(app);
  return true;
};

app.seasonRenew = (idx) => {
  if (!app.season) return false;
  const next = seasonRenew(app.season, idx);
  if (!next) return false;
  app.season = next;
  saveSeason(app.season, store);
  renderSeason(app);
  return true;
};

app.seasonPromote = (id) => {
  if (!app.season) return false;
  const next = seasonPromote(app.season, id);
  if (!next) return false;
  app.season = next;
  saveSeason(app.season, store);
  app.career = recordTransfer(app.career);
  saveCareer(app.career, store);
  app.checkTrophies();
  renderSeason(app);
  return true;
};

app.seasonAcceptOffer = (id) => {
  if (!app.season) return false;
  const next = seasonAcceptOffer(app.season, id);
  if (!next) return false;
  app.season = next;
  saveSeason(app.season, store);
  app.career = recordTransfer(app.career);
  saveCareer(app.career, store);
  app.checkTrophies();
  renderSeason(app);
  return true;
};

app.seasonRejectOffer = (id) => {
  if (!app.season) return false;
  const next = seasonRejectOffer(app.season, id);
  if (!next) return false;
  app.season = next;
  saveSeason(app.season, store);
  renderSeason(app);
  return true;
};

app.openUltimate = () => {
  app.state = 'ultimate';
  app.paused = false;
  hidePause();
  hideResult();
  hud.hide();
  audio.setMusic('menu');
  audio.stopCrowd();
  audio.stopRain();
  audio.stopWind();
  audio.setCrowd(0.15);
  stadium.setTheme('night');
  for (const id of ['screen-menu', 'screen-select', 'screen-online', 'screen-cup', 'screen-season', 'screen-practice', 'screen-stats']) $(id).classList.add('hidden');
  $('screen-ultimate').classList.remove('hidden');
  const m = makeMenuMatch();
  app.match = m;
  applyMatchVisuals(m);
  renderUltimate(app);
};

app.utOpenPack = (packId) => {
  const res = openPack(app.ultimate, packId, Math.random);
  if (!res) return false;
  app.ultimate = res.state;
  saveUltimate(app.ultimate, store);
  app.career = recordPack(app.career);
  saveCareer(app.career, store);
  app.dailyTick({ type: 'pack' });
  app.utSel.reveal = res.cards.map((c, i) => ({ card: c, fresh: res.fresh[i] }));
  renderUltimate(app);
  return true;
};

app.utPick = (cardId) => {
  const card = getCard(cardId);
  if (!card) return false;
  const cards = squadCards(app.ultimate);
  let slot = ROLES.indexOf(card.role);
  if (ROLES[app.utSel.slot] === card.role) slot = app.utSel.slot;
  else {
    const idxs = ROLES.map((r, i) => (r === card.role ? i : -1)).filter((i) => i >= 0);
    const better = idxs.find((i) => !cards[i] || cards[i].rating < card.rating);
    slot = better !== undefined ? better : idxs[0];
  }
  const next = setSquadSlot(app.ultimate, slot, cardId);
  if (!next) return false;
  app.ultimate = next;
  saveUltimate(app.ultimate, store);
  renderUltimate(app);
  return true;
};

app.utAuto = () => {
  app.ultimate = autoFill(app.ultimate);
  saveUltimate(app.ultimate, store);
  renderUltimate(app);
};

app.utSell = (cardId) => {
  const res = sellCard(app.ultimate, cardId);
  if (!res) return false;
  app.ultimate = res.state;
  saveUltimate(app.ultimate, store);
  renderUltimate(app);
  return true;
};

app.startUtMatch = () => {
  const st = app.ultimate;
  const gk = getCard(st.squad[0]);
  const home = gk ? gk.club : 0;
  let away = (home + 1 + Math.floor(Math.random() * (CLUBS.length - 1))) % CLUBS.length;
  if (away === home) away = (home + 1) % CLUBS.length;
  const len = LENGTHS.find((l) => l.id === app.selection.length) || LENGTHS[1];
  const match = new Match({ home, away, difficulty: app.selection.difficulty, seconds: len.seconds, mode: 'ut', humanTeams: [true, false], teamBoost: [utBoost(st), 0], tactic: app.selection.tactic });
  enterMatch(match, {
    matchMode: 'ut',
    localTeam: 0,
    modeLabel: 'ULTIMATE TEAM',
    showTactic: true,
    theme: app.selection.theme,
  });
};

app.startSeasonMatch = () => {
  const s = app.season;
  if (!s || s.done) return;
  const fx = playerFixture(s);
  if (!fx) return;
  const len = LENGTHS.find((l) => l.id === app.selection.length) || LENGTHS[1];
  const match = new Match({ home: s.club, away: fx.opp, difficulty: app.selection.difficulty, seconds: len.seconds, mode: 'season', humanTeams: [true, false], teamBoost: [seasonBoost(s), 0], tactic: app.selection.tactic });
  enterMatch(match, {
    matchMode: 'season',
    localTeam: 0,
    modeLabel: `SEASON · ROUND ${s.round + 1}/${s.fixtures.length}`,
    showTactic: true,
    theme: app.selection.theme,
  });
};

app.openStats = (tab) => {
  app.state = 'stats';
  app.statsTab = tab || 'career';
  leaveMatchUi();
  $('screen-menu').classList.add('hidden');
  $('screen-select').classList.add('hidden');
  $('screen-online').classList.add('hidden');
  $('screen-cup').classList.add('hidden');
  $('screen-season').classList.add('hidden');
  $('screen-practice').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-stats').classList.remove('hidden');
  renderStats(app);
};

app.startNewCup = () => {
  app.cup = newCup(app.selection.home);
  saveCup();
  app.career = recordCupStart(app.career);
  saveCareer(app.career, store);
  renderCup(app);
};

app.abandonCup = () => {
  app.cup = null;
  saveCup();
  renderCup(app);
};

app.startCupMatch = () => {
  const cup = app.cup;
  if (!cup || !cup.alive || cup.champion) return;
  const opp = playerOpponent(cup);
  const len = LENGTHS.find((l) => l.id === app.selection.length) || LENGTHS[1];
  const match = new Match({ home: cup.club, away: opp, difficulty: app.selection.difficulty, seconds: len.seconds, mode: 'cup', humanTeams: [true, false], tactic: app.selection.tactic });
  enterMatch(match, {
    matchMode: 'cup',
    localTeam: 0,
    modeLabel: `CUP · ${roundName(cup)}`,
    showTactic: true,
    theme: app.selection.theme,
  });
};

app.setCupTab = (tab) => {
  app.cupTab = tab === 'world' ? 'world' : 'club';
  renderCup(app);
};

app.startNewWorld = (nationIdx) => {
  const idx = Number.isInteger(nationIdx) && nationIdx >= 0 && nationIdx < NATIONS.length ? nationIdx : (Number.isInteger(app.selection.nation) ? app.selection.nation : 0);
  app.world = newWorld(idx);
  saveWorld(app.world, store);
  renderCup(app);
};

app.abandonWorld = () => {
  app.world = null;
  saveWorld(null, store);
  renderCup(app);
};

app.startWorldMatch = () => {
  const w = app.world;
  if (!w || !w.alive || w.champion) return;
  const opp = worldOpponent(w);
  const len = LENGTHS.find((l) => l.id === app.selection.length) || LENGTHS[1];
  const match = new Match({ home: w.nation, away: opp, difficulty: app.selection.difficulty, seconds: len.seconds, mode: 'world', humanTeams: [true, false], clubs: [NATIONS[w.nation], NATIONS[opp]], tactic: app.selection.tactic });
  enterMatch(match, {
    matchMode: 'world',
    localTeam: 0,
    modeLabel: `WORLD CUP · ${worldRoundName(w)}`,
    showTactic: true,
    theme: app.selection.theme,
  });
};

app.startChampionsMatch = () => {
  const s = app.season;
  if (!s || !s.champions || !s.champions.alive || s.champions.champion) return;
  const opp = championsOpponent(s.champions);
  const len = LENGTHS.find((l) => l.id === app.selection.length) || LENGTHS[1];
  const match = new Match({ home: s.club, away: opp, difficulty: app.selection.difficulty, seconds: len.seconds, mode: 'champions', humanTeams: [true, false], teamBoost: [seasonBoost(s), 0], tactic: app.selection.tactic });
  enterMatch(match, {
    matchMode: 'champions',
    localTeam: 0,
    modeLabel: `CHAMPIONS CUP · ${championsRoundName(s.champions)}`,
    showTactic: true,
    theme: app.selection.theme,
  });
};

app.utChemStyle = (id) => {
  const next = setChemStyle(app.ultimate, id);
  if (!next) return false;
  app.ultimate = next;
  saveUltimate(app.ultimate, store);
  renderUltimate(app);
  return true;
};

app.utEvolve = (cardId) => {
  const next = evolveCard(app.ultimate, cardId);
  if (!next) return false;
  app.ultimate = next;
  saveUltimate(app.ultimate, store);
  renderUltimate(app);
  return true;
};

app.utSbc = (id) => {
  const res = completeSbc(app.ultimate, id, Math.random);
  if (!res) return false;
  app.ultimate = res.state;
  saveUltimate(app.ultimate, store);
  app.career = recordSbc(app.career);
  saveCareer(app.career, store);
  app.utSel.reveal = res.cards.map((c, i) => ({ card: c, fresh: res.fresh[i] }));
  app.utSel.sbc = { id, coins: res.coins, pack: res.pack };
  renderUltimate(app);
  return true;
};

app.leaveOnline = () => {
  app.net.close();
  app.pendingRoom = '';
  app.goMenu();
};

app.goMenu = () => {
  app.state = 'menu';
  app.paused = false;
  if (app.onlinePeerTimer) { clearTimeout(app.onlinePeerTimer); app.onlinePeerTimer = null; }
  hidePause();
  hideResult();
  hud.hide();
  $('screen-select').classList.add('hidden');
  $('screen-online').classList.add('hidden');
  $('screen-cup').classList.add('hidden');
  $('screen-season').classList.add('hidden');
  $('screen-practice').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-stats').classList.add('hidden');
  $('screen-ultimate').classList.add('hidden');
  $('screen-menu').classList.remove('hidden');
  replay = null;
  aimMarker.visible = false;
  if (replayBadge) replayBadge.classList.remove('show');
  audio.setMusic('menu');
  audio.stopCrowd();
  audio.stopRain();
  audio.stopWind();
  audio.setCrowd(0.15);
  stadium.setTheme('night');
  // put the players back on the pitch for the menu background
  const m = makeMenuMatch();
  app.match = m;
  applyMatchVisuals(m);
  updateMenuChips(app);
};

app.pause = () => {
  if (app.state !== 'match' || app.paused) return;
  app.paused = true;
  showPause(app);
  audio.ui();
  if (app.matchMode === 'online') {
    $('btn-restart').classList.add('hidden');
  } else {
    $('btn-restart').classList.remove('hidden');
  }
};

app.resume = () => {
  if (app.state !== 'match') return;
  app.paused = false;
  hidePause();
};

app.restart = () => {
  hidePause();
  app.paused = false;
  if (app.matchMode === 'online') {
    if (app.cupOnline && app.cup) {
      app.cupOnline = false;
      app.net.close();
      app.openCup();
      return;
    }
    if (app.onlineRole === 'host') {
      app.net.send({ k: 'rematch' });
      app.onlineRematchStart();
    }
    return;
  }
  if (app.matchMode === 'cup') { app.startCupMatch(); return; }
  if (app.matchMode === 'world') { app.startWorldMatch(); return; }
  if (app.matchMode === 'champions') { app.startChampionsMatch(); return; }
  if (app.matchMode === 'ut') { app.openUltimate(); return; }
  if (app.matchMode === 'season') { app.startSeasonMatch(); return; }
  if (app.matchMode === 'penalty') { app.startPenaltyMatch(); return; }
  if (app.matchMode === 'freekick') { app.startFreekickPractice(); return; }
  app.startMatch({ mode: app.matchMode });
};

app.rematch = () => {
  if (app.matchMode === 'online' && app.cupOnline && app.cup) {
    hideResult();
    app.cupOnline = false;
    app.net.close();
    app.openCup();
    return;
  }
  if (app.matchMode === 'online' && app.onlineRole === 'guest') {
    app.net.send({ k: 'rematch-ask' });
    const btn = $('btn-rematch');
    if (btn) { btn.textContent = 'ASKED'; btn.disabled = true; }
    const note = $('result-note');
    if (note) note.textContent = 'Asked! Waiting for the host to start…';
    return;
  }
  hideResult();
  if (app.matchMode === 'online') {
    if (app.onlineRole === 'host') {
      app.net.send({ k: 'rematch' });
      app.onlineRematchStart();
    }
    return;
  }
  if (app.matchMode === 'cup') { app.openCup(); return; }
  if (app.matchMode === 'world') { app.cupTab = 'world'; app.openCup(); return; }
  if (app.matchMode === 'champions') { app.openSeason(); return; }
  if (app.matchMode === 'ut') { app.openUltimate(); return; }
  if (app.matchMode === 'season') { app.openSeason(); return; }
  if (app.matchMode === 'penalty') { app.startPenaltyMatch(); return; }
  if (app.matchMode === 'freekick') { app.startFreekickPractice(); return; }
  app.startMatch({ mode: app.matchMode });
};

app.changeTeams = () => {
  hideResult();
  if (app.matchMode === 'online' && app.cupOnline && app.cup) {
    app.cupOnline = false;
    app.net.close();
    app.openCup();
    return;
  }
  if (app.matchMode === 'cup') { app.openCup(); return; }
  if (app.matchMode === 'world') { app.cupTab = 'world'; app.openCup(); return; }
  if (app.matchMode === 'champions') { app.openSeason(); return; }
  if (app.matchMode === 'ut') { app.openUltimate(); return; }
  if (app.matchMode === 'season') { app.openSeason(); return; }
  if (app.matchMode === 'penalty' || app.matchMode === 'freekick') { app.openPractice(); return; }
  if (app.matchMode === 'online') {
    app.state = 'online';
    hud.hide();
    $('screen-online').classList.remove('hidden');
    if (app.onlineRole === 'host') app.onlineUI.renderHost();
    else app.onlineUI.renderGuest();
    return;
  }
  const mode = app.matchMode === 'local' ? 'local' : 'solo';
  app.openSelect(mode);
};

app.quitToMenu = () => {
  if (app.matchMode === 'online' && app.net) {
    app.net.send({ k: 'quit' });
    app.net.close();
  }
  app.goMenu();
};

app.dailyTick = (ev) => {
  const res = dailyEvent(app.daily, ev);
  if (!res.changed) return res;
  app.daily = res.daily;
  saveDaily(app.daily, store);
  if (res.done) {
    app.ultimate = { ...app.ultimate, coins: app.ultimate.coins + res.coins };
    saveUltimate(app.ultimate, store);
    const xpRes = addXp(app.profile, res.xp);
    app.profile = xpRes.profile;
    saveProfile(app.profile, store);
    app.checkTrophies();
    hud.toast(`DAILY DONE! +${res.coins} COINS · +${res.xp} XP`, null, null, 3400);
    audio.uiBig();
  }
  renderDaily(app);
  return res;
};

app.checkTrophies = () => {
  const res = checkTrophies(app.career, app.profile);
  app.profile = res.profile;
  saveProfile(app.profile, store);
  return res;
};

app.setBall = (id) => {
  const next = setBall(app.profile, id);
  if (next === app.profile) return false;
  app.profile = next;
  saveProfile(app.profile, store);
  setBallSkin(ballObj, app.profile.ball);
  return true;
};

app.previewTheme = (id) => {
  app.selection.theme = id;
  stadium.setTheme(id);
};

app.toggleSound = () => {
  audio.setMuted(!audio.muted);
  updateMenuChips(app);
  hud.muteBtn.classList.toggle('off', audio.muted);
};

app.toggleQuality = () => {
  app.quality = nextQuality(app.quality);
  app.autoLow = false;
  app.qualityGuard.reset();
  applyQuality();
  saveQuality();
  updateMenuChips(app);
};

app.setAudioVolume = (name, pct) => {
  const v = audio.setVolume(name, pct);
  saveVolumes();
  return v;
};

app.resetAudioVolumes = () => {
  const v = audio.setVolumes(MIX_DEFAULTS);
  saveVolumes();
  return v;
};

app.setMatchTactic = (id) => {
  const m = app.match;
  if (!m) return null;
  const next = m.setTactic(app.localTeam ?? 0, id);
  app.selection.tactic = next;
  refreshModeLabel();
  return next;
};

function applyQuality() {
  const high = app.quality === 'high' || (app.quality === 'auto' && !app.autoLow);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1));
  useComposer = high && !app.fast;
  const key = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (key) {
    const size = high ? 2048 : 1024;
    if (key.shadow.mapSize.x !== size) {
      key.shadow.mapSize.set(size, size);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    }
  }
  onResize();
}

// ---------- events from the match ----------
function findPlayer(id) {
  if (id == null || !app.match) return null;
  return app.match.teams[id >= 5 ? 1 : 0].players[id % 5];
}

function processEvents(events, remote = false) {
  const m = app.match;
  if (!m) return;
  for (const ev of events) {
    switch (ev.type) {
      case 'whistle': audio.whistle(ev.kind || 'short'); break;
      case 'kick': audio.kick(ev.power ?? 0.6); fx.puff(m.ball.x, 0.12, m.ball.z, 0xdfe8d0, 3, 0.8); break;
      case 'pass': audio.pass(); break;
      case 'oneTwo': audio.oneTwo(); break;
      case 'miss': audio.crowdAww(); break;
      case 'shot': audio.kick(ev.power ?? 0.8); fx.puff(m.ball.x, 0.12, m.ball.z, 0xffffff, 5, 1.2); shake = Math.max(shake, 0.1 + (ev.power || 0) * 0.12); break;
      case 'bounce': audio.bounce(ev.power ?? 0.4); break;
      case 'wall': audio.wall(ev.power ?? 0.4); break;
      case 'post': audio.post(); audio.crowdOoh(); shake = Math.max(shake, 0.32); break;
      case 'save': audio.save(); audio.crowdOoh(); break;
      case 'tackle': audio.tackle(); break;
      case 'slide': {
        audio.slide();
        const p = ev.player || findPlayer(ev.playerId);
        if (p) fx.puff(p.x, 0.06, p.z, 0x9fd08a, 4, 0.9);
        break;
      }
      case 'switch': audio.ui(); break;
      case 'cross': audio.kick(0.7); audio.crowdOoh(); fx.puff(m.ball.x, 0.12, m.ball.z, 0xffffff, 4, 1.0); break;
      case 'header': audio.kick(0.75); audio.crowdOoh(); break;
      case 'volley': audio.kick(0.9); audio.crowdOoh(); fx.puff(m.ball.x, 0.2, m.ball.z, 0xffffff, 6, 1.3); shake = Math.max(shake, 0.2); break;
      case 'skill': {
        audio.pass();
        const p = ev.player || findPlayer(ev.playerId);
        if (p) fx.puff(p.x, 0.08, p.z, 0xdfe8d0, 5, 1.0);
        break;
      }
      case 'foul': {
        audio.whistle('short');
        audio.crowdBoo();
        const ft = m.teams[ev.team];
        hud.bigMessage('FOUL!', `Free kick for ${ft ? ft.club.short : 'the other team'}`, 1100, 'var(--coral)');
        break;
      }
      case 'freekick': audio.pass(); break;
      case 'commentary': hud.commentary(ev.text); break;
      case 'pen-setup': {
        const pen = m.pen;
        if (pen) {
          hud.commentary(ev.turn === 0 ? 'Your kick. Aim with the stick and hold SHOOT.' : 'The rival steps up to the spot.');
          if (ev.turn === 0 && !pen.sudden) hud.bigMessage('YOUR KICK', `Kick ${Math.min(5, ev.round + 1)} of 5`, 1000, 'var(--lime)');
          else if (ev.turn === 0) hud.bigMessage('SUDDEN DEATH', 'Score and hope he misses.', 1000, 'var(--coral)');
        }
        break;
      }
      case 'pen-kick': audio.kick(0.85); break;
      case 'pen-result': {
        const sub = `${m.teams[0].club.short} ${ev.score[0]} - ${ev.score[1]} ${m.teams[1].club.short}`;
        if (ev.result === 'goal') { hud.bigMessage('GOAL!', sub, 1500, 'var(--lime)'); }
        else if (ev.result === 'save') { hud.bigMessage('SAVED!', sub, 1500, 'var(--coral)'); }
        else { hud.bigMessage('MISS!', sub, 1500, 'var(--coral)'); }
        break;
      }
      case 'pen-done': onPenDone(ev); break;
      case 'fk-setup': {
        if (ev.shot === 0) hud.commentary('Free kick practice. Aim over the wall and hold SHOOT.');
        break;
      }
      case 'fk-result': {
        const sub = `${ev.goals} goals from ${ev.shots} shots`;
        app.career = recordFreeKick(app.career, ev.result);
        saveCareer(app.career, store);
        const tr = app.checkTrophies();
        if (tr.unlocked.length) {
          const t = tr.unlocked[0];
          hud.toast('TROPHY! ' + t.name + ' · +' + t.xp + ' XP' + (t.reward ? ' · ' + t.reward.ball.toUpperCase() + ' BALL' : ''), null, null, 3200);
          audio.uiBig();
        }
        if (ev.result === 'goal') { hud.bigMessage('GOAL!', sub, 1300, 'var(--lime)'); }
        else if (ev.result === 'save') { hud.bigMessage('SAVED!', sub, 1300, 'var(--coral)'); }
        else { hud.bigMessage('MISS!', sub, 1300, 'var(--coral)'); }
        break;
      }
      case 'goal': onGoal(ev); break;
      case 'halftime': onHalftime(); break;
      case 'fulltime': onFulltime(); break;
    }
  }
}

function onGoal(ev) {
  const m = app.match;
  const team = m.teams[ev.team];
  const scorer = ev.scorer || findPlayer(ev.scorerId) || team.players[4];
  const assist = ev.assist || (ev.assistId != null && ev.assistId >= 0 ? findPlayer(ev.assistId) : null);
  const side = ev.side ?? m.goalSide;
  audio.goal();
  const party = [team.club.colors.primary, team.club.colors.secondary, '#c8ff2e', '#ffffff'];
  fx.confetti(0, 4.5, side * (PITCH.halfL - 2), party);
  fx.fireworks(0, 17, side * (PITCH.halfL + 5), party);
  stadium.ripple(side);
  if (app.matchMode !== 'penalty' && app.matchMode !== 'freekick') hud.goalBanner(team, scorer, Math.floor(m.time / 60) + 1, assist ? assist.name : '');
  shake = 0.7;
  goalFlashT = 0.5;
  overlayKind = 'goal';
  const guest = app.matchMode === 'online' && app.onlineRole === 'guest';
  if (!guest && m.replay && m.replay.length > 8 && app.matchMode !== 'penalty' && app.matchMode !== 'freekick') {
    replay = { frames: m.replay, t: 0, play: 0, delay: 1.5, active: false, side };
  }
}

function onPenDone(ev) {
  const win = ev.winner === 0;
  audio.setMusic('menu');
  let xpGain = 0;
  let xpRes = null;
  if (win) {
    audio.fulltimeCheer();
    fx.confetti(0, 5, 0, ['#c8ff2e', '#ffffff', '#ffd23f']);
    fx.fireworks(0, 18, 0, ['#c8ff2e', '#ffffff', '#ffd23f']);
    app.career = recordPenaltyWin(app.career);
    saveCareer(app.career, store);
    xpGain = 25;
    xpRes = addXp(app.profile, xpGain);
    app.profile = xpRes.profile;
  } else {
    audio.whistle('final');
  }
  const tr = app.checkTrophies();
  showResult(app, {
    kicker: 'PENALTIES',
    title: win ? 'YOU WIN!' : 'YOU LOSE!',
    note: `Penalties: ${ev.score[0]} - ${ev.score[1]}. ${win ? 'Great nerve from the spot!' : 'Better luck next time.'}`,
    primaryLabel: 'NEW SHOOTOUT',
    hideChange: true,
    hideStats: true,
    trophies: tr.unlocked,
    xpGain,
    level: tr.level,
    leveledUp: tr.leveledUp || !!(xpRes && xpRes.leveledUp),
  });
}

function onHalftime() {
  const m = app.match;
  overlayKind = 'halftime';
  const [h, a] = m.teams;
  const stats = hud.statsHtml(m);
  if (app.matchMode === 'online' && app.onlineRole === 'guest') {
    hud.showOverlay(`<div class="big-msg"><h2>HALF TIME</h2><p>${h.club.short} ${h.score} - ${a.score} ${a.club.short} · WAITING FOR HOST</p>${stats}</div>`);
  } else {
    hud.showOverlay(`<div class="big-msg"><h2>HALF TIME</h2><p>${h.club.short} ${h.score} - ${a.score} ${a.club.short}</p>${stats}<button class="btn-primary" id="btn-second-half" style="margin-top:16px;pointer-events:auto">START SECOND HALF</button></div>`);
    const btn = $('btn-second-half');
    if (btn) btn.addEventListener('click', () => {
      audio.uiBig();
      hud.clearOverlay();
      overlayKind = '';
      m.startSecondHalf();
    });
  }
}

function recordCareerForMatch(m, cupOutcome, titleWin = false) {
  const localTeam = app.localTeam ?? 0;
  const clubIdx = localTeam === 0 ? m.homeIdx : m.awayIdx;
  const oppIdx = localTeam === 0 ? m.awayIdx : m.homeIdx;
  const gf = m.teams[localTeam].score;
  const ga = m.teams[1 - localTeam].score;
  const scorers = scorersFromLog(m.goalLog, localTeam);
  const st = m.teams[localTeam].stats || {};
  const online = app.matchMode === 'online';
  const mode = app.cupOnline && app.cup ? 'cup' : app.matchMode;
  const info = {
    mode, clubIdx, oppIdx, gf, ga, scorers,
    clubObj: m.teams[localTeam].club, oppObj: m.teams[1 - localTeam].club,
    cup: cupOutcome === 'champion' ? 'champion' : null,
    title: !!titleWin,
    online,
    cupOnline: online && app.cupOnline,
    extra: {
      skills: st.skills || 0,
      through: st.through || 0,
      volleys: st.volleys || 0,
      volleyGoals: volleyGoalsFromLog(m.goalLog, localTeam),
      theme: stadium.getTheme(),
    },
    at: Date.now(),
  };
  app.career = recordMatch(app.career, info);
  saveCareer(app.career, store);
  app.dailyTick({ type: 'match', win: gf > ga, gf, ga, online, skills: st.skills || 0 });
  const xpGain = matchXp(info);
  const xpRes = addXp(app.profile, xpGain);
  app.profile = xpRes.profile;
  const tr = app.checkTrophies();
  updateMenuChips(app);
  return { xpGain, trophies: tr.unlocked, level: tr.level, leveledUp: tr.leveledUp || xpRes.leveledUp };
}

function postOnlineResult(m) {
  if (app.onlineRole !== 'host') return;
  if (app.onlineConfig && app.onlineConfig.coop) return;
  const [h, a] = m.teams;
  if (h.score === a.score) return;
  const names = app.onlineNames || { host: 'HOST', guest: 'GUEST' };
  const hw = h.score > a.score;
  const body = JSON.stringify({
    winner: hw ? names.host : names.guest,
    loser: hw ? names.guest : names.host,
    winnerClub: hw ? h.club.id : a.club.id,
    loserClub: hw ? a.club.id : h.club.id,
    score: Math.max(h.score, a.score) + '-' + Math.min(h.score, a.score),
  });
  fetch('/api/leaderboard', { method: 'POST', headers: { 'content-type': 'application/json' }, body }).catch(() => {});
}

function onFulltime() {
  const m = app.match;
  overlayKind = 'fulltime';
  hud.clearOverlay();
  audio.fulltimeCheer();
  audio.setMusic('menu');
  const [h, a] = m.teams;
  let title = 'FULL TIME';
  let note = '';
  let primaryLabel = 'REMATCH';
  let hideChange = false;
  let cupOutcome = null;
  let seasonTitle = false;
  let isCupOnline = false;
  if (app.matchMode === 'season' && app.season) {
    const scorers = scorersFromLog(m.goalLog, 0);
    const res = finishSeasonRound(app.season, h.score, a.score, Math.random, { scorers });
    app.season = res.season;
    saveSeason(app.season, store);
    hideChange = true;
    const growthNote = res.growth && res.growth.length
      ? res.growth.slice().sort((x, y) => y.delta - x.delta).slice(0, 2).map((g) => `${g.name} is now ${Math.round(g.rating)}`).join('. ') + '.'
      : '';
    const extraNote = (res.notes || []).join(' ');
    const divName = (DIVISIONS.find((d) => d.id === res.season.division) || { name: 'LEAGUE' }).name;
    if (res.season.done) {
      primaryLabel = 'VIEW TABLE';
      if (res.outcome === 'champion') {
        seasonTitle = true;
        title = 'CHAMPIONS!';
        const up = res.nextDivision !== res.season.division;
        note = up ? `You won the ${divName} with ${h.club.name} and go up to the Night League!` : `You won the ${divName} with ${h.club.name}!`;
        const party = ['#ffd23f', '#c8ff2e', '#ffffff', h.club.colors.primary];
        fx.confetti(0, 5, 0, party);
        fx.fireworks(0, 18, 0, party);
      } else if (res.outcome === 'relegated') {
        title = 'RELEGATED';
        note = 'You finished last in the Night League. Next season you play in the Dawn League.';
      } else {
        title = 'SEASON OVER';
        note = `You finished ${res.position + 1} of 6 in the ${divName}.`;
      }
      if (growthNote) note += ' ' + growthNote;
      if (extraNote) note += ' ' + extraNote;
    } else {
      title = `ROUND ${res.season.round} DONE`;
      const nextFx = playerFixture(res.season);
      const nextNote = nextFx ? `Next: ${CLUBS[nextFx.opp].name} at home.` : '';
      note = [growthNote, extraNote, nextNote].filter(Boolean).join(' ');
      primaryLabel = 'CONTINUE';
    }
  } else if (app.matchMode === 'ut') {
    const res = recordUtMatch(app.ultimate, h.score, a.score);
    app.ultimate = res.state;
    saveUltimate(app.ultimate, store);
    app.career = recordUt(app.career, h.score > a.score);
    saveCareer(app.career, store);
    title = res.win ? 'ULTIMATE WIN!' : h.score === a.score ? 'DRAW' : 'DEFEAT';
    note = `+${res.coins} coins. You now have ${app.ultimate.coins} coins.`;
    primaryLabel = 'BACK TO UT';
    hideChange = true;
  } else if (app.matchMode === 'cup' && app.cup) {
    const res = finishRound(app.cup, h.score, a.score);
    app.cup = res.cup;
    saveCup();
    cupOutcome = res.outcome;
    hideChange = true;
    primaryLabel = res.outcome === 'champion' ? 'LIFT THE CUP' : 'CONTINUE';
    if (res.outcome === 'champion') {
      title = 'CHAMPIONS!';
      note = `You won the Wraith Cup with ${h.club.name}!`;
      const party = ['#ffd23f', '#c8ff2e', '#ffffff', h.club.colors.primary];
      fx.confetti(0, 5, 0, party);
      fx.fireworks(0, 18, 0, party);
    } else if (res.outcome === 'win') {
      title = 'THROUGH!';
      note = `Next: ${roundName(app.cup)} vs ${CLUBS[playerOpponent(app.cup)].name}.`;
    } else if (res.outcome === 'pens-win') {
      title = 'THROUGH ON PENALTIES!';
      note = `Next: ${roundName(app.cup)} vs ${CLUBS[playerOpponent(app.cup)].name}.`;
    } else if (res.outcome === 'pens-lose') {
      title = 'OUT ON PENALTIES';
      note = `So close. Out in the ${res.roundName.toLowerCase()}.`;
    } else {
      title = 'KNOCKED OUT';
      note = `Out in the ${res.roundName.toLowerCase()}. Start a new cup and go again.`;
    }
  } else if (app.matchMode === 'world' && app.world) {
    const res = finishWorldRound(app.world, h.score, a.score);
    app.world = res.world;
    saveWorld(app.world, store);
    cupOutcome = res.outcome;
    hideChange = true;
    primaryLabel = res.outcome === 'champion' ? 'LIFT THE TROPHY' : 'CONTINUE';
    if (res.outcome === 'champion') {
      title = 'WORLD CHAMPIONS!';
      note = `You won the World Cup with ${NATIONS[app.world.nation].name}! The whole world saw it.`;
      const party = ['#ffd23f', '#c8ff2e', '#ffffff', h.club.colors.primary];
      fx.confetti(0, 5, 0, party);
      fx.fireworks(0, 18, 0, party);
    } else if (res.outcome === 'win') {
      title = 'THROUGH!';
      note = `Next: ${worldRoundName(app.world)} vs ${NATIONS[worldOpponent(app.world)].name}.`;
    } else if (res.outcome === 'pens-win') {
      title = 'THROUGH ON PENALTIES!';
      note = `Next: ${worldRoundName(app.world)} vs ${NATIONS[worldOpponent(app.world)].name}.`;
    } else if (res.outcome === 'pens-lose') {
      title = 'OUT ON PENALTIES';
      note = `So close. Out in the ${res.roundName.toLowerCase()}.`;
    } else {
      title = 'KNOCKED OUT';
      note = `Out in the ${res.roundName.toLowerCase()}. Start a new World Cup and go again.`;
    }
  } else if (app.matchMode === 'champions' && app.season && app.season.champions) {
    const res = finishChampionsRound(app.season, h.score, a.score);
    if (res) {
      app.season = res.season;
      saveSeason(app.season, store);
      cupOutcome = res.outcome;
      hideChange = true;
      primaryLabel = res.outcome === 'champion' ? 'LIFT THE TROPHY' : 'CONTINUE';
      if (res.outcome === 'champion') {
        title = 'CHAMPIONS CUP WINNERS!';
        note = `You won the Champions Cup with ${h.club.name}! +${res.reward} coins and board trust.`;
        const party = ['#ffd23f', '#c8ff2e', '#ffffff', h.club.colors.primary];
        fx.confetti(0, 5, 0, party);
        fx.fireworks(0, 18, 0, party);
      } else if (res.outcome === 'win') {
        title = 'THROUGH!';
        note = `Next: ${championsRoundName(app.season.champions)} vs ${CLUBS[championsOpponent(app.season.champions)].name}. +${res.reward} coins.`;
      } else if (res.outcome === 'pens-win') {
        title = 'THROUGH ON PENALTIES!';
        note = `Next: ${championsRoundName(app.season.champions)} vs ${CLUBS[championsOpponent(app.season.champions)].name}. +${res.reward} coins.`;
      } else if (res.outcome === 'pens-lose') {
        title = 'OUT ON PENALTIES';
        note = `So close. Out in the ${res.roundName.toLowerCase()} of the Champions Cup.`;
      } else {
        title = 'KNOCKED OUT';
        note = `Out in the ${res.roundName.toLowerCase()} of the Champions Cup.`;
      }
    }
  } else if (app.matchMode === 'online' && app.cupOnline && app.cup) {
    isCupOnline = true;
    postOnlineResult(m);
    const local = app.localTeam ?? 0;
    const myGoals = local === 0 ? h.score : a.score;
    const oppGoals = local === 0 ? a.score : h.score;
    const oppClub = local === 0 ? m.awayIdx : m.homeIdx;
    const cup = { ...app.cup, winners: app.cup.winners.slice() };
    cup.winners[1] = oppClub;
    const res = finishRound(cup, myGoals, oppGoals);
    app.cup = res.cup;
    saveCup();
    cupOutcome = res.outcome;
    hideChange = true;
    primaryLabel = res.outcome === 'champion' ? 'LIFT THE CUP' : 'CONTINUE';
    if (res.outcome === 'champion') {
      title = 'CHAMPIONS!';
      note = `You won the Wraith Cup online with ${h.club.name}!`;
      const party = ['#ffd23f', '#c8ff2e', '#ffffff', h.club.colors.primary];
      fx.confetti(0, 5, 0, party);
      fx.fireworks(0, 18, 0, party);
    } else if (res.outcome === 'win') {
      title = 'THROUGH!';
      note = `You beat a real player. Next: ${roundName(app.cup)} vs ${CLUBS[playerOpponent(app.cup)].name}.`;
    } else if (res.outcome === 'pens-win') {
      title = 'THROUGH ON PENALTIES!';
      note = `Next: ${roundName(app.cup)} vs ${CLUBS[playerOpponent(app.cup)].name}.`;
    } else if (res.outcome === 'pens-lose') {
      title = 'OUT ON PENALTIES';
      note = `So close. Out in the ${res.roundName.toLowerCase()}.`;
    } else {
      title = 'KNOCKED OUT';
      note = `Out in the ${res.roundName.toLowerCase()}. Start a new cup and go again.`;
    }
  } else if (app.matchMode === 'online') {
    if (app.onlineConfig && app.onlineConfig.coop) {
      note = h.score === a.score ? 'Draw game! You and your friend played as a team.' : h.score > a.score ? 'Team win! You and your friend played as a team.' : 'Team loss. Try again together!';
      if (app.onlineRole === 'host') note += ' Press REMATCH to play again.';
    } else if (app.onlineRole === 'host') {
      note = 'Press REMATCH to play again. Your friend can ask too.';
      postOnlineResult(m);
    } else note = 'Press REMATCH to ask for another game.';
  } else if (app.matchMode === 'local') {
    note = h.score === a.score ? 'Draw game!' : h.score > a.score ? 'Player 1 wins!' : 'Player 2 wins!';
  } else {
    note = h.score === a.score ? 'Draw game!' : h.score > a.score ? `${h.club.name} win!` : `${a.club.name} win!`;
  }
  const rec = recordCareerForMatch(m, cupOutcome, seasonTitle);
  if (app.matchMode === 'online' && !(app.onlineConfig && app.onlineConfig.coop)) {
    const rank = onlineRank(app.career.stats.onlineWins);
    note += ` Online rank: ${rank.name}${rank.next ? ` (${rank.toNext} win${rank.toNext === 1 ? '' : 's'} to ${rank.next})` : ' (top rank!)'}.`;
  }
  showResult(app, {
    kicker: app.matchMode === 'online' ? (isCupOnline ? 'ONLINE CUP' : (app.onlineConfig && app.onlineConfig.coop ? 'ONLINE 2v2 CO-OP' : 'ONLINE 1V1')) : app.matchMode === 'local' ? 'LOCAL 2P' : app.matchMode === 'cup' ? 'CUP RUN' : app.matchMode === 'world' ? 'WORLD CUP' : app.matchMode === 'champions' ? 'CHAMPIONS CUP' : app.matchMode === 'ut' ? 'ULTIMATE TEAM' : app.matchMode === 'season' ? 'CAREER MODE' : 'SOLO MATCH',
    title,
    note,
    primaryLabel,
    rematchDisabled: false,
    hideChange,
    trophies: rec.trophies,
    xpGain: rec.xpGain,
    level: rec.level,
    leveledUp: rec.leveledUp,
  });
}

// ---------- hints ----------
function updateHints(force = false) {
  const pads = input.connectedPads();
  const dev = input.lastDevice;
  const key = [app.matchMode, app.onlineRole, dev, pads.length, pads[0]?.padKind, pads[1]?.padKind].join('|');
  if (!force && key === lastHintKey) return;
  lastHintKey = key;
  if (document.body.classList.contains('touch-on')) { hud.setHints(''); return; }
  const padGlyphs = (i) => GLYPHS[pads[i]?.padKind === 'ps' ? 'ps' : 'xbox'];
  const padCls = (i) => `pad ${pads[i]?.padKind === 'ps' ? 'ps' : ''}`;
  if (app.matchMode === 'local') {
    const twoPads = pads.length >= 2;
    const p1 = twoPads && dev === 'gamepad' ? hintHtml(padGlyphs(0), 'P1', padCls(0)) : hintHtml(GLYPHS.keyboard, 'P1', 'p1');
    const p2keys = ['move', 'pass', 'shoot', 'through', 'slide', 'switch'];
    const p2 = pads.length >= 1 && !twoPads ? hintHtml(padGlyphs(0), 'P2', padCls(0), p2keys) : twoPads ? hintHtml(padGlyphs(1), 'P2', padCls(1), p2keys) : hintHtml(GLYPHS.keyboard2, 'P2', 'p2', p2keys);
    hud.setHints(p1 + p2);
    return;
  }
  if (app.matchMode === 'penalty' || app.matchMode === 'freekick') {
    const usePad = dev === 'gamepad' && pads.length;
    const g = usePad ? padGlyphs(0) : GLYPHS.keyboard;
    const cls = usePad ? padCls(0) : '';
    hud.setHints(hintHtml(g, '', cls, ['move', 'shoot']));
    return;
  }
  if (dev === 'gamepad' && pads.length) {
    hud.setHints(hintHtml(padGlyphs(0), '', padCls(0)));
  } else {
    hud.setHints(hintHtml(GLYPHS.keyboard, '', ''));
  }
}

// ---------- camera ----------
function setFov(target, dt) {
  if (Math.abs(camera.fov - target) > 0.01) {
    camera.fov = damp(camera.fov, target, 3, dt);
    camera.updateProjectionMatrix();
  }
}

function updateCamera(dt, now) {
  if (app.photo) {
    camPos.set(app.photo.pos[0], app.photo.pos[1], app.photo.pos[2]);
    camLook.set(app.photo.look[0], app.photo.look[1], app.photo.look[2]);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    return;
  }
  if (app.state !== 'match') {
    menuTime += dt;
    const a = menuTime * 0.07 + 0.6;
    const px = -12 + Math.cos(a) * 58;
    const pz = Math.sin(a) * 64;
    const py = 30 + Math.sin(menuTime * 0.21) * 4;
    camPos.x = damp(camPos.x, px, 1.2, dt);
    camPos.y = damp(camPos.y, py, 1.2, dt);
    camPos.z = damp(camPos.z, pz, 1.2, dt);
    camLook.x = damp(camLook.x, 3, 1.5, dt);
    camLook.y = damp(camLook.y, 1.5, 1.5, dt);
    camLook.z = damp(camLook.z, -7, 1.5, dt);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    setFov(37, dt);
    return;
  }
  const m = app.match;
  const b = m.ball;
  if (m.mode === 'penalty' || m.mode === 'freekick') {
    const dir = m.mode === 'penalty' ? (m.pen ? m.teams[m.pen.turn].attackDir : 1) : 1;
    const goalZ = dir * PITCH.halfL;
    const spotZ = m.mode === 'penalty' ? goalZ - dir * PITCH.spotD : b.z;
    const px = m.mode === 'penalty' ? 0 : b.x * 0.35;
    const py = m.mode === 'penalty' ? 3.4 : 3.0;
    const pz = spotZ - dir * (m.mode === 'penalty' ? 7.5 : 6.5);
    camPos.x = damp(camPos.x, px, 3, dt);
    camPos.y = damp(camPos.y, py, 3, dt);
    camPos.z = damp(camPos.z, pz, 3, dt);
    camLook.x = damp(camLook.x, 0, 4, dt);
    camLook.y = damp(camLook.y, 1.1, 4, dt);
    camLook.z = damp(camLook.z, goalZ, 4, dt);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    setFov(36, dt);
    return;
  }
  let targetFov = 37;
  if (replay && replay.active && m.phase === 'goal') {
    const bx = replayBall.x, bz = replayBall.z;
    const px = clamp(bx * 0.5 - 13, -30, 12);
    const py = 2.7;
    const pz = clamp(bz + 5.5, -PITCH.halfL + 2, PITCH.halfL - 2);
    camPos.x = damp(camPos.x, px, 3.4, dt);
    camPos.y = damp(camPos.y, py, 3.4, dt);
    camPos.z = damp(camPos.z, pz, 3.4, dt);
    camLook.x = damp(camLook.x, bx, 8, dt);
    camLook.y = damp(camLook.y, 0.85, 8, dt);
    camLook.z = damp(camLook.z, bz, 8, dt);
    targetFov = 33.5;
  } else if (m.phase === 'goal' && m.goalScorer) {
    const s = m.goalScorer;
    const a = m.phaseTime * 0.65 + 0.7;
    const zoom = clamp(m.phaseTime / 2.2, 0, 1);
    const rad = lerp(9.5, 6.2, zoom);
    const tx = clamp(s.x + Math.cos(a) * rad, -24.5, 24.5);
    const tz = clamp(s.z + Math.sin(a) * rad, -37, 37);
    camPos.x = damp(camPos.x, tx, 3.2, dt);
    camPos.y = damp(camPos.y, lerp(4.4, 2.7, zoom), 3.2, dt);
    camPos.z = damp(camPos.z, tz, 3.2, dt);
    camLook.x = damp(camLook.x, s.x, 6, dt);
    camLook.y = damp(camLook.y, 1.15, 6, dt);
    camLook.z = damp(camLook.z, s.z, 6, dt);
    targetFov = 33.5;
  } else {
    const targetZ = clamp(b.z * 0.86 + b.vz * 0.2, -PITCH.halfL + 5, PITCH.halfL - 5);
    const near = smoothstep(16, 31, Math.abs(b.z));
    let px = -42.5 + near * 4.5;
    let py = 27.5 - near * 3;
    let pz = targetZ;
    if (m.phase === 'kickoff') {
      const k = clamp(m.phaseTime / 2.3, 0, 1);
      const ease = 1 - Math.pow(1 - k, 3);
      px = lerp(-56, px, ease);
      py = lerp(42, py, ease);
      pz = lerp(0, pz, ease);
    }
    camPos.x = damp(camPos.x, px, 2.2, dt);
    camPos.y = damp(camPos.y, py, 2.2, dt);
    camPos.z = damp(camPos.z, pz, 3.2, dt);
    camLook.x = damp(camLook.x, b.x * 0.45, 4, dt);
    camLook.y = damp(camLook.y, 0.4, 4, dt);
    camLook.z = damp(camLook.z, targetZ + b.vz * 0.08, 4, dt);
    targetFov = 37 + near * 2.4;
  }
  setFov(targetFov, dt);
  camera.position.copy(camPos);
  if (shake > 0.001) {
    shake = Math.max(0, shake - dt * 1.6);
    camera.position.x += (Math.random() - 0.5) * shake * 0.8;
    camera.position.y += (Math.random() - 0.5) * shake * 0.8;
    camera.position.z += (Math.random() - 0.5) * shake * 0.8;
  }
  camera.lookAt(camLook);
}

// ---------- per-frame visuals ----------
function updateReplay(dt) {
  const m = app.match;
  if (!replay) return false;
  if (m.phase !== 'goal') { replay = null; return false; }
  const t = m.phaseTime - replay.delay;
  if (t < 0) return false;
  if (!replay.active) {
    replay.active = true;
    if (overlayKind === 'goal') { hud.clearOverlay(); overlayKind = ''; }
  }
  replay.t = t;
  replay.play = t * 0.9;
  const frames = replay.frames;
  const idx = Math.min(frames.length - 1, replay.play * 60);
  const i0 = Math.floor(idx), i1 = Math.min(frames.length - 1, i0 + 1);
  const f = idx - i0;
  const a = frames[i0], b = frames[i1];
  replayBall.x = lerp(a.b[0], b.b[0], f);
  replayBall.y = lerp(a.b[1], b.b[1], f);
  replayBall.z = lerp(a.b[2], b.b[2], f);
  replayBall.vx = (b.b[0] - a.b[0]) * 60;
  replayBall.vz = (b.b[2] - a.b[2]) * 60;
  updateBallVisual(ballObj, replayBall, dt);
  let k = 0;
  for (const t of m.teams) {
    for (const p of t.players) {
      const pa = a.p[k], pb = b.p[k]; k++;
      const rp = p.rp;
      if (!rp) continue;
      rp.x = lerp(pa[0], pb[0], f);
      rp.z = lerp(pa[1], pb[1], f);
      rp.yaw = pa[2] + angleDiff(pa[2], pb[2]) * f;
      rp.state = pa[3];
      rp.animPhase = lerp(pa[4], pb[4], f);
      rp.vx = lerp(pa[5], pb[5], f);
      rp.vz = lerp(pa[6], pb[6], f);
      rp.stateTime = lerp(pa[7] ?? 0, pb[7] ?? 0, f);
      rp.diveDir = pa[8] ?? 1;
      rp.mesh.position.set(rp.x, 0, rp.z);
      rp.mesh.rotation.y = rp.yaw;
      const parts = rp.mesh.userData.parts;
      parts.ring.visible = false;
      parts.arrow.visible = false;
      animatePlayer(rp, dt);
    }
  }
  if (replay.play * 60 >= frames.length - 1) {
    replay.active = false;
    replay = null;
  }
  return true;
}

function updateAimMarker(m) {
  if (!m || (m.mode !== 'penalty' && m.mode !== 'freekick')) { aimMarker.visible = false; return; }
  let ready = false, dir = 1;
  if (m.mode === 'penalty' && m.pen) {
    ready = m.pen.phase === 'ready' && m.pen.turn === 0;
    dir = m.teams[m.pen.turn].attackDir;
  } else if (m.mode === 'freekick' && m.fk) {
    ready = m.fk.phase === 'ready';
    dir = m.teams[0].attackDir;
  }
  if (!ready) { aimMarker.visible = false; return; }
  const inp = buildInputs()[0];
  const ix = inp ? (inp.moveX || 0) : 0;
  const iy = inp ? (inp.moveY || 0) : 0;
  const goalZ = dir * PITCH.halfL;
  const ax = clamp(ix, -1, 1) * (PITCH.goalW / 2 - 0.35);
  const ay = clamp(1.0 + iy * 0.6, 0.35, PITCH.goalH - 0.2);
  aimMarker.visible = true;
  aimMarker.position.set(ax, ay, goalZ - dir * 0.08);
  const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.12;
  aimMarker.scale.setScalar(pulse);
}

function updateVisuals(dt, now) {
  const m = app.match;
  if (!m) return;
  const replayOn = updateReplay(dt);
  if (!replayOn) {
    for (const t of m.teams) {
      for (const p of t.players) {
        syncPlayerMesh(p, m, dt);
        if (app.state === 'match') {
          p.dustT = (p.dustT || 0) - dt;
          const sp = Math.hypot(p.vx, p.vz);
          if (p.sprinting && sp > 8.2 && p.dustT <= 0) {
            p.dustT = 0.16;
            fx.puff(p.x - p.vx * 0.05, 0.04, p.z - p.vz * 0.05, 0x9fd08a, 1, 0.5);
          }
        }
      }
    }
    updateRef(m, dt);
    updateBallVisual(ballObj, m.ball, dt);
  }
  if (replayBadge) replayBadge.classList.toggle('show', !!(replay && replay.active));
  updateAimMarker(m);

  const halfEnd = m.half === 1 ? m.totalSeconds / 2 : m.totalSeconds;
  const left = Math.max(0, halfEnd - m.time);
  const mm = Math.floor(left / 60);
  const ss = Math.floor(left % 60);
  stadium.setScore(m.teams[0].score, m.teams[1].score, `${mm}:${ss < 10 ? '0' : ''}${ss}`, m.half);

  // crowd excitement
  const dGoal = Math.min(Math.abs(PITCH.halfL - m.ball.z), Math.abs(-PITCH.halfL - m.ball.z));
  let excite = 1 - clamp(dGoal / 28, 0, 1);
  if (m.phase === 'goal') excite = 1;
  if (m.phase === 'halftime' || m.phase === 'fulltime') excite = 0.35;
  stadium.setExcitement(excite * 0.9);
  audio.setCrowd(0.22 + excite * 0.55);

  // crowd chants and claps
  if (m.phase === 'play') {
    chantT -= dt;
    if (chantT <= 0) {
      chantT = 9 + Math.random() * 10;
      if (excite > 0.2) audio.chant(Math.random() < 0.55 ? 'clap' : 'hey');
    }
  }

  // kickoff countdown
  if (m.phase === 'kickoff') {
    const rem = 2.3 - m.phaseTime;
    const n = Math.max(1, Math.ceil(rem / 0.77));
    if (n !== lastCountdown) {
      lastCountdown = n;
      hud.countdown(n);
      audio.countdown(false);
      overlayKind = 'countdown';
    }
  } else if (m.phase === 'play' && lastCountdown !== 0) {
    lastCountdown = 0;
    hud.countdown(0);
    audio.countdown(true);
    overlayKind = 'countdown';
  }
  if (overlayKind === 'halftime' && m.phase !== 'halftime') {
    hud.clearOverlay();
    overlayKind = '';
  }
  if (overlayKind === 'goal' && m.phase !== 'goal') {
    overlayKind = '';
  }
  if (goalFlashT > 0) goalFlashT -= dt;
  if (goalFlashEl) goalFlashEl.style.opacity = goalFlashT > 0 ? String(Math.min(0.55, goalFlashT * 1.4)) : '0';
}

// ---------- main loop ----------
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  const onlineMatch = app.state === 'match' && app.matchMode === 'online';
  if (hidden && !onlineMatch) { last = now; return; }
  const rawDt = Math.min(0.25, Math.max(0.0001, (now - last) / 1000));
  const dt = Math.min(0.05, rawDt);
  last = now;
  input.poll();
  const padKey = input.connectedPads().map((p) => p.padKind).join(',') + '|' + input.padIds.size;
  if (padKey !== lastPadKey) {
    lastPadKey = padKey;
    updatePadPill(app);
  }

  // gamepad start button toggles pause
  for (const pad of input.padStates) {
    if (pad && pad.pause && app.state === 'match') {
      if (app.paused) app.resume(); else app.pause();
    }
  }

  if (app.state === 'match') {
    const m = app.match;
    const online = app.matchMode === 'online';
    const guest = online && app.onlineRole === 'guest';
    const frozen = app.paused && !online;
    if (!frozen) {
      if (guest) {
        const st = localInput();
        app.net.sendInput(st);
        const snap = app.net.sample(now);
        if (snap) m.applySnapshot(snap);
      } else {
        acc += dt;
        let steps = 0;
        let inputs = buildInputs();
        while (acc >= STEP && steps < 4) {
          m.step(STEP, inputs);
          processEvents(m.events);
          if (online && app.onlineRole === 'host') {
            for (const ev of m.events) pendingNetEvents.push(serializeEvent(ev));
          }
          if (steps === 0) {
            clearInputEdges(inputs);
            inputs = buildInputs();
          }
          acc -= STEP;
          steps++;
        }
        if (steps === 4) acc = 0;
        if (online && app.onlineRole === 'host' && now - app.net.lastStateSent > 50) {
          app.net.lastStateSent = now;
          app.net.sendState(m.getSnapshot(), pendingNetEvents);
          pendingNetEvents = [];
        }
      }
      updateVisuals(rawDt, now);
      hud.update(m, dt, app.localTeam);
      updateHints();
    }
    updateCamera(rawDt, now);
  } else {
    updateCamera(dt, now);
    // gentle idle animation on the menu pitch
    if (app.match) {
      for (const t of app.match.teams) for (const p of t.players) syncPlayerMesh(p, app.match, dt);
      updateBallVisual(ballObj, app.match.ball, dt);
      stadium.setExcitement(0.15);
    }
  }

  stadium.update(dt, now / 1000);
  fx.update(dt);
  audio.update(dt);

  if (app.state === 'match' && app.quality === 'auto' && !app.autoLow && !app.fast && !app.paused && document.visibilityState !== 'hidden') {
    if (app.qualityGuard.sample(rawDt * 1000) === 'drop') {
      app.autoLow = true;
      applyQuality();
      updateMenuChips(app);
      hud.toast('Low frame rate. Quality is now low.', 'KEEP HIGH', () => {
        app.quality = 'high';
        app.autoLow = false;
        app.qualityGuard.reset();
        applyQuality();
        saveQuality();
        updateMenuChips(app);
      }, 7000);
    }
  }

  if (gradePass) gradePass.uniforms.uTime.value = now / 1000;
  if (hidden) return;
  if (useComposer && composer) composer.render();
  else renderer.render(scene, camera);
}

// ---------- resize ----------
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  if (composer) composer.setSize(w, h);
}
window.addEventListener('resize', onResize);

// ---------- auto update check ----------
let updateShown = false;
async function checkVersion() {
  if (updateShown) return;
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data.version && data.version !== VERSION) {
      updateShown = true;
      hud.toast('New version ready', 'RELOAD', () => location.reload(), 600000);
    }
  } catch (e) { /* offline is fine */ }
}
setInterval(checkVersion, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });

// ---------- boot ----------
function boot() {
  setBallSkin(ballObj, app.profile.ball);
  initMenu(app);
  initOnline(app);
  app.net.on('events', (events) => {
    if (app.state === 'match' && app.matchMode === 'online' && app.onlineRole === 'guest') {
      if (app.net.snapB) app.match.applySnapshot(app.net.snapB);
      processEvents(events, true);
    }
  });
  updateMenuChips(app);
  updatePadPill(app);

  input.onGamepadChange = (pad, connected) => {
    updatePadPill(app);
    if (connected) {
      const kind = pad && /054c|dualsense|dualshock|playstation|sony/i.test(pad.id || '') ? 'PlayStation' : 'Xbox';
      hud.toast(`${kind} gamepad connected`, null, null, 2600);
      audio.ui();
    }
    lastHintKey = '';
    if (app.state === 'match') updateHints(true);
  };

  // touch detection
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (coarse || /[?&]touch=1/.test(location.search)) document.body.classList.add('touch-on');
  window.addEventListener('touchstart', () => {
    if (!document.body.classList.contains('touch-on')) {
      document.body.classList.add('touch-on');
      input.lastDevice = 'touch';
      updateHints(true);
    }
  }, { passive: true });

  // room link
  const params = new URLSearchParams(location.search);
  const room = params.get('room');
  if (room) app.pendingRoom = room.toUpperCase().slice(0, 4);

  const savedVols = loadVolumes();
  if (savedVols) audio.setVolumes(savedVols);
  app.autoLow = false;
  app.qualityGuard.reset();
  if (/[?&]low=1/.test(location.search)) app.quality = 'low';
  if (/[?&]fast=1/.test(location.search)) {
    app.quality = 'low';
    app.fast = true;
    renderer.shadowMap.enabled = false;
  }
  onResize();
  applyQuality();
  app.goMenu();
  audio.setMusic('menu');

  // first user gesture unlocks audio
  const unlock = () => {
    audio.resume();
    audio.setMusic(app.state === 'match' ? 'match' : 'menu');
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  if (room) {
    app.openOnline();
  }

  // debug + test hooks
  window.__fcw = {
    app, input, audio, hud, stadium,
    get match() { return app.match; },
    startMatch: (o) => app.startMatch(o),
    startOnlineMatch: (c, r) => app.startOnlineMatch(c, r),
    photo(pos, look) { app.photo = pos ? { pos, look } : null; },
    forceGoal(side) {
      const m = app.match;
      m.ball.z = side * (PITCH.halfL + 0.6);
      m.ball.x = 0.8;
      m.lastTouch = m.teams.find((t) => t.attackDir === side).players[4];
      m.onGoal(side);
      processEvents(m.events);
      if (app.matchMode === 'online' && app.onlineRole === 'host') {
        for (const ev of m.events) pendingNetEvents.push(serializeEvent(ev));
      }
    },
    simulate(seconds, inputs) {
      const m = app.match;
      const inp = inputs || buildInputs();
      const n = Math.round(seconds * 60);
      for (let i = 0; i < n; i++) {
        m.step(STEP, inp);
        processEvents(m.events);
        if (app.matchMode === 'online' && app.onlineRole === 'host') {
          for (const ev of m.events) pendingNetEvents.push(serializeEvent(ev));
        }
        if (i === 0) clearInputEdges(inp);
      }
      hud.update(m, 0, app.localTeam);
      return { phase: m.phase, score: m.teams.map((t) => t.score), time: m.time };
    },
    snapshot() {
      const m = app.match;
      return {
        state: app.state, mode: app.matchMode, role: app.onlineRole, paused: app.paused,
        phase: m.phase, half: m.half, time: m.time, score: m.teams.map((t) => t.score),
        ball: { x: m.ball.x, y: m.ball.y, z: m.ball.z, vx: m.ball.vx, vz: m.ball.vz },
        active: m.teams.map((t) => t.active),
        carrier: m.carrier ? m.carrier.id : -1,
        players: m.teams.map((t) => t.players.map((p) => ({ x: p.x, z: p.z, state: p.state, stamina: +p.stamina.toFixed(2), sprinting: !!p.sprinting }))),
        freekick: m.freekick ? { team: m.freekick.team, t: +m.freekick.t.toFixed(2) } : null,
        crossTarget: m.crossTarget ? { x: m.crossTarget.x, z: m.crossTarget.z, team: m.crossTarget.team } : null,
        theme: stadium.getTheme(),
        celebration: m.celebration || '',
        pen: m.pen ? { turn: m.pen.turn, phase: m.pen.phase, score: m.pen.score.slice(), kicks: m.pen.kicks.map((k) => k.slice()), done: m.pen.done, winner: m.pen.winner, result: m.pen.result } : null,
        fk: m.fk ? { goals: m.fk.goals, shots: m.fk.shots, phase: m.fk.phase, result: m.fk.result } : null,
        stats: m.teams.map((t) => ({ ...t.stats })),
      };
    },
    get cup() { return app.cup; },
    get career() { return app.career; },
    get season() { return app.season; },
    get ultimate() { return app.ultimate; },
    get world() { return app.world; },
    get replay() { return replay ? { active: replay.active, t: replay.t, frames: replay.frames.length } : null; },
    get referee() { return refRp ? { x: refRp.x, z: refRp.z, state: refRp.state } : null; },
    openUltimate: () => app.openUltimate(),
    utOpenPack: (id) => app.utOpenPack(id),
    utPick: (id) => app.utPick(id),
    utAuto: () => app.utAuto(),
    utSell: (id) => app.utSell(id),
    utChemStyle: (id) => app.utChemStyle(id),
    utSbc: (id) => app.utSbc(id),
    utEvolve: (id) => app.utEvolve(id),
    dailyTick: (ev) => app.dailyTick(ev),
    startUtMatch: () => app.startUtMatch(),
    setCupTab: (t) => app.setCupTab(t),
    startNewWorld: (i) => app.startNewWorld(i),
    abandonWorld: () => app.abandonWorld(),
    startWorldMatch: () => app.startWorldMatch(),
    startChampionsMatch: () => app.startChampionsMatch(),
    setSeasonTab: (t) => app.setSeasonTab(t),
    seasonTrain: (f) => app.seasonTrain(f),
    seasonUpgrade: (id) => app.seasonUpgrade(id),
    seasonRenew: (i) => app.seasonRenew(i),
    seasonPromote: (id) => app.seasonPromote(id),
    seasonAcceptOffer: (id) => app.seasonAcceptOffer(id),
    seasonRejectOffer: (id) => app.seasonRejectOffer(id),
    openCup: () => app.openCup(),
    openStats: (tab) => app.openStats(tab),
    get profile() { return app.profile; },
    get daily() { return app.daily; },
    get ballSkin() { return ballObj.skin; },
    get cupOnline() { return app.cupOnline; },
    setBall: (id) => app.setBall(id),
    checkTrophies: () => app.checkTrophies(),
    startCupOnline: () => app.startCupOnline(),
    startNewCup: () => app.startNewCup(),
    startCupMatch: () => app.startCupMatch(),
    abandonCup: () => app.abandonCup(),
    openPractice: () => app.openPractice(),
    startPenaltyMatch: () => app.startPenaltyMatch(),
    startFreekickPractice: () => app.startFreekickPractice(),
    openSeason: () => app.openSeason(),
    seasonSign: (id) => app.seasonSign(id),
    seasonSell: (i) => app.seasonSell(i),
    startNewSeason: (div) => app.startNewSeason(div),
    startSeasonMatch: () => app.startSeasonMatch(),
    nextSeason: () => app.nextSeason(),
    abandonSeason: () => app.abandonSeason(),
    setTheme: (id) => { app.selection.theme = id; stadium.setTheme(id); },
    get theme() { return stadium.getTheme(); },
  };
  window.__fcwReady = true;

  requestAnimationFrame((t) => {
    last = t;
    frame(t);
    setTimeout(() => $('boot').classList.add('done'), 250);
  });
}

boot();
