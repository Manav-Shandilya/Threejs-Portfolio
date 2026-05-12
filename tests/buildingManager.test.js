/**
 * Unit tests for BuildingManager.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as THREE from 'three';
import {
  BuildingManager,
  BUILDING_CONFIGS,
  PROXIMITY_THRESHOLD,
  TRANSITION_DURATION,
  CAMERA_OFFSET,
  getEntrancePosition,
} from '../src/BuildingManager.js';
import { AppState } from '../src/main.js';

describe('BuildingManager', () => {
  let scene;
  let camera;
  let manager;

  beforeEach(() => {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
    manager = new BuildingManager(scene, camera);
  });

  // --- BUILDING_CONFIGS ---

  it('BUILDING_CONFIGS has exactly 6 entries', () => {
    expect(BUILDING_CONFIGS).toHaveLength(6);
  });

  it('each config has required fields: id, label, position, color, size', () => {
    for (const cfg of BUILDING_CONFIGS) {
      expect(cfg).toHaveProperty('id');
      expect(cfg).toHaveProperty('label');
      expect(cfg).toHaveProperty('position.x');
      expect(cfg).toHaveProperty('position.z');
      expect(typeof cfg.color).toBe('number');
      expect(cfg).toHaveProperty('size.width');
      expect(cfg).toHaveProperty('size.height');
      expect(cfg).toHaveProperty('size.depth');
    }
  });

  it('all config ids are unique', () => {
    const ids = BUILDING_CONFIGS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('configs include all 6 portfolio sections', () => {
    const ids = BUILDING_CONFIGS.map((c) => c.id);
    expect(ids).toContain('education');
    expect(ids).toContain('experience');
    expect(ids).toContain('projects');
    expect(ids).toContain('skills');
    expect(ids).toContain('contact');
    expect(ids).toContain('aboutme');
  });

  it('buildings are placed 3 per side of the road (negative x and positive x)', () => {
    const leftSide = BUILDING_CONFIGS.filter((c) => c.position.x < 0);
    const rightSide = BUILDING_CONFIGS.filter((c) => c.position.x > 0);
    expect(leftSide).toHaveLength(3);
    expect(rightSide).toHaveLength(3);
  });

  // --- Constructor ---

  it('creates exactly 6 buildings in the scene', () => {
    const buildingGroups = scene.children.filter(
      (c) => c instanceof THREE.Group && c.userData.id
    );
    expect(buildingGroups).toHaveLength(6);
  });

  it('stores all 6 buildings in the buildings map', () => {
    expect(manager.buildings.size).toBe(6);
  });

  it('each building is accessible by its id', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const building = manager.buildings.get(cfg.id);
      expect(building).toBeDefined();
      expect(building).toBeInstanceOf(THREE.Group);
    }
  });

  // --- createBuilding factory ---

  it('each building group has userData.id matching config', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const building = manager.buildings.get(cfg.id);
      expect(building.userData.id).toBe(cfg.id);
    }
  });

  it('each building group has userData.label matching config', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const building = manager.buildings.get(cfg.id);
      expect(building.userData.label).toBe(cfg.label);
    }
  });

  it('each building is positioned at its config position', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const building = manager.buildings.get(cfg.id);
      expect(building.position.x).toBe(cfg.position.x);
      expect(building.position.z).toBe(cfg.position.z);
    }
  });

  it('each building contains walls (BoxGeometry mesh)', () => {
    for (const [, building] of manager.buildings) {
      const walls = building.children.find(
        (c) => c instanceof THREE.Mesh && c.geometry instanceof THREE.BoxGeometry
      );
      expect(walls).toBeDefined();
    }
  });

  it('wall color matches config color for each building', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const building = manager.buildings.get(cfg.id);
      const walls = building.children.find(
        (c) =>
          c instanceof THREE.Mesh &&
          c.geometry instanceof THREE.BoxGeometry &&
          c.material.color
      );
      expect(walls.material.color.getHex()).toBe(cfg.color);
    }
  });

  it('each building has a roof', () => {
    for (const [, building] of manager.buildings) {
      const meshes = building.children.filter(
        (c) => c instanceof THREE.Mesh && c.geometry instanceof THREE.BoxGeometry
      );
      expect(meshes.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('each building has a door (PlaneGeometry mesh)', () => {
    for (const [, building] of manager.buildings) {
      const door = building.children.find(
        (c) => c instanceof THREE.Mesh && c.geometry instanceof THREE.PlaneGeometry
      );
      expect(door).toBeDefined();
    }
  });

  // --- Label sprites ---

  it('each building has a label sprite', () => {
    for (const [, building] of manager.buildings) {
      const sprite = building.children.find((c) => c instanceof THREE.Sprite);
      expect(sprite).toBeDefined();
    }
  });

  it('label sprite text matches the building label', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const building = manager.buildings.get(cfg.id);
      const sprite = building.children.find((c) => c instanceof THREE.Sprite);
      expect(sprite.userData.labelText).toBe(cfg.label);
    }
  });

  it('label sprite is positioned above the building', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const building = manager.buildings.get(cfg.id);
      const sprite = building.children.find((c) => c instanceof THREE.Sprite);
      expect(sprite.position.y).toBeGreaterThan(cfg.size.height);
    }
  });

  it('label sprite has a SpriteMaterial with a map (CanvasTexture)', () => {
    for (const [, building] of manager.buildings) {
      const sprite = building.children.find((c) => c instanceof THREE.Sprite);
      expect(sprite.material).toBeInstanceOf(THREE.SpriteMaterial);
      expect(sprite.material.map).toBeDefined();
    }
  });

  // --- Accessor methods ---

  it('getCurrentBuilding returns null initially', () => {
    expect(manager.getCurrentBuilding()).toBeNull();
  });

  it('isInsideBuilding returns false initially', () => {
    expect(manager.isInsideBuilding()).toBe(false);
  });

  // --- Constructor without scene ---

  it('works without a scene (buildings created but not added)', () => {
    const mgr = new BuildingManager(null, camera);
    expect(mgr.buildings.size).toBe(6);
  });

  // --- Exported constants ---

  it('PROXIMITY_THRESHOLD is 5', () => {
    expect(PROXIMITY_THRESHOLD).toBe(5);
  });

  it('TRANSITION_DURATION is 1 second', () => {
    expect(TRANSITION_DURATION).toBe(1.0);
  });

  it('CAMERA_OFFSET is defined', () => {
    expect(CAMERA_OFFSET).toBeInstanceOf(THREE.Vector3);
  });

  // --- getEntrancePosition ---

  it('getEntrancePosition returns correct position for a config', () => {
    const config = BUILDING_CONFIGS[0]; // education: x=-10, z=-20, depth=8
    const entrance = getEntrancePosition(config);
    expect(entrance.x).toBe(config.position.x);
    expect(entrance.z).toBe(config.position.z + config.size.depth / 2);
    expect(entrance.y).toBe(0);
  });

  it('getEntrancePosition works for all configs', () => {
    for (const cfg of BUILDING_CONFIGS) {
      const entrance = getEntrancePosition(cfg);
      expect(entrance.x).toBe(cfg.position.x);
      expect(entrance.z).toBe(cfg.position.z + cfg.size.depth / 2);
    }
  });
});

// --- Proximity Detection ---

describe('BuildingManager - Proximity Detection', () => {
  let scene, camera, manager, state, proximityCalls;

  beforeEach(() => {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
    state = AppState.EXPLORING;
    proximityCalls = [];

    manager = new BuildingManager(scene, camera, null, {
      getState: () => state,
      setState: (s) => { state = s; },
      onProximityChange: (id, isNear) => { proximityCalls.push({ id, isNear }); },
    });
  });

  it('getNearbyBuildingId returns null when far from all buildings', () => {
    manager.update(new THREE.Vector3(100, 0, 100));
    expect(manager.getNearbyBuildingId()).toBeNull();
  });

  it('detects proximity when character is near a building entrance', () => {
    // Education entrance is at (-10, 0, -16)
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
    expect(manager.getNearbyBuildingId()).toBe('education');
  });

  it('detects proximity at exactly the threshold distance', () => {
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    // Move exactly PROXIMITY_THRESHOLD away in x
    const pos = entrance.clone();
    pos.x += PROXIMITY_THRESHOLD;
    manager.update(pos);
    expect(manager.getNearbyBuildingId()).toBe('education');
  });

  it('does not detect proximity just beyond threshold', () => {
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    const pos = entrance.clone();
    pos.x += PROXIMITY_THRESHOLD + 0.1;
    manager.update(pos);
    expect(manager.getNearbyBuildingId()).toBeNull();
  });

  it('fires onProximityChange(id, true) when entering proximity', () => {
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
    expect(proximityCalls).toEqual([{ id: 'education', isNear: true }]);
  });

  it('fires onProximityChange(id, false) when leaving proximity', () => {
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
    proximityCalls.length = 0;

    manager.update(new THREE.Vector3(100, 0, 100));
    expect(proximityCalls).toEqual([{ id: 'education', isNear: false }]);
  });

  it('fires both leave and enter when switching between buildings', () => {
    const entrance1 = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance1.clone());
    proximityCalls.length = 0;

    const entrance2 = getEntrancePosition(BUILDING_CONFIGS[1]);
    manager.update(entrance2.clone());
    expect(proximityCalls).toEqual([
      { id: 'education', isNear: false },
      { id: 'experience', isNear: true },
    ]);
  });

  it('does not fire callback when staying near the same building', () => {
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
    proximityCalls.length = 0;

    // Slightly different position, still near
    const pos = entrance.clone();
    pos.x += 1;
    manager.update(pos);
    expect(proximityCalls).toHaveLength(0);
  });

  it('does not check proximity during ENTERING_BUILDING state', () => {
    state = AppState.ENTERING_BUILDING;
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
    expect(manager.getNearbyBuildingId()).toBeNull();
    expect(proximityCalls).toHaveLength(0);
  });

  it('does not check proximity during EXITING_BUILDING state', () => {
    state = AppState.EXITING_BUILDING;
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
    expect(manager.getNearbyBuildingId()).toBeNull();
  });

  it('does not check proximity during INSIDE_BUILDING state', () => {
    state = AppState.INSIDE_BUILDING;
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
    expect(manager.getNearbyBuildingId()).toBeNull();
  });

  it('handles null characterPosition gracefully', () => {
    expect(() => manager.update(null)).not.toThrow();
  });

  it('handles undefined characterPosition gracefully', () => {
    expect(() => manager.update(undefined)).not.toThrow();
  });
});

// --- State Transitions ---

describe('BuildingManager - State Transitions', () => {
  let scene, camera, manager, state;

  beforeEach(() => {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
    camera.position.set(0, 8, 12);
    state = AppState.EXPLORING;

    manager = new BuildingManager(scene, camera, null, {
      getState: () => state,
      setState: (s) => { state = s; },
    });

    // Set a character position near education building
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
  });

  it('enterBuilding sets state to ENTERING_BUILDING', () => {
    manager.enterBuilding('education');
    expect(state).toBe(AppState.ENTERING_BUILDING);
  });

  it('enterBuilding sets currentBuilding', () => {
    manager.enterBuilding('education');
    expect(manager.getCurrentBuilding()).not.toBeNull();
    expect(manager.getCurrentBuilding().userData.id).toBe('education');
  });

  it('enterBuilding starts a camera transition', () => {
    manager.enterBuilding('education');
    expect(manager.isTransitioning()).toBe(true);
  });

  it('enterBuilding is ignored when not in EXPLORING state', () => {
    state = AppState.INSIDE_BUILDING;
    manager.enterBuilding('education');
    expect(manager.getCurrentBuilding()).toBeNull();
    expect(manager.isTransitioning()).toBe(false);
  });

  it('enterBuilding is ignored during ENTERING_BUILDING state', () => {
    state = AppState.ENTERING_BUILDING;
    manager.enterBuilding('education');
    expect(manager.isTransitioning()).toBe(false);
  });

  it('enterBuilding is ignored during EXITING_BUILDING state', () => {
    state = AppState.EXITING_BUILDING;
    manager.enterBuilding('education');
    expect(manager.isTransitioning()).toBe(false);
  });

  it('enterBuilding is ignored for invalid building id', () => {
    manager.enterBuilding('nonexistent');
    expect(state).toBe(AppState.EXPLORING);
    expect(manager.isTransitioning()).toBe(false);
  });

  it('entry transition completes to INSIDE_BUILDING after enough time', () => {
    manager.enterBuilding('education');
    // Simulate transition completing (1 second at TRANSITION_DURATION = 1.0)
    manager.update(null, TRANSITION_DURATION + 0.1);
    expect(state).toBe(AppState.INSIDE_BUILDING);
    expect(manager.isInsideBuilding()).toBe(true);
    expect(manager.isTransitioning()).toBe(false);
  });

  it('exitBuilding sets state to EXITING_BUILDING', () => {
    // First enter
    manager.enterBuilding('education');
    manager.update(null, TRANSITION_DURATION + 0.1);
    expect(state).toBe(AppState.INSIDE_BUILDING);

    manager.exitBuilding();
    expect(state).toBe(AppState.EXITING_BUILDING);
  });

  it('exitBuilding starts a camera transition', () => {
    manager.enterBuilding('education');
    manager.update(null, TRANSITION_DURATION + 0.1);

    manager.exitBuilding();
    expect(manager.isTransitioning()).toBe(true);
  });

  it('exitBuilding is ignored when not in INSIDE_BUILDING state', () => {
    manager.exitBuilding();
    expect(state).toBe(AppState.EXPLORING);
    expect(manager.isTransitioning()).toBe(false);
  });

  it('exitBuilding is ignored during ENTERING_BUILDING state', () => {
    manager.enterBuilding('education');
    // Don't complete the transition
    state = AppState.ENTERING_BUILDING;
    manager.exitBuilding();
    // State should still be ENTERING_BUILDING (exitBuilding was a no-op)
    expect(state).toBe(AppState.ENTERING_BUILDING);
  });

  it('exit transition completes to EXPLORING after enough time', () => {
    // Enter and complete
    manager.enterBuilding('education');
    manager.update(null, TRANSITION_DURATION + 0.1);

    // Exit and complete
    manager.exitBuilding();
    manager.update(null, TRANSITION_DURATION + 0.1);

    expect(state).toBe(AppState.EXPLORING);
    expect(manager.isInsideBuilding()).toBe(false);
    expect(manager.getCurrentBuilding()).toBeNull();
    expect(manager.isTransitioning()).toBe(false);
  });

  it('full enter-exit cycle restores initial state', () => {
    expect(manager.isInsideBuilding()).toBe(false);
    expect(manager.getCurrentBuilding()).toBeNull();

    manager.enterBuilding('education');
    manager.update(null, TRANSITION_DURATION + 0.1);

    expect(manager.isInsideBuilding()).toBe(true);

    manager.exitBuilding();
    manager.update(null, TRANSITION_DURATION + 0.1);

    expect(manager.isInsideBuilding()).toBe(false);
    expect(manager.getCurrentBuilding()).toBeNull();
    expect(state).toBe(AppState.EXPLORING);
  });
});

// --- Camera Transitions ---

describe('BuildingManager - Camera Transitions', () => {
  let scene, camera, manager, state;

  beforeEach(() => {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
    camera.position.set(0, 8, 52); // Third-person position behind character at z=40
    state = AppState.EXPLORING;

    manager = new BuildingManager(scene, camera, null, {
      getState: () => state,
      setState: (s) => { state = s; },
    });

    // Place character near education entrance
    const entrance = getEntrancePosition(BUILDING_CONFIGS[0]);
    manager.update(entrance.clone());
  });

  it('entry transition moves camera toward building interior', () => {
    const startPos = camera.position.clone();
    manager.enterBuilding('education');

    // Advance halfway
    manager.update(null, TRANSITION_DURATION * 0.5);

    // Camera should have moved from start position
    expect(camera.position.distanceTo(startPos)).toBeGreaterThan(0);
  });

  it('entry transition ends at building center position', () => {
    const config = BUILDING_CONFIGS[0];
    manager.enterBuilding('education');

    // Complete transition
    manager.update(null, TRANSITION_DURATION + 0.1);

    expect(camera.position.x).toBeCloseTo(config.position.x, 1);
    expect(camera.position.y).toBeCloseTo(config.size.height * 0.5, 1);
    expect(camera.position.z).toBeCloseTo(config.position.z, 1);
  });

  it('exit transition moves camera back toward third-person offset', () => {
    // Enter and complete
    manager.enterBuilding('education');
    manager.update(null, TRANSITION_DURATION + 0.1);

    const interiorPos = camera.position.clone();
    manager.exitBuilding();

    // Advance halfway
    manager.update(null, TRANSITION_DURATION * 0.5);

    // Camera should have moved from interior position
    expect(camera.position.distanceTo(interiorPos)).toBeGreaterThan(0);
  });

  it('transition progress is clamped to 1', () => {
    manager.enterBuilding('education');
    // Advance way past the duration
    manager.update(null, TRANSITION_DURATION * 5);

    expect(manager.isTransitioning()).toBe(false);
  });

  it('partial transition updates camera position via lerp', () => {
    const startPos = camera.position.clone();
    const config = BUILDING_CONFIGS[0];
    const endPos = new THREE.Vector3(
      config.position.x,
      config.size.height * 0.5,
      config.position.z
    );

    manager.enterBuilding('education');
    manager.update(null, TRANSITION_DURATION * 0.5);

    // Camera should be roughly halfway between start and end
    const midpoint = new THREE.Vector3().lerpVectors(startPos, endPos, 0.5);
    expect(camera.position.x).toBeCloseTo(midpoint.x, 0);
    expect(camera.position.y).toBeCloseTo(midpoint.y, 0);
    expect(camera.position.z).toBeCloseTo(midpoint.z, 0);
  });

  it('update with deltaTime=0 does not advance transition', () => {
    manager.enterBuilding('education');
    const posAfterEnter = camera.position.clone();

    manager.update(null, 0);
    expect(camera.position.x).toBeCloseTo(posAfterEnter.x, 5);
    expect(camera.position.y).toBeCloseTo(posAfterEnter.y, 5);
    expect(camera.position.z).toBeCloseTo(posAfterEnter.z, 5);
    expect(manager.isTransitioning()).toBe(true);
  });
});
