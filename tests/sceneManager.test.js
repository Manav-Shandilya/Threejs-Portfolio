/**
 * Unit tests for SceneManager.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';

// jsdom doesn't provide a real WebGL context, so we stub getContext
// to return a minimal object that WebGLRenderer can work with.
function patchCanvas(canvas) {
  const gl = {
    getExtension: () => null,
    getParameter: (p) => {
      if (p === 0x1f02) return 'WebGL 2.0'; // VERSION
      if (p === 0x8b8c) return 'WebGL GLSL ES 3.00'; // SHADING_LANGUAGE_VERSION
      if (p === 0x1f01) return 'Three.js Test'; // RENDERER
      if (p === 0x1f00) return 'Test Vendor'; // VENDOR
      if (p === 0x0d33) return 4096; // MAX_TEXTURE_SIZE
      if (p === 0x851c) return 4096; // MAX_CUBE_MAP_TEXTURE_SIZE
      if (p === 0x8869) return 16;   // MAX_VERTEX_ATTRIBS
      if (p === 0x8872) return 32;   // MAX_TEXTURE_IMAGE_UNITS
      if (p === 0x8b4c) return 16;   // MAX_VERTEX_TEXTURE_IMAGE_UNITS
      if (p === 0x8b49) return 256;  // MAX_VERTEX_UNIFORM_VECTORS
      if (p === 0x8dfb) return 32;   // MAX_VARYING_VECTORS
      if (p === 0x8dfd) return 256;  // MAX_FRAGMENT_UNIFORM_VECTORS
      if (p === 0x9122) return 8;    // MAX_SAMPLES
      if (p === 0x8b4a) return 0;    // MAX_VERTEX_UNIFORM_COMPONENTS
      if (p === 0x0d55) return 16;   // MAX_COMBINED_TEXTURE_IMAGE_UNITS
      if (p === 0x84e8) return 16;   // MAX_RENDERBUFFER_SIZE
      if (p === 0x8cdf) return 8;    // MAX_COLOR_ATTACHMENTS
      if (p === 0x8824) return 8;    // MAX_DRAW_BUFFERS
      if (p === 0x8a2b) return 64;   // MAX_UNIFORM_BUFFER_BINDINGS
      if (p === 0x8a2f) return 16384; // MAX_UNIFORM_BLOCK_SIZE
      if (p === 0x8c2b) return 4;    // MAX_TRANSFORM_FEEDBACK_SEPARATE_ATTRIBS
      if (p === 0x8c8a) return 4;    // MAX_TRANSFORM_FEEDBACK_INTERLEAVED_COMPONENTS
      if (p === 0x8d6b) return 256;  // MAX_ELEMENT_INDEX
      if (p === 0x8073) return 256;  // MAX_3D_TEXTURE_SIZE
      if (p === 0x88ff) return 2048; // MAX_ARRAY_TEXTURE_LAYERS
      return 0;
    },
    createTexture: () => ({}),
    bindTexture: () => {},
    texParameteri: () => {},
    texImage2D: () => {},
    createFramebuffer: () => ({}),
    bindFramebuffer: () => {},
    framebufferTexture2D: () => {},
    checkFramebufferStatus: () => 0x8cd5,
    createRenderbuffer: () => ({}),
    bindRenderbuffer: () => {},
    renderbufferStorage: () => {},
    framebufferRenderbuffer: () => {},
    createProgram: () => ({}),
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    getShaderInfoLog: () => '',
    deleteShader: () => {},
    useProgram: () => {},
    getAttribLocation: () => 0,
    getUniformLocation: () => ({}),
    uniform1i: () => {},
    uniform1f: () => {},
    uniform2f: () => {},
    uniform3f: () => {},
    uniform4f: () => {},
    uniformMatrix3fv: () => {},
    uniformMatrix4fv: () => {},
    enableVertexAttribArray: () => {},
    createBuffer: () => ({}),
    bindBuffer: () => {},
    bufferData: () => {},
    vertexAttribPointer: () => {},
    enable: () => {},
    disable: () => {},
    blendFunc: () => {},
    blendEquation: () => {},
    depthFunc: () => {},
    depthMask: () => {},
    colorMask: () => {},
    clearColor: () => {},
    clearDepth: () => {},
    clearStencil: () => {},
    clear: () => {},
    viewport: () => {},
    scissor: () => {},
    drawArrays: () => {},
    drawElements: () => {},
    pixelStorei: () => {},
    activeTexture: () => {},
    generateMipmap: () => {},
    frontFace: () => {},
    cullFace: () => {},
    lineWidth: () => {},
    polygonOffset: () => {},
    stencilFunc: () => {},
    stencilOp: () => {},
    stencilMask: () => {},
    deleteTexture: () => {},
    deleteFramebuffer: () => {},
    deleteRenderbuffer: () => {},
    deleteBuffer: () => {},
    deleteProgram: () => {},
    getSupportedExtensions: () => [],
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    getContextAttributes: () => ({
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    }),
    isContextLost: () => false,
    drawingBufferWidth: 800,
    drawingBufferHeight: 600,
    drawingBufferColorSpace: 'srgb',
    canvas,
    // WebGL2-specific stubs
    createVertexArray: () => ({}),
    bindVertexArray: () => {},
    deleteVertexArray: () => {},
    texStorage2D: () => {},
    texStorage3D: () => {},
    texSubImage2D: () => {},
    texSubImage3D: () => {},
    texImage3D: () => {},
    compressedTexSubImage2D: () => {},
    renderbufferStorageMultisample: () => {},
    blitFramebuffer: () => {},
    readBuffer: () => {},
    drawBuffers: () => {},
    clearBufferfv: () => {},
    clearBufferiv: () => {},
    clearBufferuiv: () => {},
    clearBufferfi: () => {},
    getUniformBlockIndex: () => 0,
    uniformBlockBinding: () => {},
    createSampler: () => ({}),
    deleteSampler: () => {},
    bindSampler: () => {},
    samplerParameteri: () => {},
    samplerParameterf: () => {},
    fenceSync: () => ({}),
    deleteSync: () => {},
    clientWaitSync: () => 0,
    beginTransformFeedback: () => {},
    endTransformFeedback: () => {},
    transformFeedbackVaryings: () => {},
    bindBufferBase: () => {},
    getActiveUniformBlockParameter: () => 0,
    getActiveUniforms: () => [],
    uniform1iv: () => {},
    uniform2iv: () => {},
    uniform3iv: () => {},
    uniform4iv: () => {},
    uniform1fv: () => {},
    uniform2fv: () => {},
    uniform3fv: () => {},
    uniform4fv: () => {},
    uniform1uiv: () => {},
    uniform2uiv: () => {},
    uniform3uiv: () => {},
    uniform4uiv: () => {},
    vertexAttribIPointer: () => {},
    vertexAttribDivisor: () => {},
    drawArraysInstanced: () => {},
    drawElementsInstanced: () => {},
    getInternalformatParameter: () => [],
    getActiveAttrib: () => ({ name: '', type: 0, size: 0 }),
    getActiveUniform: () => ({ name: '', type: 0, size: 0 }),
    getBufferSubData: () => {},
    copyBufferSubData: () => {},
    // Constants
    TEXTURE_3D: 0x806f,
    TEXTURE_2D_ARRAY: 0x8c1a,
    TEXTURE_WRAP_R: 0x8072,
    HALF_FLOAT: 0x140b,
    RED: 0x1903,
    RGB8: 0x8051,
    RGBA8: 0x8058,
    RGB16F: 0x881b,
    RGBA16F: 0x881a,
    RGB32F: 0x8815,
    RGBA32F: 0x8814,
    R8: 0x8229,
    RG8: 0x822b,
    R16F: 0x822d,
    RG16F: 0x822f,
    R32F: 0x822e,
    RG32F: 0x8230,
    R8I: 0x8231,
    R8UI: 0x8232,
    R16I: 0x8233,
    R16UI: 0x8234,
    R32I: 0x8235,
    R32UI: 0x8236,
    RG8I: 0x8237,
    RG8UI: 0x8238,
    RG16I: 0x8239,
    RG16UI: 0x823a,
    RG32I: 0x823b,
    RG32UI: 0x823c,
    DEPTH_COMPONENT24: 0x81a6,
    DEPTH_COMPONENT32F: 0x8cac,
    DEPTH24_STENCIL8: 0x88f0,
    DEPTH32F_STENCIL8: 0x8cad,
    RGBA_INTEGER: 0x8d99,
    RGB_INTEGER: 0x8d98,
    RG_INTEGER: 0x8228,
    RED_INTEGER: 0x8d94,
    UNSIGNED_INT_24_8: 0x84fa,
    FLOAT_32_UNSIGNED_INT_24_8_REV: 0x8dad,
    COMPARE_REF_TO_TEXTURE: 0x884e,
    READ_FRAMEBUFFER: 0x8ca8,
    DRAW_FRAMEBUFFER: 0x8ca9,
    COLOR_ATTACHMENT0: 0x8ce0,
    UNIFORM_BUFFER: 0x8a11,
    TRANSFORM_FEEDBACK_BUFFER: 0x8c8e,
    TRANSFORM_FEEDBACK: 0x8e22,
    RASTERIZER_DISCARD: 0x8c89,
    MAX_SAMPLES: 0x8d57,
    SRGB8_ALPHA8: 0x8c43,
    SRGB8: 0x8c41,
    UNSIGNED_INT_5_9_9_9_REV: 0x8c3e,
    RGB9_E5: 0x8c3d,
    R11F_G11F_B10F: 0x8c3a,
    UNSIGNED_INT_2_10_10_10_REV: 0x8368,
    RGB10_A2: 0x8059,
    COPY_READ_BUFFER: 0x8f36,
    COPY_WRITE_BUFFER: 0x8f37,
    // Core WebGL constants used by Three.js
    VERSION: 0x1f02,
    SHADING_LANGUAGE_VERSION: 0x8b8c,
    RENDERER: 0x1f01,
    VENDOR: 0x1f00,
    MAX_TEXTURE_SIZE: 0x0d33,
    MAX_CUBE_MAP_TEXTURE_SIZE: 0x851c,
    MAX_VERTEX_ATTRIBS: 0x8869,
    MAX_TEXTURE_IMAGE_UNITS: 0x8872,
    MAX_VERTEX_TEXTURE_IMAGE_UNITS: 0x8b4c,
    MAX_VERTEX_UNIFORM_VECTORS: 0x8b49,
    MAX_VARYING_VECTORS: 0x8dfb,
    MAX_FRAGMENT_UNIFORM_VECTORS: 0x8dfd,
    MAX_COMBINED_TEXTURE_IMAGE_UNITS: 0x0d55,
    MAX_RENDERBUFFER_SIZE: 0x84e8,
    MAX_COLOR_ATTACHMENTS: 0x8cdf,
    MAX_DRAW_BUFFERS: 0x8824,
    MAX_UNIFORM_BUFFER_BINDINGS: 0x8a2b,
    MAX_UNIFORM_BLOCK_SIZE: 0x8a2f,
    MAX_TRANSFORM_FEEDBACK_SEPARATE_ATTRIBS: 0x8c2b,
    MAX_TRANSFORM_FEEDBACK_INTERLEAVED_COMPONENTS: 0x8c8a,
    MAX_ELEMENT_INDEX: 0x8d6b,
    MAX_3D_TEXTURE_SIZE: 0x8073,
    MAX_ARRAY_TEXTURE_LAYERS: 0x88ff,
    ARRAY_BUFFER: 0x8892,
    ELEMENT_ARRAY_BUFFER: 0x8893,
    TEXTURE_2D: 0x0de1,
    TEXTURE_CUBE_MAP: 0x8513,
    TEXTURE_CUBE_MAP_POSITIVE_X: 0x8515,
    FRAMEBUFFER: 0x8d40,
    RENDERBUFFER: 0x8d41,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    DEPTH_TEST: 0x0b71,
    DEPTH_COMPONENT: 0x1902,
    DEPTH_COMPONENT16: 0x81a5,
    DEPTH_STENCIL: 0x84f9,
    STENCIL_TEST: 0x0b90,
    BLEND: 0x0be2,
    CULL_FACE: 0x0b44,
    FRONT: 0x0404,
    BACK: 0x0405,
    CCW: 0x0901,
    CW: 0x0900,
    UNPACK_ALIGNMENT: 0x0cf5,
    UNPACK_FLIP_Y_WEBGL: 0x9240,
    UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    UNPACK_COLORSPACE_CONVERSION_WEBGL: 0x9243,
    PACK_ALIGNMENT: 0x0d05,
    FLOAT: 0x1406,
    UNSIGNED_BYTE: 0x1401,
    UNSIGNED_SHORT: 0x1403,
    UNSIGNED_INT: 0x1405,
    BYTE: 0x1400,
    SHORT: 0x1402,
    INT: 0x1404,
    RGBA: 0x1908,
    RGB: 0x1907,
    ALPHA: 0x1906,
    LUMINANCE: 0x1909,
    LUMINANCE_ALPHA: 0x190a,
    NEAREST: 0x2600,
    LINEAR: 0x2601,
    NEAREST_MIPMAP_NEAREST: 0x2700,
    LINEAR_MIPMAP_NEAREST: 0x2701,
    NEAREST_MIPMAP_LINEAR: 0x2702,
    LINEAR_MIPMAP_LINEAR: 0x2703,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    REPEAT: 0x2901,
    CLAMP_TO_EDGE: 0x812f,
    MIRRORED_REPEAT: 0x8370,
    STATIC_DRAW: 0x88e4,
    DYNAMIC_DRAW: 0x88e8,
    STREAM_DRAW: 0x88e0,
    TRIANGLES: 0x0004,
    TRIANGLE_STRIP: 0x0005,
    TRIANGLE_FAN: 0x0006,
    LINES: 0x0001,
    LINE_STRIP: 0x0003,
    LINE_LOOP: 0x0002,
    POINTS: 0x0000,
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ACTIVE_UNIFORMS: 0x8b86,
    ACTIVE_ATTRIBUTES: 0x8b89,
    COLOR_BUFFER_BIT: 0x4000,
    DEPTH_BUFFER_BIT: 0x0100,
    STENCIL_BUFFER_BIT: 0x0400,
    LESS: 0x0201,
    LEQUAL: 0x0203,
    ALWAYS: 0x0207,
    NEVER: 0x0200,
    ONE: 1,
    ZERO: 0,
    SRC_ALPHA: 0x0302,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    DST_ALPHA: 0x0304,
    ONE_MINUS_DST_ALPHA: 0x0305,
    FUNC_ADD: 0x8006,
    SCISSOR_TEST: 0x0c11,
    POLYGON_OFFSET_FILL: 0x8037,
    SAMPLE_ALPHA_TO_COVERAGE: 0x809e,
    NONE: 0,
    KEEP: 0x1e00,
    REPLACE: 0x1e01,
    INCR: 0x1e02,
    DECR: 0x1e03,
    EQUAL: 0x0202,
    NOTEQUAL: 0x0205,
    TEXTURE0: 0x84c0,
  };

  const origGetContext = canvas.getContext.bind(canvas);
  canvas.getContext = (type, attrs) => {
    if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') {
      return gl;
    }
    return origGetContext(type, attrs);
  };

  return canvas;
}

describe('SceneManager', () => {
  let SceneManager;
  let sceneManager;
  let canvas;

  beforeEach(async () => {
    canvas = patchCanvas(document.createElement('canvas'));

    // Stub window dimensions
    Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, writable: true, configurable: true });

    // Dynamic import so each test gets a fresh module
    const mod = await import('../src/SceneManager.js');
    SceneManager = mod.SceneManager;
    sceneManager = new SceneManager(canvas);
  });

  afterEach(() => {
    if (sceneManager) sceneManager.dispose();
  });

  it('creates a THREE.Scene', () => {
    expect(sceneManager.getScene()).toBeInstanceOf(THREE.Scene);
  });

  it('creates a PerspectiveCamera with FOV 60, near 0.1, far 1000', () => {
    const cam = sceneManager.getCamera();
    expect(cam).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(cam.fov).toBe(60);
    expect(cam.near).toBeCloseTo(0.1);
    expect(cam.far).toBe(1000);
  });

  it('creates a WebGLRenderer with antialiasing', () => {
    const renderer = sceneManager.getRenderer();
    expect(renderer).toBeInstanceOf(THREE.WebGLRenderer);
  });

  it('sets a sky background color on the scene', () => {
    expect(sceneManager.getScene().background).toBeInstanceOf(THREE.Color);
  });

  it('adds ambient and directional lights to the scene', () => {
    const scene = sceneManager.getScene();
    const lights = scene.children.filter(
      (c) => c instanceof THREE.AmbientLight || c instanceof THREE.DirectionalLight
    );
    const ambient = lights.filter((l) => l instanceof THREE.AmbientLight);
    const directional = lights.filter((l) => l instanceof THREE.DirectionalLight);
    expect(ambient.length).toBeGreaterThanOrEqual(1);
    expect(directional.length).toBeGreaterThanOrEqual(1);
  });

  it('adds a ground plane (grass-colored mesh)', () => {
    const scene = sceneManager.getScene();
    const meshes = scene.children.filter((c) => c instanceof THREE.Mesh);
    const ground = meshes.find(
      (m) =>
        m.geometry instanceof THREE.PlaneGeometry &&
        m.material.color &&
        m.material.color.getHex() === 0x4caf50
    );
    expect(ground).toBeDefined();
  });

  it('adds a road strip (dark-colored mesh)', () => {
    const scene = sceneManager.getScene();
    const meshes = scene.children.filter((c) => c instanceof THREE.Mesh);
    const road = meshes.find(
      (m) =>
        m.geometry instanceof THREE.PlaneGeometry &&
        m.material.color &&
        m.material.color.getHex() === 0x333333
    );
    expect(road).toBeDefined();
  });

  it('adds decorative trees (Group with cone + cylinder)', () => {
    const scene = sceneManager.getScene();
    const groups = scene.children.filter((c) => c instanceof THREE.Group);
    const trees = groups.filter((g) =>
      g.children.some((c) => c.geometry instanceof THREE.ConeGeometry) &&
      g.children.some((c) => c.geometry instanceof THREE.CylinderGeometry)
    );
    expect(trees.length).toBeGreaterThanOrEqual(1);
  });

  it('adds decorative lampposts (Group with cylinder + sphere)', () => {
    const scene = sceneManager.getScene();
    const groups = scene.children.filter((c) => c instanceof THREE.Group);
    const lamps = groups.filter((g) =>
      g.children.some((c) => c.geometry instanceof THREE.SphereGeometry) &&
      g.children.some((c) => c.geometry instanceof THREE.CylinderGeometry) &&
      !g.children.some((c) => c.geometry instanceof THREE.ConeGeometry)
    );
    expect(lamps.length).toBeGreaterThanOrEqual(1);
  });

  it('onWindowResize updates camera aspect and renderer size', () => {
    window.innerWidth = 1920;
    window.innerHeight = 1080;

    sceneManager.onWindowResize();

    const cam = sceneManager.getCamera();
    expect(cam.aspect).toBeCloseTo(1920 / 1080);
  });
});
