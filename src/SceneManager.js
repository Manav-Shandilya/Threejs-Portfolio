/**
 * SceneManager — initializes and maintains the Three.js rendering pipeline.
 *
 * Handles renderer, camera, lighting, and the neighborhood environment
 * (ground, road, sky, decorative elements).
 */

import * as THREE from 'three';

export class SceneManager {
  /**
   * @param {HTMLCanvasElement} canvas — the canvas element to render into
   */
  constructor(canvas) {
    this.scene = new THREE.Scene();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 12, 30);
    this.camera.lookAt(0, 0, 0);

    // Build the scene
    this.initLighting();
    this.initEnvironment();

    // Responsive resize
    this._onWindowResize = this.onWindowResize.bind(this);
    window.addEventListener('resize', this._onWindowResize);
  }

  // ---------------------------------------------------------------------------
  // Lighting
  // ---------------------------------------------------------------------------

  initLighting() {
    // Warm ambient light
    const ambient = new THREE.AmbientLight(0xfff4e0, 0.6);
    this.scene.add(ambient);

    // Sun-like directional light
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(30, 50, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 150;
    sun.shadow.camera.left = -60;
    sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    this.scene.add(sun);
  }

  // ---------------------------------------------------------------------------
  // Environment
  // ---------------------------------------------------------------------------

  initEnvironment() {
    this._createSky();
    this._createGround();
    this._createRoad();
    this._createDecorations();
    this._createMountainWithSign();
  }

  /** Sky background color — warm light blue */
  _createSky() {
    this.scene.background = new THREE.Color(0x87ceeb);
  }

  /** Large grass-colored ground plane */
  _createGround() {
    const geometry = new THREE.PlaneGeometry(200, 200);
    const material = new THREE.MeshLambertMaterial({ color: 0x4caf50 });
    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01; // slightly below road to avoid z-fighting
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  /** Road strip down the center with lane markings */
  _createRoad() {
    // Main road surface
    const roadGeo = new THREE.PlaneGeometry(10, 200);
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0;
    road.receiveShadow = true;
    this.scene.add(road);

    // Dashed center lane markings
    const dashLength = 2;
    const gapLength = 2;
    const dashGeo = new THREE.PlaneGeometry(0.3, dashLength);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });

    for (let z = -95; z < 95; z += dashLength + gapLength) {
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.01, z);
      this.scene.add(dash);
    }
  }

  /** Decorative trees and lampposts along the road */
  _createDecorations() {
    const treePositions = [
      { x: -5, z: -40 },
      { x: -5, z: -14 },
      { x: -5, z: 14 },
      { x: -5, z: 40 },
      { x: 5, z: -40 },
      { x: 5, z: -14 },
      { x: 5, z: 14 },
      { x: 5, z: 40 },
    ];

    treePositions.forEach((pos) => {
      this.scene.add(this._createTree(pos.x, pos.z));
    });

    const lampPositions = [
      { x: -6, z: -20 },
      { x: -6, z: 20 },
      { x: 6, z: -20 },
      { x: 6, z: 20 },
    ];

    lampPositions.forEach((pos) => {
      this.scene.add(this._createLamppost(pos.x, pos.z));
    });
  }

  /**
   * Creates a simple tree: cylinder trunk + cone foliage.
   */
  _createTree(x, z) {
    const group = new THREE.Group();

    // Trunk
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.3, 2, 8);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1;
    trunk.castShadow = true;
    group.add(trunk);

    // Foliage
    const foliageGeo = new THREE.ConeGeometry(1.5, 3, 8);
    const foliageMat = new THREE.MeshLambertMaterial({ color: 0x228b22 });
    const foliage = new THREE.Mesh(foliageGeo, foliageMat);
    foliage.position.y = 3.5;
    foliage.castShadow = true;
    group.add(foliage);

    group.position.set(x, 0, z);
    return group;
  }

  /**
   * Creates a lamppost: tall cylinder pole + glowing sphere on top.
   */
  _createLamppost(x, z) {
    const group = new THREE.Group();

    // Pole
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 4, 8);
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2;
    pole.castShadow = true;
    group.add(pole);

    // Lamp bulb
    const bulbGeo = new THREE.SphereGeometry(0.3, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.y = 4.2;
    group.add(bulb);

    group.position.set(x, 0, z);
    return group;
  }

  // ---------------------------------------------------------------------------
  // Mountain + Hollywood-style sign
  // ---------------------------------------------------------------------------

  /** Creates a mountain range in the background with "PORTFOLIO" letters on it */
  _createMountainWithSign() {
    const mountainGroup = new THREE.Group();

    // Main mountain (center, tallest) — pushed further back and much taller
    mountainGroup.add(this._createMountainPeak(0, -125, 45, 60));
    // Left peaks
    mountainGroup.add(this._createMountainPeak(-35, -120, 35, 50));
    mountainGroup.add(this._createMountainPeak(-65, -115, 25, 40));
    // Right peaks
    mountainGroup.add(this._createMountainPeak(35, -120, 38, 52));
    mountainGroup.add(this._createMountainPeak(65, -115, 22, 38));
    // Fill gaps with overlapping peaks
    mountainGroup.add(this._createMountainPeak(-18, -122, 38, 52));
    mountainGroup.add(this._createMountainPeak(18, -122, 40, 54));
    mountainGroup.add(this._createMountainPeak(-50, -118, 28, 44));
    mountainGroup.add(this._createMountainPeak(50, -118, 26, 42));

    this.scene.add(mountainGroup);

    // Hollywood-style "PORTFOLIO" sign
    this._createHollywoodSign();
  }

  /**
   * Creates a single mountain peak using a cone.
   */
  _createMountainPeak(x, z, height, radius) {
    const geo = new THREE.ConeGeometry(radius, height, 6);
    const mat = new THREE.MeshLambertMaterial({ color: 0x6b8e5a });
    const peak = new THREE.Mesh(geo, mat);
    peak.position.set(x, height / 2 - 0.5, z);
    peak.castShadow = true;
    peak.receiveShadow = true;
    return peak;
  }

  /** Creates "PORTFOLIO" as individual 3D letter blocks on the mountainside */
  _createHollywoodSign() {
    const letters = 'PORTFOLIO';
    const letterWidth = 6;
    const letterHeight = 8;
    const letterDepth = 1;
    const spacing = 7.5;
    const totalWidth = letters.length * spacing;
    const startX = -totalWidth / 2 + spacing / 2;

    // Position the sign high on the front slope of the main mountain, facing the camera
    const signZ = -92;
    const signY = 25;

    const signGroup = new THREE.Group();

    for (let i = 0; i < letters.length; i++) {
      const letter = letters[i];
      const letterMesh = this._create3DLetter(letter, letterWidth, letterHeight, letterDepth);
      letterMesh.position.set(
        startX + i * spacing,
        signY + Math.sin(i * 0.3) * 0.5,
        signZ
      );
      // Slight random tilt for that authentic Hollywood sign look
      letterMesh.rotation.y = (Math.random() - 0.5) * 0.04;
      signGroup.add(letterMesh);
    }

    this.scene.add(signGroup);
  }

  /**
   * Creates a single 3D letter using canvas texture on a box.
   */
  _create3DLetter(char, width, height, depth) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    // Bright white sides — unlit so they pop like the real Hollywood sign
    const sideMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Front and back faces also bright white with the letter painted on
    let frontMat = sideMat.clone();
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 320;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // White background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Dark bold letter for contrast
        ctx.fillStyle = '#222222';
        ctx.font = 'bold 240px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(char, canvas.width / 2, canvas.height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        frontMat = new THREE.MeshBasicMaterial({ map: texture });
      }
    } catch (_) {
      // Canvas not available — use plain white
    }

    // [+x, -x, +y, -y, +z (front), -z (back)]
    const materials = [sideMat, sideMat, sideMat, sideMat, frontMat, frontMat];
    const mesh = new THREE.Mesh(geo, materials);
    mesh.castShadow = true;

    return mesh;
  }

  // ---------------------------------------------------------------------------
  // Resize handling
  // ---------------------------------------------------------------------------

  onWindowResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
  }

  // ---------------------------------------------------------------------------
  // Per-frame update
  // ---------------------------------------------------------------------------

  /**
   * Called each frame from the animation loop.
   * @param {number} _deltaTime — seconds since last frame
   */
  update(_deltaTime) {
    // Reserved for future per-frame scene updates (e.g. animated decorations)
  }

  // ---------------------------------------------------------------------------
  // Accessors
  // ---------------------------------------------------------------------------

  getScene() {
    return this.scene;
  }

  getCamera() {
    return this.camera;
  }

  getRenderer() {
    return this.renderer;
  }

  /**
   * Clean up event listeners (useful for tests / teardown).
   */
  dispose() {
    window.removeEventListener('resize', this._onWindowResize);
    this.renderer.dispose();
  }
}
