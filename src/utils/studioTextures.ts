import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvasTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/** Warm honey-oak plank & herringbone-inspired wood floor texture */
export function getOakFloorTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(
    'oak_floor',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#E8D6BC';
      ctx.fillRect(0, 0, w, h);

      const plankH = 64;
      const shades = ['#EAD8BE', '#E3CEB0', '#F0E1CA', '#DFC8A7'];

      for (let row = 0; row < h / plankH; row++) {
        const y = row * plankH;
        const offset = (row % 2) * 128;
        for (let col = -1; col < 4; col++) {
          const x = col * 256 + offset;
          ctx.fillStyle = shades[(row * 3 + col + 4) % shades.length];
          ctx.fillRect(x, y, 256, plankH);

          // Warm wood grain strokes
          ctx.strokeStyle = 'rgba(164, 126, 86, 0.24)';
          ctx.lineWidth = 1.6;
          for (let g = 9; g < plankH; g += 13) {
            ctx.beginPath();
            ctx.moveTo(x + 4, y + g);
            ctx.bezierCurveTo(
              x + 80,
              y + g + (g % 2 === 0 ? 3.5 : -3.5),
              x + 170,
              y + g - (g % 2 === 0 ? 2.5 : -2.5),
              x + 252,
              y + g
            );
            ctx.stroke();
          }

          // Subtle organic wood knot
          if ((row + col) % 3 === 0) {
            ctx.fillStyle = 'rgba(148, 108, 68, 0.16)';
            ctx.beginPath();
            ctx.ellipse(x + 76 + (row % 2) * 80, y + 32, 9, 4.5, 0.12, 0, Math.PI * 2);
            ctx.fill();
          }

          // Plank seam + bevel highlight
          ctx.strokeStyle = 'rgba(142, 104, 68, 0.34)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, 256, plankH);

          ctx.strokeStyle = 'rgba(255, 250, 240, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 2, y + 2);
          ctx.lineTo(x + 254, y + 2);
          ctx.stroke();
        }
      }
    },
    4,
    3
  );
}

/** Creamy ivory terrazzo speckled with pastel blush, sage, peach & butter chips */
export function getTerrazzoTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(
    'terrazzo',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#FCF8F2';
      ctx.fillRect(0, 0, w, h);

      const chipColors = [
        '#F9A8D4',
        '#86EFAC',
        '#FDE68A',
        '#DDD6FE',
        '#FDBA74',
        '#CBD5E1',
        '#E2D4C0',
      ];

      // Deterministic pseudo-random speckled stone chips
      let seed = 42;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      for (let i = 0; i < 240; i++) {
        const cx = rand() * w;
        const cy = rand() * h;
        const r = 3 + rand() * 8;
        ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
        ctx.beginPath();
        const sides = 4 + Math.floor(rand() * 3);
        for (let s = 0; s < sides; s++) {
          const ang = (s / sides) * Math.PI * 2 + rand() * 0.5;
          const rad = r * (0.65 + rand() * 0.5);
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    },
    2,
    2
  );
}

