import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PripyatAudio } from './audio.js';

// ============================================================================
// UI REFERENCES
// ============================================================================
const canvas         = document.getElementById('game-canvas');
const titleScreen    = document.getElementById('title-screen');
const charSelectGrid = document.getElementById('char-select-grid');
const loadingBar     = document.getElementById('loading-bar');
const loadingStatus  = document.getElementById('loading-status');
const startBtn       = document.getElementById('start-btn');
const continueBtn    = document.getElementById('continue-btn');
const continueMeta   = document.getElementById('continue-meta');
const newGameConfirm = document.getElementById('newgame-confirm');
const confirmNewYes  = document.getElementById('confirm-new-yes');
const confirmNewNo   = document.getElementById('confirm-new-no');
const hud            = document.getElementById('hud');
const hudLocText     = document.getElementById('hud-loc-text');
const hudObjectiveText = document.getElementById('hud-objective-text');
const hudCam         = document.getElementById('hud-cam');
const hudPs2         = document.getElementById('hud-ps2');
const hudLight       = document.getElementById('hud-light');
const hudMoveMode    = document.getElementById('hud-move-mode');
const hudStamina     = document.getElementById('hud-stamina');
const staminaFill    = document.getElementById('stamina-fill');
const hudGeiger      = document.getElementById('hud-geiger');
const geigerVal      = document.getElementById('geiger-val');
const foundCountEl   = document.getElementById('found-count');
const totalCountEl   = document.getElementById('total-count');
const interactPrompt = document.getElementById('interact-prompt');
const interactLabel  = document.getElementById('interact-label');
const dialogueBox    = document.getElementById('dialogue-box');
const dialogueTitle  = document.getElementById('dialogue-title');
const dialogueText   = document.getElementById('dialogue-text');
const fadeOverlay    = document.getElementById('fade-overlay');
const fadeLabel      = document.getElementById('fade-label');
const touchJoyZone   = document.getElementById('touch-joy-zone');
const touchJoyKnob   = document.getElementById('touch-joy-knob');
const btnTouchRun    = document.getElementById('btn-touch-run');
const btnTouchAct    = document.getElementById('btn-touch-act');
const btnTouchLight  = document.getElementById('btn-touch-light');
const btnTouchCam    = document.getElementById('btn-touch-cam');
const btnTouchPs2    = document.getElementById('btn-touch-ps2');
const btnTouchChar   = document.getElementById('btn-touch-char');
const btnTouchMute   = document.getElementById('btn-touch-mute');
const btnTouchMap    = document.getElementById('btn-touch-map');
const btnToggleTouch = document.getElementById('btn-toggle-touch');
const hudSfxChip     = document.getElementById('hud-sfx-chip');
const hudMapBtn      = document.getElementById('hud-map-btn');
const hudMapStatus   = document.getElementById('hud-map-status');
const mapToast       = document.getElementById('map-toast');
const mapModal       = document.getElementById('map-modal');
const mapTab7f       = document.getElementById('map-tab-7f');
const mapTab1f       = document.getElementById('map-tab-1f');
const mapCloseBtn    = document.getElementById('map-close-btn');
const mapRecordBanner= document.getElementById('map-record-banner');
const floorMapCanvas = document.getElementById('floor-map-canvas');

const audio = new PripyatAudio();
const GROUND_Y   = -18.90; // Courtyard concrete plaza level (synced to pripyat_ruins_ps2_apartment.blend!)
const LOBBY_1F_Y = -18.60; // 1F Entrance Lobby floor (+0.30m concrete porch steps above courtyard!)

// ============================================================================
// RENDERER & PS2 POST-PROCESSING PIPELINE (640x360 -> BAYER DITHER + BLOOM + SCANLINES!)
// ============================================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap; // Crisp retro PS2 shadow map!
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; // Natural highlight rolloff prevents close-range whiteout!
renderer.toneMappingExposure = 1.08;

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

      // 1) Half-res PS2 subtle bloom (high threshold prevents close-wall / mailbox / floor whiteout!)
      vec2 tx = 2.5 / uRes;
      vec3 bloom = vec3(0.0);
      for (int dx = -1; dx <= 1; dx++) {
        for (int dy = -1; dy <= 1; dy++) {
          vec3 s = texture2D(tDiffuse, uv + vec2(float(dx), float(dy)) * tx).rgb;
          bloom += max(s - vec3(0.74), vec3(0.0));
        }
      }
      bloom /= 9.0;
      col += bloom * 0.22;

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
// MAIN 3D SCENE, SKYBOX, FOG, AND MULTI-FLOOR LIGHTING
// ============================================================================
const scene = new THREE.Scene();
const FOG_HEX = 0x86918b;
scene.fog = new THREE.Fog(FOG_HEX, 26, 225);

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
function createDuskSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.00, '#1f2344');
  grad.addColorStop(0.32, '#383d68');
  grad.addColorStop(0.50, '#555276');
  grad.addColorStop(0.64, '#3a4060');
  grad.addColorStop(1.00, '#181a28');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const duskSkyTex = createDuskSkyTexture();
scene.background = skyTex;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(skyTex).texture;
scene.environmentIntensity = 0.72;

// Camera (near = 0.12 prevents Z-fighting & inside-surface peeking; far = 900 covers full Tram Avenue)
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.12, 900);
camera.position.set(-0.28, 1.12, -1.95);
camera.lookAt(-0.18, 0.72, -8.0);

// PS2-Style Lighting (Guaranteed ambient floor prevents pitch-black corridor/stairwell!)
const ambientFloor = new THREE.AmbientLight(0x889b91, 0.50);
scene.add(ambientFloor);

const hemi = new THREE.HemisphereLight(0xa6b9b0, 0x333d37, 0.96);
scene.add(hemi);

const dirKey = new THREE.DirectionalLight(0xd9e8e0, 1.38);
dirKey.position.set(1.5, 12.0, -24.0);
dirKey.target.position.set(-0.2, 0.0, -3.5);
dirKey.castShadow = true;
dirKey.shadow.mapSize.set(512, 512);
dirKey.shadow.camera.near = 2;
dirKey.shadow.camera.far = 55;
dirKey.shadow.camera.left = -10;
dirKey.shadow.camera.right = 10;
dirKey.shadow.camera.top = 10;
dirKey.shadow.camera.bottom = -10;
dirKey.shadow.bias = -0.002;
scene.add(dirKey);
scene.add(dirKey.target);

// Room 704 lights
const winBounce = new THREE.PointLight(0x9eb5ab, 3.0, 11.5, 1.4);
winBounce.position.set(-0.35, 1.85, -7.2);
scene.add(winBounce);

const roomAmb = new THREE.PointLight(0x788c7e, 1.8, 12.0, 1.25);
roomAmb.position.set(0.0, 2.05, -2.6);
scene.add(roomAmb);

// 7F Soviet Corridor evenly spaced caged bulbs (placed cleanly below 2.65m ceiling slab so zero blackout!)
const corrLights = [
  { x: -14.0, base: 4.8, color: 0xffe2b0 },
  { x:  -7.0, base: 4.8, color: 0xffe4b3 },
  { x:   0.0, base: 5.0, color: 0xffe5b8 },
  { x:   7.0, base: 4.8, color: 0xffe2b0 },
  { x:  14.0, base: 4.6, color: 0xffdfa6 },
].map((cfg) => {
  const lt = new THREE.PointLight(cfg.color, cfg.base, 14.5, 1.32);
  lt.position.set(cfg.x, 2.36, 1.52);
  scene.add(lt);
  return { light: lt, base: cfg.base };
});

// Dedicated 7F & 1F Central Stairwell landing lights (never pitch-black!)
const stairLight7F = new THREE.PointLight(0xf6dfa8, 4.8, 11.5, 1.32);
stairLight7F.position.set(1.9, 2.32, 3.45);
scene.add(stairLight7F);

const stairLight1F = new THREE.PointLight(0xf6dfa8, 4.8, 11.5, 1.32);
stairLight1F.position.set(1.9, LOBBY_1F_Y + 2.32, 3.45);
scene.add(stairLight1F);

// 1F Entrance Lobby balanced bulbs + crisp courtyard doorway daylight spill
const lobbyLightS = new THREE.PointLight(0xffe5bc, 5.2, 13.5, 1.32);
lobbyLightS.position.set(0.0, LOBBY_1F_Y + 2.34, 0.35);
scene.add(lobbyLightS);

const lobbyLightN = new THREE.PointLight(0xffe7c4, 5.2, 13.5, 1.32);
lobbyLightN.position.set(0.0, LOBBY_1F_Y + 2.34, -4.65);
scene.add(lobbyLightN);

const lobbyDoorBounce = new THREE.PointLight(0xc2d8ce, 5.4, 13.0, 1.25);
lobbyDoorBounce.position.set(0.0, LOBBY_1F_Y + 2.05, -8.55);
scene.add(lobbyDoorBounce);

// Tram Avenue (#127 Line 8) warm cabin spill + headlight + signal lights (glTF: X=514.2, Z=-63.4)
const TRAM_X = 514.20;
const TRAM_Z = -63.40;
const tramRearGlow = new THREE.PointLight(0xffbd58, 18.0, 28.0, 1.25);
tramRearGlow.position.set(TRAM_X, GROUND_Y + 2.15, TRAM_Z + 6.4);
scene.add(tramRearGlow);

const tramHeadGlow = new THREE.PointLight(0xffe7b2, 12.0, 22.0, 1.3);
tramHeadGlow.position.set(TRAM_X, GROUND_Y + 1.45, TRAM_Z - 6.8);
scene.add(tramHeadGlow);

const tramSigGlow = new THREE.PointLight(0xffd778, 7.5, 16.0, 1.35);
tramSigGlow.position.set(TRAM_X + 4.35, GROUND_Y + 3.25, TRAM_Z + 1.0);
scene.add(tramSigGlow);

const _fogDayCol  = new THREE.Color(FOG_HEX);
const _fogDuskCol = new THREE.Color(0x3a4060);

// Balanced Player Flashlight (F key toggles!) — warm beam without close-range whiteout!
const flashlight = new THREE.SpotLight(0xfff4dc, 0.0, 28.0, Math.PI / 3.0, 0.72, 1.45);
flashlight.castShadow = false;
const flashTarget = new THREE.Object3D();
scene.add(flashlight);
scene.add(flashTarget);
flashlight.target = flashTarget;

const flashFill = new THREE.PointLight(0xffeecd, 0.0, 8.5, 1.60);
scene.add(flashFill);

// Subtle rainwater reflection plane in Room 704 (polygonOffset + restrained envMap prevents white polygon gaps!)
function addFloorPuddles() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 128);
  const blobs = [
    [48, 72, 34, 42, 0.90],
    [68, 86, 28, 26, 0.85],
    [56, 52, 32, 24, 0.78],
    [82, 62, 20, 22, 0.68],
  ];
  for (const [x, y, rx, ry, a] of blobs) {
    const gr = g.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
    gr.addColorStop(0.0, `rgba(255,255,255,${a})`);
    gr.addColorStop(0.65, `rgba(255,255,255,${a * 0.72})`);
    gr.addColorStop(1.0, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  const alphaTex = new THREE.CanvasTexture(c);
  alphaTex.minFilter = THREE.LinearFilter;
  alphaTex.magFilter = THREE.LinearFilter;

  const pudMat = new THREE.MeshStandardMaterial({
    color: 0x1b2320,
    roughness: 0.14,
    metalness: 0.52,
    transparent: true,
    opacity: 0.46,
    alphaMap: alphaTex,
    envMapIntensity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pudMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.4), pudMat);
  pudMesh.rotation.x = -Math.PI / 2;
  pudMesh.position.set(-0.2, 0.009, -4.3);
  scene.add(pudMesh);
}
addFloorPuddles();

// ============================================================================
// PROCEDURAL 3D WORLD SIGNAGE (7F UNIT NUMBERS 701-709, 1F EVAC MAP, EXIT SIGN)
// + SUBTLE 3D TARGET HIGHLIGHT MARKER FOR ACTIVE INTERACTION TARGET
// ============================================================================
let worldSignageBuilt = false;
function createTextPlateTexture(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  drawFn(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function buildProceduralWorldSignage(data) {
  if (worldSignageBuilt) return;
  worldSignageBuilt = true;
  const group = new THREE.Group();
  group.name = 'Procedural_Signage_1986';

  // 1) 7F Apartment Corridor Unit Number Plaques (701 .. 709) on every door!
  if (data && Array.isArray(data.unitDoors)) {
    for (const ud of data.unitDoors) {
      const tex = createTextPlateTexture(128, 72, (g, w, h) => {
        g.fillStyle = '#253138';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#9aa69e';
        g.lineWidth = 5;
        g.strokeRect(4, 4, w - 8, h - 8);
        g.fillStyle = '#e8e4d0';
        g.font = 'bold 42px "Consolas", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(ud.unit), w * 0.5, h * 0.54);
      });
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.72,
        metalness: 0.15,
        emissive: new THREE.Color(0x222a26),
        emissiveIntensity: 0.35,
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.135), mat);
      const isNorth = ud.side === 'N';
      plate.position.set(ud.pos[0], 1.72, isNorth ? ud.pos[2] + 0.065 : ud.pos[2] - 0.065);
      plate.rotation.y = isNorth ? 0 : Math.PI;
      group.add(plate);
    }
  }

  // 2) Crisp Illuminated Soviet Evacuation Route Poster Texture (South wall + East bulletin board)
  const evacTex = createTextPlateTexture(256, 192, (g, w, h) => {
    g.fillStyle = '#dfd4b8';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a82c24';
    g.lineWidth = 10;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#a82c24';
    g.fillRect(14, 14, w - 28, 30);
    g.fillStyle = '#f6eedc';
    g.font = 'bold 16px "Consolas", sans-serif';
    g.textAlign = 'center';
    g.fillText('ПЛАН ЭВАКУАЦИИ / EVAC MAP', w * 0.5, 34);
    // Floorplan graphic lines
    g.strokeStyle = '#2d2b24';
    g.lineWidth = 3;
    g.strokeRect(26, 56, w - 52, 92);
    g.strokeRect(94, 56, 68, 44);
    g.strokeStyle = '#c43228';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(128, 78);
    g.lineTo(128, 120);
    g.lineTo(206, 120);
    g.stroke();
    g.fillStyle = '#1f6a40';
    g.fillRect(198, 108, 22, 24);
    g.fillStyle = '#2d2b24';
    g.font = 'bold 13px sans-serif';
    g.fillText('12号棟 避難経路図 [E]', w * 0.5, 172);
  });
  const evacMat = new THREE.MeshStandardMaterial({
    map: evacTex,
    roughness: 0.78,
    metalness: 0.05,
    emissive: new THREE.Color(0x4a3a2c),
    emissiveIntensity: 0.35,
  });
  // Mount right over South-wall Lobby_EvacuationPoster_Face
  const evacSouth = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.74), evacMat);
  evacSouth.position.set(0.0, LOBBY_1F_Y + 1.58, 2.43);
  evacSouth.rotation.y = Math.PI;
  group.add(evacSouth);

  // Also mount a copy cleanly on East-wall Lobby_BulletinBoard_Face so EITHER red board works & looks right!
  const evacEast = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.58), evacMat);
  evacEast.position.set(4.04, LOBBY_1F_Y + 1.54, -3.20);
  evacEast.rotation.y = -Math.PI / 2;
  group.add(evacEast);

  // 3) Glowing Soviet Green Front Exit Sign above 1F Double Doors (ВЫХОД / EXIT → 中庭)
  const exitTex = createTextPlateTexture(256, 72, (g, w, h) => {
    g.fillStyle = '#123824';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7de0a6';
    g.lineWidth = 5;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#d6ffe6';
    g.font = 'bold 28px "Consolas", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ВЫХОД  /  EXIT', w * 0.5, h * 0.52);
  });
  const exitMat = new THREE.MeshStandardMaterial({
    map: exitTex,
    roughness: 0.35,
    emissive: new THREE.Color(0x3a9a64),
    emissiveIntensity: 0.95,
  });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.27), exitMat);
  exitSign.position.set(0.0, LOBBY_1F_Y + 2.38, -8.02);
  exitSign.rotation.y = 0; // faces +Z into 1F Lobby
  group.add(exitSign);

  // 4) Courtyard East Snow Road Signpost pointing clearly toward Tram #127 (X = +514m East!)
  const tramDirTex = createTextPlateTexture(256, 96, (g, w, h) => {
    g.fillStyle = '#252b34';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d4b86a';
    g.lineWidth = 5;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#f2e4b0';
    g.font = 'bold 20px "Consolas", sans-serif';
    g.textAlign = 'center';
    g.fillText('ТРАМВАЙ №8  →', w * 0.5, 34);
    g.fillStyle = '#d6e4dc';
    g.font = 'bold 16px "Yu Gothic UI", sans-serif';
    g.fillText('東の雪道 → 路面電車 (127)', w * 0.5, 68);
  });
  const tramDirMat = new THREE.MeshStandardMaterial({
    map: tramDirTex,
    roughness: 0.55,
    emissive: new THREE.Color(0x463d28),
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
  });
  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.85 })
  );
  signPost.position.set(22.5, GROUND_Y + 1.1, -23.0);
  group.add(signPost);

  const tramSignBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.54), tramDirMat);
  tramSignBoard.position.set(22.5, GROUND_Y + 1.95, -23.0);
  tramSignBoard.rotation.y = -Math.PI * 0.35; // clearly visible from Courtyard looking East!
  group.add(tramSignBoard);

  scene.add(group);
}

