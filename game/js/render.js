// render.js — the pseudo-3D road renderer. The track is a ribbon of segments
// projected from the driver's seat: each slice is drawn back to front, the
// near ones hiding the far ones behind hills, with cars, trees and boards
// standing on the slices they belong to.

import { DRAW_DISTANCE, ROAD_WIDTH, SEGMENT_LENGTH } from './track.js';

const CAMERA_HEIGHT = 1150;
const CAMERA_DEPTH = 0.84;
const FOG_DENSITY = 5;

const GRASS_DARK = '#3f8f3a';
const GRASS_LIGHT = '#4aa344';
const RUMBLE_DARK = '#c8342c';
const RUMBLE_LIGHT = '#f2f2f2';
const ROAD_DARK = '#4a4a52';
const ROAD_LIGHT = '#51515a';
const LANE = '#e8e8e8';

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = p.world.x - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + p.screen.scale * p.camera.x * width / 2);
  p.screen.y = Math.round(height / 2 - p.screen.scale * p.camera.y * height / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * width / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function fogAlpha(segment, total) {
  return Math.max(0, Math.min(1, (segment.index / total) * FOG_DENSITY - 3.4));
}

// One frame of the world. `view` carries everything the frame needs.
export function renderWorld(ctx, track, view, width, height) {
  const { playerZ, playerX, player, rivals, particles, time } = view;
  const n = track.segments.length;
  const base = track.segments[((Math.floor(playerZ / SEGMENT_LENGTH) % n) + n) % n];
  const basePercent = (playerZ % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegY = base.p1.world.y + (base.p2.world.y - base.p1.world.y) * basePercent;
  const cameraY = CAMERA_HEIGHT + playerSegY;

  drawSky(ctx, width, height, playerX, base.curve, time);
  drawMountains(ctx, width, height, playerX, time);

  let maxY = height;
  let x = 0;
  let dx = -(base.curve * basePercent);

  for (let i = 0; i < DRAW_DISTANCE; i++) {
    const seg = track.segments[(base.index + i) % n];
    seg.looped = seg.index < base.index;
    seg.fog = fogAlpha(seg, n);
    seg.clip = maxY;
    const camZ = playerZ - (seg.looped ? track.totalLength : 0);
    project(seg.p1, playerX * ROAD_WIDTH - x, cameraY, camZ, width, height);
    project(seg.p2, playerX * ROAD_WIDTH - x - dx, cameraY, camZ, width, height);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawSegment(ctx, seg, width);
    maxY = seg.p1.screen.y;
  }

  // Cars and roadside objects, farthest first so near ones paint over them.
  for (let i = DRAW_DISTANCE - 1; i >= 0; i--) {
    const seg = track.segments[(base.index + i) % n];
    for (const sprite of seg.sprites) drawSprite(ctx, seg, sprite, width, height, playerZ, track.totalLength);
    for (const car of seg.cars) drawRivalCar(ctx, seg, car, width, height, playerZ, track.totalLength);
  }

  drawParticles(ctx, particles, width, height);
  drawPlayerCar(ctx, player, width, height, time);
  drawSpeedLines(ctx, player.speed, width, height, time);
}

function drawSky(ctx, width, height, playerX, curve, time) {
  const g = ctx.createLinearGradient(0, 0, 0, height * 0.55);
  g.addColorStop(0, '#1d3f7a');
  g.addColorStop(0.55, '#e8915a');
  g.addColorStop(1, '#f7c873');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height * 0.55);
  // Low sun, sliding a little as the road bends.
  const sunX = width * 0.72 - playerX * 60 - curve * 12;
  const sunY = height * 0.20;
  const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
  sg.addColorStop(0, 'rgba(255,236,170,0.95)');
  sg.addColorStop(0.35, 'rgba(255,190,90,0.55)');
  sg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#ffdf8a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();
  // A few slow clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 6) % (width + 260)) - 130;
    const cy = 46 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMountains(ctx, width, height, playerX, time) {
  const horizon = height * 0.55;
  ctx.fillStyle = '#5d4a7d';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let i = 0; i <= 16; i++) {
    const px = (i / 16) * width;
    const py = horizon - 30 - Math.abs(Math.sin(i * 1.7 + playerX * 0.4)) * 74;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(width, horizon);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d5a8d';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let i = 0; i <= 12; i++) {
    const px = (i / 12) * width;
    const py = horizon - 8 - Math.abs(Math.sin(i * 2.3 + 2 + playerX * 0.25)) * 42;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(width, horizon);
  ctx.closePath(); ctx.fill();
}

function drawSegment(ctx, seg, width) {
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const dark = seg.index % 2 === 0;
  // Grass.
  polygon(ctx, 0, p2.y, width, p2.y, width, p1.y, 0, p1.y, dark ? GRASS_DARK : GRASS_LIGHT);
  // Rumble strips.
  const r1 = p1.w / 5.2, r2 = p2.w / 5.2;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, dark ? RUMBLE_DARK : RUMBLE_LIGHT);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, dark ? RUMBLE_DARK : RUMBLE_LIGHT);
  // Tarmac.
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, dark ? ROAD_DARK : ROAD_LIGHT);
  // Finish line: a checkered band across the start segment.
  if (seg.isFinish) drawCheckers(ctx, p1, p2);
  // Centre dashes on light slices.
  if (!dark) {
    const l1 = p1.w / 48, l2 = p2.w / 48;
    polygon(ctx, p1.x - l1, p1.y, p1.x + l1, p1.y, p2.x + l2, p2.y, p2.x - l2, p2.y, LANE);
  }
}

