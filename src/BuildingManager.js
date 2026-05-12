/**
 * BuildingManager — creates and manages the 6 portfolio buildings.
 *
 * Each building is a THREE.Group with exterior walls, roof, door opening,
 * colored material, and a label sprite above the entrance.
 *
 * Handles proximity detection, entry/exit camera transitions, and state guards.
 */

import * as THREE from 'three';
import { AppState } from './main.js';

/** Distance threshold for showing entry prompt */
export const PROXIMITY_THRESHOLD = 5;

/** Duration of camera transition in seconds */
export const TRANSITION_DURATION = 1.0;

/** Third-person camera offset behind/above the character */
export const CAMERA_OFFSET = new THREE.Vector3(0, 8, 12);

/** Configuration for all 6 portfolio buildings */
export const BUILDING_CONFIGS = [
  {
    id: 'contact',
    label: 'Contact',
    position: { x: -14, z: -28 },
    color: 0x4caf50,
    size: { width: 10, height: 7, depth: 10 },
  },
  {
    id: 'aboutme',
    label: 'About Me',
    position: { x: 14, z: -28 },
    color: 0x2196f3,
    size: { width: 10, height: 7, depth: 10 },
  },
  {
    id: 'projects',
    label: 'Projects',
    position: { x: -14, z: 0 },
    color: 0xff9800,
    size: { width: 10, height: 7, depth: 10 },
  },
  {
    id: 'skills',
    label: 'Skills',
    position: { x: 14, z: 0 },
    color: 0x9c27b0,
    size: { width: 10, height: 7, depth: 10 },
  },
  {
    id: 'experience',
    label: 'Experience',
    position: { x: -14, z: 28 },
    color: 0xf44336,
    size: { width: 10, height: 7, depth: 10 },
  },
  {
    id: 'education',
    label: 'Education',
    position: { x: 14, z: 28 },
    color: 0x607d8b,
    size: { width: 10, height: 7, depth: 10 },
  },
];

/**
 * Computes the entrance position for a building config.
 * The entrance is on the +z face: { x: config.position.x, z: config.position.z + depth/2 }
 */
export function getEntrancePosition(config) {
  return new THREE.Vector3(
    config.position.x,
    0,
    config.position.z + config.size.depth / 2
  );
}

export class BuildingManager {
  /**
   * @param {THREE.Scene} scene
   * @param {THREE.PerspectiveCamera} camera
   * @param {object} [portfolioData]
   * @param {object} [options]
   * @param {function} [options.getState] - Returns current AppState
   * @param {function} [options.setState] - Sets current AppState
   * @param {function} [options.onProximityChange] - Callback(buildingId, isNear) for UI prompts
   */
  constructor(scene, camera, portfolioData, options = {}) {
    this._scene = scene;
    this._camera = camera;
    this._portfolioData = portfolioData || null;
    this._currentBuilding = null;
    this._insideBuilding = false;
    this._nearbyBuildingId = null;

    // State management hooks
    this._getState = options.getState || (() => AppState.EXPLORING);
    this._setState = options.setState || (() => {});
    this._onProximityChange = options.onProximityChange || null;

    // Camera transition state
    this._transitioning = false;
    this._transitionProgress = 0;
    this._transitionFrom = new THREE.Vector3();
    this._transitionTo = new THREE.Vector3();
    this._transitionLookFrom = new THREE.Vector3();
    this._transitionLookTo = new THREE.Vector3();
    this._transitionCallback = null;

    // Store last known character position for exit
    this._lastCharacterPosition = new THREE.Vector3();

    /** @type {Map<string, THREE.Group>} */
    this.buildings = new Map();

    // Create all buildings from config
    for (const config of BUILDING_CONFIGS) {
      const building = this.createBuilding(config);
      this.buildings.set(config.id, building);
      if (scene) {
        scene.add(building);
      }
    }
  }

  /**
   * Factory method — creates a single building group from config.
   * @param {{ id: string, label: string, position: { x: number, z: number }, color: number, size: { width: number, height: number, depth: number } }} config
   * @returns {THREE.Group}
   */
  createBuilding(config) {
    const group = new THREE.Group();
    group.userData.id = config.id;
    group.userData.label = config.label;
    group.userData.config = config;

    const { width, height, depth } = config.size;

    // --- Walls ---
    const wallMat = new THREE.MeshLambertMaterial({ color: config.color });
    const wallGeo = new THREE.BoxGeometry(width, height, depth);
    const walls = new THREE.Mesh(wallGeo, wallMat);
    walls.position.y = height / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    group.add(walls);

    // --- Roof (flat slab, slightly wider, sitting flush on top of walls) ---
    const roofThickness = 0.4;
    const roofGeo = new THREE.BoxGeometry(width + 0.6, roofThickness, depth + 0.6);
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x8d6e63 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = height + roofThickness / 2;
    roof.castShadow = true;
    group.add(roof);

    // --- Door opening (dark rectangle on the front face) ---
    const doorWidth = 1.6;
    const doorHeight = 3;
    const doorGeo = new THREE.PlaneGeometry(doorWidth, doorHeight);
    const doorMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    const door = new THREE.Mesh(doorGeo, doorMat);
    // Position on the front face (+z side), slightly in front to avoid z-fighting
    door.position.set(0, doorHeight / 2, depth / 2 + 0.01);
    group.add(door);

    // --- Label sprite ---
    const sprite = this._createLabelSprite(config.label);
    sprite.position.set(0, height + 2, depth / 2);
    group.add(sprite);

    // Place the building in the world
    group.position.set(config.position.x, 0, config.position.z);

    return group;
  }

