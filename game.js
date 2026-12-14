import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PripyatAudio } from './audio.js';

// ============================================================================
// UI REFERENCES
// ============================================================================
const canvas         = document.getElementById('game-canvas');
const titleScreen    = document.getElementById('title-screen');
const loadingBar     = document.getElementById('loading-bar');
const loadingStatus  = document.getElementById('loading-status');
const startBtn       = document.getElementById('start-btn');
const hud            = document.getElementById('hud');
const hudCam         = document.getElementById('hud-cam');
const hudPs2         = document.getElementById('hud-ps2');
const hudLight       = document.getElementById('hud-light');
const hudGeiger      = document.getElementById('hud-geiger');
const geigerVal      = document.getElementById('geiger-val');
const foundCountEl   = document.getElementById('found-count');
const interactPrompt = document.getElementById('interact-prompt');
const interactLabel  = document.getElementById('interact-label');
const dialogueBox    = document.getElementById('dialogue-box');
const dialogueTitle  = document.getElementById('dialogue-title');
const dialogueText   = document.getElementById('dialogue-text');

const audio = new PripyatAudio();

// ============================================================================
// RENDERER & PS2 POST-PROCESSING PIPELINE (640x360 -> BAYER DITHER + BLOOM + SCANLINES!)
// ============================================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap; // Crisp retro PS2 shadow map!
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.LinearToneMapping;
renderer.toneMappingExposure = 1.05;

const PS2_W = 640;
const PS2_H = 360;
const ps2Target = new THREE.WebGLRenderTarget(PS2_W, PS2_H, {
  minFilter: THREE.NearestFilter,
  magFilter: THREE.NearestFilter,
  format: THREE.RGBAFormat,
  depthBuffer: true,
});

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: ps2Target.texture },
    uRes:     { value: new THREE.Vector2(PS2_W, PS2_H) },
    uTime:    { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uTime;
    varying vec2 vUv;

    float bayer4(vec2 p) {
      int x = int(mod(p.x, 4.0));
      int y = int(mod(p.y, 4.0));
      int idx = y * 4 + x;
      float m = 0.0;
      if (idx == 0) m = 0.0;   else if (idx == 1) m = 8.0;  else if (idx == 2) m = 2.0;  else if (idx == 3) m = 10.0;
      else if (idx == 4) m = 12.0; else if (idx == 5) m = 4.0; else if (idx == 6) m = 14.0; else if (idx == 7) m = 6.0;
      else if (idx == 8) m = 3.0;  else if (idx == 9) m = 11.0; else if (idx == 10) m = 1.0; else if (idx == 11) m = 9.0;
      else if (idx == 12) m = 15.0; else if (idx == 13) m = 7.0; else if (idx == 14) m = 13.0; else m = 5.0;
      return (m / 16.0) - 0.5;
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 pix = floor(vUv * uRes);
      vec2 uv = (pix + 0.5) / uRes;
      vec3 col = texture2D(tDiffuse, uv).rgb;

      // 1) Half-res PS2 additive bloom on bright window & wet puddles
      vec2 tx = 2.5 / uRes;
      vec3 bloom = vec3(0.0);
      for (int dx = -1; dx <= 1; dx++) {
        for (int dy = -1; dy <= 1; dy++) {
          vec3 s = texture2D(tDiffuse, uv + vec2(float(dx), float(dy)) * tx).rgb;
          bloom += max(s - vec3(0.56), vec3(0.0));
        }
      }
      bloom /= 9.0;
      col += bloom * 0.38;

      // 2) Silent Hill 2 cool-olive desaturation
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(lum), col, 0.80);
      col = pow(clamp(col, 0.0, 1.0), vec3(1.04)) * vec3(0.95, 0.995, 0.95);

      // 3) Subtle CRT corner vignette
      vec2 vn = vUv * 2.0 - 1.0;
      float vig = clamp(1.0 - 0.22 * dot(vn, vn), 0.74, 1.0);
      col *= vig;

      // 4) Animated Silent Hill 2 film noise
      float n = (hash12(pix + fract(uTime * 37.0) * 100.0) - 0.5) * 0.042;
      col = clamp(col + vec3(n), 0.0, 1.0);

      // 5) Subtle 480i scanlines
      float scan = mix(0.945, 1.0, step(0.5, mod(pix.y, 2.0)));
      col *= scan;

      // 6) Authentic PS2 16-bit 4x4 Ordered Bayer Dithering
      float levels = 30.0;
      float b = bayer4(pix);
      col = floor(clamp(col + b / levels, 0.0, 1.0) * levels + 0.5) / levels;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

// ============================================================================
// MAIN 3D SCENE, SKYBOX, FOG, AND LIGHTING (glTF Y-UP: Window at Z = -8.0!)
// ============================================================================
const scene = new THREE.Scene();
const FOG_HEX = 0x86918b;
scene.fog = new THREE.Fog(FOG_HEX, 26, 225);

// Procedural brooding Pripyat overcast sky dome texture (also feeds wet puddle environment map!)
function createOvercastSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.00, '#5a635e');
  grad.addColorStop(0.32, '#8b9690');
  grad.addColorStop(0.50, '#b5bfba');
  grad.addColorStop(0.62, '#86918b');
  grad.addColorStop(1.00, '#2a302d');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Soft overcast cloud bands
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 140;
    const rx = 35 + Math.random() * 90;
    const ry = 8 + Math.random() * 20;
    const shade = 115 + Math.floor(Math.random() * 68);
    g.fillStyle = `rgba(${shade}, ${shade + 5}, ${shade + 2}, 0.16)`;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const skyTex = createOvercastSkyTexture();
