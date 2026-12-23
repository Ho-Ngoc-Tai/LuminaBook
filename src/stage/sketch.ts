import * as THREE from 'three';

/**
 * Adds crisp architectural ink outlines to meshes so 3D laboratory equipment
 * feels like a living illustrated textbook rather than sterile plastic WebGL.
 */
export function addInkOutline(
  mesh: THREE.Mesh,
  color = 0x1e1a16,
  opacity = 0.55,
  thresholdAngle = 22,
): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
  });
  const lines = new THREE.LineSegments(edges, mat);
  mesh.add(lines);
  return lines;
}

/**
 * Generates a warm satin oak wood-grain CanvasTexture procedurally.
 */
export function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base warm oak gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c69d70');
  grad.addColorStop(0.5, '#b98d5f');
  grad.addColorStop(1, '#ae8254');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Organic wood fibers
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * 512;
    const h = 1 + Math.random() * 4;
    ctx.fillStyle =
      Math.random() > 0.5
        ? `rgba(92, 58, 28, ${0.04 + Math.random() * 0.08})`
        : `rgba(245, 222, 188, ${0.03 + Math.random() * 0.06})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const wave = (Math.random() - 0.5) * 14;
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y + (Math.random() - 0.5) * 6);
    ctx.lineTo(512, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Plank seam lines
  ctx.strokeStyle = 'rgba(72, 44, 20, 0.14)';
  ctx.lineWidth = 1.5;
  [128, 256, 384].forEach((py) => {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(512, py);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a cream archival paper CanvasTexture with subtle grid/print border for the right page.
 */
export function createRightPageTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1320;
  const ctx = canvas.getContext('2d')!;

  // Warm cream paper with center-gutter shadow on left edge
  const bg = ctx.createLinearGradient(0, 0, 1024, 0);
  bg.addColorStop(0, '#dfd4be');
  bg.addColorStop(0.08, '#f6f0e2');
  bg.addColorStop(1, '#fbf7ee');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1320);

  // Subtle blueprint laboratory grid in center area
  ctx.strokeStyle = 'rgba(22, 56, 83, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 110; x <= 930; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 190);
    ctx.lineTo(x, 1140);
    ctx.stroke();
  }
  for (let y = 190; y <= 1140; y += 40) {
    ctx.beginPath();
    ctx.moveTo(110, y);
    ctx.lineTo(930, y);
    ctx.stroke();
  }

  // Running head
  ctx.fillStyle = '#7c7266';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('PHÒNG THÍ NGHIỆM 3D TRỰC TIẾP', 110, 92);
  ctx.textAlign = 'right';
  ctx.fillText('LUMINABOOK LAB', 930, 92);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(30, 27, 24, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 114);
  ctx.lineTo(930, 114);
  ctx.stroke();

  // Bottom caption under 3D pop-up stage
  ctx.fillStyle = '#163853';
  ctx.font = '700 28px "Fraunces", Georgia, serif';
  ctx.fillText(title, 110, 1210);

  ctx.fillStyle = '#5c5348';
  ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText(subtitle, 110, 1248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