/** Warm cream plaster top + fluted pastel wainscoting wall panels */
export function getWainscotWallTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(
    'wainscot_wall',
    512,
    512,
    (ctx, w, h) => {
      // Upper warm linen plaster wall
      ctx.fillStyle = '#FAF2E6';
      ctx.fillRect(0, 0, w, h);

      // Subtle warm plaster dot texture
      ctx.fillStyle = 'rgba(198, 170, 138, 0.18)';
      for (let y = 16; y < h * 0.62; y += 28) {
        for (let x = 16; x < w; x += 32) {
          ctx.beginPath();
          ctx.arc(x + ((y / 28) % 2) * 14, y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Lower fluted wainscoting band
      const dadoY = Math.floor(h * 0.62);
      ctx.fillStyle = '#EFE3D2';
      ctx.fillRect(0, dadoY, w, h - dadoY);

      // Vertical beadboard grooves
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = 'rgba(188, 156, 118, 0.34)';
        ctx.fillRect(x, dadoY + 12, 3, h - dadoY - 12);
        ctx.fillStyle = 'rgba(255, 252, 245, 0.68)';
        ctx.fillRect(x + 3, dadoY + 12, 2, h - dadoY - 12);
      }

      // Chair rail molding trim
      ctx.fillStyle = '#D8B78E';
      ctx.fillRect(0, dadoY - 6, w, 14);
      ctx.fillStyle = '#C49F74';
      ctx.fillRect(0, dadoY + 8, w, 4);
    },
    4,
    1
  );
}

/** Boutique terracotta-cream woven runner rug for Studio entrance corridor */
export function getRunnerRugTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture('rug_runner', 384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#FAF0E2';
    ctx.fillRect(0, 0, w, h);

    // Outer warm terracotta-peach border
    ctx.strokeStyle = '#D99B78';
    ctx.lineWidth = 22;
    ctx.strokeRect(20, 22, w - 40, h - 44);

    // Inner deep espresso-gold accent pinstripe
    ctx.strokeStyle = '#7C4F38';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 38, w - 72, h - 76);

    // Geometric diamond runner medallions
    const centersY = [118, 256, 394];
    for (const cy of centersY) {
      ctx.fillStyle = '#F8E0CC';
      ctx.beginPath();
      ctx.moveTo(w / 2, cy - 52);
      ctx.lineTo(w / 2 + 58, cy);
      ctx.lineTo(w / 2, cy + 52);
      ctx.lineTo(w / 2 - 58, cy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#C26D3A';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#E5B95C';
      ctx.beginPath();
      ctx.arc(w / 2, cy, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle woven textile ribs
    ctx.fillStyle = 'rgba(180, 140, 100, 0.08)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }
  });
}

/** Gen Z tufted wavy/patterned rug texture */
export function getTuftedRugTexture(
  variant: 'center' | 'shelf' | 'showcase'
): THREE.CanvasTexture | null {
  return makeCanvasTexture(`rug_${variant}`, 512, 512, (ctx, w, h) => {
    if (variant === 'center') {
      ctx.fillStyle = '#FBF4EA';
      ctx.fillRect(0, 0, w, h);

      // Outer rose-terracotta ring
      ctx.strokeStyle = '#D99B78';
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 212, 0, Math.PI * 2);
      ctx.stroke();

      // Inner champagne-gold ring
      ctx.strokeStyle = '#D4A359';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 178, 0, Math.PI * 2);
      ctx.stroke();

      // Soft plum-taupe center disc to frame the dark espresso-plum workbench
      ctx.fillStyle = '#EDE2EC';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 112, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 'shelf') {
      ctx.fillStyle = '#F6EFE6';
      ctx.fillRect(0, 0, w, h);

      // Subtle woven cream-sand border
      ctx.strokeStyle = '#C9B39B';
      ctx.lineWidth = 18;
      ctx.strokeRect(16, 16, w - 32, h - 32);

      // Thin warm-gold inner frame
      ctx.strokeStyle = '#DFB459';
      ctx.lineWidth = 4;
      ctx.strokeRect(34, 34, w - 68, h - 68);
    } else {
      ctx.fillStyle = '#FBF0EC';
      ctx.fillRect(0, 0, w, h);

      // Dusty-terracotta outer border
      ctx.strokeStyle = '#D89A84';
      ctx.lineWidth = 18;
      ctx.strokeRect(20, 20, w - 40, h - 40);

      // Thin champagne-gold inner frame
      ctx.strokeStyle = '#E5B95C';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, w - 72, h - 72);

      // 3 delicate gold-outlined ivory diamond motifs down the center
      for (const cy of [128, 256, 384]) {
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.moveTo(w / 2, cy - 34);
        ctx.lineTo(w / 2 + 38, cy);
        ctx.lineTo(w / 2, cy + 34);
        ctx.lineTo(w / 2 - 38, cy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#E5B95C';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Soft tufted fabric weave
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let y = 0; y < h; y += 8) {
      ctx.fillRect(0, y, w, 2);
    }
  });
}

