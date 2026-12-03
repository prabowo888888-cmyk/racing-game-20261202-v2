// car.js — the seven cars of the Solstice Ridge grid. Each one is a different
// machine with its own silhouette, top speed and cornering grip, so the field
// feels like seven rivals, not seven copies of one car.

export const CAR_LENGTH = 420; // world units along the road

// body: the rear-view silhouette the renderer draws — 'gt', 'openwheel',
// 'pickup', 'hatch', 'muscle' or 'wedge'.
export const CARS = [
  { name: 'Aurora GT',   driver: 'YOU',    body: 'gt',        color: '#19c8c8', trim: '#0a5e5e', topSpeed: 12200, accel: 1.00, grip: 1.00, z: 0,    x: 0 },
  { name: 'Comet RS',    driver: 'Vex',    body: 'openwheel', color: '#e8352c', trim: '#7a0f0a', topSpeed: 12800, accel: 0.92, grip: 0.94, z: 2900, x: 0.55 },
  { name: 'Dune Runner', driver: 'Mara',   body: 'pickup',    color: '#f08a1d', trim: '#7a3c05', topSpeed: 11400, accel: 1.06, grip: 1.02, z: 2400, x: -0.55 },
  { name: 'Nebula 9',    driver: 'Iris',   body: 'wedge',     color: '#8a4de8', trim: '#3d1a78', topSpeed: 12500, accel: 0.96, grip: 1.05, z: 1900, x: 0.55 },
  { name: 'Tide Hatch',  driver: 'Kai',    body: 'hatch',     color: '#2f7de8', trim: '#0f3a7a', topSpeed: 11800, accel: 1.08, grip: 0.98, z: 1400, x: -0.55 },
  { name: 'Ember V8',    driver: 'Rook',   body: 'muscle',    color: '#e8b92f', trim: '#7a5a05', topSpeed: 12000, accel: 0.98, grip: 0.96, z: 900, x: 0.55 },
  { name: 'Moss Buggy',  driver: 'Fern',   body: 'pickup',    color: '#3fae4a', trim: '#14591f', topSpeed: 11200, accel: 1.10, grip: 1.04, z: 400, x: -0.55 },
];

export function freshGrid() {
  return CARS.map((c, i) => ({
    ...c,
    speed: 0,
    lap: 1,
    progress: 0,
    finished: false,
    finishTime: 0,
    drift: 0,
    wobble: i * 1.7,
  }));
}

// Where a car sits on the road, in road widths from the centre (-1..1).
export function carOffset(car) {
  return car.x;
}