scene.background = skyTex;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(skyTex).texture;
scene.environmentIntensity = 0.72;

// Camera
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.08, 650);
camera.position.set(-0.28, 1.12, -1.95);
camera.lookAt(-0.18, 0.72, -8.0);

// PS2-Style Lighting (matching our Pripyat EEVEE scene!)
const hemi = new THREE.HemisphereLight(0x9fb0a8, 0x262d28, 0.85);
scene.add(hemi);

const dirKey = new THREE.DirectionalLight(0xd9e8e0, 1.45);
dirKey.position.set(1.5, 12.0, -24.0);
dirKey.target.position.set(-0.2, 0.0, -3.5);
dirKey.castShadow = true;
dirKey.shadow.mapSize.set(512, 512); // Authentic blocky PS2 shadow map!
dirKey.shadow.camera.near = 2;
dirKey.shadow.camera.far = 45;
dirKey.shadow.camera.left = -6;
dirKey.shadow.camera.right = 6;
dirKey.shadow.camera.top = 6;
dirKey.shadow.camera.bottom = -6;
dirKey.shadow.bias = -0.002;
scene.add(dirKey);
scene.add(dirKey.target);

// Cool overcast window bounce inside room
const winBounce = new THREE.PointLight(0x9eb5ab, 3.2, 11.5, 1.4);
winBounce.position.set(-0.35, 1.85, -7.2);
scene.add(winBounce);

// Dim Silent Hill 2 olive-gray interior ambient fill
const roomAmb = new THREE.PointLight(0x708275, 1.4, 12.0, 1.2);
roomAmb.position.set(0.0, 1.9, -2.8);
scene.add(roomAmb);

// Dynamic Player Flashlight (F key toggles!)
const flashlight = new THREE.SpotLight(0xfff0c4, 0.0, 14.0, Math.PI / 4.4, 0.55, 1.3);
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(512, 512);
const flashTarget = new THREE.Object3D();
scene.add(flashlight);
scene.add(flashTarget);
flashlight.target = flashTarget;

// Glossy reflective rainwater puddle plane right over the center-left tiles (reflects overcast sky!)
function addFloorPuddles() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 128);
  // Organic clustered puddles matching our Pripyat photo
  const blobs = [
    [48, 72, 34, 42, 0.95],
    [68, 86, 28, 26, 0.90],
    [56, 52, 32, 24, 0.82],
    [82, 62, 20, 22, 0.72],
  ];
  for (const [x, y, rx, ry, a] of blobs) {
    const gr = g.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
    gr.addColorStop(0.0, `rgba(255,255,255,${a})`);
    gr.addColorStop(0.65, `rgba(255,255,255,${a * 0.75})`);
    gr.addColorStop(1.0, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  const alphaTex = new THREE.CanvasTexture(c);
  alphaTex.minFilter = THREE.NearestFilter;
  alphaTex.magFilter = THREE.NearestFilter;

  const pudMat = new THREE.MeshStandardMaterial({
    color: 0x2a3330,
    roughness: 0.035,
    metalness: 0.88,
    transparent: true,
    opacity: 0.72,
    alphaMap: alphaTex,
    envMapIntensity: 1.55,
    depthWrite: false,
  });
  const pudMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.6), pudMat);
  pudMesh.rotation.x = -Math.PI / 2;
  pudMesh.position.set(-0.2, 0.005, -4.3);
  scene.add(pudMesh);
}
addFloorPuddles();

