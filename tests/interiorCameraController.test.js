/**
 * Unit tests for InteriorCameraController.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import {
  InteriorCameraController,
  MAX_PITCH,
  MIN_PITCH,
  MOUSE_SENSITIVITY,
} from '../src/InteriorCameraController.js';

describe('InteriorCameraController', () => {
  let camera;
  let controller;

  beforeEach(() => {
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
    controller = new InteriorCameraController(camera);
  });

  afterEach(() => {
    controller.destroy();
  });

  it('starts disabled', () => {
    expect(controller.isEnabled()).toBe(false);
  });

  it('enable() activates the controller and resets angles', () => {
    controller.enable();
    expect(controller.isEnabled()).toBe(true);
    expect(controller.getYaw()).toBe(0);
    expect(controller.getPitch()).toBe(0);
  });

  it('disable() deactivates the controller', () => {
    controller.enable();
    controller.disable();
    expect(controller.isEnabled()).toBe(false);
  });

  it('ignores mouse movement when disabled', () => {
    fireMouseMove(100, 50);

    expect(controller.getYaw()).toBe(0);
    expect(controller.getPitch()).toBe(0);
  });

  /**
   * Helper: jsdom doesn't support movementX/Y in MouseEvent constructor,
   * so we create a plain Event and assign the properties manually.
   */
  function fireMouseMove(mx, my) {
    const event = new Event('mousemove');
    event.movementX = mx;
    event.movementY = my;
    window.dispatchEvent(event);
  }

  it('updates yaw and pitch from mouse movement when enabled', () => {
    controller.enable();

    fireMouseMove(100, 0);

    expect(controller.getYaw()).not.toBe(0);
    expect(controller.getYaw()).toBeCloseTo(-100 * MOUSE_SENSITIVITY, 5);
  });

  it('clamps pitch to MAX_PITCH', () => {
    controller.enable();

    // Large upward movement (negative movementY = look up = positive pitch)
    fireMouseMove(0, -10000);

    expect(controller.getPitch()).toBeLessThanOrEqual(MAX_PITCH);
    expect(controller.getPitch()).toBeCloseTo(MAX_PITCH, 5);
  });

  it('clamps pitch to MIN_PITCH', () => {
    controller.enable();

    // Large downward movement
    fireMouseMove(0, 10000);

    expect(controller.getPitch()).toBeGreaterThanOrEqual(MIN_PITCH);
    expect(controller.getPitch()).toBeCloseTo(MIN_PITCH, 5);
  });

  it('update() applies rotation to camera quaternion', () => {
    controller.enable();

    fireMouseMove(50, -30);

    const qBefore = camera.quaternion.clone();
    controller.update();
    const qAfter = camera.quaternion.clone();

    // Quaternion should have changed
    expect(qAfter.equals(qBefore)).toBe(false);
  });

  it('update() does nothing when disabled', () => {
    const qBefore = camera.quaternion.clone();
    controller.update();
    const qAfter = camera.quaternion.clone();

    expect(qAfter.equals(qBefore)).toBe(true);
  });

  it('destroy() removes event listeners without errors', () => {
    expect(() => controller.destroy()).not.toThrow();
  });
});