function drawCheckers(ctx, p1, p2) {
  const cols = 10;
  for (let c = 0; c < cols; c++) {
    const t0 = c / cols, t1 = (c + 1) / cols;
    const x1b = p1.x - p1.w + 2 * p1.w * t0;
    const x1e = p1.x - p1.w + 2 * p1.w * t1;
    const x2b = p2.x - p2.w + 2 * p2.w * t0;
    const x2e = p2.x - p2.w + 2 * p2.w * t1;
    polygon(ctx, x1b, p1.y, x1e, p1.y, x2e, p2.y, x2b, p2.y, c % 2 === 0 ? '#111' : '#fff');
  }
}

// --- roadside sprites -------------------------------------------------------

function spriteScale(seg, percent, width) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  return p1.scale + (p2.scale - p1.scale) * percent;
}

function spriteScreenX(seg, percent, offset, width) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const x = p1.x + (p2.x - p1.x) * percent;
  const w = p1.w + (p2.w - p1.w) * percent;
  return x + offset * w * 2;
}

function drawSprite(ctx, seg, sprite, width, height, playerZ, trackLength) {
  const percent = 0.5;
  const scale = spriteScale(seg, percent, width);
  if (scale <= 0.00002) return;
  const x = spriteScreenX(seg, percent, sprite.offset, width);
  const y = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * percent;
  // Pixels per world unit: vertical sizes use the height half, horizontal the
  // width half, matching the projection itself.
  const u = scale * (height / 2);
  const uw = scale * (width / 2);
  if (y > seg.clip) return;
  if (sprite.type === 'tree') drawPine(ctx, x, y, u * 1700);
  else if (sprite.type === 'board') drawBoard(ctx, x, y, uw * 1800, sprite.text);
  else if (sprite.type === 'stand') drawStand(ctx, x, y, uw * 7000);
  else if (sprite.type === 'brake') drawBrakeBoard(ctx, x, y, u * 450);
  else if (sprite.type === 'flag') drawFlag(ctx, x, y, u * 1500, sprite.color);
}

function drawPine(ctx, x, y, h) {
  if (h < 6) return;
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(x - h * 0.05, y - h * 0.22, h * 0.1, h * 0.22);
  ctx.fillStyle = '#1d6b2a';
  for (let i = 0; i < 3; i++) {
    const w = h * (0.55 - i * 0.14);
    const ty = y - h * (0.22 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x, ty - h * 0.3); ctx.lineTo(x - w, ty); ctx.lineTo(x + w, ty);
    ctx.closePath(); ctx.fill();
  }
}

function drawBoard(ctx, x, y, w, text) {
  if (w < 14) return;
  const h = w * 0.42;
  ctx.fillStyle = '#222';
  ctx.fillRect(x - w / 2 - 3, y - h, 6, h);
  ctx.fillRect(x + w / 2 - 3, y - h, 6, h);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(x - w / 2, y - h - h * 0.55, w, h * 0.55);
  ctx.fillStyle = '#12203a';
  ctx.font = `900 ${Math.max(9, h * 0.32)}px Arial`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - h - h * 0.28);
}

