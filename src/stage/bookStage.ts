import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BookSpec, SpreadContent } from '../data/books';
import { addInkOutline, createRightPageTexture, createWoodTexture } from './sketch';
import { createThermalLab, LabInstance } from '../labs/thermalLab';
import { createBrownianLab } from '../labs/brownianLab';
import { sfx } from '../audio/sfx';

export type CameraPreset = 'full' | 'text' | 'lab';
export type LightingMode = 'day' | 'night';

const CAM_PRESETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  full: {
    pos: new THREE.Vector3(0.15, 7.6, 6.2),
    target: new THREE.Vector3(0, 0.35, 0.1),
  },
  text: {
    pos: new THREE.Vector3(-2.15, 6.2, 2.55),
    target: new THREE.Vector3(-2.1, 0.25, 0.05),
  },
  lab: {
    pos: new THREE.Vector3(3.85, 3.65, 4.15),
    target: new THREE.Vector3(2.1, 1.05, 0.0),
  },
};

export class BookStage {
  private webglHost: HTMLElement;
  private css3dHost: HTMLElement;
  private labPanelEl: HTMLElement;

  private scene: THREE.Scene;
  private cssScene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private cssRenderer: CSS3DRenderer;
  private controls: OrbitControls;

  private currentBook: BookSpec | null = null;
  private spreadIndex = 0;

  // Dynamic elements
  private leftPageEl: HTMLDivElement;
  private leftPageObj: CSS3DObject;
  private rightPageMesh!: THREE.Mesh;
  private rightPageMat!: THREE.MeshStandardMaterial;
  private labMountGroup: THREE.Group;
  private activeLab: LabInstance | null = null;

  // Curved page-turn animation sheet
  private turnSheet!: THREE.Mesh;
  private turnGeo!: THREE.PlaneGeometry;
  private turnBasePositions!: Float32Array;
  private isTurning = false;
  private turnProgress = 0;
  private turnDir = 1;

  // Lighting & atmosphere
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private lampSpot!: THREE.SpotLight;
  private lampBulbMat!: THREE.MeshStandardMaterial;
  private steamPuffs: { mesh: THREE.Mesh; offset: number }[] = [];
  private dustPoints!: THREE.Points;
  private lightingMode: LightingMode = 'day';

  // Camera tween state
  private camTweenActive = false;
  private camGoalPos = new THREE.Vector3();
  private camGoalTarget = new THREE.Vector3();

  private rafId = 0;
  private running = false;
  private lastTime = performance.now();
  private elapsed = 0;

  private onSpreadChanged?: (spread: SpreadContent, index: number, total: number) => void;

  constructor(
    webglHost: HTMLElement,
    css3dHost: HTMLElement,
    labPanelEl: HTMLElement,
    onSpreadChanged?: (spread: SpreadContent, index: number, total: number) => void,
  ) {
    this.webglHost = webglHost;
    this.css3dHost = css3dHost;
    this.labPanelEl = labPanelEl;
    this.onSpreadChanged = onSpreadChanged;

    // Scenes
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe7dfd1);
    this.scene.fog = new THREE.FogExp2(0xe7dfd1, 0.022);
    this.cssScene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
    this.camera.position.copy(CAM_PRESETS.full.pos);

    // WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.webglHost.appendChild(this.renderer.domElement);

    // Subtle studio environment reflections for glass & brass
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // CSS3D Renderer (aligned over WebGL canvas)
    this.cssRenderer = new CSS3DRenderer();
    this.cssRenderer.setSize(window.innerWidth, window.innerHeight);
    this.cssRenderer.domElement.style.position = 'absolute';
    this.cssRenderer.domElement.style.top = '0';
    this.cssRenderer.domElement.style.left = '0';
    this.css3dHost.appendChild(this.cssRenderer.domElement);

    // OrbitControls attached to WebGL canvas
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minPolarAngle = 0.25;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 14.5;
    this.controls.target.copy(CAM_PRESETS.full.target);
    this.controls.addEventListener('start', () => {
      this.camTweenActive = false;
    });

    // Lab mount group positioned centered on the right book page
    this.labMountGroup = new THREE.Group();
    this.labMountGroup.position.set(2.12, 0.26, 0.08);
    this.scene.add(this.labMountGroup);

