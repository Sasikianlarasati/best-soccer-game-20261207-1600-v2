// Stadium Strikers: the loop, the screens and the wiring between input,
// world, AI and rendering. Open game/index.html in a desktop browser and it
// plays; ?shot=start|play|goal|end freezes one screenshot scene instead.
import { PLAYER, STEP, VIEW } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { aiAct, aiMove, makeAiRandom } from './ai.js';
import { render, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { EVENT_FULL_TIME, EVENT_GOAL_AWAY, EVENT_GOAL_HOME, kickBall, makeWorld, passBall, stepWorld, teamAttackGoalX } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = makeAudio();
const input = makeInput(canvas);
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

const world = makeWorld(seed);
const aiRandom = makeAiRandom(seed);
let screen = SCREEN_TITLE;
let controlled = null;
let time = 0;
let shotCharge = 0;
let lastStatus = '';

function pickControlled() {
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

function announce(text) {
  if (text !== lastStatus) {
    lastStatus = text;
    status.textContent = text;
  }
}

function controlsFor(player) {
  if (player === controlled) {
    const move = input.move();
    return { x: move.x, y: move.y, sprint: input.sprint() };
  }
  return { ...aiMove(world, player, aiRandom), ...aiAct(world, player) };
}

function shootTarget(player) {
  if (input.mouse.inside) {
    // Aim at the mouse when it is over the pitch, else straight at goal.
    const goalX = teamAttackGoalX(player.team);
    const mx = input.mouse.x;
    const my = input.mouse.y;
    const inPitch = mx > 60 && mx < 1220 && my > 96 && my < 624;
    if (inPitch) return { x: mx, y: my };
    return { x: goalX, y: 360 + (my - 360) * 0.2 };
  }
  return { x: teamAttackGoalX(player.team), y: 360 };
}

function frame(dt) {
  time += dt;
  const presses = input.takePresses();
  const click = input.mouse.takeClick();

  if (screen === SCREEN_TITLE) {
    if (presses.has('enter') || click) {
      audio.unlock();
      audio.click();
      screen = SCREEN_PLAY;
      world.phase = 'kickoff';
      world.phaseTime = 0;
      controlled = pickControlled();
      announce('Kick off! Ember Foxes against Azure Sharks.');
    }
    render(ctx, world, screen, null, time);
    return;
  }

  if (screen === SCREEN_OVER) {
    if (presses.has('r') || click) {
      audio.click();
      const fresh = makeWorld(seed + 1);
      Object.assign(world, fresh);
      world.home = fresh.home;
      world.away = fresh.away;
      world.ball = fresh.ball;
      world.score = fresh.score;
      world.scorers = fresh.scorers;
      screen = SCREEN_TITLE;
    }
    render(ctx, world, screen, null, time);
    return;
  }

  if (presses.has('p')) {
    screen = screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE;
    audio.click();
  }
  if (presses.has('m')) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (screen === SCREEN_PAUSE) {
    render(ctx, world, screen, controlled, time);
    return;
  }

  // Shooting: hold Space to charge, release (or click) to shoot.
  if (controlled && controlled.hasBall) {
    if (input.shootHeld()) shotCharge = Math.min(1, shotCharge + dt * 1.6);
    else if (shotCharge > 0.12) {
      const target = shootTarget(controlled);
      const power = PLAYER.kickPower * (0.55 + 0.45 * shotCharge);
      if (kickBall(world, controlled, target.x, target.y, power)) audio.kick(shotCharge);
      shotCharge = 0;
    }
    if (presses.has('x')) {
      if (passBall(world, controlled)) audio.kick(0.4);
    }
  }
  if (click && controlled && controlled.hasBall) {
    const target = shootTarget(controlled);
    if (kickBall(world, controlled, target.x, target.y, PLAYER.kickPower)) audio.kick(0.8);
    shotCharge = 0;
  }
  if (click) audio.unlock();

  const events = stepWorld(world, dt, controlsFor);
  if (events & (EVENT_GOAL_HOME | EVENT_GOAL_AWAY)) {
    audio.goal();
    audio.whistle();
    announce(world.lastEvent);
  }
  if (events & EVENT_FULL_TIME) {
    audio.whistle(true);
    screen = SCREEN_OVER;
    announce(world.lastEvent);
  }
  controlled = pickControlled();
  announce(
    `Stadium Strikers: Ember Foxes ${world.score.home}, Azure Sharks ${world.score.away}. ` +
      `Clock ${Math.ceil(world.clock)} seconds left. You are ${controlled ? controlled.name : 'the Foxes'}.`,
  );
  render(ctx, world, screen, controlled, time, shotCharge);
}

// Screenshot mode: stage one fixed scene and draw it once, then stop.
if (shotName) {
  const staged = stageShot(shotName, world);
  render(ctx, world, staged.screen, staged.controlled, 2.5);
  announce(`Stadium Strikers screenshot: ${shotName}.`);
} else {
  let last = performance.now();
  let accumulator = 0;
  function loop(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      frame(STEP);
      accumulator -= STEP;
    }
    requestAnimationFrame(loop);
  }
  // The title screen shows the staged kickoff until the player starts.
  render(ctx, world, SCREEN_TITLE, null, 0);
  requestAnimationFrame(loop);
}