// Subtle 3D floating highlight marker shown ONLY on the currently active interactable target
const targetMarkerGroup = new THREE.Group();
targetMarkerGroup.visible = false;
const markerRing = new THREE.Mesh(
  new THREE.RingGeometry(0.11, 0.145, 24),
  new THREE.MeshBasicMaterial({
    color: 0xe8d98c,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthTest: false,
  })
);
const markerDiamond = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.065, 0),
  new THREE.MeshBasicMaterial({
    color: 0xfff2b2,
    transparent: true,
    opacity: 0.88,
    wireframe: true,
    depthTest: false,
  })
);
markerRing.renderOrder = 998;
markerDiamond.renderOrder = 999;
targetMarkerGroup.add(markerRing);
targetMarkerGroup.add(markerDiamond);
scene.add(targetMarkerGroup);

// ============================================================================
// INTERACTIVE HOTSPOTS (INV_01..INV_13 synced from world_map_data.json) & STAIRWELL PORTALS
// ============================================================================
const HOTSPOTS = [
  // --- 7F ROOM 704 (INV_01 .. INV_06) ---
  {
    id: 'INV_01',
    floor: '7F',
    pos: new THREE.Vector3(-0.7, 0.0, -7.25),
    markerPos: new THREE.Vector3(-0.7, 1.15, -7.85),
    radius: 1.85,
    label: '窓の外を眺める',
    title: 'INV_01 // 吹き抜けの窓枠 — PRIPYAT SKYLINE',
    text: 'ガラスの砕け散った窓の向こうに、霧に沈んだ16階建ての団地とソ連の紋章が見える。屋上の看板には「原子を兵士ではなく労働者に」と記されたままだ。',
    gazeMode: 'window',
  },
  {
    id: 'INV_02',
    floor: '7F',
    pos: new THREE.Vector3(0.25, 0.0, -4.3),
    markerPos: new THREE.Vector3(0.25, 0.38, -4.3),
    radius: 1.35,
    label: '錆びた配電盤の蓋を調べる',
    title: 'INV_02 // 錆びた配電盤パネル',
    text: '赤錆と雨水が溜まった重い鉄製の蓋が何枚も重なっている。表面の水たまりが、曇天の灰色の空だけを静かに映し返している。',
  },
  {
    id: 'INV_03',
    floor: '7F',
    pos: new THREE.Vector3(1.15, 0.0, -6.3),
    markerPos: new THREE.Vector3(1.15, 0.28, -6.3),
    radius: 1.40,
    label: '砕けたガラス片を調べる',
    title: 'INV_03 // 割れたソ連製窓ガラス',
    text: '厚手の緑がかったガラス片が床一面に散乱している。外からの爆風か、長い年月の劣化か——踏むたびに鋭い乾いた音が響く。',
  },
  {
    id: 'INV_04',
    floor: '7F',
    pos: new THREE.Vector3(-0.94, 0.0, -4.21),
    markerPos: new THREE.Vector3(-0.94, 0.25, -4.21),
    radius: 1.25,
    label: '剥がれたタイルの窪みを調べる',
    title: 'INV_04 // 欠損した床タイル — 発見アイテム',
    text: '黒く淀んだ雨水の底から、錆びたソ連製の個人線量計バッジを見つけた。日付の刻印は擦り切れているが、まだかすかに針が震えている。',
  },
  {
    id: 'INV_05',
    floor: '7F',
    pos: new THREE.Vector3(-2.55, 0.0, -6.1),
    markerPos: new THREE.Vector3(-2.90, 1.25, -6.1),
    radius: 1.45,
    label: '剥がれた漆喰の壁を調べる',
    title: 'INV_05 // 左壁の剥がれた漆喰',
    text: '雨漏りとカビで崩れ落ちた漆喰の下に、誰かが爪か金属片で刻んだ日付「26.04.86」がかすかに残っている。',
  },
  {
    id: 'INV_06',
    floor: '7F',
    pos: new THREE.Vector3(1.88, 0.0, -3.82),
    markerPos: new THREE.Vector3(2.15, 0.45, -3.82),
    radius: 1.35,
    label: '錆びた鉄管を調べる',
    title: 'INV_06 // 放置された暖房用鉄管',
    text: '壁から引き剥がされた古いスチーム管。冷え切った鉄の匂いと、湿ったコンクリートの臭いが室内に満ちている。',
  },

  // --- 7F APARTMENT CORRIDOR & CENTRAL STAIRWELL (INV_07 .. INV_09 + STAIRS DOWN) ---
  {
    id: 'INV_07',
    floor: '7F',
    pos: new THREE.Vector3(-8.2, 0.0, 0.75),
    markerPos: new THREE.Vector3(-8.2, 1.25, 0.52),
    radius: 1.60,
    label: '702号室の半開きの扉を調べる',
    title: 'INV_07 // 702号室 — 傾いた青い木製扉',
    text: '蝶番が歪んでわずかに開いたままの青いドア。表札は錆びて判読できないが、急いで運び出された荷物の跡が廊下まで続いている。',
  },
  {
    id: 'INV_08',
    floor: '7F',
    pos: new THREE.Vector3(-6.4, 0.0, 0.95),
    markerPos: new THREE.Vector3(-6.4, 0.78, 0.78),
    radius: 1.55,
    label: '置き去りの自転車と段ボールを調べる',
    title: 'INV_08 // 錆びた自転車と荷造り箱',
    text: '壁に立てかけられたままの古いソ連製自転車と、湿気で潰れた段ボール箱。「すぐ戻れる」と信じて置いていった生活の痕跡が残っている。',
  },
  {
    id: 'INV_09',
    floor: '7F',
    pos: new THREE.Vector3(-1.85, 0.0, 2.20),
    markerPos: new THREE.Vector3(-1.85, 1.32, 2.62),
    radius: 1.65,
    label: '半開きのエレベーターを調べる',
    title: 'INV_09 // 停止したエレベーターシャフト',
    text: '鉄扉がわずかにこじ開けられており、暗いシャフトの奥に錆びたワイヤーが垂れ下がっている。階数表示は「7」のまま止まっている。',
  },
  {
    id: 'stairs_down',
    floor: '7F',
    pos: new THREE.Vector3(2.15, 0.0, 3.15),
    markerPos: new THREE.Vector3(2.15, 1.15, 3.55),
    radius: 1.45,
    label: '中央階段で1階ロビーへ降りる (7F → 1F)',
    isPortal: true,
    targetFloor: '1F',
    targetPos: new THREE.Vector3(1.45, LOBBY_1F_Y, 0.65),
    targetYaw: Math.PI,
    targetOrbitYaw: 0.0,
    targetOrbitPitch: 0.14,
    fadeText: 'BUILDING 12 — 1F ENTRANCE LOBBY',
    goingDown: true,
  },

  // --- 1F ENTRANCE LOBBY (INV_10 .. INV_11 + STAIRS UP + FRONT EXIT GUIDE) ---
  {
    id: 'INV_10',
    floor: '1F',
    pos: new THREE.Vector3(-3.60, LOBBY_1F_Y, -3.05),
    markerPos: new THREE.Vector3(-3.95, LOBBY_1F_Y + 1.38, -3.05),
    radius: 1.90,
    label: '集合郵便受けを調べる',
    title: 'INV_10 // 1階ロビー — 青い集合郵便受け',
    text: '全住戸分の青い金属製郵便受けが並んでいる。704号室の箱には、1986年4月27日付の避難通知ビラが黄ばんだまま挟まっていた。',
  },
  {
    id: 'INV_11',
    floor: '1F',
    pos: new THREE.Vector3(0.0, LOBBY_1F_Y, 2.15),
    markerPos: new THREE.Vector3(0.0, LOBBY_1F_Y + 1.54, 2.40),
    altPoints: [
      {
        pos: new THREE.Vector3(3.68, LOBBY_1F_Y, -3.20),
        markerPos: new THREE.Vector3(4.00, LOBBY_1F_Y + 1.52, -3.20),
      },
    ],
    radius: 2.15,
    label: '避難経路図ポスターを調べる（マップ記録）',
    title: 'INV_11 // 12号棟 避難経路図 — マップ記録完了',
    text: '色褪せた赤い枠の避難経路図だ。7階全住戸・中央階段室・エレベーター・1階ロビーと中庭の配置を手元のマップに記録した。（[Tab] または MAPボタンで各階の平面図を確認できます）',
    recordsEvacMap: true,
  },
  {
    id: 'stairs_up',
    floor: '1F',
    pos: new THREE.Vector3(2.15, LOBBY_1F_Y, 3.25),
    markerPos: new THREE.Vector3(2.15, LOBBY_1F_Y + 1.15, 3.65),
    radius: 1.35,
    label: '中央階段で7階廊下へ戻る (1F → 7F)',
    isPortal: true,
    targetFloor: '7F',
    targetPos: new THREE.Vector3(1.45, 0.0, 1.40),
    targetYaw: Math.PI,
    targetOrbitYaw: 0.0,
    targetOrbitPitch: 0.16,
    fadeText: 'BUILDING 12 — 7F CORRIDOR',
    goingDown: false,
  },
  {
    id: 'exit_courtyard',
    floor: '1F',
    pos: new THREE.Vector3(0.0, LOBBY_1F_Y, -7.55),
    markerPos: new THREE.Vector3(0.0, LOBBY_1F_Y + 1.45, -8.10),
    radius: 1.85,
    label: '正面出口から中庭へ出る (EXIT)',
    isPortal: true,
    isExitGuide: true,
    targetFloor: '1F',
    targetPos: new THREE.Vector3(0.0, GROUND_Y, -10.8),
    targetYaw: Math.PI,
    targetOrbitYaw: 0.0,
    targetOrbitPitch: 0.10,
    fadeText: 'BUILDING 12 — COURTYARD',
    goingDown: false,
  },

  // --- EXTERIOR PRIPYAT COURTYARD (INV_12 .. INV_13) ---
  {
    id: 'INV_12',
    floor: '1F',
    pos: new THREE.Vector3(-8.8, GROUND_Y, -35.0),
    markerPos: new THREE.Vector3(-8.8, GROUND_Y + 1.15, -35.0),
    radius: 3.4,
    label: '朽ちた中庭の遊具残骸を調べる',
    title: 'INV_12 // 壊れたブランコとシーソーの残骸',
    text: '鎖の切れたブランコと傾いたシーソーが赤錆に覆われて佇んでいる。かつて子どもたちの声が響いていた中庭は、今や風の音だけが残る。',
  },
  {
    id: 'INV_13',
    floor: '1F',
    pos: new THREE.Vector3(0.0, GROUND_Y, -22.0),
    markerPos: new THREE.Vector3(0.0, GROUND_Y + 1.50, -20.5),
    radius: 3.2,
    label: '9階建て12号棟を見上げる',
    title: 'INV_13 // 12号棟 9階建て集合住宅 — 704号室',
    text: '灰色の巨大な9階建て集合住宅が頭上にそびえ立つ。7階中央にぽっかりと空いたガラスのない開口部——ついさっきまで自分が目を覚ました704号室だ。',
    gazeMode: 'bldg12',
  },
  // --- TRAM AVENUE (LINE 8 / TRAM #127) ---
  {
    id: 'TRAM_127',
    floor: '1F',
    pos: new THREE.Vector3(TRAM_X, GROUND_Y, TRAM_Z + 7.8),
    markerPos: new THREE.Vector3(TRAM_X, GROUND_Y + 1.85, TRAM_Z + 5.4),
    radius: 4.5,
    isBonus: true,
    label: '8番路面電車（127号車）を調べる',
    title: 'LINE 8 // 127号車 — 停車した路面電車',
    text: '夕闇の雪道に8番系統・127号車の路面電車が静かに停まっている。曇った後部窓の向こうに暖かな室内灯と乗客の影が滲み、架線の向こうでは信号機と遠くのテールランプだけが光っている。',
    gazeMode: 'tram',
  },
];

const TOTAL_EXAMINABLE = HOTSPOTS.filter((h) => !h.isPortal && !h.isBonus).length;
if (totalCountEl) totalCountEl.textContent = String(TOTAL_EXAMINABLE);
const examinedSet = new Set();

// ============================================================================
// GAME STATE & MULTI-ZONE COLLISION / CAMERA SYSTEM
// ============================================================================
const CAM_MODES = ['FOLLOW', 'PS2 FIXED', 'SHOULDER', 'FIRST PERSON'];

const FIXED_CAMS = {
  ROOM_MAIN:    { pos: new THREE.Vector3(-0.28, 1.12, -1.95), look: new THREE.Vector3(-0.18, 0.72, -8.0), fov: 50 },
  ROOM_PARAPET: { pos: new THREE.Vector3( 1.95, 1.55, -6.65), look: new THREE.Vector3(-1.10, 1.10, -7.2), fov: 48 },
  ROOM_PUDDLE:  { pos: new THREE.Vector3( 1.75, 0.48, -2.55), look: new THREE.Vector3(-0.75, 0.92, -6.2), fov: 52 },
  ROOM_DOOR:    { pos: new THREE.Vector3(-2.35, 2.25, -2.45), look: new THREE.Vector3( 0.00, 1.10,  1.2), fov: 56 },
  CORR_WEST:    { pos: new THREE.Vector3(-15.5, 2.25,  1.95), look: new THREE.Vector3( 0.00, 1.15,  1.4), fov: 56 },
  CORR_CENTER:  { pos: new THREE.Vector3( 0.00, 2.25,  2.35), look: new THREE.Vector3( 0.00, 1.10,  0.5), fov: 56 },
  CORR_EAST:    { pos: new THREE.Vector3( 15.5, 2.25,  1.95), look: new THREE.Vector3( 0.00, 1.15,  1.4), fov: 56 },
  LOBBY_1F:     { pos: new THREE.Vector3(-3.60, LOBBY_1F_Y + 2.25, 1.80), look: new THREE.Vector3( 0.20, LOBBY_1F_Y + 1.15, -8.5), fov: 56 },
  EXT_FACADE:   { pos: new THREE.Vector3( 11.5, GROUND_Y + 2.20, -26.5), look: new THREE.Vector3( 0.00, GROUND_Y + 6.50, -8.4), fov: 58 },
  EXT_BOULEVARD:{ pos: new THREE.Vector3( 8.20, GROUND_Y + 3.40, -34.0), look: new THREE.Vector3(-3.50, GROUND_Y + 2.20, -75.0), fov: 52 },
  EXT_TRAM:     { pos: new THREE.Vector3(TRAM_X - 2.3, GROUND_Y + 1.55, TRAM_Z + 15.2), look: new THREE.Vector3(TRAM_X + 3.4, GROUND_Y + 2.15, TRAM_Z - 4.0), fov: 46 },
};

const state = {
  started: false,
  menuOpen: false,
  mapOpen: false,
  mapViewFloor: '7F',
  evacMapRecorded: false,
  mode: 'wakeup',        // 'wakeup' | 'play' | 'gaze' | 'transition'
  gazeType: 'window',    // 'window' | 'bldg12' | 'tower16'
  floor: '7F',           // '7F' | '1F'
  zone: 'ROOM_704',      // 'ROOM_704' | 'CORRIDOR_7F' | 'LOBBY_1F' | 'EXTERIOR'
  camModeIdx: 0,
  ps2Filter: true,
  flashlightOn: false,
  dialogueOpen: false,
  typewriterFull: '',
  typewriterIdx: 0,
  typewriterTimer: 0,
  yaw: Math.PI,
  camOrbitYaw: 0.18,
  camOrbitPitch: 0.22,
  camDist: 2.55,
  camActualDist: 2.55,
  walkPhase: 0,
  stepAccum: 0,
  idleTime: 0,
  activeHotspot: null,
  activeTargetWorldPos: new THREE.Vector3(),
  portalCooldown: 0,
  moveRefYaw: null,
  lastAutoSaveAt: 0,
  shiftHeld: false,
  autoRun: false,
  doubleTapRun: false,
  lastWTap: 0,
  runBlend: 0,
  runFovBoost: 0,
  stamina: 100,
  exhausted: false,
  breathTimer: 0,
};

const visitedZones = new Set(['MAP_7F_Room704']);
let worldMapData = null;
const cameraColBoxes = []; // THREE.Box3[] populated from COL_* + ceilings/fixtures for camera anti-clipping!
const losWallBoxes = [];   // Vertical wall/obstacle Box3[] used for Line-of-Sight prompt occlusion!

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
let activeCharCfg = null;
let bones = {};
let idleBoneQuats = {};
let boneAxes = {};
let standUpGroundedY = 0.038;
let uprightGroundedY = 0.0;