// ============================================================================
// INTERACTIVE HOTSPOTS (SILENT HILL 2 EXAMINATION SYSTEM!)
// ============================================================================
const HOTSPOTS = [
  {
    id: 'window',
    pos: new THREE.Vector3(-0.7, 0.0, -7.25),
    radius: 1.85,
    label: '窓の外を眺める',
    title: '吹き抜けの窓枠 — PRIPYAT SKYLINE',
    text: 'ガラスの砕け散った窓の向こうに、霧に沈んだ16階建ての団地とソ連の紋章が見える。屋上の看板には「原子を兵士ではなく労働者に」と記されたままだ。',
    isWindowGaze: true,
  },
  {
    id: 'panels',
    pos: new THREE.Vector3(0.25, 0.0, -4.3),
    radius: 1.25,
    label: '錆びた配電盤の蓋を調べる',
    title: '錆びた配電盤パネル',
    text: '赤錆と雨水が溜まった重い鉄製の蓋が何枚も重なっている。表面の水たまりが、曇天の灰色の空だけを静かに映し返している。',
  },
  {
    id: 'glass',
    pos: new THREE.Vector3(1.15, 0.0, -6.3),
    radius: 1.35,
    label: '砕けたガラス片を調べる',
    title: '割れたソ連製窓ガラス',
    text: '厚手の緑がかったガラス片が床一面に散乱している。外からの爆風か、長い年月の劣化か——踏むたびに鋭い乾いた音が響く。',
  },
  {
    id: 'tile_hole',
    pos: new THREE.Vector3(-0.94, 0.0, -4.21),
    radius: 1.05,
    label: '剥がれたタイルの窪みを調べる',
    title: '欠損した床タイル — 発見アイテム',
    text: '黒く淀んだ雨水の底から、錆びたソ連製の個人線量計バッジを見つけた。日付の刻印は擦り切れているが、まだかすかに針が震えている。',
  },
  {
    id: 'plaster',
    pos: new THREE.Vector3(-2.55, 0.0, -6.1),
    radius: 1.25,
    label: '剥がれた漆喰の壁を調べる',
    title: '左壁の剥がれた漆喰',
    text: '雨漏りとカビで崩れ落ちた漆喰の下に、誰かが爪か金属片で刻んだ日付「26.04.86」がかすかに残っている。',
  },
  {
    id: 'pipe',
    pos: new THREE.Vector3(1.88, 0.0, -3.82),
    radius: 1.15,
    label: '錆びた鉄管を調べる',
    title: '放置された暖房用鉄管',
    text: '壁から引き剥がされた古いスチーム管。冷え切った鉄の匂いと、湿ったコンクリートの臭いが室内に満ちている。',
  },
];
const examinedSet = new Set();

// ============================================================================
// GAME STATE & CHARACTER CONTROLLER
// ============================================================================
const CAM_MODES = ['FOLLOW', 'PS2 FIXED', 'SHOULDER', 'FIRST PERSON'];
const FIXED_CAMS = [
  { name: 'CAM 01 — MAIN HALL',  pos: new THREE.Vector3(-0.28, 1.12, -1.95), look: new THREE.Vector3(-0.18, 0.72, -8.0), fov: 50 },
  { name: 'CAM 02 — PARAPET',    pos: new THREE.Vector3( 1.95, 1.55, -6.65), look: new THREE.Vector3(-1.10, 1.10, -7.2), fov: 48 },
  { name: 'CAM 03 — LOW PUDDLE', pos: new THREE.Vector3( 1.75, 0.48, -2.55), look: new THREE.Vector3(-0.75, 0.92, -6.2), fov: 52 },
  { name: 'CAM 04 — CORNER',     pos: new THREE.Vector3(-2.55, 2.35, -1.35), look: new THREE.Vector3( 0.25, 0.55, -5.8), fov: 56 },
];

const state = {
  started: false,
  mode: 'wakeup',      // 'wakeup' | 'play' | 'gaze'
  camModeIdx: 0,
  ps2Filter: true,
  flashlightOn: false,
  dialogueOpen: false,
  typewriterFull: '',
  typewriterIdx: 0,
  typewriterTimer: 0,
  yaw: Math.PI,        // facing -Z (into the window!) -> in Three.js model faces +Z, so rotY = PI faces -Z!
  camOrbitYaw: 0.18,
  camOrbitPitch: 0.22,
  camDist: 2.55,
  walkPhase: 0,
  stepAccum: 0,
  idleTime: 0,
  gazeLerp: 0,
  activeHotspot: null,
};

const keys = {};
let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

// Character runtime objects
const playerRoot = new THREE.Group();
playerRoot.position.set(-1.12, 0.0, -6.72);
scene.add(playerRoot);

let charModel = null;
let mixer = null;
let standUpAction = null;
const bones = {};
const idleBoneQuats = {};
let standUpGroundedY = 0.038;
let uprightGroundedY = 0.0;

// ============================================================================
// LOAD BOTH GLB ASSETS (PRIYPAT WORLD + RIGGED CHARACTER)
// ============================================================================
const loader = new GLTFLoader();
let worldLoaded = false;
let charLoaded = false;

