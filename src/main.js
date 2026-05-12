/**
 * Main entry point for the Three.js Portfolio Neighborhood.
 *
 * Wires all components together: SceneManager, CharacterController,
 * BuildingManager, InputHandler, UIOverlay, InteriorRenderer,
 * InteriorCameraController, and CameraFollow.
 *
 * Manages the application state machine and animation loop.
 */

import { SceneManager } from './SceneManager.js';
import { CharacterController } from './CharacterController.js';
import { BuildingManager, BUILDING_CONFIGS } from './BuildingManager.js';
import { InputHandler } from './InputHandler.js';
import { UIOverlay } from './UIOverlay.js';
import { InteriorRenderer } from './InteriorRenderer.js';
import { InteriorCameraController } from './InteriorCameraController.js';
import { updateCameraFollow, initCameraOrbit } from './CameraFollow.js';
import portfolioData from './data/portfolioData.json';

export const AppState = {
  LOADING: 'loading',
  EXPLORING: 'exploring',
  ENTERING_BUILDING: 'entering_building',
  INSIDE_BUILDING: 'inside_building',
  EXITING_BUILDING: 'exiting_building',
};

let currentState = AppState.LOADING;
let activeBuildingId = null;
let previousTimestamp = 0;

// Component references (set during init)
let sceneManager = null;
let characterController = null;
let buildingManager = null;
let inputHandler = null;
let uiOverlay = null;
let interiorRenderer = null;
let interiorCameraController = null;

/** Interior wall meshes currently in the scene */
let interiorWallMeshes = [];

/**
 * Returns the current application state.
 */
export function getCurrentState() {
  return currentState;
}

/**
 * Sets the application state. Exported for testability.
 */
export function setCurrentState(state) {
  currentState = state;
}

/**
 * Returns the active building id (or null).
 */
export function getActiveBuildingId() {
  return activeBuildingId;
}

/**
 * Sets the active building id. Exported for testability.
 */
export function setActiveBuildingId(id) {
  activeBuildingId = id;
}

// ---------------------------------------------------------------------------
// State transition helpers
// ---------------------------------------------------------------------------

/**
 * Handles the action key press based on current state.
 */
function handleAction() {
  if (currentState === AppState.EXPLORING) {
    const nearbyId = buildingManager.getNearbyBuildingId();
    if (nearbyId) {
      enterBuilding(nearbyId);
    }
  } else if (currentState === AppState.INSIDE_BUILDING) {
    exitBuilding();
  }
}

/**
 * Triggers entry into a building — sets up interior walls and transitions camera.
 */
function enterBuilding(buildingId) {
  activeBuildingId = buildingId;
  characterController.setMovementEnabled(false);
  uiOverlay.hideEntryPrompt();

  // Create interior wall textures and add to scene
  const config = BUILDING_CONFIGS.find((c) => c.id === buildingId);
  if (config) {
    const textures = interiorRenderer.createWallTextures(buildingId, portfolioData);
    const meshes = interiorRenderer.createWallPlanes(config, textures);
    const scene = sceneManager.getScene();
    for (const mesh of meshes) {
      scene.add(mesh);
    }
    interiorWallMeshes = meshes;
  }

  // Delegate camera transition to BuildingManager
  buildingManager.enterBuilding(buildingId);
}

/**
 * Triggers exit from the current building — cleans up interior and transitions camera.
 */
function exitBuilding() {
  uiOverlay.hideExitButton();
  interiorCameraController.disable();

  // Delegate camera transition to BuildingManager
  buildingManager.exitBuilding();
}

/**
 * Called when BuildingManager finishes the enter transition.
 */
function onEnteredBuilding() {
  uiOverlay.showExitButton(() => exitBuilding());
  interiorCameraController.enable();
}

/**
 * Called when BuildingManager finishes the exit transition.
 */
function onExitedBuilding() {
  // Remove interior wall meshes from scene
  const scene = sceneManager.getScene();
  for (const mesh of interiorWallMeshes) {
    scene.remove(mesh);
    if (mesh.material.map) mesh.material.map.dispose();
    mesh.material.dispose();
    mesh.geometry.dispose();
  }
  interiorWallMeshes = [];

  activeBuildingId = null;
  characterController.setMovementEnabled(true);
}

// ---------------------------------------------------------------------------
// Animation loop
// ---------------------------------------------------------------------------

/**
 * Core animation loop. Called each frame via requestAnimationFrame.
 * @param {number} timestamp - High-resolution timestamp from rAF
 */
