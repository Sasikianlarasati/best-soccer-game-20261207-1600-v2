// Everything the eye sees: the pitch, the goals, the players, the ball, the
// scoreboard, the clock, and the menu, goal and full-time screens. Drawing is
// pure canvas 2D, no images, so the game needs no assets at all.
import { GOAL, MATCH_SECONDS, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { goalMouth } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const FONT = (px, weight = 700) => `${weight} ${px}px "Trebuchet MS", Verdana, sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Night-match green with mowing stripes and a dark surround for the crowd.
  ctx.fillStyle = '#0b3d1e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#1d7a37' : '#17652e';
    ctx.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes, PITCH.height);
  }
  // Crowd dots along the top and bottom edges.
  ctx.save();
  for (let x = 20; x < VIEW.width - 20; x += 14) {
    const hue = (x * 37) % 360;
    ctx.fillStyle = `hsl(${hue} 60% 60%)`;
    ctx.beginPath();
    ctx.arc(x, 26, 4, 0, Math.PI * 2);
    ctx.arc(x + 7, VIEW.height - 26, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  const boxW = 150;
  const boxH = 300;
  const boxY = PITCH.y + (PITCH.height - boxH) / 2;
  ctx.strokeRect(PITCH.x, boxY, boxW, boxH);
  ctx.strokeRect(PITCH.x + PITCH.width - boxW, boxY, boxW, boxH);
  const sixW = 60;
  const sixH = 170;
  const sixY = PITCH.y + (PITCH.height - sixH) / 2;
  ctx.strokeRect(PITCH.x, sixY, sixW, sixH);
  ctx.strokeRect(PITCH.x + PITCH.width - sixW, sixY, sixW, sixH);
  // Penalty spots and corner arcs.
  ctx.beginPath();
  ctx.arc(PITCH.x + 105, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.arc(PITCH.x + PITCH.width - 105, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI],
    [PITCH.x, PITCH.y + PITCH.height, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const mouth = goalMouth();
  const leftX = PITCH.x - GOAL.depth;
  const rightX = PITCH.x + PITCH.width;
  for (const [x, flip] of [[leftX, 1], [rightX, -1]]) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(flip === 1 ? x : x, mouth.top, GOAL.depth, GOAL.mouth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let gx = x; gx <= x + GOAL.depth; gx += 6) {
      ctx.beginPath();
      ctx.moveTo(gx, mouth.top);
      ctx.lineTo(gx, mouth.bottom);
      ctx.stroke();
    }
    for (let gy = mouth.top; gy <= mouth.bottom; gy += 8) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + GOAL.depth, gy);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(flip === 1 ? x + GOAL.depth - 4 : x, mouth.top - 4, 4, GOAL.mouth + 8);
    ctx.fillRect(x, mouth.top - 4, GOAL.depth, 4);
    ctx.fillRect(x, mouth.bottom, GOAL.depth, 4);
  }
}

function drawPlayer(ctx, player, controlled, time) {
  const team = player.team;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(player.x + 3, player.y + PLAYER.radius - 2, PLAYER.radius * 0.9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring and arrow.
  if (controlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 7 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER.radius - 16);
    ctx.lineTo(player.x - 7, player.y - PLAYER.radius - 28);
    ctx.lineTo(player.x + 7, player.y - PLAYER.radius - 28);
    ctx.closePath();
    ctx.fill();
  }
  // Body: shirt circle, shorts band, head.
  ctx.fillStyle = player.role === 'goalkeeper' ? '#ffd166' : team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.fillRect(player.x - PLAYER.radius * 0.7, player.y + 2, PLAYER.radius * 1.4, 8);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 7, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  // Facing tick and number.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + player.face * (PLAYER.radius + 6), player.y);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(11);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.index + 1), player.x, player.y + 11);
  // Name tag under the controlled player and the ball carrier.
  if (controlled || player.hasBall) {
    ctx.font = FONT(11, 600);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const label = player.name;
    const w = ctx.measureText(label).width + 10;
    roundRect(ctx, player.x - w / 2, player.y + PLAYER.radius + 6, w, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, player.x, player.y + PLAYER.radius + 15);
  }
}

function drawBall(ctx, ball, time) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 7, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const spin = time * 2;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(spin) * 3, ball.y + Math.sin(spin) * 3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
  ctx.stroke();
  // Motion trail when it flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 300) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(ball.x - (ball.vx / speed) * 26, ball.y - (ball.vy / speed) * 26);
    ctx.stroke();
  }
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  const cx = VIEW.width / 2;
  ctx.fillStyle = 'rgba(8,20,12,0.85)';
  roundRect(ctx, cx - 250, 14, 500, 62, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, cx - 250, 14, 500, 62, 12);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = FONT(22);
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('FOX', cx - 78, 38);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = FONT(30);
  ctx.fillText(`${world.score.home}  –  ${world.score.away}`, cx, 40);
  ctx.font = FONT(22);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('SHK', cx + 78, 38);
  // Clock chip.
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, cx - 52, 52, 104, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = FONT(14);
  ctx.textAlign = 'center';
  ctx.fillText(`⏱ ${formatClock(world.clock)}`, cx, 62);
  // Team names small under the board.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = FONT(12, 600);
  ctx.textAlign = 'right';
  ctx.fillText('Ember Foxes', cx - 78, 68);
  ctx.textAlign = 'left';
  ctx.fillText('Azure Sharks', cx + 78, 68);
}

function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = color;
  roundRect(ctx, VIEW.width / 2 - 330, 250, 660, 150, 18);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(54);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, 305);
  ctx.font = FONT(20, 600);
  ctx.fillText(sub, VIEW.width / 2, 360);
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  drawPitch(ctx);
  drawGoals(ctx);
  // A staged kickoff behind the title: both teams in formation, ball at centre.
  for (const player of [...world.home, ...world.away]) drawPlayer(ctx, player, false, time);
  drawBall(ctx, world.ball, time);
  ctx.fillStyle = 'rgba(5,20,10,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT(26, 600);
  ctx.fillText('★ BARATA ENTERPRISE PRESENTS ★', VIEW.width / 2, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(84);
  ctx.fillText('STADIUM STRIKERS', VIEW.width / 2, 205);
  ctx.font = FONT(26, 600);
  ctx.fillStyle = '#aee6ff';
  ctx.fillText('Ember Foxes  vs  Azure Sharks  —  a two-minute derby', VIEW.width / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(20, 600);
  ctx.fillText('WASD / Arrows — run      SHIFT — sprint      SPACE or CLICK — shoot', VIEW.width / 2, 340);
  ctx.fillText('X — pass      P — pause      M — mute      First to lead when the whistle blows wins', VIEW.width / 2, 372);
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = FONT(30);
  ctx.fillText('▶  PRESS ENTER OR CLICK TO KICK OFF', VIEW.width / 2, 452);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = FONT(15, 600);
  ctx.fillText('You control the Foxes player with the gold ring — it switches to whoever is nearest the ball.', VIEW.width / 2, 512);
  ctx.fillText('No downloads, no network: the whole match runs from these files.', VIEW.width / 2, 538);
}

function drawPause(ctx) {
  drawBanner(ctx, 'PAUSED', 'Press P to resume — M mutes the crowd', '#23406b');
}

function drawFullTime(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(5,20,10,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const homeWin = world.score.home > world.score.away;
  const draw = world.score.home === world.score.away;
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT(30, 600);
  ctx.fillText('FULL TIME', VIEW.width / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(64);
  ctx.fillText(`${world.score.home}  –  ${world.score.away}`, VIEW.width / 2, 205);
  ctx.font = FONT(28, 600);
  ctx.fillStyle = draw ? '#aee6ff' : homeWin ? '#ff8a5c' : '#7db8ff';
  ctx.fillText(
    draw ? 'Honours even — a derby draw!' : homeWin ? '🏆 Ember Foxes take the derby!' : '🏆 Azure Sharks take the derby!',
    VIEW.width / 2,
    268,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(20, 600);
  if (world.scorers.length === 0) {
    ctx.fillText('No goals — a goalless stalemate under the lights.', VIEW.width / 2, 330);
  } else {
    ctx.fillText('Goals:', VIEW.width / 2, 322);
    world.scorers.forEach((goal, i) => {
      ctx.fillStyle = goal.team === 'home' ? '#ff8a5c' : '#7db8ff';
      ctx.fillText(`⚽ ${goal.name}  (${goal.team === 'home' ? 'Foxes' : 'Sharks'}, ${goal.minute}’)`, VIEW.width / 2, 352 + i * 28);
    });
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT(24);
  ctx.fillText('Press R to play again — same teams, fresh legs', VIEW.width / 2, 560);
}

/** Draw one frame. `screen` is one of the SCREEN_* constants; `charge` is the
 *  shot power (0 to 1) being charged by the controlled player, if any. */
export function render(ctx, world, screen, controlled, time, charge = 0) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, time);
    return;
  }
  drawPitch(ctx);
  drawGoals(ctx);
  // The ball carrier's team-mate link: a faint line to the pass target.
  for (const player of [...world.home, ...world.away]) drawPlayer(ctx, player, player === controlled, time);
  drawBall(ctx, world.ball, time);
  // Shot-power meter above the controlled player while charging a shot.
  if (charge > 0 && controlled) {
    const w = 64;
    const x = controlled.x - w / 2;
    const y = controlled.y - PLAYER.radius - 46;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, x - 2, y - 2, w + 4, 12, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    roundRect(ctx, x - 2, y - 2, w + 4, 12, 6);
    ctx.stroke();
    ctx.fillStyle = charge < 0.5 ? '#ffd166' : charge < 0.85 ? '#ff9a3d' : '#ff4d2e';
    roundRect(ctx, x, y, w * charge, 8, 4);
    ctx.fill();
  }
  drawScoreboard(ctx, world);
  // Hints along the bottom while playing.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = FONT(14, 600);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPACE / CLICK shoot  •  X pass  •  SHIFT sprint  •  P pause  •  M mute', VIEW.width / 2, VIEW.height - 22);
  if (world.phase === 'goal' && screen === SCREEN_PLAY) {
    drawBanner(ctx, 'GOAL!', world.lastEvent, world.score.home >= world.score.away ? '#c33d17' : '#1d6fe8');
  }
  if (screen === SCREEN_PAUSE) drawPause(ctx);
  if (screen === SCREEN_OVER || world.phase === 'fulltime') drawFullTime(ctx, world);
}
