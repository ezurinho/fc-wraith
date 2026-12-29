// WRAITH FC - game settings and data. All words are simple English.
import { CLUBS, LEAGUES } from './clubs.js';
export { CLUBS, LEAGUES };

export const VERSION = '1.12.0';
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

export const TACTICS = [
  { id: 'balanced', label: 'BALANCED', blurb: 'The default shape. Safe at the back, quick on the break.' },
  { id: 'press', label: 'HIGH PRESS', blurb: 'Your team mates chase the ball high up the pitch. Costs more stamina.' },
  { id: 'counter', label: 'COUNTER', blurb: 'Sit deep and break fast when you win the ball.' },
  { id: 'attack', label: 'ALL-OUT ATTACK', blurb: 'The mid pushes up with the striker. Leaves gaps at the back.' },
];
export const TACTIC_IDS = TACTICS.map((t) => t.id);
export function tacticById(id) {
  return TACTICS.find((t) => t.id === id) || TACTICS[0];
}

export const THEMES = [
  { id: 'night', label: 'NIGHT', blurb: 'Floodlights and a loud crowd.' },
  { id: 'dusk', label: 'DUSK', blurb: 'Sunset sky over the stands.' },
  { id: 'day', label: 'DAY', blurb: 'Clear blue sky and a bright pitch.' },
  { id: 'rain', label: 'RAIN', blurb: 'Wet pitch, grey sky and heavy drops.' },
  { id: 'snow', label: 'SNOW', blurb: 'Snowfall, a white pitch and cold air.' },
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
  finesse: ['Finesse! He bends it toward the corner!', 'Curled shot! The keeper can only watch!', 'What a curl! Picked his spot!', 'Finesse shot! Around the keeper!'],
  roulette: ['A full spin! The defender is dizzy!', 'Roulette! He turns and he is gone!', 'Spin move! What a turn!'],
  oneTwo: ['One-two! He gives it and goes!', 'Quick one-two! The return is on.', 'Give and go! He is on the move.', 'A neat one-two!'],
  replay: ['Let us see that again.', 'Watch this from another angle.', 'Here is the replay.'],
  intro: ['Welcome to WRAITH FC. The night is loud and the pitch is fast.', 'WRAITH FC is back. Five a side, full speed.', 'Good evening from the Wraith Arena.'],
  miss: ['Wide! He will want that one back.', 'Off target. The crowd groans.', 'Just past the post!'],
  throwOut: ['The keeper rolls it out quickly.', 'Fast throw from the keeper.', 'The keeper starts the attack.'],
  champions: ['The Champions Cup! The best clubs in the land.', 'Champions Cup night. The whole world is watching.', 'This is what every club dreams of.'],
  world: ['The World Cup! Nations collide on the pitch.', 'World Cup football. Pride on the line.', 'The whole world stops for this one.'],
};

export const TEAM_NAMES = ['HOME', 'AWAY'];
