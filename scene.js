import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const container = document.getElementById('scene-container');

// Sky & lighting moods
const MOODS = {
  night: {
    bg: 0x0d1322,
    fogDensity: 0.022,
    hemiSky: 0x9ec5ff,
    hemiGround: 0x3b281c,
    hemiIntensity: 0.85,
    sunColor: 0xffe9c7,
    sunIntensity: 1.85,
    rimColor: 0x638dff,
    rimIntensity: 0.65,
    exposure: 1.06,
  },
  dusk: {
    bg: 0x26172b,
    fogDensity: 0.02,
    hemiSky: 0xffb48a,
    hemiGround: 0x2f1d24,
    hemiIntensity: 0.95,
    sunColor: 0xff9e5e,
    sunIntensity: 2.05,
    rimColor: 0xc084fc,
    rimIntensity: 0.75,
    exposure: 1.08,
  },
  day: {
    bg: 0x5689c8,
    fogDensity: 0.015,
    hemiSky: 0xdbeafe,
    hemiGround: 0x4a3525,
    hemiIntensity: 1.15,
    sunColor: 0xfff7e6,
    sunIntensity: 2.1,
    rimColor: 0x93c5fd,
    rimIntensity: 0.55,
    exposure: 1.04,
  },
};

let currentMoodName = 'night';
let isWallpaperTransparent = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(MOODS.night.bg);
scene.fog = new THREE.FogExp2(MOODS.night.bg, MOODS.night.fogDensity);

const isMobileView = window.innerWidth <= 768;
const DEFAULT_CAMERA_POS = isMobileView
  ? new THREE.Vector3(0, 7.2, 16.5)
  : new THREE.Vector3(-1.6, 6.2, 13.5);
const DEFAULT_TARGET_POS = isMobileView
  ? new THREE.Vector3(0, -0.6, 0)
  : new THREE.Vector3(-2.2, 0.2, 0);

