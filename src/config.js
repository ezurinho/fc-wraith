// WRAITH FC - game settings and data. All words are simple English.

export const VERSION = '1.6.0';
export const GAME_NAME = 'WRAITH FC';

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
  staminaDrain: 0.17,
  staminaRecover: 0.12,
  sprintMinStamina: 0.04,
  sprintStartStamina: 0.22,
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
    league: 'night',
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
    league: 'night',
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
    league: 'night',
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
    league: 'night',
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
    league: 'night',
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
    league: 'night',
    name: 'Emerald City',
    short: 'EMERALD',
    city: 'Greenfield',
    crest: 'emerald',
    pattern: 'stripes',
    colors: { primary: '#10b981', secondary: '#04231a', shorts: '#04231a', socks: '#10b981', accent: '#d9ffe9', gk: '#ff5fa2', gk2: '#2a0416' },
    rating: { att: 82, mid: 84, def: 86 },
    players: ['Finn Moss', 'Cole Ash', 'Rory Glen', 'Jude Fern', 'Mack Thorn'],
  },
  {
    id: 'crown',
    league: 'dawn',
    name: 'Crown Athletic',
    short: 'CROWN',
    city: 'Kingsport',
    crest: 'crown',
    pattern: 'stripes',
    colors: { primary: '#ffd23f', secondary: '#1b1b2f', shorts: '#1b1b2f', socks: '#ffd23f', accent: '#1b1b2f', gk: '#ff4fd8', gk2: '#2a0524' },
    rating: { att: 86, mid: 83, def: 82 },
    players: ['Ace Kingsley', 'Rory Crown', 'Milo Reign', 'Jude Throne', 'Eli Monarch'],
  },
  {
    id: 'redstone',
    league: 'dawn',
    name: 'Redstone Rovers',
    short: 'REDSTONE',
    city: 'Ironvale',
    crest: 'redstone',
    pattern: 'sash',
    colors: { primary: '#e63946', secondary: '#f1e3d3', shorts: '#1d1d1d', socks: '#e63946', accent: '#f1e3d3', gk: '#4cc9f0', gk2: '#04202b' },
    rating: { att: 84, mid: 85, def: 83 },
    players: ['Bram Stone', 'Cole Redd', 'Finn Forge', 'Otis Iron', 'Dax Flint'],
  },
  {
    id: 'azure',
    league: 'dawn',
    name: 'Azure Waves',
    short: 'AZURE',
    city: 'Bayview',
    crest: 'azure',
    pattern: 'hoops',
    colors: { primary: '#00b4d8', secondary: '#03045e', shorts: '#03045e', socks: '#00b4d8', accent: '#caf0f8', gk: '#ffb703', gk2: '#2b1c00' },
    rating: { att: 85, mid: 86, def: 81 },
    players: ['Kai Reef', 'Noel Tide', 'Ari Cove', 'Sami Blue', 'Leo Wave'],
  },
  {
    id: 'goldcrest',
    league: 'dawn',
    name: 'Goldcrest City',
    short: 'GOLDCREST',
    city: 'Sunhill',
    crest: 'goldcrest',
    pattern: 'halves',
    colors: { primary: '#f4a261', secondary: '#264653', shorts: '#264653', socks: '#f4a261', accent: '#e9c46a', gk: '#2a9d8f', gk2: '#03201c' },
    rating: { att: 83, mid: 84, def: 84 },
    players: ['Hugo Hill', 'Theo Gold', 'Remy Sun', 'Nils Crest', 'Ivo Dawn'],
  },
  {
    id: 'storm',
    league: 'dawn',
    name: 'Storm Rovers',
    short: 'STORM',
    city: 'Thunder Bay',
    crest: 'storm',
    pattern: 'stripes',
    colors: { primary: '#6c7a89', secondary: '#e8eef5', shorts: '#1c2530', socks: '#6c7a89', accent: '#e8eef5', gk: '#c8ff2e', gk2: '#1a2400' },
    rating: { att: 82, mid: 83, def: 85 },
    players: ['Sven Gale', 'Lars Bolt', 'Bram Cloud', 'Nils Rain', 'Tate Thunder'],
  },
  {
    id: 'ivory',
    league: 'dawn',
    name: 'Ivory Park',
    short: 'IVORY',
    city: 'Old Town',
    crest: 'ivory',
    pattern: 'solid',
    colors: { primary: '#f5f0e6', secondary: '#141414', shorts: '#141414', socks: '#f5f0e6', accent: '#141414', gk: '#ff6b35', gk2: '#2a0d00' },
    rating: { att: 81, mid: 82, def: 87 },
    players: ['Milo Park', 'Otis Old', 'Jude Stone', 'Rory Arch', 'Finn Gate'],
  },
];