/** Framed Gen Z art poster textures for studio walls */
export function getPosterTexture(
  variant: 'wheel' | 'botanical' | 'ritual'
): THREE.CanvasTexture | null {
  return makeCanvasTexture(`poster_${variant}`, 256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 0, w, h);

    if (variant === 'wheel') {
      ctx.fillStyle = '#FAF6F0';
      ctx.fillRect(14, 14, w - 28, h - 28);

      const colors = [
        '#FBBF24',
        '#4ADE80',
        '#38BDF8',
        '#F9A8D4',
        '#E879F9',
        '#FB7185',
        '#F97316',
        '#F59E0B',
        '#D97706',
        '#A78BFA',
        '#8B5CF6',
        '#2DD4BF',
      ];
      for (let i = 0; i < 12; i++) {
        const a0 = ((i * 30 - 90) * Math.PI) / 180;
        const a1 = (((i + 1) * 30 - 90) * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(w / 2, 150);
        ctx.arc(w / 2, 150, 74, a0, a1);
        ctx.closePath();
        ctx.fillStyle = colors[i];
        ctx.fill();
        ctx.strokeStyle = '#FFFDF9';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(w / 2, 150, 30, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();

      ctx.fillStyle = '#1E1B2E';
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('FRAGRANCE WHEEL', w / 2, 268);
      ctx.fillStyle = '#6E6782';
      ctx.font = '600 12px sans-serif';
      ctx.fillText('12 NOTES • HARMONY', w / 2, 290);
    } else if (variant === 'botanical') {
      ctx.fillStyle = '#ECFDF5';
      ctx.fillRect(14, 14, w - 28, h - 28);

      // Pastel arch background
      ctx.fillStyle = '#FCE7F3';
      ctx.beginPath();
      ctx.arc(w / 2, 130, 62, Math.PI, 0);
      ctx.lineTo(w / 2 + 62, 235);
      ctx.lineTo(w / 2 - 62, 235);
      ctx.closePath();
      ctx.fill();

      // Stylized diffuser bottle silhouette
      ctx.strokeStyle = '#1E1B2E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w / 2, 145);
      ctx.lineTo(w / 2 - 22, 92);
      ctx.moveTo(w / 2, 145);
      ctx.lineTo(w / 2 + 24, 96);
      ctx.moveTo(w / 2, 145);
      ctx.lineTo(w / 2 + 4, 84);
      ctx.stroke();

      ctx.fillStyle = '#86EFAC';
      ctx.fillRect(w / 2 - 30, 150, 60, 72);
      ctx.strokeRect(w / 2 - 30, 150, 60, 72);

      ctx.fillStyle = '#1E1B2E';
      ctx.textAlign = 'center';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText('BOTANICAL STUDIO', w / 2, 275);
    } else {
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(14, 14, w - 28, h - 28);

      // Sun & wavy horizon
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(w / 2, 128, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(14, 165, w - 28, 80);

      ctx.fillStyle = '#1E1B2E';
      ctx.textAlign = 'center';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText('SLOW SCENT RITUAL', w / 2, 282);
    }
  });
}

/** Detailed architectural window grid + cornice + plaster texture for city backdrop buildings */
export function getBuildingFacadeTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(
    'city_facade',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(0, 0, w, h);

      // Subtle plaster grain
      for (let i = 0; i < 650; i++) {
        const s1 = Math.sin(i * 17.3) * 43758.5453;
        const s2 = Math.sin(i * 53.7) * 43758.5453;
        const gx = (s1 - Math.floor(s1)) * w;
        const gy = (s2 - Math.floor(s2)) * h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(150,140,130,0.08)';
        ctx.fillRect(gx, gy, 2, 2);
      }

      const cols = 4;
      const rows = 4;
      const padX = 28;
      const padY = 30;
      const winW = (w - padX * (cols + 1)) / cols;
      const winH = (h - padY * (rows + 1)) / rows;

      for (let r = 0; r < rows; r++) {
        const rowTop = padY + r * (winH + padY);
        // Subtle horizontal floor cornice band above each floor
        ctx.fillStyle = 'rgba(180, 168, 154, 0.22)';
        ctx.fillRect(0, rowTop - 16, w, 5);

        for (let c = 0; c < cols; c++) {
          const x = padX + c * (winW + padX);
          const y = rowTop;
          const isWarmLit = (r * 3 + c) % 4 === 0 || (r === 2 && c === 1);

          // Window frame border
          ctx.fillStyle = '#E6DFD5';
          ctx.fillRect(x - 4, y - 4, winW + 8, winH + 8);

          if (isWarmLit) {
            const grad = ctx.createLinearGradient(x, y, x, y + winH);
            grad.addColorStop(0, '#FEF08A');
            grad.addColorStop(1, '#FDBA74');
            ctx.fillStyle = grad;
          } else {
            const grad = ctx.createLinearGradient(x, y, x, y + winH);
            grad.addColorStop(0, '#CBD5E1');
            grad.addColorStop(1, '#E2E8F0');
            ctx.fillStyle = grad;
          }
          ctx.fillRect(x, y, winW, winH);

          // Cross mullions
          ctx.strokeStyle = 'rgba(255, 253, 249, 0.72)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x + winW / 2, y);
          ctx.lineTo(x + winW / 2, y + winH);
          ctx.moveTo(x, y + winH * 0.48);
          ctx.lineTo(x + winW, y + winH * 0.48);
          ctx.stroke();

          // Stone window sill below
          ctx.fillStyle = '#D6CDC0';
          ctx.fillRect(x - 6, y + winH + 2, winW + 12, 6);
        }
      }
    },
    1,
    2
  );
}

