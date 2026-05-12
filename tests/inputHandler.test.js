/**
 * Unit tests for InputHandler.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { InputHandler } from '../src/InputHandler.js';

/** Helper to dispatch a keyboard event on window. */
function pressKey(key, type = 'keydown') {
  window.dispatchEvent(new KeyboardEvent(type, { key }));
}

describe('InputHandler', () => {
  let handler;

  beforeEach(() => {
    handler = new InputHandler();
  });

  afterEach(() => {
    handler.destroy();
  });

  // --- Movement vector from keyboard ---

  it('returns zero vector when no keys are pressed', () => {
    const v = handler.getMovementVector();
    expect(v.x).toBe(0);
    expect(v.z).toBe(0);
  });

  it('W key produces negative z (forward)', () => {
    pressKey('w');
    const v = handler.getMovementVector();
    expect(v.x).toBe(0);
    expect(v.z).toBeLessThan(0);
  });

  it('S key produces positive z (backward)', () => {
    pressKey('s');
    const v = handler.getMovementVector();
    expect(v.x).toBe(0);
    expect(v.z).toBeGreaterThan(0);
  });

  it('A key produces negative x (left)', () => {
    pressKey('a');
    const v = handler.getMovementVector();
    expect(v.x).toBeLessThan(0);
    expect(v.z).toBe(0);
  });

  it('D key produces positive x (right)', () => {
    pressKey('d');
    const v = handler.getMovementVector();
    expect(v.x).toBeGreaterThan(0);
    expect(v.z).toBe(0);
  });

  it('ArrowUp produces negative z', () => {
    pressKey('ArrowUp');
    const v = handler.getMovementVector();
    expect(v.z).toBeLessThan(0);
  });

  it('ArrowDown produces positive z', () => {
    pressKey('ArrowDown');
    const v = handler.getMovementVector();
    expect(v.z).toBeGreaterThan(0);
  });

  it('ArrowLeft produces negative x', () => {
    pressKey('ArrowLeft');
    const v = handler.getMovementVector();
    expect(v.x).toBeLessThan(0);
  });

  it('ArrowRight produces positive x', () => {
    pressKey('ArrowRight');
    const v = handler.getMovementVector();
    expect(v.x).toBeGreaterThan(0);
  });

  // --- Normalization ---

  it('diagonal movement is normalized (magnitude ≈ 1)', () => {
    pressKey('w');
    pressKey('d');
    const v = handler.getMovementVector();
    const mag = Math.sqrt(v.x * v.x + v.z * v.z);
    expect(mag).toBeCloseTo(1, 5);
  });

  it('single axis movement has magnitude 1', () => {
    pressKey('a');
    const v = handler.getMovementVector();
    const mag = Math.sqrt(v.x * v.x + v.z * v.z);
    expect(mag).toBeCloseTo(1, 5);
  });

  // --- Key release ---

  it('releasing a key removes it from the movement vector', () => {
    pressKey('w');
    pressKey('w', 'keyup');
    const v = handler.getMovementVector();
    expect(v.x).toBe(0);
    expect(v.z).toBe(0);
  });

  it('opposite keys cancel out to zero vector', () => {
    pressKey('w');
    pressKey('s');
    const v = handler.getMovementVector();
    expect(v.x).toBe(0);
    expect(v.z).toBe(0);
  });

  // --- Action key (one-shot) ---

  it('E key triggers action press', () => {
    pressKey('e');
    expect(handler.isActionPressed()).toBe(true);
  });

  it('Enter key triggers action press', () => {
    pressKey('Enter');
    expect(handler.isActionPressed()).toBe(true);
  });

  it('action press is consumed on read (one-shot)', () => {
    pressKey('e');
    handler.isActionPressed(); // consume
    expect(handler.isActionPressed()).toBe(false);
  });

  it('isActionPressed returns false when no action key was pressed', () => {
    expect(handler.isActionPressed()).toBe(false);
  });

  // --- Touch controls ---

  it('createTouchControls adds joystick and action button to container', () => {
    const container = document.createElement('div');
    handler.createTouchControls(container);

    const joystick = container.querySelector('.touch-joystick-area');
    const actionBtn = container.querySelector('.touch-action-btn');

    expect(joystick).not.toBeNull();
    expect(actionBtn).not.toBeNull();
  });

  it('touch action button sets action pressed', () => {
    const container = document.createElement('div');
    handler.createTouchControls(container);

    const actionBtn = container.querySelector('.touch-action-btn');
    // jsdom doesn't have the Touch constructor, so create a minimal TouchEvent
    const touchEvent = new Event('touchstart', { bubbles: true });
    touchEvent.touches = [{ identifier: 0, target: actionBtn, clientX: 0, clientY: 0 }];
    touchEvent.preventDefault = () => {};
    actionBtn.dispatchEvent(touchEvent);

    expect(handler.isActionPressed()).toBe(true);
  });

  // --- Destroy ---

  it('destroy clears all state and removes touch elements', () => {
    const container = document.createElement('div');
    handler.createTouchControls(container);

    handler.destroy();

    // Touch elements removed from container
    expect(container.querySelector('.touch-joystick-area')).toBeNull();
    expect(container.querySelector('.touch-action-btn')).toBeNull();

    // Keys no longer register
    pressKey('w');
    const v = handler.getMovementVector();
    expect(v.x).toBe(0);
    expect(v.z).toBe(0);
  });

  it('destroy works even without touch controls created', () => {
    expect(() => handler.destroy()).not.toThrow();
  });
});
