/**
 * InputHandler — captures keyboard and touch input, exposes a normalized
 * movement vector and a one-shot action press.
 *
 * Keyboard: WASD / Arrow keys for movement, E / Enter for interact.
 * Touch: Virtual joystick (bottom-left) + action button (bottom-right).
 */

export class InputHandler {
  constructor() {
    /** @type {Set<string>} Currently held keys (lowercase) */
    this._keys = new Set();

    /** Whether the action key was pressed since last read */
    this._actionPressed = false;

    // --- Touch state ---
    /** @type {{ x: number, z: number }} Joystick vector from touch */
    this._touchVector = { x: 0, z: 0 };
    this._joystickActive = false;
    this._joystickOrigin = { x: 0, y: 0 };

    // Bound handlers so we can remove them in destroy()
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
    }
  }

  // ---- Keyboard ----

  /** @param {KeyboardEvent} e */
  _handleKeyDown(e) {
    const key = e.key.toLowerCase();

    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      this._keys.add(key);
    }

    if (key === 'e' || key === 'enter') {
      this._actionPressed = true;
    }
  }

  /** @param {KeyboardEvent} e */
  _handleKeyUp(e) {
    this._keys.delete(e.key.toLowerCase());
  }

  // ---- Public API ----

  /**
   * Returns a normalized movement direction derived from active keys or touch.
   * @returns {{ x: number, z: number }}
   */
  getMovementVector() {
    let x = 0;
    let z = 0;

    // Keyboard contribution
    if (this._keys.has('a') || this._keys.has('arrowleft'))  x -= 1;
    if (this._keys.has('d') || this._keys.has('arrowright')) x += 1;
    if (this._keys.has('w') || this._keys.has('arrowup'))    z -= 1;
    if (this._keys.has('s') || this._keys.has('arrowdown'))  z += 1;

    // If touch joystick is active, use touch vector instead (last input wins)
    if (this._joystickActive) {
      x = this._touchVector.x;
      z = this._touchVector.z;
    }

    // Normalize so diagonal movement isn't faster
    const len = Math.sqrt(x * x + z * z);
    if (len > 0) {
      x /= len;
      z /= len;
    }

    return { x, z };
  }

  /**
   * Returns true if the interact key was pressed since the last call.
   * Consumes the press (one-shot).
   * @returns {boolean}
   */
  isActionPressed() {
    const pressed = this._actionPressed;
    this._actionPressed = false;
    return pressed;
  }

  // ---- Touch controls ----

  /**
   * Creates on-screen touch controls and appends them to `container`.
   * @param {HTMLElement} container
   */
  createTouchControls(container) {
    // --- Joystick (bottom-left) ---
    const joystickArea = document.createElement('div');
    joystickArea.className = 'touch-joystick-area';
    Object.assign(joystickArea.style, {
      position: 'absolute',
      left: '20px',
      bottom: '20px',
      width: '120px',
      height: '120px',
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.2)',
      border: '2px solid rgba(255,255,255,0.4)',
      touchAction: 'none',
    });

    const joystickKnob = document.createElement('div');
    joystickKnob.className = 'touch-joystick-knob';
    Object.assign(joystickKnob.style, {
      position: 'absolute',
      width: '40px',
      height: '40px',
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.6)',
      left: '40px',
      top: '40px',
      pointerEvents: 'none',
    });
    joystickArea.appendChild(joystickKnob);

    // Joystick touch handlers
    const onJoystickStart = (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = joystickArea.getBoundingClientRect();
      this._joystickOrigin = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
      this._joystickActive = true;
    };

    const onJoystickMove = (e) => {
      if (!this._joystickActive) return;
      e.preventDefault();
      const touch = e.touches[0];
      const rect = joystickArea.getBoundingClientRect();
      const radius = rect.width / 2;

      let dx = touch.clientX - this._joystickOrigin.x;
      let dy = touch.clientY - this._joystickOrigin.y;

      // Clamp to radius
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > radius) {
        dx = (dx / dist) * radius;
        dy = (dy / dist) * radius;
      }

      // Map to -1..1 range
      this._touchVector.x = dx / radius;
      this._touchVector.z = dy / radius; // screen-down = +z (forward in scene)

      // Move knob visually
      joystickKnob.style.left = `${40 + dx}px`;
      joystickKnob.style.top = `${40 + dy}px`;
    };

    const onJoystickEnd = (e) => {
      e.preventDefault();
      this._joystickActive = false;
      this._touchVector = { x: 0, z: 0 };
      joystickKnob.style.left = '40px';
      joystickKnob.style.top = '40px';
    };

    joystickArea.addEventListener('touchstart', onJoystickStart, { passive: false });
    joystickArea.addEventListener('touchmove', onJoystickMove, { passive: false });
    joystickArea.addEventListener('touchend', onJoystickEnd, { passive: false });
    joystickArea.addEventListener('touchcancel', onJoystickEnd, { passive: false });

    // --- Action button (bottom-right) ---
    const actionBtn = document.createElement('button');
    actionBtn.className = 'touch-action-btn';
    actionBtn.textContent = 'E';
    Object.assign(actionBtn.style, {
      position: 'absolute',
      right: '30px',
      bottom: '40px',
      width: '64px',
      height: '64px',
      borderRadius: '50%',
      background: 'rgba(255,200,50,0.7)',
      border: '2px solid rgba(255,255,255,0.6)',
      fontSize: '24px',
      fontWeight: 'bold',
      color: '#fff',
      touchAction: 'none',
      cursor: 'pointer',
    });

    actionBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this._actionPressed = true;
    }, { passive: false });

    container.appendChild(joystickArea);
    container.appendChild(actionBtn);

    // Store references for cleanup
    this._touchElements = [joystickArea, actionBtn];
    this._touchHandlers = [
      { el: joystickArea, type: 'touchstart', fn: onJoystickStart },
      { el: joystickArea, type: 'touchmove', fn: onJoystickMove },
      { el: joystickArea, type: 'touchend', fn: onJoystickEnd },
      { el: joystickArea, type: 'touchcancel', fn: onJoystickEnd },
    ];
  }

  /**
   * Removes all event listeners and touch DOM elements.
   */
  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
    }

    // Clean up touch controls
    if (this._touchElements) {
      this._touchElements.forEach((el) => el.remove());
      this._touchElements = null;
    }
    if (this._touchHandlers) {
      this._touchHandlers.forEach(({ el, type, fn }) => {
        el.removeEventListener(type, fn);
      });
      this._touchHandlers = null;
    }

    this._keys.clear();
    this._actionPressed = false;
    this._joystickActive = false;
    this._touchVector = { x: 0, z: 0 };
  }
}
