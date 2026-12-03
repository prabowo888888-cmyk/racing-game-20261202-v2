// sprites.js — dressing for the roadside: pines on the ridge, sponsor boards,
// a grandstand at the start line, brake boards before the hard corners and
// flags along the straight. Deterministic, so every run looks the same.

import { SEGMENT_LENGTH } from './track.js';

const BOARDS = ['SOLSTICE', 'RIDGE GP', 'AURORA', 'SUNSET 318', 'BRAKE!', 'PIT LANE'];

export function populateSprites(track) {
  const n = track.segments.length;
  for (let i = 0; i < n; i++) {
    const seg = track.segments[i];
    // Pines: scattered on both verges, denser where the road is straight.
    if (i % 3 === 0) seg.sprites.push({ type: 'tree', offset: -1.7 - ((i * 7) % 10) / 12 });
    if (i % 4 === 1) seg.sprites.push({ type: 'tree', offset: 1.7 + ((i * 11) % 10) / 12 });
    // Sponsor boards every dozen segments, alternating sides.
    if (i % 12 === 6) {
      seg.sprites.push({
        type: 'board',
        offset: i % 24 === 6 ? -1.9 : 1.9,
        text: BOARDS[(i / 12 | 0) % BOARDS.length],
      });
    }
    // Brake boards where the track told us to.
    if (seg.isBrakingZone && i % 2 === 0) seg.sprites.push({ type: 'brake', offset: 1.6 });
    // Flags down the long straight.
    if (i >= 140 && i < 174 && i % 4 === 0) {
      seg.sprites.push({ type: 'flag', offset: -1.6, color: i % 8 === 0 ? '#ffd23e' : '#19c8c8' });
    }
  }
  // Grandstand beside the start line, and flags to wave the cars off.
  track.segments[2].sprites.push({ type: 'stand', offset: -2.6 });
  track.segments[3].sprites.push({ type: 'stand', offset: -2.6 });
  track.segments[1].sprites.push({ type: 'flag', offset: 1.6, color: '#2eff5e' });
  track.segments[1].sprites.push({ type: 'flag', offset: -1.6, color: '#2eff5e' });
}

// Each frame, sort the rivals into the segments they are standing on so the
// renderer draws them in depth order with the road.
export function assignCarsToSegments(track, rivals) {
  for (const seg of track.segments) seg.cars.length = 0;
  for (const car of rivals) {
    const n = track.segments.length;
    const idx = ((Math.floor(car.z / SEGMENT_LENGTH) % n) + n) % n;
    track.segments[idx].cars.push(car);
  }
}
