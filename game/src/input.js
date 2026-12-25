// Keyboard and mouse state, with edge-triggered presses for actions.
export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false };

export function initInput(canvas, onFirstGesture) {
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k); onFirstGesture();
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.down = true; mouse.clicked = true; onFirstGesture();
  });
  addEventListener('mouseup', () => { mouse.down = false; });
}

export const down = (...ks) => ks.some(k => keys.has(k));
export const hit = (...ks) => ks.some(k => pressed.has(k));
export function endFrame() { pressed.clear(); mouse.clicked = false; }