function animate(timestamp) {
  requestAnimationFrame(animate);

  const deltaTime = (timestamp - previousTimestamp) / 1000;
  previousTimestamp = timestamp;

  // Guard against large deltas (e.g. tab was backgrounded)
  if (deltaTime > 0.1 || deltaTime <= 0) return;

  const camera = sceneManager.getCamera();
  const renderer = sceneManager.getRenderer();
  const scene = sceneManager.getScene();

  switch (currentState) {
    case AppState.LOADING:
      // Loading is handled synchronously in init; this state is brief
      break;

    case AppState.EXPLORING: {
      // Update input → character → buildings → camera → render
      const moveVec = inputHandler.getMovementVector();
      characterController.update(deltaTime, moveVec);

      const charPos = characterController.getPosition();
      buildingManager.update(charPos, deltaTime);

      updateCameraFollow(camera, charPos, deltaTime);

      // Check for action key
      if (inputHandler.isActionPressed()) {
        handleAction();
      }
      break;
    }

    case AppState.ENTERING_BUILDING:
      // BuildingManager handles the camera transition
      buildingManager.update(characterController.getPosition(), deltaTime);
      break;

    case AppState.INSIDE_BUILDING:
      // Interior look-around
      interiorCameraController.update();

      // Check for action key (E to exit)
      if (inputHandler.isActionPressed()) {
        handleAction();
      }
      break;

    case AppState.EXITING_BUILDING:
      // BuildingManager handles the camera transition
      buildingManager.update(characterController.getPosition(), deltaTime);
      break;
  }

  // Render every frame regardless of state
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// Proximity change callback
// ---------------------------------------------------------------------------

/**
 * Called by BuildingManager when the character moves near/away from a building.
 */
function onProximityChange(buildingId, isNear) {
  if (isNear) {
    const config = BUILDING_CONFIGS.find((c) => c.id === buildingId);
    if (config) {
      uiOverlay.showEntryPrompt(config.label);
    }
  } else {
    uiOverlay.hideEntryPrompt();
  }
}

// ---------------------------------------------------------------------------
// State change callback for BuildingManager
// ---------------------------------------------------------------------------

/**
 * Wraps setState so we can hook into state transitions triggered by BuildingManager.
 */
function onStateChange(newState) {
  const prevState = currentState;
  currentState = newState;

  // Detect when BuildingManager completes transitions
  if (prevState === AppState.ENTERING_BUILDING && newState === AppState.INSIDE_BUILDING) {
    onEnteredBuilding();
  }
  if (prevState === AppState.EXITING_BUILDING && newState === AppState.EXPLORING) {
    onExitedBuilding();
  }
}

// ---------------------------------------------------------------------------
// WebGL detection
// ---------------------------------------------------------------------------

/**
 * Checks if WebGL is available.
 * @returns {boolean}
 */
function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (e) {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------

/**
 * Initializes the application — creates all components and starts the loop.
 */
function init() {
  const canvas = document.getElementById('app-canvas');
  const overlay = document.getElementById('overlay');

  if (!canvas || !overlay) return;

  // Create UI overlay first so we can show loading/fallback
  uiOverlay = new UIOverlay(overlay);

  // WebGL check
  if (!isWebGLAvailable()) {
    uiOverlay.showFallback();
    return;
  }

  // Show loading
  uiOverlay.showLoading(0);

  try {
    // Initialize scene
    sceneManager = new SceneManager(canvas);
    uiOverlay.showLoading(0.3);

    // Initialize character
    characterController = new CharacterController(sceneManager.getScene());
    characterController.clampToBounds({
      minX: -90,
      maxX: 90,
      minZ: -50,
      maxZ: 90,
    });
    uiOverlay.showLoading(0.5);

    // Initialize interior renderer
    interiorRenderer = new InteriorRenderer();

    // Initialize building manager with state hooks
    buildingManager = new BuildingManager(
      sceneManager.getScene(),
      sceneManager.getCamera(),
      portfolioData,
      {
        getState: () => currentState,
        setState: onStateChange,
        onProximityChange,
      }
    );
    uiOverlay.showLoading(0.7);

    // Initialize input handler
    inputHandler = new InputHandler();

    // Set up building collision boxes so the character can't walk through walls
    const collisionMargin = 0.8;
    const collisionBoxes = BUILDING_CONFIGS.map((config) => {
      const halfW = config.size.width / 2 + collisionMargin;
      const halfD = config.size.depth / 2 + collisionMargin;
      return {
        minX: config.position.x - halfW,
        maxX: config.position.x + halfW,
        minZ: config.position.z - halfD,
        maxZ: config.position.z + halfD,
      };
    });
    characterController.setCollisionBoxes(collisionBoxes);

    // Create touch controls for mobile
    if ('ontouchstart' in window) {
      inputHandler.createTouchControls(overlay);
    }
    uiOverlay.showLoading(0.9);

    // Initialize interior camera controller
    interiorCameraController = new InteriorCameraController(sceneManager.getCamera());

    // Initialize camera orbit controls for exploring mode
    initCameraOrbit(canvas);

    // All ready — transition to exploring
    uiOverlay.showLoading(1);
    uiOverlay.hideLoading();
    currentState = AppState.EXPLORING;

    // Start animation loop
    previousTimestamp = performance.now();
    requestAnimationFrame(animate);
  } catch (err) {
    console.error('Failed to initialize portfolio:', err);
    uiOverlay.showFallback();
  }
}

// Only auto-init when running in a browser (not during tests)
if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.getElementById('app-canvas')) {
  init();
}
