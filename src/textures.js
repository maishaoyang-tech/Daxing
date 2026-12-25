import * as THREE from 'three';
import { RHINO_SIGNS } from './rhino-profiles.js';

const FONT = '"Noto Sans CJK SC", "Source Han Sans SC", "Microsoft YaHei", sans-serif';

function canvasFor(bodyH) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 3072;
  const ctx = canvas.getContext('2d');
  const sx = canvas.width;
  const sy = canvas.height;
  return { canvas, ctx, sx, sy, bodyH };
}

function makeDrawer(data, width) {
  const { ctx, sx, sy, bodyH } = data;
  const X = (x) => (x / width) * sx;
  const Y = (y) => (1 - y / bodyH) * sy;
  const S = (m) => (m / bodyH) * sy;
  function text(str, x, y, size, color = '#F5F7EF', align = 'left', weight = 700) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${S(size)}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, X(x), Y(y));
  }
  function arrow(x, y, dir = 'up', size = 0.075, color = '#F5F7EF') {
    const pts = {
      up: [[0, 0.5], [0, -0.5], [0, 0.5], [-0.32, 0.15], [0, 0.5], [0.32, 0.15]],
      right: [[-0.5, 0], [0.5, 0], [0.5, 0], [0.15, -0.32], [0.5, 0], [0.15, 0.32]],
      left: [[0.5, 0], [-0.5, 0], [-0.5, 0], [-0.15, -0.32], [-0.5, 0], [-0.15, 0.32]],
      ne: [[-0.4, 0.4], [0.4, -0.4], [0.4, -0.4], [-0.05, -0.4], [0.4, -0.4], [0.4, 0.05]],
    }[dir];
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(5, S(size * 0.1));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      ctx.moveTo(X(x + pts[i][0] * size), Y(y + pts[i][1] * size));
      ctx.lineTo(X(x + pts[i + 1][0] * size), Y(y + pts[i + 1][1] * size));
    }
    ctx.stroke();
  }
  function numberBadge(n, x, y, r, bg, fg) {
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(X(x), Y(y), S(r), 0, Math.PI * 2); ctx.fill();
    text(String(n), x, y, r * 0.9, fg, 'center', 800);
  }
  return { text, arrow, numberBadge, X, Y, S, ctx };
}