function drawStand(ctx, x, y, w) {
  if (w < 20) return;
  const h = w * 0.5;
  ctx.fillStyle = '#8a8f9e';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h * 0.55);
  ctx.lineTo(x + w / 2, y - h * 0.55); ctx.lineTo(x + w / 2, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8342c';
  ctx.fillRect(x - w / 2, y - h * 0.72, w, h * 0.17);
  // Crowd dots.
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 9; c++) {
      ctx.fillStyle = ['#ffd23e', '#19c8c8', '#f2f2f2', '#e8352c'][(r * 9 + c) % 4];
      ctx.fillRect(x - w / 2 + 8 + c * ((w - 16) / 9), y - h * (0.28 + r * 0.12), 3, 3);
    }
  }
}

function drawBrakeBoard(ctx, x, y, h) {
  if (h < 8) return;
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(x - h * 0.5, y - h, h, h * 0.6);
  ctx.fillStyle = '#c8342c';
  ctx.fillRect(x - h * 0.5, y - h, h * 0.5, h * 0.6);
  ctx.fillStyle = '#111';
  ctx.font = `900 ${Math.max(8, h * 0.34)}px Arial`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('BRAKE', x, y - h * 0.7);
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(x - 2, y - h * 0.4, 4, h * 0.4);
}

function drawFlag(ctx, x, y, h, color) {
  if (h < 8) return;
  ctx.fillStyle = '#ddd';
  ctx.fillRect(x, y - h, 3, h);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 3, y - h); ctx.lineTo(x + h * 0.55, y - h * 0.78); ctx.lineTo(x + 3, y - h * 0.56);
  ctx.closePath(); ctx.fill();
}

// --- cars -------------------------------------------------------------------

