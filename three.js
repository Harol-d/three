import * as THREE from 'three';
import { OrbitControls, GLTFLoader } from 'three/examples/jsm/Addons.js';
import {
  FLOORS,
  TYPOLOGIES,
  findFloorByY,
  getUnitPrice,
  renderBlueprintSVG
} from './src/floorsData.js';
import { buildFloorInterior, disposeInteriorGroup } from './src/interior3d.js';

// ============================================================================
// 1. STATE & CONFIGURATION
// ============================================================================
const BUILDING_ROT_Y = Math.atan2(8.4, 13.8) + Math.PI;
const isMobileDevice = window.matchMedia('(max-width: 760px)').matches;

const state = {
  floorIndex: 3, // Default: Piso 3
  unitId: 'aptoA',
  cutawayActive: false,
  lightingMode: 'day', // 'day' | 'sunset' | 'night'
  lightingSettled: true,
  freeExplore: false,
  cameraPreset: 'exterior', // 'exterior' | 'interior' | 'balcony' | 'garden'
  activeSection: 'hero',
  userInteracting: false,
  manualOverrideUntil: 0,
  targetCutY: 48,
  currentCutY: 48
};

const LIGHTING_PRESETS = {
  day: {
    sky: 0xdbe8f4,
    fog: 0xdbe8f4,
    fogDensity: 0.0052,
    ambientColor: 0xf4f7fb,
    ambientIntensity: 0.72,
    hemiSky: 0xe6f1ff,
    hemiGround: 0x566a45,
    hemiIntensity: 0.75,
    sunColor: 0xfff5e4,
    sunIntensity: 2.35,
    sunPos: new THREE.Vector3(58, 72, 46),
    glassEmissive: 0x102030,
    glassEmissiveIntensity: 0.1,
    bollardIntensity: 0.35,
    exposure: 1.05
  },
  sunset: {
    sky: 0xe8b58b,
    fog: 0xdfaa84,
    fogDensity: 0.0044,
    ambientColor: 0xffd7ba,
    ambientIntensity: 0.58,
    hemiSky: 0xffb382,
    hemiGround: 0x453b2c,
    hemiIntensity: 0.65,
    sunColor: 0xff9248,
    sunIntensity: 2.8,
    sunPos: new THREE.Vector3(-72, 24, 52),
    glassEmissive: 0xffb66b,
    glassEmissiveIntensity: 0.45,
    bollardIntensity: 1.8,
    exposure: 1.1
  },
  night: {
    sky: 0x0d1524,
    fog: 0x0f192b,
    fogDensity: 0.0052,
    ambientColor: 0x6c86b0,
    ambientIntensity: 0.45,
    hemiSky: 0x263b5e,
    hemiGround: 0x161d17,
    hemiIntensity: 0.5,
    sunColor: 0x9bbcff,
    sunIntensity: 0.95,
    sunPos: new THREE.Vector3(-42, 65, -36),
    glassEmissive: 0xffca7a,
    glassEmissiveIntensity: 1.25,
    bollardIntensity: 3.4,
    exposure: 1.12
  }
};

// ============================================================================
// 2. SCENE, CAMERA, RENDERER & CLIPPING PLANE
// ============================================================================
const container = document.getElementById('webgl-container') || document.body;
const scene = new THREE.Scene();
scene.background = new THREE.Color(LIGHTING_PRESETS.day.sky);
scene.fog = new THREE.FogExp2(LIGHTING_PRESETS.day.fog, LIGHTING_PRESETS.day.fogDensity);

const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.2,
  500
);
camera.position.set(48, 28, 68);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobileDevice ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = LIGHTING_PRESETS.day.exposure;
renderer.localClippingEnabled = true;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minDistance = 12;
controls.maxDistance = 155;
controls.target.set(0, 15, 2);
controls.enabled = true;
// Keep page wheel-scroll uninterrupted in landing mode; enable zoom/pan in Modo Libre 3D
controls.enableZoom = false;
controls.enablePan = false;

// Horizontal clipping plane (cuts away geometry above currentCutY)
const sectionClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 48);

