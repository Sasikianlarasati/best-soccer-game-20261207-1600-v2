// Stadium Strikers: pitch, teams and match rules, all in one place.
// The whole match is drawn in a 1280x720 logical space; the canvas scales
// to fit the browser window.
export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside a margin so the scoreboard and crowd have room.
export const PITCH = { x: 60, y: 96, width: 1160, height: 528 };
export const GOAL = { width: 18, mouth: 150, depth: 26 };
export const BALL = { radius: 9, friction: 0.985, maxSpeed: 980 };
export const PLAYER = { radius: 17, walkSpeed: 250, sprintSpeed: 340, kickPower: 620, passPower: 430 };

export const MATCH_SECONDS = 120; // a two-minute match
export const STEP = 1 / 60;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#e8491d',
    trim: '#ffd166',
    shorts: '#7a1f0d',
    socks: '#e8491d',
    attackX: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Azure Sharks',
    short: 'SHK',
    shirt: '#1d6fe8',
    trim: '#aee6ff',
    shorts: '#0d2f7a',
    socks: '#1d6fe8',
    attackX: -1, // attacks the left-hand goal
  },
};

// Formation slots as fractions of the pitch, measured from each team's own goal.
// [goalkeeper, left back, right back, midfield, striker]
export const FORMATION = [
  { x: 0.05, y: 0.5, role: 'goalkeeper' },
  { x: 0.28, y: 0.24, role: 'defender' },
  { x: 0.28, y: 0.76, role: 'defender' },
  { x: 0.52, y: 0.5, role: 'midfielder' },
  { x: 0.72, y: 0.5, role: 'striker' },
];

export const PLAYER_NAMES = {
  home: ['Raka', 'Bima', 'Sinta', 'Dewi', 'Arka'],
  away: ['Nara', 'Tari', 'Gilang', 'Laras', 'Fajar'],
};

// Kickoff spots and the restart pause after a goal, in seconds.
export const KICKOFF = { afterGoalPause: 2.2, fullTimePause: 0.5 };