const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.copy(DEFAULT_CAMERA_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setClearColor(MOODS.night.bg, 1);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = MOODS.night.exposure;
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'fixed';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.left = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
labelRenderer.domElement.style.zIndex = '5';
container.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.copy(DEFAULT_TARGET_POS);
controls.minDistance = 2.4;
controls.maxDistance = 28;

let lockedSessionId = null;
const desiredCameraPos = new THREE.Vector3().copy(DEFAULT_CAMERA_POS);
const desiredTargetPos = new THREE.Vector3().copy(DEFAULT_TARGET_POS);

const hemiLight = new THREE.HemisphereLight(
  MOODS.night.hemiSky,
  MOODS.night.hemiGround,
  MOODS.night.hemiIntensity
);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(MOODS.night.sunColor, MOODS.night.sunIntensity);
sunLight.position.set(8, 14, 8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 36;
const d = 11;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(MOODS.night.rimColor, MOODS.night.rimIntensity);
rimLight.position.set(-9, 5, -8);
scene.add(rimLight);

function seededRandom(seed) {
  const x = Math.sin(seed * 91.3458) * 47453.5453;
  return x - Math.floor(x);
}

function createNaturalGroundTexture({
  baseHex,
  patchHexes,
  grainHex,
  patchCount = 140,
  grainCount = 2400,
  seed = 1,
}) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < patchCount; i++) {
    const r1 = seededRandom(seed * 100 + i * 3 + 1);
    const r2 = seededRandom(seed * 100 + i * 3 + 2);
    const r3 = seededRandom(seed * 100 + i * 3 + 3);
    const cx = r1 * size;
    const cy = r2 * size;
    const radius = 14 + r3 * 46;
    const color = patchHexes[i % patchHexes.length];

    const grad = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
    grad.addColorStop(0, color + '55');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < grainCount; i++) {
    const gx = seededRandom(seed * 500 + i * 2 + 1) * size;
    const gy = seededRandom(seed * 500 + i * 2 + 2) * size;
    const gs = 1 + seededRandom(seed * 700 + i) * 2.2;
    ctx.fillStyle = grainHex;
    ctx.globalAlpha = 0.12 + seededRandom(seed * 900 + i) * 0.18;
    ctx.fillRect(gx, gy, gs, gs);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function jitterGeometry(geometry, amount = 0.08, seed = 1) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + seed * 1.7);
    pos.setXYZ(
      i,
      x + n * amount,
      y + Math.cos(y * 3.4 + seed) * amount * 0.6,
      z + Math.sin(x * 2.3 - z * 2.9 + seed) * amount
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

const rockTex = createNaturalGroundTexture({
  baseHex: '#4a3a31',
  patchHexes: ['#382b24', '#5c493e', '#3d4733'],
  grainHex: '#241b16',
  patchCount: 110,
  grainCount: 1800,
  seed: 2,
});

const soilTex = createNaturalGroundTexture({
  baseHex: '#4d3827',
  patchHexes: ['#38281b', '#634832', '#3c4d2b'],
  grainHex: '#261a11',
  patchCount: 120,
  grainCount: 1800,
  seed: 5,
});

const grassTopTex = createNaturalGroundTexture({
  baseHex: '#3a7d44',
  patchHexes: ['#2b6135', '#4f8c46', '#6e633b', '#59442e'],
  grainHex: '#1e4224',
  patchCount: 180,
  grainCount: 3200,
  seed: 9,
});

function formatMMSS(totalSec) {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const islandsContainer = new THREE.Group();
scene.add(islandsContainer);

const celebrationContainer = new THREE.Group();
scene.add(celebrationContainer);

const islandEntries = new Map();
const activeParticles = [];

function disposeObjectTree(obj) {
  obj.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
}

function createStudyIsland(session, index = 0) {
  const seedBase = index * 37 + 11;
  const islandGroup = new THREE.Group();
  islandGroup.userData.sessionId = session.id;

  const rockGeo = jitterGeometry(new THREE.ConeGeometry(2.55, 3.1, 16, 4), 0.14, 2 + seedBase);
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    bumpMap: rockTex,
    bumpScale: 0.05,
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
  });
  const rockMesh = new THREE.Mesh(rockGeo, rockMat);
  rockMesh.rotation.x = Math.PI;
  rockMesh.position.y = -1.55;
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  islandGroup.add(rockMesh);

  const soilGeo = jitterGeometry(new THREE.CylinderGeometry(2.52, 2.58, 0.28, 18), 0.05, 4 + seedBase);
  const soilMat = new THREE.MeshStandardMaterial({
    map: soilTex,
    bumpMap: soilTex,
    bumpScale: 0.04,
    roughness: 0.9,
    flatShading: true,
  });
  const soilMesh = new THREE.Mesh(soilGeo, soilMat);
  soilMesh.position.y = -0.05;
  soilMesh.castShadow = true;
  soilMesh.receiveShadow = true;
  islandGroup.add(soilMesh);

  const grassGeo = new THREE.CircleGeometry(2.53, 36);
  grassGeo.rotateX(-Math.PI / 2);
  const gPos = grassGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i);
    gPos.setY(i, Math.sin(gx * 2.2 + seedBase) * Math.cos(gz * 2.1 + seedBase) * 0.035);
  }
  grassGeo.computeVertexNormals();

  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTopTex,
    bumpMap: grassTopTex,
    bumpScale: 0.035,
    roughness: 0.86,
    metalness: 0.02,
  });
  const grassMesh = new THREE.Mesh(grassGeo, grassMat);
  grassMesh.position.y = 0.24;
  grassMesh.receiveShadow = true;
  islandGroup.add(grassMesh);

  const bladeGeo = new THREE.ConeGeometry(0.025, 0.17, 4);
  bladeGeo.translate(0, 0.085, 0);
  const grassPalette = [0x3b7d42, 0x4b8f48, 0x2e6336, 0x678542];

  for (let t = 0; t < 28; t++) {
    const angle = seededRandom(seedBase + t * 13 + 1) * Math.PI * 2;
    const radius = 1.15 + seededRandom(seedBase + t * 13 + 2) * 1.12;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    const ty =
      0.23 + Math.sin(tx * 2.2 + seedBase) * Math.cos(tz * 2.1 + seedBase) * 0.035;

    const tuftGroup = new THREE.Group();
    tuftGroup.position.set(tx, ty, tz);

    const bladesInTuft = 5 + Math.floor(seededRandom(seedBase + t * 17 + 3) * 4);
    for (let b = 0; b < bladesInTuft; b++) {
      const mat = new THREE.MeshStandardMaterial({
        color: grassPalette[(t + b) % grassPalette.length],
        roughness: 0.82,
        flatShading: true,
      });
      const blade = new THREE.Mesh(bladeGeo, mat);
      const bAngle = (b / bladesInTuft) * Math.PI * 2 + seededRandom(seedBase + t * 29 + b) * 0.4;
      const tilt = 0.22 + seededRandom(seedBase + t * 31 + b) * 0.35;
      const scaleY = 0.7 + seededRandom(seedBase + t * 37 + b) * 0.65;

      blade.position.set(Math.cos(bAngle) * 0.04, 0, Math.sin(bAngle) * 0.04);
      blade.rotation.z = Math.cos(bAngle) * tilt;
      blade.rotation.x = -Math.sin(bAngle) * tilt;
      blade.scale.set(1, scaleY, 1);
      blade.castShadow = true;
      tuftGroup.add(blade);
    }
    islandGroup.add(tuftGroup);
  }

  const stoneMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    roughness: 0.88,
    flatShading: true,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a44,
    roughness: 0.78,
    flatShading: true,
  });

  const naturalProps = [
    { kind: 'stone', pos: [1.55, 0.27, -0.75], scale: [0.28, 0.16, 0.22], rotY: 0.5 },
    { kind: 'stone', pos: [1.32, 0.25, -1.02], scale: [0.18, 0.11, 0.16], rotY: 1.2 },
    { kind: 'stone', pos: [-1.48, 0.26, -0.95], scale: [0.22, 0.13, 0.19], rotY: 2.1 },
    { kind: 'shrub', pos: [-1.62, 0.34, 0.85], scale: [0.34, 0.24, 0.3], rotY: 0.8 },
    { kind: 'shrub', pos: [1.28, 0.32, 1.32], scale: [0.28, 0.2, 0.26], rotY: 1.7 },
  ];

  for (let i = 0; i < naturalProps.length; i++) {
    const p = naturalProps[i];
    const baseGeo =
      p.kind === 'shrub'
        ? jitterGeometry(new THREE.DodecahedronGeometry(1, 1), 0.12, seedBase + 20 + i)
        : jitterGeometry(new THREE.IcosahedronGeometry(1, 1), 0.14, seedBase + 40 + i);
    const mesh = new THREE.Mesh(baseGeo, p.kind === 'shrub' ? leafMat : stoneMat);
    mesh.position.set(...p.pos);
    mesh.scale.set(...p.scale);
    mesh.rotation.y = p.rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    islandGroup.add(mesh);
  }

  const leafItemGeo = new THREE.BoxGeometry(0.07, 0.012, 0.045);
  const fallenLeafMat = new THREE.MeshStandardMaterial({
    color: 0x8c5828,
    roughness: 0.9,
  });
  for (let f = 0; f < 12; f++) {
    const ang = seededRandom(seedBase + f * 41 + 7) * Math.PI * 2;
    const rad = 0.85 + seededRandom(seedBase + f * 43 + 8) * 1.3;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    const fy =
      0.246 + Math.sin(fx * 2.2 + seedBase) * Math.cos(fz * 2.1 + seedBase) * 0.035;

    const fallen = new THREE.Mesh(leafItemGeo, fallenLeafMat);
    fallen.position.set(fx, fy, fz);
    fallen.rotation.y = seededRandom(seedBase + f * 47 + 9) * Math.PI * 2;
    fallen.receiveShadow = true;
    islandGroup.add(fallen);
  }

  const shards = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const radius = 0.75 + (i % 3) * 0.35;
    const shardGeo = jitterGeometry(
      new THREE.OctahedronGeometry(0.16 + (i % 2) * 0.08, 0),
      0.04,
      seedBase + i + 10
    );
    const shard = new THREE.Mesh(shardGeo, rockMat);
    shard.position.set(
      Math.cos(angle) * radius,
      -2.6 - (i % 3) * 0.45,
      Math.sin(angle) * radius
    );
    shard.userData.baseY = shard.position.y;
    shard.userData.phase = i * 1.1 + index;
    shard.castShadow = true;
    islandGroup.add(shard);
    shards.push(shard);
  }

  // Centerpiece open book
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0, 0.39, 0);

  const leatherMat = new THREE.MeshStandardMaterial({
    color: session.completed ? 0x2d6a4f : 0x6b2b20,
    roughness: 0.65,
    metalness: 0.05,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: session.completed ? 0xf4c430 : 0xc99c38,
    roughness: 0.38,
    metalness: 0.6,
  });
  const pageMat = new THREE.MeshStandardMaterial({
    color: 0xf2ead8,
    roughness: 0.9,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: session.completed ? 0xf4c430 : 0xb87d24,
    roughness: 0.65,
  });

  const spineMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.12, 12), leatherMat);
  spineMesh.rotation.x = Math.PI / 2;
  spineMesh.position.set(0, -0.02, 0);
  spineMesh.castShadow = true;
  bookGroup.add(spineMesh);

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-0.04, 0, 0);
  leftPivot.rotation.z = 0.14;

  const leftCover = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 1.14), leatherMat);
  leftCover.position.set(-0.43, -0.02, 0);
  leftCover.castShadow = true;
  leftCover.receiveShadow = true;
  leftPivot.add(leftCover);

  const leftCorner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.046, 0.14), goldTrimMat);
  leftCorner.position.set(-0.79, -0.02, 0.5);
  leftPivot.add(leftCorner);

  const leftPages = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.11, 1.04), pageMat);
  leftPages.position.set(-0.4, 0.045, 0);
  leftPages.castShadow = true;
  leftPages.receiveShadow = true;
  leftPivot.add(leftPages);
  bookGroup.add(leftPivot);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(0.04, 0, 0);
  rightPivot.rotation.z = -0.14;

  const rightCover = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 1.14), leatherMat);
  rightCover.position.set(0.43, -0.02, 0);
  rightCover.castShadow = true;
  rightCover.receiveShadow = true;
  rightPivot.add(rightCover);

  const rightCorner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.046, 0.14), goldTrimMat);
  rightCorner.position.set(0.79, -0.02, 0.5);
  rightPivot.add(rightCorner);

  const rightPages = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.11, 1.04), pageMat);
  rightPages.position.set(0.4, 0.045, 0);
  rightPages.castShadow = true;
  rightPages.receiveShadow = true;
  rightPivot.add(rightPages);
  bookGroup.add(rightPivot);

  const ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.015, 1.18), ribbonMat);
  ribbonMesh.position.set(0.26, 0.105, 0.04);
  ribbonMesh.rotation.z = -0.14;
  ribbonMesh.castShadow = true;
  bookGroup.add(ribbonMesh);

  islandGroup.add(bookGroup);

  const labelDiv = document.createElement('div');
  labelDiv.className = `island-label${session.completed ? ' completed' : ''}`;

  const subjectEl = document.createElement('div');
  subjectEl.className = 'island-subject';
  subjectEl.textContent = session.title;

  const timerEl = document.createElement('div');
  timerEl.className = 'island-timer';
  timerEl.textContent = session.completed
    ? 'Goal Done ✓'
    : formatMMSS((Number(session.minutes) || 25) * 60);

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'island-start-btn';
  startBtn.textContent = session.completed ? 'Completed' : 'Start Session';
  startBtn.disabled = Boolean(session.completed);
  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof window.onIslandStartClick === 'function') {
      window.onIslandStartClick(session.id);
    }
  });

  labelDiv.appendChild(subjectEl);
  labelDiv.appendChild(timerEl);
  labelDiv.appendChild(startBtn);

  const labelObject = new CSS2DObject(labelDiv);
  labelObject.position.set(0, 1.65, 0);
  islandGroup.add(labelObject);

  return {
    id: session.id,
    group: islandGroup,
    bookGroup,
    shards,
    labelDiv,
    labelObject,
    timerEl,
    startBtn,
    targetScale: 1.0,
    completed: Boolean(session.completed),
    phase: index * 1.35,
  };
}