// ============================================================================
// 3. LIGHTING RIG
// ============================================================================
const ambientLight = new THREE.AmbientLight(0xf4f7fb, 0.72);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0xe6f1ff, 0x566a45, 0.75);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.35);
sunLight.position.set(58, 72, 46);
sunLight.castShadow = true;
const shadowRes = isMobileDevice ? 1024 : 2048;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 220;
const dShadow = 72;
sunLight.shadow.camera.left = -dShadow;
sunLight.shadow.camera.right = dShadow;
sunLight.shadow.camera.top = dShadow;
sunLight.shadow.camera.bottom = -dShadow;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// ============================================================================
// 4. PROCEDURAL TEXTURES (GRASS, PAVERS, ASPHALT)
// ============================================================================
function createGrassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4c7238';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural lawn mowing bands
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(110, 150, 74, 0.14)' : 'rgba(44, 72, 32, 0.14)';
    ctx.fillRect(i * 64, 0, 64, 512);
  }

  // Organic micro-variation
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random();
    ctx.fillStyle =
      shade < 0.35
        ? 'rgba(84, 126, 56, 0.36)'
        : shade < 0.7
          ? 'rgba(54, 86, 38, 0.35)'
          : 'rgba(128, 166, 82, 0.25)';
    ctx.fillRect(x, y, 2, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(26, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPaverTexture(repeatX = 10, repeatY = 10) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#b9b0a2';
  ctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 16;
  const w = 512 / cols;
  const h = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const tone = 196 + Math.floor((Math.random() - 0.5) * 24);
      const warm = Math.floor(tone * 0.96);
      const cool = Math.floor(tone * 0.89);
      ctx.fillStyle = `rgb(${tone}, ${warm}, ${cool})`;
      ctx.fillRect(c * w + offset + 2, r * h + 2, w - 4, h - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#25282e';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const v = 28 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 5. PASTO, CAMINOS Y URBANISMO (GRASS, WALKWAYS, WATER, TREES, STREET)
// ============================================================================
const landscapeGroup = new THREE.Group();
scene.add(landscapeGroup);

const grassTex = createGrassTexture();
grassTex.repeat.set(58, 58);
const groundMat = new THREE.MeshStandardMaterial({
  map: grassTex,
  roughness: 0.94,
  metalness: 0.0
});
const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(720, 720), groundMat);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.receiveShadow = true;
landscapeGroup.add(groundMesh);

// Shared architectural stone/basalt materials
const plazaMat = new THREE.MeshStandardMaterial({
  map: createPaverTexture(8, 22),
  roughness: 0.78,
  metalness: 0.04
});
const walkMat = new THREE.MeshStandardMaterial({
  map: createPaverTexture(1, 1),
  roughness: 0.74,
  metalness: 0.04
});
const curbMat = new THREE.MeshStandardMaterial({
  color: 0x35373b,
  roughness: 0.72,
  metalness: 0.08
});

// Building base perimeter apron (X: [-12.2, 12.2], Z: [-34.5, 34.5])
const plazaMesh = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.14, 69), plazaMat);
plazaMesh.position.set(0, 0.07, 0);
plazaMesh.receiveShadow = true;
landscapeGroup.add(plazaMesh);

const plazaCurb = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.11, 69.6), curbMat);
plazaCurb.position.set(0, 0.055, 0);
plazaCurb.receiveShadow = true;
landscapeGroup.add(plazaCurb);

// Grand Entrance Promenade (+Z toward front street)
const mainPromenade = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 16.5), plazaMat);
mainPromenade.position.set(0, 0.07, 42.2);
mainPromenade.receiveShadow = true;
landscapeGroup.add(mainPromenade);

const promenadeCurb = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.11, 16.5), curbMat);
promenadeCurb.position.set(0, 0.055, 42.2);
promenadeCurb.receiveShadow = true;
landscapeGroup.add(promenadeCurb);

// Helper: evaluates curved East/West garden paths for both mesh placement & grass exclusion
function pathWestX(z) {
  return -23.0 - Math.sin(z * 0.08) * 5.2;
}
function pathEastX(z) {
  return 23.0 + Math.cos(z * 0.075) * 5.4;
}

function createCurvedPath(fnX, zStart, zEnd, width = 3.2) {
  const steps = 64;
  const halfW = width * 0.5;
  const curbHalfW = halfW + 0.24;

  function buildRibbon(hw, topY, mat, uvScale = 0.25) {
    const pos = [];
    const uvs = [];
    const idx = [];
    let distAcc = 0;
    let prevX = fnX(zStart);
    let prevZ = zStart;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = THREE.MathUtils.lerp(zStart, zEnd, t);
      const x = fnX(z);

      const dz = 0.25;
      const dx = fnX(z + dz) - fnX(z - dz);
      const tangentLen = Math.hypot(dx, 2 * dz);
      // Horizontal perpendicular normal in XZ plane
      const nx = (2 * dz) / tangentLen;
      const nz = -dx / tangentLen;

      if (i > 0) distAcc += Math.hypot(x - prevX, z - prevZ);
      prevX = x;
      prevZ = z;

      pos.push(x - nx * hw, topY, z - nz * hw);
      pos.push(x + nx * hw, topY, z + nz * hw);
      uvs.push(0, distAcc * uvScale, 1, distAcc * uvScale);

      if (i < steps) {
        const b = i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    landscapeGroup.add(mesh);
  }

  // Basalt border underneath and stone paver surface on top
  buildRibbon(curbHalfW, 0.05, curbMat, 0.2);
  buildRibbon(halfW, 0.085, walkMat, 0.16);
}

createCurvedPath(pathWestX, -36, 44, 3.2);
createCurvedPath(pathEastX, -36, 44, 3.2);

// Connecting cross-paths from building plaza to East & West garden trails
for (const zCross of [-18, 18]) {
  const wx = pathWestX(zCross);
  const leftX = (wx - 12.2) * 0.5;
  const leftW = Math.abs(wx - -12.2) + 1.4;
  const connL = new THREE.Mesh(new THREE.BoxGeometry(leftW, 0.11, 2.8), walkMat);
  connL.position.set(leftX, 0.055, zCross);
  connL.receiveShadow = true;
  landscapeGroup.add(connL);

  const ex = pathEastX(zCross);
  const rightX = (ex + 12.2) * 0.5;
  const rightW = Math.abs(ex - 12.2) + 1.4;
  const connR = new THREE.Mesh(new THREE.BoxGeometry(rightW, 0.11, 2.8), walkMat);
  connR.position.set(rightX, 0.055, zCross);
  connR.receiveShadow = true;
  landscapeGroup.add(connR);
}

// Front Sidewalk & Boulevard Avenue (Z = +49 .. +62)
const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(180, 0.16, 4.5), plazaMat);
sidewalk.position.set(0, 0.08, 49.5);
sidewalk.receiveShadow = true;
landscapeGroup.add(sidewalk);

