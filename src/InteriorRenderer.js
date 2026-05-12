/**
 * InteriorRenderer — renders portfolio content onto canvas textures for building wall panels.
 *
 * Each building type has a layout template that arranges its portfolio data
 * (education, experience, projects, skills, aboutMe, contact) onto 2D canvases.
 * These canvases become THREE.CanvasTexture materials on wall planes inside buildings.
 */

import * as THREE from 'three';

/** Canvas resolution for each wall panel */
export const WALL_CANVAS_WIDTH = 2048;
export const WALL_CANVAS_HEIGHT = 2048;

/** Styling constants */
const COLORS = {
  background: '#1e1e2e',
  heading: '#f5c542',
  subheading: '#7ec8e3',
  text: '#e0e0e0',
  muted: '#a0a0a0',
  accent: '#f5c542',
  tag: '#3a3a5c',
  tagText: '#c0c0ff',
  divider: '#3a3a5c',
};

const FONTS = {
  heading: 'bold 64px sans-serif',
  subheading: 'bold 48px sans-serif',
  body: '40px sans-serif',
  small: '32px sans-serif',
  tag: 'bold 32px sans-serif',
};

const PADDING = 100;
const LINE_HEIGHT = 56;
const SECTION_GAP = 70;

export class InteriorRenderer {
  /**
   * Creates wall textures for a given building's interior.
   * @param {string} buildingId - One of: education, experience, projects, skills, aboutme, contact
   * @param {object} portfolioData - The full portfolio data object
   * @returns {THREE.CanvasTexture[]} Array of canvas textures for the walls
   */
  createWallTextures(buildingId, portfolioData) {
    if (!portfolioData) return [];

    const layoutFn = LAYOUT_TEMPLATES[buildingId];
    if (!layoutFn) return [];

    return layoutFn(portfolioData);
  }

  /**
   * Creates wall plane meshes with the given textures, positioned inside a building.
   * @param {object} buildingConfig - Building config with position and size
   * @param {THREE.CanvasTexture[]} textures - Array of wall textures
   * @returns {THREE.Mesh[]} Array of wall plane meshes
   */
  createWallPlanes(buildingConfig, textures) {
    const meshes = [];
    const { width, height, depth } = buildingConfig.size;
    const cx = buildingConfig.position.x;
    const cz = buildingConfig.position.z;
    const wallHeight = height;
    const wallY = height / 2;
    const inset = 0.05; // slight inset to avoid z-fighting

    // Wall placement: back, left, right (front has the door)
    const wallDefs = [
      { // Back wall (-z face, looking toward +z)
        w: width, h: wallHeight,
        pos: [cx, wallY, cz - depth / 2 + inset],
        rot: [0, 0, 0],
      },
      { // Left wall (-x face, looking toward +x)
        w: depth, h: wallHeight,
        pos: [cx - width / 2 + inset, wallY, cz],
        rot: [0, Math.PI / 2, 0],
      },
      { // Right wall (+x face, looking toward -x)
        w: depth, h: wallHeight,
        pos: [cx + width / 2 - inset, wallY, cz],
        rot: [0, -Math.PI / 2, 0],
      },
    ];

    for (let i = 0; i < wallDefs.length; i++) {
      const def = wallDefs[i];
      const texture = textures[i] || null;

      const geo = new THREE.PlaneGeometry(def.w, def.h);
      let mat;
      if (texture) {
        mat = new THREE.MeshBasicMaterial({ map: texture, transparent: false });
      } else {
        mat = new THREE.MeshBasicMaterial({ color: 0x2a2a3e });
      }

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
      mesh.rotation.set(def.rot[0], def.rot[1], def.rot[2]);
      mesh.userData.isInteriorWall = true;
      meshes.push(mesh);
    }

    // Ceiling plane to close the top
    const ceilGeo = new THREE.PlaneGeometry(width, depth);
    const ceilMat = new THREE.MeshBasicMaterial({ color: 0x2a2a3e });
    const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
    ceiling.position.set(cx, height - inset, cz);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.userData.isInteriorWall = true;
    meshes.push(ceiling);

    return meshes;
  }
}


// ─── Canvas rendering helpers ───────────────────────────────────────────────

/**
 * Creates a fresh canvas with the standard wall dimensions and dark background.
 * @returns {{ canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D }}
 */
function createCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = WALL_CANVAS_WIDTH;
  canvas.height = WALL_CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');

  // Fill background (ctx may be null in jsdom test environments without the canvas package)
  if (ctx) {
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  return { canvas, ctx };
}

/**
 * Paints styled text content onto a 2D canvas according to a content config.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {{ heading?: string, sections?: Array<{ subtitle?: string, lines?: string[], tags?: string[] }> }} contentConfig
 */