export function renderSessionIslands(sessions = []) {
  islandEntries.forEach((entry) => {
    if (entry.labelObject && entry.labelObject.element) {
      entry.labelObject.element.remove();
    }
    disposeObjectTree(entry.group);
  });
  while (islandsContainer.children.length > 0) {
    islandsContainer.remove(islandsContainer.children[0]);
  }
  islandEntries.clear();

  const count = sessions.length;
  if (count === 0) {
    labelRenderer.render(scene, camera);
    return;
  }

  const centerOffsetX = window.innerWidth <= 768 ? 0 : 1.6;
  const spacing = 7.2;
  const radius = count === 1 ? 0 : Math.max(4.4, (count * spacing) / (2 * Math.PI));

  sessions.forEach((session, idx) => {
    const entry = createStudyIsland(session, idx);
    let x = centerOffsetX;
    let z = 0;

    if (count > 1) {
      const angle = (idx / count) * Math.PI * 2;
      x = centerOffsetX + Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
    }

    entry.group.position.set(x, 0, z);
    entry.baseX = x;
    entry.baseZ = z;
    islandsContainer.add(entry.group);
    islandEntries.set(session.id, entry);
  });

  if (lockedSessionId && islandEntries.has(lockedSessionId)) {
    focusSessionIsland(lockedSessionId);
  }
}