const roadMat = new THREE.MeshStandardMaterial({
  map: createAsphaltTexture(),
  roughness: 0.88,
  metalness: 0.05
});
const road = new THREE.Mesh(new THREE.BoxGeometry(180, 0.04, 11.5), roadMat);
road.position.set(0, 0.02, 57.5);
road.receiveShadow = true;
landscapeGroup.add(road);

// Pedestrian Crosswalk stripes aligned with Grand Promenade
const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.7 });
for (let sx = -4.5; sx <= 4.5; sx += 1.5) {
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 4.2), stripeMat);
  stripe.position.set(sx, 0.03, 55.2);
  stripe.receiveShadow = true;
  landscapeGroup.add(stripe);
}

// West Lawn: Reflecting Mirror Pool (Espejo de Agua) with stepping stones
const poolFrame = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.24, 18.8), curbMat);
poolFrame.position.set(-34.5, 0.12, 2);
poolFrame.receiveShadow = true;
landscapeGroup.add(poolFrame);

const waterMat = new THREE.MeshPhysicalMaterial({
  color: 0x2f6c78,
  roughness: 0.08,
  metalness: 0.1,
  transmission: 0.35,
  reflectivity: 0.9,
  clearcoat: 1.0
});
const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 17.6), waterMat);
waterMesh.rotation.x = -Math.PI / 2;
waterMesh.position.set(-34.5, 0.21, 2);
landscapeGroup.add(waterMesh);

for (let sz = -4; sz <= 8; sz += 3) {
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 1.4), plazaMat);
  pad.position.set(-34.5, 0.13, sz);
  pad.receiveShadow = true;
  landscapeGroup.add(pad);
}

// East Lawn: Architectural Timber Pergola & Lounge Pad
const deckMat = new THREE.MeshStandardMaterial({ color: 0x8d6746, roughness: 0.72 });
const pergolaPad = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.18, 12.2), deckMat);
pergolaPad.position.set(34.5, 0.09, 2);
pergolaPad.receiveShadow = true;
landscapeGroup.add(pergolaPad);

for (const px of [30.0, 39.0]) {
  for (const pz of [-3.5, 7.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), curbMat);
    col.position.set(px, 1.8, pz);
    col.castShadow = true;
    landscapeGroup.add(col);
  }
}
for (let bz = -3.5; bz <= 7.5; bz += 1.1) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.16, 0.18), deckMat);
  beam.position.set(34.5, 3.65, bz);
  beam.castShadow = true;
  landscapeGroup.add(beam);
}

// Stylized Architectural Trees & Planters
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.9 });
const leafMatA = new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.85 });
const leafMatB = new THREE.MeshStandardMaterial({ color: 0x5f8c45, roughness: 0.82 });

function addTree(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.8 * scale, 7), trunkMat);
  trunk.position.y = 1.4 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.85 * scale, 1), leafMatA);
  crown1.position.set(0, 3.7 * scale, 0);
  crown1.scale.set(1.05, 0.85, 1.05);
  crown1.castShadow = true;
  crown1.receiveShadow = true;

  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35 * scale, 1), leafMatB);
  crown2.position.set(0.8 * scale, 4.4 * scale, -0.4 * scale);
  crown2.castShadow = true;

  const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 * scale, 1), leafMatA);
  crown3.position.set(-0.8 * scale, 4.1 * scale, 0.5 * scale);
  crown3.castShadow = true;

  g.add(crown1, crown2, crown3);
  landscapeGroup.add(g);
}

const treeCoords = [
  [-15, 38, 1.1],
  [15, 38, 1.1],
  [-17, 25, 1.2],
  [17, 25, 1.15],
  [-18, -8, 1.25],
  [18, -8, 1.2],
  [-17, -28, 1.1],
  [17, -28, 1.15],
  [-30, 26, 1.3],
  [30, 26, 1.25],
  [-42, -16, 1.35],
  [42, -16, 1.3],
  [-38, 36, 1.15],
  [38, 36, 1.2],
  [-46, 12, 1.3],
  [46, 12, 1.25],
  [-28, -36, 1.25],
  [28, -36, 1.25],
  [0, -41, 1.3],
  [-12, -41, 1.15],
  [12, -41, 1.15]
];
treeCoords.forEach(([tx, tz, ts]) => addTree(tx, tz, ts));

