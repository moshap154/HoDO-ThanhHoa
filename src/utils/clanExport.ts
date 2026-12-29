import type { ClanProfileSettings, ClanUnit } from '../types/genealogy';
import { formatPersonDisplayName } from './genealogyParser';

export interface ClanExportActions {
  exportPng: () => void;
  exportSvg: () => void;
  exportPdf: () => void;
}

export function buildClanExportSvgString(
  units: ClanUnit[],
  clanProfile?: ClanProfileSettings
): { width: number; height: number; svg: string } {
  const displayName = (clanProfile?.displayName || 'Dòng Họ Đỗ Tự Huy').toUpperCase();
  const safeTitle = displayName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const summaryLines = units.map((u, idx) => {
    const label = u.isDaughterGroup
      ? `${u.paperId} ${u.daughters.length} Con gái: ${u.daughters.map((d) => d.name).join(', ')}`
      : `${u.paperId ? `[${u.paperId}] ` : ''}${formatPersonDisplayName(u.husband.title, u.husband.name)}`;
    const safe = label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const indent = (u.generation + 2) * 24;
    const fill = u.isMartyr ? '#991B1B' : '#1C1917';
    return `<text x="${24 + indent}" y="${84 + idx * 24}" font-family="sans-serif" font-size="13" fill="${fill}">${safe} · Đời ${u.generation}</text>`;
  });
  const height = Math.max(420, 120 + summaryLines.length * 24);
  return {
    width: 960,
    height,
    svg: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}">
  <rect width="100%" height="100%" fill="#FBF9F5"/>
  <rect x="12" y="12" width="936" height="${height - 24}" fill="none" stroke="#D6D3D1" stroke-width="1.5"/>
  <text x="24" y="44" font-family="serif" font-size="22" font-weight="bold" fill="#991B1B">GIA PHẢ ${safeTitle} · ${units.length} cụm hồ sơ</text>
  ${summaryLines.join('\n  ')}
</svg>`,
  };
}

function getExportFileSlug(clanProfile?: ClanProfileSettings): string {
  const base = (clanProfile?.shortName || clanProfile?.displayName || 'ho-do-tu-huy')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `pha-do-${base || 'gia-pha'}`;
}

export function downloadSvgString(
  svg: string,
  fileNameBase?: string,
  clanProfile?: ClanProfileSettings
): void {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileNameBase || getExportFileSlug(clanProfile)}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadPngFromSvgString(
  width: number,
  height: number,
  svg: string,
  fileNameBase?: string,
  clanProfile?: ClanProfileSettings
): void {
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const scale = width * 2 > 12000 || height * 2 > 12000 ? 1 : 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(scale, scale);
      ctx.fillStyle = '#FBF9F5';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${fileNameBase || getExportFileSlug(clanProfile)}.png`;
          a.click();
          URL.revokeObjectURL(pngUrl);
        }
        URL.revokeObjectURL(url);
      }, 'image/png');
    } else {
      URL.revokeObjectURL(url);
    }
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}

export function downloadClanExportSvg(
  units: ClanUnit[],
  clanProfile?: ClanProfileSettings
): void {
  const { svg } = buildClanExportSvgString(units, clanProfile);
  downloadSvgString(svg, undefined, clanProfile);
}

export function downloadClanExportPng(
  units: ClanUnit[],
  clanProfile?: ClanProfileSettings
): void {
  const { width, height, svg } = buildClanExportSvgString(units, clanProfile);
  downloadPngFromSvgString(width, height, svg, undefined, clanProfile);
}
