# Solstice Ridge GP

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/prabowo888888-cmyk/racing-game-20261202-v2/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/prabowo888888-cmyk/racing-game-20261202-v2/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A three-lap arcade racer that plays entirely in your browser, no downloads
and no network needed once the page is open. You drive the teal Aurora GT
around the Solstice Ridge Circuit at sunset: a fast opening sweeper, a
snapping S-curve, the Widow's Hairpin where braking early is the whole race,
a downhill drop, and a long flat-out straight back to a checkered finish
line.

## What it feels like to play

The road is drawn in pseudo-3D, so the corners rush at you the way they do
from a driver's seat. Six rivals share the track, each driving a different
machine — an open-wheel Comet, a pickup, a wedge, a hatch, a muscle car and
a buggy — and each with its own top speed and grip, so some pull away on
the straight while others reel you back in through the bends. Fall behind
and they find a little extra pace; build a gap and they ease off, which
keeps the pack bunched for all three laps instead of spreading out into a
parade.

Speed shows in the frame: white streaks whip past the edges of the screen
as you approach top speed, the car leans and puffs smoke when you throw it
into a drift, and dust kicks up if you run wide onto the grass. A row of
brake boards warns you before the hairpin, the countdown lights glow red,
red, then green, and the lap counter, position, speed and race time sit in
the corners of the screen where they never cover the road. A small map in
the bottom-left corner traces the circuit and shows every car as a dot.

## How to play

Open `game/index.html` in a desktop browser. Press Enter to start, steer
with the arrow keys or WASD, hold Up or W for the throttle and Down or S
to brake. M mutes the engine hum, R restarts the race. Finish three laps
and the results table shows where you placed.

## How it is built

The game is plain JavaScript with no libraries and no build step. The
source is split by job so each file does one thing: `track.js` defines the
circuit, `car.js` the seven machines, `physics.js` how cars move and bump,
`ai.js` how the rivals drive and stay close, `render.js` the pseudo-3D
road and the cars, `sprites.js` the trees, boards and grandstand,
`hud.js` the dashboard and minimap, `audio.js` the WebAudio engine note,
`input.js` the keyboard, and `main.js` the race itself. Everything the
game loads lives under `game/`, so it runs offline.

## License

MIT — see `LICENSE`.
