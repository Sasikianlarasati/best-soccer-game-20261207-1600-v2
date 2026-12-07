// Keyboard and mouse, read by the game loop. Movement keys are WASD or the
// arrows; Space shoots toward the mouse (or straight ahead), X passes, Shift
// sprints, P pauses, M mutes, Enter starts, R restarts after full time.
// A mouse click on the pitch shoots; a click on a menu button presses it.
export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, inside: false, clicked: false, clickX: 0, clickY: 0 };
  const pressed = new Set(); // keys pressed since the last frame was read

  function keyName(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    return key === ' ' ? 'space' : key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['space', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!event.repeat) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.clicked = true;
  });

  return {
    /** A unit move vector from the held movement keys, or {x:0,y:0}. */
    move() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    sprint() {
      return keys.has('shift');
    },
    /** True once for a key pressed since the last call to takePresses. */
    takePresses() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
    shootHeld() {
      return keys.has('space');
    },
    mouse: {
      get x() {
        return mouse.x;
      },
      get y() {
        return mouse.y;
      },
      get inside() {
        return mouse.inside;
      },
      /** True once for a click since the last call to takeClick. */
      takeClick() {
        const was = mouse.clicked;
        mouse.clicked = false;
        return was ? { x: mouse.clickX, y: mouse.clickY } : null;
      },
    },
  };
}
