// Keyboard + mouse input. Keys are tracked as a live set; the game reads
// intent (move vector, firing) from here every frame, so controls answer
// in the same frame the key goes down.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    // Edge-triggered presses: a keydown lands here and stays until the
    // game loop reads it at the end of the frame, so a quick tap can
    // never fall between two frames and be lost.
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, active: false };
    this._canvas = canvas;
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      const name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!e.repeat) this.pressed.add(name);
      this.keys.add(name);
      if (e.key === ' ') this.keys.add('Space');
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (e.key === ' ') this.keys.delete('Space');
    };
    this._onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.active = true;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.down = true;
    };
    this._onMouseUp = () => { this.mouse.down = false; };
    this._onBlur = () => { this.keys.clear(); this.mouse.down = false; };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  // Normalised movement vector from WASD / arrows. Zero when idle.
  // Diagonal movement is normalised so it is never faster than straight.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('a', 'ArrowLeft')) x -= 1;
    if (this.down('d', 'ArrowRight')) x += 1;
    if (this.down('w', 'ArrowUp')) y -= 1;
    if (this.down('s', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  get firing() {
    return this.down('Space') || this.mouse.down;
  }

  // Consume a one-shot key press (menus, restart, upgrades). Reads the
  // edge-triggered press set, so a tap between frames still counts.
  consume(...names) {
    for (const n of names) {
      if (this.pressed.has(n) || this.keys.has(n)) {
        this.pressed.delete(n);
        this.keys.delete(n);
        return true;
      }
    }
    return false;
  }

  // Called once per frame after the game has read its input: presses that
  // nobody consumed this frame are dropped, so they never fire twice.
  endFrame() {
    this.pressed.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this._canvas.removeEventListener('mousemove', this._onMouseMove);
    this._canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
  }
}
