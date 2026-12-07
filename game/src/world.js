// The match itself: players, the ball, the clock, the score and the rules.
// No rendering here and no input: the world only moves, collides and scores.
import { BALL, FORMATION, GOAL, KICKOFF, MATCH_SECONDS, PITCH, PLAYER, PLAYER_NAMES, STEP, TEAMS } from './config.js';

export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_FULL_TIME = 4;
export const EVENT_KICK = 8;

export function makePlayer(team, slot, index) {
  return {
    team,
    index,
    name: PLAYER_NAMES[team.key][index],
    role: slot.role,
    home: { x: 0, y: 0 },
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    face: team.attackX,
    hasBall: false,
    kickCooldown: 0,
    noTake: 0,
    sprint: false,
  };
}

function placeTeam(team, players, mirror) {
  players.forEach((player, i) => {
    const slot = FORMATION[i];
    const fx = mirror ? 1 - slot.x : slot.x;
    player.home = {
      x: PITCH.x + fx * PITCH.width,
      y: PITCH.y + slot.y * PITCH.height,
    };
    player.x = player.home.x;
    player.y = player.home.y;
    player.vx = 0;
    player.vy = 0;
    player.face = team.attackX;
    player.hasBall = false;
  });
}

function kickoffPositions(world) {
  placeTeam(TEAMS.home, world.home, false);
  placeTeam(TEAMS.away, world.away, true);
  // The striker of the team kicking off stands over the ball at centre.
  const taker = world.kickoffTeam === 'home' ? world.home[4] : world.away[4];
  taker.x = PITCH.x + PITCH.width / 2 - 26 * (world.kickoffTeam === 'home' ? 1 : -1);
  taker.y = PITCH.y + PITCH.height / 2;
  world.ball.x = PITCH.x + PITCH.width / 2;
  world.ball.y = PITCH.y + PITCH.height / 2;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.owner = null;
}

export function makeWorld(seed = 1) {
  const home = FORMATION.map((slot, i) => makePlayer(TEAMS.home, slot, i));
  const away = FORMATION.map((slot, i) => makePlayer(TEAMS.away, slot, i));
  const world = {
    seed,
    home,
    away,
    ball: { x: 0, y: 0, vx: 0, vy: 0, owner: null, lastTouch: null },
    score: { home: 0, away: 0 },
    scorers: [],
    clock: MATCH_SECONDS,
    phase: 'kickoff', // kickoff | play | goal | fulltime
    phaseTime: 0,
    kickoffTeam: 'home',
    goalFlash: 0,
    lastEvent: '',
  };
  kickoffPositions(world);
  return world;
}

export function allPlayers(world) {
  return [...world.home, ...world.away];
}

export function teamGoalX(team) {
  // The goal a team defends: home defends the left goal, away the right.
  return team.key === 'home' ? PITCH.x : PITCH.x + PITCH.width;
}

export function teamAttackGoalX(team) {
  return team.key === 'home' ? PITCH.x + PITCH.width : PITCH.x;
}

export function goalMouth() {
  const cy = PITCH.y + PITCH.height / 2;
  return { top: cy - GOAL.mouth / 2, bottom: cy + GOAL.mouth / 2, cy };
}

function resetAfterGoal(world, scoringTeam) {
  world.goalFlash = 1;
  world.phase = 'goal';
  world.phaseTime = 0;
  world.kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
  world.lastEvent = scoringTeam === 'home' ? 'GOAL! Ember Foxes score!' : 'GOAL! Azure Sharks score!';
}

function inMouth(y) {
  const mouth = goalMouth();
  return y > mouth.top && y < mouth.bottom;
}

/** A goal if the ball crossed a goal line inside the mouth; returns the event or 0. */
function goalEvent(world) {
  const ball = world.ball;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;
  if (!inMouth(ball.y)) return 0;
  if (ball.x < left) {
    world.score.away += 1;
    world.scorers.push({ team: 'away', name: ball.lastTouch ? ball.lastTouch.name : 'Azure Sharks', minute: Math.max(1, Math.ceil((MATCH_SECONDS - world.clock) / 30)) });
    resetAfterGoal(world, 'away');
    return EVENT_GOAL_AWAY;
  }
  if (ball.x > right) {
    world.score.home += 1;
    world.scorers.push({ team: 'home', name: ball.lastTouch ? ball.lastTouch.name : 'Ember Foxes', minute: Math.max(1, Math.ceil((MATCH_SECONDS - world.clock) / 30)) });
    resetAfterGoal(world, 'home');
    return EVENT_GOAL_HOME;
  }
  return 0;
}

function moveBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    // Dribble: the ball stays a step ahead of its owner, in the facing direction.
    const owner = ball.owner;
    ball.x = owner.x + owner.face * 24;
    ball.y = owner.y;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    // A carrier shoved over the line still scores: the ball crossed it.
    return goalEvent(world);
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(BALL.friction, dt * 60);
  ball.vy *= Math.pow(BALL.friction, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // A fast ball (a shot) bounces off a player's body instead of passing
  // through them, so a keeper can save and a defender can block a shot.
  const speedNow = Math.hypot(ball.vx, ball.vy);
  if (speedNow >= 560) {
    for (const player of allPlayers(world)) {
      if (player === ball.lastTouch) continue; // the shooter never blocks their own shot
      const dx = ball.x - player.x;
      const dy = ball.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < PLAYER.radius + BALL.radius + 2 && dist > 0.01) {
        const nx = dx / dist;
        const ny = dy / dist;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot >= 0) continue; // the ball is already moving away from them
        ball.vx = (ball.vx - 2 * dot * nx) * 0.55;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.55;
        ball.x = player.x + nx * (PLAYER.radius + BALL.radius + 2);
        ball.y = player.y + ny * (PLAYER.radius + BALL.radius + 2);
        break;
      }
    }
  }
  // Top and bottom walls bounce; the goal lines only bounce outside the mouth.
  if (ball.y < PITCH.y + BALL.radius) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.7;
  }
  if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
    ball.y = PITCH.y + PITCH.height - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;
  if (ball.x < left + BALL.radius && !inMouth(ball.y)) {
    ball.x = left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x > right - BALL.radius && !inMouth(ball.y)) {
    ball.x = right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  // A goal is a ball crossing the line inside the mouth.
  return goalEvent(world);
}