export function renderTextToCanvas(canvas, contentConfig) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !contentConfig) return;

  let y = PADDING;

  // Heading
  if (contentConfig.heading) {
    ctx.fillStyle = COLORS.heading;
    ctx.font = FONTS.heading;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(contentConfig.heading, PADDING, y);
    y += 90;

    // Divider line
    ctx.strokeStyle = COLORS.divider;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PADDING, y);
    ctx.lineTo(canvas.width - PADDING, y);
    ctx.stroke();
    y += 20;
  }

  // Sections
  if (contentConfig.sections) {
    for (const section of contentConfig.sections) {
      if (y > canvas.height - PADDING) break; // stop if out of space

      // Subtitle
      if (section.subtitle) {
        ctx.fillStyle = COLORS.subheading;
        ctx.font = FONTS.subheading;
        ctx.fillText(section.subtitle, PADDING, y);
        y += 60;
      }

      // Body lines
      if (section.lines) {
        ctx.fillStyle = COLORS.text;
        ctx.font = FONTS.body;
        for (const line of section.lines) {
          if (y > canvas.height - PADDING) break;
          // Word-wrap long lines
          const wrappedLines = wrapText(ctx, line, canvas.width - PADDING * 2);
          for (const wl of wrappedLines) {
            if (y > canvas.height - PADDING) break;
            ctx.fillText(wl, PADDING, y);
            y += LINE_HEIGHT;
          }
        }
      }

      // Tags (inline badges)
      if (section.tags && section.tags.length > 0) {
        y += 4;
        let tx = PADDING;
        ctx.font = FONTS.tag;
        for (const tag of section.tags) {
          const tw = ctx.measureText(tag).width + 16;
          if (tx + tw > canvas.width - PADDING) {
            tx = PADDING;
            y += 50;
          }
          if (y > canvas.height - PADDING) break;
          // Tag background
          ctx.fillStyle = COLORS.tag;
          ctx.fillRect(tx, y, tw, 40);
          // Tag text
          ctx.fillStyle = COLORS.tagText;
          ctx.textBaseline = 'top';
          ctx.fillText(tag, tx + 8, y + 5);
          tx += tw + 12;
        }
        y += 54;
      }

      y += SECTION_GAP;
    }
  }
}

/**
 * Simple word-wrap for canvas text.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} maxWidth
 * @returns {string[]}
 */
function wrapText(ctx, text, maxWidth) {
  if (!text) return [];
  const words = text.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? current + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}


// ─── Layout templates per building type ─────────────────────────────────────

/**
 * Each layout function receives the full portfolioData and returns an array
 * of THREE.CanvasTexture (one per wall: back, left, right).
 */
const LAYOUT_TEMPLATES = {
  education(data) {
    const entries = data.education || [];
    const { canvas, ctx } = createCanvas();

    renderTextToCanvas(canvas, {
      heading: 'Education',
      sections: entries.map((e) => ({
        subtitle: e.institution,
        lines: [
          e.degree,
          e.dates,
          ...(e.description ? [e.description] : []),
        ],
      })),
    });

    return [new THREE.CanvasTexture(canvas)];
  },

  experience(data) {
    const entries = data.experience || [];
    const { canvas } = createCanvas();

    renderTextToCanvas(canvas, {
      heading: 'Experience',
      sections: entries.map((e) => ({
        subtitle: `${e.role} — ${e.company}`,
        lines: [e.duration, e.description],
      })),
    });

    return [new THREE.CanvasTexture(canvas)];
  },

  projects(data) {
    const entries = data.projects || [];
    const { canvas } = createCanvas();

    renderTextToCanvas(canvas, {
      heading: 'Projects',
      sections: entries.map((p) => ({
        subtitle: p.name,
        lines: [p.description],
        tags: p.technologies || [],
      })),
    });

    return [new THREE.CanvasTexture(canvas)];
  },

  skills(data) {
    const categories = data.skills || [];
    const { canvas } = createCanvas();

    renderTextToCanvas(canvas, {
      heading: 'Skills',
      sections: categories.map((cat) => ({
        subtitle: cat.category,
        tags: cat.items || [],
      })),
    });

    return [new THREE.CanvasTexture(canvas)];
  },

  aboutme(data) {
    const about = data.aboutMe || {};
    const { canvas } = createCanvas();

    renderTextToCanvas(canvas, {
      heading: 'About Me',
      sections: [
        {
          lines: about.bio ? [about.bio] : [],
        },
      ],
    });

    return [new THREE.CanvasTexture(canvas)];
  },

  contact(data) {
    const contact = data.contact || {};
    const links = contact.socialLinks || [];
    const { canvas } = createCanvas();

    renderTextToCanvas(canvas, {
      heading: 'Contact',
      sections: [
        {
          subtitle: 'Email',
          lines: contact.email ? [contact.email] : [],
        },
        ...(links.length > 0
          ? [
              {
                subtitle: 'Social',
                lines: links.map((l) => `${l.platform}: ${l.url}`),
              },
            ]
          : []),
      ],
    });

    return [new THREE.CanvasTexture(canvas)];
  },
};

/**
 * Exported for testing — returns the layout template keys.
 */
export function getSupportedBuildingTypes() {
  return Object.keys(LAYOUT_TEMPLATES);
}
