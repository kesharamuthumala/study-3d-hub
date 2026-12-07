import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('scene-container');

// 1. Scene & atmospheric background + subtle distance fog
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1322);
scene.fog = new THREE.FogExp2(0x0d1322, 0.024);

// Default overview camera position & look-at target
const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 5.5, 11.5);
const DEFAULT_TARGET_POS = new THREE.Vector3(0, 0.2, 0);

// 2. Camera
const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.copy(DEFAULT_CAMERA_POS);

// 3. Renderer with soft shadows & tone mapping
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

// 4. OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.copy(DEFAULT_TARGET_POS);
controls.minDistance = 2.4;
controls.maxDistance = 26;

// Camera focus-lock state
let lockedSessionId = null;
const desiredCameraPos = new THREE.Vector3().copy(DEFAULT_CAMERA_POS);
const desiredTargetPos = new THREE.Vector3().copy(DEFAULT_TARGET_POS);

// 5. Lighting setup
const hemiLight = new THREE.HemisphereLight(0x9ec5ff, 0x3b281c, 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe9c7, 1.85);
sunLight.position.set(8, 14, 8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 36;
const d = 10;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x638dff, 0.65);
rimLight.position.set(-9, 5, -8);
scene.add(rimLight);

// Deterministic pseudo-random helper so islands look natural and consistent
function seededRandom(seed) {
  const x = Math.sin(seed * 91.3458) * 47453.5453;
  return x - Math.floor(x);
}

// Create a natural mottled texture on a 2D canvas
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

// Helper to add organic vertex jitter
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

// Shared procedural textures for islands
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

// Container holding all active session islands
const islandsContainer = new THREE.Group();
scene.add(islandsContainer);

// Stores references by session.id
const islandEntries = new Map();

/**
 * Builds one floating study island with an open book for a study session.
 */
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

  // Grass tufts around perimeter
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

  // Stones & shrubs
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

  // Fallen leaves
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

  // Floating rock shards underneath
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

  return {
    group: islandGroup,
    bookGroup,
    shards,
    phase: index * 1.35,
  };
}

/**
 * Clears existing islands and lays out islands for a list of study sessions.
 */
export function renderSessionIslands(sessions = []) {
  while (islandsContainer.children.length > 0) {
    islandsContainer.remove(islandsContainer.children[0]);
  }
  islandEntries.clear();

  const count = sessions.length;
  if (count === 0) return;

  const spacing = 7.2;
  const radius = count === 1 ? 0 : Math.max(4.5, (count * spacing) / (2 * Math.PI));

  sessions.forEach((session, idx) => {
    const entry = createStudyIsland(session, idx);
    let x = 0;
    let z = 0;

    if (count > 1) {
      const angle = (idx / count) * Math.PI * 2;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
    }

    entry.group.position.set(x, 0, z);
    entry.baseX = x;
    entry.baseZ = z;
    islandsContainer.add(entry.group);
    islandEntries.set(session.id, entry);
  });

  // If currently locked onto a session that still exists, refresh desired camera coordinates
  if (lockedSessionId && islandEntries.has(lockedSessionId)) {
    focusSessionIsland(lockedSessionId);
  }
}

/**
 * Smoothly locks the camera onto the island matching sessionId.
 */
export function focusSessionIsland(sessionId) {
  const entry = islandEntries.get(sessionId);
  if (!entry) {
    console.warn(`No island found for sessionId: "${sessionId}"`);
    return false;
  }

  lockedSessionId = sessionId;

  // Aim at the book/island top center
  desiredTargetPos.set(entry.baseX, 0.5, entry.baseZ);

  // Position camera slightly out from center along the radial direction so it looks inward cleanly
  const radialLen = Math.hypot(entry.baseX, entry.baseZ);
  const dirX = radialLen > 0.001 ? entry.baseX / radialLen : 0;
  const dirZ = radialLen > 0.001 ? entry.baseZ / radialLen : 1;

  desiredCameraPos.set(
    entry.baseX + dirX * 3.8 + 1.2,
    3.1,
    entry.baseZ + dirZ * 3.8 + 1.6
  );

  return true;
}

/**
 * Smoothly unlocks focus and returns the camera to the full overview.
 */
export function unlockCamera() {
  lockedSessionId = null;
  desiredTargetPos.copy(DEFAULT_TARGET_POS);
  desiredCameraPos.copy(DEFAULT_CAMERA_POS);
}

window.renderSessionIslands = renderSessionIslands;
window.focusSessionIsland = focusSessionIsland;
window.unlockCamera = unlockCamera;

// Resize handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 8. Animation loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  islandEntries.forEach((entry) => {
    entry.group.position.y = Math.sin(elapsed * 1.4 + entry.phase) * 0.14;
    entry.group.rotation.y = Math.sin(elapsed * 0.35 + entry.phase) * 0.08;
    entry.bookGroup.position.y = 0.39 + Math.sin(elapsed * 2.0 + entry.phase) * 0.015;

    for (const shard of entry.shards) {
      shard.position.y =
        shard.userData.baseY + Math.sin(elapsed * 2.1 + shard.userData.phase) * 0.12;
      shard.rotation.y += 0.01;
    }
  });

  // Smoothly interpolate camera target and camera position toward desired state
  const lerpAlpha = 0.055;
  controls.target.lerp(desiredTargetPos, lerpAlpha);
  camera.position.lerp(desiredCameraPos, lerpAlpha);

  controls.update();
  renderer.render(scene, camera);
}

animate();

// Demo sessions so you can test right now
renderSessionIslands([
  { id: 's1', title: 'Circuit Analysis', minutes: 45, completed: true },
  { id: 's2', title: 'C# Lab Prep', minutes: 60, completed: false },
  { id: 's3', title: 'Thermodynamics', minutes: 30, completed: false },
]);