// Manicured hedges flanking the main entrance promenade
const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3b612c, roughness: 0.9 });
for (const hx of [-6.8, 6.8]) {
  const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 13.5), hedgeMat);
  hedge.position.set(hx, 0.36, 41.5);
  hedge.castShadow = true;
  hedge.receiveShadow = true;
  landscapeGroup.add(hedge);
}

// Architectural Garden Bollard Lights
const bollardGlowMat = new THREE.MeshStandardMaterial({
  color: 0xffdfb3,
  emissive: 0xffb357,
  emissiveIntensity: 0.35,
  roughness: 0.3
});
const bollardGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.82, 8);
const bollardCapGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.16, 8);

for (let bz = 34; bz <= 46; bz += 4) {
  for (const bx of [-5.8, 5.8]) {
    const post = new THREE.Mesh(bollardGeo, curbMat);
    post.position.set(bx, 0.41, bz);
    post.castShadow = true;
    const cap = new THREE.Mesh(bollardCapGeo, bollardGlowMat);
    cap.position.set(bx, 0.86, bz);
    landscapeGroup.add(post, cap);
  }
}
for (let bz = -28; bz <= 32; bz += 12) {
  for (const fnX of [pathWestX, pathEastX]) {
    const px = fnX(bz) + 1.85;
    const post = new THREE.Mesh(bollardGeo, curbMat);
    post.position.set(px, 0.41, bz);
    const cap = new THREE.Mesh(bollardCapGeo, bollardGlowMat);
    cap.position.set(px, 0.86, bz);
    landscapeGroup.add(post, cap);
  }
}

// 3D Instanced Grass Blades with GPU Wind Sway
const grassUniforms = { uTime: { value: 0 } };

function isWalkableOrBuilding(x, z) {
  if (Math.abs(x) < 13.0 && Math.abs(z) < 35.4) return true; // Building + plaza
  if (Math.abs(x) < 7.8 && z >= 33 && z <= 50) return true; // Main promenade & hedges
  if (z >= 46.8) return true; // Sidewalk & road
  if (Math.abs(x - pathWestX(z)) < 2.25 && z > -37 && z < 45) return true; // West path
  if (Math.abs(x - pathEastX(z)) < 2.25 && z > -37 && z < 45) return true; // East path
  if (x > -40.5 && x < -28.5 && z > -8 && z < 12) return true; // Mirror pool
  if (x > 29 && x < 40 && z > -4.5 && z < 8.5) return true; // Pergola deck
  if ((Math.abs(z - 18) < 1.9 || Math.abs(z + 18) < 1.9) && Math.abs(x) < 28) return true;
  return false;
}