export const LEAGUES = [
  { id: 'night', name: 'NIGHT LEAGUE', blurb: 'The first six clubs. Fast and loud.' },
  { id: 'dawn', name: 'DAWN LEAGUE', blurb: 'Six new clubs. Same hunger.' },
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

export const THEMES = [
  { id: 'night', label: 'NIGHT', blurb: 'Floodlights and a loud crowd.' },
  { id: 'dusk', label: 'DUSK', blurb: 'Sunset sky over the stands.' },
  { id: 'day', label: 'DAY', blurb: 'Clear blue sky and a bright pitch.' },
  { id: 'rain', label: 'RAIN', blurb: 'Wet pitch, grey sky and heavy drops.' },
];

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
  skillTime: 0.34,
  skillSpeed: 9.8,
  skillCooldown: 1.1,
};

export const COMMENTARY = {
  kickoff: ['We are off!', 'Kick off! Let us play.', 'The match starts now.', 'Here we go!'],
  goal: ['GOAL! What a strike!', 'It is in! The crowd goes wild!', 'Goal! That was clean.', 'What a finish!', 'The net! He found the corner!'],
  save: ['Big save by the keeper!', 'Denied! Great hands.', 'The keeper says no!', 'What a stop!'],
  post: ['Off the woodwork!', 'So close! It hits the frame!', 'The post saves them!'],
  tackle: ['Clean tackle!', 'Won the ball back!', 'Great challenge!', 'Ball won!'],
  halftime: ['That is the half.', 'Half time. Time to breathe.', 'The whistle goes for half time.'],
  fulltime: ['Full time!', 'That is the final whistle.', 'It is all over!'],
  chance: ['Danger here!', 'They are in behind!', 'The goal is open!', 'Big chance!'],
  longshot: ['He tries his luck from range!', 'Shot from distance!'],
  through: ['Lovely through ball!', 'Played in behind the defence!', 'A pass into space!'],
  cross: ['Cross into the box!', 'The ball is swung in!', 'Dangerous cross!', 'Whipped into the middle!'],
  header: ['Header!', 'He rises to meet it!', 'Head on goal!', 'Up and over the defence!'],
  foul: ['Foul! The ref blows the whistle.', 'That is a foul. Free kick.', 'Late tackle! The whistle goes.', 'The ref saw that. Foul.'],
  freekick: ['Free kick. Good chance to cross it in.', 'Free kick for them. Everyone in the box.', 'Free kick. Take your time.'],
  gkClaim: ['The keeper claims it.', 'Safe hands from the keeper.', 'The keeper takes it out of the air.'],
  gkRush: ['The keeper comes out!', 'Keeper off his line!', 'The keeper is quick off his line.'],
  tired: ['He is out of breath.', 'Legs are heavy now.', 'He needs a breather.'],
  ticker: ['The crowd is loud tonight.', 'Both teams want this one.', 'End to end stuff.', 'The pace is high.', 'You can feel the tension.'],
  skill: ['Stepover! He is past his man!', 'What a feint!', 'Quick feet! The defender is lost!', 'A little skill and he is free!'],
  filtered: ['Filtered pass!', 'Split the defence!', 'Threaded through the gap!', 'What a ball!'],
  volley: ['What a volley!', 'First time! He hits it on the volley!', 'Volley! That is a strike!', 'Out of the air!'],
  roulette: ['A full spin! The defender is dizzy!', 'Roulette! He turns and he is gone!', 'Spin move! What a turn!'],
  replay: ['Let us see that again.', 'Watch this from another angle.', 'Here is the replay.'],
  intro: ['Welcome to WRAITH FC. The night is loud and the pitch is fast.', 'WRAITH FC is back. Five a side, full speed.', 'Good evening from the Wraith Arena.'],
};

export const TEAM_NAMES = ['HOME', 'AWAY'];
