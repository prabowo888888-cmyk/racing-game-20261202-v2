// input.js — keyboard state. Arrows or WASD to drive, Enter to start,
// R to restart, M to mute. One object, read fresh every frame.

export function makeInput() {
  const keys = {};
  const input = { steer: 0, gas: false, brake: false };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Enter' && input.onEnter) input.onEnter();
    if (e.key.toLowerCase() === 'r' && input.onRestart) input.onRestart();
    if (e.key.toLowerCase() === 'm' && input.onMute) input.onMute();
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  input.poll = () => {
    const left = keys['arrowleft'] || keys['a'];
    const right = keys['arrowright'] || keys['d'];
    input.steer = (right ? 1 : 0) - (left ? 1 : 0);
    input.gas = !!(keys['arrowup'] || keys['w']);
    input.brake = !!(keys['arrowdown'] || keys['s']);
    return input;
  };
  return input;
}
