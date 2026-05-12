/**
 * Unit tests for CameraFollow module.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import {
  updateCameraFollow,
  CAMERA_DISTANCE,
  CAMERA_HEIGHT,
  LERP_FACTOR,
  resetOrbitAngle,
} from '../src/CameraFollow.js';

describe('CameraFollow', () => {
  let camera;

  beforeEach(() => {
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
    camera.position.set(0, 14, 30);
    resetOrbitAngle();
  });

  // --- Exports ---

  it('exports CAMERA_DISTANCE as a positive number', () => {
    expect(typeof CAMERA_DISTANCE).toBe('number');
    expect(CAMERA_DISTANCE).toBeGreaterThan(0);
  });

  it('exports CAMERA_HEIGHT as a positive number', () => {
    expect(typeof CAMERA_HEIGHT).toBe('number');
    expect(CAMERA_HEIGHT).toBeGreaterThan(0);
  });

  it('exports LERP_FACTOR as a number between 0 and 1', () => {
    expect(typeof LERP_FACTOR).toBe('number');
    expect(LERP_FACTOR).toBeGreaterThan(0);
    expect(LERP_FACTOR).toBeLessThanOrEqual(1);
  });

  // --- Camera movement toward target ---

  it('moves camera toward target position (character + offset)', () => {
    const charPos = new THREE.Vector3(10, 0, 0);
    const initialCamX = camera.position.x;

    updateCameraFollow(camera, charPos, 0.016);

    // Camera should have moved toward charPos.x (orbit angle=0 means offset is along +Z)
    expect(camera.position.x).toBeGreaterThan(initialCamX);
  });

  it('camera converges to character position + offset after many frames', () => {
    const charPos = new THREE.Vector3(5, 0, -10);
    // With orbit angle = 0, offset is (0, CAMERA_HEIGHT, CAMERA_DISTANCE)
    const targetX = charPos.x;
    const targetY = charPos.y + CAMERA_HEIGHT;
    const targetZ = charPos.z + CAMERA_DISTANCE;

    for (let i = 0; i < 500; i++) {
      updateCameraFollow(camera, charPos, 0.016);
    }

    expect(camera.position.x).toBeCloseTo(targetX, 1);
    expect(camera.position.y).toBeCloseTo(targetY, 1);
    expect(camera.position.z).toBeCloseTo(targetZ, 1);
  });

  it('camera stays at target when already at correct offset', () => {
    const charPos = new THREE.Vector3(0, 0, 10);
    camera.position.set(charPos.x, charPos.y + CAMERA_HEIGHT, charPos.z + CAMERA_DISTANCE);

    const before = camera.position.clone();
    updateCameraFollow(camera, charPos, 0.016);

    expect(camera.position.x).toBeCloseTo(before.x, 5);
    expect(camera.position.y).toBeCloseTo(before.y, 5);
    expect(camera.position.z).toBeCloseTo(before.z, 5);
  });

  // --- Lerp behavior ---

  it('single frame moves camera by LERP_FACTOR fraction of the gap', () => {
    const charPos = new THREE.Vector3(0, 0, 0);
    const targetX = charPos.x;
    const targetY = charPos.y + CAMERA_HEIGHT;
    const targetZ = charPos.z + CAMERA_DISTANCE;

    const initialPos = camera.position.clone();
    updateCameraFollow(camera, charPos, 0.016);

    const expectedX = initialPos.x + (targetX - initialPos.x) * LERP_FACTOR;
    const expectedY = initialPos.y + (targetY - initialPos.y) * LERP_FACTOR;
    const expectedZ = initialPos.z + (targetZ - initialPos.z) * LERP_FACTOR;

    expect(camera.position.x).toBeCloseTo(expectedX, 5);
    expect(camera.position.y).toBeCloseTo(expectedY, 5);
    expect(camera.position.z).toBeCloseTo(expectedZ, 5);
  });

  // --- LookAt behavior ---

  it('camera looks toward the character position', () => {
    const charPos = new THREE.Vector3(10, 0, -20);

    updateCameraFollow(camera, charPos, 0.016);

    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);

    // The lookAt target is (charPos.x, charPos.y + 1, charPos.z)
    const lookTarget = new THREE.Vector3(charPos.x, charPos.y + 1, charPos.z);
    const toChar = new THREE.Vector3().subVectors(lookTarget, camera.position).normalize();

    expect(direction.x).toBeCloseTo(toChar.x, 1);
    expect(direction.y).toBeCloseTo(toChar.y, 1);
    expect(direction.z).toBeCloseTo(toChar.z, 1);
  });

  // --- Character at origin ---

  it('works correctly when character is at origin', () => {
    const charPos = new THREE.Vector3(0, 0, 0);

    expect(() => updateCameraFollow(camera, charPos, 0.016)).not.toThrow();

    // Camera z should move toward CAMERA_DISTANCE (24) from starting 30
    expect(camera.position.z).toBeLessThan(30);
  });

  // --- Negative positions ---

  it('follows character at negative positions', () => {
    const charPos = new THREE.Vector3(-50, 0, -50);

    for (let i = 0; i < 500; i++) {
      updateCameraFollow(camera, charPos, 0.016);
    }

    expect(camera.position.x).toBeCloseTo(charPos.x, 1);
    expect(camera.position.z).toBeCloseTo(charPos.z + CAMERA_DISTANCE, 1);
  });
});