/** Lightweight radial soft shadow disc texture to avoid casting shadows from high-poly skinned meshes */
export function getSoftShadowTexture(): THREE.CanvasTexture | null {
  const tex = makeCanvasTexture(
    'soft_blob_shadow',
    64,
    64,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
      grad.addColorStop(0, 'rgba(48, 34, 62, 0.36)');
      grad.addColorStop(0.55, 'rgba(48, 34, 62, 0.16)');
      grad.addColorStop(1, 'rgba(48, 34, 62, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    1,
    1
  );
  if (tex) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}

/** Seamless warm sandstone-gravel & river-pebble texture for garden walkways */
export function getGardenGravelTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(
    'garden_gravel',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#DFD3C2';
      ctx.fillRect(0, 0, w, h);

      let seed = 918273;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      // Fine warm sand & grit grain across base
      for (let i = 0; i < 1600; i++) {
        const gx = rand() * w;
        const gy = rand() * h;
        const gr = 0.7 + rand() * 1.4;
        ctx.fillStyle =
          i % 2 === 0 ? 'rgba(130, 114, 96, 0.22)' : 'rgba(255, 249, 240, 0.26)';
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }

      const stoneColors = [
        '#CFC2AE',
        '#BEB09C',
        '#ECE3D4',
        '#B2A492',
        '#D8C7B1',
        '#A39584',
        '#E4D8C5',
      ];

      // 280 wrap-tiled rounded river pebbles with contact shadow rim & highlight
      for (let i = 0; i < 280; i++) {
        const px = rand() * w;
        const py = rand() * h;
        const rx = 2.8 + rand() * 6.4;
        const ry = rx * (0.58 + rand() * 0.36);
        const angle = rand() * Math.PI * 2;
        const color = stoneColors[Math.floor(rand() * stoneColors.length)];

        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const ox = px + dx * w;
            const oy = py + dy * h;
            if (ox < -20 || ox > w + 20 || oy < -20 || oy > h + 20) continue;

            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(angle);

            // Subtle dark bottom contact rim
            ctx.fillStyle = 'rgba(72, 58, 46, 0.24)';
            ctx.beginPath();
            ctx.ellipse(0.6, 1.1, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
            ctx.fill();

            // Main stone body
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();

            // Soft top highlight glint
            ctx.fillStyle = 'rgba(255, 252, 245, 0.26)';
            ctx.beginPath();
            ctx.ellipse(-rx * 0.2, -ry * 0.22, rx * 0.48, ry * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          }
        }
      }
    },
    1,
    1
  );
}