function exhibitionIcon(d, x, y, scale = 1) {
  const { ctx, X, Y, S } = d;
  ctx.strokeStyle = '#175846'; ctx.lineWidth = S(0.006 * scale); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(X(x - 0.08 * scale), Y(y));
  ctx.quadraticCurveTo(X(x), Y(y + 0.065 * scale), X(x + 0.08 * scale), Y(y));
  ctx.stroke();
  for (const dx of [-0.05, 0, 0.05]) {
    ctx.beginPath(); ctx.moveTo(X(x + dx * scale), Y(y)); ctx.lineTo(X(x + dx * scale), Y(y - 0.07 * scale)); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(X(x - 0.075 * scale), Y(y - 0.07 * scale)); ctx.lineTo(X(x + 0.075 * scale), Y(y - 0.07 * scale)); ctx.stroke();
  ctx.fillStyle = '#F5CB45'; ctx.beginPath(); ctx.arc(X(x + 0.055 * scale), Y(y + 0.055 * scale), S(0.022 * scale), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6EC4D0'; ctx.lineWidth = S(0.005 * scale);
  for (const dy of [-0.09, -0.115]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const px = x - 0.075 * scale + i * 0.15 * scale / 24;
      const py = y + dy * scale + Math.sin(i / 24 * Math.PI * 4) * 0.008 * scale;
      i ? ctx.lineTo(X(px), Y(py)) : ctx.moveTo(X(px), Y(py));
    }
    ctx.stroke();
  }
}

function flowerIcon(d, x, y, scale = 1) {
  const { ctx, X, Y, S } = d;
  ctx.strokeStyle = '#2E6B46'; ctx.lineWidth = S(0.006 * scale); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X(x), Y(y - 0.16 * scale)); ctx.quadraticCurveTo(X(x - 0.02 * scale), Y(y - 0.06 * scale), X(x + 0.015 * scale), Y(y + 0.08 * scale)); ctx.stroke();
  for (const [dx, dy] of [[-0.04, -0.04], [0.055, 0.015], [-0.025, 0.075]]) {
    ctx.beginPath(); ctx.moveTo(X(x), Y(y + dy * scale)); ctx.lineTo(X(x + dx * scale), Y(y + (dy + 0.035) * scale)); ctx.stroke();
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * Math.PI * 2;
      ctx.fillStyle = '#F7F7EE';
      ctx.beginPath(); ctx.arc(X(x + dx * scale + Math.cos(a) * 0.014 * scale), Y(y + (dy + 0.035) * scale + Math.sin(a) * 0.014 * scale), S(0.012 * scale), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#E9C64D'; ctx.beginPath(); ctx.arc(X(x + dx * scale), Y(y + (dy + 0.035) * scale), S(0.007 * scale), 0, Math.PI * 2); ctx.fill();
  }
}

function carIcon(d, x, y, scale = 1) {
  const { ctx, X, Y, S } = d;
  ctx.strokeStyle = '#175846'; ctx.lineWidth = S(0.006 * scale); ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(X(x - 0.085 * scale), Y(y - 0.025 * scale));
  ctx.lineTo(X(x - 0.06 * scale), Y(y + 0.035 * scale));
  ctx.lineTo(X(x + 0.05 * scale), Y(y + 0.035 * scale));
  ctx.lineTo(X(x + 0.08 * scale), Y(y - 0.025 * scale));
  ctx.lineTo(X(x + 0.095 * scale), Y(y - 0.025 * scale));
  ctx.lineTo(X(x + 0.095 * scale), Y(y - 0.07 * scale));
  ctx.lineTo(X(x - 0.095 * scale), Y(y - 0.07 * scale));
  ctx.closePath(); ctx.stroke();
  for (const dx of [-0.055, 0.055]) {
    ctx.beginPath(); ctx.arc(X(x + dx * scale), Y(y - 0.072 * scale), S(0.014 * scale), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#F5CB45'; ctx.beginPath(); ctx.arc(X(x + 0.045 * scale), Y(y + 0.085 * scale), S(0.022 * scale), 0, Math.PI * 2); ctx.fill();
}

function drawBaseRegions(ctx, type, width, bodyH, sx, sy) {
  for (const region of RHINO_SIGNS[type].regions) {
    ctx.fillStyle = region.color;
    ctx.beginPath();
    region.points.forEach(([x, y], index) => {
      const px = (x / width + 0.5) * sx;
      const py = (1 - y / bodyH) * sy;
      if (index) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }
}

export function createSignTexture(type, panel, width, bodyH) {
  const data = canvasFor(bodyH);
  const { ctx, canvas } = data;
  const d = makeDrawer(data, width);
  const human = type === 'human';
  const colors = { base: '#FFFFFF', mid: '#C6CBB7', lower: '#AE6848', ink: '#F5F7EF', dark: '#175846' };
  const bg = panel === 'base' ? colors.base : panel === 'mid' ? colors.mid : colors.lower;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (panel === 'base') drawBaseRegions(ctx, type, width, bodyH, canvas.width, canvas.height);

  if (human && panel === 'base') {
    d.arrow(width * 0.5, bodyH - 0.16, 'up', 0.075);
    d.text('商业北岸', width * 0.5, bodyH - 0.34, 0.055, colors.ink, 'center');
    d.text('NORTH SHORE SHOPS', width * 0.5, bodyH - 0.40, 0.018, colors.ink, 'center', 500);
    d.arrow(0.065, 0.86, 'left', 0.065);
    d.text('商业西岸', 0.04, 0.69, 0.052, colors.ink);
    d.text('WEST SHORE SHOPS', 0.04, 0.64, 0.017, colors.ink, 'left', 500);
  }
  if (human && panel === 'mid') {
    d.text('展示中心', 0.30, 1.22, 0.053, colors.dark);
    d.arrow(width - 0.06, 1.16, 'right', 0.06, colors.dark);
    d.text('EXHIBITION CENTER', 0.303, 1.165, 0.016, colors.dark, 'left', 500);
    exhibitionIcon(d, width * 0.90, 1.02, 0.70);
  }
  if (human && panel === 'lower') {
    d.numberBadge(13, 0.055, 0.55, 0.029, '#287054', '#F5F7EF');
    d.text('樱花坪', 0.105, 0.55, 0.052, colors.dark);
    d.arrow(width - 0.055, 0.55, 'ne', 0.055, colors.dark);
    d.text('CHERRY BLOSSOM LAWN', 0.105, 0.50, 0.015, colors.dark, 'left', 500);
    flowerIcon(d, width * 0.46, 0.23, 1.1);
  }
  if (!human && panel === 'base') {
    d.text('P', 0.07, bodyH - 0.22, 0.18, colors.ink, 'left', 900);
    d.arrow(width - 0.16, bodyH - 0.22, 'right', 0.12, colors.ink);
    d.arrow(0.065, 0.94, 'left', 0.07, colors.ink);
    d.text('展示中心', 0.04, 0.79, 0.057, colors.ink);
    d.text('EXHIBITION CENTER', 0.04, 0.735, 0.017, colors.ink, 'left', 500);
  }
  if (!human && panel === 'mid') {
    d.text('停车场', width * 0.52, 1.17, 0.078, colors.dark, 'center');
    d.text('PARKING', width * 0.52, 1.09, 0.025, colors.dark, 'center', 500);
    carIcon(d, width * 0.55, 0.88, 1.15);
  }
  if (!human && panel === 'lower') {
    d.arrow(0.08, 0.52, 'right', 0.07, '#F5F7EF');
    d.text('商业西岸', 0.04, 0.23, 0.058, '#F5F7EF');
    d.text('WEST SHORE SHOPS', 0.04, 0.17, 0.017, '#F5F7EF', 'left', 500);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