export function drawCarRear(ctx, cx, cy, w, car, lean) {
  const h = w * 0.52;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(lean * 0.06);
  const body = car.color, trim = car.trim;
  // Wheels.
  ctx.fillStyle = '#141414';
  const wheelW = w * 0.14, wheelH = h * 0.42;
  if (car.body === 'openwheel') {
    ctx.fillRect(-w * 0.62, -h * 0.42, wheelW * 1.3, wheelH);
    ctx.fillRect(w * 0.62 - wheelW * 1.3, -h * 0.42, wheelW * 1.3, wheelH);
    ctx.fillRect(-w * 0.58, -h * 0.12, wheelW * 1.1, wheelH * 0.8);
    ctx.fillRect(w * 0.58 - wheelW * 1.1, -h * 0.12, wheelW * 1.1, wheelH * 0.8);
  } else {
    ctx.fillRect(-w * 0.5, -h * 0.34, wheelW, wheelH);
    ctx.fillRect(w * 0.5 - wheelW, -h * 0.34, wheelW, wheelH);
  }
  // Body by silhouette.
  ctx.fillStyle = body;
  if (car.body === 'gt') {
    roundRect(ctx, -w * 0.46, -h * 0.72, w * 0.92, h * 0.72, h * 0.18); ctx.fill();
    ctx.fillStyle = '#101826';
    roundRect(ctx, -w * 0.3, -h * 0.95, w * 0.6, h * 0.34, h * 0.12); ctx.fill();
    ctx.fillStyle = body;
    ctx.fillRect(-w * 0.52, -h * 0.86, w * 1.04, h * 0.14); // spoiler
    ctx.fillStyle = trim;
    ctx.fillRect(-w * 0.5, -h * 0.86, w * 0.06, h * 0.22);
    ctx.fillRect(w * 0.44, -h * 0.86, w * 0.06, h * 0.22);
  } else if (car.body === 'openwheel') {
    roundRect(ctx, -w * 0.22, -h * 0.8, w * 0.44, h * 0.8, h * 0.1); ctx.fill();
    ctx.fillStyle = '#101826';
    ctx.beginPath(); ctx.arc(0, -h * 0.62, w * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
    ctx.fillRect(-w * 0.55, -h * 0.98, w * 1.1, h * 0.13); // rear wing
    ctx.fillStyle = trim;
    ctx.fillRect(-w * 0.5, -h * 0.86, w, h * 0.1);
  } else if (car.body === 'pickup') {
    roundRect(ctx, -w * 0.48, -h * 0.62, w * 0.96, h * 0.62, h * 0.08); ctx.fill();
    ctx.fillStyle = '#101826';
    roundRect(ctx, -w * 0.34, -h * 1.0, w * 0.68, h * 0.42, h * 0.1); ctx.fill();
    ctx.fillStyle = body;
    ctx.fillRect(-w * 0.48, -h * 0.62, w * 0.96, h * 0.12);
  } else if (car.body === 'hatch') {
    roundRect(ctx, -w * 0.46, -h * 0.6, w * 0.92, h * 0.6, h * 0.22); ctx.fill();
    ctx.fillStyle = '#101826';
    roundRect(ctx, -w * 0.32, -h * 0.98, w * 0.64, h * 0.44, h * 0.16); ctx.fill();
  } else if (car.body === 'muscle') {
    roundRect(ctx, -w * 0.5, -h * 0.58, w, h * 0.58, h * 0.1); ctx.fill();
    ctx.fillStyle = '#101826';
    roundRect(ctx, -w * 0.3, -h * 0.88, w * 0.6, h * 0.36, h * 0.1); ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-w * 0.12, -h * 0.66, w * 0.24, h * 0.1); // hood stripe
  } else { // wedge
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, 0); ctx.lineTo(-w * 0.3, -h * 0.92);
    ctx.lineTo(w * 0.34, -h * 0.92); ctx.lineTo(w * 0.48, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#101826';
    ctx.beginPath();
    ctx.moveTo(-w * 0.24, -h * 0.5); ctx.lineTo(-w * 0.16, -h * 0.88);
    ctx.lineTo(w * 0.2, -h * 0.88); ctx.lineTo(w * 0.28, -h * 0.5);
    ctx.closePath(); ctx.fill();
  }
  // Taillights and plate.
  ctx.fillStyle = '#ff2e2e';
  ctx.fillRect(-w * 0.42, -h * 0.5, w * 0.2, h * 0.09);
  ctx.fillRect(w * 0.22, -h * 0.5, w * 0.2, h * 0.09);
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(-w * 0.1, -h * 0.34, w * 0.2, h * 0.12);
  ctx.fillStyle = '#111';
  ctx.font = `900 ${Math.max(7, h * 0.09)}px Arial`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(car.driver, 0, -h * 0.28);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRivalCar(ctx, seg, car, width, height, playerZ, trackLength) {
  let z = car.z - playerZ;
  if (z < 0) z += trackLength;
  if (z < 100 || z > DRAW_DISTANCE * SEGMENT_LENGTH) return;
  const percent = (car.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const scale = spriteScale(seg, percent, width);
  if (scale <= 0.00002) return;
  const x = spriteScreenX(seg, percent, car.x, width);
  const y = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * percent;
  if (y > seg.clip) return;
  // A car is 620 world units wide; the projection turns that into pixels.
  const w = scale * 620 * (width / 2);
  if (w < 4) return;
  drawCarRear(ctx, x, y, w, car, car.drift ? 1 : 0);
  // Drift smoke behind a sliding rival.
  if (car.drift && w > 20) {
    ctx.fillStyle = 'rgba(220,220,220,0.5)';
    ctx.beginPath(); ctx.arc(x - w * 0.3, y - 4, w * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.3, y - 2, w * 0.1, 0, Math.PI * 2); ctx.fill();
  }
}

// --- particles, player car, speed feel --------------------------------------

function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.55;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1 + (1 - p.life / p.maxLife) * 1.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayerCar(ctx, player, width, height, time) {
  const w = 300;
  const cx = width / 2 + player.steer * 26 + (player.drifting ? Math.sin(time * 0.4) * 10 : 0);
  const cy = height - 46;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 4, w * 0.48, 12, 0, 0, Math.PI * 2); ctx.fill();
  drawCarRear(ctx, cx, cy, w, { color: '#19c8c8', trim: '#0a5e5e', body: 'gt', driver: 'YOU' }, player.steer + (player.drifting ? 0.8 : 0));
}

function drawSpeedLines(ctx, speed, width, height, time) {
  const ratio = speed / 13000;
  if (ratio < 0.72) return;
  const n = Math.round((ratio - 0.72) * 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const seed = i * 137.5 + time * 900;
    const side = i % 2 === 0 ? 0 : 1;
    const y = (seed % (height * 0.7)) + height * 0.15;
    const len = 40 + ratio * 90;
    const x0 = side === 0 ? (seed % 90) : width - (seed % 90);
    const x1 = side === 0 ? x0 + len * 0.4 : x0 - len * 0.4;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y + len * 0.12); ctx.stroke();
  }
}