/** Seamless sage-meadow turf texture with delicate blade strokes & clover speckles */
export function getGardenGrassTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture(
    'garden_grass',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#8BB589';
      ctx.fillRect(0, 0, w, h);

      let seed = 617283;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      const patchColors = [
        'rgba(125, 168, 124, 0.36)',
        'rgba(155, 196, 151, 0.34)',
        'rgba(115, 156, 116, 0.28)',
      ];
      for (let i = 0; i < 65; i++) {
        const px = rand() * w;
        const py = rand() * h;
        const r = 24 + rand() * 52;
        const col = patchColors[i % patchColors.length];
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const ox = px + dx * w;
            const oy = py + dy * h;
            if (ox < -80 || ox > w + 80 || oy < -80 || oy > h + 80) continue;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.ellipse(ox, oy, r, r * (0.65 + rand() * 0.45), rand() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const bladeColors = ['#5E8A60', '#72A273', '#A9D2A0', '#B6D99C'];
      for (let i = 0; i < 420; i++) {
        const bx = rand() * w;
        const by = rand() * h;
        const len = 5 + rand() * 11;
        const tilt = (rand() - 0.5) * 0.85;
        const curve = (rand() - 0.5) * 5;
        const col = bladeColors[i % bladeColors.length];

        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const ox = bx + dx * w;
            const oy = by + dy * h;
            if (ox < -20 || ox > w + 20 || oy < -20 || oy > h + 20) continue;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1.1 + (i % 2) * 0.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.quadraticCurveTo(
              ox + Math.sin(tilt) * len * 0.5 + curve,
              oy - len * 0.55,
              ox + Math.sin(tilt) * len,
              oy - len
            );
            ctx.stroke();
          }
        }
      }

      // Subtle tiny sunlit clover & leaf flecks
      for (let i = 0; i < 160; i++) {
        const cx = rand() * w;
        const cy = rand() * h;
        const cr = 0.9 + rand() * 1.4;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(210, 236, 185, 0.35)' : 'rgba(72, 114, 75, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1,
    1
  );
}

/** Seamless running-bond sandstone paving-brick diffuse + bump map pair for exterior sidewalks */
export function getSidewalkBrickTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const rows = 8;
  const cols = 4;
  const grout = 6;
  const brickShades = ['#DFD2C0', '#D8C7B2', '#E5D9C8', '#D2C0AA', '#E8DED0', '#CEBEA8'];

  const hash = (r: number, c: number, k: number) => {
    const s = Math.sin((r + 1) * 91.7 + (c + 1) * 23.1 + k * 41.3) * 43758.5453;
    return s - Math.floor(s);
  };

  const map = makeCanvasTexture('sidewalk_brick_map', 512, 512, (ctx, w, h) => {
    const brickW = w / cols;
    const brickH = h / rows;

    // Sandy mortar grout base + fine grit
    ctx.fillStyle = '#9A8E7F';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const gx = hash(i, 1, 1) * w;
      const gy = hash(i, 2, 2) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(225, 214, 198, 0.28)' : 'rgba(92, 78, 64, 0.24)';
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }

    for (let r = 0; r < rows; r++) {
      const y = r * brickH + grout / 2;
      const bh = brickH - grout;
      const xOffset = (r % 2) * (brickW / 2);

      for (let c = -1; c <= cols; c++) {
        const wc = ((c % cols) + cols) % cols;
        const x = c * brickW + xOffset + grout / 2;
        const bw = brickW - grout;
        if (x + bw < 0 || x > w) continue;

        const shadeIdx = Math.floor(hash(r, wc, 3) * brickShades.length);
        ctx.fillStyle = brickShades[shadeIdx];
        ctx.fillRect(x, y, bw, bh);

        // Top-left sunlit bevel highlight & bottom-right chamfer shadow
        ctx.fillStyle = 'rgba(255, 250, 242, 0.32)';
        ctx.fillRect(x, y, bw, 3);
        ctx.fillRect(x, y, 3, bh);
        ctx.fillStyle = 'rgba(72, 56, 42, 0.22)';
        ctx.fillRect(x, y + bh - 3, bw, 3);
        ctx.fillRect(x + bw - 3, y, 3, bh);

        // Fine stone mineral speckles inside each brick
        for (let s = 0; s < 26; s++) {
          const sx = x + 4 + hash(r * 13 + s, wc, 5) * (bw - 8);
          const sy = y + 4 + hash(r * 19 + s, wc, 7) * (bh - 8);
          const sz = 1 + hash(s, r + wc, 9) * 1.4;
          ctx.fillStyle =
            s % 3 === 0 ? 'rgba(255, 252, 246, 0.28)' : 'rgba(110, 92, 74, 0.2)';
          ctx.fillRect(sx, sy, sz, sz);
        }
      }
    }
  });

  const bumpMap = makeCanvasTexture('sidewalk_brick_bump', 512, 512, (ctx, w, h) => {
    const brickW = w / cols;
    const brickH = h / rows;

    // Deep recessed mortar joints
    ctx.fillStyle = 'rgb(35, 35, 35)';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < rows; r++) {
      const y = r * brickH + grout / 2;
      const bh = brickH - grout;
      const xOffset = (r % 2) * (brickW / 2);

      for (let c = -1; c <= cols; c++) {
        const wc = ((c % cols) + cols) % cols;
        const x = c * brickW + xOffset + grout / 2;
        const bw = brickW - grout;
        if (x + bw < 0 || x > w) continue;

        const baseVal = Math.round(203 + hash(r, wc, 11) * 24);
        ctx.fillStyle = `rgb(${baseVal}, ${baseVal}, ${baseVal})`;
        ctx.fillRect(x, y, bw, bh);

        // Chamfered bevel drop near brick edges
        ctx.strokeStyle = 'rgb(145, 145, 145)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);

        // Subtle stone micro-grain in bump
        for (let s = 0; s < 18; s++) {
          const sx = x + 4 + hash(r * 17 + s, wc, 13) * (bw - 8);
          const sy = y + 4 + hash(r * 23 + s, wc, 15) * (bh - 8);
          ctx.fillStyle = s % 2 === 0 ? 'rgb(232, 232, 232)' : 'rgb(180, 180, 180)';
          ctx.fillRect(sx, sy, 1.5, 1.5);
        }
      }
    }
  });

  if (!map || !bumpMap) return null;
  map.anisotropy = 16;
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 16;
  return { map, bumpMap };
}

