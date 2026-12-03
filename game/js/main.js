// main.js — Solstice Ridge GP: the game loop and its states. Title, a
// three-light countdown, three laps against six rivals, then the results.
// `?shot=start|race|drift|finish` freezes a staged moment of the race so a
// screenshot can be taken of the real game, exactly as it plays.

import { buildTrack, markBrakingZones, segmentAt, trackOutline, DRAW_DISTANCE, SEGMENT_LENGTH } from './track.js';
import { freshGrid } from './car.js';
import { makePlayerState, stepPlayer, bumpCars, checkLap, MAX_SPEED, segmentUnder } from './physics.js';
import { stepRival, racePosition, fullStandings } from './ai.js';
import { renderWorld } from './render.js';
import { populateSprites, assignCarsToSegments } from './sprites.js';
import { updateHud, drawMinimap, showLights, hideLights, showBanner, hideBanner, showMessage, showResults, hideTitle, showTitle, formatTime } from './hud.js';
import { initAudio, setEngine, beep, toggleMute } from './audio.js';
import { makeInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const DT = 1 / 60;
const TOTAL_CARS = 7;

const track = buildTrack();
markBrakingZones(track);
populateSprites(track);
const outline = trackOutline(track, 220, 150, 12);

let player = makePlayerState();
let rivals = freshGrid().slice(1);
let state = 'title';
let raceTime = 0;
let countdownT = 0;
let lightStep = -1;
let particles = [];
let pos = TOTAL_CARS;
let finishShown = false;
let photoMode = null;
let frozen = false;

const input = makeInput();
input.onEnter = () => { if (state === 'title') startCountdown(); };
input.onRestart = () => { if (state === 'finished' || state === 'racing') resetRace(); };
input.onMute = () => toggleMute();

function resetRace() {
  player = makePlayerState();
  rivals = freshGrid().slice(1);
  particles = [];
  raceTime = 0;
  pos = TOTAL_CARS;
  finishShown = false;
  document.getElementById('results').style.display = 'none';
  state = 'title';
  showTitle();
  hideLights();
  hideBanner();
  updateHud(player, pos, TOTAL_CARS, 0);
}

function startCountdown() {
  initAudio();
  hideTitle();
  state = 'countdown';
  countdownT = 0;
  lightStep = -1;
  showLights(-1);
}

function goRacing() {
  state = 'racing';
  hideLights();
  showBanner('GO!', 900);
  beep(880, 350);
}

// The auto-driver: steers for the inside of the coming corner, lifts for
// hairpins, flat out everywhere else. Used for staged screenshots.
function autoDrive() {
  const seg = segmentAt(track, player.z + 4 * SEGMENT_LENGTH);
  const ahead = segmentAt(track, player.z + 6 * SEGMENT_LENGTH);
  const steer = Math.max(-1, Math.min(1, (0 - player.x) * 3.5 - seg.curve * 0.06));
  const brake = Math.abs(ahead.curve) >= 5 && player.speed > MAX_SPEED * 0.55;
  return { steer, gas: !brake, brake };
}

function stepRace(dt, drive) {
  const seg = segmentUnder(track, player.z);
  stepPlayer(player, drive, seg, dt);
  for (const car of rivals) stepRival(car, track, player.z, player.lap, dt);
  for (const car of rivals) bumpCars(player, car);
  for (let i = 0; i < rivals.length; i++) {
    for (let j = i + 1; j < rivals.length; j++) bumpCars(rivals[i], rivals[j]);
  }
  const lapEvent = checkLap(player, track.totalLength);
  if (lapEvent === 'lap') {
    showBanner(`LAP ${player.lap}/3`, 1400);
    beep(660, 150);
  } else if (lapEvent === 'finish') {
    player.finishTime = raceTime;
    showBanner('FINISH!', 2500);
    beep(880, 400);
  }
  for (const car of rivals) {
    if (car.finished && !car.finishTime) car.finishTime = raceTime;
  }
  pos = racePosition(rivals, player, track.totalLength);
  raceTime += dt;
  spawnParticles(dt);
  updateParticles(dt);
  setEngine(player.speed / MAX_SPEED, player.drifting, state === 'racing');
}

function spawnParticles(dt) {
  const rearY = HEIGHT - 30;
  const rearX = WIDTH / 2 + player.steer * 26;
  if (player.drifting && player.speed > MAX_SPEED * 0.4) {
    for (let k = 0; k < 2; k++) {
      particles.push({
        x: rearX + (Math.random() - 0.5) * 180, y: rearY - Math.random() * 10,
        r: 9 + Math.random() * 8, life: 0.7, maxLife: 0.7, color: '#dddddd',
      });
    }
  }
  if (player.offroad && player.speed > MAX_SPEED * 0.3) {
    particles.push({
      x: rearX + (Math.random() - 0.5) * 220, y: rearY,
      r: 8 + Math.random() * 8, life: 0.5, maxLife: 0.5, color: '#b98a4e',
    });
  }
  if (particles.length > 90) particles.splice(0, particles.length - 90);
}

function updateParticles(dt) {
  for (const p of particles) {
    p.life -= dt;
    p.y -= 26 * dt;
    p.r += 6 * dt;
  }
  particles = particles.filter((p) => p.life > 0);
}

function renderFrame(time) {
  assignCarsToSegments(track, rivals);
  renderWorld(ctx, track, { playerZ: player.z, playerX: player.x, player, rivals, particles, time }, WIDTH, HEIGHT);
  updateHud(player, pos, TOTAL_CARS, raceTime);
  drawMinimap(track, outline, rivals, player);
}

// --- photo mode: stage one moment, freeze it, render it forever ------------
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  photoMode = shot;
  hideTitle();
  document.getElementById('results').style.display = 'none';
  if (shot === 'start') {
    state = 'countdown';
    lightStep = 1;
    showLights(1);
    stageRivals([1300, 1600, 1900, 2200, 2500, 2800]);
    rivals.forEach((car, i) => { car.speed = 0; car.lap = 1; car.x = i % 2 === 0 ? -0.5 : 0.5; });
  } else if (shot === 'race') {
    state = 'racing';
    hideLights();
    player.lap = 2;
    player.z = 88 * SEGMENT_LENGTH;
    player.x = 0.1;
    player.speed = MAX_SPEED * 0.70;
    stageRivals([-900, 1300, 1700, 2400, 3100, -1600]);
    for (let i = 0; i < 25; i++) stepRace(DT, autoDrive());
    raceTime = 68.4;
  } else if (shot === 'drift') {
    state = 'racing';
    hideLights();
    player.lap = 2;
    player.z = 86 * SEGMENT_LENGTH;
    player.x = -0.4;
    player.speed = MAX_SPEED * 0.68;
    stageRivals([-3200, -1800, -900, 1400, 2200, 3000]);
    for (let i = 0; i < 18; i++) {
      const drive = autoDrive();
      drive.steer = 1;
      drive.gas = true;
      drive.brake = false;
      stepRace(DT, drive);
    }
    raceTime = 71.2;
  } else if (shot === 'finish') {
    state = 'racing';
    hideLights();
    player.lap = 3;
    player.z = track.totalLength - 900;
    player.x = -0.2;
    player.speed = MAX_SPEED * 0.92;
    stageRivals([-4200, -2600, -1500, -700, 900, 2100]);
    showBanner('FINAL LAP', 0);
    raceTime = 142.8;
  }
  frozen = true;
  renderFrame(1.2);
  updateHud(player, pos, TOTAL_CARS, raceTime);
}