function createInstancedGrass(count = 14000) {
  // 3-blade grass tuft geometry
  const positions = [];
  const colors = [];
  const angles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

  for (const a of angles) {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const w = 0.08;
    const h = 0.42;
    const lean = 0.09;
    // Triangle blade
    positions.push(
      -w * ca, 0, -w * sa,
      w * ca, 0, w * sa,
      lean * ca, h, lean * sa
    );
    colors.push(
      0.16, 0.30, 0.11,
      0.16, 0.30, 0.11,
      0.42, 0.62, 0.24
    );
  }

  const bladeGeo = new THREE.BufferGeometry();
  bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bladeGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  bladeGeo.computeVertexNormals();

  const bladeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    side: THREE.DoubleSide
  });

  bladeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         float sway = sin(uTime * 1.65 + instPos.x * 0.28 + instPos.z * 0.22) * 0.14;
         transformed.x += sway * (position.y * 2.2);
         transformed.z += cos(uTime * 1.2 + instPos.z * 0.3) * 0.06 * (position.y * 2.2);`
      );
  };

  const inst = new THREE.InstancedMesh(bladeGeo, bladeMat, count);
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let placed = 0;
  let attempts = 0;

  while (placed < count && attempts < count * 5) {
    attempts++;
    const x = (Math.random() - 0.5) * 140;
    const z = -66 + Math.random() * 114;
    if (isWalkableOrBuilding(x, z)) continue;

    dummy.position.set(x, 0, z);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    const sc = 0.7 + Math.random() * 0.85;
    dummy.scale.set(sc, sc * (0.85 + Math.random() * 0.5), sc);
    dummy.updateMatrix();
    inst.setMatrixAt(placed++, dummy.matrix);
  }

  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  landscapeGroup.add(inst);
}

createInstancedGrass(isMobileDevice ? 7500 : 14000);

// ============================================================================
// 6. BUILDING MODEL, FLOOR HIGHLIGHT RING & PROCEDURAL 3D INTERIOR
// ============================================================================
const buildingGroup = new THREE.Group();
scene.add(buildingGroup);

const glassMaterials = [];
let buildingMeshes = [];
let activeInteriorGroup = null;
let activeRoomAnchors = [];

// Architectural Floor Highlight Ring
const floorRingGroup = new THREE.Group();
const ringMat = new THREE.MeshBasicMaterial({
  color: 0xe3b27c,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide,
  depthWrite: false
});
const ringBoxGeo = new THREE.BoxGeometry(19.2, 2.8, 62.6);
const ringFill = new THREE.Mesh(ringBoxGeo, ringMat);
const ringEdges = new THREE.LineSegments(
  new THREE.EdgesGeometry(ringBoxGeo),
  new THREE.LineBasicMaterial({ color: 0xf6cfa2, transparent: true, opacity: 0.92 })
);
floorRingGroup.add(ringFill, ringEdges);
scene.add(floorRingGroup);

function updateFloorHighlight(floor) {
  const h = Math.max(2.6, floor.topY - floor.baseY);
  const scaleY = h / 2.8;
  floorRingGroup.scale.y = scaleY;
  floorRingGroup.userData.targetY = floor.baseY + h / 2;
}

function rebuildInterior3D() {
  if (activeInteriorGroup) {
    buildingGroup.remove(activeInteriorGroup);
    disposeInteriorGroup(activeInteriorGroup);
    activeInteriorGroup = null;
  }
  activeRoomAnchors = [];
  rebuildLabelPins();

  if (!state.cutawayActive) {
    return;
  }

  const floor = FLOORS[state.floorIndex];
  const { group, anchors } = buildFloorInterior(floor, state.unitId);
  group.position.y = floor.baseY + 0.08;
  buildingGroup.add(group);
  activeInteriorGroup = group;
  activeRoomAnchors = anchors;
  rebuildLabelPins();
}

const loader = new GLTFLoader();
loader.load(
  'assets/x/scene.gltf',
  (gltf) => {
    const model = gltf.scene;
    model.rotation.y = BUILDING_ROT_Y;

    model.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      buildingMeshes.push(child);

      const mat = child.material;
      if (mat) {
        mat.clippingPlanes = [sectionClipPlane];
        mat.clipShadows = true;

        const name = (mat.name || '').toLowerCase();
        if (name.includes('glass')) {
          mat.roughness = 0.14;
          mat.metalness = 0.22;
          mat.emissive = new THREE.Color(0x102030);
          mat.emissiveIntensity = 0.1;
          glassMaterials.push(mat);
        }
      }
    });

    buildingGroup.add(model);
    const loaderEl = document.getElementById('loader-overlay');
    if (loaderEl) loaderEl.classList.add('hidden');
  },
  undefined,
  (err) => {
    console.error('Error cargando scene.gltf:', err);
  }
);

// ============================================================================
// 7. FLOOR SELECTION, RAYCASTING & CAMERA CHOREOGRAPHY
// ============================================================================
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = null;

function selectFloor(index, unitOverride = null) {
  state.floorIndex = THREE.MathUtils.clamp(index, 0, FLOORS.length - 1);
  const floor = FLOORS[state.floorIndex];

  if (unitOverride && floor.units.includes(unitOverride)) {
    state.unitId = unitOverride;
  } else if (!floor.units.includes(state.unitId)) {
    state.unitId = floor.units[0];
  }

  state.targetCutY = state.cutawayActive ? floor.topY - 0.12 : 48;
  updateFloorHighlight(floor);
  rebuildInterior3D();
  syncUI();
}

function setCutaway(active) {
  state.cutawayActive = active;
  const floor = FLOORS[state.floorIndex];
  state.targetCutY = active ? floor.topY - 0.12 : 48;

  if (active && state.cameraPreset === 'exterior') {
    state.cameraPreset = 'interior';
  } else if (!active && state.cameraPreset === 'interior') {
    state.cameraPreset = 'exterior';
  }

  floorRingGroup.visible = !active;
  rebuildInterior3D();
  syncUI();
}

function setLightingMode(mode) {
  if (!LIGHTING_PRESETS[mode]) return;
  state.lightingMode = mode;
  state.lightingSettled = false;
  syncUI();
}

function setFreeExplore(enabled) {
  state.freeExplore = enabled;
  controls.enableZoom = enabled;
  controls.enablePan = enabled;
  document.body.classList.toggle('free-explore', enabled);
  if (enabled) {
    state.manualOverrideUntil = 0;
  }
  syncUI();
}

// Compute target camera position & look-at target based on active section / floor / preset
const desiredCamPos = new THREE.Vector3(48, 28, 68);
const desiredTarget = new THREE.Vector3(0, 15, 2);

function updateCameraTargetGoal(time) {
  const floor = FLOORS[state.floorIndex];
  const floorMidY = (floor.baseY + floor.topY) * 0.5;
  // Slightly wider framing on portrait mobile screens so the tower isn't clipped laterally
  const isPortrait = window.innerWidth < window.innerHeight;
  const distScale = isPortrait ? 1.24 : 1.0;

  if (state.freeExplore) {
    return;
  }

  // In #pisos section OR when cutaway is active, frame the selected floor
  if (state.activeSection === 'pisos' || state.cutawayActive) {
    if (state.cameraPreset === 'interior' || state.cutawayActive) {
      desiredTarget.set(0, floor.baseY + 1.4, 4);
      desiredCamPos.set(34 * distScale, floor.baseY + 30 * distScale, 38 * distScale);
      return;
    }
    if (state.cameraPreset === 'balcony') {
      desiredTarget.set(-5, floorMidY, 8);
      desiredCamPos.set(-28 * distScale, floorMidY + 3.2, 26 * distScale);
      return;
    }
    if (state.cameraPreset === 'garden') {
      desiredTarget.set(0, 4.5, 16);
      desiredCamPos.set(-34 * distScale, 6.2, 46 * distScale);
      return;
    }
    desiredTarget.set(0, floorMidY, 2);
    desiredCamPos.set(44 * distScale, Math.max(9, floorMidY + 7), 48 * distScale);
    return;
  }

  switch (state.activeSection) {
    case 'hero': {
      const drift = Math.sin(time * 0.22) * 3.5;
      desiredTarget.set(0, 16, 2);
      desiredCamPos.set((46 + drift) * distScale, 26, 66 * distScale);
      break;
    }
    case 'entorno': {
      desiredTarget.set(0, 5.5, 18);
      desiredCamPos.set(-34 * distScale, 8.2, 46 * distScale);
      break;
    }
    case 'acabados': {
      desiredTarget.set(0, 18, 0);
      desiredCamPos.set(34 * distScale, 21, -34 * distScale);
      break;
    }
    case 'contacto': {
      const angle = time * 0.14;
      desiredTarget.set(0, 15, 0);
      desiredCamPos.set(Math.cos(angle) * 62 * distScale, 24, Math.sin(angle) * 62 * distScale);
      break;
    }
    default:
      desiredTarget.set(0, 15, 2);
      desiredCamPos.set(48 * distScale, 28, 68 * distScale);
  }
}

// Canvas interactions: Orbit + Raycasting floor selection
renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  state.userInteracting = true;
  state.manualOverrideUntil = performance.now() + 7000;
});

window.addEventListener('pointerup', (e) => {
  state.userInteracting = false;
  if (!pointerDownPos) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  pointerDownPos = null;

  // Click (minimal drag) on 3D building picks that floor
  if (dist < 6 && e.target === renderer.domElement && buildingMeshes.length > 0) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(buildingMeshes, false);
    const validHit = hits.find((h) => h.point.y <= state.currentCutY + 0.2);
    if (validHit) {
      const picked = findFloorByY(validHit.point.y);
      const idx = FLOORS.findIndex((f) => f.id === picked.id);
      if (idx !== -1) {
        selectFloor(idx);
      }
    }
  }
});

// ============================================================================
// 8. ROOM LABELS PROJECTION (REUSED DOM NODES) & SCROLL OBSERVER
// ============================================================================
const labelsLayer = document.getElementById('labels-layer');
let labelNodes = [];
const labelProjVec = new THREE.Vector3();

function rebuildLabelPins() {
  if (!labelsLayer) return;
  labelsLayer.innerHTML = '';
  labelNodes = [];
  if (!state.cutawayActive || activeRoomAnchors.length === 0) return;

  for (const anchor of activeRoomAnchors) {
    const el = document.createElement('div');
    el.className = 'room-pin';
    el.textContent = anchor.label;
    labelsLayer.appendChild(el);
    labelNodes.push({ el, anchor, lastX: -9999, lastY: -9999, visible: true });
  }
}

function renderRoomLabels() {
  if (!labelsLayer || labelNodes.length === 0) return;
  const floor = FLOORS[state.floorIndex];
  const w = window.innerWidth;
  const h = window.innerHeight;

  for (const item of labelNodes) {
    labelProjVec.set(item.anchor.pos.x, floor.baseY + item.anchor.pos.y, item.anchor.pos.z);
    labelProjVec.project(camera);

    const x = (labelProjVec.x * 0.5 + 0.5) * w;
    const y = (-labelProjVec.y * 0.5 + 0.5) * h;
    const inBounds = labelProjVec.z <= 1 && x >= 36 && x <= w - 36 && y >= 50 && y <= h - 50;

    if (!inBounds) {
      if (item.visible) {
        item.el.style.display = 'none';
        item.visible = false;
      }
      continue;
    }

    if (!item.visible) {
      item.el.style.display = 'block';
      item.visible = true;
    }

    if (Math.abs(x - item.lastX) > 0.25 || Math.abs(y - item.lastY) > 0.25) {
      item.lastX = x;
      item.lastY = y;
      item.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
}

// IntersectionObserver tracks which editorial landing section is in view
const sectionEls = document.querySelectorAll('section[data-scene]');
if (sectionEls.length > 0) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          state.activeSection = entry.target.dataset.scene;
          document.querySelectorAll('.nav-links a').forEach((a) => {
            a.classList.toggle('active', a.getAttribute('href') === `#${state.activeSection}`);
          });
        }
      }
    },
    { threshold: 0.45 }
  );
  sectionEls.forEach((el) => observer.observe(el));
}