    // CSS3D Left Page DOM
    this.leftPageEl = document.createElement('div');
    this.leftPageEl.className = 'book-page-dom';
    this.leftPageObj = new CSS3DObject(this.leftPageEl);
    // 540px * 0.0075 = 4.05 world units wide; 700px * 0.0075 = 5.25 world units tall
    this.leftPageObj.scale.set(0.0075, 0.0075, 0.0075);
    this.leftPageObj.rotation.x = -Math.PI / 2;
    this.leftPageObj.position.set(-2.12, 0.265, 0);
    this.cssScene.add(this.leftPageObj);

    this.setupLights();
    this.buildDeskAndProps();
    this.buildOpenBook();
    this.buildPageTurnSheet();
    this.buildDustMotes();

    window.addEventListener('resize', this.handleResize);
  }

  private setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfff9ee, 0x8f7458, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.position.set(7.5, 11.5, 5.5);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 28;
    this.sunLight.shadow.camera.left = -9;
    this.sunLight.shadow.camera.right = 9;
    this.sunLight.shadow.camera.top = 9;
    this.sunLight.shadow.camera.bottom = -9;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Brass desk lamp warm spotlight (intensifies in night mode)
    this.lampSpot = new THREE.SpotLight(0xffcb82, 0.4, 18, Math.PI * 0.34, 0.55, 1.2);
    this.lampSpot.position.set(-5.2, 4.4, -2.5);
    this.lampSpot.target.position.set(0.3, 0.3, 0);
    this.lampSpot.castShadow = true;
    this.scene.add(this.lampSpot);
    this.scene.add(this.lampSpot.target);
  }

  private buildDeskAndProps() {
    // Warm oak desk plane
    const woodTex = createWoodTexture();
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.6, 18),
      new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    desk.position.set(0, -0.3, 0);
    desk.receiveShadow = true;
    this.scene.add(desk);

    // 1. Steaming Ceramic Coffee Mug (upper-right desk corner)
    const mugGroup = new THREE.Group();
    mugGroup.position.set(5.45, 0, -2.15);
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xf0e9dc, roughness: 0.38 });
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.92, 24), mugMat);
    mugBody.position.y = 0.46;
    mugBody.castShadow = true;
    addInkOutline(mugBody, 0x2a231c, 0.35);
    mugGroup.add(mugBody);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 20, Math.PI), mugMat);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.44, 0.48, 0);
    mugGroup.add(handle);

    const coffee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.04, 22),
      new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.15 }),
    );
    coffee.position.y = 0.86;
    mugGroup.add(coffee);

    // Rising steam puffs
    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 + i * 0.015, 10, 8), steamMat.clone());
      puff.position.set((Math.random() - 0.5) * 0.14, 1.0 + i * 0.24, (Math.random() - 0.5) * 0.14);
      mugGroup.add(puff);
      this.steamPuffs.push({ mesh: puff, offset: i * 0.95 });
    }
    this.scene.add(mugGroup);

    // 2. Articulated Brass Desk Lamp (upper-left corner)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-6.1, 0, -3.1);
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc49852, roughness: 0.3, metalness: 0.72 });
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x1e4a3b, roughness: 0.45, metalness: 0.18 });

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.16, 24), brassMat);
    lampBase.position.y = 0.08;
    lampBase.castShadow = true;
    addInkOutline(lampBase, 0x1c1712, 0.45);
    lampGroup.add(lampBase);

    const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.9, 12), brassMat);
    lowerArm.position.set(0.25, 1.48, 0.2);
    lowerArm.rotation.z = -0.18;
    lowerArm.rotation.x = 0.12;
    lowerArm.castShadow = true;
    lampGroup.add(lowerArm);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 2.2, 12), brassMat);
    upperArm.position.set(0.92, 3.55, 0.65);
    upperArm.rotation.z = -0.78;
    upperArm.rotation.x = 0.32;
    lampGroup.add(upperArm);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.78, 22, 1, true), shadeMat);
    shade.position.set(1.55, 4.12, 0.95);
    shade.rotation.z = -0.52;
    shade.rotation.x = 0.35;
    addInkOutline(shade, 0x12261e, 0.45);
    lampGroup.add(shade);

    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff5dc,
      emissive: 0xffc773,
      emissiveIntensity: 0.6,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), this.lampBulbMat);
    bulb.position.set(1.52, 3.92, 0.94);
    lampGroup.add(bulb);
    this.scene.add(lampGroup);

    // 3. Wooden Pencil Holder & Pencils (lower-left corner)
    const cupGroup = new THREE.Group();
    cupGroup.position.set(-5.75, 0, 1.85);
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.34, 0.95, 18),
      new THREE.MeshStandardMaterial({ color: 0x7a5436, roughness: 0.72 }),
    );
    cup.position.y = 0.475;
    cup.castShadow = true;
    addInkOutline(cup, 0x24170c, 0.4);
    cupGroup.add(cup);

    const pencilColors = [0xd97a41, 0x163853, 0x2f7d58];
    pencilColors.forEach((col, i) => {
      const pencil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.55, 8),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }),
      );
      pencil.position.set((i - 1) * 0.12, 0.85, (i % 2 === 0 ? 1 : -1) * 0.08);
      pencil.rotation.z = (i - 1) * 0.16;
      pencil.rotation.x = (i - 1) * 0.08;
      pencil.castShadow = true;
      cupGroup.add(pencil);
    });
    this.scene.add(cupGroup);
  }

  private buildOpenBook() {
    const bookGroup = new THREE.Group();

    // Cloth Hardcover Base beneath open pages
    const coverMat = new THREE.MeshStandardMaterial({
      color: 0x163853,
      roughness: 0.78,
      metalness: 0.06,
    });
    const coverBoard = new THREE.Mesh(new THREE.BoxGeometry(8.86, 0.1, 5.66), coverMat);
    coverBoard.position.set(0, 0.05, 0);
    coverBoard.castShadow = true;
    coverBoard.receiveShadow = true;
    addInkOutline(coverBoard, 0x0b1c2a, 0.4);
    bookGroup.add(coverBoard);

    // Cream page stack block
    const stackMat = new THREE.MeshStandardMaterial({
      color: 0xeae1cf,
      roughness: 0.88,
    });
    const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.18, 5.34), stackMat);
    leftBlock.position.set(-2.12, 0.17, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    bookGroup.add(leftBlock);

    const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.18, 5.34), stackMat);
    rightBlock.position.set(2.12, 0.17, 0);
    rightBlock.castShadow = true;
    rightBlock.receiveShadow = true;
    bookGroup.add(rightBlock);

    // Center binding gutter shadow strip
    const gutter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 5.36, 16, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xcabca4, roughness: 0.9 }),
    );
    gutter.rotation.x = Math.PI / 2;
    gutter.rotation.z = Math.PI;
    gutter.position.set(0, 0.25, 0);
    bookGroup.add(gutter);

    // Right page textured print plane
    this.rightPageMat = new THREE.MeshStandardMaterial({
      map: createRightPageTexture('Buồng Nhiệt Phân Tử', 'Kéo thanh nhiệt độ để quan sát chuyển thể'),
      roughness: 0.92,
      metalness: 0.0,
    });
    this.rightPageMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.06, 5.26), this.rightPageMat);
    this.rightPageMesh.rotation.x = -Math.PI / 2;
    this.rightPageMesh.position.set(2.12, 0.262, 0);
    this.rightPageMesh.receiveShadow = true;
    bookGroup.add(this.rightPageMesh);

    // Red silk bookmark ribbon draped from spine bottom
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.014, 1.35),
      new THREE.MeshStandardMaterial({ color: 0xb6352c, roughness: 0.55 }),
    );
    ribbon.position.set(0.04, 0.04, 3.15);
    ribbon.rotation.y = 0.14;
    ribbon.castShadow = true;
    bookGroup.add(ribbon);

    this.scene.add(bookGroup);
  }

  private buildPageTurnSheet() {
    // Segmented page sheet anchored at x=0 spine so vertices bend realistically during page flip
    this.turnGeo = new THREE.PlaneGeometry(4.08, 5.26, 22, 1);
    this.turnGeo.rotateX(-Math.PI / 2);
    // Shift so left edge sits at spine x=0
    this.turnGeo.translate(2.04, 0, 0);
    this.turnBasePositions = new Float32Array(this.turnGeo.attributes.position.array);

    const sheetMat = new THREE.MeshStandardMaterial({
      color: 0xfaf5e9,
      roughness: 0.86,
      side: THREE.DoubleSide,
    });
    this.turnSheet = new THREE.Mesh(this.turnGeo, sheetMat);
    this.turnSheet.position.set(0, 0.28, 0);
    this.turnSheet.visible = false;
    this.turnSheet.castShadow = true;
    this.scene.add(this.turnSheet);
  }

  private buildDustMotes() {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = 0.6 + Math.random() * 5.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfff3d4,
      size: 0.055,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  public openBook(book: BookSpec, startSpread = 0) {
    this.currentBook = book;
    this.spreadIndex = Math.max(0, Math.min(book.spreads.length - 1, startSpread));
    this.loadSpread(this.spreadIndex, false);
    this.setCameraPreset('full');
    sfx.playBookOpen();
  }

  public nextSpread() {
    if (!this.currentBook || this.currentBook.spreads.length <= 1) return;
    const next = (this.spreadIndex + 1) % this.currentBook.spreads.length;
    this.turnDir = 1;
    this.triggerPageTurn(() => this.loadSpread(next, true));
  }

  public prevSpread() {
    if (!this.currentBook || this.currentBook.spreads.length <= 1) return;
    const prev = (this.spreadIndex - 1 + this.currentBook.spreads.length) % this.currentBook.spreads.length;
    this.turnDir = -1;
    this.triggerPageTurn(() => this.loadSpread(prev, true));
  }

  private triggerPageTurn(onMidpoint: () => void) {
    if (this.isTurning) return;
    this.isTurning = true;
    this.turnProgress = 0;
    this.turnSheet.visible = true;
    sfx.playPageFlip();
    setTimeout(onMidpoint, 260);
  }

  private loadSpread(index: number, keepCamera: boolean) {
    if (!this.currentBook) return;
    const spread = this.currentBook.spreads[index];
    if (!spread) return;
    this.spreadIndex = index;

    // 1. Render crisp HTML left textbook page
    this.renderLeftPageDOM(spread);

    // 2. Update right page printed backdrop texture
    this.rightPageMat.map?.dispose();
    this.rightPageMat.map = createRightPageTexture(
      spread.labType === 'thermal-states' ? 'Buồng Nhiệt Phân Tử 3D' : 'Thí Nghiệm Khuếch Tán 20°C vs 70°C',
      spread.labType === 'thermal-states'
        ? 'Kéo thanh nhiệt độ hoặc nhấn Đun tự động ở bảng bên phải'
        : 'Nhấn Nhỏ giọt mực để so sánh tốc độ chuyển động nhiệt',
    );
    this.rightPageMat.needsUpdate = true;

    // 3. Swap 3D Lab on right page
    if (this.activeLab) {
      this.labMountGroup.remove(this.activeLab.group);
      this.activeLab.dispose();
      this.activeLab = null;
    }

    this.activeLab =
      spread.labType === 'thermal-states' ? createThermalLab() : createBrownianLab();
    this.labMountGroup.add(this.activeLab.group);
    this.activeLab.mountControls(this.labPanelEl, () => this.setCameraPreset('lab'));

    if (!keepCamera) {
      this.setCameraPreset('full');
    }

    this.onSpreadChanged?.(spread, index, this.currentBook.spreads.length);
  }

  private renderLeftPageDOM(spread: SpreadContent) {
    const sectionsHtml = spread.sections
      .map(
        (sec) => `
        <div class="page-section">
          <h3>${sec.heading}</h3>
          <p>${sec.body}</p>
          ${
            sec.formula
              ? `<div class="formula-box">
                   <div class="formula-expr">${sec.formula.expr}</div>
                   <div class="formula-note">${sec.formula.note}</div>
                 </div>`
              : ''
          }
          ${
            sec.bullets
              ? `<ul class="page-bullets">${sec.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>`
              : ''
          }
        </div>
      `,
      )
      .join('');

    const quizHtml = `
      <div class="quiz-card">
        <div class="quiz-eyebrow">KIỂM TRA NHANH · TƯƠNG TÁC TRỰC TIẾP</div>
        <div class="quiz-q">${spread.quiz.question}</div>
        ${spread.quiz.options
          .map((opt, idx) => `<button class="quiz-opt" data-idx="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`)
          .join('')}
        <div class="quiz-feedback" id="quiz-feedback">${spread.quiz.explanation}</div>
      </div>
    `;

    this.leftPageEl.innerHTML = `
      <div class="page-running-head">
        <span>${spread.chapterLabel}</span>
        <span>TRANG ${spread.number}</span>
      </div>
      <h2 class="page-title">${spread.title}</h2>
      <p class="page-lead">${spread.lead}</p>
      ${sectionsHtml}
      ${quizHtml}
    `;
    this.leftPageEl.scrollTop = 0;

    // Bind quiz buttons
    const buttons = this.leftPageEl.querySelectorAll<HTMLButtonElement>('.quiz-opt');
    const feedback = this.leftPageEl.querySelector('#quiz-feedback');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.idx);
        const isCorrect = chosen === spread.quiz.correctIndex;
        sfx.playChime(isCorrect);
        buttons.forEach((b, i) => {
          b.classList.remove('is-correct', 'is-wrong');
          if (i === spread.quiz.correctIndex) b.classList.add('is-correct');
          else if (i === chosen && !isCorrect) b.classList.add('is-wrong');
        });
        feedback?.classList.add('is-visible');
      });
    });
  }

  public setCameraPreset(preset: CameraPreset) {
    const p = CAM_PRESETS[preset];
    this.camGoalPos.copy(p.pos);
    this.camGoalTarget.copy(p.target);
    this.camTweenActive = true;

    document.querySelectorAll('.dock-pill').forEach((el) => {
      el.classList.toggle('is-active', (el as HTMLElement).dataset.cam === preset);
    });
  }

  public setLightingMode(mode: LightingMode) {
    this.lightingMode = mode;
    document.body.classList.toggle('is-night', mode === 'night');
    if (mode === 'day') {
      this.scene.background = new THREE.Color(0xe7dfd1);
      (this.scene.fog as THREE.FogExp2).color.setHex(0xe7dfd1);
      this.scene.environmentIntensity = 0.85;
      this.sunLight.intensity = 1.85;
      this.hemiLight.intensity = 0.92;
      this.hemiLight.color.setHex(0xfff9ee);
      this.lampSpot.intensity = 0.4;
      this.lampSpot.color.setHex(0xffcb82);
      this.lampBulbMat.emissiveIntensity = 0.6;
      this.renderer.toneMappingExposure = 1.06;
    } else {
      this.scene.background = new THREE.Color(0x0f121a);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x0f121a);
      this.scene.environmentIntensity = 0.12;
      this.sunLight.intensity = 0.06;
      this.hemiLight.intensity = 0.16;
      this.hemiLight.color.setHex(0x52699c);
      this.lampSpot.intensity = 34.0;
      this.lampSpot.color.setHex(0xffb454);
      this.lampBulbMat.emissiveIntensity = 4.2;
      this.renderer.toneMappingExposure = 0.94;
    }
  }

  public getLightingMode(): LightingMode {
    return this.lightingMode;
  }

  public start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop();
  }

  public stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private loop = () => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    // Smooth camera preset tween
    if (this.camTweenActive) {
      const k = 1 - Math.exp(-5.8 * dt);
      this.camera.position.lerp(this.camGoalPos, k);
      this.controls.target.lerp(this.camGoalTarget, k);
      if (
        this.camera.position.distanceTo(this.camGoalPos) < 0.02 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.02
      ) {
        this.camTweenActive = false;
      }
    }

    this.controls.update();

    // Update active 3D Lab
    this.activeLab?.update(dt, this.elapsed);

    // Update curved 3D page-turn mesh
    if (this.isTurning) {
      this.turnProgress += dt * 1.95;
      if (this.turnProgress >= 1) {
        this.isTurning = false;
        this.turnSheet.visible = false;
      } else {
        const t = this.turnDir === 1 ? this.turnProgress : 1 - this.turnProgress;
        const ease = t * t * (3 - 2 * t);
        const angle = ease * Math.PI;
        const bendAmp = Math.sin(ease * Math.PI) * 0.65;
        const posAttr = this.turnGeo.attributes.position as THREE.BufferAttribute;

        for (let i = 0; i < posAttr.count; i++) {
          const bx = this.turnBasePositions[i * 3];
          const bz = this.turnBasePositions[i * 3 + 2];
          const u = bx / 4.08; // 0 at spine -> 1 at outer page edge
          const localAngle = angle - Math.sin(u * Math.PI) * 0.22 * Math.sin(angle);
          const nx = Math.cos(localAngle) * bx;
          const ny = Math.sin(localAngle) * bx + Math.sin(u * Math.PI) * bendAmp;
          posAttr.setXYZ(i, nx, ny, bz);
        }
        posAttr.needsUpdate = true;
        this.turnGeo.computeVertexNormals();
      }
    }

    // Animate coffee steam puffs
    this.steamPuffs.forEach((p) => {
      const cycle = (this.elapsed * 0.42 + p.offset) % 1;
      p.mesh.position.y = 0.94 + cycle * 1.35;
      p.mesh.position.x = Math.sin(this.elapsed * 1.5 + p.offset) * 0.09;
      p.mesh.scale.setScalar(0.6 + cycle * 1.15);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(cycle * Math.PI) * 0.24;
    });

    // Drift dust motes gently
    this.dustPoints.rotation.y = this.elapsed * 0.015;
    this.dustPoints.position.y = Math.sin(this.elapsed * 0.4) * 0.12;

    this.renderer.render(this.scene, this.camera);
    this.cssRenderer.render(this.cssScene, this.camera);
  };

  private handleResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.cssRenderer.setSize(window.innerWidth, window.innerHeight);
  };
}