function stageRivals(offsets) {
  rivals.forEach((car, i) => {
    car.z = ((player.z + offsets[i]) % track.totalLength + track.totalLength) % track.totalLength;
    car.lap = player.lap;
    if (player.z + offsets[i] < 0) car.lap = Math.max(1, player.lap - 1);
    if (player.z + offsets[i] >= track.totalLength) car.lap = player.lap + 1;
    car.speed = MAX_SPEED * (0.72 + i * 0.02);
    car.x = i % 2 === 0 ? -0.5 : 0.5;
  });
  pos = racePosition(rivals, player, track.totalLength);
}

// --- live loop ---------------------------------------------------------------
let last = performance.now();
let acc = 0;

function loop(now) {
  requestAnimationFrame(loop);
  if (frozen) { renderFrame(1.2); return; }
  const frame = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += frame;
  while (acc >= DT) {
    acc -= DT;
    if (state === 'countdown') {
      countdownT += DT;
      const step = Math.min(2, Math.floor(countdownT / 0.7));
      if (step !== lightStep) {
        lightStep = step;
        showLights(step);
        beep(440, 140);
      }
      if (countdownT >= 2.1) goRacing();
    } else if (state === 'racing') {
      stepRace(DT, input.poll());
      if (player.finished && !finishShown) {
        finishShown = true;
        setTimeout(() => {
          state = 'finished';
          showResults(fullStandings(rivals, player, track.totalLength), player.finishTime);
        }, 2200);
      }
    }
  }
  renderFrame(now / 1000);
}

updateHud(player, pos, TOTAL_CARS, 0);
requestAnimationFrame(loop);