export function updateIslandTimer(sessionId, secondsLeft, isActive = false) {
  const entry = islandEntries.get(sessionId);
  if (!entry) return;

  entry.labelDiv.classList.toggle('active', Boolean(isActive));
  if (isActive) {
    entry.timerEl.textContent = formatMMSS(secondsLeft);
    entry.startBtn.textContent = 'Running...';
    entry.startBtn.disabled = true;
  } else if (entry.completed) {
    entry.timerEl.textContent = 'Goal Done ✓';
    entry.startBtn.textContent = 'Completed';
    entry.startBtn.disabled = true;
  } else {
    entry.timerEl.textContent = formatMMSS(secondsLeft);
  }
}

export function celebrateIslandCompletion(sessionId) {
  const entry = islandEntries.get(sessionId);
  if (!entry) return;

  const pGeo = new THREE.OctahedronGeometry(0.08, 0);
  const colors = [0xf4c430, 0x34d399, 0x93c5fd];

  for (let i = 0; i < 24; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colors[i % colors.length],
      transparent: true,
      opacity: 1,
    });
    const mesh = new THREE.Mesh(pGeo, mat);
    const angle = (i / 24) * Math.PI * 2 + seededRandom(i + 1) * 0.3;
    const speedR = 0.015 + seededRandom(i + 10) * 0.025;

    mesh.position.set(entry.baseX, 1.0, entry.baseZ);
    celebrationContainer.add(mesh);

    activeParticles.push({
      mesh,
      vx: Math.cos(angle) * speedR,
      vy: 0.022 + seededRandom(i + 20) * 0.025,
      vz: Math.sin(angle) * speedR,
      life: 1.0,
    });
  }
}

