/**
 * CameraFollow — third-person camera follow logic with mouse orbit.
 *
 * Smoothly lerps the camera to an offset behind/above the character.
 * The player can orbit the camera around the character by holding
 * right-click and dragging, or by moving the mouse while holding shift.
 */

import * as THREE from 'three';

/** Distance behind the character */
export const CAMERA_DISTANCE = 18;

/** Height above the character */
export const CAMERA_HEIGHT = 6;

/** Smoothing factor for camera position lerp */
export const LERP_FACTOR = 0.08;

/** Current orbit angle (radians around Y axis). 0 = behind character (+Z direction) */
let orbitAngle = 0;

/** Mouse sensitivity for orbiting */
const ORBIT_SENSITIVITY = 0.004;

/** Whether the user is currently dragging to orbit */
let isDragging = false;

/**
 * Initializes mouse listeners for camera orbit.
 * Call once during app setup.
 */
export function initCameraOrbit(canvas) {
  canvas.addEventListener('mousedown', (e) => {
    // Right-click or middle-click to orbit
    if (e.button === 2 || e.button === 1) {
      isDragging = true;
      e.preventDefault();
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    if (isDragging) {
      orbitAngle -= e.movementX * ORBIT_SENSITIVITY;
    }
  });

  canvas.addEventListener('mouseup', (e) => {
    if (e.button === 2 || e.button === 1) {
      isDragging = false;
    }
  });

  canvas.addEventListener('mouseleave', () => {
    isDragging = false;
  });

  // Prevent context menu on right-click
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  // Also support scroll wheel to adjust orbit
  canvas.addEventListener('wheel', (e) => {
    orbitAngle -= e.deltaX * 0.002;
    e.preventDefault();
  }, { passive: false });
}

/**
 * Returns the current orbit angle (for testing).
 */
export function getOrbitAngle() {
  return orbitAngle;
}

/**
 * Resets the orbit angle (for testing).
 */
export function resetOrbitAngle() {
  orbitAngle = 0;
}

/**
 * Updates the camera position to follow the character with orbit support.
 *
 * @param {THREE.PerspectiveCamera} camera
 * @param {THREE.Vector3} characterPosition
 * @param {number} _deltaTime
 */
export function updateCameraFollow(camera, characterPosition, _deltaTime) {
  // Compute offset based on orbit angle
  const offsetX = Math.sin(orbitAngle) * CAMERA_DISTANCE;
  const offsetZ = Math.cos(orbitAngle) * CAMERA_DISTANCE;

  const targetX = characterPosition.x + offsetX;
  const targetY = characterPosition.y + CAMERA_HEIGHT;
  const targetZ = characterPosition.z + offsetZ;

  // Lerp camera position toward target
  camera.position.x += (targetX - camera.position.x) * LERP_FACTOR;
  camera.position.y += (targetY - camera.position.y) * LERP_FACTOR;
  camera.position.z += (targetZ - camera.position.z) * LERP_FACTOR;

  // Camera always looks at the character
  camera.lookAt(characterPosition.x, characterPosition.y + 1, characterPosition.z);
}
