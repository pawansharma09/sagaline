import type { UniverseMeta, UniverseMotif } from '../types/universe';
import { formatRuntime, hexToRgba } from './format';

export type ShareCardFormat = 'story' | 'wide';

export interface ShareCardData {
  universe: UniverseMeta;
  watchedCount: number;
  totalCount: number;
  percent: number;
  watchedMinutes: number;
  remainingMinutes: number;
  favoriteEra: string;
  viewerName?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: UniverseMotif,
  accent: string,
  width: number,
  height: number
) {
  ctx.save();
  const cx = width * 0.78;
  const cy = height * 0.24;
  ctx.strokeStyle = hexToRgba(accent, 0.22);
  ctx.fillStyle = hexToRgba(accent, 0.1);
  ctx.lineWidth = 2.5;

  switch (motif) {
    case 'cosmos':
      for (const radius of [160, 260, 380]) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(accent, radius === 160 ? 0.34 : 0.13);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 82, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'crest':
      for (const scale of [1, 1.55]) {
        const r = 160 * scale;
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) {
          const angle = (Math.PI / 3) * i - Math.PI / 2;
          const px = cx + r * Math.cos(angle);
          const py = cy + r * Math.sin(angle);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = hexToRgba(accent, scale === 1 ? 0.34 : 0.15);
        ctx.stroke();
      }
      break;
    case 'hyperspace':
      ctx.beginPath();
      ctx.arc(cx - 40, cy, 72, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(accent, 0.24);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 140, cy + 56, 34, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(accent, 0.15);
      ctx.fill();
      for (let i = 0; i < 14; i += 1) {
        const angle = (i / 14) * Math.PI * 2;
        const inner = 150 + (i % 3) * 40;
        const outer = 520 + (i % 4) * 100;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
        ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
        ctx.strokeStyle = hexToRgba(accent, 0.14);
        ctx.stroke();
      }
      break;
    case 'lantern':
      ctx.beginPath();
      ctx.arc(cx, cy + 40, 140, Math.PI, 0);
      ctx.lineTo(cx + 140, cy + 320);
      ctx.lineTo(cx - 140, cy + 320);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 40, 42, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(accent, 0.32);
      ctx.fill();
      break;
    case 'radar':
      for (const r of [110, 210, 320]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.setLineDash(r === 320 ? [12, 16] : []);
        ctx.strokeStyle = hexToRgba(accent, r === 110 ? 0.35 : 0.14);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      break;
    case 'slash':
      for (const offset of [-32, 0, 34]) {
        ctx.beginPath();
        ctx.moveTo(width * 0.45 + offset, height * 0.65);
        ctx.lineTo(width + offset, height * 0.05);
        ctx.lineWidth = offset === 0 ? 5 : 2;
        ctx.strokeStyle = hexToRgba(accent, offset === 0 ? 0.36 : 0.16);
        ctx.stroke();
      }
      break;
    case 'peaks':
      ctx.beginPath();
      ctx.arc(cx, cy, 130, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(accent, 0.35);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(width * 0.25, height * 0.48);
      ctx.lineTo(width * 0.52, height * 0.26);
      ctx.lineTo(width * 0.68, height * 0.39);
      ctx.lineTo(width * 0.85, height * 0.2);
      ctx.lineTo(width * 1.05, height * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'arcane':
      ctx.beginPath();
      ctx.moveTo(cx, cy - 190);
      ctx.lineTo(cx + 155, cy);
      ctx.lineTo(cx, cy + 190);
      ctx.lineTo(cx - 155, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 92, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'crosshair':
      ctx.beginPath();
      ctx.arc(cx, cy, 170, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(accent, 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.setLineDash([16, 12]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(cx - 240, cy);
      ctx.lineTo(cx - 58, cy);
      ctx.moveTo(cx + 58, cy);
      ctx.lineTo(cx + 240, cy);
      ctx.moveTo(cx, cy - 240);
      ctx.lineTo(cx, cy - 58);
      ctx.moveTo(cx, cy + 58);
      ctx.lineTo(cx, cy + 240);
      ctx.stroke();
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(cx, cy + 200);
      ctx.bezierCurveTo(cx - 150, cy + 110, cx - 160, cy - 20, cx - 60, cy - 120);
      ctx.bezierCurveTo(cx - 35, cy - 60, cx - 5, cy - 75, cx, cy - 210);
      ctx.bezierCurveTo(cx + 110, cy - 95, cx + 175, cy + 60, cx + 80, cy + 150);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'moon':
      ctx.beginPath();
      ctx.arc(cx, cy, 175, 0, Math.PI * 2);
      ctx.setLineDash([10, 14]);
      ctx.strokeStyle = hexToRgba(accent, 0.16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cx, cy, 115, 0.4, Math.PI * 1.78);
      ctx.arc(cx + 42, cy - 18, 92, Math.PI * 1.68, 0.55, true);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(accent, 0.22);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.34);
      ctx.stroke();
      break;
    case 'badge':
      ctx.beginPath();
      ctx.moveTo(cx, cy - 185);
      ctx.lineTo(cx + 165, cy - 115);
      ctx.lineTo(cx + 130, cy + 95);
      ctx.lineTo(cx, cy + 195);
      ctx.lineTo(cx - 130, cy + 95);
      ctx.lineTo(cx - 165, cy - 115);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'helix':
      ctx.beginPath();
      ctx.arc(cx, cy, 165, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(accent, 0.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 190, cy - 190);
      ctx.lineTo(cx + 190, cy + 190);
      ctx.moveTo(cx + 190, cy - 190);
      ctx.lineTo(cx - 190, cy + 190);
      ctx.lineWidth = 8;
      ctx.strokeStyle = hexToRgba(accent, 0.32);
      ctx.stroke();
      break;
    case 'titan':
      ctx.beginPath();
      ctx.moveTo(width * 0.35, height * 0.46);
      ctx.lineTo(width * 0.52, height * 0.28);
      ctx.lineTo(width * 0.61, height * 0.36);
      ctx.lineTo(width * 0.76, height * 0.14);
      ctx.lineTo(width * 0.88, height * 0.34);
      ctx.lineTo(width * 1.05, height * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
  }

  ctx.restore();
}

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  accent: string
) {
  ctx.save();
  // Mini brand mark icon
  drawRoundedRect(ctx, x, y - 34, 44, 44, 11);
  ctx.fillStyle = '#151924';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = '#747D94';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 22);
  ctx.lineTo(x + 12, y - 2);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x + 12, y - 21, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F4F6FA';
  drawRoundedRect(ctx, x + 21, y - 24, 14, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(161,169,188,0.72)';
  drawRoundedRect(ctx, x + 21, y - 14, 11, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(161,169,188,0.42)';
  drawRoundedRect(ctx, x + 21, y - 4, 8, 5, 2.5);
  ctx.fill();

  ctx.font = '700 30px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = '#F4F6FA';
  ctx.textBaseline = 'middle';
  ctx.fillText('SagaLine', x + 58, y - 11);
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderProgressCardToCanvas(
  canvas: HTMLCanvasElement,
  data: ShareCardData,
  format: ShareCardFormat
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = format === 'story' ? 1080 : 1920;
  const height = format === 'story' ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { universe, watchedCount, totalCount, percent, watchedMinutes, remainingMinutes, favoriteEra, viewerName } = data;
  const accent = universe.accentColor;

  // Deep obsidian background
  ctx.fillStyle = '#07080B';
  ctx.fillRect(0, 0, width, height);

  // Ambient radial glows
  const topGlow = ctx.createRadialGradient(
    width * 0.18,
    height * 0.12,
    0,
    width * 0.18,
    height * 0.12,
    Math.max(width, height) * 0.72
  );
  topGlow.addColorStop(0, hexToRgba(accent, 0.28));
  topGlow.addColorStop(0.5, hexToRgba(accent, 0.06));
  topGlow.addColorStop(1, 'rgba(7,8,11,0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, height);

  const bottomGlow = ctx.createRadialGradient(
    width * 0.85,
    height * 0.9,
    0,
    width * 0.85,
    height * 0.9,
    Math.max(width, height) * 0.55
  );
  bottomGlow.addColorStop(0, hexToRgba(accent, 0.14));
  bottomGlow.addColorStop(1, 'rgba(7,8,11,0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative motif
  drawMotif(ctx, universe.artworkMotif, accent, width, height);

  // Inner editorial frame border
  const pad = format === 'story' ? 68 : 64;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 44);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (format === 'story') {
    // --- 9:16 STORY LAYOUT (1080 x 1920) ---
    drawWatermark(ctx, 118, 168, accent);

    // Genre pill
    ctx.font = '600 24px "Inter", system-ui, sans-serif';
    const pillLabel = `${universe.category.toUpperCase()}  ·  WATCH REPORT`;
    const pillW = ctx.measureText(pillLabel).width + 48;
    drawRoundedRect(ctx, 118, 250, pillW, 54, 27);
    ctx.fillStyle = hexToRgba(accent, 0.16);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(accent, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textBaseline = 'middle';
    ctx.fillText(pillLabel, 142, 277);

    // Universe Name
    ctx.font = '800 84px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = '#F4F6FA';
    ctx.textBaseline = 'top';
    const titleLines = wrapText(ctx, universe.name, width - 236).slice(0, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, 118, 344 + idx * 94);
    });

    const afterTitleY = 344 + titleLines.length * 94 + (viewerName ? 22 : 12);
    if (viewerName && viewerName.trim()) {
      ctx.font = '500 32px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#A1A9BC';
      ctx.fillText(`Tracked by ${viewerName.trim()}`, 118, afterTitleY);
    }

    // Center Completion Ring
    const ringCx = width / 2;
    const ringCy = 910;
    const ringR = 235;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 34;
    ctx.stroke();

    if (percent > 0) {
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + (Math.PI * 2 * percent) / 100;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringR, startAngle, endAngle);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.shadowColor = hexToRgba(accent, 0.55);
      ctx.shadowBlur = 32;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 132px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${percent}%`, ringCx, ringCy - 18);

    ctx.font = '600 32px "Inter", system-ui, sans-serif';
    ctx.fillStyle = '#A1A9BC';
    ctx.fillText(`${watchedCount} of ${totalCount} titles watched`, ringCx, ringCy + 76);
    ctx.textAlign = 'left';

    // Stat Cards
    const statsY = 1245;
    const cardW = (width - 236 - 28) / 2;
    const drawStat = (x: number, y: number, w: number, h: number, label: string, value: string, highlight = false) => {
      drawRoundedRect(ctx, x, y, w, h, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.strokeStyle = highlight ? hexToRgba(accent, 0.45) : 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textBaseline = 'top';
      ctx.font = '600 22px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#7C859C';
      ctx.fillText(label.toUpperCase(), x + 32, y + 32);

      ctx.font = '700 44px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = highlight ? accent : '#F4F6FA';
      const valLines = wrapText(ctx, value, w - 64).slice(0, 2);
      valLines.forEach((line, idx) => {
        ctx.fillText(line, x + 32, y + 76 + idx * 50);
      });
    };

    drawStat(118, statsY, cardW, 180, 'Time Watched', watchedMinutes > 0 ? formatRuntime(watchedMinutes) : '0h', true);
    drawStat(118 + cardW + 28, statsY, cardW, 180, 'Remaining', remainingMinutes > 0 ? formatRuntime(remainingMinutes) : 'Complete!');
    drawStat(118, statsY + 210, width - 236, 180, 'Favorite Era', favoriteEra);

    // Bottom watermark bar
    ctx.font = '500 26px "Inter", system-ui, sans-serif';
    ctx.fillStyle = '#747D94';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Every story, in the order it unfolds  ·  sagaline.app', width / 2, 1775);
    ctx.textAlign = 'left';
  } else {
    // --- 16:9 WIDE LAYOUT (1920 x 1080) ---
    drawWatermark(ctx, 118, 154, accent);

    // Left Column: Title + Stats
    const leftX = 118;
    const leftMaxW = 1040;

    ctx.font = '600 22px "Inter", system-ui, sans-serif';
    const pillLabel = `${universe.category.toUpperCase()}  ·  WATCH REPORT`;
    const pillW = ctx.measureText(pillLabel).width + 44;
    drawRoundedRect(ctx, leftX, 232, pillW, 48, 24);
    ctx.fillStyle = hexToRgba(accent, 0.16);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(accent, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textBaseline = 'middle';
    ctx.fillText(pillLabel, leftX + 22, 256);

    ctx.font = '800 84px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = '#F4F6FA';
    ctx.textBaseline = 'top';
    const titleLines = wrapText(ctx, universe.name, leftMaxW).slice(0, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, leftX, 316 + idx * 94);
    });

    if (viewerName && viewerName.trim()) {
      ctx.font = '500 30px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#A1A9BC';
      ctx.fillText(`Tracked by ${viewerName.trim()}`, leftX, 316 + titleLines.length * 94 + 14);
    }

    // Horizontal stats strip
    const statY = 635;
    const gap = 24;
    const colW = 320;
    const items = [
      { label: 'Time Watched', value: watchedMinutes > 0 ? formatRuntime(watchedMinutes) : '0h', hi: true },
      { label: 'Remaining', value: remainingMinutes > 0 ? formatRuntime(remainingMinutes) : 'Complete!', hi: false },
      { label: 'Favorite Era', value: favoriteEra, hi: false },
    ];

    items.forEach((item, idx) => {
      const bx = leftX + idx * (colW + gap);
      const bw = idx === 2 ? 380 : colW;
      drawRoundedRect(ctx, bx, statY, bw, 190, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.strokeStyle = item.hi ? hexToRgba(accent, 0.45) : 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '600 20px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#7C859C';
      ctx.fillText(item.label.toUpperCase(), bx + 28, statY + 30);

      ctx.font = idx === 2 ? '700 34px "Outfit", system-ui, sans-serif' : '700 44px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = item.hi ? accent : '#F4F6FA';
      const lines = wrapText(ctx, item.value, bw - 56).slice(0, 2);
      lines.forEach((line, lIdx) => {
        ctx.fillText(line, bx + 28, statY + 76 + lIdx * 42);
      });
    });

    // Right Column: Completion Ring
    const ringCx = 1520;
    const ringCy = height / 2 - 10;
    const ringR = 235;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 34;
    ctx.stroke();

    if (percent > 0) {
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + (Math.PI * 2 * percent) / 100;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringR, startAngle, endAngle);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.shadowColor = hexToRgba(accent, 0.55);
      ctx.shadowBlur = 32;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 128px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${percent}%`, ringCx, ringCy - 18);

    ctx.font = '600 28px "Inter", system-ui, sans-serif';
    ctx.fillStyle = '#A1A9BC';
    ctx.fillText(`${watchedCount} / ${totalCount} titles`, ringCx, ringCy + 72);
    ctx.textAlign = 'left';

    // Footer watermark
    ctx.font = '500 24px "Inter", system-ui, sans-serif';
    ctx.fillStyle = '#747D94';
    ctx.textBaseline = 'middle';
    ctx.fillText('Every story, in the order it unfolds  ·  sagaline.app', leftX, 945);
  }
}

export function computeFavoriteEra(
  watchedIds: Set<string>,
  entries: { id: string; era: string }[]
): string {
  if (watchedIds.size === 0 || entries.length === 0) {
    return 'Just getting started';
  }

  const stats = new Map<string, { watched: number; total: number }>();
  for (const entry of entries) {
    const cur = stats.get(entry.era) ?? { watched: 0, total: 0 };
    cur.total += 1;
    if (watchedIds.has(entry.id)) cur.watched += 1;
    stats.set(entry.era, cur);
  }

  let bestEra = 'Just getting started';
  let bestWatched = 0;
  let bestRatio = -1;

  for (const [era, { watched, total }] of stats.entries()) {
    if (watched === 0) continue;
    const ratio = watched / total;
    if (watched > bestWatched || (watched === bestWatched && ratio > bestRatio)) {
      bestEra = era;
      bestWatched = watched;
      bestRatio = ratio;
    }
  }

  return bestEra;
}
