import * as THREE from 'three';
import { addInkOutline } from '../stage/sketch';
import { LabInstance } from './thermalLab';
import { sfx } from '../audio/sfx';

interface InkParticle {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  beakerX: number;
  hot: boolean;
}

/**
 * Flagship Interactive 3D Lab 2:
 * Twin Beakers Ink Diffusion (20°C vs 70°C) + Live Brownian Motion Microscope Viewfinder
 */
export function createBrownianLab(): LabInstance {
  const group = new THREE.Group();

  let dropped = false;
  let dropTime = 0;
  let coldProgress = 0;
  let hotProgress = 0;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f7fc,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc29855,
    roughness: 0.34,
    metalness: 0.65,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x2d3238,
    roughness: 0.45,
    metalness: 0.4,
  });

  const coldWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x7cb8e4,
    transparent: true,
    opacity: 0.26,
    roughness: 0.15,
    depthWrite: false,
  });

  const hotWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x91c2dc,
    transparent: true,
    opacity: 0.26,
    roughness: 0.15,
    depthWrite: false,
  });

  const beakerRadius = 0.56;
  const beakerHeight = 1.24;
  const waterHeight = 0.92;
  const coldX = -0.82;
  const hotX = 0.82;

  const buildBeaker = (x: number, isHot: boolean) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, 0);

    // Coaster / mini heater pad
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.68, 0.1, 24),
      isHot
        ? new THREE.MeshStandardMaterial({
            color: 0x452722,
            emissive: 0xd94826,
            emissiveIntensity: 0.55,
            roughness: 0.4,
          })
        : darkMetalMat,
    );
    pad.position.y = 0.05;
    pad.receiveShadow = true;
    addInkOutline(pad, 0x1a1612, 0.55);
    bGroup.add(pad);

    // Glass cylinder wall
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerRadius, beakerRadius * 0.96, beakerHeight, 24, 1, true),
      glassMat,
    );
    wall.position.y = 0.1 + beakerHeight / 2;
    addInkOutline(wall, 0x163853, 0.52);
    bGroup.add(wall);

    // Rim torus
    const rim = new THREE.Mesh(new THREE.TorusGeometry(beakerRadius, 0.018, 8, 28), glassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.1 + beakerHeight;
    bGroup.add(rim);

    // Water volume
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerRadius - 0.03, beakerRadius * 0.93, waterHeight, 24),
      isHot ? hotWaterMat : coldWaterMat,
    );
    water.position.y = 0.12 + waterHeight / 2;
    bGroup.add(water);

    // Pipette dropper suspended above beaker
    const pipette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.055, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: 0xe6eff5, transparent: true, opacity: 0.72 }),
    );
    pipette.position.set(0, 1.78, 0);
    addInkOutline(pipette, 0x1e1a16, 0.45);
    bGroup.add(pipette);

    const rubberBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xc24638, roughness: 0.6 }),
    );
    rubberBulb.scale.y = 1.3;
    rubberBulb.position.set(0, 2.06, 0);
    bGroup.add(rubberBulb);

    group.add(bGroup);
  };

  buildBeaker(coldX, false);
  buildBeaker(hotX, true);

  // Brass laboratory stand holding both pipettes
  const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.25, 12), brassMat);
  standPole.position.set(0, 1.12, -0.58);
  addInkOutline(standPole, 0x1c1712, 0.5);
  group.add(standPole);

  const standBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.05, 0.05), brassMat);
  standBar.position.set(0, 1.9, -0.28);
  addInkOutline(standBar, 0x1c1712, 0.5);
  group.add(standBar);

  // Ink diffusion particles (70 per beaker = 140)
  const particles: InkParticle[] = [];
  const pGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const inkMatCold = new THREE.MeshStandardMaterial({
    color: 0x263f9e,
    roughness: 0.35,
    transparent: true,
    opacity: 0.88,
  });
  const inkMatHot = new THREE.MeshStandardMaterial({
    color: 0x3b2c99,
    roughness: 0.35,
    transparent: true,
    opacity: 0.88,
  });

  const spawnParticles = () => {
    particles.forEach((p) => group.remove(p.mesh));
    particles.length = 0;

    [false, true].forEach((isHot) => {
      const bx = isHot ? hotX : coldX;
      for (let i = 0; i < 65; i++) {
        const mesh = new THREE.Mesh(pGeo, isHot ? inkMatHot : inkMatCold);
        const startPos = new THREE.Vector3(
          bx + (Math.random() - 0.5) * 0.06,
          1.02 + Math.random() * 0.14,
          (Math.random() - 0.5) * 0.06,
        );
        mesh.position.copy(startPos);
        mesh.visible = false;
        group.add(mesh);

        particles.push({
          mesh,
          pos: startPos.clone(),
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * (isHot ? 0.55 : 0.12),
            -(0.12 + Math.random() * (isHot ? 0.32 : 0.16)),
            (Math.random() - 0.5) * (isHot ? 0.55 : 0.12),
          ),
          beakerX: bx,
          hot: isHot,
        });
      }
    });
  };
  spawnParticles();

  // Brownian Motion 2D Microscope Canvas state
  let scopeCanvas: HTMLCanvasElement | null = null;
  let coldBarEl: HTMLElement | null = null;
  let hotBarEl: HTMLElement | null = null;
  let coldPctEl: HTMLElement | null = null;
  let hotPctEl: HTMLElement | null = null;

  const trail: { x: number; y: number }[] = [{ x: 126, y: 46 }];
  let brownAccum = 0;

  const resetExperiment = () => {
    dropped = false;
    dropTime = 0;
    coldProgress = 0;
    hotProgress = 0;
    coldWaterMat.color.setHex(0x7cb8e4);
    hotWaterMat.color.setHex(0x91c2dc);
    spawnParticles();
    trail.length = 0;
    trail.push({ x: 126, y: 46 });
    syncBars();
  };

  const triggerDrop = () => {
    resetExperiment();
    dropped = true;
    sfx.playDrop();
    particles.forEach((p) => {
      p.mesh.visible = true;
    });
  };

  const syncBars = () => {
    const cPct = Math.round(coldProgress * 100);
    const hPct = Math.round(hotProgress * 100);
    if (coldBarEl) coldBarEl.style.width = `${cPct}%`;
    if (hotBarEl) hotBarEl.style.width = `${hPct}%`;
    if (coldPctEl) coldPctEl.textContent = `${cPct}%`;
    if (hotPctEl) hotPctEl.textContent = `${hPct}%`;
  };

  const drawScope = (dt: number) => {
    if (!scopeCanvas) return;
    const ctx = scopeCanvas.getContext('2d');
    if (!ctx) return;
    const w = scopeCanvas.width;
    const h = scopeCanvas.height;

    brownAccum += dt;
    if (brownAccum > 0.075) {
      brownAccum = 0;
      const last = trail[trail.length - 1];
      const stepSize = dropped ? 9.5 : 5.5;
      const nx = THREE.MathUtils.clamp(last.x + (Math.random() - 0.5) * stepSize * 2, 16, w - 16);
      const ny = THREE.MathUtils.clamp(last.y + (Math.random() - 0.5) * stepSize * 2, 14, h - 14);
      trail.push({ x: nx, y: ny });
      if (trail.length > 48) trail.shift();
    }

    ctx.clearRect(0, 0, w, h);

    // Microscope crosshair
    ctx.strokeStyle = 'rgba(22, 56, 83, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Jagged Brownian trajectory
    ctx.strokeStyle = '#d97a41';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    trail.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    const head = trail[trail.length - 1];
    ctx.fillStyle = '#163853';
    ctx.beginPath();
    ctx.arc(head.x, head.y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#675f56';
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.fillText('KÍNH HIỂN VI · QUỸ ĐẠO BROWN', 8, 13);
  };

  const mountControls = (container: HTMLElement, onRequestFocusLab: () => void) => {
    container.innerHTML = `
      <div class="lab-eyebrow">THÍ NGHIỆM 02 · KHUẾCH TÁN</div>
      <h3 class="lab-title">Nước Lạnh <span style="white-space:nowrap">20 °C</span> vs Nóng <span style="white-space:nowrap">70 °C</span></h3>

      <button class="lab-action-btn" id="lab2-drop-btn">Nhỏ giọt mực đồng thời</button>
      <button class="lab-action-btn is-secondary" id="lab2-reset-btn">Rửa cốc & Thử lại</button>

      <div style="margin:10px 0 8px;">
        <div class="slider-head" style="font-size:11.5px;">
          <span>Cốc lạnh (20 °C)</span>
          <strong id="lab2-cold-pct" style="font-family:'JetBrains Mono',monospace">0%</strong>
        </div>
        <div style="height:7px;border-radius:99px;background:rgba(30,27,24,0.09);overflow:hidden;">
          <div id="lab2-cold-bar" style="height:100%;width:0%;background:#3574b8;transition:width 0.15s linear;"></div>
        </div>
      </div>

      <div style="margin:0 0 12px;">
        <div class="slider-head" style="font-size:11.5px;">
          <span>Cốc nóng (70 °C)</span>
          <strong id="lab2-hot-pct" style="font-family:'JetBrains Mono',monospace">0%</strong>
        </div>
        <div style="height:7px;border-radius:99px;background:rgba(30,27,24,0.09);overflow:hidden;">
          <div id="lab2-hot-bar" style="height:100%;width:0%;background:#d96236;transition:width 0.15s linear;"></div>
        </div>
      </div>

      <canvas class="lab-curve-canvas" id="lab2-scope" width="252" height="92"></canvas>
      <div class="lab-note">Nhiệt độ càng cao, chuyển động nhiệt hỗn loạn càng mạnh nên mực hòa tan đều chỉ trong vài giây.</div>
    `;

    scopeCanvas = container.querySelector('#lab2-scope');
    coldBarEl = container.querySelector('#lab2-cold-bar');
    hotBarEl = container.querySelector('#lab2-hot-bar');
    coldPctEl = container.querySelector('#lab2-cold-pct');
    hotPctEl = container.querySelector('#lab2-hot-pct');

    container.querySelector('#lab2-drop-btn')?.addEventListener('click', () => {
      onRequestFocusLab();
      triggerDrop();
    });

    container.querySelector('#lab2-reset-btn')?.addEventListener('click', () => {
      resetExperiment();
    });

    syncBars();
  };

  const coldTargetTint = new THREE.Color(0x5273ba);
  const hotTargetTint = new THREE.Color(0x3f43a8);
  const baseColdTint = new THREE.Color(0x7cb8e4);
  const baseHotTint = new THREE.Color(0x91c2dc);

  const update = (dt: number) => {
    drawScope(dt);

    if (!dropped) return;

    dropTime += dt;
    // Physically realistic contrast: cold water diffuses slowly (~38% max over demo window),
    // while 70°C hot water diffuses rapidly to 100%
    coldProgress = Math.min(0.38, dropTime / 42);
    hotProgress = Math.min(1, dropTime / 4.2);

    coldWaterMat.color.copy(baseColdTint).lerp(coldTargetTint, coldProgress * 0.72);
    hotWaterMat.color.copy(baseHotTint).lerp(hotTargetTint, hotProgress * 0.85);
    syncBars();

    const maxR = beakerRadius - 0.08;
    const minY = 0.18;
    const maxY = 0.12 + waterHeight - 0.06;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const jitter = p.hot ? 1.55 : 0.42;

      p.vel.x += (Math.random() - 0.5) * jitter * dt * 4;
      p.vel.y += (Math.random() - (p.hot ? 0.52 : 0.62)) * jitter * dt * 3.5;
      p.vel.z += (Math.random() - 0.5) * jitter * dt * 4;
      p.vel.multiplyScalar(p.hot ? 0.96 : 0.945);

      p.pos.addScaledVector(p.vel, dt);

      // Keep inside beaker cylinder
      const dx = p.pos.x - p.beakerX;
      const dz = p.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxR) {
        const scale = maxR / dist;
        p.pos.x = p.beakerX + dx * scale;
        p.pos.z = dz * scale;
        p.vel.x *= -0.7;
        p.vel.z *= -0.7;
      }
      if (p.pos.y < minY) { p.pos.y = minY; p.vel.y = Math.abs(p.vel.y) * 0.6; }
      if (p.pos.y > maxY) { p.pos.y = maxY; p.vel.y = -Math.abs(p.vel.y) * 0.6; }

      p.mesh.position.copy(p.pos);
    }
  };

  const dispose = () => {
    pGeo.dispose();
    glassMat.dispose();
    brassMat.dispose();
    darkMetalMat.dispose();
    coldWaterMat.dispose();
    hotWaterMat.dispose();
    inkMatCold.dispose();
    inkMatHot.dispose();
  };

  return { group, mountControls, update, dispose };
}