function updateProgress(pct, msg) {
  loadingBar.style.width = `${pct}%`;
  loadingStatus.textContent = msg;
}

function checkReady() {
  if (worldLoaded && charLoaded) {
    updateProgress(100, '準備完了 — クリックまたは Enter で目覚める');
    startBtn.disabled = false;
  }
}

updateProgress(15, 'プリピャチ廃墟シーンを読み込み中 (pripyat_world.glb)...');
loader.load('./assets/pripyat_world.glb', (gltf) => {
  const root = gltf.scene;
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.receiveShadow = true;
      // Only interior props & walls cast shadows (saves GPU on distant skyline)
      if (!obj.name.startsWith('Pripyat_') && !obj.name.startsWith('Distant_') && !obj.name.startsWith('Exterior_')) {
        obj.castShadow = true;
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) {
          m.map.minFilter = THREE.NearestFilter;
          m.map.magFilter = THREE.NearestFilter;
          m.map.needsUpdate = true;
        }
        // Keep interior parapet & dark window voids crisp
        if (m.name === 'Mat_Pripyat_Dark_Void') {
          m.color.setRGB(0.015, 0.02, 0.02);
        } else if (m.name === 'Mat_Interior_Parapet_Concrete') {
          m.color.multiplyScalar(0.55);
        } else if (m.name === 'Mat_Broken_Glass') {
          m.transparent = true;
          m.opacity = 0.65;
          m.roughness = 0.12;
          m.metalness = 0.35;
        }
      }
    }
  });
  scene.add(root);
  worldLoaded = true;
  updateProgress(65, 'キャラクター＆リグを読み込み中 (character.glb)...');
  checkReady();
}, undefined, (err) => {
  loadingStatus.textContent = 'シーン読み込みエラー: ' + err.message;
});

loader.load('./assets/character.glb', (gltf) => {
  charModel = gltf.scene;
  charModel.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false; // Prevent skinned mesh culling during stand-up
    }
    if (obj.isBone) {
      bones[obj.name] = obj;
    }
  });
  playerRoot.add(charModel);

  // Setup AnimationMixer with embedded Mixamo Stand Up -> Window Gaze clip!
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(charModel);
    const clip = gltf.animations[0];
    standUpAction = mixer.clipAction(clip);
    standUpAction.setLoop(THREE.LoopOnce, 1);
    standUpAction.clampWhenFinished = true;
    standUpAction.play();

    // Sample upright pose near Frame 148 (~4.93s) to capture zero-clipping standing pose & exact ground offset!
    const uprightT = Math.min(clip.duration - 0.05, 4.92);
    standUpAction.time = uprightT;
    mixer.update(0);
    charModel.updateMatrixWorld(true);

    // Capture exact upright bone quaternions for procedural walking/breathing!
    for (const [bname, bone] of Object.entries(bones)) {
      idleBoneQuats[bname] = bone.quaternion.clone();
    }

    // Measure sneaker sole height in upright pose so she stands solidly on Y = 0.0!
    const lFoot = bones['mixamorigLeftFoot'] || bones['mixamorig:LeftFoot'];
    const rFoot = bones['mixamorigRightFoot'] || bones['mixamorig:RightFoot'];
    if (lFoot && rFoot) {
      const pL = new THREE.Vector3();
      const pR = new THREE.Vector3();
      lFoot.getWorldPosition(pL);
      rFoot.getWorldPosition(pR);
      const footMinY = Math.min(pL.y, pR.y) - 0.075;
      uprightGroundedY = -footMinY;
    }

    // Rewind back to Frame 1 (lying on floor!) ready for wake-up!
    standUpAction.reset();
    standUpAction.play();
    standUpAction.time = 0.0;
    mixer.update(0);
    charModel.position.y = standUpGroundedY;
  }

  // Orient facing slightly toward window (+Z model front rotated by ~156° -> faces -Z window!)
  playerRoot.rotation.y = Math.PI * 0.88;
  state.yaw = playerRoot.rotation.y;

  charLoaded = true;
  checkReady();
}, undefined, (err) => {
  loadingStatus.textContent = 'キャラクター読み込みエラー: ' + err.message;
});

// Helper to lookup Mixamo bone regardless of Blender's colon stripping (`mixamorig:LeftArm` vs `mixamorigLeftArm`)
function getBone(shortName) {
  return bones['mixamorig' + shortName] || bones['mixamorig:' + shortName] || bones[shortName] || null;
}
function getIdleQuat(shortName) {
  const b = getBone(shortName);
  return b ? idleBoneQuats[b.name] : null;
}

