/**
 * Unit tests for InteriorRenderer.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import {
  InteriorRenderer,
  renderTextToCanvas,
  getSupportedBuildingTypes,
  WALL_CANVAS_WIDTH,
  WALL_CANVAS_HEIGHT,
} from '../src/InteriorRenderer.js';
import { BUILDING_CONFIGS } from '../src/BuildingManager.js';
import portfolioData from '../src/data/portfolioData.json';

describe('InteriorRenderer', () => {
  let renderer;

  beforeEach(() => {
    renderer = new InteriorRenderer();
  });

  // --- getSupportedBuildingTypes ---

  it('supports all 6 building types', () => {
    const types = getSupportedBuildingTypes();
    expect(types).toContain('education');
    expect(types).toContain('experience');
    expect(types).toContain('projects');
    expect(types).toContain('skills');
    expect(types).toContain('aboutme');
    expect(types).toContain('contact');
  });

  // --- createWallTextures ---

  it('returns empty array when portfolioData is null', () => {
    const textures = renderer.createWallTextures('education', null);
    expect(textures).toEqual([]);
  });

  it('returns empty array for unknown building id', () => {
    const textures = renderer.createWallTextures('unknown', portfolioData);
    expect(textures).toEqual([]);
  });

  it('returns CanvasTexture array for each building type', () => {
    for (const type of getSupportedBuildingTypes()) {
      const textures = renderer.createWallTextures(type, portfolioData);
      expect(textures.length).toBeGreaterThan(0);
      for (const tex of textures) {
        expect(tex).toBeInstanceOf(THREE.CanvasTexture);
      }
    }
  });

  it('education textures are created from education data', () => {
    const textures = renderer.createWallTextures('education', portfolioData);
    expect(textures.length).toBeGreaterThan(0);
    expect(textures[0]).toBeInstanceOf(THREE.CanvasTexture);
  });

  it('experience textures are created from experience data', () => {
    const textures = renderer.createWallTextures('experience', portfolioData);
    expect(textures.length).toBeGreaterThan(0);
  });

  it('projects textures are created from projects data', () => {
    const textures = renderer.createWallTextures('projects', portfolioData);
    expect(textures.length).toBeGreaterThan(0);
  });

  it('skills textures are created from skills data', () => {
    const textures = renderer.createWallTextures('skills', portfolioData);
    expect(textures.length).toBeGreaterThan(0);
  });

  it('aboutme textures are created from aboutMe data', () => {
    const textures = renderer.createWallTextures('aboutme', portfolioData);
    expect(textures.length).toBeGreaterThan(0);
  });

  it('contact textures are created from contact data', () => {
    const textures = renderer.createWallTextures('contact', portfolioData);
    expect(textures.length).toBeGreaterThan(0);
  });

  // --- createWallPlanes ---

  it('creates wall plane meshes including ceiling for a building config', () => {
    const config = BUILDING_CONFIGS[0];
    const textures = renderer.createWallTextures(config.id, portfolioData);
    const planes = renderer.createWallPlanes(config, textures);
    expect(planes).toHaveLength(4);
  });

  it('wall planes are THREE.Mesh instances with PlaneGeometry', () => {
    const config = BUILDING_CONFIGS[0];
    const textures = renderer.createWallTextures(config.id, portfolioData);
    const planes = renderer.createWallPlanes(config, textures);
    for (const plane of planes) {
      expect(plane).toBeInstanceOf(THREE.Mesh);
      expect(plane.geometry).toBeInstanceOf(THREE.PlaneGeometry);
    }
  });

  it('wall planes have isInteriorWall userData', () => {
    const config = BUILDING_CONFIGS[0];
    const textures = renderer.createWallTextures(config.id, portfolioData);
    const planes = renderer.createWallPlanes(config, textures);
    for (const plane of planes) {
      expect(plane.userData.isInteriorWall).toBe(true);
    }
  });

  it('wall planes with textures have MeshBasicMaterial with map', () => {
    const config = BUILDING_CONFIGS[0];
    const textures = renderer.createWallTextures(config.id, portfolioData);
    const planes = renderer.createWallPlanes(config, textures);
    // First plane should have the texture
    expect(planes[0].material.map).toBeInstanceOf(THREE.CanvasTexture);
  });

  it('wall planes without textures get a fallback color material', () => {
    const config = BUILDING_CONFIGS[0];
    const planes = renderer.createWallPlanes(config, []);
    for (const plane of planes) {
      expect(plane.material.map).toBeNull();
    }
  });
});

// --- renderTextToCanvas ---

describe('renderTextToCanvas', () => {
  it('does not throw with valid content config', () => {
    const canvas = document.createElement('canvas');
    canvas.width = WALL_CANVAS_WIDTH;
    canvas.height = WALL_CANVAS_HEIGHT;

    expect(() =>
      renderTextToCanvas(canvas, {
        heading: 'Test Heading',
        sections: [{ subtitle: 'Sub', lines: ['Line 1', 'Line 2'] }],
      })
    ).not.toThrow();
  });

  it('handles empty content config gracefully', () => {
    const canvas = document.createElement('canvas');
    canvas.width = WALL_CANVAS_WIDTH;
    canvas.height = WALL_CANVAS_HEIGHT;

    expect(() => renderTextToCanvas(canvas, {})).not.toThrow();
  });

  it('handles null content config gracefully', () => {
    const canvas = document.createElement('canvas');
    canvas.width = WALL_CANVAS_WIDTH;
    canvas.height = WALL_CANVAS_HEIGHT;

    expect(() => renderTextToCanvas(canvas, null)).not.toThrow();
  });

  it('handles sections with tags', () => {
    const canvas = document.createElement('canvas');
    canvas.width = WALL_CANVAS_WIDTH;
    canvas.height = WALL_CANVAS_HEIGHT;

    expect(() =>
      renderTextToCanvas(canvas, {
        heading: 'Tagged',
        sections: [{ subtitle: 'Tech', tags: ['JS', 'Python', 'Rust'] }],
      })
    ).not.toThrow();
  });
});
