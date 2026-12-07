// The computer players: teammates hold a shifted formation and support the
// ball carrier, opponents chase the ball and mark, and each goalkeeper guards
// its line and dives at a close ball. The same module steers the autopilot
// that plays the screenshot scenes, so those frames show real play.
import { PITCH } from './config.js';
import { allPlayers, goalMouth as mouthOf, teamAttackGoalX, teamGoalX } from './world.js';
import { makeRandom } from './random.js';

function toward(player, x, y, sprint = false) {
  const dx = x - player.x;
  const dy = y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return { x: 0, y: 0, sprint: false };
  return { x: dx / dist, y: dy / dist, sprint };
}

function nearestOpponent(world, player) {
  const foes = player.team.key === 'home' ? world.away : world.home;
  let best = foes[0];
  let bestDist = Infinity;
  for (const foe of foes) {
    const d = Math.hypot(foe.x - player.x, foe.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      best = foe;
    }
  }
  return { foe: best, dist: bestDist };
}

function keeperMove(world, player) {
  const goalX = teamGoalX(player.team);
  const ball = world.ball;
  const mouth = mouthOf();
  const guardX = goalX + (player.team.key === 'home' ? 26 : -26);
  let targetY = PITCH.y + PITCH.height / 2 + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.35;
  let targetX = guardX;
  const distToBall = Math.hypot(ball.x - player.x, ball.y - player.y);
  if (ball.owner === null && distToBall < 190 && Math.abs(ball.x - goalX) < 260) {
    // Dive out at a loose ball rolling toward the goal.
    targetX = ball.x;
    targetY = ball.y;
    return toward(player, targetX, targetY, true);
  }
  if (ball.owner && ball.owner.team !== player.team && distToBall < 150) {
    targetX = ball.x;
    targetY = ball.y;
    return toward(player, targetX, targetY, true);
  }
  targetY = Math.min(mouth.bottom - 10, Math.max(mouth.top + 10, targetY));
  return toward(player, targetX, targetY);
}

function fielderMove(world, player, random) {
  const ball = world.ball;
  const attackX = teamAttackGoalX(player.team);
  const myTeamHasBall = ball.owner && ball.owner.team === player.team;
  const iHaveBall = ball.owner === player;

  if (iHaveBall) {
    // Dribble up the pitch, veering away from the nearest opponent.
    const { foe, dist } = nearestOpponent(world, player);
    let ax = attackX;
    let ay = PITCH.y + PITCH.height / 2;
    if (dist < 90) {
      ay = player.y + (player.y < PITCH.y + PITCH.height / 2 ? 60 : -60);
    }
    return toward(player, ax, ay, dist > 120);
  }

  if (ball.owner === null) {
    // Chase a loose ball if this player is the closest of its team.
    const mates = player.team.key === 'home' ? world.home : world.away;
    let closest = mates[0];
    let closestDist = Infinity;
    for (const mate of mates) {
      if (mate.role === 'goalkeeper') continue;
      const d = Math.hypot(mate.x - ball.x, mate.y - ball.y);
      if (d < closestDist) {
        closestDist = d;
        closest = mate;
      }
    }
    if (closest === player) return toward(player, ball.x, ball.y, true);
  }

  if (myTeamHasBall) {
    // Support: push up into space, offset from the formation home.
    const shift = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.35;
    const tx = Math.min(PITCH.x + PITCH.width - 40, Math.max(PITCH.x + 40, player.home.x + shift));
    const ty = player.home.y + (ball.y - player.home.y) * 0.25;
    return toward(player, tx, ty);
  }

  // Defending: only the closest outfielder presses the ball; the next drops
  // between the ball and our goal; the rest hold a shifted formation, so the
  // whole team never piles onto the carrier at once.
  const mates = player.team.key === 'home' ? world.home : world.away;
  const outfield = mates.filter((m) => m.role !== 'goalkeeper');
  const rank = outfield
    .map((m) => ({ m, d: Math.hypot(m.x - ball.x, m.y - ball.y) }))
    .sort((a, b) => a.d - b.d)
    .findIndex((entry) => entry.m === player);
  if (rank === 0) {
    // Press the ball — but a carrier with the ball outruns a chasing presser,
    // so the press only closes on a loose ball; the carrier meets the next
    // defender ahead instead of being swarmed from behind.
    const sprint = ball.owner === null;
    return toward(player, ball.x, ball.y, sprint);
  }
  if (rank === 1) {
    const { foe } = nearestOpponent(world, player);
    const goalX = teamGoalX(player.team);
    const tx = ball.x * 0.55 + goalX * 0.45;
    const ty = ball.y * 0.6 + foe.y * 0.4;
    return toward(player, tx, ty);
  }
  const shift = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.3;
  const tx = Math.min(PITCH.x + PITCH.width - 40, Math.max(PITCH.x + 40, player.home.x + shift));
  const ty = player.home.y + (ball.y - player.home.y) * 0.2;
  return toward(player, tx, ty);
}