function movePlayer(world, player, dt, move) {
  const speed = (move.sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * (player.hasBall ? 0.94 : 1);
  const tx = player.x + move.x * speed * dt;
  const ty = player.y + move.y * speed * dt;
  player.vx = (tx - player.x) / Math.max(dt, 0.0001);
  player.vy = (ty - player.y) / Math.max(dt, 0.0001);
  player.x = Math.min(PITCH.x + PITCH.width - PLAYER.radius, Math.max(PITCH.x + PLAYER.radius, tx));
  player.y = Math.min(PITCH.y + PITCH.height - PLAYER.radius, Math.max(PITCH.y + PLAYER.radius, ty));
  if (move.x !== 0) player.face = move.x > 0 ? 1 : -1;
  player.sprint = move.sprint;
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
  if (player.noTake > 0) player.noTake -= dt;
}

function tryTakeBall(world, player) {
  const ball = world.ball;
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (player.noTake > 0) return;
  if (ball.owner) {
    // Tackling: an opponent closing right onto the carrier knocks the ball
    // loose, so no one can dribble into the goalmouth and stall the match.
    if (ball.owner !== player && ball.owner.team !== player.team && dist < PLAYER.radius + BALL.radius + 6) {
      const owner = ball.owner;
      const push = Math.max(dist, 1);
      ball.vx = (dx / push) * 320;
      ball.vy = (dy / push) * 320 + (owner.index % 2 === 0 ? 90 : -90);
      ball.owner = null;
      owner.hasBall = false;
      owner.noTake = 0.6;
      return;
    }
    return;
  }
  const speed = Math.hypot(ball.vx, ball.vy);
  if (dist < PLAYER.radius + BALL.radius + 6 && speed < 560) {
    ball.owner = player;
    ball.lastTouch = player;
    player.hasBall = true;
  }
}

/** Kick the ball from `player` toward (tx, ty) with the given power. */
export function kickBall(world, player, tx, ty, power) {
  const ball = world.ball;
  if (!ball.owner || ball.owner !== player) return false;
  if (player.kickCooldown > 0) return false;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = Math.min(BALL.maxSpeed, power);
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.owner = null;
  ball.lastTouch = player;
  player.hasBall = false;
  player.kickCooldown = 0.25;
  // The kicker cannot retake their own kick at once: without this, a
  // stationary passer (a goalkeeper clearing) takes the ball straight back.
  player.noTake = 0.5;
  return true;
}

/** Pass to the teammate best placed ahead of `player` in the facing direction. */
export function passBall(world, player) {
  const mates = (player.team.key === 'home' ? world.home : world.away).filter((p) => p !== player);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const ahead = dx * player.face;
    const score = ahead * 2 - Math.abs(dy) * 0.8 - Math.hypot(dx, dy) * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return false;
  return kickBall(world, player, best.x, best.y, PLAYER.passPower);
}

function stepPlay(world, dt, controls) {
  let events = 0;
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    world.phase = 'fulltime';
    world.phaseTime = 0;
    world.lastEvent = world.score.home === world.score.away
      ? 'Full time — a draw!'
      : `Full time — ${world.score.home > world.score.away ? 'Ember Foxes win!' : 'Azure Sharks win!'}`;
    return EVENT_FULL_TIME;
  }
  // The controlled player moves by the human; everyone else by the AI.
  // Each control answer may also carry a shoot or pass action, applied once
  // everyone has moved and loose balls have been picked up.
  const actions = [];
  for (const player of allPlayers(world)) {
    const move = controls(player);
    actions.push([player, move]);
    movePlayer(world, player, dt, move);
  }
  for (const player of allPlayers(world)) tryTakeBall(world, player);
  for (const [player, move] of actions) {
    if (!player.hasBall) continue;
    if (move.shoot) kickBall(world, player, move.shoot.x, move.shoot.y, move.shoot.power ?? PLAYER.kickPower);
    else if (move.pass) passBall(world, player);
  }
  events |= moveBall(world, dt);
  // A loose ball rolling to a stop near a player is picked up next step.
  return events;
}

/**
 * Advance the world one fixed step. `controls(player)` returns {x, y, sprint}
 * for each player; the human's controlled player is decided by the caller.
 * Returns a bitmask of EVENT_* flags.
 */
export function stepWorld(world, dt, controls) {
  world.phaseTime += dt;
  if (world.goalFlash > 0) world.goalFlash = Math.max(0, world.goalFlash - dt * 0.5);
  if (world.phase === 'goal') {
    if (world.phaseTime >= KICKOFF.afterGoalPause) {
      kickoffPositions(world);
      world.phase = 'play';
      world.phaseTime = 0;
    }
    return 0;
  }
  if (world.phase === 'fulltime') return 0;
  if (world.phase === 'kickoff') {
    if (world.phaseTime >= 0.6) {
      world.phase = 'play';
      world.phaseTime = 0;
    }
    return 0;
  }
  return stepPlay(world, dt, controls);
}

export { STEP };
