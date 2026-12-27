import * as THREE from '../vendor/three/build/three.module.js';

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function makeTileTexture(tile) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = tile.color || '#2EC4FF';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(155, 0);
  ctx.lineTo(0, 155);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);

  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 7;
  roundRect(ctx, 34, 34, 188, 188, 28);
  ctx.fill();
  ctx.stroke();

  if (tile.kind !== 'start' && tile.kind !== 'finish') {
    ctx.fillStyle = '#171717';
    ctx.font = '800 32px Rubik, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${tile.index}`, 128, 66);
  }

  const icon =
    tile.kind === 'start'
      ? '🏁'
      : tile.kind === 'wheel'
      ? '🎡'
      : tile.kind === 'duel'
      ? '⚔️'
      : tile.kind === 'double'
      ? '⚡'
      : tile.kind === 'mystery'
      ? '🎲'
      : tile.kind === 'turbo'
      ? '🚀'
      : tile.kind === 'timeline'
      ? '🃏'
      : tile.kind === 'target'
      ? '🎯'
      : '📅';
  const isCorner = tile.kind === 'start' || tile.kind === 'wheel' || tile.kind === 'duel' || tile.kind === 'double';
  ctx.font = '82px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 128, isCorner ? 114 : 126);

  ctx.fillStyle = '#171717';
  ctx.font = '900 25px Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const shortLabel =
    tile.kind === 'start'
      ? 'START'
      : tile.kind === 'wheel'
      ? 'PAKLIVÁLTÓ'
      : tile.kind === 'duel'
      ? 'PÁRBAJ!'
      : tile.kind === 'double'
      ? '2× PONT'
      : tile.kind === 'mystery'
      ? 'SZERENCSE'
      : tile.kind === 'turbo'
      ? 'TURBÓ +1'
      : tile.kind === 'timeline'
      ? 'IDŐVONAL'
      : tile.kind === 'target'
      ? 'CÉLTÁBLA'
      : 'ÉVTIZED';
  ctx.fillText(shortLabel, 128, 192);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeNameSprite(name, color, isGm, submitted) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 76;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#171717';
  roundRect(ctx, 14, 14, 232, 52, 16);
  ctx.fill();

  ctx.fillStyle = color || '#FFD43B';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 6;
  roundRect(ctx, 8, 8, 232, 52, 16);
  ctx.fill();
  ctx.stroke();

  const prefix = isGm ? '★ ' : '';
  const suffix = submitted ? ' ✓' : '';
  const text = `${prefix}${name.slice(0, 12)}${suffix}`;
  ctx.font = '900 26px Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, 124, 36);
  ctx.fillText(text, 124, 36);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.25, 0.66, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function makeCenterLogoTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#FFF0D4';
  ctx.fillRect(0, 0, 512, 320);

  ctx.save();
  ctx.translate(256, 160);
  const rayColors = ['#FFE3A3', '#FFF5E1'];
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 340, (i * Math.PI) / 8, ((i + 1) * Math.PI) / 8);
    ctx.closePath();
    ctx.fillStyle = rayColors[i % 2];
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 10;
  roundRect(ctx, 14, 14, 484, 292, 24);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 108, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#1E1E24';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#171717';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 108, 18, 0, Math.PI * 2);
  ctx.fillStyle = '#FFD43B';
  ctx.fill();
  ctx.stroke();

  ctx.font = '900 54px Fredoka, Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#171717';
  ctx.strokeText('DALTIPP TABLE', 256, 206);
  ctx.fillStyle = '#FF4F7B';
  ctx.fillText('DALTIPP TABLE', 256, 206);

  ctx.font = '800 22px Rubik, sans-serif';
  ctx.fillStyle = '#171717';
  ctx.fillText('ZENEI TÁRSASJÁTÉK KÖR • 1950–2026', 256, 258);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeDartboardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  ctx.clearRect(0, 0, 512, 512);
  const rings = [
    { r: 248, fill: '#171717' },
    { r: 234, fill: '#FFF0D4' },
    { r: 188, fill: '#2EC4FF' },
    { r: 142, fill: '#FFFFFF' },
    { r: 96, fill: '#FF4F7B' },
    { r: 54, fill: '#FFD43B' },
    { r: 25, fill: '#12D6A0' },
  ];
  rings.forEach((rg) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
    ctx.fillStyle = rg.fill;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#171717';
    ctx.stroke();
  });

  // Sugárirányú osztásvonalak
  ctx.strokeStyle = 'rgba(23,23,23,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 234, cy + Math.sin(a) * 234);
    ctx.stroke();
  }

  ctx.font = '900 18px Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#171717';
  const labels = [
    [256, 256, '0'],
    [256, 214, '±2'],
    [256, 174, '±5'],
    [256, 128, '±10'],
    [256, 82, '±15'],
    [256, 38, '20+'],
  ];
  labels.forEach(([x, y, txt]) => ctx.fillText(txt, x, y));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeBarLabelSprite(name, scoreText, color, isGm) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext('2d');

  // Pontszám felül
  ctx.font = '900 44px Fredoka, Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#171717';
  ctx.lineJoin = 'round';
  ctx.strokeText(scoreText, 128, 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(scoreText, 128, 30);

  // Név doboz
  ctx.fillStyle = '#171717';
  roundRect(ctx, 18, 60, 224, 42, 12);
  ctx.fill();
  ctx.fillStyle = color || '#FFD43B';
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 5;
  roundRect(ctx, 12, 54, 224, 42, 12);
  ctx.fill();
  ctx.stroke();

  const label = `${isGm ? '★ ' : ''}${String(name || '').slice(0, 11)}`;
  ctx.font = '900 22px Rubik, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#171717';
  ctx.strokeText(label, 124, 76);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, 124, 76);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(2.1, 0.92, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function makeTimelineCardTexture(card, isStack = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d');

  ctx.fillStyle = isStack ? '#E8FFF7' : '#FFFFFF';
  ctx.fillRect(0, 0, 256, 320);

  // Vastag fekete keret
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 20;
  ctx.strokeRect(10, 10, 236, 300);

  // Színes fejléc csík
  ctx.fillStyle = card.accent || '#2EC4FF';
  ctx.fillRect(28, 28, 200, 30);
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, 200, 30);

  // Dal címe
  ctx.fillStyle = '#171717';
  ctx.font = '800 22px Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.title || '').slice(0, 16), 128, 92);

  // Óriási évszám
  ctx.font = '900 84px Fredoka, Rubik, sans-serif';
  ctx.fillStyle = '#171717';
  ctx.fillText(String(card.year || ''), 128, 178);

  // Elválasztó vonal
  ctx.fillStyle = '#171717';
  ctx.fillRect(30, 236, 196, 5);

  // Előadó
  ctx.fillStyle = '#FF4F7B';
  ctx.font = '900 24px Rubik, sans-serif';
  ctx.fillText(String(card.artist || '').slice(0, 16), 128, 272);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeBannerSprite(text, bgColor = '#FFD43B') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#171717';
  roundRect(ctx, 14, 16, 488, 68, 20);
  ctx.fill();
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 7;
  roundRect(ctx, 8, 10, 488, 68, 20);
  ctx.fill();
  ctx.stroke();

  ctx.font = '900 32px Fredoka, Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#171717';
  ctx.fillText(String(text || '').slice(0, 28), 252, 46);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(6.2, 1.15, 1);
  sprite.renderOrder = 30;
  return sprite;
}