export function setSceneMood(moodName) {
  currentMoodName = MOODS[moodName] ? moodName : 'night';
  const m = MOODS[currentMoodName];

  if (!isWallpaperTransparent) {
    scene.background = new THREE.Color(m.bg);
    scene.fog = new THREE.FogExp2(m.bg, m.fogDensity);
    renderer.setClearColor(m.bg, 1);
  }

  hemiLight.color.setHex(m.hemiSky);
  hemiLight.groundColor.setHex(m.hemiGround);
  hemiLight.intensity = m.hemiIntensity;

  sunLight.color.setHex(m.sunColor);
  sunLight.intensity = m.sunIntensity;

  rimLight.color.setHex(m.rimColor);
  rimLight.intensity = m.rimIntensity;

  renderer.toneMappingExposure = m.exposure;
}

export function setSceneTransparent(transparent) {
  isWallpaperTransparent = Boolean(transparent);
  if (isWallpaperTransparent) {
    scene.background = null;
    scene.fog = null;
    renderer.setClearColor(0x000000, 0);
  } else {
    const m = MOODS[currentMoodName] || MOODS.night;
    scene.background = new THREE.Color(m.bg);
    scene.fog = new THREE.FogExp2(m.bg, m.fogDensity);
    renderer.setClearColor(m.bg, 1);
  }
}