// ============================================================================
// DIALOGUE / EXAMINATION & START FLOW
// ============================================================================
function openDialogue(title, text) {
  state.dialogueOpen = true;
  state.typewriterFull = text;
  state.typewriterIdx = 0;
  state.typewriterTimer = 0;
  dialogueTitle.textContent = title;
  dialogueText.textContent = '';
  dialogueBox.classList.remove('hidden');
  interactPrompt.classList.add('hidden');
  audio.playChime();
}

function closeDialogue() {
  state.dialogueOpen = false;
  dialogueBox.classList.add('hidden');
  if (state.mode === 'gaze') {
    state.mode = 'play';
  }
  audio.playClick(false);
}

function startGame() {
  if (!worldLoaded || !charLoaded || state.started) return;
  audio.init();
  audio.playChime();
  state.started = true;
  state.mode = 'wakeup';
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  if (standUpAction) {
    standUpAction.reset();
    standUpAction.paused = false;
    standUpAction.play();
  }
}

startBtn.addEventListener('click', startGame);
dialogueBox.addEventListener('click', closeDialogue);

// ============================================================================
// INPUT HANDLING
// ============================================================================
window.addEventListener('keydown', (e) => {
  const code = e.code;
  keys[code] = true;

  if (!state.started) {
    if (code === 'Enter' || code === 'Space') startGame();
    return;
  }

  if (state.dialogueOpen) {
    if (code === 'KeyE' || code === 'Space' || code === 'Enter' || code === 'Escape') {
      if (state.typewriterIdx < state.typewriterFull.length) {
        state.typewriterIdx = state.typewriterFull.length;
        dialogueText.textContent = state.typewriterFull;
      } else {
        closeDialogue();
      }
    }
    return;
  }

  // Skip wake-up animation with Space
  if (state.mode === 'wakeup' && (code === 'Space' || code === 'Enter')) {
    enterPlayableMode();
    return;
  }

  if (code === 'KeyC') {
    state.camModeIdx = (state.camModeIdx + 1) % CAM_MODES.length;
    hudCam.textContent = 'CAM: ' + CAM_MODES[state.camModeIdx];
    audio.playClick(true);
  } else if (code === 'KeyP') {
    state.ps2Filter = !state.ps2Filter;
    hudPs2.textContent = 'PS2: ' + (state.ps2Filter ? 'ON' : 'OFF');
    canvas.style.imageRendering = state.ps2Filter ? 'pixelated' : 'auto';
    audio.playClick(true);
  } else if (code === 'KeyF') {
    state.flashlightOn = !state.flashlightOn;
    hudLight.textContent = 'LIGHT: ' + (state.flashlightOn ? 'ON' : 'OFF');
    audio.playClick(state.flashlightOn);
  } else if (code === 'KeyM') {
    audio.toggleMute();
  } else if (code === 'KeyR' && standUpAction) {
    // Replay the Mixamo Stand Up wake-up motion right where you stand!
    state.mode = 'wakeup';
    standUpAction.reset();
    standUpAction.paused = false;
    standUpAction.play();
    audio.playClick(false);
  } else if ((code === 'KeyE' || code === 'Space') && state.mode === 'play' && state.activeHotspot) {
    triggerHotspot(state.activeHotspot);
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Mouse drag orbit & wheel zoom
canvas.addEventListener('mousedown', (e) => {
  if (!state.started) return;
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!isDragging || state.dialogueOpen) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  state.camOrbitYaw -= dx * 0.0065;
  state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch + dy * 0.005, -0.25, 0.75);
});
canvas.addEventListener('wheel', (e) => {
  state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.002, 1.3, 4.5);
}, { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================================
// GAMEPLAY HELPERS: TRANSITION, HOTSPOTS, SURFACE DETECTION, PROCEDURAL WALK
// ============================================================================
function enterPlayableMode() {
  state.mode = 'play';
  if (standUpAction && mixer) {
    standUpAction.time = Math.min(standUpAction.getClip().duration - 0.05, 4.92);
    standUpAction.paused = true;
    mixer.update(0);
  }
  if (charModel) {
    charModel.position.y = uprightGroundedY;
  }
}

function triggerHotspot(hs) {
  examinedSet.add(hs.id);
  foundCountEl.textContent = String(examinedSet.size);
  if (hs.isWindowGaze) {
    // Turn character gracefully toward the 16-story Soviet emblem tower & enter Window Gaze mode!
    state.mode = 'gaze';
    state.gazeLerp = 0;
    state.yaw = Math.PI * 0.92;
    playerRoot.position.z = Math.min(playerRoot.position.z, -7.12);
  }
  openDialogue(hs.title, hs.text);
}

function getFloorSurface(x, z) {
  // Shattered green glass zone (back-right near parapet)
  if (x > -0.3 && x < 2.6 && z < -5.3 && z > -7.7) return 'glass';
  // Rainwater puddle zone (center-left foreground to mid-room)
  const dx = (x + 0.25) / 1.55;
  const dz = (z + 4.35) / 1.85;
  if (dx * dx + dz * dz < 1.0) return 'water';
  return 'tile';
}

const _qTmp = new THREE.Quaternion();
const _eTmp = new THREE.Euler();

function applyAdditiveBoneRot(shortName, rx, ry, rz) {
  const b = getBone(shortName);
  const baseQ = getIdleQuat(shortName);
  if (!b || !baseQ) return;
  _eTmp.set(rx, ry, rz, 'XYZ');
  _qTmp.setFromEuler(_eTmp);
  b.quaternion.copy(baseQ).multiply(_qTmp);
}

function updateProceduralPose(dt, moveSpeedNorm, isRunning) {
  if (!charModel || Object.keys(idleBoneQuats).length === 0) return;

  state.idleTime += dt;
  const breath = Math.sin(state.idleTime * 1.85);

  if (moveSpeedNorm > 0.05) {
    const freq = isRunning ? 9.6 : 6.4;
    state.walkPhase += dt * freq;
    const s = Math.sin(state.walkPhase);
    const c = Math.cos(state.walkPhase);
    const legAmp = (isRunning ? 0.56 : 0.36) * moveSpeedNorm;
    const kneeAmp = (isRunning ? 0.62 : 0.34) * moveSpeedNorm;
    const armAmp = (isRunning ? 0.42 : 0.22) * moveSpeedNorm;

    // Legs stride cleanly in Mixamo local bone space
    applyAdditiveBoneRot('LeftUpLeg',  -s * legAmp, 0, 0);
    applyAdditiveBoneRot('LeftLeg',    Math.max(0, s) * kneeAmp, 0, 0);
    applyAdditiveBoneRot('RightUpLeg',  s * legAmp, 0, 0);
    applyAdditiveBoneRot('RightLeg',   Math.max(0, -s) * kneeAmp, 0, 0);

    // Opposite natural arm swing (keeping arms cleanly outside torso!)
    applyAdditiveBoneRot('LeftArm',    0, s * armAmp * 0.7, 0);
    applyAdditiveBoneRot('RightArm',   0, -s * armAmp * 0.7, 0);
    applyAdditiveBoneRot('Spine',      (isRunning ? 0.10 : 0.04) * moveSpeedNorm, c * 0.05 * moveSpeedNorm, 0);
    applyAdditiveBoneRot('Spine2',     0, -s * 0.06 * moveSpeedNorm, 0);
    applyAdditiveBoneRot('Head',       0.02 * breath, s * 0.04 * moveSpeedNorm, 0);

    // Subtle vertical walk bob keeping sneakers grounded
    charModel.position.y = uprightGroundedY + Math.abs(s) * (isRunning ? 0.045 : 0.022) * moveSpeedNorm;

    // Surface-aware footsteps synced to stride peaks!
    state.stepAccum += dt * freq;
    if (state.stepAccum >= Math.PI) {
      state.stepAccum -= Math.PI;
      const surf = getFloorSurface(playerRoot.position.x, playerRoot.position.z);
      audio.playFootstep(surf);
    }
  } else {
    // Calm melancholic idle / window gaze breathing
    const gazeHeadPitch = state.mode === 'gaze' ? -0.10 : 0.0;
    const gazeHeadYaw   = state.mode === 'gaze' ? Math.sin(state.idleTime * 0.35) * 0.14 : Math.sin(state.idleTime * 0.45) * 0.08;
    applyAdditiveBoneRot('LeftUpLeg',  0, 0, 0);
    applyAdditiveBoneRot('LeftLeg',    0, 0, 0);
    applyAdditiveBoneRot('RightUpLeg', 0, 0, 0);
    applyAdditiveBoneRot('RightLeg',   0, 0, 0);
    applyAdditiveBoneRot('LeftArm',    0, 0, 0);
    applyAdditiveBoneRot('RightArm',   0, 0, 0);
    applyAdditiveBoneRot('Spine',      0.015 * breath, 0, 0);
    applyAdditiveBoneRot('Spine2',     0.018 * breath, 0, 0);
    applyAdditiveBoneRot('Head',       gazeHeadPitch + 0.015 * breath, gazeHeadYaw, 0);
    charModel.position.y = uprightGroundedY;
  }
}

// ============================================================================
// CAMERA UPDATE (4 PS2 MODES + WINDOW GAZE CUTSCENE)
// ============================================================================
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _curLook = new THREE.Vector3(-0.18, 0.72, -8.0);

function updateCamera(dt) {
  const px = playerRoot.position.x;
  const pz = playerRoot.position.z;

  if (!state.started) {
    // Title screen slow moody drift looking at our iconic Pripyat composition
    const t = performance.now() * 0.00025;
    camera.position.set(-0.28 + Math.sin(t) * 0.14, 1.12 + Math.cos(t * 0.7) * 0.03, -1.95);
    camera.lookAt(-0.18, 0.78, -8.0);
    return;
  }

  if (state.mode === 'wakeup') {
    // Iconic Pripyat opening wide shot slowly dollying in as she stands up!
    const t = standUpAction ? standUpAction.time / Math.max(0.1, standUpAction.getClip().duration) : 0;
    _camGoalPos.set(-0.28 - t * 0.10, 1.12 + t * 0.08, -1.95 - t * 0.55);
    _camGoalLook.set(px * 0.45, 0.78 + t * 0.25, -7.8);
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 4));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 4));
    camera.lookAt(_curLook);
    if (charModel) charModel.visible = true;
    return;
  }

  if (state.mode === 'gaze') {
    // Atmospheric over-the-shoulder Pripyat Window Gaze shot framing her & the 16-story Soviet emblem tower!
    _camGoalPos.set(px + 0.72, 1.48, pz + 1.42);
    _camGoalLook.set(-1.1, 1.38, -16.0);
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 3.5));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 3.5));
    camera.lookAt(_curLook);
    if (charModel) charModel.visible = true;
    return;
  }

  const mode = CAM_MODES[state.camModeIdx];
  if (charModel) charModel.visible = (mode !== 'FIRST PERSON');

  if (mode === 'PS2 FIXED') {
    // Classic Resident Evil / Silent Hill 2 automatic zone camera cuts!
    let idx = 0;
    if (pz < -6.35) idx = 1;
    else if (px < -1.1 && pz > -4.6) idx = 2;
    else if (pz > -2.8) idx = 3;
    const fc = FIXED_CAMS[idx];
    camera.fov = fc.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(fc.pos);
    // Subtle Silent Hill 2 head-tracking pan on fixed camera
    _curLook.set(
      THREE.MathUtils.lerp(fc.look.x, px, 0.22),
      fc.look.y,
      THREE.MathUtils.lerp(fc.look.z, pz, 0.18)
    );
    camera.lookAt(_curLook);
  } else if (mode === 'FOLLOW') {
    camera.fov = 52;
    camera.updateProjectionMatrix();
    const ox = Math.sin(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * state.camDist;
    const oy = Math.sin(state.camOrbitPitch) * state.camDist;
    const oz = Math.cos(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * state.camDist;
    // Clamp camera cleanly inside the concrete room walls so it never clips outside!
    _camGoalPos.set(
      THREE.MathUtils.clamp(px + ox, -2.72, 2.72),
      THREE.MathUtils.clamp(1.25 + oy, 0.35, 2.78),
      THREE.MathUtils.clamp(pz + oz, -7.70, -0.35)
    );
    _camGoalLook.set(px, 1.25, pz - 0.6);
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 8));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 10));
    camera.lookAt(_curLook);
  } else if (mode === 'SHOULDER') {
    camera.fov = 48;
    camera.updateProjectionMatrix();
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    const rightX = Math.cos(state.yaw);
    const rightZ = -Math.sin(state.yaw);
    _camGoalPos.set(
      THREE.MathUtils.clamp(px - fwdX * 1.35 + rightX * 0.42, -2.75, 2.75),
      1.48,
      THREE.MathUtils.clamp(pz - fwdZ * 1.35 + rightZ * 0.42, -7.72, -0.35)
    );
    _camGoalLook.set(px + fwdX * 5.0, 1.34, pz + fwdZ * 5.0);
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 9));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 10));
    camera.lookAt(_curLook);
  } else if (mode === 'FIRST PERSON') {
    camera.fov = 62;
    camera.updateProjectionMatrix();
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    camera.position.set(px, 1.56, pz);
    camera.lookAt(px + fwdX * 6.0, 1.56 - state.camOrbitPitch * 2.2, pz + fwdZ * 6.0);
  }
}

