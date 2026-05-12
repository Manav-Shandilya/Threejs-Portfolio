/**
 * InteriorCameraController — first-person look-around controls for building interiors.
 *
 * When enabled, mouse movement and touch drag rotate the camera.
 * Vertical rotation is clamped to prevent flipping.
 */

import * as THREE from 'three';

/** Maximum vertical angle (radians) — looking up */
export const MAX_PITCH = Math.PI / 3;   // 60°

/** Minimum vertical angle (radians) — looking down */
export const MIN_PITCH = -Math.PI / 3;  // -60°

/** Mouse sensitivity (radians per pixel) */
export const MOUSE_SENSITIVITY = 0.003;

/** Touch sensitivity (radians per pixel) */
export const TOUCH_SENSITIVITY = 0.005;

export class InteriorCameraController {
  /**
   * @param {THREE.PerspectiveCamera} camera
   */
  constructor(camera) {
    this._camera = camera;
    this._enabled = false;

    // Euler angles for look-around
    this._yaw = 0;    // horizontal rotation (around Y axis)
    this._pitch = 0;  // vertical rotation (around X axis)

    // Touch tracking
    this._touchActive = false;
    this._lastTouchX = 0;
    this._lastTouchY = 0;

    // Bind handlers for cleanup
    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onTouchStart = this._handleTouchStart.bind(this);
    this._onTouchMove = this._handleTouchMove.bind(this);
    this._onTouchEnd = this._handleTouchEnd.bind(this);

    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', this._onMouseMove);
      window.addEventListener('touchstart', this._onTouchStart, { passive: false });
      window.addEventListener('touchmove', this._onTouchMove, { passive: false });
      window.addEventListener('touchend', this._onTouchEnd);
      window.addEventListener('touchcancel', this._onTouchEnd);
    }
  }

  /**
   * Enables look-around and resets angles to face a given direction.
   * Call this when entering a building.
   */
  enable() {
    this._enabled = true;
    this._yaw = 0;
    this._pitch = 0;
  }

  /**
   * Disables look-around. Call this when exiting a building.
   */
  disable() {
    this._enabled = false;
    this._touchActive = false;
  }

  /**
   * Returns whether the controller is currently active.
   * @returns {boolean}
   */
  isEnabled() {
    return this._enabled;
  }

  /**
   * Returns the current yaw angle in radians.
   * @returns {number}
   */
  getYaw() {
    return this._yaw;
  }

  /**
   * Returns the current pitch angle in radians.
   * @returns {number}
   */
  getPitch() {
    return this._pitch;
  }

  /**
   * Applies the current yaw/pitch to the camera rotation.
   * Call this each frame while inside a building.
   */
  update() {
    if (!this._enabled) return;

    // Build a quaternion from yaw and pitch
    const euler = new THREE.Euler(this._pitch, this._yaw, 0, 'YXZ');
    this._camera.quaternion.setFromEuler(euler);
  }

  // ---- Mouse ----

  /** @param {MouseEvent} e */
  _handleMouseMove(e) {
    if (!this._enabled) return;

    this._yaw -= e.movementX * MOUSE_SENSITIVITY;
    this._pitch -= e.movementY * MOUSE_SENSITIVITY;
    this._pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, this._pitch));
  }

  // ---- Touch ----

  /** @param {TouchEvent} e */
  _handleTouchStart(e) {
    if (!this._enabled) return;
    // Use the first touch for look-around
    const touch = e.touches[0];
    this._touchActive = true;
    this._lastTouchX = touch.clientX;
    this._lastTouchY = touch.clientY;
  }

  /** @param {TouchEvent} e */
  _handleTouchMove(e) {
    if (!this._enabled || !this._touchActive) return;
    e.preventDefault();

    const touch = e.touches[0];
    const dx = touch.clientX - this._lastTouchX;
    const dy = touch.clientY - this._lastTouchY;

    this._yaw -= dx * TOUCH_SENSITIVITY;
    this._pitch -= dy * TOUCH_SENSITIVITY;
    this._pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, this._pitch));

    this._lastTouchX = touch.clientX;
    this._lastTouchY = touch.clientY;
  }

  /** @param {TouchEvent} _e */
  _handleTouchEnd(_e) {
    this._touchActive = false;
  }

  /**
   * Removes all event listeners.
   */
  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('mousemove', this._onMouseMove);
      window.removeEventListener('touchstart', this._onTouchStart);
      window.removeEventListener('touchmove', this._onTouchMove);
      window.removeEventListener('touchend', this._onTouchEnd);
      window.removeEventListener('touchcancel', this._onTouchEnd);
    }
    this._enabled = false;
    this._touchActive = false;
  }
}
