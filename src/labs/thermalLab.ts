import * as THREE from 'three';
import { addInkOutline } from '../stage/sketch';

export interface LabInstance {
  group: THREE.Group;
  mountControls: (container: HTMLElement, onRequestFocusLab: () => void) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

interface Molecule {
  mesh: THREE.Mesh;
  latticePos: THREE.Vector3;
  amorphousPos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  phase: number;
}

/**
 * Flagship Interactive 3D Lab 1:
 * Thermal Chamber — Solid Crystal Lattice -> Liquid -> Gas Phase Transition (-20°C to 140°C)
 */
export function createThermalLab(): LabInstance {
  const group = new THREE.Group();

  // State
  let temp = -12; // °C
  let autoHeating = false;
  let isCrystal = true;

  // Materials
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x2f343b,
    roughness: 0.45,
    metalness: 0.35,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc59a56,
    roughness: 0.32,
    metalness: 0.65,
  });
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a26,
    emissive: new THREE.Color(0xff4411),
    emissiveIntensity: 0,
    roughness: 0.4,
    metalness: 0.5,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf4fa,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Inductive Hotplate Base
  const plateBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 2.3), baseMat);
  plateBase.position.set(0, 0.12, 0);
  plateBase.castShadow = true;
  plateBase.receiveShadow = true;
  addInkOutline(plateBase, 0x161412, 0.65);
  group.add(plateBase);

  // Brass control knob on front of hotplate
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.1, 18), brassMat);
  knob.rotation.x = Math.PI / 2;
  knob.position.set(0.76, 0.12, 1.18);
  addInkOutline(knob, 0x1a1510, 0.5);
  group.add(knob);

  // Glowing circular heating coil rings
  [0.34, 0.58, 0.82].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.032, 10, 36), coilMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.255, 0);
    group.add(ring);
  });

  // Warm point light emitted by hotplate when heating
  const heatGlowLight = new THREE.PointLight(0xff5a22, 0, 4.5);
  heatGlowLight.position.set(0, 0.45, 0);
  group.add(heatGlowLight);

  // 2. Glass Thermal Chamber
  const chamberW = 1.72;
  const chamberH = 1.85;
  const chamberD = 1.72;
  const chamberY = 0.28 + chamberH / 2;

  const chamberMesh = new THREE.Mesh(
    new THREE.BoxGeometry(chamberW, chamberH, chamberD),
    glassMat,
  );
  chamberMesh.position.set(0, chamberY, 0);
  addInkOutline(chamberMesh, 0x163853, 0.58);
  group.add(chamberMesh);

  // Slim open brass perimeter frame on chamber top (unobstructed overhead view of molecules)
  const rimBarT = 0.05;
  const rimY = 0.28 + chamberH + 0.02;
  const rimConfigs: [number, number, number, number, number][] = [
    [chamberW + 0.06, rimBarT, rimBarT, 0, chamberD / 2],
    [chamberW + 0.06, rimBarT, rimBarT, 0, -chamberD / 2],
    [rimBarT, rimBarT, chamberD + 0.06, chamberW / 2, 0],
    [rimBarT, rimBarT, chamberD + 0.06, -chamberW / 2, 0],
  ];
  rimConfigs.forEach(([w, h, d, x, z]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brassMat);
    bar.position.set(x, rimY, z);
    addInkOutline(bar, 0x1c1712, 0.45);
    group.add(bar);
  });

  // 3. Vertical Mercury Thermometer attached beside chamber
  const thermoGroup = new THREE.Group();
  thermoGroup.position.set(1.22, 0.24, 0);
  const thermoStand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 0.08), new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.7 }));
  thermoStand.position.y = 0.96;
  addInkOutline(thermoStand, 0x221d18, 0.5);
  thermoGroup.add(thermoStand);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xd14232, roughness: 0.25 }),
  );
  bulb.position.set(0, 0.14, 0.06);
  thermoGroup.add(bulb);

  const mercuryMat = new THREE.MeshStandardMaterial({ color: 0xd94332, emissive: 0x521008, roughness: 0.25 });
  const mercuryCol = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1, 12), mercuryMat);
  mercuryCol.position.set(0, 0.2, 0.06);
  thermoGroup.add(mercuryCol);
  group.add(thermoGroup);

  // 4. 64 Real-time 3D Water/Crystal Molecules
  const molecules: Molecule[] = [];
  const molGeo = new THREE.SphereGeometry(0.085, 16, 14);
  const molBaseMat = new THREE.MeshStandardMaterial({
    color: 0x3b86c4,
    roughness: 0.26,
    metalness: 0.12,
  });

  const gridN = 4;
  const spacing = 0.29;
  const baseY = 0.44;
  const halfSpan = ((gridN - 1) * spacing) / 2;

  for (let ix = 0; ix < gridN; ix++) {
    for (let iy = 0; iy < gridN; iy++) {
      for (let iz = 0; iz < gridN; iz++) {
        const mesh = new THREE.Mesh(molGeo, molBaseMat.clone());
        mesh.castShadow = true;

        const lx = ix * spacing - halfSpan;
        const ly = baseY + iy * spacing;
        const lz = iz * spacing - halfSpan;

        const latticePos = new THREE.Vector3(lx, ly, lz);
        const amorphousPos = new THREE.Vector3(
          lx + (Math.random() - 0.5) * 0.18,
          ly + (Math.random() - 0.5) * 0.14,
          lz + (Math.random() - 0.5) * 0.18,
        );

        mesh.position.copy(latticePos);
        group.add(mesh);

        molecules.push({
          mesh,
          latticePos,
          amorphousPos,
          pos: latticePos.clone(),
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 1.4,
            (Math.random() - 0.5) * 1.4,
            (Math.random() - 0.5) * 1.4,
          ),
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  // UI references
  let tempValEl: HTMLElement | null = null;
  let stateValEl: HTMLElement | null = null;
  let sliderEl: HTMLInputElement | null = null;
  let sliderNumEl: HTMLElement | null = null;
  let noteEl: HTMLElement | null = null;
  let autoBtnEl: HTMLButtonElement | null = null;
  let curveCanvas: HTMLCanvasElement | null = null;

  const getPhaseInfo = (t: number) => {
    if (t < 0) {
      return {
        label: 'Rắn (Nước đá)',
        color: '#25639c',
        note: 'Các phân tử khóa chặt trong mạng tinh thể, chỉ dao động nhẹ quanh vị trí cân bằng.',
      };
    }
    if (t < 100) {
      return {
        label: 'Lỏng (Nước)',
        color: '#1b7a78',
        note: 'Liên kết tinh thể đã đứt gãy. Các phân tử trượt lên nhau, lấp đầy đáy bình theo trọng lực.',
      };
    }
    return {
      label: 'Khí (Hơi nước)',
      color: '#c9532b',
      note: 'Động năng thắng hoàn toàn lực hút phân tử! Hạt bay hỗn loạn va chạm mạnh vào toàn bộ thành bình.',
    };
  };

  const drawHeatingCurve = () => {
    if (!curveCanvas) return;
    const ctx = curveCanvas.getContext('2d');
    if (!ctx) return;
    const w = curveCanvas.width;
    const h = curveCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Axes
    ctx.strokeStyle = 'rgba(30,27,24,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(26, 10);
    ctx.lineTo(26, h - 18);
    ctx.lineTo(w - 10, h - 18);
    ctx.stroke();

    // Heating curve polyline: (-20) -> (0) -> (0 plateau) -> (100) -> (100 plateau) -> (140)
    const mapY = (tVal: number) => h - 18 - ((tVal + 20) / 160) * (h - 32);
    const pts: [number, number][] = [
      [26, mapY(-20)],
      [62, mapY(0)],
      [104, mapY(0)],
      [168, mapY(100)],
      [216, mapY(100)],
      [w - 14, mapY(140)],
    ];

    ctx.strokeStyle = '#163853';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    // Dashed reference lines 0°C and 100°C
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(30,27,24,0.16)';
    ctx.lineWidth = 1;
    [0, 100].forEach((refT) => {
      const y = mapY(refT);
      ctx.beginPath();
      ctx.moveTo(26, y);
      ctx.lineTo(w - 10, y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Axis labels
    ctx.fillStyle = '#675f56';
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.fillText('100°', 2, mapY(100) + 3);
    ctx.fillText('0°', 10, mapY(0) + 3);
    ctx.fillText('Nhiệt lượng Q →', w - 92, h - 5);

    // Current temperature marker on curve
    let markerX = 26;
    if (temp < 0) {
      markerX = 26 + ((temp + 20) / 20) * (62 - 26);
    } else if (temp === 0) {
      markerX = 83;
    } else if (temp < 100) {
      markerX = 104 + (temp / 100) * (168 - 104);
    } else if (temp === 100) {
      markerX = 192;
    } else {
      markerX = 216 + ((temp - 100) / 40) * (w - 14 - 216);
    }
    const markerY = mapY(temp);

    ctx.fillStyle = '#d97a41';
    ctx.beginPath();
    ctx.arc(markerX, markerY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fffdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  const syncUI = () => {
    const info = getPhaseInfo(temp);
    if (tempValEl) tempValEl.textContent = `${Math.round(temp)} °C`;
    if (stateValEl) {
      stateValEl.textContent = info.label;
      stateValEl.style.color = info.color;
    }
    if (sliderEl) sliderEl.value = String(Math.round(temp));
    if (sliderNumEl) sliderNumEl.textContent = `${Math.round(temp)} °C`;
    if (noteEl) noteEl.textContent = info.note;
    if (autoBtnEl) {
      autoBtnEl.textContent = autoHeating ? 'Đang đun nóng... (Nhấn để dừng)' : 'Đun −20 → 140 °C tự động';
    }
    drawHeatingCurve();
  };

  const mountControls = (container: HTMLElement, onRequestFocusLab: () => void) => {
    container.innerHTML = `
      <div class="lab-eyebrow">THÍ NGHIỆM 01 · NHIỆT HỌC</div>
      <h3 class="lab-title">Buồng Nhiệt Phân Tử</h3>

      <div class="telemetry-grid">
        <div class="tele-box">
          <div class="tele-label">Nhiệt độ t</div>
          <div class="tele-val" id="lab1-temp">-12 °C</div>
        </div>
        <div class="tele-box">
          <div class="tele-label">Trạng thái</div>
          <div class="tele-val" id="lab1-state" style="font-size:12.5px">Rắn (Nước đá)</div>
        </div>
      </div>

      <div class="slider-row">
        <div class="slider-head">
          <span>Điều chỉnh nhiệt độ</span>
          <strong id="lab1-slider-num" style="font-family:'JetBrains Mono',monospace">-12 °C</strong>
        </div>
        <input type="range" id="lab1-slider" min="-20" max="140" step="1" value="${Math.round(temp)}" />
      </div>

      <button class="lab-action-btn" id="lab1-auto-btn">Đun −20 → 140 °C tự động</button>
      <button class="lab-action-btn is-secondary" id="lab1-struct-btn">Cấu trúc rắn: Tinh thể đều</button>

      <canvas class="lab-curve-canvas" id="lab1-curve" width="252" height="92"></canvas>
      <div class="lab-note" id="lab1-note"></div>
    `;

    tempValEl = container.querySelector('#lab1-temp');
    stateValEl = container.querySelector('#lab1-state');
    sliderEl = container.querySelector('#lab1-slider');
    sliderNumEl = container.querySelector('#lab1-slider-num');
    noteEl = container.querySelector('#lab1-note');
    autoBtnEl = container.querySelector('#lab1-auto-btn');
    curveCanvas = container.querySelector('#lab1-curve');
    const structBtn = container.querySelector('#lab1-struct-btn') as HTMLButtonElement;

    sliderEl?.addEventListener('input', () => {
      autoHeating = false;
      temp = Number(sliderEl!.value);
      syncUI();
    });

    autoBtnEl?.addEventListener('click', () => {
      autoHeating = !autoHeating;
      if (autoHeating) {
        if (temp >= 135) temp = -20;
        onRequestFocusLab();
      }
      syncUI();
    });

    structBtn?.addEventListener('click', () => {
      isCrystal = !isCrystal;
      structBtn.textContent = isCrystal
        ? 'Cấu trúc rắn: Tinh thể đều'
        : 'Cấu trúc rắn: Vô định hình';
    });

    syncUI();
  };

  const iceColor = new THREE.Color(0x5da9e9);
  const liquidColor = new THREE.Color(0x288fa3);
  const gasColor = new THREE.Color(0xe66d3e);
  const tmpColor = new THREE.Color();

  const update = (dt: number, elapsed: number) => {
    if (autoHeating) {
      temp += dt * 16.5;
      if (temp >= 140) {
        temp = 140;
        autoHeating = false;
      }
      syncUI();
    }

    // Update hotplate glow & mercury column
    const heatNorm = THREE.MathUtils.clamp((temp + 20) / 160, 0, 1);
    coilMat.emissiveIntensity = Math.pow(heatNorm, 1.4) * 2.8;
    heatGlowLight.intensity = Math.pow(heatNorm, 1.6) * 2.2;

    const mercHeight = 0.14 + heatNorm * 1.48;
    mercuryCol.scale.y = mercHeight;
    mercuryCol.position.y = 0.14 + mercHeight / 2;

    // Color interpolation
    if (temp < 0) {
      tmpColor.copy(iceColor);
    } else if (temp < 100) {
      tmpColor.copy(iceColor).lerp(liquidColor, Math.min(1, temp / 35));
    } else {
      tmpColor.copy(liquidColor).lerp(gasColor, Math.min(1, (temp - 95) / 35));
    }

    const halfX = chamberW / 2 - 0.12;
    const minY = 0.39;
    const maxY = 0.28 + chamberH - 0.12;
    const liquidCeil = 0.39 + 0.92;

    for (let i = 0; i < molecules.length; i++) {
      const m = molecules[i];
      (m.mesh.material as THREE.MeshStandardMaterial).color.copy(tmpColor);

      if (temp < 0) {
        // SOLID: harmonic lattice vibration
        const target = isCrystal ? m.latticePos : m.amorphousPos;
        const amp = 0.012 + ((temp + 20) / 20) * 0.025;
        const freq = 10 + (temp + 20) * 0.35;
        const ox = Math.sin(elapsed * freq + m.phase) * amp;
        const oy = Math.cos(elapsed * (freq * 1.13) + m.phase * 1.7) * amp;
        const oz = Math.sin(elapsed * (freq * 0.91) + m.phase * 2.3) * amp;
        m.pos.lerp(target, Math.min(1, dt * 8));
        m.mesh.position.set(m.pos.x + ox, m.pos.y + oy, m.pos.z + oz);
      } else if (temp < 100) {
        // LIQUID: gravity + fluid swirl + sliding collisions
        const speedScale = 0.75 + (temp / 100) * 1.6;
        m.vel.y -= 2.2 * dt; // gravity keeps liquid at bottom
        m.vel.x += Math.sin(elapsed * 2.6 + m.phase) * 0.85 * speedScale * dt;
        m.vel.z += Math.cos(elapsed * 2.3 + m.phase * 1.4) * 0.85 * speedScale * dt;
        m.vel.multiplyScalar(0.985);

        m.pos.addScaledVector(m.vel, dt * speedScale);

        if (m.pos.x < -halfX) { m.pos.x = -halfX; m.vel.x = Math.abs(m.vel.x) * 0.8; }
        if (m.pos.x > halfX) { m.pos.x = halfX; m.vel.x = -Math.abs(m.vel.x) * 0.8; }
        if (m.pos.z < -halfX) { m.pos.z = -halfX; m.vel.z = Math.abs(m.vel.z) * 0.8; }
        if (m.pos.z > halfX) { m.pos.z = halfX; m.vel.z = -Math.abs(m.vel.z) * 0.8; }
        if (m.pos.y < minY) { m.pos.y = minY; m.vel.y = Math.abs(m.vel.y) * 0.65 + 0.35 * speedScale; }
        if (m.pos.y > liquidCeil) { m.pos.y = liquidCeil; m.vel.y = -Math.abs(m.vel.y) * 0.5; }

        m.mesh.position.copy(m.pos);
      } else {
        // GAS: high-speed elastic thermal motion throughout chamber
        const gasSpeed = 1.9 + ((temp - 100) / 40) * 1.7;
        if (m.vel.lengthSq() < 0.8) {
          m.vel.set(
            (Math.random() - 0.5) * 2.4,
            (Math.random() - 0.2) * 2.4,
            (Math.random() - 0.5) * 2.4,
          );
        }
        m.pos.addScaledVector(m.vel, dt * gasSpeed);

        if (m.pos.x < -halfX) { m.pos.x = -halfX; m.vel.x = Math.abs(m.vel.x); }
        if (m.pos.x > halfX) { m.pos.x = halfX; m.vel.x = -Math.abs(m.vel.x); }
        if (m.pos.z < -halfX) { m.pos.z = -halfX; m.vel.z = Math.abs(m.vel.z); }
        if (m.pos.z > halfX) { m.pos.z = halfX; m.vel.z = -Math.abs(m.vel.z); }
        if (m.pos.y < minY) { m.pos.y = minY; m.vel.y = Math.abs(m.vel.y); }
        if (m.pos.y > maxY) { m.pos.y = maxY; m.vel.y = -Math.abs(m.vel.y); }

        m.mesh.position.copy(m.pos);
      }
    }
  };

  const dispose = () => {
    molGeo.dispose();
    baseMat.dispose();
    brassMat.dispose();
    coilMat.dispose();
    glassMat.dispose();
  };

  return { group, mountControls, update, dispose };
}