// ============================================================================
// MAIN LOOP
// ============================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  postMat.uniforms.uTime.value += dt;

  // Typewriter text reveal for Silent Hill 2 examination box
  if (state.dialogueOpen && state.typewriterIdx < state.typewriterFull.length) {
    state.typewriterTimer += dt;
    while (state.typewriterTimer >= 0.024 && state.typewriterIdx < state.typewriterFull.length) {
      state.typewriterTimer -= 0.024;
      state.typewriterIdx++;
      dialogueText.textContent = state.typewriterFull.slice(0, state.typewriterIdx);
    }
  }

  // Wake-up Mixamo animation phase
  if (state.started && state.mode === 'wakeup' && mixer && standUpAction) {
    mixer.update(dt);
    // Smoothly lift ground offset as she transitions from lying (0.038) to upright
    const progress = THREE.MathUtils.clamp(standUpAction.time / 4.85, 0, 1);
    if (charModel) {
      charModel.position.y = THREE.MathUtils.lerp(standUpGroundedY, uprightGroundedY, Math.pow(progress, 3));
    }
    if (standUpAction.time >= 4.85) {
      enterPlayableMode();
    }
  }

  // Playable movement & collisions
  let moveNorm = 0;
  let isRunning = false;
  if (state.started && state.mode === 'play' && !state.dialogueOpen) {
    let inX = 0;
    let inZ = 0;
    if (keys['KeyW'] || keys['ArrowUp'])    inZ += 1;
    if (keys['KeyS'] || keys['ArrowDown'])  inZ -= 1;
    if (keys['KeyA'] || keys['ArrowLeft'])  inX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
    isRunning = !!(keys['ShiftLeft'] || keys['ShiftRight']);

    if (inX !== 0 || inZ !== 0) {
      const len = Math.hypot(inX, inZ);
      inX /= len;
      inZ /= len;

      // Move relative to current camera forward on XZ plane (intuitive in EVERY camera mode!)
      const camFwd = new THREE.Vector3();
      camera.getWorldDirection(camFwd);
      camFwd.y = 0;
      if (camFwd.lengthSq() < 1e-4) camFwd.set(0, 0, -1);
      camFwd.normalize();
      const camRight = new THREE.Vector3(-camFwd.z, 0, camFwd.x);

      const moveDir = new THREE.Vector3()
        .addScaledVector(camFwd, inZ)
        .addScaledVector(camRight, inX)
        .normalize();

      const speed = isRunning ? 2.55 : 1.38;
      let nx = playerRoot.position.x + moveDir.x * speed * dt;
      let nz = playerRoot.position.z + moveDir.z * speed * dt;

      // Room wall & window parapet collisions (6m x 8m interior!)
      nx = THREE.MathUtils.clamp(nx, -2.52, 2.52);
      nz = THREE.MathUtils.clamp(nz, -7.42, -0.58);
      playerRoot.position.x = nx;
      playerRoot.position.z = nz;

      // Smoothly turn character toward walking direction
      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - state.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.yaw += diff * Math.min(1, dt * 11);
      playerRoot.rotation.y = state.yaw;
      moveNorm = 1.0;
    }

    // Check nearest interactive hotspot
    let best = null;
    let bestD = Infinity;
    for (const hs of HOTSPOTS) {
      const d = Math.hypot(playerRoot.position.x - hs.pos.x, playerRoot.position.z - hs.pos.z);
      if (d < hs.radius && d < bestD) {
        best = hs;
        bestD = d;
      }
    }
    state.activeHotspot = best;
    if (best) {
      interactLabel.textContent = best.label;
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }
  } else {
    interactPrompt.classList.add('hidden');
  }

  if (state.started && (state.mode === 'play' || state.mode === 'gaze')) {
    updateProceduralPose(dt, moveNorm, isRunning);
  }

  // Update flashlight transform & intensity
  if (state.flashlightOn) {
    flashlight.intensity = 9.5 + Math.sin(performance.now() * 0.025) * 0.25;
    const fx = Math.sin(state.yaw);
    const fz = Math.cos(state.yaw);
    flashlight.position.set(playerRoot.position.x + fx * 0.22, 1.24, playerRoot.position.z + fz * 0.22);
    flashTarget.position.set(playerRoot.position.x + fx * 5.0, 0.85, playerRoot.position.z + fz * 5.0);
  } else {
    flashlight.intensity = 0.0;
  }

  // Update Geiger counter HUD & procedural Pripyat wind/clicks audio (stronger near open window!)
  const nearWin = THREE.MathUtils.clamp((-playerRoot.position.z - 3.0) / 4.4, 0, 1);
  if (state.started) {
    audio.update(dt, nearWin);
    const rad = (0.36 + nearWin * 1.85 + Math.sin(performance.now() * 0.007) * 0.08 + Math.random() * 0.06);
    geigerVal.textContent = rad.toFixed(2);
    hudGeiger.classList.toggle('high', rad > 1.35);
  }

  updateCamera(dt);

  // Render: PS2 Filter ON (640x360 offscreen -> GLSL Bayer/Bloom/Scanline pass) vs OFF (Full Native HD!)
  if (state.ps2Filter) {
    renderer.setRenderTarget(ps2Target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  } else {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
}

animate();