// ============================================================================
// 9. DOM UI BINDINGS & SYNCHRONIZATION
// ============================================================================
function syncUI() {
  const floor = FLOORS[state.floorIndex];
  const unit = TYPOLOGIES[state.unitId] || TYPOLOGIES[floor.units[0]];

  // Render vertical floor selector list (top-down from Penthouse to PB)
  const floorListEl = document.getElementById('floor-list');
  if (floorListEl) {
    floorListEl.innerHTML = [...FLOORS]
      .reverse()
      .map((f) => {
        const idx = FLOORS.indexOf(f);
        const active = idx === state.floorIndex ? 'active' : '';
        return `
          <button type="button" class="floor-btn ${active}" data-floor-idx="${idx}">
            <span class="floor-badge">${f.label}</span>
            <span class="floor-meta">
              <strong>${f.label === 'PB' ? 'Lobby PB' : f.label === 'PH' ? 'Penthouse' : `Piso ${f.level}`}</strong>
              <small>${f.status}</small>
            </span>
          </button>
        `;
      })
      .join('');

    // Keep selected pill centered horizontally in mobile strip without affecting page scroll
    if (window.innerWidth <= 760) {
      const activeBtn = floorListEl.querySelector('.floor-btn.active');
      if (activeBtn) {
        const targetLeft =
          activeBtn.offsetLeft - floorListEl.clientWidth * 0.5 + activeBtn.offsetWidth * 0.5;
        floorListEl.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }
  }

  // Typology tabs for the selected floor
  const unitTabsEl = document.getElementById('unit-tabs');
  if (unitTabsEl) {
    unitTabsEl.innerHTML = floor.units
      .map((uid) => {
        const u = TYPOLOGIES[uid];
        const active = uid === unit.id ? 'active' : '';
        return `<button type="button" class="unit-tab ${active}" data-unit-id="${uid}">${u.shortName}</button>`;
      })
      .join('');
  }

  // Selected floor & apartment details
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText('selected-floor-title', floor.title);
  setText('selected-floor-subtitle', floor.subtitle);
  setText('selected-floor-height', floor.heightLabel);
  setText('selected-unit-name', unit.name);
  setText('selected-unit-desc', unit.description);
  setText('selected-unit-area', `${unit.area} m²`);
  setText('selected-unit-terrace', `${unit.terrace} m²`);
  setText('selected-unit-rooms', unit.bedrooms > 0 ? `${unit.bedrooms} Hab · ${unit.bathrooms} Baños` : 'Lobby & Lounge');
  setText('selected-unit-orient', unit.orientation);
  setText('selected-unit-price', getUnitPrice(floor, unit.id));

  const blueprintEl = document.getElementById('blueprint-container');
  if (blueprintEl) {
    blueprintEl.innerHTML = renderBlueprintSVG(floor, unit.id);
  }

  // Cutaway toggles (both in Floor Explorer and Free 3D HUD)
  document.querySelectorAll('[data-action="toggle-cutaway"]').forEach((btn) => {
    btn.classList.toggle('active', state.cutawayActive);
    btn.textContent = state.cutawayActive ? 'Cerrar Corte 3D' : 'Corte 3D · Ver Interior';
  });

  // Free explore toggle buttons
  const freeBtn = document.getElementById('btn-free-explore');
  if (freeBtn) {
    freeBtn.textContent = state.freeExplore ? 'Volver a la Landing' : 'Modo Libre 3D';
    freeBtn.classList.toggle('active', state.freeExplore);
  }

  // HUD floor label
  setText('hud-floor-pill', `${floor.label} · ${unit.code}`);

  // Lighting preset buttons
  document.querySelectorAll('[data-lighting]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lighting === state.lightingMode);
  });

  // Camera preset buttons
  document.querySelectorAll('[data-cam-preset]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.camPreset === state.cameraPreset);
  });

  // Pre-fill quote form interest field
  const quoteInterest = document.getElementById('quote-unit');
  if (quoteInterest) {
    quoteInterest.value = `${floor.title} — ${unit.shortName} (${getUnitPrice(floor, unit.id)})`;
  }
}