// Rigged Playable Character Roster (all verified rigged Mixamo FBXs!)
const CHARACTER_ROSTER = [
  {
    id: 'default',
    name: 'SURVIVOR 01',
    desc: '初期キャラ（起き上がり演出）',
    url: './assets/character.glb',
    thumb: './assets/thumb_default.png',
    hasWakeup: true,
  },
  {
    id: 'blackdress',
    name: 'BLACK DRESS',
    desc: '黒ドレスの少女',
    url: './assets/char_blackdress.glb',
    thumb: './assets/thumb_blackdress.png',
    hasWakeup: false,
  },
  {
    id: 'sentinel',
    name: 'SENTINEL',
    desc: '荒野の番人',
    url: './assets/char_sentinel.glb',
    thumb: './assets/thumb_sentinel.png',
    hasWakeup: false,
  },
  {
    id: 'skullwing',
    name: 'SKULLWING',
    desc: 'スカルウィング',
    url: './assets/char_skullwing.glb',
    thumb: './assets/thumb_skullwing.png',
    hasWakeup: false,
  },
];
const charCache = new Map();
let selectedCharId = 'default';
let pendingCharToken = 0;

// ============================================================================
// ZONE & WATERTIGHT COLLISION SOLVER
// ============================================================================
function getCurrentZone(x, z, floor) {
  if (floor === '7F') {
    if (z < 0.25) return 'ROOM_704';
    return 'CORRIDOR_7F';
  }
  if (z > -8.60 && Math.abs(x) < 4.55) return 'LOBBY_1F';
  return 'EXTERIOR';
}

function markVisitedZone(x, z, floor) {
  if (floor === '7F') {
    if (z < 0.25) visitedZones.add('MAP_7F_Room704');
    else if (z > 2.35 && x > -0.6) visitedZones.add('MAP_7F_Stairwell');
    else if (z > 2.0 && x <= -0.6 && x > -4.2) visitedZones.add('MAP_7F_ElevatorHall');
    else visitedZones.add('MAP_7F_Corridor');
  } else {
    if (z > 2.40 && Math.abs(x) < 4.5) visitedZones.add('MAP_1F_Stairwell');
    else if (z > -8.60 && Math.abs(x) < 4.55) visitedZones.add('MAP_1F_Lobby');
    else visitedZones.add('MAP_Courtyard');
  }
}

// Exterior Building & Obstacle AABB Colliders (populated dynamically from pripyat_world.glb + verified exact fallbacks!)
const exteriorColliders = [
  { name: 'Pripyat_16Story_Tower',        minX: -30.31, maxX:  -1.69, minZ: -167.56, maxZ: -148.44 },
  { name: 'Pripyat_9Story_LongBlock',     minX:  -5.56, maxX:  73.56, minZ: -174.06, maxZ: -157.94 },
  { name: 'Pripyat_9Story_LeftWing',      minX: -18.56, maxX:   8.56, minZ: -181.56, maxZ: -166.44 },
  { name: 'Pripyat_FarLeft_Block_A',      minX: -66.54, maxX: -37.46, minZ: -191.54, maxZ: -178.46 },
  { name: 'Pripyat_FarLeft_Block_B',      minX: -93.54, maxX: -62.46, minZ: -216.54, maxZ: -203.46 },
];

function buildExteriorCollidersFromScene(root) {
  const buildingPrefixes = [
    'Pripyat_16Story_Tower',
    'Pripyat_9Story_LongBlock',
    'Pripyat_9Story_LeftWing',
    'Pripyat_FarLeft_',
    'Tram_Body_',
    'Car_DistantTaillights',
    'Route_LowBuilding_',
    'Distant_TramBuilding_',
  ];
  const propPrefixes = [
    'Courtyard_Bench_',
    'Courtyard_Playground_',
    'Courtyard_StreetLamp_',
    'Courtyard_Bollard_',
    'Courtyard_DeadTree_',
    'Lobby_ExteriorCanopy_Pillar',
    'Lobby_1F_EntranceDoor_',
    'Signal_TrafficLight_',
    'Pole_Tram_',
    'Pole_Route_',
    'Route_StreetLamp_',
    'Route_DeadTree_',
  ];

  root.updateMatrixWorld(true);
  const extracted = [];
  const box = new THREE.Box3();

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const isBldg = buildingPrefixes.some((p) => obj.name.startsWith(p));
    const isProp = propPrefixes.some((p) => obj.name.startsWith(p));
    if (!isBldg && !isProp) return;

    box.setFromObject(obj);
    if (!Number.isFinite(box.min.x)) return;
    if (box.min.y > GROUND_Y + 2.5) return;

    const pad = isBldg ? 0.48 : (obj.name.startsWith('Courtyard_Playground_') || obj.name.startsWith('Courtyard_Bench_') ? 0.38 : 0.28);
    extracted.push({
      name: obj.name,
      minX: box.min.x - pad,
      maxX: box.max.x + pad,
      minZ: box.min.z - pad,
      maxZ: box.max.z + pad,
    });
    // Also register large exterior buildings into 3D camera collision boxes!
    if (isBldg) {
      cameraColBoxes.push(box.clone());
    }
  });

  if (extracted.length > 0) {
    exteriorColliders.length = 0;
    exteriorColliders.push(...extracted);
  }
}

function buildCameraCollidersFromMapData(data) {
  if (!data || !Array.isArray(data.colBoxes)) return;
  for (const c of data.colBoxes) {
    // Include ALL structural COL_* wall/floor/exterior boxes for crisp camera anti-clipping!
    if (c.name.startsWith('COL_Stair_Ramp') || c.name.startsWith('COL_Stair_HalfLand')) continue;
    if (c.name.startsWith('COL_Courtyard_Bench') || c.name.startsWith('COL_Courtyard_Seesaw')) continue;
    const b = new THREE.Box3(
      new THREE.Vector3(c.minX, c.minY, c.minZ),
      new THREE.Vector3(c.maxX, c.maxY, c.maxZ)
    );
    cameraColBoxes.push(b);
    // Register vertical walls/shafts (not floor slabs) into LOS blocker list so prompts NEVER fire through walls!
    if (!c.name.includes('_Floor_') && !c.name.includes('_Ground')) {
      losWallBoxes.push(b);
    }
  }
  // Add explicit 7F & 1F ceiling slabs so camera never clips upward through ceilings!
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-18.2, 2.65, -8.6), new THREE.Vector3(18.2, 3.45, 6.1)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-4.6, LOBBY_1F_Y + 2.65, -8.6), new THREE.Vector3(4.6, LOBBY_1F_Y + 3.45, 6.1)));
  // Room 704 exterior front wall pier flanks (leaving open blown-out window clear!)
  const wL = new THREE.Box3(new THREE.Vector3(-3.5, 0.0, -8.55), new THREE.Vector3(-2.62, 3.2, -7.95));
  const wR = new THREE.Box3(new THREE.Vector3( 1.88, 0.0, -8.55), new THREE.Vector3( 3.50, 3.2, -7.95));
  const wT = new THREE.Box3(new THREE.Vector3(-3.5, 2.75, -8.55), new THREE.Vector3( 3.50, 3.3, -7.95));
  cameraColBoxes.push(wL, wR, wT);
  losWallBoxes.push(wL, wR);
  // 1F Lobby Blue Cluster Mailboxes & East Bulletin Board volumes so cameras/FP NEVER clip inside them!
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-4.45, LOBBY_1F_Y, -4.65), new THREE.Vector3(-3.76, LOBBY_1F_Y + 2.35, -1.45)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(3.96, LOBBY_1F_Y, -4.10), new THREE.Vector3(4.45, LOBBY_1F_Y + 2.35, -2.30)));
}

function isWalkable(x, z, floor) {
  if (floor === '7F') {
    // 1. Room 704 interior
    if (x >= -2.52 && x <= 2.52 && z >= -7.38 && z <= -0.35) return true;
    // 2. Room 704 back doorway pass-through (Boolean opening X: -0.55..+0.55)
    if (x >= -0.38 && x <= 0.38 && z >= -0.55 && z <= 0.90) return true;
    // 3. Full 35m 7F Apartment Corridor (X: -16.95..+16.95, Z: 0.80..2.26)
    if (x >= -16.95 && x <= 16.95 && z >= 0.80 && z <= 2.26) return true;
    // 4. 7F Central Stairwell landing alcove (South of corridor, X: -0.10..+3.80, Z: 2.15..3.32)
    if (x >= -0.10 && x <= 3.80 && z >= 2.15 && z <= 3.32) return true;
    return false;
  }

  // floor === '1F' (1F Entrance Lobby + Open Double Doors + Courtyard + Full Pripyat District!)
  // 1. 1F Entrance Lobby interior (West bound -3.60 keeps safe clearance from blue mailboxes at X=-4.06!)
  if (x >= -3.60 && x <= 3.72 && z >= -8.02 && z <= 2.32) return true;
  // 2. 1F Central Stairwell landing alcove
  if (x >= -0.10 && x <= 3.80 && z >= 2.22 && z <= 3.40) return true;
  // 3. 1F Wide Double-Door Entrance pass-through (X: -1.16..+1.16, Z: -9.85..-7.85)
  if (x >= -1.16 && x <= 1.16 && z >= -9.85 && z <= -7.85) return true;

  // 4. Explorable Pripyat Courtyard, East Snow Road, & Tram Avenue (#127)!
  const inCourtyard   = (x >= -98.0 && x <= 88.0 && z >= -224.0 && z <= 28.0);
  const inEastRoad    = (x >= 20.0 && x <= 536.0 && z >= -34.2 && z <= -18.8);
  const inTramAvenue  = (x >= 488.0 && x <= 546.0 && z >= -188.0 && z <= -22.0);
  if (inCourtyard || inEastRoad || inTramAvenue) {
    // Collide against Building 12's full 36m x 14.5m exterior footprint everywhere outside the front entrance!
    if (x > -18.55 && x < 18.55 && z > -9.25 && z < 6.45) return false;
    // Collide against ALL exterior buildings, tram body, parked car, poles & props!
    for (let i = 0; i < exteriorColliders.length; i++) {
      const c = exteriorColliders[i];
      if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return false;
    }
    return true;
  }
  return false;
}

function getFloorHeightY(x, z, floor) {
  if (floor === '7F') return 0.0;
  // Raised 14cm snowy sidewalk on East side of Tram Avenue!
  if (x >= TRAM_X + 3.25 && x <= TRAM_X + 10.65 && z >= -192.0 && z <= -22.0) {
    return GROUND_Y + 0.145;
  }
  // Smooth ramp down the 2 concrete porch steps from 1F Lobby (-18.60) to Courtyard (-18.90)!
  if (z >= -8.40 && Math.abs(x) < 4.5) return LOBBY_1F_Y;
  if (z <= -10.10 || Math.abs(x) >= 4.5) return GROUND_Y;
  const t = THREE.MathUtils.clamp((-z - 8.40) / 1.70, 0, 1);
  return THREE.MathUtils.lerp(LOBBY_1F_Y, GROUND_Y, t);
}

function getZoneDisplayName(zone) {
  switch (zone) {
    case 'ROOM_704':    return '1986 — BLDG 12 // 7F ROOM 704';
    case 'CORRIDOR_7F': return '1986 — BLDG 12 // 7F CORRIDOR';
    case 'LOBBY_1F':    return '1986 — BLDG 12 // 1F LOBBY';
    case 'EXTERIOR': {
      if (playerRoot.position.x > 460.0) return '1986 — TRAM AVENUE // LINE 8 (#127)';
      if (playerRoot.position.x > 45.0)  return '1986 — EAST SNOW ROAD → TRAM';
      return playerRoot.position.z < -115.0
        ? '1986 — 16F SOVIET EMBLEM PLAZA'
        : '1986 — BLDG 12 COURTYARD';
    }
    default:            return '1986 — BUILDING 12';
  }
}