function buildPlainBaseSlab(boardW, boardD) {
  const g = new THREE.Group();
  const slabShape = createRoundedRectShape(boardW, boardD, 0.9);
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  slabGeo.rotateX(-Math.PI / 2);
  const slab = new THREE.Mesh(
    slabGeo,
    new THREE.MeshStandardMaterial({ color: '#FFF4DC', roughness: 0.72, metalness: 0.02 })
  );
  slab.position.y = -0.34;
  slab.receiveShadow = true;
  slab.castShadow = true;
  g.add(slab);

  const rimShape = createRoundedRectShape(boardW + 0.34, boardD + 0.34, 1.0);
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: 0.34, bevelEnabled: false });
  rimGeo.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(
    rimGeo,
    new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.9 })
  );
  rim.position.set(0.18, -0.52, 0.18);
  rim.receiveShadow = true;
  g.add(rim);
  return g;
}

function createDart3D(color, labelText, isWinner) {
  const g = new THREE.Group();
  const matColor = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.2 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#D9DDE2', roughness: 0.2, metalness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.7 });

  // Fém hegy (+Z felől fúródik a táblába, hegy z=0-nál!)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.46, 12), metalMat);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = 0.22;
  g.add(tip);

  // Színes test (barrel)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.78, 16), matColor);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.82;
  barrel.castShadow = true;
  g.add(barrel);

  // Fekete gyűrűk
  [0.58, 0.95].forEach((zOff) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 16), darkMat);
    ring.position.z = zOff;
    g.add(ring);
  });

  // Szár
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 10), darkMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 1.48;
  g.add(shaft);

  // X-alakú tollak (flights)
  const finGeo = new THREE.BoxGeometry(0.46, 0.04, 0.44);
  const fin1 = new THREE.Mesh(finGeo, matColor);
  fin1.position.z = 1.72;
  const fin2 = new THREE.Mesh(finGeo, matColor);
  fin2.rotation.z = Math.PI / 2;
  fin2.position.z = 1.72;
  g.add(fin1, fin2);

  // Név/eltérés címke a dart felett
  const sprite = makeNameSprite(labelText, isWinner ? '#12D6A0' : '#FFFFFF', false, false);
  sprite.scale.set(1.9, 0.56, 1);
  sprite.position.set(0, 0.62, 1.45);
  g.add(sprite);

  return g;
}

/**
 * Hagyományos társasjáték-bábu (klasszikus Ludo / Ki nevet a végén / Halma sziluett)
 * LatheGeometry-vel: széles kerek talp -> karcsú, ívelt test -> gallér -> gömb fej!
 */
function buildClassicPawnGeometry(scale = 1) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42 * scale, 0.0),
    new THREE.Vector2(0.44 * scale, 0.09 * scale),
    new THREE.Vector2(0.39 * scale, 0.19 * scale),
    new THREE.Vector2(0.28 * scale, 0.25 * scale),
    new THREE.Vector2(0.18 * scale, 0.56 * scale),
    new THREE.Vector2(0.13 * scale, 0.82 * scale),
    new THREE.Vector2(0.24 * scale, 0.86 * scale),
    new THREE.Vector2(0.24 * scale, 0.93 * scale),
    new THREE.Vector2(0.14 * scale, 0.97 * scale),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createClassicPawnMesh(color, scale = 1, options = {}) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.24,
    metalness: options.metalness ?? 0.12,
    emissive: options.emissive || '#000000',
    emissiveIntensity: options.emissiveIntensity || 0,
    transparent: options.transparent || false,
    opacity: options.opacity ?? 1,
  });
  const outlineMat = new THREE.MeshStandardMaterial({
    color: '#171717',
    roughness: 0.7,
    transparent: options.transparent || false,
    opacity: options.opacity ?? 1,
  });

  // Fekete neo-brutalista talpgyűrű
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45 * scale, 0.48 * scale, 0.09 * scale, 28),
    outlineMat
  );
  baseRing.position.y = 0.045 * scale;
  baseRing.castShadow = !options.noShadow;
  group.add(baseRing);

  // Ívelt klasszikus bábutest
  const lathe = new THREE.Mesh(buildClassicPawnGeometry(scale), bodyMat);
  lathe.position.y = 0.07 * scale;
  lathe.castShadow = !options.noShadow;
  group.add(lathe);

  // Gallérgyűrű kontúrral
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.23 * scale, 0.032 * scale, 10, 24),
    outlineMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.96 * scale;
  group.add(collar);

  // Nagy kerek fényes fej
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.285 * scale, 26, 20),
    bodyMat
  );
  head.position.y = 1.24 * scale;
  head.castShadow = !options.noShadow;
  group.add(head);

  // Finom fekete kontúrváz a fej körül (rajzfilmes hatás)
  const headOutline = new THREE.Mesh(
    new THREE.SphereGeometry(0.305 * scale, 20, 16),
    new THREE.MeshBasicMaterial({
      color: '#171717',
      side: THREE.BackSide,
      transparent: options.transparent || false,
      opacity: options.opacity ?? 1,
    })
  );
  headOutline.position.y = 1.24 * scale;
  group.add(headOutline);

  return group;
}

export class Board3D {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.boardGroup = new THREE.Group();
    this.pawnsGroup = new THREE.Group();
    this.targetGroup = new THREE.Group();
    this.timelineGroup = new THREE.Group();
    this.decoGroup = new THREE.Group();
    this.sceneType = 'board'; // board | target | timeline
    this.targetBars = new Map();
    this.targetDartsGroup = new THREE.Group();
    this.targetRevealSig = '';
    this.targetBarsSig = '';
    this.timelineSig = '';
    this.timelineSpanX = 14;
    this.timelineSpanZ = 10.6;
    this.timelineBars = new Map();
    this.dartMeshes = [];
    this.tilePositions = [];
    this.tileMeshes = [];
    this.tileSignature = '';
    this.boardSpanX = 12;
    this.boardSpanZ = 9;
    this.pawns = new Map();
    this.beaconMesh = null;
    this.trophyMesh = null;
    this.floatingProps = [];
    this.activeTileIndex = 0;
    this.mode = 'lobby';
    this.cameraTarget = new THREE.Vector3(0, 0.4, 0);
    this.cameraPosGoal = new THREE.Vector3(0, 14.5, 16.5);
    this.cameraLookGoal = new THREE.Vector3(0, 0.2, 0.2);
    this.focusTimer = 0;
    this.focusPoint = null;
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.resizeObs = null;
    this.disposed = false;