// Event delegation for UI controls
document.addEventListener('click', (e) => {
  const floorBtn = e.target.closest('[data-floor-idx]');
  if (floorBtn) {
    state.manualOverrideUntil = 0;
    selectFloor(Number(floorBtn.dataset.floorIdx));
    return;
  }

  const unitBtn = e.target.closest('[data-unit-id]');
  if (unitBtn) {
    state.unitId = unitBtn.dataset.unitId;
    rebuildInterior3D();
    syncUI();
    return;
  }

  const cutBtn = e.target.closest('[data-action="toggle-cutaway"]');
  if (cutBtn) {
    state.manualOverrideUntil = 0;
    setCutaway(!state.cutawayActive);
    return;
  }

  const lightBtn = e.target.closest('[data-lighting]');
  if (lightBtn) {
    setLightingMode(lightBtn.dataset.lighting);
    return;
  }

  const camBtn = e.target.closest('[data-cam-preset]');
  if (camBtn) {
    state.cameraPreset = camBtn.dataset.camPreset;
    state.manualOverrideUntil = 0;
    if (state.cameraPreset === 'interior' && !state.cutawayActive) {
      setCutaway(true);
    } else if (state.cameraPreset === 'garden') {
      desiredTarget.set(0, 4.5, 18);
      desiredCamPos.set(-34, 7.5, 45);
      if (state.freeExplore) {
        camera.position.copy(desiredCamPos);
        controls.target.copy(desiredTarget);
      }
    }
    syncUI();
    return;
  }

  if (e.target.closest('#btn-free-explore') || e.target.closest('#hero-free-btn')) {
    setFreeExplore(!state.freeExplore);
  }
});