function getCurrentObjectiveText() {
  if (state.zone === 'ROOM_704') {
    return '704号室の背面ドアから7F廊下へ出る';
  }
  if (state.zone === 'CORRIDOR_7F') {
    return '中央階段（704向かい右奥）から1Fロビーへ降りる';
  }
  if (state.zone === 'LOBBY_1F') {
    if (!state.evacMapRecorded) {
      return '1Fロビーの避難経路図を調べ、正面出口（EXIT）から中庭へ出る';
    }
    return '正面出口（EXIT）から中庭（COURTYARD）へ出る';
  }
  if (playerRoot.position.x > 460.0) {
    return '8番路面電車（127号車）周辺を探索する';
  }
  if (playerRoot.position.x > 45.0) {
    const rem = Math.max(0, Math.round(TRAM_X - playerRoot.position.x));
    return `東の雪道を直進し、8番路面電車（127号車）へ向かう（残り約${rem}m）`;
  }
  if (examinedSet.size >= TOTAL_EXAMINABLE) {
    return '東の雪道（→）から8番路面電車へ向かう／自由に探索可能';
  }
  return `中庭を探索／東の雪道（→）から路面電車へ（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
}

function updateObjectiveHUD() {
  if (!hudObjectiveText) return;
  const txt = getCurrentObjectiveText();
  if (hudObjectiveText.textContent !== txt) {
    hudObjectiveText.textContent = txt;
  }
}

// ============================================================================
// LOAD WORLD & DYNAMIC RIGGED CHARACTER ROSTER
// ============================================================================
const loader = new GLTFLoader();
let worldLoaded = false;
let charLoaded = false;

function updateProgress(pct, msg) {
  loadingBar.style.width = `${pct}%`;
  loadingStatus.textContent = msg;
}

// ============================================================================
// VERSIONED SAVE / CONTINUE SYSTEM (localStorage)
// ============================================================================
const SAVE_KEY = 'game_1986_save_v1';
const SAVE_VERSION = 1;

function loadSaveData() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || data.version !== SAVE_VERSION) return null;
    if (!Array.isArray(data.pos) || data.pos.length !== 3) return null;
    if (!data.pos.every((v) => typeof v === 'number' && Number.isFinite(v))) return null;
    if (data.floor !== '7F' && data.floor !== '1F') return null;
    return data;
  } catch {
    return null;
  }
}

function saveGameState(force = false) {
  if (!state.started) return;
  const now = performance.now();
  if (!force && now - state.lastAutoSaveAt < 3500) return;
  state.lastAutoSaveAt = now;
  try {
    const payload = {
      version: SAVE_VERSION,
      savedAt: Date.now(),
      examined: Array.from(examinedSet),
      evacMapRecorded: !!state.evacMapRecorded,
      visitedZones: Array.from(visitedZones),
      floor: state.floor,
      zone: state.zone,
      pos: [
        Number(playerRoot.position.x.toFixed(3)),
        Number(playerRoot.position.y.toFixed(3)),
        Number(playerRoot.position.z.toFixed(3)),
      ],
      yaw: Number(state.yaw.toFixed(4)),
      camOrbitYaw: Number(state.camOrbitYaw.toFixed(4)),
      camOrbitPitch: Number(state.camOrbitPitch.toFixed(4)),
      charId: selectedCharId,
      camModeIdx: state.camModeIdx,
      ps2Filter: !!state.ps2Filter,
      flashlightOn: !!state.flashlightOn,
      muted: !!audio.muted,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore private-mode / quota errors safely
  }
}

function clearSaveData() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {}
}

function formatSaveSummary(save) {
  if (!save) return 'セーブデータなし';
  const count = Array.isArray(save.examined) ? save.examined.length : 0;
  const zoneMap = {
    ROOM_704: '7F ROOM 704',
    CORRIDOR_7F: '7F CORRIDOR',
    LOBBY_1F: '1F LOBBY',
    EXTERIOR: 'COURTYARD',
  };
  const zLabel = zoneMap[save.zone] || save.floor;
  return `${zLabel} / 調査 ${count}/${TOTAL_EXAMINABLE}`;
}

function syncAudioButtonsUI() {
  const isMuted = !!audio.muted;
  const label = isMuted ? 'SFX: OFF' : 'SFX: ON';
  if (btnTouchMute) {
    btnTouchMute.textContent = label;
    btnTouchMute.classList.toggle('active', !isMuted);
  }
  if (hudSfxChip) {
    hudSfxChip.textContent = `[M] ${label}`;
  }
}

function syncMapStatusUI() {
  if (hudMapStatus) {
    hudMapStatus.textContent = state.evacMapRecorded ? '記録済' : '未記録';
    hudMapStatus.classList.toggle('recorded', !!state.evacMapRecorded);
  }
  if (btnTouchMap) {
    btnTouchMap.textContent = state.evacMapRecorded ? 'MAP: 済' : 'MAP: 未';
    btnTouchMap.classList.toggle('active', !!state.evacMapRecorded);
  }
}

function applySavedSettingsToHUD() {
  hudCam.textContent = 'CAM: ' + CAM_MODES[state.camModeIdx];
  hudPs2.textContent = 'PS2: ' + (state.ps2Filter ? 'ON' : 'OFF');
  canvas.style.imageRendering = state.ps2Filter ? 'pixelated' : 'auto';
  if (btnTouchPs2) btnTouchPs2.classList.toggle('active', state.ps2Filter);
  hudLight.textContent = 'LIGHT: ' + (state.flashlightOn ? 'ON' : 'OFF');
  if (btnTouchLight) btnTouchLight.classList.toggle('active', state.flashlightOn);
  foundCountEl.textContent = String(examinedSet.size);
  syncMapStatusUI();
  syncAudioButtonsUI();
  if (hudLocText) hudLocText.textContent = getZoneDisplayName(state.zone);
  updateObjectiveHUD();
}

function resetGameToNewState() {
  examinedSet.clear();
  visitedZones.clear();
  visitedZones.add('MAP_7F_Room704');
  state.evacMapRecorded = false;
  state.floor = '7F';
  state.zone = 'ROOM_704';
  state.camModeIdx = 0;
  state.ps2Filter = true;
  state.flashlightOn = false;
  state.autoRun = false;
  state.stamina = 100;
  state.exhausted = false;
  state.portalCooldown = 0;
  state.moveRefYaw = null;
  playerRoot.position.set(-1.12, 0.0, -6.72);
  state.yaw = Math.PI * 0.88;
  playerRoot.rotation.y = state.yaw;
  state.camOrbitYaw = 0.18;
  state.camOrbitPitch = 0.22;
  state.camDist = 2.55;
  state.camActualDist = 2.55;
  if (btnTouchRun) btnTouchRun.classList.remove('active');
  applySavedSettingsToHUD();
}

function restoreFromSaveData(save) {
  examinedSet.clear();
  if (Array.isArray(save.examined)) {
    for (const id of save.examined) examinedSet.add(id);
  }
  visitedZones.clear();
  if (Array.isArray(save.visitedZones) && save.visitedZones.length > 0) {
    for (const z of save.visitedZones) visitedZones.add(z);
  } else {
    visitedZones.add('MAP_7F_Room704');
  }
  state.evacMapRecorded = !!save.evacMapRecorded;
  state.floor = save.floor === '1F' ? '1F' : '7F';
  let [sx, sy, sz] = save.pos;
  if (!isWalkable(sx, sz, state.floor)) {
    if (state.floor === '1F') { sx = 0.0; sz = -2.0; sy = LOBBY_1F_Y; }
    else { sx = -1.12; sz = -6.72; sy = 0.0; }
  } else {
    sy = getFloorHeightY(sx, sz, state.floor);
  }
  playerRoot.position.set(sx, sy, sz);
  state.zone = getCurrentZone(sx, sz, state.floor);
  state.yaw = Number.isFinite(save.yaw) ? save.yaw : Math.PI;
  playerRoot.rotation.y = state.yaw;
  state.camOrbitYaw = Number.isFinite(save.camOrbitYaw) ? save.camOrbitYaw : 0.18;
  state.camOrbitPitch = Number.isFinite(save.camOrbitPitch) ? THREE.MathUtils.clamp(save.camOrbitPitch, -0.5, 0.72) : 0.20;
  state.camModeIdx = Number.isInteger(save.camModeIdx) && save.camModeIdx >= 0 && save.camModeIdx < CAM_MODES.length ? save.camModeIdx : 0;
  state.ps2Filter = typeof save.ps2Filter === 'boolean' ? save.ps2Filter : true;
  state.flashlightOn = !!save.flashlightOn;
  state.portalCooldown = 1.2;
  state.moveRefYaw = null;
  if (typeof save.muted === 'boolean') {
    audio.setMuted(save.muted);
  }
  applySavedSettingsToHUD();
}

function updateTitleButtonsUI() {
  const ready = worldLoaded && charLoaded;
  const save = loadSaveData();
  if (newGameConfirm) newGameConfirm.classList.add('hidden');

  if (state.menuOpen && state.started) {
    if (continueBtn) {
      continueBtn.disabled = !ready;
      continueBtn.childNodes[0].nodeValue = 'RESUME ';
    }
    if (continueMeta) continueMeta.textContent = '探索に戻る';
    if (startBtn) {
      startBtn.disabled = !ready;
      startBtn.textContent = 'NEW GAME';
    }
    return;
  }

  if (continueBtn) {
    continueBtn.disabled = !ready || !save;
    continueBtn.childNodes[0].nodeValue = 'CONTINUE ';
  }
  if (continueMeta) {
    continueMeta.textContent = formatSaveSummary(save);
  }
  if (startBtn) {
    startBtn.disabled = !ready;
    startBtn.textContent = 'NEW GAME';
  }
}

function checkReady() {
  if (worldLoaded && charLoaded) {
    const label = activeCharCfg ? activeCharCfg.name : 'CHARACTER';
    updateProgress(100, `準備完了 [${label}] — 選択して開始`);
  }
  updateTitleButtonsUI();
}

// Pre-select saved character if save exists on initial boot
const _bootSave = loadSaveData();
if (_bootSave && typeof _bootSave.charId === 'string' && CHARACTER_ROSTER.some((c) => c.id === _bootSave.charId)) {
  selectedCharId = _bootSave.charId;
}

function renderCharacterSelector() {
  if (!charSelectGrid) return;
  charSelectGrid.innerHTML = '';
  for (const cfg of CHARACTER_ROSTER) {
    const card = document.createElement('div');
    card.className = 'char-card' + (cfg.id === selectedCharId ? ' selected' : '');
    card.dataset.charId = cfg.id;
    card.innerHTML = `
      <span class="char-badge">SELECT</span>
      <div class="char-thumb-wrap">
        <img class="char-thumb" src="${cfg.thumb}" alt="${cfg.name}" />
      </div>
      <div class="char-name">${cfg.name}</div>
      <div class="char-desc">${cfg.desc}</div>
    `;
    card.addEventListener('click', () => {
      if (cfg.id === selectedCharId && charLoaded) return;
      selectCharacter(cfg.id);
      if (audio.started) audio.playClick(true);
    });
    charSelectGrid.appendChild(card);
  }
}

function updateSelectedCardUI() {
  if (!charSelectGrid) return;
  for (const el of charSelectGrid.querySelectorAll('.char-card')) {
    el.classList.toggle('selected', el.dataset.charId === selectedCharId);
  }
}

function activateLoadedCharacter(entry, cfg) {
  // Detach previous character cleanly
  if (charModel && charModel.parent === playerRoot) {
    playerRoot.remove(charModel);
  }

  activeCharCfg = cfg;
  charModel = entry.scene;
  bones = entry.bones;
  idleBoneQuats = entry.idleBoneQuats;
  boneAxes = entry.boneAxes;
  mixer = entry.mixer;
  standUpAction = entry.standUpAction;
  uprightGroundedY = entry.uprightGroundedY;

  playerRoot.add(charModel);

  if (cfg.hasWakeup && standUpAction && mixer && !state.started) {
    standUpAction.reset();
    standUpAction.play();
    standUpAction.time = 0.0;
    mixer.update(0);
    charModel.position.y = standUpGroundedY;
  } else {
    if (standUpAction && mixer) {
      standUpAction.reset();
      standUpAction.play();
      standUpAction.time = cfg.hasWakeup ? Math.min(standUpAction.getClip().duration - 0.05, 4.92) : 0.0;
      standUpAction.paused = true;
      mixer.update(0);
    }
    charModel.position.y = uprightGroundedY;
  }

  if (!state.started) {
    playerRoot.rotation.y = Math.PI * 0.88;
    state.yaw = playerRoot.rotation.y;
  }

  charLoaded = true;
  checkReady();
}

function buildCharacterEntry(gltf, cfg) {
  const model = gltf.scene;
  const charBones = {};
  model.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
    }
    if (obj.isBone) {
      charBones[obj.name] = obj;
    }
  });

  // Temporarily attach under neutral upright transform (rotY = 0, facing +Z!) to sample exact bone axes & grounding!
  const tempRoot = new THREE.Group();
  tempRoot.add(model);
  tempRoot.updateMatrixWorld(true);

  let charMixer = null;
  let charAction = null;
  if (gltf.animations && gltf.animations.length > 0) {
    charMixer = new THREE.AnimationMixer(model);
    const clip = gltf.animations[0];
    charAction = charMixer.clipAction(clip);
    charAction.setLoop(THREE.LoopOnce, 1);
    charAction.clampWhenFinished = true;
    charAction.play();
    charAction.time = cfg.hasWakeup ? Math.min(clip.duration - 0.05, 4.92) : 0.0;
    charMixer.update(0);
  }
  tempRoot.updateMatrixWorld(true);

  // Capture upright idle quaternions AND exact world-to-bone-local axes (+X=Left, +Y=Up, +Z=Forward)!
  const charIdleQuats = {};
  const charBoneAxes = {};
  const qWorld = new THREE.Quaternion();
  const qInv = new THREE.Quaternion();
  for (const [bname, bone] of Object.entries(charBones)) {
    charIdleQuats[bname] = bone.quaternion.clone();
    bone.getWorldQuaternion(qWorld);
    qInv.copy(qWorld).invert();
    charBoneAxes[bname] = {
      left: new THREE.Vector3(1, 0, 0).applyQuaternion(qInv).normalize(),
      up:   new THREE.Vector3(0, 1, 0).applyQuaternion(qInv).normalize(),
      fwd:  new THREE.Vector3(0, 0, 1).applyQuaternion(qInv).normalize(),
    };
  }

  // Measure ground offset cleanly in upright standing pose
  let groundedY = 0.0;
  if (cfg.hasWakeup) {
    const lFoot = charBones['mixamorigLeftFoot'] || charBones['mixamorig:LeftFoot'];
    const rFoot = charBones['mixamorigRightFoot'] || charBones['mixamorig:RightFoot'];
    if (lFoot && rFoot) {
      const pL = new THREE.Vector3();
      const pR = new THREE.Vector3();
      lFoot.getWorldPosition(pL);
      rFoot.getWorldPosition(pR);
      groundedY = -(Math.min(pL.y, pR.y) - 0.075);
    }
  } else {
    // New normalized FBX characters already have feet at Y = 0.0; verify via bounding box
    const box = new THREE.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) {
      groundedY = -box.min.y;
    }
  }

  tempRoot.remove(model);
  return {
    scene: model,
    bones: charBones,
    idleBoneQuats: charIdleQuats,
    boneAxes: charBoneAxes,
    mixer: charMixer,
    standUpAction: charAction,
    uprightGroundedY: groundedY,
  };
}

function selectCharacter(id) {
  const cfg = CHARACTER_ROSTER.find((c) => c.id === id) || CHARACTER_ROSTER[0];
  selectedCharId = cfg.id;
  updateSelectedCardUI();

  if (charCache.has(cfg.id)) {
    activateLoadedCharacter(charCache.get(cfg.id), cfg);
    return;
  }

  const token = ++pendingCharToken;
  charLoaded = false;
  if (startBtn) startBtn.disabled = true;
  if (continueBtn) continueBtn.disabled = true;
  updateProgress(worldLoaded ? 65 : 35, `キャラクターを読み込み中 (${cfg.name})...`);

  loader.load(cfg.url, (gltf) => {
    const entry = buildCharacterEntry(gltf, cfg);
    charCache.set(cfg.id, entry);
    if (token !== pendingCharToken) return;
    activateLoadedCharacter(entry, cfg);
  }, undefined, (err) => {
    loadingStatus.textContent = `キャラクター読み込みエラー (${cfg.name}): ` + err.message;
  });
}

renderCharacterSelector();
updateProgress(15, '12号棟ビル＆プリピャチ市街を読み込み中 (pripyat_world.glb)...');
loader.load('./assets/pripyat_world.glb', (gltf) => {
  const root = gltf.scene;
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.receiveShadow = true;
      if (
        !obj.name.startsWith('Pripyat_') &&
        !obj.name.startsWith('Distant_') &&
        !obj.name.startsWith('Exterior_') &&
        !obj.name.startsWith('Building12_')
      ) {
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
        if (m.name === 'Mat_Pripyat_Dark_Void' || m.name === 'Mat_Bldg12_WindowVoid') {
          m.color.setRGB(0.015, 0.02, 0.02);
        } else if (m.name === 'Mat_Interior_Parapet_Concrete') {
          m.color.multiplyScalar(0.76);
        } else if (m.name === 'Mat_Apt_MailboxBlue') {
          // Keep Soviet cluster mailboxes vividly steel-blue without blinding flashlight specular blowout!
          m.color.setRGB(0.14, 0.28, 0.42);
          m.roughness = 0.74;
          m.metalness = 0.22;
        } else if (m.name === 'Mat_Broken_Glass') {
          m.transparent = true;
          m.opacity = 0.65;
          m.roughness = 0.12;
          m.metalness = 0.35;
        } else if (
          m.name === 'Mat_Tram_RearWinGlow' ||
          m.name === 'Mat_Tram_SideWinGlow' ||
          m.name === 'Mat_Tram_Sign088' ||
          m.name === 'Mat_Tram_Num127'
        ) {
          m.side = THREE.DoubleSide;
        }
      }
    }
  });
  scene.add(root);
  buildExteriorCollidersFromScene(root);
  worldLoaded = true;
  checkReady();
}, undefined, (err) => {
  loadingStatus.textContent = 'シーン読み込みエラー: ' + err.message;
});

// Load MAP_*, INV_01..INV_13, unitDoors, and COL_* metadata exported directly from Blender!
fetch('./assets/world_map_data.json')
  .then((res) => (res.ok ? res.json() : null))
  .then((data) => {
    if (!data) return;
    worldMapData = data;
    buildCameraCollidersFromMapData(data);
    buildProceduralWorldSignage(data);
    // Sync INV_01..INV_13 hotspot XZ positions & 3D target heights directly from Blender Empties!
    if (data.invPoints) {
      for (const hs of HOTSPOTS) {
        if (!hs.isPortal && data.invPoints[hs.id]) {
          const [ix, iy, iz] = data.invPoints[hs.id];
          const floorY = hs.floor === '7F' ? 0.0 : (iz > -8.5 ? LOBBY_1F_Y : GROUND_Y);
          if (hs.id !== 'INV_10') {
            hs.pos.set(ix, floorY, iz);
          }
          if (hs.markerPos && hs.id !== 'INV_01' && hs.id !== 'INV_05' && hs.id !== 'INV_10' && hs.id !== 'INV_11') {
            hs.markerPos.set(ix, iy, iz);
          }
        }
      }
    }
    if (state.mapOpen) renderFloorMap();
  })
  .catch(() => {});

selectCharacter(selectedCharId);

function getBone(shortName) {
  return bones['mixamorig' + shortName] || bones['mixamorig:' + shortName] || bones[shortName] || null;
}
function getIdleQuat(shortName) {
  const b = getBone(shortName);
  return b ? idleBoneQuats[b.name] : null;
}
function getBoneAxisSet(shortName) {
  const b = getBone(shortName);
  return b ? boneAxes[b.name] : null;
}

// ============================================================================
// DIALOGUE, STAIRWELL PORTAL TRANSITION & START FLOW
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

function triggerPortalTransition(portal) {
  if (state.mode === 'transition') return;
  state.mode = 'transition';
  state.portalCooldown = 1.65;
  state.activeHotspot = null;
  targetMarkerGroup.visible = false;
  interactPrompt.classList.add('hidden');
  if (btnTouchAct) btnTouchAct.classList.add('hidden');
  fadeLabel.textContent = portal.fadeText || '';
  fadeOverlay.classList.add('active');
  audio.playStairsTransition(portal.goingDown);

  setTimeout(() => {
    state.floor = portal.targetFloor;
    playerRoot.position.copy(portal.targetPos);
    state.yaw = portal.targetYaw;
    playerRoot.rotation.y = state.yaw;
    state.camOrbitYaw = portal.targetOrbitYaw;
    state.camOrbitPitch = portal.targetOrbitPitch;
    state.moveRefYaw = null;
    markVisitedZone(playerRoot.position.x, playerRoot.position.z, state.floor);
    state.zone = getCurrentZone(playerRoot.position.x, playerRoot.position.z, state.floor);
    if (hudLocText) hudLocText.textContent = getZoneDisplayName(state.zone);
    updateObjectiveHUD();
    saveGameState(true);

    // Snap camera immediately behind player on arrival so there's zero disorienting lerp through floors!
    const py = playerRoot.position.y;
    camera.position.set(
      playerRoot.position.x + Math.sin(state.camOrbitYaw) * 2.2,
      py + 1.52,
      playerRoot.position.z + Math.cos(state.camOrbitYaw) * 2.2
    );
    _curLook.set(playerRoot.position.x, py + 1.25, playerRoot.position.z - 2.0);
    camera.lookAt(_curLook);
  }, 560);

  setTimeout(() => {
    fadeOverlay.classList.remove('active');
    state.mode = 'play';
  }, 1120);
}

function openHomeMenu() {
  if (state.mode === 'transition' || state.dialogueOpen) return;
  if (state.mapOpen) toggleFloorMap(false);
  saveGameState(true);
  titleScreen.classList.remove('hidden');
  hud.classList.add('hidden');
  state.menuOpen = true;
  checkReady();
  audio.playClick(false);
}

function beginNewGameNow() {
  if (!worldLoaded || !charLoaded) return;
  if (newGameConfirm) newGameConfirm.classList.add('hidden');
  audio.init();
  audio.playChime();
  clearSaveData();
  resetGameToNewState();
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  state.started = true;
  state.menuOpen = false;
  if (activeCharCfg && activeCharCfg.hasWakeup && standUpAction) {
    state.mode = 'wakeup';
    standUpAction.reset();
    standUpAction.paused = false;
    standUpAction.play();
  } else {
    enterPlayableMode();
  }
  saveGameState(true);
}

function requestNewGame() {
  if (!worldLoaded || !charLoaded) return;
  const existing = loadSaveData();
  if (existing && newGameConfirm) {
    newGameConfirm.classList.remove('hidden');
    if (audio.started) audio.playClick(false);
    return;
  }
  beginNewGameNow();
}

function continueOrResumeGame() {
  if (!worldLoaded || !charLoaded) return;
  if (newGameConfirm) newGameConfirm.classList.add('hidden');
  audio.init();
  audio.playChime();

  if (state.menuOpen && state.started) {
    titleScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    state.menuOpen = false;
    enterPlayableMode();
    applySavedSettingsToHUD();
    saveGameState(true);
    return;
  }

  const save = loadSaveData();
  if (!save) {
    beginNewGameNow();
    return;
  }

  restoreFromSaveData(save);
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  state.started = true;
  state.menuOpen = false;
  enterPlayableMode();
  // Snap camera immediately to saved view without jarring slide
  const py = playerRoot.position.y;
  camera.position.set(
    playerRoot.position.x + Math.sin(state.camOrbitYaw) * 2.2,
    py + 1.52,
    playerRoot.position.z + Math.cos(state.camOrbitYaw) * 2.2
  );
  _curLook.set(playerRoot.position.x, py + 1.25, playerRoot.position.z);
  camera.lookAt(_curLook);
  saveGameState(true);
}

function startGame() {
  if (state.menuOpen && state.started) {
    continueOrResumeGame();
    return;
  }
  const save = loadSaveData();
  if (save) continueOrResumeGame();
  else beginNewGameNow();
}

if (startBtn) startBtn.addEventListener('click', requestNewGame);
if (continueBtn) continueBtn.addEventListener('click', continueOrResumeGame);
if (confirmNewYes) confirmNewYes.addEventListener('click', beginNewGameNow);
if (confirmNewNo) {
  confirmNewNo.addEventListener('click', () => {
    if (newGameConfirm) newGameConfirm.classList.add('hidden');
    if (audio.started) audio.playClick(false);
  });
}
window.addEventListener('beforeunload', () => saveGameState(true));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveGameState(true);
});

dialogueBox.addEventListener('click', () => {
  if (!state.dialogueOpen) return;
  if (state.typewriterIdx < state.typewriterFull.length) {
    state.typewriterIdx = state.typewriterFull.length;
    dialogueText.textContent = state.typewriterFull;
  } else {
    closeDialogue();
  }
});
interactPrompt.addEventListener('click', () => {
  if (state.mode === 'play' && state.activeHotspot) {
    triggerHotspot(state.activeHotspot);
  }
});

// Shared action toggles (used by BOTH keyboard & smartphone touch buttons!)
function toggleAutoRun() {
  state.autoRun = !state.autoRun;
  if (btnTouchRun) btnTouchRun.classList.toggle('active', state.autoRun);
  audio.playClick(state.autoRun);
}
function cycleCameraMode() {
  state.camModeIdx = (state.camModeIdx + 1) % CAM_MODES.length;
  const nextMode = CAM_MODES[state.camModeIdx];
  // Align first-person look yaw with character facing so switching to FIRST PERSON never spins 180°!
  if (nextMode === 'FIRST PERSON') {
    state.camOrbitYaw = state.yaw - Math.PI;
    state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch, -0.35, 0.35);
  }
  state.moveRefYaw = null;
  hudCam.textContent = 'CAM: ' + nextMode;
  audio.playClick(true);
  saveGameState(true);
}
function togglePs2Filter() {
  state.ps2Filter = !state.ps2Filter;
  hudPs2.textContent = 'PS2: ' + (state.ps2Filter ? 'ON' : 'OFF');
  canvas.style.imageRendering = state.ps2Filter ? 'pixelated' : 'auto';
  if (btnTouchPs2) btnTouchPs2.classList.toggle('active', state.ps2Filter);
  audio.playClick(true);
  saveGameState(true);
}
function toggleFlashlight() {
  state.flashlightOn = !state.flashlightOn;
  hudLight.textContent = 'LIGHT: ' + (state.flashlightOn ? 'ON' : 'OFF');
  if (btnTouchLight) btnTouchLight.classList.toggle('active', state.flashlightOn);
  audio.playClick(state.flashlightOn);
  saveGameState(true);
}
function toggleSoundMute() {
  audio.toggleMute();
  syncAudioButtonsUI();
  saveGameState(true);
}
if (hudSfxChip) {
  hudSfxChip.addEventListener('click', () => toggleSoundMute());
}
syncAudioButtonsUI();
syncMapStatusUI();

// ============================================================================
// INTERACTIVE EVACUATION FLOORPLAN MAP (DRAWN DYNAMICALLY FROM MAP_* EMPTIES!)
// ============================================================================
let mapToastTimer = null;
function showMapToast(msg) {
  if (!mapToast) return;
  mapToast.textContent = msg;
  mapToast.classList.remove('hidden');
  if (mapToastTimer) clearTimeout(mapToastTimer);
  mapToastTimer = setTimeout(() => {
    mapToast.classList.add('hidden');
  }, 4600);
}

function recordEvacuationMap() {
  if (state.evacMapRecorded) return;
  state.evacMapRecorded = true;
  syncMapStatusUI();
  updateObjectiveHUD();
  saveGameState(true);
  showMapToast('避難経路図を記録した — [Tab / MAP] で 7F・1F・中庭の全体平面図を確認できます');
}

function toggleFloorMap(forceState) {
  if (!state.started || state.menuOpen || state.mode === 'transition') return;
  const next = typeof forceState === 'boolean' ? forceState : !state.mapOpen;
  state.mapOpen = next;
  if (mapModal) mapModal.classList.toggle('hidden', !next);
  if (next) {
    state.mapViewFloor = state.floor;
    updateMapTabsUI();
    renderFloorMap();
    audio.playClick(true);
  } else {
    audio.playClick(false);
  }
}

function updateMapTabsUI() {
  if (mapTab7f) mapTab7f.classList.toggle('active', state.mapViewFloor === '7F');
  if (mapTab1f) mapTab1f.classList.toggle('active', state.mapViewFloor === '1F');
  if (mapRecordBanner) {
    if (state.evacMapRecorded) {
      mapRecordBanner.textContent = '避難経路図 記録済み — 12号棟 全エリア（MAP_* 実寸座標から生成）';
      mapRecordBanner.classList.add('recorded');
    } else {
      mapRecordBanner.textContent = '避難経路図 未記録（訪問済みエリアのみ表示）— 1階ロビーの避難経路図ポスターを調べると全体平面図が記録されます';
      mapRecordBanner.classList.remove('recorded');
    }
  }
}

function renderFloorMap() {
  if (!floorMapCanvas) return;
  const ctx = floorMapCanvas.getContext('2d');
  const W = floorMapCanvas.width;
  const H = floorMapCanvas.height;

  // Aged yellowed Soviet evacuation blueprint paper background
  ctx.fillStyle = '#ddd3b8';
  ctx.fillRect(0, 0, W, H);

  // Subtle paper vignette & architectural grid
  ctx.strokeStyle = 'rgba(72, 66, 52, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 28) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 28) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  // Red Soviet evacuation border frame
  ctx.strokeStyle = '#9a3228';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  const zones = worldMapData && worldMapData.mapZones ? worldMapData.mapZones : null;
  if (!zones) {
    ctx.fillStyle = '#3c382c';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Loading MAP_* coordinate data...', W / 2, H / 2);
    return;
  }

  const floor = state.mapViewFloor;
  const isFull = state.evacMapRecorded;

  // Coordinate mapping from glTF (x, z) -> canvas (cx, cy) with North (-Z) UP!
  // When evac map is NOT yet recorded, auto-fit viewport to visited zones so rooms fill canvas cleanly!
  let minX, maxX, minZ, maxZ;
  if (isFull) {
    if (floor === '7F') {
      minX = -20.0; maxX = 20.0;
      minZ = -10.5; maxZ = 8.0;
    } else {
      minX = -28.0; maxX = 28.0;
      minZ = -46.5; maxZ = 9.0;
    }
  } else {
    const floorKeys = floor === '7F'
      ? ['MAP_7F_Room704', 'MAP_7F_Corridor', 'MAP_7F_ElevatorHall', 'MAP_7F_Stairwell']
      : ['MAP_1F_Lobby', 'MAP_1F_Stairwell', 'MAP_Courtyard'];
    let bMinX = Infinity, bMaxX = -Infinity, bMinZ = Infinity, bMaxZ = -Infinity;
    for (const k of floorKeys) {
      if (visitedZones.has(k) && zones[k]) {
        bMinX = Math.min(bMinX, zones[k].minX);
        bMaxX = Math.max(bMaxX, zones[k].maxX);
        bMinZ = Math.min(bMinZ, zones[k].minZ);
        bMaxZ = Math.max(bMaxZ, zones[k].maxZ);
      }
    }
    if (!Number.isFinite(bMinX)) {
      // Viewing a floor not visited yet while unrecorded
      minX = -10.0; maxX = 10.0;
      minZ = -10.0; maxZ = 10.0;
    } else {
      const margin = 3.2;
      const spanX = Math.max(10.0, (bMaxX - bMinX) + margin * 2);
      const spanZ = Math.max(10.0, (bMaxZ - bMinZ) + margin * 2);
      const cxMid = (bMinX + bMaxX) * 0.5;
      const czMid = (bMinZ + bMaxZ) * 0.5;
      minX = cxMid - spanX * 0.5;
      maxX = cxMid + spanX * 0.5;
      minZ = czMid - spanZ * 0.5;
      maxZ = czMid + spanZ * 0.5;
    }
  }

  const pad = 38;
  const scale = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
  const offX = (W - (maxX - minX) * scale) * 0.5;
  const offY = (H - (maxZ - minZ) * scale) * 0.5;
  const toCX = (wx) => offX + (wx - minX) * scale;
  const toCY = (wz) => offY + (wz - minZ) * scale;

  function drawZoneBox(key, labelLines, fill, stroke, dashed = false, labelPos = null) {
    const z = zones[key];
    if (!z) return;
    const known = isFull || visitedZones.has(key);
    if (!known) return;
    const x0 = toCX(z.minX);
    const y0 = toCY(z.minZ);
    const rw = (z.maxX - z.minX) * scale;
    const rh = (z.maxZ - z.minZ) * scale;
    ctx.save();
    ctx.fillStyle = isFull ? fill : 'rgba(128, 118, 96, 0.28)';
    ctx.strokeStyle = isFull ? stroke : '#5a5240';
    ctx.lineWidth = 2;
    if (dashed || !isFull) ctx.setLineDash([5, 4]);
    ctx.fillRect(x0, y0, rw, rh);
    ctx.strokeRect(x0, y0, rw, rh);
    ctx.setLineDash([]);
    if (labelLines && labelLines.length > 0) {
      const lx = labelPos ? toCX(labelPos[0]) : x0 + rw * 0.5;
      const ly = labelPos ? toCY(labelPos[1]) : y0 + rh * 0.5;
      ctx.fillStyle = '#24211a';
      ctx.font = 'bold 11px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lineH = 14;
      const startY = ly - ((labelLines.length - 1) * lineH) * 0.5;
      for (let i = 0; i < labelLines.length; i++) {
        ctx.fillText(labelLines[i], lx, startY + i * lineH);
      }
    }
    ctx.restore();
  }

  let anyDrawn = isFull;
  if (!isFull) {
    const checkKeys = floor === '7F'
      ? ['MAP_7F_Room704', 'MAP_7F_Corridor', 'MAP_7F_ElevatorHall', 'MAP_7F_Stairwell']
      : ['MAP_1F_Lobby', 'MAP_1F_Stairwell', 'MAP_Courtyard'];
    anyDrawn = checkKeys.some((k) => visitedZones.has(k));
  }

  if (!anyDrawn) {
    ctx.fillStyle = '#4a4334';
    ctx.font = 'bold 13px "Consolas", "Yu Gothic UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('このフロアは未訪問です', W * 0.5, H * 0.46);
    ctx.font = '11px "Consolas", "Yu Gothic UI", sans-serif';
    ctx.fillText('1Fロビーの避難経路図を調べると全フロアが表示されます', W * 0.5, H * 0.54);
  } else if (floor === '7F') {
    if (isFull && zones.MAP_Building12_Footprint) {
      drawZoneBox('MAP_Building12_Footprint', [], 'rgba(120, 114, 96, 0.14)', 'rgba(85, 80, 68, 0.5)', true);
    }
    drawZoneBox('MAP_7F_Room704',      ['704号室', '(START)'], 'rgba(182, 166, 118, 0.45)', '#2f2b22', false, [0.0, -4.6]);
    drawZoneBox('MAP_7F_Corridor',     ['7F 共用廊下'], 'rgba(218, 210, 184, 0.72)', '#2f2b22', false, [-10.8, 1.52]);
    drawZoneBox('MAP_7F_ElevatorHall', ['EV'], 'rgba(154, 146, 128, 0.55)', '#3c372c', false, [-2.2, 4.15]);
    drawZoneBox('MAP_7F_Stairwell',    ['中央階段', '7F⇄1F'], 'rgba(84, 134, 186, 0.35)', '#2a588a', false, [1.9, 4.15]);

    // Draw open Room 704 window & back doorway gap
    if (isFull || visitedZones.has('MAP_7F_Room704')) {
      ctx.strokeStyle = '#3876a8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(toCX(-2.6), toCY(-8.0));
      ctx.lineTo(toCX( 1.9), toCY(-8.0));
      ctx.stroke();

      ctx.strokeStyle = '#ddd3b8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(toCX(-0.55), toCY(0.22));
      ctx.lineTo(toCX( 0.55), toCY(0.22));
      ctx.stroke();
    }

    // Draw all 9 apartment unit doors from world_map_data.json!
    if (isFull && worldMapData.unitDoors) {
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      for (const ud of worldMapData.unitDoors) {
        const dx = toCX(ud.pos[0]);
        const dy = toCY(ud.pos[2]);
        ctx.fillStyle = ud.unit === '704' ? '#2e7a48' : '#5e4b34';
        ctx.fillRect(dx - 6, dy - 2.5, 12, 5);
        ctx.fillStyle = '#3a3428';
        ctx.fillText(ud.unit, dx, ud.side === 'N' ? dy - 9 : dy + 14);
      }
      // Red Soviet Evacuation Route Arrow from 704 -> Corridor -> Central Stairs!
      ctx.strokeStyle = '#b82e24';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toCX(0.0), toCY(-2.4));
      ctx.lineTo(toCX(0.0), toCY(1.52));
      ctx.lineTo(toCX(1.90), toCY(1.52));
      ctx.lineTo(toCX(1.90), toCY(3.2));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else {
    // 1F Lobby + Central Stairwell + Courtyard
    drawZoneBox('MAP_Courtyard',            ['中庭・遊具広場'], 'rgba(148, 174, 138, 0.30)', '#4c6648', true, [0.0, -30.5]);
    drawZoneBox('MAP_Building12_Footprint', [], 'rgba(110, 104, 88, 0.20)', '#4a4538');
    drawZoneBox('MAP_1F_Lobby',             ['1F ロビー'], 'rgba(218, 210, 184, 0.80)', '#2f2b22', false, [0.0, -3.2]);
    drawZoneBox('MAP_1F_Stairwell',         ['中央階段', '1F⇄7F'], 'rgba(84, 134, 186, 0.35)', '#2a588a', false, [1.9, 4.15]);

    if (isFull || visitedZones.has('MAP_1F_Lobby')) {
      // Clearly mark 1F Front Exit doorway gap & label even when unrecorded!
      ctx.strokeStyle = '#267848';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(toCX(-1.2), toCY(-8.4));
      ctx.lineTo(toCX( 1.2), toCY(-8.4));
      ctx.stroke();
      ctx.fillStyle = '#1f643c';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲ EXIT', toCX(0.0), toCY(-9.7));
    }

    if (isFull) {
      ctx.strokeStyle = '#b82e24';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toCX(1.90), toCY(3.2));
      ctx.lineTo(toCX(0.0), toCY(1.6));
      ctx.lineTo(toCX(0.0), toCY(-15.5));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (isFull || visitedZones.has('MAP_Courtyard')) {
      // Show East Snow Road direction toward Tram #127!
      const ry = toCY(-26.5);
      const rx0 = toCX(14.0);
      const rx1 = Math.min(W - 22, toCX(26.5));
      ctx.strokeStyle = '#305482';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(rx0, ry);
      ctx.lineTo(rx1, ry);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#244672';
      ctx.font = 'bold 10px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('東の雪道 → 路面電車 #127', W - 20, ry - 8);
    }
  }

  // Draw INV_01 .. INV_13 markers (shown when evac map recorded OR already examined!)
  for (const hs of HOTSPOTS) {
    if (hs.isPortal || hs.isBonus || hs.floor !== floor) continue;
    const done = examinedSet.has(hs.id);
    if (!isFull && !done) continue;
    const ix = toCX(hs.pos.x);
    const iy = toCY(hs.pos.z);
    ctx.beginPath();
    ctx.arc(ix, iy, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#3b8a52' : '#d4891e';
    ctx.fill();
    ctx.strokeStyle = '#1d1b16';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Draw Live Player Position + Facing Arrow if viewing player's current floor!
  if (state.floor === floor) {
    const px = toCX(playerRoot.position.x);
    const py = toCY(playerRoot.position.z);
    const fx = Math.sin(state.yaw);
    const fz = Math.cos(state.yaw);
    const ang = Math.atan2(fz, fx);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = '#c9332b';
    ctx.strokeStyle = '#fff5e6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -6);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Compass N ↑ & Floor stamp
  ctx.fillStyle = '#332e24';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('N ↑', W - 20, 28);
  ctx.textAlign = 'left';
  ctx.fillText(floor === '7F' ? 'FLOOR 07 (Z = 0.0m)' : 'FLOOR 01 & COURTYARD', 20, 28);
}

if (hudMapBtn) hudMapBtn.addEventListener('click', () => toggleFloorMap());
if (btnTouchMap) btnTouchMap.addEventListener('click', (e) => { e.stopPropagation(); toggleFloorMap(); });
if (mapCloseBtn) mapCloseBtn.addEventListener('click', () => toggleFloorMap(false));
if (mapModal) {
  mapModal.addEventListener('click', (e) => {
    if (e.target === mapModal) toggleFloorMap(false);
  });
}
if (mapTab7f) {
  mapTab7f.addEventListener('click', () => {
    state.mapViewFloor = '7F';
    updateMapTabsUI();
    renderFloorMap();
    audio.playClick(true);
  });
}
if (mapTab1f) {
  mapTab1f.addEventListener('click', () => {
    state.mapViewFloor = '1F';
    updateMapTabsUI();
    renderFloorMap();
    audio.playClick(true);
  });
}

// ============================================================================
// MOBILE / SMARTPHONE MULTI-TOUCH CONTROLS (VIRTUAL STICK + CAMERA SWIPE + BUTTONS)
// ============================================================================
const touchState = {
  joyId: null,
  joyX: 0,
  joyY: 0,
  camId: null,
  camLastX: 0,
  camLastY: 0,
  camMoved: false,
  pinchDist: 0,
};

function enableTouchMode() {
  if (!document.body.classList.contains('touch-mode')) {
    document.body.classList.add('touch-mode');
  }
}

// Auto-enable touch controls on smartphones / tablets / coarse pointers
if (
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0 ||
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
) {
  enableTouchMode();
}
window.addEventListener('touchstart', () => {
  enableTouchMode();
  if (audio.ctx && audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
}, { passive: true, once: true });

if (btnToggleTouch) {
  btnToggleTouch.addEventListener('click', () => {
    document.body.classList.toggle('touch-mode');
    audio.playClick(true);
  });
}

// Left-thumb 360-degree analog virtual joystick
function updateJoyFromClient(cx, cy) {
  if (!touchJoyZone || !touchJoyKnob) return;
  const rect = touchJoyZone.getBoundingClientRect();
  const centerX = rect.left + rect.width * 0.5;
  const centerY = rect.top + rect.height * 0.5;
  const maxR = 44;
  let dx = cx - centerX;
  let dy = cy - centerY;
  const d = Math.hypot(dx, dy);
  if (d > maxR) {
    dx = (dx / d) * maxR;
    dy = (dy / d) * maxR;
  }
  touchJoyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  const dead = 6;
  if (d < dead) {
    touchState.joyX = 0;
    touchState.joyY = 0;
  } else {
    touchState.joyX = dx / maxR;
    touchState.joyY = -dy / maxR; // push UP -> +Z forward!
  }
}

function resetJoy() {
  touchState.joyId = null;
  touchState.joyX = 0;
  touchState.joyY = 0;
  if (touchJoyKnob) {
    touchJoyKnob.style.transform = 'translate3d(0, 0, 0)';
  }
}

if (touchJoyZone) {
  touchJoyZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (touchState.joyId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    touchState.joyId = t.identifier;
    updateJoyFromClient(t.clientX, t.clientY);
  }, { passive: false });

  touchJoyZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === touchState.joyId) {
        updateJoyFromClient(t.clientX, t.clientY);
      }
    }
  }, { passive: false });

  const endJoy = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === touchState.joyId) {
        resetJoy();
      }
    }
  };
  touchJoyZone.addEventListener('touchend', endJoy, { passive: true });
  touchJoyZone.addEventListener('touchcancel', endJoy, { passive: true });

  // Also allow mouse drag on the virtual stick when testing on desktop!
  let mouseJoyActive = false;
  touchJoyZone.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    mouseJoyActive = true;
    updateJoyFromClient(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (mouseJoyActive) updateJoyFromClient(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (mouseJoyActive) {
      mouseJoyActive = false;
      resetJoy();
    }
  });
}

// Right-screen / Canvas touch camera orbit + 2-finger pinch zoom + tap-to-skip wakeup
canvas.addEventListener('touchstart', (e) => {
  if (!state.started || state.menuOpen) return;
  e.preventDefault();
  if (e.touches.length === 2) {
    const a = e.touches[0];
    const b = e.touches[1];
    touchState.pinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    touchState.camId = null;
    return;
  }
  if (touchState.camId === null && e.changedTouches.length > 0) {
    const t = e.changedTouches[0];
    if (t.identifier !== touchState.joyId) {
      touchState.camId = t.identifier;
      touchState.camLastX = t.clientX;
      touchState.camLastY = t.clientY;
      touchState.camMoved = false;
    }
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (!state.started || state.menuOpen || state.dialogueOpen || state.mode === 'transition') return;
  e.preventDefault();
  if (e.touches.length === 2 && touchState.pinchDist > 0) {
    const a = e.touches[0];
    const b = e.touches[1];
    const nd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const delta = touchState.pinchDist - nd;
    touchState.pinchDist = nd;
    const maxDist = state.zone === 'EXTERIOR' ? 7.5 : 4.2;
    state.camDist = THREE.MathUtils.clamp(state.camDist + delta * 0.014, 1.35, maxDist);
    return;
  }
  for (const t of e.changedTouches) {
    if (t.identifier === touchState.camId) {
      const dx = t.clientX - touchState.camLastX;
      const dy = t.clientY - touchState.camLastY;
      if (Math.hypot(dx, dy) > 4) touchState.camMoved = true;
      touchState.camLastX = t.clientX;
      touchState.camLastY = t.clientY;
      state.camOrbitYaw -= dx * 0.0085;
      const minPitch = state.zone === 'EXTERIOR' ? -0.68 : -0.30;
      state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch + dy * 0.0065, minPitch, 0.78);
    }
  }
}, { passive: false });

const endCamTouch = (e) => {
  if (e.touches.length < 2) touchState.pinchDist = 0;
  for (const t of e.changedTouches) {
    if (t.identifier === touchState.camId) {
      // Quick tap during wake-up animation skips to playable mode!
      if (!touchState.camMoved && state.mode === 'wakeup') {
        enterPlayableMode();
      }
      touchState.camId = null;
    }
  }
};
canvas.addEventListener('touchend', endCamTouch, { passive: true });
canvas.addEventListener('touchcancel', endCamTouch, { passive: true });

// Touch action & utility buttons
if (btnTouchPs2) btnTouchPs2.classList.add('active');
if (btnTouchMute) btnTouchMute.classList.add('active');

if (btnTouchRun) {
  btnTouchRun.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleAutoRun();
  });
}
if (btnTouchAct) {
  btnTouchAct.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.mode === 'play' && state.activeHotspot) {
      triggerHotspot(state.activeHotspot);
    }
  });
}
if (btnTouchLight) {
  btnTouchLight.addEventListener('click', (e) => { e.stopPropagation(); toggleFlashlight(); });
}
if (btnTouchCam) {
  btnTouchCam.addEventListener('click', (e) => { e.stopPropagation(); cycleCameraMode(); });
}
if (btnTouchPs2) {
  btnTouchPs2.addEventListener('click', (e) => { e.stopPropagation(); togglePs2Filter(); });
}
if (btnTouchChar) {
  btnTouchChar.addEventListener('click', (e) => { e.stopPropagation(); openHomeMenu(); });
}
if (btnTouchMute) {
  btnTouchMute.addEventListener('click', (e) => { e.stopPropagation(); toggleSoundMute(); });
}

// ============================================================================
// INPUT HANDLING
// ============================================================================
window.addEventListener('keydown', (e) => {
  const code = e.code;
  const wasDown = !!keys[code];
  keys[code] = true;
  if (e.shiftKey || code === 'ShiftLeft' || code === 'ShiftRight') {
    state.shiftHeld = true;
  }

  // Double-tap W or Up Arrow to sprint effortlessly!
  if (!wasDown && (code === 'KeyW' || code === 'ArrowUp')) {
    const now = performance.now();
    if (now - state.lastWTap < 280) {
      state.doubleTapRun = true;
    }
    state.lastWTap = now;
  }

  if (!state.started || state.menuOpen) {
    if (code === 'Enter' || code === 'Space') startGame();
    if (code === 'Escape' && state.menuOpen) startGame();
    return;
  }

  if (state.mode === 'transition') return;

  if (code === 'Tab' || code === 'KeyV') {
    e.preventDefault();
    if (!state.dialogueOpen && state.mode === 'play') {
      toggleFloorMap();
    }
    return;
  }

  if (state.mapOpen) {
    if (code === 'Escape') toggleFloorMap(false);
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

  if (state.mode === 'wakeup' && (code === 'Space' || code === 'Enter')) {
    enterPlayableMode();
    return;
  }

  if (code === 'KeyQ') {
    toggleAutoRun();
  } else if (code === 'KeyC') {
    cycleCameraMode();
  } else if (code === 'KeyP') {
    togglePs2Filter();
  } else if (code === 'KeyF') {
    toggleFlashlight();
  } else if (code === 'KeyM') {
    toggleSoundMute();
  } else if (code === 'KeyH') {
    openHomeMenu();
  } else if (code === 'KeyR' && activeCharCfg && activeCharCfg.hasWakeup && standUpAction && state.mode === 'play') {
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
  if (!e.shiftKey || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    state.shiftHeld = !!(keys['ShiftLeft'] || keys['ShiftRight']) && e.shiftKey;
  }
  if ((e.code === 'KeyW' || e.code === 'ArrowUp') && !keys['KeyW'] && !keys['ArrowUp']) {
    state.doubleTapRun = false;
  }
});

window.addEventListener('blur', () => {
  for (const k of Object.keys(keys)) keys[k] = false;
  state.shiftHeld = false;
  state.doubleTapRun = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (!state.started) return;
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!isDragging || state.dialogueOpen || state.mode === 'transition') return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  state.camOrbitYaw -= dx * 0.0065;
  const minPitch = state.zone === 'EXTERIOR' ? -0.68 : -0.30;
  state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch + dy * 0.005, minPitch, 0.78);
});
canvas.addEventListener('wheel', (e) => {
  const maxDist = state.zone === 'EXTERIOR' ? 7.5 : 4.2;
  state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.0025, 1.35, maxDist);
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
    standUpAction.time = (activeCharCfg && activeCharCfg.hasWakeup)
      ? Math.min(standUpAction.getClip().duration - 0.05, 4.92)
      : 0.0;
    standUpAction.paused = true;
    mixer.update(0);
  }
  if (charModel) {
    charModel.position.y = uprightGroundedY;
  }
}

function triggerHotspot(hs) {
  if (hs.isPortal) {
    triggerPortalTransition(hs);
    return;
  }
  if (!hs.isBonus) {
    examinedSet.add(hs.id);
    foundCountEl.textContent = String(examinedSet.size);
  }
  if (hs.recordsEvacMap) {
    recordEvacuationMap();
  }
  updateObjectiveHUD();
  saveGameState(true);
  if (hs.gazeMode) {
    state.mode = 'gaze';
    state.gazeType = hs.gazeMode;
    if (hs.gazeMode === 'window') {
      state.yaw = Math.PI * 0.92;
      playerRoot.position.z = Math.min(playerRoot.position.z, -7.12);
    } else if (hs.gazeMode === 'bldg12') {
      // Turn around toward Building 12 (+Z) to gaze up at her 7th-floor window!
      state.yaw = 0.0;
      playerRoot.rotation.y = 0.0;
    } else if (hs.gazeMode === 'tower16') {
      state.yaw = Math.PI * 0.92;
      playerRoot.rotation.y = state.yaw;
    } else if (hs.gazeMode === 'tram') {
      state.yaw = Math.PI;
      playerRoot.rotation.y = state.yaw;
    }
  }
  openDialogue(hs.title, hs.text);
}

function getFloorSurface(x, z, zone) {
  if (zone === 'EXTERIOR') return 'pavement';
  if (zone === 'CORRIDOR_7F' || zone === 'LOBBY_1F') return 'corridor';
  // Room 704 surfaces
  if (x > -0.3 && x < 2.6 && z < -5.3 && z > -7.7) return 'glass';
  const dx = (x + 0.25) / 1.55;
  const dz = (z + 4.35) / 1.85;
  if (dx * dx + dz * dz < 1.0) return 'water';
  return 'tile';
}

const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _qC = new THREE.Quaternion();

// Universal character-space additive bone rotation (works identically on EVERY rigged Mixamo/FBX character!)
// pitchLeft: + = rotate around character LEFT (+X): Spine forward lean (+), UpLeg forward (-), Leg knee flex (+), Arm forward (-), ForeArm elbow flex (-)
// yawUp:     + = rotate around character UP (+Y)
// rollFwd:   + = rotate around character FORWARD (+Z): LeftArm outward (+), RightArm outward (-)
function applyCharSpaceBoneRot(shortName, pitchLeft, yawUp, rollFwd) {
  const b = getBone(shortName);
  const baseQ = getIdleQuat(shortName);
  const ax = getBoneAxisSet(shortName);
  if (!b || !baseQ || !ax) return;
  b.quaternion.copy(baseQ);
  if (pitchLeft !== 0) {
    _qA.setFromAxisAngle(ax.left, pitchLeft);
    b.quaternion.multiply(_qA);
  }
  if (yawUp !== 0) {
    _qB.setFromAxisAngle(ax.up, yawUp);
    b.quaternion.multiply(_qB);
  }
  if (rollFwd !== 0) {
    _qC.setFromAxisAngle(ax.fwd, rollFwd);
    b.quaternion.multiply(_qC);
  }
}

function updateProceduralPose(dt, moveSpeedNorm, runBlend) {
  if (!charModel || Object.keys(idleBoneQuats).length === 0) return;

  state.idleTime += dt;
  const breath = Math.sin(state.idleTime * (1.85 + runBlend * 2.2));

  if (moveSpeedNorm > 0.05) {
    // Smooth athletic stride scaling matched to brisk default walk -> fast sprint!
    const freq = THREE.MathUtils.lerp(8.8, 14.0, runBlend);
    state.walkPhase += dt * freq;
    const s = Math.sin(state.walkPhase);
    const c = Math.cos(state.walkPhase);

    const legAmp  = THREE.MathUtils.lerp(0.50, 0.92, runBlend) * moveSpeedNorm;
    const kneeAmp = THREE.MathUtils.lerp(0.52, 1.28, runBlend) * moveSpeedNorm;
    const armAmp  = THREE.MathUtils.lerp(0.38, 0.88, runBlend) * moveSpeedNorm;

    // Legs: high knee drive (-pitchLeft forward, +pitchLeft back) & crisp shin kick-back (+pitchLeft knee flex)
    const forwardBias = -0.14 * runBlend;
    applyCharSpaceBoneRot('LeftUpLeg',  forwardBias - s * legAmp, 0, 0);
    applyCharSpaceBoneRot('LeftLeg',    (0.08 * runBlend) + Math.max(0, s + 0.15 * runBlend) * kneeAmp, 0, 0);
    applyCharSpaceBoneRot('RightUpLeg', forwardBias + s * legAmp, 0, 0);
    applyCharSpaceBoneRot('RightLeg',   (0.08 * runBlend) + Math.max(0, -s + 0.15 * runBlend) * kneeAmp, 0, 0);

    // Opposite natural arm swing (-pitchLeft = forward, +pitchLeft = backward) + slight outward clearance
    const armOutClear = 0.06 + 0.10 * runBlend;
    applyCharSpaceBoneRot('LeftArm',   s * armAmp, 0,  armOutClear);
    applyCharSpaceBoneRot('RightArm', -s * armAmp, 0, -armOutClear);

    // Elbows fold cleanly forward during running (-pitchLeft bends forearm forward on BOTH arms!)
    const elbowBase = 0.14 + 1.16 * runBlend;
    const elbowPump = 0.22 * runBlend;
    applyCharSpaceBoneRot('LeftForeArm',  -(elbowBase + Math.max(0, -s) * elbowPump), 0, 0);
    applyCharSpaceBoneRot('RightForeArm', -(elbowBase + Math.max(0,  s) * elbowPump), 0, 0);

    // Forward sprint lean (+pitchLeft) with Head counter-tilt (-pitchLeft keeps eyes level!)
    const lean = THREE.MathUtils.lerp(0.04, 0.25, runBlend) * moveSpeedNorm;
    const twist = THREE.MathUtils.lerp(0.05, 0.13, runBlend) * moveSpeedNorm;
    applyCharSpaceBoneRot('Spine',  lean * 0.55,  c * twist,       -s * 0.03 * runBlend);
    applyCharSpaceBoneRot('Spine1', lean * 0.30, -s * twist * 0.5,  0);
    applyCharSpaceBoneRot('Spine2', lean * 0.22, -s * twist * 0.7,  0);
    applyCharSpaceBoneRot('Head',  -lean * 0.80 + 0.02 * breath, s * 0.05 * moveSpeedNorm, 0);

    // Athletic flight-phase bounce when sprinting
    const bobAmp = THREE.MathUtils.lerp(0.024, 0.082, runBlend);
    charModel.position.y = uprightGroundedY + Math.abs(s) * bobAmp * moveSpeedNorm;

    // Punchier, faster footsteps synced to stride peaks!
    state.stepAccum += dt * freq;
    if (state.stepAccum >= Math.PI) {
      state.stepAccum -= Math.PI;
      const surf = getFloorSurface(playerRoot.position.x, playerRoot.position.z, state.zone);
      audio.playFootstep(surf, runBlend > 0.45);
    }
  } else {
    const lookUpPitch = (state.mode === 'gaze' && (state.gazeType === 'bldg12' || state.gazeType === 'tower16')) ? -0.34 : (state.mode === 'gaze' ? -0.10 : 0.0);
    const gazeHeadYaw = state.mode === 'gaze' ? Math.sin(state.idleTime * 0.35) * 0.14 : Math.sin(state.idleTime * 0.45) * 0.08;
    const tiredBreath = state.exhausted ? 0.035 : 0.015;
    applyCharSpaceBoneRot('LeftUpLeg',    0, 0, 0);
    applyCharSpaceBoneRot('LeftLeg',      0, 0, 0);
    applyCharSpaceBoneRot('RightUpLeg',   0, 0, 0);
    applyCharSpaceBoneRot('RightLeg',     0, 0, 0);
    applyCharSpaceBoneRot('LeftArm',      0, 0, 0);
    applyCharSpaceBoneRot('RightArm',     0, 0, 0);
    applyCharSpaceBoneRot('LeftForeArm',  0, 0, 0);
    applyCharSpaceBoneRot('RightForeArm', 0, 0, 0);
    applyCharSpaceBoneRot('Spine',        tiredBreath * breath, 0, 0);
    applyCharSpaceBoneRot('Spine1',       0, 0, 0);
    applyCharSpaceBoneRot('Spine2',       tiredBreath * 1.2 * breath, 0, 0);
    applyCharSpaceBoneRot('Head',         lookUpPitch + tiredBreath * breath, gazeHeadYaw, 0);
    charModel.position.y = uprightGroundedY;
  }
}

// ============================================================================
// CAMERA UPDATE WITH MULTI-RAY SPHERE COL_* ANTI-CLIPPING + LOS OCCLUSION CHECK
// ============================================================================
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _curLook = new THREE.Vector3(-0.18, 0.72, -8.0);
const _camPivot = new THREE.Vector3();
const _camRayDir = new THREE.Vector3();
const _camRay = new THREE.Ray();
const _camHit = new THREE.Vector3();
const _raySide = new THREE.Vector3();
const _rayUp = new THREE.Vector3();
const _probeOrigin = new THREE.Vector3();
const _losDir = new THREE.Vector3();
const _losRay = new THREE.Ray();
const _losHit = new THREE.Vector3();
const _losFrom = new THREE.Vector3();

function hasLineOfSight(fromPos, toPos) {
  _losDir.subVectors(toPos, fromPos);
  const fullDist = _losDir.length();
  if (fullDist < 0.25) return true;
  _losDir.divideScalar(fullDist);
  _losRay.set(fromPos, _losDir);
  for (let i = 0; i < losWallBoxes.length; i++) {
    const box = losWallBoxes[i];
    if (box.containsPoint(fromPos) || box.containsPoint(toPos)) continue;
    if (_losRay.intersectBox(box, _losHit)) {
      const d = fromPos.distanceTo(_losHit);
      if (d < fullDist - 0.20) return false;
    }
  }
  return true;
}

function resolveCameraCollision(pivot, desiredPos) {
  _camRayDir.subVectors(desiredPos, pivot);
  const fullDist = _camRayDir.length();
  if (fullDist < 0.05) return fullDist;
  _camRayDir.divideScalar(fullDist);

  // Build orthogonal basis for 5-ray sphere clearance probe (prevents corner/wall/ceiling peeking!)
  _rayUp.set(0, 1, 0);
  if (Math.abs(_camRayDir.y) > 0.92) _rayUp.set(1, 0, 0);
  _raySide.crossVectors(_camRayDir, _rayUp).normalize();
  _rayUp.crossVectors(_raySide, _camRayDir).normalize();

  const r = 0.16;
  const offsets = [
    [0, 0],
    [r, 0],
    [-r, 0],
    [0, r],
    [0, -r],
  ];

  let minT = fullDist;
  for (let k = 0; k < offsets.length; k++) {
    _probeOrigin.copy(pivot)
      .addScaledVector(_raySide, offsets[k][0])
      .addScaledVector(_rayUp, offsets[k][1]);
    _camRay.set(_probeOrigin, _camRayDir);
    for (let i = 0; i < cameraColBoxes.length; i++) {
      const box = cameraColBoxes[i];
      if (box.containsPoint(_probeOrigin)) continue;
      if (_camRay.intersectBox(box, _camHit)) {
        const d = _probeOrigin.distanceTo(_camHit);
        if (d < minT) minT = d;
      }
    }
  }

  // Keep 0.26m safety buffer in front of any hit wall/ceiling/floor/mailbox!
  if (minT < fullDist) {
    return Math.max(0.54, minT - 0.26);
  }
  return fullDist;
}

function updateCamera(dt) {
  const px = playerRoot.position.x;
  const py = playerRoot.position.y;
  const pz = playerRoot.position.z;

  if (!state.started) {
    const t = performance.now() * 0.00025;
    camera.position.set(-0.28 + Math.sin(t) * 0.14, 1.12 + Math.cos(t * 0.7) * 0.03, -1.95);
    camera.lookAt(-0.18, 0.78, -8.0);
    return;
  }

  if (state.mode === 'wakeup') {
    const t = standUpAction ? standUpAction.time / Math.max(0.1, standUpAction.getClip().duration) : 0;
    if (state.zone === 'ROOM_704') {
      _camGoalPos.set(-0.28 - t * 0.10, 1.12 + t * 0.08, -1.95 - t * 0.55);
      _camGoalLook.set(px * 0.45, 0.78 + t * 0.25, -7.8);
    } else {
      _camGoalPos.set(px + 1.4, py + 1.35, pz + 2.1);
      _camGoalLook.set(px, py + 1.0, pz);
    }
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 4));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 4));
    camera.lookAt(_curLook);
    if (charModel) charModel.visible = true;
    return;
  }

  if (state.mode === 'gaze') {
    if (state.gazeType === 'window') {
      _camGoalPos.set(px + 0.72, py + 1.48, pz + 1.42);
      _camGoalLook.set(-1.1, py + 1.38, -16.0);
    } else if (state.gazeType === 'bldg12') {
      _camGoalPos.set(px + 4.5, GROUND_Y + 1.45, pz - 6.2);
      _camGoalLook.set(-0.2, 1.4, -8.4);
    } else if (state.gazeType === 'tower16') {
      _camGoalPos.set(px + 2.4, GROUND_Y + 1.45, pz + 4.2);
      _camGoalLook.set(-15.5, 16.0, -158.0);
    } else if (state.gazeType === 'tram') {
      _camGoalPos.set(TRAM_X - 2.3, GROUND_Y + 1.55, TRAM_Z + 15.2);
      _camGoalLook.set(TRAM_X + 3.4, GROUND_Y + 2.15, TRAM_Z - 4.0);
    }
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 3.2));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 3.2));
    camera.lookAt(_curLook);
    if (charModel) charModel.visible = true;
    return;
  }

  const mode = CAM_MODES[state.camModeIdx];
  const isPortrait = camera.aspect < 0.85;

  if (mode === 'PS2 FIXED') {
    if (charModel) charModel.visible = true;
    let fc = FIXED_CAMS.ROOM_MAIN;
    if (state.zone === 'ROOM_704') {
      if (pz < -6.35) fc = FIXED_CAMS.ROOM_PARAPET;
      else if (pz > -2.35) fc = FIXED_CAMS.ROOM_DOOR;
      else if (px < -1.1 && pz > -4.6) fc = FIXED_CAMS.ROOM_PUDDLE;
      else fc = FIXED_CAMS.ROOM_MAIN;
    } else if (state.zone === 'CORRIDOR_7F') {
      if (px < -5.0) fc = FIXED_CAMS.CORR_WEST;
      else if (px > 5.0) fc = FIXED_CAMS.CORR_EAST;
      else fc = FIXED_CAMS.CORR_CENTER;
    } else if (state.zone === 'LOBBY_1F') {
      fc = FIXED_CAMS.LOBBY_1F;
    } else if (px > 460.0) {
      fc = FIXED_CAMS.EXT_TRAM;
    } else {
      fc = pz > -34.0 ? FIXED_CAMS.EXT_FACADE : FIXED_CAMS.EXT_BOULEVARD;
    }
    camera.fov = isPortrait ? fc.fov + 8 : fc.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(fc.pos);
    _curLook.set(
      THREE.MathUtils.lerp(fc.look.x, px, 0.28),
      THREE.MathUtils.lerp(fc.look.y, py + 1.25, 0.25),
      THREE.MathUtils.lerp(fc.look.z, pz, 0.25)
    );
    camera.lookAt(_curLook);
  } else if (mode === 'FOLLOW') {
    const baseFov = (state.zone === 'EXTERIOR' ? 56 : 52) + (isPortrait ? 5 : 0);
    camera.fov = baseFov + state.runFovBoost;
    camera.updateProjectionMatrix();
    const desiredDist = (state.zone === 'EXTERIOR' ? Math.max(state.camDist, 3.1) : Math.min(state.camDist, 3.1)) + state.runBlend * 0.32;
    const ox = Math.sin(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * desiredDist;
    const oy = Math.sin(state.camOrbitPitch) * desiredDist;
    const oz = Math.cos(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * desiredDist;

    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.045 * state.runBlend;
    _camPivot.set(px, py + 1.38, pz);
    _camGoalPos.set(px + ox, py + 1.38 + oy + runBobY, pz + oz);
    // Floor clearance so camera NEVER clips below floor or ceiling!
    const minCamY = state.zone === 'EXTERIOR' ? GROUND_Y + 0.48 : py + 0.36;
    const maxCamY = state.zone === 'EXTERIOR' ? GROUND_Y + 18.0 : py + 2.42;
    _camGoalPos.y = THREE.MathUtils.clamp(_camGoalPos.y, minCamY, maxCamY);

    // Multi-ray sphere collision against ALL COL_* boxes: snap IN fast on hit, ease OUT smoothly!
    const safeDist = resolveCameraCollision(_camPivot, _camGoalPos);
    const lerpRate = safeDist < state.camActualDist ? 36.0 : 7.5;
    state.camActualDist = THREE.MathUtils.lerp(state.camActualDist, safeDist, 1 - Math.exp(-dt * lerpRate));
    _camRayDir.subVectors(_camGoalPos, _camPivot);
    if (_camRayDir.lengthSq() > 1e-6) {
      _camRayDir.normalize();
      _camGoalPos.copy(_camPivot).addScaledVector(_camRayDir, state.camActualDist);
    }
    _camGoalPos.y = THREE.MathUtils.clamp(_camGoalPos.y, minCamY, maxCamY);

    const skyTilt = state.zone === 'EXTERIOR' ? Math.max(0, -state.camOrbitPitch) * 14.0 : 0.0;
    const lookFwdX = -Math.sin(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 4.5 : 1.05);
    const lookFwdZ = -Math.cos(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 4.5 : 1.05);
    _camGoalLook.set(px + lookFwdX, py + 1.28 + skyTilt, pz + lookFwdZ);

    const posRate = safeDist < desiredDist - 0.05 ? 40.0 : 14.0;
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * posRate));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 12));
    camera.lookAt(_curLook);

    // Anti-pink-inside-character safeguard: hide character mesh whenever camera compresses close to body/head!
    if (charModel) {
      charModel.visible = camera.position.distanceTo(_camPivot) >= 0.86;
    }
  } else if (mode === 'SHOULDER') {
    camera.fov = (isPortrait ? 56 : 50) + state.runFovBoost;
    camera.updateProjectionMatrix();
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    const rightX = Math.cos(state.yaw);
    const rightZ = -Math.sin(state.yaw);
    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.045 * state.runBlend;
    // Portrait aspect adapts right-offset & back-distance so character is never cropped off right edge!
    const rightOff = isPortrait ? 0.19 : 0.36;
    const backDist = (isPortrait ? 1.72 : 1.50) + state.runBlend * 0.24;
    _camPivot.set(px, py + 1.44, pz);
    _camGoalPos.set(
      px - fwdX * backDist + rightX * rightOff,
      THREE.MathUtils.clamp(py + 1.48 + runBobY, py + 0.42, state.zone === 'EXTERIOR' ? GROUND_Y + 18 : py + 2.40),
      pz - fwdZ * backDist + rightZ * rightOff
    );
    const safeDist = resolveCameraCollision(_camPivot, _camGoalPos);
    _camRayDir.subVectors(_camGoalPos, _camPivot);
    if (_camRayDir.lengthSq() > 1e-6) {
      _camRayDir.normalize();
      _camGoalPos.copy(_camPivot).addScaledVector(_camRayDir, safeDist);
    }
    _camGoalLook.set(px + fwdX * 6.0 + rightX * (rightOff * 0.45), py + 1.34 - state.camOrbitPitch * 3.0, pz + fwdZ * 6.0 + rightZ * (rightOff * 0.45));
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 20));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 12));
    camera.lookAt(_curLook);
    if (charModel) {
      charModel.visible = camera.position.distanceTo(_camPivot) >= 0.86;
    }
  } else if (mode === 'FIRST PERSON') {
    if (charModel) charModel.visible = false;
    camera.fov = (isPortrait ? 66 : 62) + state.runFovBoost;
    camera.updateProjectionMatrix();
    const fpYaw = state.camOrbitYaw + Math.PI;
    const fwdX = Math.sin(fpYaw);
    const fwdZ = Math.cos(fpYaw);
    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.055 * state.runBlend;
    const eyeY = py + 1.56 + runBobY;
    // Slight back-off if standing right against a wall/mailbox so near plane never clips inside!
    _camPivot.set(px, eyeY, pz);
    _camGoalPos.set(px + fwdX * 0.36, eyeY, pz + fwdZ * 0.36);
    const fwdClear = resolveCameraCollision(_camPivot, _camGoalPos);
    const pullBack = fwdClear < 0.36 ? Math.min(0.14, 0.36 - fwdClear) : 0.0;
    camera.position.set(px - fwdX * pullBack, eyeY, pz - fwdZ * pullBack);
    const lookPitch = THREE.MathUtils.clamp(state.camOrbitPitch, -0.58, 0.58);
    camera.lookAt(
      camera.position.x + fwdX * 8.0,
      eyeY - Math.sin(lookPitch) * 7.2,
      camera.position.z + fwdZ * 8.0
    );
  }
}

// ============================================================================
// MAIN LOOP
// ============================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = performance.now() * 0.001;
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
    const progress = THREE.MathUtils.clamp(standUpAction.time / 4.85, 0, 1);
    if (charModel) {
      charModel.position.y = THREE.MathUtils.lerp(standUpGroundedY, uprightGroundedY, Math.pow(progress, 3));
    }
    if (standUpAction.time >= 4.85) {
      enterPlayableMode();
    }
  }

  // Playable movement, stamina sprint & watertight multi-zone collisions
  if (state.portalCooldown > 0) {
    state.portalCooldown = Math.max(0, state.portalCooldown - dt);
  }
  let moveNorm = 0;
  let isSprinting = false;
  if (state.started && !state.menuOpen && !state.mapOpen && state.mode === 'play' && !state.dialogueOpen) {
    const camMode = CAM_MODES[state.camModeIdx];
    let inX = touchState.joyX;
    let inZ = touchState.joyY;
    if (keys['KeyW'] || keys['ArrowUp'])    inZ += 1;
    if (keys['KeyS'] || keys['ArrowDown'])  inZ -= 1;
    if (keys['KeyA'] || keys['ArrowLeft'])  inX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
    const rawMag = Math.hypot(inX, inZ);
    const isMoving = rawMag > 0.08;
    const wantsRun = state.shiftHeld || !!(keys['ShiftLeft'] || keys['ShiftRight']) || state.autoRun || state.doubleTapRun;

    // Stamina management (drains while sprinting, recovers while walking/standing)
    if (isMoving && wantsRun && !state.exhausted && state.stamina > 0.5) {
      isSprinting = true;
      const drainRate = state.zone === 'EXTERIOR' ? 10.5 : 13.0;
      state.stamina = Math.max(0, state.stamina - drainRate * dt);
      if (state.stamina <= 0.5) {
        state.exhausted = true;
        audio.playBreath(true);
      } else if (state.stamina < 30) {
        state.breathTimer -= dt;
        if (state.breathTimer <= 0) {
          audio.playBreath(false);
          state.breathTimer = 1.35;
        }
      }
    } else {
      const recovRate = isMoving ? 15.0 : 25.0;
      state.stamina = Math.min(100, state.stamina + recovRate * dt);
      if (state.exhausted && state.stamina >= 24) {
        state.exhausted = false;
      }
    }

    // Smooth sprint blend for animations & FOV kick
    const targetRunBlend = (isMoving && isSprinting) ? 1.0 : 0.0;
    state.runBlend = THREE.MathUtils.lerp(state.runBlend, targetRunBlend, 1 - Math.exp(-dt * 8.5));
    state.runFovBoost = THREE.MathUtils.lerp(state.runFovBoost, isSprinting ? 6.5 : 0.0, 1 - Math.exp(-dt * 6.0));

    // Keep character yaw synced with camera look direction in FIRST PERSON!
    if (camMode === 'FIRST PERSON') {
      state.yaw = state.camOrbitYaw + Math.PI;
      playerRoot.rotation.y = state.yaw;
    }

    if (isMoving) {
      const analogMag = Math.min(1.0, rawMag);
      inX /= rawMag;
      inZ /= rawMag;

      let refYaw;
      if (camMode === 'FIRST PERSON') {
        refYaw = state.camOrbitYaw + Math.PI;
        state.moveRefYaw = refYaw;
      } else {
        const camFwd = new THREE.Vector3();
        camera.getWorldDirection(camFwd);
        camFwd.y = 0;
        if (camFwd.lengthSq() < 1e-4) camFwd.set(0, 0, -1);
        camFwd.normalize();
        const liveCamYaw = Math.atan2(camFwd.x, camFwd.z);
        const manualCamDrag = isDragging || touchState.camId !== null;
        if (state.moveRefYaw === null || manualCamDrag || camMode === 'PS2 FIXED') {
          state.moveRefYaw = liveCamYaw;
        } else if (inZ > 0.25) {
          // Gently track camera only when pushing forward so strafing/reversing NEVER causes circling or wall-sticking!
          let yd = liveCamYaw - state.moveRefYaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          state.moveRefYaw += yd * Math.min(1, dt * 1.6);
        }
        refYaw = state.moveRefYaw;
      }

      const fwdX = Math.sin(refYaw);
      const fwdZ = Math.cos(refYaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;
      const moveDirX = fwdX * inZ + rightX * inX;
      const moveDirZ = fwdZ * inZ + rightZ * inX;
      const mLen = Math.hypot(moveDirX, moveDirZ) || 1;
      const mdx = moveDirX / mLen;
      const mdz = moveDirZ / mLen;

      // Brisk default movement speed -> fast sprint (3.1/5.6 indoors, 4.6/9.2 outdoors!)
      const walkSpeed = state.zone === 'EXTERIOR' ? 4.60 : 3.10;
      const runSpeed  = state.zone === 'EXTERIOR' ? 9.20 : 5.60;
      const speed = THREE.MathUtils.lerp(walkSpeed, runSpeed, state.runBlend) * analogMag;
      const ox = playerRoot.position.x;
      const oz = playerRoot.position.z;
      const nx = ox + mdx * speed * dt;
      const nz = oz + mdz * speed * dt;

      // Axis-sliding collision against Room 704 / 7F Corridor / 1F Lobby / Exterior Building 12 walls!
      if (isWalkable(nx, nz, state.floor)) {
        playerRoot.position.x = nx;
        playerRoot.position.z = nz;
      } else if (isWalkable(nx, oz, state.floor)) {
        playerRoot.position.x = nx;
      } else if (isWalkable(ox, nz, state.floor)) {
        playerRoot.position.z = nz;
      }

      if (camMode !== 'FIRST PERSON') {
        const targetYaw = Math.atan2(mdx, mdz);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.yaw += diff * Math.min(1, dt * (11 + state.runBlend * 4));
        playerRoot.rotation.y = state.yaw;

        // When moving toward the camera in FOLLOW mode without dragging, gently orbit so character doesn't blow up the screen!
        if (camMode === 'FOLLOW' && inZ < -0.35 && !isDragging && touchState.camId === null) {
          const behindOrbit = state.yaw - Math.PI;
          let od = behindOrbit - state.camOrbitYaw;
          while (od > Math.PI) od -= Math.PI * 2;
          while (od < -Math.PI) od += Math.PI * 2;
          state.camOrbitYaw += od * Math.min(1, dt * 1.15);
        }
      }
      moveNorm = analogMag;
    } else {
      // Reset latched movement basis cleanly once input is released
      state.moveRefYaw = null;
    }

    // Update stamina & movement HUD indicators
    if (staminaFill) staminaFill.style.width = `${state.stamina.toFixed(1)}%`;
    if (hudStamina) {
      hudStamina.classList.toggle('low', state.stamina < 28 && !state.exhausted);
      hudStamina.classList.toggle('exhausted', state.exhausted);
    }
    if (hudMoveMode) {
      if (state.exhausted) {
        hudMoveMode.textContent = 'TIRED';
        hudMoveMode.classList.remove('sprinting');
      } else if (isSprinting) {
        hudMoveMode.textContent = state.autoRun ? 'RUN (AUTO)' : 'RUN';
        hudMoveMode.classList.add('sprinting');
      } else {
        hudMoveMode.textContent = state.autoRun ? 'AUTO-RUN ON' : 'WALK';
        hudMoveMode.classList.toggle('sprinting', state.autoRun);
      }
    }

    // Keep vertical elevation synced cleanly (e.g. 1F Lobby -18.60m -> 2 porch steps -> Courtyard -18.90m!)
    const targetY = getFloorHeightY(playerRoot.position.x, playerRoot.position.z, state.floor);
    playerRoot.position.y = THREE.MathUtils.lerp(playerRoot.position.y, targetY, Math.min(1, dt * 16));

    // Update live zone, visited MAP_* tracking, objective HUD & periodic auto-save
    markVisitedZone(playerRoot.position.x, playerRoot.position.z, state.floor);
    const newZone = getCurrentZone(playerRoot.position.x, playerRoot.position.z, state.floor);
    if (newZone !== state.zone) {
      state.zone = newZone;
      updateObjectiveHUD();
      saveGameState(true);
    } else {
      saveGameState(false);
    }
    if (hudLocText) {
      const locStr = getZoneDisplayName(state.zone);
      if (hudLocText.textContent !== locStr) hudLocText.textContent = locStr;
    }
    updateObjectiveHUD();

    // 3-Condition Hotspot Selection: (1) Distance + (2) Facing Direction + (3) Line-of-Sight (zero through-wall prompts!)
    const pEyeY = playerRoot.position.y + 1.25;
    _losFrom.set(playerRoot.position.x, pEyeY, playerRoot.position.z);
    const faceYaw = camMode === 'FIRST PERSON' ? (state.camOrbitYaw + Math.PI) : state.yaw;
    const faceX = Math.sin(faceYaw);
    const faceZ = Math.cos(faceYaw);
    const minDot = camMode === 'FIRST PERSON' ? 0.48 : 0.30;

    let best = null;
    let bestScore = Infinity;
    let bestMarker = null;

    for (const hs of HOTSPOTS) {
      if (hs.floor !== state.floor) continue;
      if (hs.isPortal && state.portalCooldown > 0) continue;
      if (hs.isExitGuide && state.zone !== 'LOBBY_1F') continue;

      // Evaluate primary point + any alternate points (e.g. both red boards in 1F Lobby for INV_11!)
      const candidates = [{ pos: hs.pos, markerPos: hs.markerPos || hs.pos }];
      if (Array.isArray(hs.altPoints)) {
        for (const ap of hs.altPoints) candidates.push(ap);
      }

      for (const cand of candidates) {
        const dx = cand.pos.x - playerRoot.position.x;
        const dz = cand.pos.z - playerRoot.position.z;
        const d = Math.hypot(dx, dz);
        if (d >= hs.radius) continue;

        // Facing cone check (always toward target; tiny grace only when standing directly over a floor item < 0.55m)
        const mPos = cand.markerPos || cand.pos;
        const tdx = mPos.x - playerRoot.position.x;
        const tdz = mPos.z - playerRoot.position.z;
        const tdLen = Math.hypot(tdx, tdz);
        let dot = 1.0;
        if (tdLen > 0.35) {
          dot = (tdx / tdLen) * faceX + (tdz / tdLen) * faceZ;
          if (dot < minDot) continue;
        }

        // Line-of-Sight check against COL_* vertical wall boxes (no through-wall triggers!)
        if (!hasLineOfSight(_losFrom, mPos)) continue;

        const score = d - dot * 0.48;
        if (score < bestScore) {
          bestScore = score;
          best = hs;
          bestMarker = mPos;
        }
      }
    }

    state.activeHotspot = best;
    if (best && bestMarker) {
      state.activeTargetWorldPos.copy(bestMarker);
      targetMarkerGroup.visible = true;
      targetMarkerGroup.position.set(
        bestMarker.x,
        bestMarker.y + 0.16 + Math.sin(elapsed * 3.6) * 0.04,
        bestMarker.z
      );
      markerDiamond.rotation.y = elapsed * 2.1;
      markerDiamond.rotation.x = Math.sin(elapsed * 1.4) * 0.35;
      markerRing.quaternion.copy(camera.quaternion);
      const pulse = 0.92 + 0.12 * Math.sin(elapsed * 4.2);
      markerRing.scale.setScalar(pulse);

      interactLabel.textContent = best.label;
      interactPrompt.classList.remove('hidden');
      if (btnTouchAct) {
        btnTouchAct.textContent = best.isExitGuide ? '中庭へ出る' : (best.isPortal ? '階段移動' : '調べる');
        btnTouchAct.classList.remove('hidden');
      }
    } else {
      targetMarkerGroup.visible = false;
      interactPrompt.classList.add('hidden');
      if (btnTouchAct) btnTouchAct.classList.add('hidden');
    }
  } else {
    state.runBlend = THREE.MathUtils.lerp(state.runBlend, 0.0, 1 - Math.exp(-dt * 8));
    state.runFovBoost = THREE.MathUtils.lerp(state.runFovBoost, 0.0, 1 - Math.exp(-dt * 6));
    targetMarkerGroup.visible = false;
    interactPrompt.classList.add('hidden');
    if (btnTouchAct) btnTouchAct.classList.add('hidden');
  }

  if (state.started && (state.mode === 'play' || state.mode === 'gaze')) {
    updateProceduralPose(dt, moveNorm, state.runBlend);
  }

  // Subtle PS2 hallway tungsten bulb flicker + guaranteed minimum ambient floor (never pitch-black!)
  const flicker = 0.92 + 0.08 * Math.sin(elapsed * 21.0) * Math.sin(elapsed * 6.8);
  const softDrop = Math.sin(elapsed * 2.1) > 0.975 ? 0.72 : 1.0;
  for (let i = 0; i < corrLights.length; i++) {
    const cl = corrLights[i];
    const mod = i === 4 ? flicker * softDrop : (i % 2 === 0 ? flicker : (0.95 + 0.05 * Math.sin(elapsed * 10.5 + i)));
    cl.light.intensity = cl.base * mod;
  }
  stairLight7F.intensity = 4.8 * (0.95 + 0.05 * Math.sin(elapsed * 9.0));
  stairLight1F.intensity = 4.8 * (0.95 + 0.05 * Math.sin(elapsed * 9.5));
  lobbyLightS.intensity  = 5.2 * (0.96 + 0.04 * Math.sin(elapsed * 12.0));
  lobbyLightN.intensity  = 5.2 * (0.96 + 0.04 * Math.sin(elapsed * 13.5));

  const targetAmb = state.zone === 'EXTERIOR' ? 0.62 : (state.zone === 'CORRIDOR_7F' ? 0.56 : 0.52);
  ambientFloor.intensity = THREE.MathUtils.lerp(ambientFloor.intensity, targetAmb, Math.min(1, dt * 4));

  const tramBlend = state.zone === 'EXTERIOR'
    ? THREE.MathUtils.clamp((playerRoot.position.x - 180.0) / 280.0, 0, 1)
    : 0.0;
  scene.fog.color.lerpColors(_fogDayCol, _fogDuskCol, tramBlend);
  const wantSky = tramBlend > 0.45 ? duskSkyTex : skyTex;
  if (scene.background !== wantSky) scene.background = wantSky;
  tramRearGlow.intensity = 18.0 * (0.96 + 0.04 * Math.sin(elapsed * 8.5));

  const flashHemiBoost = state.flashlightOn ? 0.14 : 0.0;
  const extHemi = THREE.MathUtils.lerp(1.28, 0.92, tramBlend);
  const targetHemi = (state.zone === 'EXTERIOR' ? extHemi : (state.zone === 'CORRIDOR_7F' ? 0.96 : 1.02)) + flashHemiBoost;
  hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, targetHemi, Math.min(1, dt * 4));

  // Keep directional shadow frustum centered near player outdoors!
  if (state.zone === 'EXTERIOR') {
    dirKey.position.set(playerRoot.position.x + 10, GROUND_Y + 26, playerRoot.position.z - 16);
    dirKey.target.position.set(playerRoot.position.x, GROUND_Y, playerRoot.position.z);
  } else if (state.floor === '7F') {
    dirKey.position.set(1.5, 12.0, -24.0);
    dirKey.target.position.set(-0.2, 0.0, -3.5);
  }

  // Balanced flashlight beam & soft spill (illuminates dark corners WITHOUT blowing out close walls/blue mailboxes to white!)
  const py = playerRoot.position.y;
  if (state.flashlightOn) {
    flashlight.intensity = 15.5 + Math.sin(elapsed * 22.0) * 0.35;
    flashFill.intensity = 2.4;
    const beamYaw = CAM_MODES[state.camModeIdx] === 'FIRST PERSON' ? (state.camOrbitYaw + Math.PI) : state.yaw;
    const fx = Math.sin(beamYaw);
    const fz = Math.cos(beamYaw);
    flashlight.position.set(playerRoot.position.x + fx * 0.22, py + 1.38, playerRoot.position.z + fz * 0.22);
    flashTarget.position.set(playerRoot.position.x + fx * 9.0, py + 1.22 - state.camOrbitPitch * 2.2, playerRoot.position.z + fz * 9.0);
    flashFill.position.set(playerRoot.position.x + fx * 0.65, py + 1.48, playerRoot.position.z + fz * 0.65);
  } else {
    flashlight.intensity = 0.0;
    flashFill.intensity = 0.0;
  }

  // Dynamic Wind & Geiger Counter across zones (quiet in corridor, howling outside & high near the 16F tower!)
  let windLvl = 0.2;
  let radLvl = 0.15;
  if (state.zone === 'ROOM_704') {
    const nearWin = THREE.MathUtils.clamp((-playerRoot.position.z - 3.0) / 4.4, 0, 1);
    windLvl = 0.25 + nearWin * 0.75;
    radLvl = nearWin;
  } else if (state.zone === 'CORRIDOR_7F' || state.zone === 'LOBBY_1F') {
    windLvl = 0.12;
    radLvl = 0.18;
  } else {
    const nearTower = THREE.MathUtils.clamp((-playerRoot.position.z - 20.0) / 110.0, 0, 1);
    windLvl = 1.25;
    radLvl = 0.45 + nearTower * 1.15;
  }

  if (state.started) {
    audio.update(dt, windLvl, radLvl);
    const rad = 0.28 + radLvl * 1.95 + Math.sin(elapsed * 7.0) * 0.08 + Math.random() * 0.06;
    geigerVal.textContent = rad.toFixed(2);
    hudGeiger.classList.toggle('high', rad > 1.35);
  }

  updateCamera(dt);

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
