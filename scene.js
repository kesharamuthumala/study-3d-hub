import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('scene-container');

// 1. Scene & atmospheric background + subtle distance fog
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1322);
scene.fog = new THREE.FogExp2(0x0d1322, 0.032);

// 2. Camera
const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(4.6, 3.6, 6.2);

// 3. Renderer with soft shadows & tone mapping
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

// 4. OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.45, 0);
controls.minDistance = 3.0;
controls.maxDistance = 16;

// 5. Lighting setup
const hemiLight = new THREE.HemisphereLight(0x8ab4f8, 0x3b281e, 0.8);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe7c2, 1.85);
sunLight.position.set(6, 11, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 28;
const d = 5;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x5b8cff, 0.7);
rimLight.position.set(-7, 4, -6);
scene.add(rimLight);

// Helper to add organic vertex jitter for stylized low-poly/faceted geometry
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

// 6. Floating Island Group
const islandGroup = new THREE.Group();

// Craggy rocky underside
const rockGeo = jitterGeometry(new THREE.ConeGeometry(2.55, 3.1, 14, 4), 0.14, 2);
const rockMat = new THREE.MeshStandardMaterial({
  color: 0x4a3931,
  roughness: 0.92,
  metalness: 0.05,
  flatShading: true,
});
const rockMesh = new THREE.Mesh(rockGeo, rockMat);
rockMesh.rotation.x = Math.PI;
rockMesh.position.y = -1.55;
rockMesh.castShadow = true;
rockMesh.receiveShadow = true;
islandGroup.add(rockMesh);

// Soil / moss collar
const soilGeo = jitterGeometry(new THREE.CylinderGeometry(2.52, 2.58, 0.28, 16), 0.05, 4);
const soilMat = new THREE.MeshStandardMaterial({
  color: 0x3a4d2c,
  roughness: 0.88,
  flatShading: true,
});
const soilMesh = new THREE.Mesh(soilGeo, soilMat);
soilMesh.position.y = -0.05;
soilMesh.castShadow = true;
soilMesh.receiveShadow = true;
islandGroup.add(soilMesh);

// Lush top grass deck
const grassGeo = jitterGeometry(new THREE.CylinderGeometry(2.55, 2.52, 0.22, 18), 0.04, 7);
const grassMat = new THREE.MeshStandardMaterial({
  color: 0x2f8f5b,
  roughness: 0.8,
  flatShading: true,
});
const grassMesh = new THREE.Mesh(grassGeo, grassMat);
grassMesh.position.y = 0.14;
grassMesh.receiveShadow = true;
islandGroup.add(grassMesh);

// Small accent boulders & bushes around the island edge
const pebbleMat = new THREE.MeshStandardMaterial({
  color: 0x6c6763,
  roughness: 0.85,
  flatShading: true,
});
const bushMat = new THREE.MeshStandardMaterial({
  color: 0x3ea868,
  roughness: 0.75,
  flatShading: true,
});

const propsData = [
  { type: 'bush', pos: [-1.65, 0.34, 0.95], scale: 0.34 },
  { type: 'bush', pos: [-1.4, 0.32, 1.25], scale: 0.24 },
  { type: 'pebble', pos: [1.75, 0.3, -0.85], scale: 0.26 },
  { type: 'pebble', pos: [1.5, 0.28, -1.15], scale: 0.18 },
  { type: 'bush', pos: [1.35, 0.33, 1.3], scale: 0.28 },
];

for (const item of propsData) {
  const geo = jitterGeometry(new THREE.DodecahedronGeometry(item.scale, 1), 0.03, item.scale * 10);
  const mesh = new THREE.Mesh(geo, item.type === 'bush' ? bushMat : pebbleMat);
  mesh.position.set(...item.pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  islandGroup.add(mesh);
}

// Floating rock shards below the main island
const shards = [];
for (let i = 0; i < 6; i++) {
  const angle = (i / 6) * Math.PI * 2;
  const radius = 0.75 + (i % 3) * 0.35;
  const shardGeo = jitterGeometry(
    new THREE.OctahedronGeometry(0.16 + (i % 2) * 0.08, 0),
    0.04,
    i + 10
  );
  const shard = new THREE.Mesh(shardGeo, rockMat);
  shard.position.set(
    Math.cos(angle) * radius,
    -2.6 - (i % 3) * 0.45,
    Math.sin(angle) * radius
  );
  shard.userData.baseY = shard.position.y;
  shard.userData.phase = i * 1.1;
  shard.castShadow = true;
  islandGroup.add(shard);
  shards.push(shard);
}

// 7. Centerpiece Open Book on top of the island
const bookGroup = new THREE.Group();
bookGroup.position.set(0, 0.42, 0);

const leatherMat = new THREE.MeshStandardMaterial({
  color: 0x7a2e22, // rich crimson-brown leather
  roughness: 0.58,
  metalness: 0.08,
});
const goldTrimMat = new THREE.MeshStandardMaterial({
  color: 0xe0b148,
  roughness: 0.35,
  metalness: 0.65,
});
const pageMat = new THREE.MeshStandardMaterial({
  color: 0xf7f1e3,
  roughness: 0.88,
});
const ribbonMat = new THREE.MeshStandardMaterial({
  color: 0xd99b26,
  roughness: 0.6,
});

// Spine along the center (Z axis)
const spineMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.12, 12), leatherMat);
spineMesh.rotation.x = Math.PI / 2;
spineMesh.position.set(0, -0.02, 0);
spineMesh.castShadow = true;
bookGroup.add(spineMesh);

// Left cover + left pages (tilted slightly upward for an open book curve)
const leftPivot = new THREE.Group();
leftPivot.position.set(-0.04, 0, 0);
leftPivot.rotation.z = 0.14;

const leftCover = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 1.14), leatherMat);
leftCover.position.set(-0.43, -0.02, 0);
leftCover.castShadow = true;
leftCover.receiveShadow = true;
leftPivot.add(leftCover);

// Subtle gold corner accent on left cover
const leftCorner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.046, 0.14), goldTrimMat);
leftCorner.position.set(-0.79, -0.02, 0.5);
leftPivot.add(leftCorner);

const leftPages = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.11, 1.04), pageMat);
leftPages.position.set(-0.4, 0.045, 0);
leftPages.castShadow = true;
leftPages.receiveShadow = true;
leftPivot.add(leftPages);

bookGroup.add(leftPivot);

// Right cover + right pages (mirrored tilt)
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

// Bookmark ribbon draped across the right page edge
const ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.015, 1.18), ribbonMat);
ribbonMesh.position.set(0.26, 0.105, 0.04);
ribbonMesh.rotation.z = -0.14;
ribbonMesh.castShadow = true;
bookGroup.add(ribbonMesh);

// Soft warm glow above the book to give a cozy "study focus" highlight
const bookGlow = new THREE.PointLight(0xffd27d, 0.9, 3.5, 1.8);
bookGlow.position.set(0, 0.75, 0);
bookGroup.add(bookGlow);

islandGroup.add(bookGroup);
scene.add(islandGroup);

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
  islandGroup.position.y = Math.sin(elapsed * 1.4) * 0.14;
  islandGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.08;

  // Book gently floats just above the grass with a subtle breathing motion
  bookGroup.position.y = 0.44 + Math.sin(elapsed * 2.0) * 0.05;

  for (const shard of shards) {
    shard.position.y =
      shard.userData.baseY + Math.sin(elapsed * 2.1 + shard.userData.phase) * 0.12;
    shard.rotation.y += 0.01;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();