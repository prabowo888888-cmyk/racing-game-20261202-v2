// physics.js — how cars move: throttle, braking, the pull of a corner, the
// drag of the grass, and the lap counter. One step is one 60th of a second.

import { SEGMENT_LENGTH, segmentAt } from './track.js';
import { CAR_LENGTH } from './car.js';

export const MAX_SPEED = 13000;      // world units per second at full chat
export const ACCEL = MAX_SPEED / 4.2;
export const BRAKE = -MAX_SPEED / 1.4;
export const DECEL = -MAX_SPEED / 6;
export const OFFROAD_DECEL = -MAX_SPEED / 1.8;
export const CENTRIFUGAL = 0.12;
export const STEER_RATE = 2.0;

export function makePlayerState() {
  return {
    z: 0, x: 0, speed: 0, lap: 1,
    steer: 0, drifting: false, offroad: false,
    raceTime: 0, finished: false, finishTime: 0,
  };
}

// Advance the player's car one step. `input` holds steer (-1..1), gas and
// brake booleans; `segment` is the road slice under the car.
export function stepPlayer(player, input, segment, dt) {
  const speedRatio = player.speed / MAX_SPEED;
  const dx = dt * STEER_RATE * speedRatio;

  // Steering is sharper at speed, and a hard steer at speed is a drift:
  // the car slides wide and scrubs speed, but looks the part.
  player.steer = input.steer;
  player.x += dx * input.steer;
  const hardSteer = Math.abs(input.steer) > 0.85 && speedRatio > 0.55;
  player.drifting = hardSteer && Math.abs(segment.curve) > 0.5;

  // A corner drags the car toward its outside edge; braking early keeps
  // you on the black stuff, arriving hot pushes you wide.
  player.x -= dx * speedRatio * segment.curve * CENTRIFUGAL;
  if (player.drifting) player.x -= dx * 0.35 * Math.sign(segment.curve || input.steer);

  if (input.gas) player.speed += ACCEL * dt;
  else if (input.brake) player.speed += BRAKE * dt;
  else player.speed += DECEL * dt;

  player.offroad = Math.abs(player.x) > 1;
  if (player.offroad) {
    if (player.speed > MAX_SPEED / 3.2) player.speed += OFFROAD_DECEL * dt;
    player.x = Math.max(-1.9, Math.min(1.9, player.x));
  }
  if (player.drifting) player.speed -= MAX_SPEED * 0.06 * dt;

  player.speed = Math.max(0, Math.min(MAX_SPEED, player.speed));
  player.z += player.speed * dt;
  return player;
}

// Keep two cars from driving through each other: the one behind loses speed
// and is nudged aside. Returns true when a bump happened.
export function bumpCars(a, b) {
  const dz = Math.abs(a.z - b.z);
  if (dz > CAR_LENGTH) return false;
  if (Math.abs(a.x - b.x) > 0.42) return false;
  const behind = a.z < b.z ? a : b;
  behind.speed *= 0.82;
  behind.x += behind === a ? -0.12 : 0.12;
  return true;
}

// Count laps from the road position; returns 'lap' when a lap line is crossed
// and 'finish' when the third lap ends.
export function checkLap(player, trackLength) {
  if (player.z >= trackLength) {
    player.z -= trackLength;
    player.lap += 1;
    if (player.lap > 3) {
      player.finished = true;
      return 'finish';
    }
    return 'lap';
  }
  return null;
}

export function kmh(speed) {
  return Math.round((speed / MAX_SPEED) * 318);
}

export function segmentUnder(track, z) {
  return segmentAt(track, z);
}
