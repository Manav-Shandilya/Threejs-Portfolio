/**
 * UIOverlay — manages HTML overlay elements for loading screen,
 * entry prompts, exit button, and WebGL fallback.
 *
 * All elements are appended to the #overlay container and styled
 * with inline CSS to match the playful neighborhood theme.
 */

export class UIOverlay {
  /**
   * @param {HTMLElement} container - The overlay container element (e.g. #overlay)
   */
  constructor(container) {
    this._container = container;

    // --- Loading screen ---
    this._loadingEl = document.createElement('div');
    this._loadingEl.id = 'loading-screen';
    Object.assign(this._loadingEl.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #74b9ff, #a29bfe)',
      zIndex: '100',
      transition: 'opacity 0.4s ease',
    });

    const title = document.createElement('div');
    title.textContent = 'Portfolio Neighborhood';
    Object.assign(title.style, {
      fontSize: '2rem',
      fontWeight: 'bold',
      color: '#fff',
      marginBottom: '1.5rem',
      textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    });
    this._loadingEl.appendChild(title);

    const barOuter = document.createElement('div');
    Object.assign(barOuter.style, {
      width: '260px',
      height: '18px',
      borderRadius: '9px',
      background: 'rgba(255,255,255,0.35)',
      overflow: 'hidden',
    });

    this._progressBar = document.createElement('div');
    this._progressBar.id = 'loading-progress';
    Object.assign(this._progressBar.style, {
      width: '0%',
      height: '100%',
      borderRadius: '9px',
      background: '#fdcb6e',
      transition: 'width 0.3s ease',
    });
    barOuter.appendChild(this._progressBar);
    this._loadingEl.appendChild(barOuter);

    this._container.appendChild(this._loadingEl);

    // --- Entry prompt ---
    this._promptEl = document.createElement('div');
    this._promptEl.id = 'entry-prompt';
    Object.assign(this._promptEl.style, {
      position: 'absolute',
      bottom: '80px',
      left: '50%',
      transform: 'translateX(-50%)',
      padding: '10px 24px',
      borderRadius: '12px',
      background: 'rgba(0,0,0,0.7)',
      color: '#fff',
      fontSize: '1.1rem',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      display: 'none',
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
      zIndex: '50',
    });
    this._container.appendChild(this._promptEl);

    // --- Exit button ---
    this._exitBtn = document.createElement('button');
    this._exitBtn.id = 'exit-button';
    this._exitBtn.textContent = '✕ Exit';
    this._exitBtn.setAttribute('aria-label', 'Exit building');
    Object.assign(this._exitBtn.style, {
      position: 'absolute',
      top: '20px',
      right: '20px',
      padding: '10px 20px',
      borderRadius: '8px',
      border: 'none',
      background: '#e17055',
      color: '#fff',
      fontSize: '1rem',
      fontWeight: 'bold',
      cursor: 'pointer',
      display: 'none',
      zIndex: '50',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    });
    this._exitBtn.addEventListener('mouseenter', () => {
      this._exitBtn.style.background = '#d63031';
    });
    this._exitBtn.addEventListener('mouseleave', () => {
      this._exitBtn.style.background = '#e17055';
    });
    this._container.appendChild(this._exitBtn);

    // --- WebGL fallback ---
    this._fallbackEl = document.createElement('div');
    this._fallbackEl.id = 'webgl-fallback';
    Object.assign(this._fallbackEl.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      width: '100%',
      height: '100%',
      display: 'none',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#2d3436',
      color: '#dfe6e9',
      fontSize: '1.2rem',
      textAlign: 'center',
      padding: '2rem',
      zIndex: '200',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    });
    this._fallbackEl.innerHTML =
      '<div style="font-size:2.5rem;margin-bottom:1rem;">😔</div>' +
      '<div style="font-weight:bold;margin-bottom:0.5rem;">WebGL Not Supported</div>' +
      '<div>Your browser does not support WebGL, which is required to view this portfolio.<br>Please try a modern browser like Chrome, Firefox, or Edge.</div>';
    this._container.appendChild(this._fallbackEl);

    /** @type {function|null} */
    this._onExit = null;
  }

  // --- Loading screen ---

  /**
   * Show or update the loading screen progress.
   * @param {number} progress - Value between 0 and 1
   */
  showLoading(progress) {
    this._loadingEl.style.display = 'flex';
    this._loadingEl.style.opacity = '1';
    const pct = Math.max(0, Math.min(1, progress)) * 100;
    this._progressBar.style.width = `${pct}%`;
  }

  /**
   * Hide the loading screen with a fade-out.
   */
  hideLoading() {
    this._loadingEl.style.opacity = '0';
    setTimeout(() => {
      this._loadingEl.style.display = 'none';
    }, 400);
  }

  // --- Entry prompt ---

  /**
   * Show the entry prompt for a building.
   * @param {string} buildingName
   */
  showEntryPrompt(buildingName) {
    this._promptEl.textContent = `Press E to enter ${buildingName}`;
    this._promptEl.style.display = 'block';
  }

  /**
   * Hide the entry prompt.
   */
  hideEntryPrompt() {
    this._promptEl.style.display = 'none';
  }

  // --- Exit button ---

  /**
   * Show the exit button. Optionally set a click handler.
   * @param {function} [onExit] - Callback when exit is clicked
   */
  showExitButton(onExit) {
    this._exitBtn.style.display = 'block';
    if (onExit) {
      // Remove previous listener if any
      if (this._onExit) {
        this._exitBtn.removeEventListener('click', this._onExit);
      }
      this._onExit = onExit;
      this._exitBtn.addEventListener('click', this._onExit);
    }
  }

  /**
   * Hide the exit button and remove its click handler.
   */
  hideExitButton() {
    this._exitBtn.style.display = 'none';
    if (this._onExit) {
      this._exitBtn.removeEventListener('click', this._onExit);
      this._onExit = null;
    }
  }

  // --- WebGL fallback ---

  /**
   * Show the WebGL-not-supported fallback message.
   */
  showFallback() {
    this._fallbackEl.style.display = 'flex';
  }

  // --- Getters for testing ---

  /** @returns {HTMLElement} */
  get loadingElement() {
    return this._loadingEl;
  }

  /** @returns {HTMLElement} */
  get progressBar() {
    return this._progressBar;
  }

  /** @returns {HTMLElement} */
  get promptElement() {
    return this._promptEl;
  }

  /** @returns {HTMLButtonElement} */
  get exitButton() {
    return this._exitBtn;
  }

  /** @returns {HTMLElement} */
  get fallbackElement() {
    return this._fallbackEl;
  }
}