    this.init();
  }

  init() {
    try {
      this.scene = new THREE.Scene();
      const w = Math.max(320, this.container.clientWidth || 800);
      const h = Math.max(240, this.container.clientHeight || 480);

      this.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 140);
      this.camera.position.set(0, 14.5, 16.5);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;
      this.container.appendChild(this.renderer.domElement);

      const hemi = new THREE.HemisphereLight('#FFFDF7', '#F4D7A8', 1.15);
      this.scene.add(hemi);

      const sun = new THREE.DirectionalLight('#FFFFFF', 1.35);
      sun.position.set(10, 19, 12);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 55;
      const d = 16;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight('#FF4F7B', 0.35);
      rim.position.set(-14, 9, -12);
      this.scene.add(rim);

      const fill = new THREE.DirectionalLight('#2EC4FF', 0.35);
      fill.position.set(14, 7, -10);
      this.scene.add(fill);

      this.scene.add(this.boardGroup);
      this.scene.add(this.pawnsGroup);
      this.scene.add(this.targetGroup);
      this.scene.add(this.timelineGroup);
      this.scene.add(this.decoGroup);
      this.targetGroup.visible = false;
      this.timelineGroup.visible = false;
      this.buildTargetArena();

      this.createFloatingDecor();
      this.createBeacon();

      this.resizeObs = new ResizeObserver(() => this.resize());
      this.resizeObs.observe(this.container);
      window.addEventListener('resize', () => this.resize());

      this.animate();
    } catch (err) {
      console.warn('[Board3D] WebGL nem elérhető:', err);
      this.container.innerHTML =
        '<div class="flex h-full items-center justify-center rounded-xl border-[3px] border-ink bg-cream p-6 text-center font-display text-xl font-bold text-ink">3D tábla (WebGL szükséges)</div>';
    }
  }

  resize() {
    if (!this.renderer || !this.camera || !this.container) return;
    const w = Math.max(200, this.container.clientWidth);
    const h = Math.max(160, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  createFloatingDecor() {
    const colors = ['#FF4F7B', '#FFD43B', '#12D6A0', '#2EC4FF'];
    const discGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.08, 28);
    const labelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.09, 20);
    const cubeGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);

    // Messzebbre és oldalra téve, hogy ne takarják a felső jelmagyarázatot
    const spots = [
      [-11.8, 0.7, -4.8],
      [12.0, 0.9, -1.8],
      [-11.4, 0.6, 5.2],
      [11.4, 0.6, 5.0],
    ];

    spots.forEach((pos, i) => {
      let mesh;
      if (i < 2) {
        const g = new THREE.Group();
        const disc = new THREE.Mesh(
          discGeo,
          new THREE.MeshStandardMaterial({ color: '#1F1F26', roughness: 0.35, metalness: 0.25 })
        );
        const lbl = new THREE.Mesh(
          labelGeo,
          new THREE.MeshStandardMaterial({ color: colors[i * 2], roughness: 0.4 })
        );
        g.add(disc, lbl);
        mesh = g;
      } else {
        mesh = new THREE.Mesh(
          cubeGeo,
          new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.38, metalness: 0.1 })
        );
        const edges = new THREE.EdgesGeometry(mesh.geometry);
        mesh.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: '#171717' })));
      }
      mesh.position.set(pos[0], pos[1], pos[2]);
      this.decoGroup.add(mesh);
      this.floatingProps.push({
        mesh,
        baseY: pos[1],
        speed: 0.75 + i * 0.18,
        phase: i * 1.2,
      });
    });
  }

  /**
   * Aktív mező jelölő: diszkrét sárga keretfény az aktuális játékos mezője körül (szellembábu nélkül)
   */
  createBeacon() {
    const g = new THREE.Group();

    const outerShape = createRoundedRectShape(1.68, 1.68, 0.18);
    const hole = new THREE.Path();
    const hw = 0.72;
    hole.moveTo(-hw, -hw);
    hole.lineTo(hw, -hw);
    hole.lineTo(hw, hw);
    hole.lineTo(-hw, hw);
    hole.closePath();
    outerShape.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.09,
      bevelEnabled: false,
    });
    frameGeo.rotateX(-Math.PI / 2);
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#FFD43B',
      emissive: '#FF9F1C',
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.name = 'beaconFrame';
    frame.position.y = 0.02;
    g.add(frame);

    g.visible = false;
    this.beaconMesh = g;
    this.scene.add(g);
  }

  clearGroup(group) {
    while (group.children.length > 0) {
      const obj = group.children[0];
      group.remove(obj);
      obj.traverse?.((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
    }
  }

  computeTileCoords(count) {
    // 7x5 körbejárható téglalap kerület (20 mező körbe-körbe!)
    const sx = 2.08;
    const sz = 2.02;
    const coords = [];
    if (count === 20) {
      // 0..6: alsó sor jobbról balra (0 = START jobb alul!)
      for (let c = 3; c >= -3; c--) coords.push(new THREE.Vector3(c * sx, 0.38, 2 * sz));
      // 7..9: bal oszlop alulról felfelé
      for (let r = 1; r >= -1; r--) coords.push(new THREE.Vector3(-3 * sx, 0.38, r * sz));
      // 10..16: felső sor balról jobbra
      for (let c = -3; c <= 3; c++) coords.push(new THREE.Vector3(c * sx, 0.38, -2 * sz));
      // 17..19: jobb oszlop fentről lefelé vissza START-hoz!
      for (let r = -1; r <= 1; r++) coords.push(new THREE.Vector3(3 * sx, 0.38, r * sz));
      return { coords, spanX: 7 * sx, spanZ: 5 * sz };
    }
    const cols = count <= 12 ? 4 : 6;
    const rows = Math.ceil(count / cols);
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols);
      let c = i % cols;
      if (r % 2 === 1) c = cols - 1 - c;
      coords.push(new THREE.Vector3((c - (cols - 1) / 2) * sx, 0.38, ((rows - 1) / 2 - r) * sz));
    }
    return { coords, spanX: cols * sx, spanZ: rows * sz };
  }

  setBoardTiles(tiles) {
    if (!this.scene || !Array.isArray(tiles) || tiles.length === 0) return;
    const sig = tiles.map((t) => `${t.index}:${t.kind}`).join('|');
    if (sig === this.tileSignature) return;
    this.tileSignature = sig;

    this.clearGroup(this.boardGroup);
    this.tileMeshes = [];
    this.trophyMesh = null;

    const { coords, spanX, spanZ } = this.computeTileCoords(tiles.length);
    this.tilePositions = coords;
    this.boardSpanX = spanX + 2.4;
    this.boardSpanZ = spanZ + 2.2;

    const boardW = this.boardSpanX;
    const boardD = this.boardSpanZ;
    const slabShape = createRoundedRectShape(boardW, boardD, 0.9);
    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 3,
    });
    slabGeo.rotateX(-Math.PI / 2);
    const slabMat = new THREE.MeshStandardMaterial({
      color: '#FFF4DC',
      roughness: 0.72,
      metalness: 0.02,
    });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.y = -0.34;
    slab.receiveShadow = true;
    slab.castShadow = true;
    this.boardGroup.add(slab);

    const rimShape = createRoundedRectShape(boardW + 0.34, boardD + 0.34, 1.0);
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: 0.34, bevelEnabled: false });
    rimGeo.rotateX(-Math.PI / 2);
    const rimMesh = new THREE.Mesh(
      rimGeo,
      new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.9 })
    );
    rimMesh.position.set(0.18, -0.52, 0.18);
    rimMesh.receiveShadow = true;
    this.boardGroup.add(rimMesh);

    if (coords.length >= 2) {
      const railGeo = new THREE.CylinderGeometry(0.15, 0.15, 1, 10);
      const railMat = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.7 });
      const segCount = coords.length === 20 ? coords.length : coords.length - 1;
      for (let i = 0; i < segCount; i++) {
        const a = new THREE.Vector3(coords[i].x, 0.18, coords[i].z);
        const bPt = coords[(i + 1) % coords.length];
        const b = new THREE.Vector3(bPt.x, 0.18, bPt.z);
        const dist = a.distanceTo(b);
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.scale.set(1, dist, 1);
        rail.position.copy(a).lerp(b, 0.5);
        rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        this.boardGroup.add(rail);
      }
    }

    // Középső udvar embléma
    if (coords.length === 20) {
      const logoTex = makeCenterLogoTexture();
      const logoPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(9.6, 5.6),
        new THREE.MeshStandardMaterial({ map: logoTex, roughness: 0.65 })
      );
      logoPlane.rotation.x = -Math.PI / 2;
      logoPlane.position.set(0, 0.17, 0);
      logoPlane.receiveShadow = true;
      this.boardGroup.add(logoPlane);
    }

    const tileSize = tiles.length <= 12 ? 1.66 : tiles.length <= 18 ? 1.48 : 1.38;
    const bodyGeo = new THREE.BoxGeometry(tileSize, 0.28, tileSize);
    const edgesGeo = new THREE.EdgesGeometry(bodyGeo);
    const lineMat = new THREE.LineBasicMaterial({ color: '#171717' });

    tiles.forEach((tile, i) => {
      const pos = coords[i];
      const topTex = makeTileTexture(tile);
      const sideMat = new THREE.MeshStandardMaterial({ color: tile.color || '#2EC4FF', roughness: 0.45 });
      const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42, metalness: 0.05 });
      const mesh = new THREE.Mesh(bodyGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
      mesh.position.set(pos.x, 0.26, pos.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.add(new THREE.LineSegments(edgesGeo, lineMat));
      this.boardGroup.add(mesh);
      this.tileMeshes.push(mesh);

      if (tile.kind === 'finish') {
        const trophy = new THREE.Group();
        const gold = new THREE.MeshStandardMaterial({ color: '#FFD43B', metalness: 0.55, roughness: 0.25 });
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.17, 0.46, 16), gold);
        cup.position.y = 0.28;
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.14, 0.44),
          new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.6 })
        );
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.18, 0),
          new THREE.MeshStandardMaterial({ color: '#FF4F7B', emissive: '#FF4F7B', emissiveIntensity: 0.3 })
        );
        gem.position.y = 0.74;
        trophy.add(base, cup, gem);
        trophy.position.set(pos.x, 0.96, pos.z);
        this.boardGroup.add(trophy);
        this.trophyMesh = trophy;
      }
    });

    // Beacon méret igazítása a mező méretéhez
    if (this.beaconMesh) {
      const fScale = tileSize / 1.48;
      this.beaconMesh.scale.set(fScale, 1, fScale);
    }
  }

  getWorldPosForIndex(floatIdx) {
    const n = this.tilePositions.length;
    if (n === 0) return new THREE.Vector3(0, 0.4, 0);
    // Körbe-körbe moduló interpoláció a pályán!
    const wrapped = ((floatIdx % n) + n) % n;
    const i0 = Math.floor(wrapped) % n;
    const i1 = (i0 + 1) % n;
    const t = wrapped - Math.floor(wrapped);
    return this.tilePositions[i0].clone().lerp(this.tilePositions[i1], t);
  }

  createPawnMesh(player) {
    const group = createClassicPawnMesh(player.color || '#FF4F7B', 1.0);

    // Arany korona a játékvezető fejére
    if (player.isGm) {
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.25, 6),
        new THREE.MeshStandardMaterial({ color: '#FFD43B', metalness: 0.55, roughness: 0.22 })
      );
      crown.position.y = 1.62;
      group.add(crown);
    }

    const sprite = makeNameSprite(player.name, player.color, player.isGm, player.submitted);
    sprite.position.set(0, player.isGm ? 2.18 : 1.98, 0);
    group.add(sprite);

    return { group, sprite };
  }

  syncPlayers(players) {
    if (!this.scene) return;
    const activeIds = new Set(players.map((p) => p.id));

    for (const [id, pObj] of this.pawns.entries()) {
      if (!activeIds.has(id)) {
        this.pawnsGroup.remove(pObj.group);
        this.pawns.delete(id);
      }
    }

    const tileCount = Math.max(1, this.tilePositions.length || 20);
    const tileKeyFor = (pos) => {
      const n = Math.round(pos || 0);
      return ((n % tileCount) + tileCount) % tileCount;
    };

    const groupsByTile = new Map();
    players.forEach((p) => {
      const tp = typeof p.boardPos === 'number' ? p.boardPos : (typeof p.pawnPos === 'number' ? p.pawnPos : 0);
      const key = tileKeyFor(tp);
      if (!groupsByTile.has(key)) groupsByTile.set(key, []);
      groupsByTile.get(key).push(p.id);
    });

    players.forEach((p) => {
      // boardPos folyamatosan nő, hogy körbe-körbe lépkedjen a pályán (19 -> 20 -> 21...)
      const targetTilePos = typeof p.boardPos === 'number' ? p.boardPos : (typeof p.pawnPos === 'number' ? p.pawnPos : 0);
      let pObj = this.pawns.get(p.id);

      if (!pObj) {
        const { group, sprite } = this.createPawnMesh(p);
        const startWorld = this.getWorldPosForIndex(targetTilePos);
        group.position.copy(startWorld);
        this.pawnsGroup.add(group);
        pObj = {
          group,
          sprite,
          currentPos: targetTilePos,
          targetPos: targetTilePos,
          baseScale: 1,
          spriteY: p.isGm ? 2.18 : 1.98,
          moving: false,
          squash: 0,
          offset: new THREE.Vector3(),
          metaKey: `${p.name}|${p.color}|${p.isGm}|${p.submitted}`,
        };
        this.pawns.set(p.id, pObj);
      } else {
        const newKey = `${p.name}|${p.color}|${p.isGm}|${p.submitted}`;
        if (newKey !== pObj.metaKey) {
          pObj.metaKey = newKey;
          pObj.group.remove(pObj.sprite);
          if (pObj.sprite.material?.map) pObj.sprite.material.map.dispose();
          pObj.sprite.material?.dispose();
          pObj.sprite = makeNameSprite(p.name, p.color, p.isGm, p.submitted);
          pObj.group.add(pObj.sprite);
        }
        if (Math.abs(targetTilePos - pObj.targetPos) > 0.01) {
          pObj.targetPos = targetTilePos;
          pObj.moving = true;
          this.focusPoint = this.getWorldPosForIndex(targetTilePos);
          this.focusTimer = 2.6;
        }
      }

      const key = tileKeyFor(targetTilePos);
      const siblings = groupsByTile.get(key) || [p.id];
      const idx = siblings.indexOf(p.id);
      if (siblings.length <= 1) {
        pObj.offset.set(0, 0, 0);
        pObj.baseScale = 1.0;
        pObj.spriteY = p.isGm ? 2.18 : 1.98;
      } else {
        // Ha több játékos áll ugyanazon a mezőn: enyhe kicsinyítés, eltolás és függőlegesen egymás alatti/feletti nevek!
        const scale = siblings.length === 2 ? 0.8 : siblings.length === 3 ? 0.72 : 0.65;
        pObj.baseScale = scale;
        const radius = siblings.length === 2 ? 0.44 : 0.52;
        const angle = (idx / siblings.length) * Math.PI * 2 + Math.PI / 4;
        pObj.offset.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
        // Név sprite magassága a skálázott bábun belül úgy, hogy sose fedjék egymást
        pObj.spriteY = ((p.isGm ? 2.15 : 1.95) + idx * 0.82) / scale;
      }
      if (pObj.sprite) {
        pObj.sprite.position.set(0, pObj.spriteY, 0);
      }
    });
  }

  buildTargetArena() {
    this.clearGroup(this.targetGroup);
    this.targetBars.clear();
    this.dartMeshes = [];
    this.targetBarsSig = '';
    this.targetRevealSig = '';

    // Üres krém játéktábla-alapzat (mint a fő társasjáték tábla!)
    this.targetGroup.add(buildPlainBaseSlab(16.2, 9.6));

    // Jobb oldal: 3D álló céltábla állványon
    const stand = new THREE.Group();
    stand.position.set(3.8, 0.16, 0.0);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.34, 1.8),
      new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.75 })
    );
    plinth.position.y = 0.17;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    stand.add(plinth);

    const legGeo = new THREE.BoxGeometry(0.32, 4.4, 0.32);
    const legMat = new THREE.MeshStandardMaterial({ color: '#4A3A28', roughness: 0.8 });
    [-1.7, 1.7].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, 2.25, -0.35);
      leg.castShadow = true;
      stand.add(leg);
    });

    // Céltábla korong
    const dartTex = makeDartboardTexture();
    const boardRadius = 3.25;
    const discGeo = new THREE.CylinderGeometry(boardRadius, boardRadius, 0.44, 48);
    discGeo.rotateX(Math.PI / 2);
    const sideMat = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.7 });
    const faceMat = new THREE.MeshStandardMaterial({ map: dartTex, roughness: 0.38, metalness: 0.05 });
    const disc = new THREE.Mesh(discGeo, [sideMat, faceMat, sideMat]);
    disc.position.set(0, 3.85, 0.0);
    disc.castShadow = true;
    disc.receiveShadow = true;
    stand.add(disc);

    // Darts réteg pontosan a tábla síkja előtt (z = 0.24)
    this.targetDartsGroup = new THREE.Group();
    this.targetDartsGroup.position.set(0, 3.85, 0.22);
    stand.add(this.targetDartsGroup);

    this.targetGroup.add(stand);

    // Bal oldal: oszlopok talapzata
    const podiumBase = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.22, 4.2),
      new THREE.MeshStandardMaterial({ color: '#FFE7B8', roughness: 0.75 })
    );
    podiumBase.position.set(-4.0, 0.25, 0.2);
    podiumBase.receiveShadow = true;
    const pEdge = new THREE.EdgesGeometry(podiumBase.geometry);
    podiumBase.add(new THREE.LineSegments(pEdge, new THREE.LineBasicMaterial({ color: '#171717' })));
    this.targetGroup.add(podiumBase);

    this.targetBarsContainer = new THREE.Group();
    this.targetBarsContainer.position.set(-4.0, 0.36, 0.2);
    this.targetGroup.add(this.targetBarsContainer);
  }

  syncTargetArena(state) {
    const rawPlayers = state.players || [];
    const players = rawPlayers.length > 0
      ? rawPlayers
      : state.status === 'lobby'
      ? [
          { id: 'td1', name: '1. Játékos', color: '#FF4F7B', score: 2, isGm: false },
          { id: 'td2', name: '2. Játékos', color: '#2EC4FF', score: 3, isGm: false },
          { id: 'td3', name: '3. Játékos', color: '#12D6A0', score: 1, isGm: false },
        ]
      : [];
    const maxScore = Math.max(1, ...players.map((p) => Number(p.score) || 0));

    // Bal oldali 3D oszlopok
    const barsSig = players.map((p) => `${p.id}:${p.name}:${p.color}:${p.isGm}`).join('|');
    if (barsSig !== this.targetBarsSig) {
      this.targetBarsSig = barsSig;
      this.clearGroup(this.targetBarsContainer);
      this.targetBars.clear();

      const n = Math.max(1, players.length);
      const spacing = Math.min(1.55, 6.2 / n);
      const barW = Math.min(1.05, spacing * 0.72);
      const boxGeo = new THREE.BoxGeometry(barW, 1, barW);
      const edgeGeo = new THREE.EdgesGeometry(boxGeo);
      const edgeMat = new THREE.LineBasicMaterial({ color: '#171717' });

      players.forEach((p, i) => {
        const x = (i - (n - 1) / 2) * spacing;
        const barMat = new THREE.MeshStandardMaterial({ color: p.color || '#FF4F7B', roughness: 0.3, metalness: 0.1 });
        const mesh = new THREE.Mesh(boxGeo, barMat);
        mesh.position.set(x, 0.2, 0);
        mesh.scale.set(1, 0.4, 1);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
        this.targetBarsContainer.add(mesh);

        const sprite = makeBarLabelSprite(p.name, '0', p.color, p.isGm);
        sprite.position.set(x, 1.1, 0.2);
        this.targetBarsContainer.add(sprite);

        this.targetBars.set(p.id, {
          mesh,
          sprite,
          currentH: 0.4,
          targetH: 0.4,
          x,
          lastScore: null,
          player: p,
        });
      });
    }

    // Célmagasságok + pontszám címke frissítése
    players.forEach((p) => {
      const b = this.targetBars.get(p.id);
      if (!b) return;
      const sc = Number(p.score) || 0;
      b.targetH = sc <= 0 ? 0.38 : Math.max(0.75, (sc / maxScore) * 5.2);
      const scTxt = Number.isInteger(sc) ? `${sc}` : sc.toFixed(1).replace(/\.0$/, '');
      if (b.lastScore !== scTxt) {
        b.lastScore = scTxt;
        this.targetBarsContainer.remove(b.sprite);
        if (b.sprite.material?.map) b.sprite.material.map.dispose();
        b.sprite.material?.dispose();
        b.sprite = makeBarLabelSprite(p.name, scTxt, p.color, p.isGm);
        b.sprite.position.set(b.x, b.currentH + 0.72, 0.2);
        this.targetBarsContainer.add(b.sprite);
      }
    });

    // Jobb oldali 3D dartok a céltáblán (csak felfedés után!)
    const revSig =
      state.phase === 'revealed' && state.reveal
        ? `${state.roundId}|${(state.reveal.entries || []).map((e) => `${e.id}:${e.diff}`).join(',')}`
        : 'hidden';
    if (revSig !== this.targetRevealSig) {
      this.targetRevealSig = revSig;
      this.clearGroup(this.targetDartsGroup);
      this.dartMeshes = [];

      if (revSig !== 'hidden') {
        const entries = (state.reveal.entries || []).filter((e) => e.guess !== null && typeof e.diff === 'number');
        const diffToR = (diff) => {
          if (diff <= 0) return 0;
          if (diff <= 2) return 0.38 + (diff / 2) * 0.32;
          if (diff <= 5) return 0.78 + ((diff - 2) / 3) * 0.45;
          if (diff <= 10) return 1.3 + ((diff - 5) / 5) * 0.55;
          if (diff <= 20) return 1.9 + ((diff - 10) / 10) * 0.58;
          return Math.min(2.92, 2.52 + Math.min(0.4, (diff - 20) * 0.03));
        };

        entries.forEach((e, idx) => {
          const r = diffToR(e.diff);
          const ang = (idx / Math.max(1, entries.length)) * Math.PI * 2 - Math.PI / 2 + 0.35;
          const x = Math.cos(ang) * r;
          const y = Math.sin(ang) * r;
          const lbl = `${e.name.slice(0, 8)} ${e.diff === 0 ? '🎯' : '±' + e.diff}`;
          const dart = createDart3D(e.color || '#FF4F7B', lbl, e.correct);
          dart.position.set(x, y, 4.2 + idx * 0.6); // messziről repül bele!
          dart.rotation.y = (Math.random() - 0.5) * 0.14;
          dart.rotation.x = (Math.random() - 0.5) * 0.14;
          this.targetDartsGroup.add(dart);
          this.dartMeshes.push({ mesh: dart, targetZ: 0.0 });
        });
      }
    }
  }

  syncTimelineTable(state) {
    const isLobby = state.status === 'lobby';
    const rawPlayers = state.players || [];
    const players = rawPlayers.length > 0
      ? rawPlayers
      : isLobby
      ? [
          { id: 'd1', name: '1. Játékos', color: '#FF4F7B', cardCount: 2, isGm: false },
          { id: 'd2', name: '2. Játékos', color: '#2EC4FF', cardCount: 3, isGm: false },
          { id: 'd3', name: '3. Játékos', color: '#12D6A0', cardCount: 1, isGm: false },
        ]
      : [];
    const activePl = rawPlayers.find((p) => p.id === state.activePlayerId) || rawPlayers[0];
    const realCards = activePl ? (activePl.timeline || state.activePlayerTimeline || []) : [];
    const cards = realCards.length > 0
      ? realCards
      : isLobby
      ? [
          { year: 1969, title: 'Gyöngyhajú lány', artist: 'Omega', accent: '#FF4F7B', stacked: [] },
          { year: 1984, title: 'Take On Me', artist: 'a-ha', accent: '#2EC4FF', stacked: [] },
          { year: 2010, title: 'Rolling in the Deep', artist: 'Adele', accent: '#12D6A0', stacked: [] },
        ]
      : [];
    const ownerName = activePl ? activePl.name : isLobby ? 'Előnézet' : 'Idővonal';
    const ownerColor = activePl ? activePl.color : '#2EC4FF';
    const playersSig = players.map((p) => `${p.id}:${p.name}:${p.color}:${p.cardCount || 0}:${p.isGm}`).join(',');
    const sig = `${isLobby}|${ownerName}|${ownerColor}|${playersSig}|${cards.map((c) => `${c.year}:${c.title}:${(c.stacked || []).length}`).join('|')}`;
    if (sig === this.timelineSig) return;
    this.timelineSig = sig;

    this.clearGroup(this.timelineGroup);
    this.timelineBars.clear();

    const n = Math.max(1, cards.length);
    const spacing = 2.75;
    const barMinW = Math.max(1, players.length) * 1.65 + 2.8;
    const boardW = Math.max(14.0, n * spacing + 3.0, barMinW);
    const boardD = 10.6;
    this.timelineSpanX = boardW;
    this.timelineSpanZ = boardD;

    // Üres krém játéktábla-alapzat asztalként
    this.timelineGroup.add(buildPlainBaseSlab(boardW, boardD));

    // Játékosok 3D oszlopai a kártyák MÖGÖTT!
    const barsGroup = new THREE.Group();
    const barsZ = -boardD / 2 + 2.2;
    barsGroup.position.set(0, 0.24, barsZ);
    this.timelineGroup.add(barsGroup);

    const maxCards = Math.max(1, ...players.map((p) => Number(p.cardCount) || 0));
    const pCount = Math.max(1, players.length);
    const barSpacing = Math.min(1.85, (boardW - 3.0) / pCount);
    const barW = Math.min(1.05, barSpacing * 0.68);
    const bGeo = new THREE.BoxGeometry(barW, 1, barW);
    const bEdges = new THREE.EdgesGeometry(bGeo);
    const bLineMat = new THREE.LineBasicMaterial({ color: '#171717' });

    players.forEach((p, i) => {
      const bx = (i - (pCount - 1) / 2) * barSpacing;
      const sc = Number(p.cardCount) || 0;
      const targetH = sc <= 0 ? 0.35 : Math.max(0.65, (sc / maxCards) * 3.4);
      const bMat = new THREE.MeshStandardMaterial({ color: p.color || '#FF4F7B', roughness: 0.3, metalness: 0.1 });
      const bMesh = new THREE.Mesh(bGeo, bMat);
      bMesh.position.set(bx, targetH / 2, 0);
      bMesh.scale.set(1, targetH, 1);
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      bMesh.add(new THREE.LineSegments(bEdges, bLineMat));
      barsGroup.add(bMesh);

      const sprite = makeBarLabelSprite(p.name, `${sc}`, p.color, p.isGm);
      sprite.position.set(bx, targetH + 0.68, 0.15);
      barsGroup.add(sprite);

      this.timelineBars.set(p.id, { mesh: bMesh, sprite, currentH: targetH, targetH });
    });

    // Finom irányvonal a kártyák alatt (← RÉGEBBI | ÚJABB →)
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(boardW - 2.6, 0.06, 0.18),
      new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.8 })
    );
    rail.position.set(0, 0.2, 1.35);
    this.timelineGroup.add(rail);

    // Játékos névbanner a tábla első élén
    const banner = makeBannerSprite(isLobby ? '3D Idővonal előnézet' : `${ownerName} idővonala`, ownerColor);
    banner.position.set(0, 0.55, boardD / 2 - 0.55);
    this.timelineGroup.add(banner);

    // Fizikai 3D kártyák az asztalon (az oszlopok ELŐTT!)
    const cardGeo = new THREE.BoxGeometry(2.35, 0.14, 2.95);
    const sideMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 });
    const edgesGeo = new THREE.EdgesGeometry(cardGeo);
    const lineMat = new THREE.LineBasicMaterial({ color: '#171717' });

    cards.forEach((card, i) => {
      const x = (i - (n - 1) / 2) * spacing;
      const topTex = makeTimelineCardTexture(card, false);
      const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.36, metalness: 0.04 });
      const mesh = new THREE.Mesh(cardGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
      mesh.position.set(x, 0.28, 1.55);
      mesh.rotation.x = -0.05;
      mesh.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.02;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.add(new THREE.LineSegments(edgesGeo, lineMat));
      this.timelineGroup.add(mesh);

      // Azonos év alá stackelt kártyák fizikailag eltolva a táblán!
      (card.stacked || []).forEach((st, sIdx) => {
        const sTex = makeTimelineCardTexture({ ...st, accent: '#12D6A0' }, true);
        const sTop = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.38 });
        const sMesh = new THREE.Mesh(cardGeo, [sideMat, sideMat, sTop, sideMat, sideMat, sideMat]);
        sMesh.scale.set(0.86, 1, 0.86);
        sMesh.position.set(x + 0.12 * (sIdx + 1), 0.28 + (sIdx + 1) * 0.16, 2.25 + sIdx * 0.42);
        sMesh.castShadow = true;
        sMesh.receiveShadow = true;
        sMesh.add(new THREE.LineSegments(edgesGeo, lineMat));
        this.timelineGroup.add(sMesh);
      });
    });
  }

  updateState(state) {
    if (!state || !this.scene) return;

    const cfgMode = state.config?.mode || 'board';

    // Játék elindítása előtt (lobbyban) is váltson a 3D tábla a választott játékmódra!
    if (cfgMode === 'target') {
      this.sceneType = 'target';
    } else if (cfgMode === 'timeline') {
      this.sceneType = 'timeline';
    } else {
      this.sceneType = 'board';
    }

    this.boardGroup.visible = this.sceneType === 'board';
    this.pawnsGroup.visible = this.sceneType === 'board';
    this.targetGroup.visible = this.sceneType === 'target';
    this.timelineGroup.visible = this.sceneType === 'timeline';

    if (this.sceneType === 'target') {
      if (this.beaconMesh) this.beaconMesh.visible = false;
      this.syncTargetArena(state);
      return;
    }

    if (this.sceneType === 'timeline') {
      if (this.beaconMesh) this.beaconMesh.visible = false;
      this.syncTimelineTable(state);
      return;
    }

    if (Array.isArray(state.boardTiles)) {
      this.setBoardTiles(state.boardTiles);
    }
    this.activeTileIndex = typeof state.activeBoardTileIndex === 'number' ? state.activeBoardTileIndex : 0;

    if (state.status === 'lobby') {
      this.mode = 'lobby';
    } else if (state.status === 'results') {
      this.mode = 'results';
    } else if (state.phase === 'revealed') {
      this.mode = 'revealed';
    } else {
      this.mode = 'playing';
    }

    this.syncPlayers(state.players || []);

    if (this.beaconMesh) {
      const showBeacon = state.status === 'playing' && this.tilePositions.length > 0;
      this.beaconMesh.visible = showBeacon;
      if (showBeacon) {
        const pos = this.getWorldPosForIndex(this.activeTileIndex);
        this.beaconMesh.position.set(pos.x, 0.4, pos.z);
      }
    }
  }

  /**
   * Kiszámítja az ideális kamera távolságot úgy, hogy a TELJES tábla
   * (beleértve a START mezőt és a bal/jobb szélső mezőket is!) biztosan beleférjen!
   */
  computeOverviewDistance() {
    const aspect = Math.max(1.0, this.camera ? this.camera.aspect : 1.6);
    const fovRad = THREE.MathUtils.degToRad(this.camera ? this.camera.fov : 34);
    const distForHeight = (this.boardSpanZ * 0.72) / Math.tan(fovRad / 2);
    const distForWidth = (this.boardSpanX * 0.58) / (Math.tan(fovRad / 2) * aspect);
    return Math.max(distForHeight, distForWidth, 16.5);
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());
    if (!this.renderer) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    for (const fp of this.floatingProps) {
      fp.mesh.position.y = fp.baseY + Math.sin(t * fp.speed + fp.phase) * 0.24;
      fp.mesh.rotation.y += dt * 0.45;
      fp.mesh.rotation.x += dt * 0.16;
    }

    if (this.trophyMesh) {
      this.trophyMesh.rotation.y = t * 1.1;
      this.trophyMesh.position.y = 0.94 + Math.sin(t * 2.4) * 0.12;
    }

    // Céltábla 3D oszlopok és dartok animációja
    if (this.sceneType === 'target') {
      for (const b of this.targetBars.values()) {
        b.currentH = THREE.MathUtils.lerp(b.currentH, b.targetH, dt * 6);
        b.mesh.scale.y = b.currentH;
        b.mesh.position.y = b.currentH / 2;
        if (b.sprite) b.sprite.position.y = b.currentH + 0.72;
      }
      for (const dm of this.dartMeshes) {
        dm.mesh.position.z = THREE.MathUtils.lerp(dm.mesh.position.z, dm.targetZ, dt * 9);
      }
      const sway = Math.sin(t * 0.35) * 0.08;
      this.cameraPosGoal.set(sway * 8, 5.9, 17.4);
      this.cameraLookGoal.set(0.2, 2.3, 0.0);
    } else if (this.sceneType === 'timeline') {
      // Idővonal mögötti oszlopok sima interpolálása
      for (const b of this.timelineBars.values()) {
        b.currentH = THREE.MathUtils.lerp(b.currentH, b.targetH, dt * 6);
        b.mesh.scale.y = b.currentH;
        b.mesh.position.y = b.currentH / 2;
        if (b.sprite) b.sprite.position.y = b.currentH + 0.68;
      }
      // A kamera MINDIG a TELJES idővonalat (összes kártyát + oszlopokat) mutassa!
      const aspect = Math.max(1.0, this.camera ? this.camera.aspect : 1.6);
      const fovRad = THREE.MathUtils.degToRad(this.camera ? this.camera.fov : 34);
      const distW = (this.timelineSpanX * 0.58) / (Math.tan(fovRad / 2) * aspect);
      const distH = (this.timelineSpanZ * 0.78) / Math.tan(fovRad / 2);
      const dist = Math.max(14.5, distW, distH);
      this.cameraPosGoal.set(Math.sin(t * 0.18) * 0.5, dist * 0.56, dist * 0.80);
      this.cameraLookGoal.set(0, 0.45, 0.2);
    } else {
      // Aktív mező keretének enyhe pulzálása
      if (this.beaconMesh && this.beaconMesh.visible) {
        const fr = this.beaconMesh.getObjectByName('beaconFrame');
        if (fr && fr.material) {
          fr.material.emissiveIntensity = 0.42 + Math.sin(t * 4.0) * 0.25;
        }
      }

      // Játékos bábuk sima ugráló interpolációja
      for (const pObj of this.pawns.values()) {
        const diff = pObj.targetPos - pObj.currentPos;
        let hopY = 0;
        if (Math.abs(diff) > 0.015) {
          const speed = 2.6;
          const step = Math.sign(diff) * Math.min(Math.abs(diff), dt * speed);
          pObj.currentPos += step;
          const frac = pObj.currentPos - Math.floor(pObj.currentPos);
          hopY = Math.sin(frac * Math.PI) * 1.05;
          pObj.moving = true;
        } else {
          if (pObj.moving) {
            pObj.moving = false;
            pObj.squash = 1;
          }
          pObj.currentPos = pObj.targetPos;
        }

        const bs = pObj.baseScale || 1;
        if (pObj.squash > 0) {
          pObj.squash = Math.max(0, pObj.squash - dt * 5);
          const sq = Math.sin(pObj.squash * Math.PI) * 0.2;
          pObj.group.scale.set(bs * (1 + sq), bs * (1 - sq), bs * (1 + sq));
        } else {
          pObj.group.scale.set(bs, bs, bs);
        }

        const wp = this.getWorldPosForIndex(pObj.currentPos);
        pObj.group.position.x = THREE.MathUtils.lerp(pObj.group.position.x, wp.x + pObj.offset.x, dt * 8);
        pObj.group.position.z = THREE.MathUtils.lerp(pObj.group.position.z, wp.z + pObj.offset.z, dt * 8);
        pObj.group.position.y = 0.4 + hopY;
      }

      if (this.focusTimer > 0) {
        this.focusTimer = Math.max(0, this.focusTimer - dt);
      }

      const overviewDist = this.computeOverviewDistance();

      if (this.mode === 'lobby') {
        const ang = Math.sin(t * 0.2) * 0.34;
        this.cameraPosGoal.set(
          Math.sin(ang) * overviewDist * 0.72,
          overviewDist * 0.68,
          Math.cos(ang) * overviewDist * 0.76
        );
        this.cameraLookGoal.set(0, 0.25, 0.1);
      } else if (this.mode === 'results') {
        const ang = t * 0.45;
        const fin = this.getWorldPosForIndex(Math.max(0, this.tilePositions.length - 1));
        this.cameraPosGoal.set(fin.x + Math.sin(ang) * 7.8, 6.8, fin.z + Math.cos(ang) * 7.8);
        this.cameraLookGoal.set(fin.x, 0.9, fin.z);
      } else if (this.focusTimer > 0 && this.focusPoint) {
        this.cameraPosGoal.set(
          this.focusPoint.x * 0.32,
          overviewDist * 0.56,
          this.focusPoint.z * 0.3 + overviewDist * 0.64
        );
        this.cameraLookGoal.set(this.focusPoint.x * 0.45, 0.45, this.focusPoint.z * 0.42);
      } else {
        // Játék közben teljes, kényelmes 3/4 rálátás az EGÉSZ táblára (START + minden bábu látszik!)
        const active = this.getWorldPosForIndex(this.activeTileIndex);
        this.cameraPosGoal.set(
          active.x * 0.12,
          overviewDist * 0.68,
          overviewDist * 0.74
        );
        this.cameraLookGoal.set(active.x * 0.14, 0.3, active.z * 0.08);
      }
    }

    this.camera.position.lerp(this.cameraPosGoal, dt * 2.2);
    this.cameraTarget.lerp(this.cameraLookGoal, dt * 2.6);
    this.camera.lookAt(this.cameraTarget);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.resizeObs) this.resizeObs.disconnect();
    this.clearGroup(this.boardGroup);
    this.clearGroup(this.pawnsGroup);
    this.clearGroup(this.targetGroup);
    this.clearGroup(this.timelineGroup);
    this.clearGroup(this.decoGroup);
    if (this.renderer) this.renderer.dispose();
  }
}
