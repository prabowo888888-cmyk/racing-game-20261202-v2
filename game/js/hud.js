// hud.js — the dashboard: lap, position, speed, race time, the track map,
// the start lights and the end-of-race table. Everything sits on the frame
// edges so the road stays clear.

import { kmh } from './physics.js';
import { trackOutline } from './track.js';

const $ = (id) => document.getElementById(id);

export function updateHud(player, pos, totalCars, raceTime) {
  $('lap').textContent = `${Math.min(player.lap, 3)}/3`;
  $('pos').textContent = `${pos}/${totalCars}`;
  $('speed').textContent = String(kmh(player.speed));
  $('time').textContent = formatTime(raceTime);
}

export function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = (t % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

export function showLights(step) {
  // step: 0..2 lights a red lamp, 3 turns them all green for GO.
  document.getElementById('lights').style.display = 'flex';
  const lamps = document.querySelectorAll('#lights .light');
  lamps.forEach((lamp, i) => {
    lamp.classList.toggle('on', step < 3 && i <= step);
    lamp.classList.toggle('go', step === 3);
  });
}

export function hideLights() {
  document.getElementById('lights').style.display = 'none';
  document.querySelectorAll('#lights .light').forEach((lamp) => lamp.classList.remove('on', 'go'));
}

export function showBanner(text, ms) {
  const el = $('banner');
  el.textContent = text;
  el.style.display = 'block';
  if (ms) setTimeout(() => { el.style.display = 'none'; }, ms);
}

export function hideBanner() {
  $('banner').style.display = 'none';
}

export function showMessage(text, ms) {
  const el = $('message');
  el.textContent = text;
  el.style.display = 'block';
  if (ms) setTimeout(() => { el.style.display = 'none'; }, ms);
}

// Minimap: the circuit outline with a dot per car, gold for you.
export function drawMinimap(track, outline, rivals, player) {
  const canvas = $('minimap');
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  outline.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#19c8c8';
  ctx.lineWidth = 2;
  ctx.stroke();
  const dot = (z, lap, color, r) => {
    const total = (lap - 1) * track.totalLength + z;
    const span = 3 * track.totalLength;
    const wrapped = ((total % span) + span) % span;
    const frac = wrapped / span;
    const idx = Math.min(outline.length - 1, Math.max(0, Math.floor(frac * (outline.length - 1))));
    const p = outline[idx];
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  };
  for (const car of rivals) dot(car.z, car.lap, car.color, 4);
  dot(player.z, player.lap, '#ffd23e', 6);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1.5;
  const pp = outline[Math.floor(((player.lap - 1) * track.totalLength + player.z) / (3 * track.totalLength) * (outline.length - 1))];
  ctx.beginPath(); ctx.arc(pp.x, pp.y, 6, 0, Math.PI * 2); ctx.stroke();
}

export function showResults(rows, playerTime) {
  const el = $('results');
  let html = `<h2>${rows[0].you ? 'YOU WIN!' : 'RACE OVER'}</h2><table>`;
  rows.forEach((row, i) => {
    const t = row.time ? formatTime(row.time) : '—';
    html += `<tr class="${row.you ? 'you' : ''}"><td>${i + 1}</td><td>${row.name} (${row.driver})</td><td>${t}</td></tr>`;
  });
  html += '</table><p>Press R to race again</p>';
  el.innerHTML = html;
  el.style.display = 'flex';
}

export function hideTitle() {
  $('title').style.display = 'none';
}

export function showTitle() {
  $('title').style.display = 'flex';
}
