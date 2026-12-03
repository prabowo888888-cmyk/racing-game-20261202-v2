// ai.js — the rival drivers. Each one chases its own racing line, brakes
// for the corner ahead, and — the part that keeps a race a race — rubber-bands
// toward the player so the field stays close for all three laps.

import { SEGMENT_LENGTH, segmentAt } from './track.js';
import { MAX_SPEED } from './physics.js';

const LOOKAHEAD = 4; // segments ahead the driver reads the corner from

// One step for one rival. `playerZ` is the player's road position on this
// lap, `playerLap` the player's lap, so the band knows who to chase.
export function stepRival(car, track, playerZ, playerLap, dt) {
  const seg = segmentAt(track, car.z);
  const ahead = segmentAt(track, car.z + LOOKAHEAD * SEGMENT_LENGTH);

  // Corner speed: a rival brakes for the bend it can see coming, harder for
  // a hairpin than a sweeper. Its grip stat decides how much speed it keeps.
  const cornerLimit = MAX_SPEED * (1 - Math.min(0.55, Math.abs(ahead.curve) * 0.085)) * car.grip;
  let target = Math.min(car.topSpeed, cornerLimit);

  // Rubber-band: fall behind and the car finds a little extra pace; pull
  // clear ahead and it eases off, so nobody ever disappears up the road.
  const carLapZ = (car.lap - 1) * track.totalLength + car.z;
  const playerLapZ = (playerLap - 1) * track.totalLength + playerZ;
  const gap = playerLapZ - carLapZ;
  if (gap > 2500) target *= 1.10;       // chasing: ten percent more
  else if (gap < -4500) target *= 0.90; // leading by miles: ease off

  const accel = target > car.speed ? MAX_SPEED / 5.2 * car.accel : -MAX_SPEED / 1.6;
  car.speed = Math.max(0, Math.min(MAX_SPEED, car.speed + accel * dt));

  // Racing line: drift toward the inside of the coming corner, with a
  // personal wobble so no two rivals trace the same line.
  const ideal = ahead.curve > 0.5 ? -0.45 : ahead.curve < -0.5 ? 0.45 : 0;
  const wobble = Math.sin(car.wobble + car.z * 0.00012) * 0.18;
  car.x += ((ideal + wobble) - car.x) * Math.min(1, dt * 1.6);

  car.z += car.speed * dt;
  if (car.z >= track.totalLength) {
    car.z -= track.totalLength;
    car.lap += 1;
    if (car.lap > 3) {
      car.finished = true;
      car.lap = 3;
      car.z = track.totalLength - 1;
      car.speed = Math.min(car.speed, MAX_SPEED * 0.45);
    }
  }
  car.drift = Math.abs(ahead.curve) > 4 && car.speed > MAX_SPEED * 0.55 ? 1 : 0;
  return car;
}

// Race order by total distance covered: lap first, then road position.
export function racePosition(rivals, player, trackLength) {
  const progress = (c) => (c.lap - 1) * trackLength + c.z;
  const playerProgress = (player.lap - 1) * trackLength + player.z;
  let pos = 1;
  for (const c of rivals) {
    if (progress(c) > playerProgress) pos += 1;
  }
  return pos;
}

export function fullStandings(cars, player, trackLength) {
  const rows = cars.slice(1).map((c) => ({ name: c.name, driver: c.driver, progress: (c.lap - 1) * trackLength + c.z, time: c.finishTime, you: false }));
  rows.push({ name: 'Aurora GT', driver: 'YOU', progress: (player.lap - 1) * trackLength + player.z, time: player.finishTime, you: true });
  rows.sort((a, b) => b.progress - a.progress);
  return rows;
}