export function focusSessionIsland(sessionId) {
  const entry = islandEntries.get(sessionId);
  if (!entry) return false;

  lockedSessionId = sessionId;

  islandEntries.forEach((other, id) => {
    const isFocused = id === sessionId;
    other.labelDiv.classList.toggle('dimmed-blurred', !isFocused);
    other.targetScale = isFocused ? 1.06 : 0.82;
  });

  desiredTargetPos.set(entry.baseX, 0.7, entry.baseZ);

  const radialLen = Math.hypot(entry.baseX, entry.baseZ);
  const dirX = radialLen > 0.001 ? entry.baseX / radialLen : 0;
  const dirZ = radialLen > 0.001 ? entry.baseZ / radialLen : 1;

  desiredCameraPos.set(
    entry.baseX + dirX * 3.8 + 1.2,
    3.2,
    entry.baseZ + dirZ * 3.8 + 1.6
  );

  return true;
}

export function unlockCamera() {
  lockedSessionId = null;

  islandEntries.forEach((entry) => {
    entry.labelDiv.classList.remove('dimmed-blurred');
    entry.targetScale = 1.0;
  });

  desiredTargetPos.copy(DEFAULT_TARGET_POS);
  desiredCameraPos.copy(DEFAULT_CAMERA_POS);
}

window.renderSessionIslands = renderSessionIslands;
window.updateIslandTimer = updateIslandTimer;
window.celebrateIslandCompletion = celebrateIslandCompletion;
window.setSceneMood = setSceneMood;
window.setSceneTransparent = setSceneTransparent;
window.focusSessionIsland = focusSessionIsland;
window.unlockCamera = unlockCamera;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
const islandWorldPos = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  islandEntries.forEach((entry) => {
    entry.group.position.y = Math.sin(elapsed * 1.4 + entry.phase) * 0.14;
    entry.group.rotation.y = Math.sin(elapsed * 0.35 + entry.phase) * 0.08;
    entry.bookGroup.position.y = 0.39 + Math.sin(elapsed * 2.0 + entry.phase) * 0.015;

    const currentScale = entry.group.scale.x;
    const nextScale = currentScale + (entry.targetScale - currentScale) * 0.08;
    entry.group.scale.setScalar(nextScale);

    for (const shard of entry.shards) {
      shard.position.y =
        shard.userData.baseY + Math.sin(elapsed * 2.1 + shard.userData.phase) * 0.12;
      shard.rotation.y += 0.01;
    }

    entry.group.getWorldPosition(islandWorldPos);
    islandWorldPos.y += 1.65;
    const dist = camera.position.distanceTo(islandWorldPos);
    const focusBoost = lockedSessionId === entry.id ? 1.24 : 1.0;
    const rawScale = (12.5 / Math.max(2.5, dist)) * focusBoost;
    const clampedScale = Math.min(1.85, Math.max(0.65, rawScale));
    entry.labelDiv.style.transform = `translate(-50%, -100%) scale(${clampedScale.toFixed(3)})`;
  });

  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    p.mesh.position.x += p.vx;
    p.mesh.position.y += p.vy;
    p.mesh.position.z += p.vz;
    p.mesh.rotation.y += 0.06;
    p.life -= 0.016;
    p.mesh.material.opacity = Math.max(0, p.life);

    if (p.life <= 0) {
      celebrationContainer.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
      activeParticles.splice(i, 1);
    }
  }

  const lerpAlpha = 0.055;
  controls.target.lerp(desiredTargetPos, lerpAlpha);
  camera.position.lerp(desiredCameraPos, lerpAlpha);

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

animate();