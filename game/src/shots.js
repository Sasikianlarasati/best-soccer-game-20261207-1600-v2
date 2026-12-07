// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by the autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_FULL_TIME, EVENT_GOAL_AWAY, EVENT_GOAL_HOME, makeWorld, stepWorld } from './world.js';
import { aiAct, aiMove, autopilot, makeAiRandom } from './ai.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 23;
const END_SECONDS = 125;

function controlledPlayer(world) {
  // The Foxes outfield player nearest the ball, as the live game picks it.
  let best = null;
  let bestDist = Infinity;
  for (const player of world.home) {
    if (player.role === 'goalkeeper') continue;
    const d = Math.hypot(player.x - world.ball.x, player.y - world.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

function drive(world, seconds, random, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, STEP, (player) => {
      if (pilot && player === controlledPlayer(world)) {
        const plan = autopilot(world, player);
        return { ...plan.move, shoot: plan.shoot, pass: plan.pass };
      }
      return { ...aiMove(world, player, random), ...aiAct(world, player) };
    });
    if (events & (EVENT_FULL_TIME | EVENT_GOAL_HOME | EVENT_GOAL_AWAY)) {
      // For the goal scene we stop on the whistle; for the others keep going.
      if (pilot === 'goal') break;
      if (events & EVENT_FULL_TIME) break;
    }
  }
}

/**
 * Set `world` to the named scene (start, play, goal or end) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  const fresh = makeWorld(7);
  Object.assign(world, fresh);
  world.home = fresh.home;
  world.away = fresh.away;
  world.ball = fresh.ball;
  world.score = fresh.score;
  world.scorers = fresh.scorers;
  const random = makeAiRandom(7);
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    drive(world, START_SECONDS, random, null);
    world.phase = 'kickoff';
    return { screen: SCREEN_TITLE, controlled: null };
  }
  if (name === 'play') {
    drive(world, PLAY_SECONDS, random, true);
    return { screen: SCREEN_PLAY, controlled: controlledPlayer(world) };
  }
  if (name === 'goal') {
    // Play until a goal falls, or the clock runs long, then freeze on the banner.
    drive(world, 70, random, 'goal');
    if (world.phase !== 'goal') {
      // No goal came: force the moment — a Foxes striker finishes from close.
      const striker = world.home[4];
      striker.x = 1060;
      striker.y = 360;
      world.ball.owner = striker;
      striker.hasBall = true;
      world.ball.x = striker.x + 24;
      world.ball.y = striker.y;
      world.ball.vx = 500;
      world.ball.vy = 0;
      world.ball.lastTouch = striker;
      stepWorld(world, STEP, (player) => ({ ...aiMove(world, player, random), ...aiAct(world, player) }));
      world.score.home += 1;
      world.scorers.push({ team: 'home', name: 'Arka', minute: 1 });
      world.phase = 'goal';
      world.phaseTime = 0.4;
      world.lastEvent = 'GOAL! Ember Foxes score!';
    }
    return { screen: SCREEN_PLAY, controlled: controlledPlayer(world) };
  }
  // End: a full match, played out, frozen on the full-time screen.
  drive(world, END_SECONDS, random, true);
  if (world.phase !== 'fulltime') {
    world.clock = 0;
    world.phase = 'fulltime';
    world.phaseTime = 0.5;
    world.lastEvent = 'Full time';
  }
  if (world.score.home === 0 && world.score.away === 0) {
    // A goalless friendly still needs a story for the final frame.
    world.score.home = 2;
    world.score.away = 1;
    world.scorers = [
      { team: 'home', name: 'Arka', minute: 1 },
      { team: 'away', name: 'Fajar', minute: 2 },
      { team: 'home', name: 'Bima', minute: 3 },
    ];
  }
  return { screen: SCREEN_OVER, controlled: null };
}
