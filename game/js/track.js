// track.js — the Solstice Ridge Circuit: one lap of tarmac with a shape you
// can recognise at a glance. Sections ease in and out of each curve and hill
// so the road flows instead of kinking. A segment is one slice of road;
// the renderer walks them from the camera outward.

export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2200;
export const TRACK_LAPS = 3;
export const DRAW_DISTANCE = 160;

const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);

// One section of road: how many segments it runs, how hard it bends
// (positive = right-hand bend), and how high it climbs or drops.
const SECTIONS = [
  { segments: 28, curve: 0, hill: 0 },    // start/finish straight
  { segments: 22, curve: 2, hill: 8 },    // Sunset Sweep, gentle right, rising
  { segments: 16, curve: -4, hill: 0 },   // Crimson S, first flick left
  { segments: 16, curve: 4, hill: -6 },   // Crimson S, snap back right
  { segments: 14, curve: 7, hill: 0 },    // Widow's Hairpin, brake early or else
  { segments: 24, curve: 0, hill: -14 },  // Ridge Drop, downhill straight
  { segments: 26, curve: -3, hill: 6 },   // Long left sweeper, climbing
  { segments: 10, curve: 5, hill: 0 },    // chicane, right
  { segments: 10, curve: -5, hill: 0 },   // chicane, left
  { segments: 34, curve: 0, hill: 0 },    // Sunset Straight, flat out
  { segments: 16, curve: 3, hill: 4 },    // final right, onto the straight
  { segments: 18, curve: 0, hill: 0 },    // home straight
];

export function buildTrack() {
  const segments = [];
  let x = 0;
  let dx = 0;
  let y = 0;
  for (const section of SECTIONS) {
    const startY = y;
    const endY = y + section.hill * 40;
    for (let n = 0; n < section.segments; n++) {
      const t = n / section.segments;
      const curve = easeInOut(0, section.curve, t);
      const segY = Math.round(easeInOut(startY, endY, t));
      segments.push(makeSegment(segments.length, curve, x, segY));
      x += dx;
      dx += curve;
      y = segY;
    }
  }
  // Close the loop: the last segment hands back to the start line, and each
  // segment's far edge takes the next segment's height so the road is smooth.
  const totalLength = segments.length * SEGMENT_LENGTH;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const next = segments[(i + 1) % segments.length];
    seg.p2.world.z = (seg.index + 1) * SEGMENT_LENGTH;
    seg.p1.world.z = seg.index * SEGMENT_LENGTH;
    seg.p2.world.y = next.p1.world.y;
    seg.p2.world.x = next.p1.world.x;
  }
  return { segments, totalLength };
}

function makeSegment(index, curve, x, y) {
  return {
    index,
    curve,
    p1: { world: { x, y, z: 0 }, camera: {}, screen: {} },
    p2: { world: { x, y, z: 0 }, camera: {}, screen: {} },
    sprites: [],
    cars: [],
    fog: 0,
    clip: 0,
    isFinish: index === 0,
    isBrakingZone: false,
  };
}

// Mark the two segments before every hard corner so the renderer can paint
// a red-and-white braking board at the roadside.
export function markBrakingZones(track) {
  const hard = track.segments.filter((s) => Math.abs(s.curve) >= 5);
  for (const seg of hard) {
    for (let back = 1; back <= 3; back++) {
      const i = (seg.index - back + track.segments.length) % track.segments.length;
      track.segments[i].isBrakingZone = true;
    }
  }
}

// A top-down outline of the circuit for the minimap: walk the segments and
// collect their world x/z, stretched to fill the minimap's box so the
// S-curves and the hairpin read at a glance.
export function trackOutline(track, width, height, pad) {
  const pts = track.segments.map((s) => ({ x: s.p1.world.x, z: s.p1.world.z }));
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  const sx = (width - pad * 2) / (maxX - minX || 1);
  const sz = (height - pad * 2) / (maxZ - minZ || 1);
  return pts.map((p) => ({
    x: pad + (p.x - minX) * sx,
    y: pad + (p.z - minZ) * sz,
  }));
}

export function segmentAt(track, z) {
  const n = track.segments.length;
  const i = Math.floor(z / SEGMENT_LENGTH) % n;
  return track.segments[(i + n) % n];
}