/** Seamless neutral cream stucco plaster + subtle stone-panel joint textures for exterior walls */
export function getStuccoPlasterTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const hash = (a: number, b: number) => {
    const s = Math.sin(a * 73.1 + b * 37.9) * 43758.5453;
    return s - Math.floor(s);
  };

  const map = makeCanvasTexture('stucco_plaster_map', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#F7F3EC';
    ctx.fillRect(0, 0, w, h);

    // Soft trowel plaster variations
    for (let i = 0; i < 85; i++) {
      const px = hash(i, 1) * w;
      const py = hash(i, 2) * h;
      const rad = 28 + hash(i, 3) * 52;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 253, 249, 0.35)' : 'rgba(218, 204, 188, 0.2)';
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const ox = px + dx * w;
          const oy = py + dy * h;
          if (ox < -90 || ox > w + 90 || oy < -90 || oy > h + 90) continue;
          ctx.beginPath();
          ctx.arc(ox, oy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Subtle architectural ashlar stone-panel course lines
    ctx.strokeStyle = 'rgba(176, 158, 138, 0.22)';
    ctx.lineWidth = 2;
    for (let r = 1; r <= 4; r++) {
      const y = (h / 4) * r - 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let r = 0; r < 4; r++) {
      const y0 = (h / 4) * r;
      const y1 = y0 + h / 4;
      const off = (r % 2) * (w / 4);
      for (let c = 0; c < 2; c++) {
        const x = (c * (w / 2) + off) % w;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y1);
        ctx.stroke();
      }
    }

    // Fine mineral speckles
    for (let i = 0; i < 700; i++) {
      const sx = hash(i, 5) * w;
      const sy = hash(i, 6) * h;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(145,130,115,0.14)';
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  });

  const bumpMap = makeCanvasTexture('stucco_plaster_bump', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = 'rgb(185, 185, 185)';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 85; i++) {
      const px = hash(i, 1) * w;
      const py = hash(i, 2) * h;
      const rad = 24 + hash(i, 3) * 46;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(218,218,218,0.28)' : 'rgba(155,155,155,0.25)';
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const ox = px + dx * w;
          const oy = py + dy * h;
          if (ox < -90 || ox > w + 90 || oy < -90 || oy > h + 90) continue;
          ctx.beginPath();
          ctx.arc(ox, oy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Recessed panel joint grooves
    ctx.strokeStyle = 'rgb(95, 95, 95)';
    ctx.lineWidth = 3;
    for (let r = 1; r <= 4; r++) {
      const y = (h / 4) * r - 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let r = 0; r < 4; r++) {
      const y0 = (h / 4) * r;
      const y1 = y0 + h / 4;
      const off = (r % 2) * (w / 4);
      for (let c = 0; c < 2; c++) {
        const x = (c * (w / 2) + off) % w;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y1);
        ctx.stroke();
      }
    }
  });

  if (!map || !bumpMap) return null;
  map.anisotropy = 16;
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 16;
  return { map, bumpMap };
}

