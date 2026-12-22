import { SCENT_NOTE_MAP } from '../data/scentNotes';
import { WHEEL_SUBFAMILY_MAP } from '../data/wheelConfig';
import { CraftedDiffuser } from '../types/fragrance';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[i] + ' ';
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currY);
    currY += lineHeight;
  }
  return currY;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export interface IdentityCardOptions {
  /** For "guess the scent" challenges: no oils and no wheel highlights on the picture. */
  hideFormula?: boolean;
}

function renderIdentityCard(diffuser: CraftedDiffuser, options: IdentityCardOptions = {}): HTMLCanvasElement | null {
  const { hideFormula = false } = options;
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { evaluation, design, drops } = diffuser;
  const { archetype } = evaluation;

  // Soft Pastel Aura Background
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#FAF6F0');
  grad.addColorStop(0.5, archetype.gradientFrom + '88');
  grad.addColorStop(1, archetype.gradientTo + '99');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Decorative glowing aura orbs
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = evaluation.blendedColorHex;
  ctx.beginPath();
  ctx.arc(840, 260, 230, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = evaluation.secondaryColorHex;
  ctx.beginPath();
  ctx.arc(220, 1080, 250, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Main Poster Card Container
  ctx.save();
  roundRect(ctx, 64, 64, W - 128, H - 128, 48);
  ctx.fillStyle = 'rgba(255, 253, 249, 0.88)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.stroke();
  ctx.restore();

  // Top Header Pill (Miyako Home Orange + White Hierarchy)
  ctx.fillStyle = '#1C1626';
  roundRect(ctx, 110, 108, 560, 52, 26);
  ctx.fill();
  ctx.fillStyle = '#FB923C';
  ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MIYAKO HOME', 136, 142);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('•  ĐỘC BẢN - CHUYÊN SÂU', 318, 141);

  ctx.fillStyle = '#6E6782';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`By ${diffuser.creatorName}`, W - 110, 141);
  ctx.textAlign = 'left';

  // Archetype Hero Title
  ctx.fillStyle = '#EC4899';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${archetype.badgeEmoji} ${archetype.titleEn.toUpperCase()}`, 110, 224);

  ctx.fillStyle = '#1E1B2E';
  ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(design.customName, 110, 290);

  ctx.fillStyle = '#4B445E';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Archetype: ${archetype.titleVi}`, 110, 338);

  // Center Left: Illustrated Reed Diffuser Bottle
  const bx = 270;
  const by = 640;

  // Reeds
  const reedAngles = [-0.28, -0.14, 0, 0.14, 0.28].slice(
    0,
    design.reedCount === 3 ? 3 : 5
  );
  ctx.strokeStyle = design.reedStyle === 'black_fiber' ? '#262335' : '#C89E6E';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  reedAngles.forEach((ang, idx) => {
    ctx.beginPath();
    ctx.moveTo(bx + (idx - 1.5) * 6, by - 120);
    ctx.lineTo(bx + Math.sin(ang) * 185, by - 310);
    ctx.stroke();
  });

  // Collar
  roundRect(ctx, bx - 34, by - 140, 68, 34, 10);
  ctx.fillStyle = '#D6B08C';
  ctx.fill();

  // Vessel body
  roundRect(ctx, bx - 105, by - 110, 210, 230, design.vesselShape === 'cube' ? 24 : 52);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#E7E0D6';
  ctx.stroke();

  // Colored Liquid inside vessel
  roundRect(ctx, bx - 92, by - 36, 184, 144, design.vesselShape === 'cube' ? 18 : 40);
  ctx.fillStyle = evaluation.blendedColorHex;
  ctx.fill();

  // Bottle front label
  roundRect(ctx, bx - 74, by - 16, 148, 86, 12);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.fillStyle = '#1E1B2E';
  ctx.textAlign = 'center';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(design.customName.slice(0, 18), bx, by + 24);
  ctx.fillStyle = '#6E6782';
  ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${design.reedCount} Reeds • Home Studio`, bx, by + 48);
  ctx.textAlign = 'left';

  // Center Right: Mini Fragrance Wheel Visualization
  const wx = 755;
  const wy = 560;
  const wr = 140;

  for (let i = 0; i < 12; i++) {
    const startAngle = ((i * 30 - 15 - 90) * Math.PI) / 180;
    const endAngle = (((i + 1) * 30 - 15 - 90) * Math.PI) / 180;
    const subMeta = Object.values(WHEEL_SUBFAMILY_MAP).find((s) => s.segmentIndex === i);
    const hasNote = !hideFormula && drops.some((d) => SCENT_NOTE_MAP[d.noteId]?.subfamily === subMeta?.id);

    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.arc(wx, wy, wr, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = hasNote ? subMeta?.colorHex ?? '#F9A8D4' : subMeta?.pastelHex ?? '#F3ECE1';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(wx, wy, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E1B2E';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${evaluation.overallScore}`, wx, wy + 4);
  ctx.fillStyle = '#6E6782';
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HARMONY', wx, wy + 24);
  ctx.textAlign = 'left';

  // Personality & Space Details
  let cursorY = 820;
  ctx.fillStyle = '#1E1B2E';
  ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  cursorY = wrapText(ctx, archetype.personalityVi, 110, cursorY, W - 220, 36);

  cursorY += 18;
  // Formula Pill List
  ctx.fillStyle = '#6E6782';
  ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CÔNG THỨC TINH DẦU', 110, cursorY);
  cursorY += 20;

  let pillX = 110;
  if (hideFormula) {
    ctx.fillStyle = '#1E1B2E';
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('???  Đố bạn đoán được!', pillX, cursorY + 34);
  }
  (hideFormula ? [] : drops).forEach((d) => {
    const note = SCENT_NOTE_MAP[d.noteId];
    if (!note) return;
    const label = `${note.emoji} ${note.nameVi} (${d.drops}g)`;
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText(label).width + 34;
    if (pillX + tw > W - 110) {
      pillX = 110;
      cursorY += 54;
    }
    roundRect(ctx, pillX, cursorY, tw, 42, 21);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = note.colorHex;
    ctx.stroke();
    ctx.fillStyle = '#1E1B2E';
    ctx.fillText(label, pillX + 17, cursorY + 28);
    pillX += tw + 14;
  });

  // Bottom Stats Grid
  const boxY = 1090;
  roundRect(ctx, 110, boxY, 415, 136, 26);
  ctx.fillStyle = '#FAF6F0';
  ctx.fill();
  ctx.fillStyle = '#6E6782';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KHÔNG GIAN LÝ TƯỞNG', 136, boxY + 38);
  ctx.fillStyle = '#1E1B2E';
  ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
  wrapText(ctx, evaluation.recommendedRoomVi, 136, boxY + 74, 365, 28);

  roundRect(ctx, 555, boxY, 415, 136, 26);
  ctx.fillStyle = '#FAF6F0';
  ctx.fill();
  ctx.fillStyle = '#6E6782';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ĐỘ TỎA & CẤU TRÚC', 581, boxY + 38);
  ctx.fillStyle = '#1E1B2E';
  ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(evaluation.scentThrowLabelVi, 581, boxY + 74);
  ctx.fillStyle = '#EC4899';
  ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `Top ${evaluation.topPct}% • Heart ${evaluation.heartPct}% • Base ${evaluation.basePct}%`,
    581,
    boxY + 108
  );

  return canvas;
}

function cardFileName(diffuser: CraftedDiffuser): string {
  const safeName = diffuser.design.customName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `scent-identity-${safeName || 'diffuser'}.png`;
}

export function downloadIdentityCard(diffuser: CraftedDiffuser, options?: IdentityCardOptions): void {
  const canvas = renderIdentityCard(diffuser, options);
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = cardFileName(diffuser);
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/** The card as a file, for the share sheet. */
export function renderIdentityCardFile(
  diffuser: CraftedDiffuser,
  options?: IdentityCardOptions
): Promise<File | null> {
  const canvas = renderIdentityCard(diffuser, options);
  if (!canvas) return Promise.resolve(null);
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob ? new File([blob], cardFileName(diffuser), { type: 'image/png' }) : null),
      'image/png'
    );
  });
}
