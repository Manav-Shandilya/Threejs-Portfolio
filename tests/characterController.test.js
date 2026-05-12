/**
 * Unit tests for CharacterController.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { CharacterController, MOVE_SPEED, DEFAULT_BOUNDS } from '../src/CharacterController.js';

describe('CharacterController', () => {
  let scene;
  let controller;

  beforeEach(() => {
    scene = new THREE.Scene();
    controller = new CharacterController(scene);
  });

  // --- Construction ---

  it('adds the character group to the scene', () => {
    const groups = scene.children.filter((c) => c instanceof THREE.Group);
    expect(groups.length).toBe(1);
  });

  it('character mesh is a THREE.Group', () => {
    expect(controller.getMesh()).toBeInstanceOf(THREE.Group);
  });

  it('character group contains body parts (at least 6: body, head, 2 arms, 2 legs)', () => {
    const parts = controller.getMesh().children;
    expect(parts.length).toBeGreaterThanOrEqual(6);
  });

  it('all body parts use BoxGeometry', () => {
    const parts = controller.getMesh().children;
    parts.forEach((part) => {
      expect(part.geometry).toBeInstanceOf(THREE.BoxGeometry);
    });
  });

  it('starts at a defined position on the road', () => {
    const pos = controller.getPosition();
    expect(pos).toBeInstanceOf(THREE.Vector3);
    expect(pos.x).toBe(0);
    expect(pos.z).toBe(40);
  });

  // --- getPosition returns a clone ---

  it('getPosition returns a clone, not a reference', () => {
    const pos1 = controller.getPosition();
    const pos2 = controller.getPosition();
    expect(pos1).not.toBe(pos2);
    expect(pos1.x).toBe(pos2.x);
  });

  // --- Idle animation ---

  it('idle animation bobs the character on y-axis', () => {
    // Run a few frames with no input
    controller.update(0.1, { x: 0, z: 0 });
    const y1 = controller.getMesh().position.y;

    controller.update(0.5, { x: 0, z: 0 });
    const y2 = controller.getMesh().position.y;

    // y values should differ due to sin bobbing
    expect(y1).not.toBe(y2);
  });

  it('character is not walking when stationary', () => {
    controller.update(0.016, { x: 0, z: 0 });
    expect(controller.isWalking()).toBe(false);
  });

  // --- Walk animation ---

  it('character is walking when given non-zero input', () => {
    controller.update(0.016, { x: 1, z: 0 });
    expect(controller.isWalking()).toBe(true);
  });

  it('walk animation oscillates limb rotations', () => {
    controller.update(0.1, { x: 0, z: -1 });
    const mesh = controller.getMesh();
    // Arms and legs should have non-zero x rotation during walk
    const leftArm = mesh.children[2]; // left arm
    const rightArm = mesh.children[3]; // right arm
    const leftLeg = mesh.children[4]; // left leg
    const rightLeg = mesh.children[5]; // right leg

    // After some animation time, limbs should have rotation
    controller.update(0.3, { x: 0, z: -1 });
    expect(leftArm.rotation.x).not.toBe(0);
    expect(rightArm.rotation.x).not.toBe(0);
    // Arms and legs swing in opposite directions
    expect(Math.sign(leftArm.rotation.x)).toBe(-Math.sign(rightArm.rotation.x));
    expect(Math.sign(leftLeg.rotation.x)).toBe(-Math.sign(rightLeg.rotation.x));
  });

  // --- Movement ---

  it('moves the character based on input vector and deltaTime', () => {
    const startPos = controller.getPosition();
    controller.update(1.0, { x: 1, z: 0 }); // 1 second, moving right
    const endPos = controller.getPosition();

    expect(endPos.x - startPos.x).toBeCloseTo(MOVE_SPEED, 1);
    expect(endPos.z).toBe(startPos.z);
  });

  it('moves in z direction correctly', () => {
    const startPos = controller.getPosition();
    controller.update(1.0, { x: 0, z: -1 }); // 1 second, moving forward
    const endPos = controller.getPosition();

    expect(endPos.z - startPos.z).toBeCloseTo(-MOVE_SPEED, 1);
  });

  it('movement scales with deltaTime', () => {
    const startPos = controller.getPosition();
    controller.update(0.5, { x: 1, z: 0 }); // half second
    const endPos = controller.getPosition();

    expect(endPos.x - startPos.x).toBeCloseTo(MOVE_SPEED * 0.5, 1);
  });

  // --- Facing direction ---

  it('character faces movement direction via Math.atan2', () => {
    controller.update(0.016, { x: 1, z: 0 }); // moving right
    const expectedRotation = Math.atan2(1, 0);
    expect(controller.getMesh().rotation.y).toBeCloseTo(expectedRotation);
  });

  it('character faces forward when moving in -z', () => {
    controller.update(0.016, { x: 0, z: -1 });
    const expectedRotation = Math.atan2(0, -1);
    expect(controller.getMesh().rotation.y).toBeCloseTo(expectedRotation);
  });

  it('character faces diagonal direction', () => {
    controller.update(0.016, { x: 1, z: 1 });
    const expectedRotation = Math.atan2(1, 1);
    expect(controller.getMesh().rotation.y).toBeCloseTo(expectedRotation);
  });

  // --- Movement enabled/disabled ---

  it('does not move when movement is disabled', () => {
    controller.setMovementEnabled(false);
    const startPos = controller.getPosition();
    controller.update(1.0, { x: 1, z: 0 });
    const endPos = controller.getPosition();

    expect(endPos.x).toBe(startPos.x);
    expect(endPos.z).toBe(startPos.z);
  });

  it('resumes movement when re-enabled', () => {
    controller.setMovementEnabled(false);
    controller.update(1.0, { x: 1, z: 0 });
    controller.setMovementEnabled(true);
    const startPos = controller.getPosition();
    controller.update(1.0, { x: 1, z: 0 });
    const endPos = controller.getPosition();

    expect(endPos.x).toBeGreaterThan(startPos.x);
  });

  // --- Boundary clamping ---

  it('clamps character within default bounds', () => {
    // Move far to the right (beyond default bounds)
    for (let i = 0; i < 100; i++) {
      controller.update(1.0, { x: 1, z: 0 });
    }
    const pos = controller.getPosition();
    expect(pos.x).toBeLessThanOrEqual(DEFAULT_BOUNDS.maxX);
  });

  it('clampToBounds sets custom bounds and clamps immediately', () => {
    const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
    controller.clampToBounds(bounds);
    const pos = controller.getPosition();
    // Starting z was 40, should be clamped to 5
    expect(pos.z).toBe(5);
  });

  it('character stays within custom bounds during movement', () => {
    controller.clampToBounds({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
    // Move far right
    for (let i = 0; i < 20; i++) {
      controller.update(1.0, { x: 1, z: 0 });
    }
    expect(controller.getPosition().x).toBeLessThanOrEqual(10);

    // Move far left
    for (let i = 0; i < 40; i++) {
      controller.update(1.0, { x: -1, z: 0 });
    }
    expect(controller.getPosition().x).toBeGreaterThanOrEqual(-10);
  });

  // --- Null/undefined input handling ---

  it('handles null inputState gracefully', () => {
    expect(() => controller.update(0.016, null)).not.toThrow();
  });

  it('handles undefined inputState gracefully', () => {
    expect(() => controller.update(0.016, undefined)).not.toThrow();
  });

  // --- Constructor without scene ---

  it('works without a scene argument', () => {
    const ctrl = new CharacterController(null);
    expect(ctrl.getMesh()).toBeInstanceOf(THREE.Group);
    expect(ctrl.getPosition()).toBeInstanceOf(THREE.Vector3);
  });
});