  /**
   * Creates a text sprite using CanvasTexture.
   * @param {string} text
   * @returns {THREE.Sprite}
   */
  _createLabelSprite(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // Background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      if (ctx.roundRect) {
        ctx.roundRect(0, 0, canvas.width, canvas.height, 12);
      } else {
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.fill();

      // Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(6, 1.5, 1);
    sprite.userData.labelText = text;

    return sprite;
  }

  /**
   * Checks proximity to building entrances and updates transition animations.
   * Called each frame.
   * @param {THREE.Vector3} characterPosition
   * @param {number} [deltaTime] - Time since last frame in seconds (needed for transitions)
   */
  update(characterPosition, deltaTime = 0) {
    // Update camera transition if active
    if (this._transitioning && deltaTime > 0) {
      this._updateTransition(deltaTime);
    }

    // Skip proximity checks during transitions or when inside
    const state = this._getState();
    if (
      state === AppState.ENTERING_BUILDING ||
      state === AppState.EXITING_BUILDING
    ) {
      return;
    }

    if (!characterPosition) return;

    // Store character position for later use in exit
    this._lastCharacterPosition.copy(characterPosition);

    // Only check proximity while exploring
    if (state !== AppState.EXPLORING) return;

    // Find the nearest building entrance within threshold
    let nearestId = null;
    let nearestDist = Infinity;

    for (const config of BUILDING_CONFIGS) {
      const entrance = getEntrancePosition(config);
      const dist = characterPosition.distanceTo(entrance);
      if (dist <= PROXIMITY_THRESHOLD && dist < nearestDist) {
        nearestDist = dist;
        nearestId = config.id;
      }
    }

    // Fire proximity change callback if state changed
    if (nearestId !== this._nearbyBuildingId) {
      // Moved away from previous building
      if (this._nearbyBuildingId !== null) {
        if (this._onProximityChange) {
          this._onProximityChange(this._nearbyBuildingId, false);
        }
      }
      // Moved near a new building
      if (nearestId !== null) {
        if (this._onProximityChange) {
          this._onProximityChange(nearestId, true);
        }
      }
      this._nearbyBuildingId = nearestId;
    }
  }

  /**
   * Returns the building id the character is currently near, or null.
   * @returns {string|null}
   */
  getNearbyBuildingId() {
    return this._nearbyBuildingId;
  }

  /**
   * Triggers entry into a building. Only allowed from EXPLORING state.
   * @param {string} buildingId
   */
  enterBuilding(buildingId) {
    const state = this._getState();
    if (state !== AppState.EXPLORING) return;

    const building = this.buildings.get(buildingId);
    if (!building) return;

    const config = building.userData.config;

    this._currentBuilding = building;
    this._setState(AppState.ENTERING_BUILDING);

    // Camera start: current position
    this._transitionFrom.copy(this._camera.position);

    // Camera end: inside the building center, at eye height
    this._transitionTo.set(
      config.position.x,
      config.size.height * 0.5,
      config.position.z
    );

    // Look target start: where camera is currently looking (character position)
    this._transitionLookFrom.copy(this._lastCharacterPosition);

    // Look target end: front wall (the +z face from inside)
    this._transitionLookTo.set(
      config.position.x,
      config.size.height * 0.5,
      config.position.z + config.size.depth / 2
    );

    this._transitionProgress = 0;
    this._transitioning = true;
    this._transitionCallback = () => {
      this._insideBuilding = true;
      this._setState(AppState.INSIDE_BUILDING);
    };
  }

  /**
   * Triggers exit from the current building. Only allowed from INSIDE_BUILDING state.
   */
  exitBuilding() {
    const state = this._getState();
    if (state !== AppState.INSIDE_BUILDING) return;
    if (!this._currentBuilding) return;

    this._setState(AppState.EXITING_BUILDING);

    // Camera start: current interior position
    this._transitionFrom.copy(this._camera.position);

    // Camera end: third-person offset behind the character
    this._transitionTo.copy(this._lastCharacterPosition).add(CAMERA_OFFSET);

    // Look target start: where camera is currently looking (front wall)
    const config = this._currentBuilding.userData.config;
    this._transitionLookFrom.set(
      config.position.x,
      config.size.height * 0.5,
      config.position.z + config.size.depth / 2
    );

    // Look target end: character position
    this._transitionLookTo.copy(this._lastCharacterPosition);

    this._transitionProgress = 0;
    this._transitioning = true;
    this._transitionCallback = () => {
      this._insideBuilding = false;
      this._currentBuilding = null;
      this._setState(AppState.EXPLORING);
    };
  }

  /**
   * Advances the camera transition animation.
   * @param {number} deltaTime
   */
  _updateTransition(deltaTime) {
    this._transitionProgress += deltaTime / TRANSITION_DURATION;

    if (this._transitionProgress >= 1) {
      this._transitionProgress = 1;
      this._transitioning = false;
    }

    const t = this._transitionProgress;

    // Lerp camera position
    this._camera.position.lerpVectors(this._transitionFrom, this._transitionTo, t);

    // Lerp look-at target
    const lookTarget = new THREE.Vector3().lerpVectors(
      this._transitionLookFrom,
      this._transitionLookTo,
      t
    );
    this._camera.lookAt(lookTarget);

    // Fire callback when transition completes
    if (!this._transitioning && this._transitionCallback) {
      const cb = this._transitionCallback;
      this._transitionCallback = null;
      cb();
    }
  }

  /**
   * Returns whether a camera transition is currently in progress.
   * @returns {boolean}
   */
  isTransitioning() {
    return this._transitioning;
  }

  /**
   * Returns the currently active building group, or null.
   * @returns {THREE.Group|null}
   */
  getCurrentBuilding() {
    return this._currentBuilding;
  }

  /**
   * Returns whether the player is inside a building.
   * @returns {boolean}
   */
  isInsideBuilding() {
    return this._insideBuilding;
  }
}