// Quote form submission feedback
const quoteForm = document.getElementById('quote-form');
if (quoteForm) {
  quoteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const feedback = document.getElementById('quote-feedback');
    if (feedback) {
      feedback.textContent = 'Solicitud registrada. Un asesor de la constructora se comunicará contigo pronto.';
      feedback.classList.add('visible');
    }
  });
}

// ============================================================================
// 10. ANIMATION LOOP & RESIZE
// ============================================================================
const clock = new THREE.Clock();
const tmpColor = new THREE.Color();

function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  grassUniforms.uTime.value = elapsed;

  // Smoothly interpolate lighting & atmosphere only while transitioning
  if (!state.lightingSettled) {
    const preset = LIGHTING_PRESETS[state.lightingMode];
    const lerpLight = 1 - Math.exp(-3.8 * delta);

    scene.background.lerp(tmpColor.setHex(preset.sky), lerpLight);
    scene.fog.color.lerp(tmpColor.setHex(preset.fog), lerpLight);
    scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, preset.fogDensity, lerpLight);

    ambientLight.color.lerp(tmpColor.setHex(preset.ambientColor), lerpLight);
    ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, preset.ambientIntensity, lerpLight);
    hemiLight.color.lerp(tmpColor.setHex(preset.hemiSky), lerpLight);
    hemiLight.groundColor.lerp(tmpColor.setHex(preset.hemiGround), lerpLight);
    hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, preset.hemiIntensity, lerpLight);
    sunLight.color.lerp(tmpColor.setHex(preset.sunColor), lerpLight);
    sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, preset.sunIntensity, lerpLight);
    sunLight.position.lerp(preset.sunPos, lerpLight);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, preset.exposure, lerpLight);

    bollardGlowMat.emissiveIntensity = THREE.MathUtils.lerp(
      bollardGlowMat.emissiveIntensity,
      preset.bollardIntensity,
      lerpLight
    );

    for (const gMat of glassMaterials) {
      gMat.emissive.lerp(tmpColor.setHex(preset.glassEmissive), lerpLight);
      gMat.emissiveIntensity = THREE.MathUtils.lerp(gMat.emissiveIntensity, preset.glassEmissiveIntensity, lerpLight);
    }

    if (
      Math.abs(sunLight.intensity - preset.sunIntensity) < 0.005 &&
      Math.abs(bollardGlowMat.emissiveIntensity - preset.bollardIntensity) < 0.01 &&
      sunLight.position.distanceTo(preset.sunPos) < 0.05
    ) {
      state.lightingSettled = true;
    }
  }

  // Smooth horizontal section cut animation
  state.currentCutY = THREE.MathUtils.lerp(state.currentCutY, state.targetCutY, 1 - Math.exp(-6.0 * delta));
  sectionClipPlane.constant = state.currentCutY;

  // Smooth vertical floor highlight ring
  const targetRingY = floorRingGroup.userData.targetY ?? 11.42;
  floorRingGroup.position.y = THREE.MathUtils.lerp(floorRingGroup.position.y, targetRingY, 1 - Math.exp(-9 * delta));
  ringMat.opacity = 0.16 + Math.sin(elapsed * 2.5) * 0.05;

  // Smooth scroll / floor camera choreography when user isn't actively dragging
  const now = performance.now();
  if (!state.freeExplore && !state.userInteracting && now > state.manualOverrideUntil) {
    updateCameraTargetGoal(elapsed);
    const camLerp = 1 - Math.exp(-3.4 * delta);
    camera.position.lerp(desiredCamPos, camLerp);
    controls.target.lerp(desiredTarget, camLerp);
  }

  controls.update();
  renderer.render(scene, camera);
  renderRoomLabels();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const mobileNow = window.matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobileNow ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Pause WebGL loop when tab is hidden to conserve battery
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    renderer.setAnimationLoop(null);
  } else {
    clock.getDelta();
    renderer.setAnimationLoop(animate);
  }
});

// Initialize default floor & start render loop
selectFloor(state.floorIndex, 'aptoA');
renderer.setAnimationLoop(animate);
