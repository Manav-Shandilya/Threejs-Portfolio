/**
 * CharacterController — manages the character mesh, animations, and movement.
 *
 * Builds a low-poly humanoid from BoxGeometry parts, handles idle/walk
 * animations, movement from input, facing direction, and boundary clamping.
 */

import * as THREE from 'three';

/** Movement speed in units per second */
export const MOVE_SPEED = 10;

/** Default neighborhood bounds */
export const DEFAULT_BOUNDS = {
  minX: -90,
  maxX: 90,
  minZ: -90,
  maxZ: 90,
};

export class CharacterController {
  /**
   * @param {THREE.Scene} scene — the scene to add the character to
   */
  constructor(scene) {
    this._movementEnabled = true;
    this._animationTime = 0;
    this._isWalking = false;
    this._bounds = { ...DEFAULT_BOUNDS };

    /** @type {Array<{minX: number, maxX: number, minZ: number, maxZ: number}>} */
    this._collisionBoxes = [];

    // Build the character mesh group
    this._group = new THREE.Group();
    this._buildMesh();

    // Starting position on the road
    this._group.position.set(0, 0, 40);

    if (scene) {
      scene.add(this._group);
    }
  }

  /**
   * Builds the low-poly humanoid from BoxGeometry parts.
   */
  _buildMesh() {
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x2196f3 }); // blue shirt
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffcc99 }); // skin tone
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x333333 }); // dark pants
    const shoeMat = new THREE.MeshLambertMaterial({ color: 0x222222 }); // shoes

    // Body (torso)
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 0.6), bodyMat);
    body.position.y = 1.8;
    body.castShadow = true;
    this._group.add(body);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), skinMat);
    head.position.y = 2.7;
    head.castShadow = true;
    this._group.add(head);

    // Left arm
    this._leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), skinMat);
    this._leftArm.position.set(-0.65, 1.8, 0);
    this._leftArm.geometry.translate(0, -0.5, 0); // pivot at shoulder
    this._leftArm.castShadow = true;
    this._group.add(this._leftArm);

    // Right arm
    this._rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), skinMat);
    this._rightArm.position.set(0.65, 1.8, 0);
    this._rightArm.geometry.translate(0, -0.5, 0); // pivot at shoulder
    this._rightArm.castShadow = true;
    this._group.add(this._rightArm);

    // Left leg
    this._leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1, 0.35), pantsMat);
    this._leftLeg.position.set(-0.25, 1.0, 0);
    this._leftLeg.geometry.translate(0, -0.5, 0); // pivot at hip
    this._leftLeg.castShadow = true;
    this._group.add(this._leftLeg);

    // Right leg
    this._rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1, 0.35), pantsMat);
    this._rightLeg.position.set(0.25, 1.0, 0);
    this._rightLeg.geometry.translate(0, -0.5, 0); // pivot at hip
    this._rightLeg.castShadow = true;
    this._group.add(this._rightLeg);
  }

  /**
   * Process movement and update animation each frame.
   * @param {number} deltaTime — seconds since last frame
   * @param {{ x: number, z: number }} inputState — movement vector from InputHandler
   */
  update(deltaTime, inputState) {
    if (!inputState) return;

    this._animationTime += deltaTime;

    const dx = inputState.x || 0;
    const dz = inputState.z || 0;
    const hasInput = Math.abs(dx) > 0.001 || Math.abs(dz) > 0.001;

    this._isWalking = hasInput && this._movementEnabled;

    // Apply movement
    if (this._isWalking) {
      this._group.position.x += dx * MOVE_SPEED * deltaTime;
      this._group.position.z += dz * MOVE_SPEED * deltaTime;

      // Face movement direction
      this._group.rotation.y = Math.atan2(dx, dz);

      // Resolve building collisions
      this._resolveCollisions();

      // Clamp to bounds
      this._clampPosition();
    }

    // Animate
    if (this._isWalking) {
      this._animateWalk();
    } else {
      this._animateIdle();
    }
  }

  /**
   * Idle animation: subtle y-axis bobbing.
   */
  _animateIdle() {
    const bob = Math.sin(this._animationTime * 2) * 0.05;
    this._group.position.y = bob;

    // Reset limb rotations
    this._leftArm.rotation.x = 0;
    this._rightArm.rotation.x = 0;
    this._leftLeg.rotation.x = 0;
    this._rightLeg.rotation.x = 0;
  }

  /**
   * Walk animation: limb oscillation synchronized with movement.
   */
  _animateWalk() {
    const swing = Math.sin(this._animationTime * 8) * 0.6;

    // Arms swing opposite to legs
    this._leftArm.rotation.x = swing;
    this._rightArm.rotation.x = -swing;
    this._leftLeg.rotation.x = -swing;
    this._rightLeg.rotation.x = swing;

    // Slight bob while walking
    this._group.position.y = Math.abs(Math.sin(this._animationTime * 8)) * 0.1;
  }

  /**
   * Clamp position within current bounds.
   */
  _clampPosition() {
    const pos = this._group.position;
    pos.x = Math.max(this._bounds.minX, Math.min(this._bounds.maxX, pos.x));
    pos.z = Math.max(this._bounds.minZ, Math.min(this._bounds.maxZ, pos.z));
  }

  /**
   * Resolves collisions against building bounding boxes by pushing the
   * character out along the axis of least penetration.
   */
  _resolveCollisions() {
    const pos = this._group.position;
    const charRadius = 0.5; // half-width of the character

    for (const box of this._collisionBoxes) {
      const charMinX = pos.x - charRadius;
      const charMaxX = pos.x + charRadius;
      const charMinZ = pos.z - charRadius;
      const charMaxZ = pos.z + charRadius;

      // Check AABB overlap
      if (charMaxX > box.minX && charMinX < box.maxX &&
          charMaxZ > box.minZ && charMinZ < box.maxZ) {
        // Compute penetration on each axis
        const overlapLeft = charMaxX - box.minX;
        const overlapRight = box.maxX - charMinX;
        const overlapFront = charMaxZ - box.minZ;
        const overlapBack = box.maxZ - charMinZ;

        const minOverlapX = Math.min(overlapLeft, overlapRight);
        const minOverlapZ = Math.min(overlapFront, overlapBack);

        // Push out along the axis with the smallest penetration
        if (minOverlapX < minOverlapZ) {
          pos.x += overlapLeft < overlapRight ? -overlapLeft : overlapRight;
        } else {
          pos.z += overlapFront < overlapBack ? -overlapFront : overlapBack;
        }
      }
    }
  }

  /**
   * Set building collision boxes that the character cannot walk through.
   * @param {Array<{minX: number, maxX: number, minZ: number, maxZ: number}>} boxes
   */
  setCollisionBoxes(boxes) {
    this._collisionBoxes = boxes || [];
  }

  /**
   * Returns the character's world position.
   * @returns {THREE.Vector3}
   */
  getPosition() {
    return this._group.position.clone();
  }

  /**
   * Returns the character's mesh group.
   * @returns {THREE.Group}
   */
  getMesh() {
    return this._group;
  }

  /**
   * Enable or disable character movement.
   * @param {boolean} enabled
   */
  setMovementEnabled(enabled) {
    this._movementEnabled = enabled;
  }

  /**
   * Returns whether the character is currently in the walking state.
   * @returns {boolean}
   */
  isWalking() {
    return this._isWalking;
  }

  /**
   * Set boundary limits for character movement.
   * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} bounds
   */
  clampToBounds(bounds) {
    this._bounds = { ...bounds };
    this._clampPosition();
  }
}