/** The move for one computer player this step. */
export function aiMove(world, player, random) {
  if (player.role === 'goalkeeper') return keeperMove(world, player);
  return fielderMove(world, player, random);
}

/**
 * The shoot or pass action for a computer ball carrier, decided after the
 * move: shoot at the far corner when close to goal, pass when crowded.
 * Returns { shoot: {x, y, power} | null, pass: boolean }.
 */
export function aiAct(world, player) {
  const none = { shoot: null, pass: false };
  if (!player.hasBall) return none;
  // A goalkeeper who smothers the ball clears it upfield at once: a keeper
  // who dribbles it is tackled on the line and concedes.
  if (player.role === 'goalkeeper') return { shoot: null, pass: true };
  const attackX = teamAttackGoalX(player.team);
  const goalY = PITCH.y + PITCH.height / 2;
  const distGoal = Math.hypot(attackX - player.x, goalY - player.y);
  if (distGoal < 340) {
    const foes = player.team.key === 'home' ? world.away : world.home;
    const keeper = foes[0];
    const aimY = keeper.y > goalY ? goalY - 58 : goalY + 58;
    return { shoot: { x: attackX, y: aimY, power: 640 }, pass: false };
  }
  const { foe, dist } = nearestOpponent(world, player);
  if (dist < 55) {
    // Pass only when the opponent is ahead of the carrier, blocking the way
    // to goal; one trailing behind is outrun, not passed around.
    const ahead = (foe.x - player.x) * player.team.attackX > 0;
    if (ahead) return { shoot: null, pass: true };
  }
  return none;
}

/**
 * A simple autopilot for the screenshot scenes: it drives the human's player
 * toward the ball, shoots when close to the opposing goal, and passes when
 * crowded. Returns {move, shoot, pass} for the controlled player.
 */
export function autopilot(world, player) {
  const ball = world.ball;
  const attackX = teamAttackGoalX(player.team);
  const goalY = PITCH.y + PITCH.height / 2;
  if (player.hasBall) {
    const distGoal = Math.hypot(attackX - player.x, goalY - player.y);
    const { foe, dist } = nearestOpponent(world, player);
    if (distGoal < 330) {
      // Aim at the corner away from the keeper, not down her throat.
      const foes = player.team.key === 'home' ? world.away : world.home;
      const keeper = foes[0];
      const aimY = keeper.y > goalY ? goalY - 55 : goalY + 55;
      return { move: { x: 0, y: 0, sprint: false }, shoot: { x: attackX, y: aimY, power: 640 }, pass: false };
    }
    const blocked = dist < 45 && (foe.x - player.x) * player.team.attackX > 0;
    if (blocked) return { move: toward(player, attackX, goalY), shoot: null, pass: true };
    return { move: toward(player, attackX, goalY, true), shoot: null, pass: false };
  }
  return { move: toward(player, ball.x, ball.y, true), shoot: null, pass: false };
}

export function makeAiRandom(seed) {
  return makeRandom(seed * 7919 + 13);
}