/** Seamless neutral shingle/roof-tile diffuse + bump map pair that multiplies with roof material colors */
export function getRoofTileTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const rows = 10;
  const cols = 8;
  const hash = (r: number, c: number, k: number) => {
    const s = Math.sin((r + 1) * 61.3 + (c + 1) * 19.7 + k * 31.1) * 43758.5453;
    return s - Math.floor(s);
  };

  const map = makeCanvasTexture('roof_tile_map', 512, 512, (ctx, w, h) => {
    const tw = w / cols;
    const th = h / rows;
    ctx.fillStyle = '#EAE6E1';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < rows; r++) {
      const y = r * th;
      const xOff = (r % 2) * (tw / 2);
      for (let c = -1; c <= cols; c++) {
        const wc = ((c % cols) + cols) % cols;
        const x = c * tw + xOff;
        if (x + tw < 0 || x > w) continue;

        const v = Math.round(230 + hash(r, wc, 1) * 22);
        ctx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 7})`;
        ctx.fillRect(x + 1, y + 1, tw - 2, th - 3);

        // Top highlight & dark overlapping bottom lip
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(x + 1, y + 1, tw - 2, 3);
        ctx.fillStyle = 'rgba(65, 50, 45, 0.28)';
        ctx.fillRect(x, y + th - 4, tw, 4);
        ctx.fillStyle = 'rgba(80, 65, 58, 0.2)';
        ctx.fillRect(x, y, 2, th);
      }
    }
  });

  const bumpMap = makeCanvasTexture('roof_tile_bump', 512, 512, (ctx, w, h) => {
    const tw = w / cols;
    const th = h / rows;
    ctx.fillStyle = 'rgb(70, 70, 70)';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < rows; r++) {
      const y = r * th;
      const xOff = (r % 2) * (tw / 2);
      for (let c = -1; c <= cols; c++) {
        const wc = ((c % cols) + cols) % cols;
        const x = c * tw + xOff;
        if (x + tw < 0 || x > w) continue;

        const base = Math.round(185 + hash(r, wc, 2) * 28);
        const grad = ctx.createLinearGradient(x, y, x, y + th);
        grad.addColorStop(0, `rgb(${base - 35}, ${base - 35}, ${base - 35})`);
        grad.addColorStop(0.85, `rgb(${base + 20}, ${base + 20}, ${base + 20})`);
        grad.addColorStop(1, 'rgb(45, 45, 45)');
        ctx.fillStyle = grad;
        ctx.fillRect(x + 1.5, y, tw - 3, th);
      }
    }
  });

  if (!map || !bumpMap) return null;
  map.anisotropy = 16;
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 16;
  return { map, bumpMap };
}

/** Seamless carved limestone / travertine trim textures for cornices and pilasters */
export function getStoneTrimTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const hash = (a: number, b: number) => {
    const s = Math.sin(a * 41.9 + b * 89.3) * 43758.5453;
    return s - Math.floor(s);
  };

  const map = makeCanvasTexture('stone_trim_map', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#F3EFE9';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 350; i++) {
      const sx = hash(i, 1) * w;
      const sy = hash(i, 2) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.32)' : 'rgba(130,115,100,0.14)';
      ctx.fillRect(sx, sy, 2, 1.5);
    }

    ctx.strokeStyle = 'rgba(155, 140, 125, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(w / 2 + 1, 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(w / 2 + 1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
  });

  const bumpMap = makeCanvasTexture('stone_trim_bump', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = 'rgb(200, 200, 200)';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 250; i++) {
      const sx = hash(i, 3) * w;
      const sy = hash(i, 4) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgb(225,225,225)' : 'rgb(160,160,160)';
      ctx.fillRect(sx, sy, 2, 2);
    }

    ctx.strokeStyle = 'rgb(100, 100, 100)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(w / 2 + 1, 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(w / 2 + 1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
  });

  if (!map || !bumpMap) return null;
  map.anisotropy = 8;
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 8;
  return { map, bumpMap };
}
