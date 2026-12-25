// FC Wraith - game settings and data. All words are simple English.

export const VERSION = '1.0.0';

export const PITCH = {
  halfW: 22,
  halfL: 34,
  goalW: 6.4,
  goalH: 2.4,
  goalD: 2.2,
  boxD: 9,
  boxW: 22,
  sixD: 3.5,
  sixW: 12,
  circleR: 6,
  spotD: 7,
  wallX: 23.6,
  wallZ: 35.8,
  wallT: 0.25,
  wallH: 1.0,
  ballR: 0.18,
  postR: 0.09,
};

export const PHYS = {
  gravity: 20,
  bounce: 0.58,
  airDrag: 0.16,
  rollFriction: 0.55,
  magnus: 0.9,
  playerAccel: 40,
  playerMaxSpeed: 7.4,
  sprintMul: 1.16,
  ballMaxSpeed: 38,
  controlRadius: 1.05,
  dribbleAhead: 0.85,
};

export const ROLES = ['GK', 'DEF', 'DEF', 'MID', 'FWD'];
export const NUMBERS = [1, 4, 5, 8, 9];

// Formation slots in team space. The team attacks +Z in team space.
export const FORMATION = [
  { x: 0, z: -31.2 },
  { x: -7.5, z: -15 },
  { x: 7.5, z: -15 },
  { x: 0, z: -3 },
  { x: 0, z: 10 },
];

export const CLUBS = [
  {
    id: 'wraith',
    name: 'Wraith FC',
    short: 'WRAITH',
    city: 'Night City',
    crest: 'wraith',
    pattern: 'sash',
    colors: { primary: '#c8ff2e', secondary: '#0b1220', shorts: '#0b1220', socks: '#c8ff2e', accent: '#0b1220', gk: '#ff7a1a', gk2: '#1a0d02' },
    rating: { att: 88, mid: 85, def: 84 },
    players: ['Nox Vale', 'Kai Mercer', 'Rook Hale', 'Juno Pike', 'Zed Vanta'],
  },
  {
    id: 'harbor',
    name: 'Harbor United',
    short: 'HARBOR',
    city: 'Portside',
    crest: 'harbor',
    pattern: 'stripes',
    colors: { primary: '#ff3b4e', secondary: '#f6f1e7', shorts: '#f6f1e7', socks: '#ff3b4e', accent: '#f6f1e7', gk: '#2bd4c4', gk2: '#04211f' },
    rating: { att: 85, mid: 84, def: 82 },
    players: ['Milo Crane', 'Dax Rowen', 'Otis Bell', 'Remy Shore', 'Tate Marlow'],
  },
  {
    id: 'peak',
    name: 'North Peak',
    short: 'PEAK',
    city: 'Frostline',
    crest: 'peak',
    pattern: 'solid',
    colors: { primary: '#2f7bff', secondary: '#0a1a3c', shorts: '#0a1a3c', socks: '#2f7bff', accent: '#8fd0ff', gk: '#ffe14d', gk2: '#231c00' },
    rating: { att: 84, mid: 86, def: 85 },
    players: ['Ivo Frost', 'Sven Alder', 'Bram Kole', 'Lars Vint', 'Nils Berg'],
  },
  {
    id: 'solaris',
    name: 'Solaris',
    short: 'SOLARIS',
    city: 'Sunport',
    crest: 'solar',
    pattern: 'hoops',
    colors: { primary: '#ffb020', secondary: '#1a1206', shorts: '#1a1206', socks: '#ffb020', accent: '#fff3c4', gk: '#7b5cff', gk2: '#120a33' },
    rating: { att: 87, mid: 82, def: 80 },
    players: ['Rafa Sol', 'Diego Luz', 'Tomas Rey', 'Iker Mar', 'Leo Cielo'],
  },
  {
    id: 'violette',
    name: 'Violettes',
    short: 'VIOLETTE',
    city: 'Rue Haute',
    crest: 'violet',
    pattern: 'halves',
    colors: { primary: '#8b5cf6', secondary: '#f4f0ff', shorts: '#f4f0ff', socks: '#8b5cf6', accent: '#f4f0ff', gk: '#3ddc84', gk2: '#052012' },
    rating: { att: 83, mid: 85, def: 81 },
    players: ['Noel Clair', 'Marcel Rue', 'Hugo Lune', 'Theo Vin', 'Ari Fleur'],
  },
  {
    id: 'emerald',
    name: 'Emerald City',
    short: 'EMERALD',
    city: 'Greenfield',
    crest: 'emerald',
    pattern: 'stripes',
    colors: { primary: '#10b981', secondary: '#04231a', shorts: '#04231a', socks: '#10b981', accent: '#d9ffe9', gk: '#ff5fa2', gk2: '#2a0416' },
    rating: { att: 82, mid: 84, def: 86 },
    players: ['Finn Moss', 'Cole Ash', 'Rory Glen', 'Jude Fern', 'Mack Thorn'],
  },
];

export const DIFFICULTY = {
  rookie: {
    id: 'rookie', label: 'ROOKIE', blurb: 'Slow rivals. Big goal.',
    speed: 0.9, react: 0.55, passErr: 0.2, shotErr: 1.7, press: 0.55, gkReach: 1.35, gkSpeed: 4.4, decision: 0.6, tackleRate: 0.35,
  },
  pro: {
    id: 'pro', label: 'PRO', blurb: 'A fair match. Real pressure.',
    speed: 1.0, react: 0.3, passErr: 0.1, shotErr: 0.95, press: 0.85, gkReach: 1.7, gkSpeed: 5.6, decision: 0.34, tackleRate: 0.6,
  },
  legend: {
    id: 'legend', label: 'LEGEND', blurb: 'Fast, sharp, no mercy.',
    speed: 1.06, react: 0.16, passErr: 0.05, shotErr: 0.5, press: 1.0, gkReach: 2.0, gkSpeed: 6.6, decision: 0.2, tackleRate: 0.85,
  },
};

export const LENGTHS = [
  { id: '2', label: '2 MIN', seconds: 120 },
  { id: '4', label: '4 MIN', seconds: 240 },
  { id: '6', label: '6 MIN', seconds: 360 },
];

export const HUMAN = {
  shotErr: 0.55,
  passErr: 0.35,
  chargeTime: 0.85,
  tackleTime: 0.42,
  tackleSpeed: 11.5,
  tackleCooldown: 0.85,
  switchCooldown: 0.25,
};

export const COMMENTARY = {
  kickoff: ['We are off!', 'Kick off! Let us play.', 'The match starts now.'],
  goal: ['GOAL! What a strike!', 'It is in! The crowd goes wild!', 'Goal! That was clean.', 'What a finish!'],
  save: ['Big save by the keeper!', 'Denied! Great hands.', 'The keeper says no!'],
  post: ['Off the woodwork!', 'So close! It hits the frame!', 'The post saves them!'],
  tackle: ['Clean tackle!', 'Won the ball back!', 'Great challenge!'],
  halftime: ['That is the half.', 'Half time. Time to breathe.'],
  fulltime: ['Full time!', 'That is the final whistle.'],
  chance: ['Danger here!', 'They are in behind!', 'The goal is open!'],
  longshot: ['He tries his luck from range!', 'Shot from distance!'],
};

export const TEAM_NAMES = ['HOME', 'AWAY'];
