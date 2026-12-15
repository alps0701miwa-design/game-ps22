import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PripyatAudio } from './audio.js?v=20261215g';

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
const mapTabExt      = document.getElementById('map-tab-ext');
const mapTab16f      = document.getElementById('map-tab-16f');
const mapTab9f       = document.getElementById('map-tab-9f');
const mapCloseBtn    = document.getElementById('map-close-btn');
const mapRecordBanner= document.getElementById('map-record-banner');
const floorMapCanvas = document.getElementById('floor-map-canvas');
const rotateOverlay  = document.getElementById('rotate-overlay');
const btnLockLandscape = document.getElementById('btn-lock-landscape');
const rotateStatus   = document.getElementById('rotate-status');

const audio = new PripyatAudio();
const GROUND_Y   = -18.90; // Courtyard concrete plaza level (synced to pripyat_ruins_ps2_apartment.blend!)
const LOBBY_1F_Y = -18.60; // 1F Entrance Lobby floor (+0.30m concrete porch steps above courtyard!)
const STORY_H    = 3.10;   // Story-to-story height (1F=-18.6 .. 7F=0.0)
const FLOOR_2F_Y = LOBBY_1F_Y + STORY_H;       // -15.50 (16F & 9F 2F level)
const FLOOR_3F_Y = LOBBY_1F_Y + STORY_H * 2.0; // -12.40 (16F 3F level)
const FLOOR_YS   = [0, 1, 2, 3, 4, 5, 6].map((i) => LOBBY_1F_Y + i * STORY_H); // idx 0=1F(-18.6) .. idx 6=7F(0.0)

function isDanchi16Zone(z) { return typeof z === 'string' && z.startsWith('DANCHI16_'); }
function isDanchi9Zone(z)  { return typeof z === 'string' && z.startsWith('DANCHI9_'); }
function isAnyStairZone(z) { return z === 'STAIRWELL' || z === 'DANCHI16_STAIR' || z === 'DANCHI9_STAIR'; }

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
renderer.toneMappingExposure = 1.00;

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

      // 1) Half-res PS2 subtle bloom (high threshold prevents close-wall / face / tram whiteout!)
      vec2 tx = 2.5 / uRes;
      vec3 bloom = vec3(0.0);
      for (int dx = -1; dx <= 1; dx++) {
        for (int dy = -1; dy <= 1; dy++) {
          vec3 s = texture2D(tDiffuse, uv + vec2(float(dx), float(dy)) * tx).rgb;
          bloom += max(s - vec3(0.86), vec3(0.0));
        }
      }
      bloom /= 9.0;
      col += bloom * 0.14;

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

// Dedicated Continuous Stairwell lights on EVERY story (1F .. 7F) — BOTH North landing & South half-landing!
const stairLights = [];
for (const fy of FLOOR_YS) {
  const ltN = new THREE.PointLight(0xf6dfa8, 4.0, 10.5, 1.40);
  ltN.position.set(1.90, fy + 2.30, 2.86);
  scene.add(ltN);
  stairLights.push(ltN);

  const ltS = new THREE.PointLight(0xf2d69e, 3.6, 10.5, 1.42);
  ltS.position.set(1.90, fy + 0.85, 5.18);
  scene.add(ltS);
  stairLights.push(ltS);
}

// 1F Entrance Lobby balanced bulbs + crisp courtyard doorway daylight spill
const lobbyLightS = new THREE.PointLight(0xffe5bc, 4.6, 13.5, 1.38);
lobbyLightS.position.set(0.0, LOBBY_1F_Y + 2.30, 0.35);
scene.add(lobbyLightS);

const lobbyLightN = new THREE.PointLight(0xffe7c4, 4.6, 13.5, 1.38);
lobbyLightN.position.set(0.0, LOBBY_1F_Y + 2.30, -4.65);
scene.add(lobbyLightN);

const lobbyDoorBounce = new THREE.PointLight(0xc2d8ce, 4.8, 13.0, 1.30);
lobbyDoorBounce.position.set(0.0, LOBBY_1F_Y + 2.05, -8.55);
scene.add(lobbyDoorBounce);

// Tram Avenue (#127 Line 8) warm cabin spill + headlight + signal lights (glTF: X=320.0, Z=-63.4)
const TRAM_X = 320.00;
const TRAM_Z = -63.40;
const tramRearGlow = new THREE.PointLight(0xffbd58, 12.0, 26.0, 1.35);
tramRearGlow.position.set(TRAM_X, GROUND_Y + 2.15, TRAM_Z + 6.4);
scene.add(tramRearGlow);

const tramHeadGlow = new THREE.PointLight(0xffe7b2, 9.0, 20.0, 1.35);
tramHeadGlow.position.set(TRAM_X, GROUND_Y + 1.45, TRAM_Z - 6.8);
scene.add(tramHeadGlow);

const tramSigGlow = new THREE.PointLight(0xffd778, 6.0, 16.0, 1.40);
tramSigGlow.position.set(TRAM_X + 4.45, GROUND_Y + 3.25, TRAM_Z + 1.0);
scene.add(tramSigGlow);

// 16F Tower & 9F LongBlock Entrance Porch Lamps (warm dim glow visible from afar!) + Interior Fluorescent/Window Bounce Lights
const danchiPorch16 = new THREE.PointLight(0xffd496, 6.5, 16.0, 1.45);
danchiPorch16.position.set(-16.0, LOBBY_1F_Y + 2.48, -147.6);
scene.add(danchiPorch16);

const danchiPorch9 = new THREE.PointLight(0xffd496, 6.5, 16.0, 1.45);
danchiPorch9.position.set(34.0, LOBBY_1F_Y + 2.48, -157.1);
scene.add(danchiPorch9);

const danchiInteriorLights = [
  // 16F 1F Lobby, Stairwell & 2F/3F Vaulted Corridors + Rooms (muted overcast & dim fluorescent)
  { bldg: 16, x: -16.0, y: LOBBY_1F_Y + 2.35, z: -153.2, base: 4.4, dist: 15.0, color: 0xf4e3be, flick: false },
  { bldg: 16, x: -14.2, y: LOBBY_1F_Y + 2.35, z: -163.8, base: 4.0, dist: 14.0, color: 0xebd9b4, flick: false },
  { bldg: 16, x: -19.5, y: LOBBY_1F_Y + 2.25, z: -161.4, base: 3.6, dist: 11.0, color: 0xe6d4ae, flick: false },
  { bldg: 16, x: -19.5, y: FLOOR_2F_Y + 2.25, z: -161.4, base: 3.6, dist: 11.0, color: 0xe6d4ae, flick: false },
  { bldg: 16, x: -24.0, y: FLOOR_2F_Y + 2.35, z: -164.8, base: 3.8, dist: 16.0, color: 0xd0ded6, flick: false },
  { bldg: 16, x: -14.5, y: FLOOR_2F_Y + 2.35, z: -164.8, base: 3.8, dist: 16.0, color: 0xe2e4cc, flick: true  },
  { bldg: 16, x: -25.6, y: FLOOR_2F_Y + 2.20, z: -158.8, base: 3.8, dist: 13.0, color: 0xbecfc7, flick: false },
  { bldg: 16, x:  -5.8, y: FLOOR_2F_Y + 2.20, z: -153.5, base: 4.4, dist: 14.0, color: 0xc2d3cb, flick: false },
  { bldg: 16, x: -22.0, y: FLOOR_3F_Y + 2.35, z: -164.8, base: 3.8, dist: 16.0, color: 0xdce0ca, flick: true  },
  { bldg: 16, x: -13.0, y: FLOOR_3F_Y + 2.35, z: -160.0, base: 3.6, dist: 15.0, color: 0xd0ded6, flick: false },
  { bldg: 16, x:  -5.8, y: FLOOR_3F_Y + 2.20, z: -153.5, base: 4.6, dist: 14.5, color: 0xc5d6ce, flick: false },
  // 9F 1F Lobby, Stairwell & 2F 73m Vaulted Corridor + 3 Gridded-Window Rooms
  { bldg: 9,  x:  34.0, y: LOBBY_1F_Y + 2.35, z: -162.5, base: 4.6, dist: 16.0, color: 0xf4e3be, flick: false },
  { bldg: 9,  x:  33.5, y: LOBBY_1F_Y + 2.35, z: -170.8, base: 4.0, dist: 14.0, color: 0xebd9b4, flick: false },
  { bldg: 9,  x:  39.0, y: LOBBY_1F_Y + 2.25, z: -167.8, base: 3.8, dist: 11.5, color: 0xe6d4ae, flick: false },
  { bldg: 9,  x:   8.0, y: FLOOR_2F_Y + 2.35, z: -171.3, base: 3.8, dist: 18.0, color: 0xcad8d0, flick: false },
  { bldg: 9,  x:  22.0, y: FLOOR_2F_Y + 2.35, z: -171.3, base: 4.0, dist: 18.0, color: 0xdde0ca, flick: true  },
  { bldg: 9,  x:  36.0, y: FLOOR_2F_Y + 2.35, z: -171.3, base: 4.2, dist: 18.0, color: 0xd0ded6, flick: false },
  { bldg: 9,  x:  50.0, y: FLOOR_2F_Y + 2.35, z: -171.3, base: 4.0, dist: 18.0, color: 0xdde0ca, flick: true  },
  { bldg: 9,  x:  64.0, y: FLOOR_2F_Y + 2.35, z: -171.3, base: 3.8, dist: 18.0, color: 0xcad8d0, flick: false },
  { bldg: 9,  x:  13.8, y: FLOOR_2F_Y + 2.20, z: -162.8, base: 4.2, dist: 14.5, color: 0xc2d3cb, flick: false },
  { bldg: 9,  x:  31.8, y: FLOOR_2F_Y + 2.20, z: -162.8, base: 4.4, dist: 14.5, color: 0xc5d6ce, flick: false },
  { bldg: 9,  x:  55.8, y: FLOOR_2F_Y + 2.20, z: -162.8, base: 4.2, dist: 14.5, color: 0xc2d3cb, flick: false },
].map((cfg) => {
  const lt = new THREE.PointLight(cfg.color, cfg.base, cfg.dist, 1.38);
  lt.position.set(cfg.x, cfg.y, cfg.z);
  lt.visible = false; // Enabled automatically when player approaches/enters 16F or 9F!
  scene.add(lt);
  return { ...cfg, light: lt };
});

const _fogDayCol = new THREE.Color(FOG_HEX);

// Gentle Survival-Horror Flashlight (F key toggles!) — zero close-range whiteout/halo on faces, walls, or tram!
const flashlight = new THREE.SpotLight(0xfff0d4, 0.0, 24.0, Math.PI / 3.4, 0.86, 2.0);
flashlight.castShadow = false;
const flashTarget = new THREE.Object3D();
scene.add(flashlight);
scene.add(flashTarget);
flashlight.target = flashTarget;

const flashFill = new THREE.PointLight(0xffe8c2, 0.0, 7.2, 2.0);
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

  // 1) 7F Apartment Corridor Unit Number Plaques (701 .. 709) mounted FLUSH on the solid lintel wall above each doorframe!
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
        roughness: 0.78,
        metalness: 0.12,
        emissive: new THREE.Color(0x222a26),
        emissiveIntensity: 0.28,
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.135), mat);
      const isNorth = ud.side === 'N';
      // Wall lintel above door (Y = 2.19m) — 2mm flush against plaster wall so zero protrusion or tilt!
      plate.position.set(ud.pos[0], 2.19, isNorth ? 0.452 : 2.598);
      plate.rotation.y = isNorth ? 0 : Math.PI;
      group.add(plate);
    }
  }

  // 1b) Soviet Stenciled Stairwell Floor Numbers (1F .. 7F) mounted FLUSH on concrete walls (never floating!)
  for (let i = 0; i < FLOOR_YS.length; i++) {
    const fn = i + 1;
    const fy = FLOOR_YS[i];
    const fTex = createTextPlateTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#2b322e';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8b968a';
      g.lineWidth = 5;
      g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#e6e2cf';
      g.font = 'bold 64px "Consolas", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`${fn}F`, w * 0.5, h * 0.54);
    });
    const fMat = new THREE.MeshStandardMaterial({
      map: fTex,
      roughness: 0.82,
      emissive: new THREE.Color(0x242a26),
      emissiveIntensity: 0.25,
    });
    const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), fMat);
    if (fn >= 2 && fn <= 6) {
      // Mount FLUSH on Stair_MidWall_2F..6F (Z = 2.51) facing South (+Z) right in front of the stairs!
      fPlate.position.set(1.90, fy + 1.62, 2.516);
      fPlate.rotation.y = 0;
    } else {
      // 1F & 7F have open corridor/lobby at North; mount FLUSH on Stair_ElevatorDivider (X = -0.28)!
      fPlate.position.set(-0.274, fy + 1.62, 2.92);
      fPlate.rotation.y = Math.PI / 2;
    }
    group.add(fPlate);
  }

  // 2) Crisp Soviet Evacuation Route Poster mounted FLUSH on East Lobby Wall (both beside stairwell & on bulletin board!)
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
    roughness: 0.82,
    metalness: 0.04,
    emissive: new THREE.Color(0x3a2e22),
    emissiveIntensity: 0.25,
  });
  // Flush on East Lobby Wall right beside Stairwell arrival (X = 4.147, inside frame at 4.150!)
  const evacStairWall = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.64), evacMat);
  evacStairWall.position.set(4.147, LOBBY_1F_Y + 1.56, -0.55);
  evacStairWall.rotation.y = -Math.PI / 2; // FrontSide facing West (-X) into Lobby!
  group.add(evacStairWall);

  // Flush copy on East Lobby Bulletin Board (X = 4.147, Z = -3.20)
  const evacEast = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.50), evacMat);
  evacEast.position.set(4.147, LOBBY_1F_Y + 1.52, -3.20);
  evacEast.rotation.y = -Math.PI / 2;
  group.add(evacEast);

  // 3) Glowing Soviet Green Front Exit Sign flush on 1F Double Doors lintel (FrontSide facing +Z into Lobby)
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
    roughness: 0.45,
    emissive: new THREE.Color(0x2a7a4c),
    emissiveIntensity: 0.65,
  });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.27), exitMat);
  exitSign.position.set(0.0, LOBBY_1F_Y + 2.38, -8.025);
  exitSign.rotation.y = 0; // FrontSide facing +Z into 1F Lobby — never mirrored!
  group.add(exitSign);

  // 4) Courtyard East Road Signpost (proper 2-sided FrontSide plates so NEVER mirrored from behind!)
  const tramDirFrontTex = createTextPlateTexture(256, 96, (g, w, h) => {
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
    g.fillText('東の大通り → 路面電車 (127)', w * 0.5, 68);
  });
  const tramDirBackTex = createTextPlateTexture(256, 96, (g, w, h) => {
    g.fillStyle = '#252b34';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9aa89e';
    g.lineWidth = 5;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#dfe8e2';
    g.font = 'bold 20px "Consolas", sans-serif';
    g.textAlign = 'center';
    g.fillText('← BUILDING 12', w * 0.5, 34);
    g.fillStyle = '#c4d2c8';
    g.font = 'bold 16px "Yu Gothic UI", sans-serif';
    g.fillText('← 12号棟・中庭へ戻る', w * 0.5, 68);
  });
  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.85 })
  );
  signPost.position.set(22.5, GROUND_Y + 0.95, -22.6); // sunk -0.35m below GROUND_Y!
  group.add(signPost);

  const signHolder = new THREE.Group();
  signHolder.position.set(22.5, GROUND_Y + 1.95, -22.6);
  signHolder.rotation.y = -Math.PI * 0.35;
  const signBacking = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.56, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.88 })
  );
  signHolder.add(signBacking);
  const signFront = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.54),
    new THREE.MeshStandardMaterial({ map: tramDirFrontTex, roughness: 0.65, emissive: new THREE.Color(0x3a3220), emissiveIntensity: 0.35 })
  );
  signFront.position.z = 0.022;
  signHolder.add(signFront);
  const signBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.54),
    new THREE.MeshStandardMaterial({ map: tramDirBackTex, roughness: 0.65, emissive: new THREE.Color(0x28302c), emissiveIntensity: 0.30 })
  );
  signBack.position.z = -0.022;
  signBack.rotation.y = Math.PI; // readable left-to-right from East Road!
  signHolder.add(signBack);
  group.add(signHolder);

  scene.add(group);
}

// Subtle 3D floating highlight marker shown ONLY on the active interactable object (depthTest: true so NEVER drawn on top of character/walls!)
const targetMarkerGroup = new THREE.Group();
targetMarkerGroup.visible = false;
const markerRing = new THREE.Mesh(
  new THREE.RingGeometry(0.09, 0.125, 24),
  new THREE.MeshBasicMaterial({
    color: 0xe8d98c,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthTest: true,
  })
);
const markerDiamond = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.055, 0),
  new THREE.MeshBasicMaterial({
    color: 0xfff2b2,
    transparent: true,
    opacity: 0.90,
    wireframe: true,
    depthTest: true,
  })
);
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

  // --- 1F ENTRANCE LOBBY (INV_10 .. INV_11 — Continuous walk from Central Stairwell & open Front Exit!) ---
  {
    id: 'INV_10',
    floor: '1F',
    pos: new THREE.Vector3(-3.58, LOBBY_1F_Y, -3.05),
    markerPos: new THREE.Vector3(-3.95, LOBBY_1F_Y + 1.38, -3.05),
    radius: 1.95,
    label: '集合郵便受けを調べる',
    title: 'INV_10 // 1階ロビー — 青い集合郵便受け',
    text: '全住戸分の青い金属製郵便受けが並んでいる。704号室の箱には、1986年4月27日付の避難通知ビラが黄ばんだまま挟まっていた。',
  },
  {
    id: 'INV_11',
    floor: '1F',
    pos: new THREE.Vector3(3.55, LOBBY_1F_Y, -0.55),
    markerPos: new THREE.Vector3(4.08, LOBBY_1F_Y + 1.56, -0.55),
    altPoints: [
      {
        pos: new THREE.Vector3(3.55, LOBBY_1F_Y, -3.20),
        markerPos: new THREE.Vector3(4.08, LOBBY_1F_Y + 1.52, -3.20),
      },
    ],
    radius: 2.25,
    label: '避難経路図ポスターを調べる（マップ記録）',
    title: 'INV_11 // 12号棟 避難経路図 — マップ記録完了',
    text: '色褪せた赤い枠の避難経路図だ。7階全住戸・中央階段室・エレベーター・1階ロビーと中庭、さらに東の大通りや北の周回道路、路面電車通りまでの周辺市街図を手元のマップに記録した。（[Tab] または MAPボタンで全体平面図を確認できます）',
    recordsEvacMap: true,
  },

  // --- EXTERIOR PRIPYAT COURTYARD & TRAM AVENUE (INV_12 .. INV_14) ---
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
  {
    id: 'INV_14',
    floor: '1F',
    pos: new THREE.Vector3(TRAM_X, GROUND_Y, TRAM_Z + 7.8),
    markerPos: new THREE.Vector3(TRAM_X, GROUND_Y + 1.85, TRAM_Z + 5.4),
    altPoints: [
      {
        pos: new THREE.Vector3(TRAM_X - 2.6, GROUND_Y, TRAM_Z),
        markerPos: new THREE.Vector3(TRAM_X - 1.38, GROUND_Y + 1.78, TRAM_Z),
      },
      {
        pos: new THREE.Vector3(TRAM_X + 2.6, GROUND_Y, TRAM_Z),
        markerPos: new THREE.Vector3(TRAM_X + 1.38, GROUND_Y + 1.78, TRAM_Z),
      },
      {
        pos: new THREE.Vector3(TRAM_X, GROUND_Y, TRAM_Z - 7.5),
        markerPos: new THREE.Vector3(TRAM_X, GROUND_Y + 1.65, TRAM_Z - 5.45),
      },
    ],
    radius: 4.8,
    label: '8番路面電車（127号車）を調べる',
    title: 'INV_14 // 8番系統 127号車 — 停車した路面電車',
    text: '薄曇りの雪道に8番系統・127号車の路面電車が静かに停まっている。結露と霜に覆われた窓の向こうに暖かな室内灯と乗客の影が滲み、架線の向こうでは信号機と遠くのテールランプだけが光っている。',
    gazeMode: 'tram',
  },

  // --- 16F TOWER (PRIPYAT 16F団地: INV_15 .. INV_18) ---
  {
    id: 'INV_15',
    floor: '1F',
    pos: new THREE.Vector3(-16.0, GROUND_Y, -146.4),
    markerPos: new THREE.Vector3(-16.0, LOBBY_1F_Y + 2.55, -146.5),
    altPoints: [
      { pos: new THREE.Vector3(-16.0, LOBBY_1F_Y, -148.2), markerPos: new THREE.Vector3(-16.0, LOBBY_1F_Y + 1.55, -148.9) },
    ],
    radius: 3.8,
    label: '16F団地 正面入口・表札を調べる',
    title: 'INV_15 // 16F団地 — 正面エントランス（ПОДЪЕЗД 1）',
    text: 'ソ連の紋章を屋上に掲げる16階建て高層団地の入口だ。錆びた鉄扉は半開きになったままで、庇の下に微かな電灯が灯っている。そのまま歩いて1Fロビーから上階へ入れる。',
  },
  {
    id: 'INV_16',
    floor: '16F_1F',
    pos: new THREE.Vector3(-11.4, LOBBY_1F_Y, -153.6),
    markerPos: new THREE.Vector3(-10.22, LOBBY_1F_Y + 1.55, -153.6),
    altPoints: [
      { pos: new THREE.Vector3(-20.4, LOBBY_1F_Y, -153.4), markerPos: new THREE.Vector3(-21.55, LOBBY_1F_Y + 1.45, -153.4) },
    ],
    radius: 2.8,
    label: '16F団地 1Fロビーの避難掲示板を調べる',
    title: 'INV_16 // 16F団地 1Fロビー — 避難経路図と郵便受け',
    text: '湿気で黄ばんだ16F団地の避難掲示板と青い集合郵便受け。エレベーターは停止して扉が歪んだままだが、北奥の中央階段から2階・3階へ歩いて上がれる。',
    recordsEvacMap: true,
  },
  {
    id: 'INV_17',
    floor: '16F_2F',
    pos: new THREE.Vector3(-24.2, FLOOR_2F_Y, -164.4),
    markerPos: new THREE.Vector3(-24.2, FLOOR_2F_Y + 0.72, -165.4),
    radius: 2.8,
    label: '2F廊下の錆びた寝台と落書きを調べる',
    title: 'INV_17 // 16F団地 2Fヴォールト廊下 — 放置された寝台',
    text: 'アーチ天井から剥がれ落ちた漆喰と苔の筋が、錆びた金属製ベッドの上に積もっている。北側の縦長窓から差し込む曇天の光が、埃だらけの廊下を淡く照らしている。',
  },
  {
    id: 'INV_18',
    floor: '16F_3F',
    pos: new THREE.Vector3(-4.2, FLOOR_3F_Y, -153.5),
    markerPos: new THREE.Vector3(-2.7, FLOOR_3F_Y + 1.45, -153.5),
    altPoints: [
      { pos: new THREE.Vector3(-5.8, FLOOR_3F_Y, -150.5), markerPos: new THREE.Vector3(-5.8, FLOOR_3F_Y + 1.45, -149.4) },
    ],
    radius: 3.1,
    label: '3F 301号室の格子窓から外を眺める',
    title: 'INV_18 // 16F団地 3F 301号室 — 格子窓の廃室',
    text: '壁一面の大きな格子窓の向こうに、雪に覆われた9F長大団地と枯れ木、さらに東の路面電車方面まで一望できる。剥がれた壁紙と外れた窓枠が、止まった時間のまま床に散乱している。',
  },

  // --- 9F LONGBLOCK (PRIPYAT 9F長大団地: INV_19 .. INV_22) ---
  {
    id: 'INV_19',
    floor: '1F',
    pos: new THREE.Vector3(34.0, GROUND_Y, -155.8),
    markerPos: new THREE.Vector3(34.0, LOBBY_1F_Y + 2.55, -156.0),
    altPoints: [
      { pos: new THREE.Vector3(34.0, LOBBY_1F_Y, -157.6), markerPos: new THREE.Vector3(34.0, LOBBY_1F_Y + 1.55, -158.4) },
    ],
    radius: 3.8,
    label: '9F長大団地 正面入口・表札を調べる',
    title: 'INV_19 // 9F長大団地 — 正面エントランス（ПОДЪЕЗД 2）',
    text: '東西に長く伸びる9階建て長大団地の正面入口だ。雪の積もったコンクリートの階段と庇の奥、半開きの鉄扉から1Fロビーと長い上階廊下へそのまま足を踏み入れられる。',
  },
  {
    id: 'INV_20',
    floor: '9F_1F',
    pos: new THREE.Vector3(39.4, LOBBY_1F_Y, -163.0),
    markerPos: new THREE.Vector3(40.72, LOBBY_1F_Y + 1.55, -163.0),
    altPoints: [
      { pos: new THREE.Vector3(28.6, LOBBY_1F_Y, -162.8), markerPos: new THREE.Vector3(27.52, LOBBY_1F_Y + 1.45, -162.8) },
    ],
    radius: 2.8,
    label: '9F長大団地 1Fロビーの避難図を調べる',
    title: 'INV_20 // 9F長大団地 1Fロビー — 避難経路図と停止した昇降機',
    text: '横長に連なる住戸配置が記された避難経路図だ。2階の共用廊下は端から端まで70メートル以上続いており、南側の住戸（204・208・212号室）からは中庭と12号棟を見渡せる。',
    recordsEvacMap: true,
  },
  {
    id: 'INV_21',
    floor: '9F_2F',
    pos: new THREE.Vector3(21.5, FLOOR_2F_Y, -170.9),
    markerPos: new THREE.Vector3(21.5, FLOOR_2F_Y + 0.72, -172.0),
    altPoints: [
      { pos: new THREE.Vector3(46.8, FLOOR_2F_Y, -170.9), markerPos: new THREE.Vector3(46.8, FLOOR_2F_Y + 0.72, -172.0) },
    ],
    radius: 3.0,
    label: '長大なヴォールト廊下の寝台と扉を調べる',
    title: 'INV_21 // 9F長大団地 2F 長大なヴォールト廊下',
    text: '果てしなく奥へと伸びるアーチ天井の長い廊下。色褪せた青緑の住戸扉が等間隔に並び、ところどころ蛍光灯が力なく点滅している。突き当たりの格子窓から灰色の光が差し込む。',
  },
  {
    id: 'INV_22',
    floor: '9F_2F',
    pos: new THREE.Vector3(31.8, FLOOR_2F_Y, -160.2),
    markerPos: new THREE.Vector3(31.8, FLOOR_2F_Y + 1.45, -158.8),
    altPoints: [
      { pos: new THREE.Vector3(13.8, FLOOR_2F_Y, -160.2), markerPos: new THREE.Vector3(13.8, FLOOR_2F_Y + 1.45, -158.8) },
      { pos: new THREE.Vector3(55.8, FLOOR_2F_Y, -160.2), markerPos: new THREE.Vector3(55.8, FLOOR_2F_Y + 1.45, -158.8) },
    ],
    radius: 3.2,
    label: '2F南側廃室の格子窓と外れた枠を調べる',
    title: 'INV_22 // 9F長大団地 2F 格子窓の廃室 — 中庭と枯れ木の眺望',
    text: '一部が黄ばみ砕け落ちた大きな格子窓から、枯れ木と雪に沈んだ中庭、そして12号棟の姿が見える。床には外れた木製窓枠とガラス片が転がり、曇天の格子模様が淡く落ちている。',
  },
];

const TOTAL_EXAMINABLE = HOTSPOTS.filter((h) => !h.isPortal).length;
if (totalCountEl) totalCountEl.textContent = String(TOTAL_EXAMINABLE);
const examinedSet = new Set();

// ============================================================================
// GAME STATE & MULTI-ZONE COLLISION / CAMERA SYSTEM
// ============================================================================
const CAM_MODES = ['FOLLOW', 'PS2 FIXED', 'SHOULDER', 'FIRST PERSON'];

const FIXED_CAMS = {
  ROOM_MAIN:     { pos: new THREE.Vector3(-0.28, 1.12, -1.95), look: new THREE.Vector3(-0.18, 0.72, -8.0), fov: 50 },
  ROOM_PARAPET:  { pos: new THREE.Vector3( 1.95, 1.55, -6.55), look: new THREE.Vector3(-1.10, 1.10, -7.2), fov: 48 },
  ROOM_PUDDLE:   { pos: new THREE.Vector3( 1.75, 0.58, -2.55), look: new THREE.Vector3(-0.75, 0.92, -6.2), fov: 52 },
  ROOM_DOOR:     { pos: new THREE.Vector3( 1.65, 2.02, -2.45), look: new THREE.Vector3(-0.20, 1.15,  0.8), fov: 58 },
  CORR_FAR_W:    { pos: new THREE.Vector3(-16.2, 2.02,  1.88), look: new THREE.Vector3(-9.00, 1.18,  1.45), fov: 58 },
  CORR_MID_W:    { pos: new THREE.Vector3(-10.2, 2.02,  1.88), look: new THREE.Vector3(-3.00, 1.18,  1.45), fov: 58 },
  CORR_CENTER:   { pos: new THREE.Vector3( -3.6, 2.02,  1.92), look: new THREE.Vector3( 1.80, 1.18,  1.65), fov: 58 },
  CORR_MID_E:    { pos: new THREE.Vector3( 10.2, 2.02,  1.88), look: new THREE.Vector3( 3.00, 1.18,  1.45), fov: 58 },
  CORR_FAR_E:    { pos: new THREE.Vector3( 16.2, 2.02,  1.88), look: new THREE.Vector3( 9.00, 1.18,  1.45), fov: 58 },
  LOBBY_1F_S:    { pos: new THREE.Vector3(-3.20, LOBBY_1F_Y + 2.02, -5.20), look: new THREE.Vector3( 1.20, LOBBY_1F_Y + 1.15,  2.20), fov: 58 },
  LOBBY_1F_N:    { pos: new THREE.Vector3(-3.20, LOBBY_1F_Y + 2.02,  1.35), look: new THREE.Vector3( 0.35, LOBBY_1F_Y + 1.15, -8.50), fov: 58 },
  EXT_FACADE:    { pos: new THREE.Vector3( 11.5, GROUND_Y + 2.20, -24.5), look: new THREE.Vector3( 0.00, GROUND_Y + 5.50, -8.4), fov: 58 },
  EXT_BOULEVARD: { pos: new THREE.Vector3( 12.0, GROUND_Y + 2.80, -32.0), look: new THREE.Vector3(-4.00, GROUND_Y + 1.60, -45.0), fov: 54 },
  EXT_TRAM:      { pos: new THREE.Vector3(TRAM_X - 2.3, GROUND_Y + 1.55, TRAM_Z + 15.2), look: new THREE.Vector3(TRAM_X + 3.4, GROUND_Y + 2.15, TRAM_Z - 4.0), fov: 46 },
};

const state = {
  started: false,
  menuOpen: false,
  mapOpen: false,
  mapViewFloor: '7F',    // '7F' | '1F' | 'EXT'
  evacMapRecorded: false,
  mode: 'wakeup',        // 'wakeup' | 'play' | 'gaze' | 'transition'
  gazeType: 'window',    // 'window' | 'bldg12' | 'tower16' | 'tram'
  floor: '7F',           // '7F' | '1F' | 'STAIR'
  floorNum: 7,           // Continuous floor number 1..7!
  zone: 'ROOM_704',      // 'ROOM_704' | 'CORRIDOR_7F' | 'STAIRWELL' | 'LOBBY_1F' | 'EXTERIOR'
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
  camDist: 2.45,
  camActualDist: 2.45,
  walkPhase: 0,
  stepAccum: 0,
  idleTime: 0,
  activeHotspot: null,
  activeTargetWorldPos: new THREE.Vector3(),
  portalCooldown: 0,
  lastAutoSaveAt: 0,
  shiftHeld: false,
  autoRun: false,
  doubleTapRun: false,
  lastWTap: 0,
  runBlend: 0,
  runFovBoost: 0,
  portraitBlocked: false,
};

const visitedZones = new Set(['MAP_7F_Room704']);
let worldMapData = null;
const cameraColBoxes = []; // THREE.Box3[] populated from COL_* + ceilings/fixtures for camera anti-clipping!
const losWallBoxes = [];   // Vertical wall/obstacle Box3[] used for Line-of-Sight prompt occlusion!
const ceilingLampMeshes = []; // Hide ceiling fixtures when camera is close so they NEVER block HUD!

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
// CONTINUOUS MULTI-STORY STAIRWELL + WATERTIGHT ZONE & COLLISION SOLVER
// ============================================================================
function computeFloorNumFromY(y) {
  const idx = THREE.MathUtils.clamp(Math.round((y - LOBBY_1F_Y) / STORY_H), 0, 6);
  return idx + 1; // 1..7
}

// Open-World Pripyat Exterior playable area (inside 580m x 310m Ground_OpenWorld_Earth, framed by outer forest & Soviet blocks!)
const WORLD_MIN_X = -88.0;
const WORLD_MAX_X = 388.0;
const WORLD_MIN_Z = -176.0;
const WORLD_MAX_Z = 38.0;

function getExteriorHeightY(x, z) {
  // Raised 14.5cm concrete sidewalk on East side of Tram Avenue!
  if (x >= TRAM_X + 3.25 && x <= TRAM_X + 10.65 && z >= -175.0 && z <= 20.0) {
    return GROUND_Y + 0.145;
  }
  // Smooth ramp up the 16F Tower South entrance concrete porch steps (Z: -146.2 -> -148.8, Y: -18.90 -> -18.60)
  if (x >= -18.2 && x <= -13.8 && z >= -149.4 && z <= -146.2) {
    const t = THREE.MathUtils.clamp((-z - 146.2) / 2.2, 0, 1);
    return THREE.MathUtils.lerp(GROUND_Y, LOBBY_1F_Y, t);
  }
  // Smooth ramp up the 9F LongBlock South entrance concrete porch steps (Z: -155.7 -> -158.3, Y: -18.90 -> -18.60)
  if (x >= 31.8 && x <= 36.2 && z >= -158.9 && z <= -155.7) {
    const t = THREE.MathUtils.clamp((-z - 155.7) / 2.2, 0, 1);
    return THREE.MathUtils.lerp(GROUND_Y, LOBBY_1F_Y, t);
  }
  // Smooth ramp down the 2 concrete porch steps from 1F Lobby (-18.60) to Courtyard (-18.90)!
  if (z >= -8.40 && z <= 2.60 && Math.abs(x) < 4.5) return LOBBY_1F_Y;
  if (z <= -10.10 || z > 2.60 || Math.abs(x) >= 4.5) return GROUND_Y;
  const t = THREE.MathUtils.clamp((-z - 8.40) / 1.70, 0, 1);
  return THREE.MathUtils.lerp(LOBBY_1F_Y, GROUND_Y, t);
}

// Helper for continuous switchback stairwell inside 16F Tower & 9F LongBlock
// North main floor landings (zN..zN+0.90), South half-landings (zS-0.90..zS),
// East Flight A (xMid+0.15..xMax) goes UP walking South, West Flight B (xMin..xMid-0.15) goes UP walking North!
function solveDanchiStairwell(x, z, curY, xMin, xMax, zN, zS, floorYs, zoneName, floorPrefix) {
  if (x < xMin || x > xMax || z < zN || z > zS) return null;
  const xMid = (xMin + xMax) * 0.5;
  const znEnd = zN + 0.92;
  const zsBeg = zS - 0.92;
  const spanZ = zsBeg - znEnd;
  let bestY = null;
  let bestDiff = 1.15;

  if (z <= znEnd) {
    for (let k = 0; k < floorYs.length; k++) {
      const fy = floorYs[k];
      const diff = Math.abs(fy - curY);
      if (diff < bestDiff) { bestDiff = diff; bestY = fy; }
    }
  } else if (z >= zsBeg) {
    for (let k = 0; k < floorYs.length - 1; k++) {
      const hy = floorYs[k] + STORY_H * 0.5;
      const diff = Math.abs(hy - curY);
      if (diff < bestDiff) { bestDiff = diff; bestY = hy; }
    }
  } else if (x >= xMid + 0.14) {
    // East Flight A: kF at znEnd -> (k+0.5)F at zsBeg
    const t = THREE.MathUtils.clamp((z - znEnd) / spanZ, 0, 1);
    for (let k = 0; k < floorYs.length - 1; k++) {
      const sy = floorYs[k] + t * (STORY_H * 0.5);
      const diff = Math.abs(sy - curY);
      if (diff < bestDiff) { bestDiff = diff; bestY = sy; }
    }
  } else if (x <= xMid - 0.14) {
    // West Flight B: (k+0.5)F at zsBeg -> (k+1)F at znEnd
    const t = THREE.MathUtils.clamp((zsBeg - z) / spanZ, 0, 1);
    for (let k = 0; k < floorYs.length - 1; k++) {
      const sy = floorYs[k] + STORY_H * 0.5 + t * (STORY_H * 0.5);
      const diff = Math.abs(sy - curY);
      if (diff < bestDiff) { bestDiff = diff; bestY = sy; }
    }
  } else {
    return { ok: false };
  }
  if (bestY === null) return { ok: false };
  const fn = computeFloorNumFromY(bestY);
  const fl = Math.abs(bestY - floorYs[0]) < 0.85 ? `${floorPrefix}_1F` : `${floorPrefix}_STAIR`;
  return { ok: true, y: bestY, floor: fl, zone: zoneName, floorNum: fn };
}

// Unified continuous 3D walkability + elevation solver:
// Handles Building 12 (704 <-> 7F <-> Stairs <-> 1F), Open-World Pripyat Exterior,
// 16F Tower (Entrance <-> 1F Lobby <-> Stairs 1F..3F <-> Vaulted Corridors <-> Rooms 201/202/301),
// AND 9F LongBlock (Entrance <-> 1F Lobby <-> Stairs 1F..2F <-> 73m Vaulted Corridor <-> Rooms 204/208/212)!
function solvePositionHeight(x, z, curY) {
  // 0A) 16F Tower Interiors (X: -29.2..-2.4, Z: -166.6..-146.0)
  if (x >= -29.3 && x <= -2.3 && z >= -166.7 && z <= -146.0) {
    // Continuous 1F <-> 2F <-> 3F Switchback Stairwell
    const st16 = solveDanchiStairwell(x, z, curY, -21.42, -17.58, -163.06, -159.68, [LOBBY_1F_Y, FLOOR_2F_Y, FLOOR_3F_Y], 'DANCHI16_STAIR', '16F');
    if (st16) return st16;

    // 16F 3F Level (Vaulted Corridor + L-Wing + Room 301)
    if (Math.abs(curY - FLOOR_3F_Y) <= 0.72) {
      const inCorr3  = (x >= -28.75 && x <= -10.05 && z >= -166.22 && z <= -163.35);
      const inStTh3  = (x >= -21.42 && x <= -17.58 && z >= -163.45 && z <= -162.95);
      const inLWing3 = (x >= -12.95 && x <= -10.05 && z >= -163.45 && z <= -154.85);
      const inDoor301= (x >= -10.35 && x <= -9.15  && z >= -157.05 && z <= -155.65);
      const inR301   = (x >= -9.35  && x <= -2.85  && z >= -157.45 && z <= -149.65);
      if (inCorr3 || inStTh3 || inLWing3 || inDoor301 || inR301) {
        const zone = inR301 || (inDoor301 && x > -9.65) ? 'DANCHI16_3F_R301' : 'DANCHI16_3F_CORR';
        return { ok: true, y: FLOOR_3F_Y, floor: '16F_3F', zone, floorNum: 3 };
      }
    }

    // 16F 2F Level (Vaulted Corridor + L-Wing + Room 201 + Room 202)
    if (Math.abs(curY - FLOOR_2F_Y) <= 0.72) {
      const inCorr2  = (x >= -28.75 && x <= -10.05 && z >= -166.22 && z <= -163.35);
      const inStTh2  = (x >= -21.42 && x <= -17.58 && z >= -163.45 && z <= -162.95);
      const inLWing2 = (x >= -12.95 && x <= -10.05 && z >= -163.45 && z <= -154.85);
      const inDoor201= (x >= -26.08 && x <= -24.72 && z >= -163.50 && z <= -162.55);
      const inR201   = (x >= -28.70 && x <= -22.52 && z >= -162.65 && z <= -155.32);
      const inDoor202= (x >= -10.35 && x <= -9.15  && z >= -157.05 && z <= -155.65);
      const inR202   = (x >= -9.35  && x <= -2.85  && z >= -157.45 && z <= -149.65);
      if (inCorr2 || inStTh2 || inLWing2 || inDoor201 || inR201 || inDoor202 || inR202) {
        let zone = 'DANCHI16_2F_CORR';
        if (inR201 || (inDoor201 && z > -162.95)) zone = 'DANCHI16_2F_R201';
        else if (inR202 || (inDoor202 && x > -9.65)) zone = 'DANCHI16_2F_R202';
        return { ok: true, y: FLOOR_2F_Y, floor: '16F_2F', zone, floorNum: 2 };
      }
    }

    // 16F 1F Lobby + Seamless South Entrance Doorway & Porch Steps!
    if (curY <= LOBBY_1F_Y + 0.72 && curY >= GROUND_Y - 0.60) {
      const inLobbyMain = (x >= -21.45 && x <= -10.35 && z >= -159.35 && z <= -149.45);
      const inLobbyEast = (x >= -17.25 && x <= -10.35 && z >= -166.15 && z <= -159.25);
      const inLobbyStN  = (x >= -21.45 && x <= -17.15 && z >= -166.15 && z <= -163.35);
      const inStTh1     = (x >= -21.42 && x <= -17.58 && z >= -163.45 && z <= -162.95);
      const inEntDoor16 = (x >= -17.18 && x <= -14.82 && z >= -149.65 && z <= -146.15);
      if (inLobbyMain || inLobbyEast || inLobbyStN || inStTh1 || inEntDoor16) {
        const y = z > -149.2 ? getExteriorHeightY(x, z) : LOBBY_1F_Y;
        const zone = z > -148.65 ? 'EXTERIOR' : 'DANCHI16_1F';
        const fl = zone === 'EXTERIOR' ? '1F' : '16F_1F';
        return { ok: true, y, floor: fl, zone, floorNum: 1 };
      }
    }
  }

  // 0B) 9F LongBlock Interiors (X: -1.1..72.3, Z: -173.1..-155.5)
  if (x >= -1.2 && x <= 72.4 && z >= -173.2 && z <= -155.5) {
    // Continuous 1F <-> 2F Switchback Stairwell
    const st9 = solveDanchiStairwell(x, z, curY, 37.08, 40.92, -169.56, -166.18, [LOBBY_1F_Y, FLOOR_2F_Y], 'DANCHI9_STAIR', '9F');
    if (st9) return st9;

    // 9F 2F Level (73-Meter Long Vaulted Corridor + Rooms 204, 208, 212)
    if (Math.abs(curY - FLOOR_2F_Y) <= 0.72) {
      const inCorr9  = (x >= -0.75 && x <= 71.95 && z >= -172.72 && z <= -169.85);
      const inStTh9  = (x >= 37.08 && x <= 40.92 && z >= -169.95 && z <= -169.45);
      const inD204   = (x >= 13.12 && x <= 14.48 && z >= -170.00 && z <= -169.05);
      const inR204   = (x >= 10.32 && x <= 17.28 && z >= -169.15 && z <= -158.95);
      const inD208   = (x >= 31.12 && x <= 32.48 && z >= -170.00 && z <= -169.05);
      const inR208   = (x >= 28.32 && x <= 35.28 && z >= -169.15 && z <= -158.95);
      const inD212   = (x >= 55.12 && x <= 56.48 && z >= -170.00 && z <= -169.05);
      const inR212   = (x >= 52.32 && x <= 59.28 && z >= -169.15 && z <= -158.95);
      if (inCorr9 || inStTh9 || inD204 || inR204 || inD208 || inR208 || inD212 || inR212) {
        let zone = 'DANCHI9_2F_CORR';
        if (inR204 || (inD204 && z > -169.45)) zone = 'DANCHI9_2F_R204';
        else if (inR208 || (inD208 && z > -169.45)) zone = 'DANCHI9_2F_R208';
        else if (inR212 || (inD212 && z > -169.45)) zone = 'DANCHI9_2F_R212';
        return { ok: true, y: FLOOR_2F_Y, floor: '9F_2F', zone, floorNum: 2 };
      }
    }

    // 9F 1F Lobby + Seamless South Entrance Doorway & Porch Steps!
    if (curY <= LOBBY_1F_Y + 0.72 && curY >= GROUND_Y - 0.60) {
      const inL9Main = (x >= 27.45 && x <= 40.65 && z >= -165.85 && z <= -158.90);
      const inL9West = (x >= 27.45 && x <= 36.75 && z >= -172.65 && z <= -165.75);
      const inL9StN  = (x >= 36.65 && x <= 40.65 && z >= -172.65 && z <= -169.85);
      const inL9StTh = (x >= 37.08 && x <= 40.92 && z >= -169.95 && z <= -169.45);
      const inEnt9   = (x >= 32.82 && x <= 35.18 && z >= -159.10 && z <= -155.60);
      if (inL9Main || inL9West || inL9StN || inL9StTh || inEnt9) {
        const y = z > -158.7 ? getExteriorHeightY(x, z) : LOBBY_1F_Y;
        const zone = z > -158.15 ? 'EXTERIOR' : 'DANCHI9_1F';
        const fl = zone === 'EXTERIOR' ? '1F' : '9F_1F';
        return { ok: true, y, floor: fl, zone, floorNum: 1 };
      }
    }
  }

  // 1) Building 12 Central Switchback Stairwell Core (X: 0.06..3.84, Z: 2.46..5.52, continuous 1F..7F!)
  if (x >= 0.06 && x <= 3.84 && z >= 2.46 && z <= 5.52) {
    let bestY = null;
    let bestDiff = 1.15;

    if (z <= 3.30) {
      // North Main Floor Landings (1F..7F)
      for (let k = 0; k < FLOOR_YS.length; k++) {
        const fy = FLOOR_YS[k];
        const diff = Math.abs(fy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = fy;
        }
      }
    } else if (z >= 4.80) {
      // South Half-Landings (1.5F..6.5F)
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const hy = FLOOR_YS[k] + STORY_H * 0.5;
        const diff = Math.abs(hy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = hy;
        }
      }
    } else if (x <= 1.82) {
      // West Flight B (k+0.5F at Z=4.80 UP to (k+1)F at Z=3.30; going DOWN from 7F uses this flight!)
      const t = (4.80 - z) / 1.50;
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const sy = FLOOR_YS[k] + STORY_H * 0.5 + t * (STORY_H * 0.5);
        const diff = Math.abs(sy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = sy;
        }
      }
    } else if (x >= 2.08) {
      // East Flight A (kF at Z=3.30 UP to k+0.5F at Z=4.80; going UP from 1F uses this flight!)
      const t = (z - 3.30) / 1.50;
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const sy = FLOOR_YS[k] + t * (STORY_H * 0.5);
        const diff = Math.abs(sy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = sy;
        }
      }
    } else {
      // Center handrail divider between West & East flights -> blocked cleanly!
      return { ok: false };
    }

    if (bestY === null) return { ok: false };
    const fn = computeFloorNumFromY(bestY);
    const fl = bestY > -1.0 ? '7F' : (bestY < LOBBY_1F_Y + 1.0 ? '1F' : 'STAIR');
    return { ok: true, y: bestY, floor: fl, zone: 'STAIRWELL', floorNum: fn };
  }

  // 2) 7F Level (Room 704 + Back Doorway + Full 35m 7F Corridor + Stairwell Entry Threshold)
  if (Math.abs(curY - 0.0) <= 0.72) {
    const inRoom704 = (x >= -2.52 && x <= 2.52 && z >= -7.38 && z <= -0.35);
    const inDoor704 = (x >= -0.38 && x <= 0.38 && z >= -0.55 && z <= 0.90);
    const inCorr7F  = (x >= -16.95 && x <= 16.95 && z >= 0.80 && z <= 2.28);
    const inStairTh = (x >= 0.06 && x <= 3.84 && z >= 2.18 && z <= 2.52);
    if (inRoom704 || inDoor704 || inCorr7F || inStairTh) {
      const zone = z < 0.25 ? 'ROOM_704' : (z > 2.38 ? 'STAIRWELL' : 'CORRIDOR_7F');
      return { ok: true, y: 0.0, floor: '7F', zone, floorNum: 7 };
    }
  }

  // 3) 1F Level (1F Lobby + Stairwell Entry Threshold + Open Front Double Doors + Watertight Exterior!)
  if (curY <= LOBBY_1F_Y + 0.72 && curY >= GROUND_Y - 0.60) {
    const inLobby     = (x >= -3.58 && x <= 3.72 && z >= -8.02 && z <= 2.34);
    const inStair1FTh = (x >= 0.06 && x <= 3.84 && z >= 2.22 && z <= 2.52);
    const inFrontDoor = (x >= -1.16 && x <= 1.16 && z >= -9.85 && z <= -7.85);
    if (inLobby || inStair1FTh || inFrontDoor) {
      const y = getExteriorHeightY(x, z);
      const zone = z > 2.38 ? 'STAIRWELL' : (z > -8.60 ? 'LOBBY_1F' : 'EXTERIOR');
      return { ok: true, y, floor: '1F', zone, floorNum: 1 };
    }

    // Continuous Open-World Pripyat Exterior (NO narrow invisible corridor walls — naturally closed by outer forest, blocks & fog!)
    const inOpenWorld = (x >= WORLD_MIN_X && x <= WORLD_MAX_X && z >= WORLD_MIN_Z && z <= WORLD_MAX_Z);
    if (inOpenWorld) {
      if (x > -18.55 && x < 18.55 && z > -9.25 && z < 6.45) return { ok: false };
      for (let i = 0; i < exteriorColliders.length; i++) {
        const c = exteriorColliders[i];
        if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return { ok: false };
      }
      return { ok: true, y: getExteriorHeightY(x, z), floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
    }
  }

  return { ok: false };
}

function findNearestSafePoint(x, y, z, floorHint) {
  // First verify if current coordinates are already valid & unobstructed!
  const direct = solvePositionHeight(x, z, y);
  if (direct.ok) {
    return { x, y: direct.y, z, floor: direct.floor, zone: direct.zone, floorNum: direct.floorNum };
  }
  // 16F Tower & 9F LongBlock recovery fallbacks
  if (typeof floorHint === 'string' && floorHint.startsWith('16F_')) {
    if (floorHint === '16F_3F') return { x: -16.0, y: FLOOR_3F_Y, z: -164.8, floor: '16F_3F', zone: 'DANCHI16_3F_CORR', floorNum: 3 };
    if (floorHint === '16F_2F') return { x: -16.0, y: FLOOR_2F_Y, z: -164.8, floor: '16F_2F', zone: 'DANCHI16_2F_CORR', floorNum: 2 };
    if (floorHint === '16F_STAIR') return { x: -19.5, y: FLOOR_2F_Y, z: -162.6, floor: '16F_STAIR', zone: 'DANCHI16_STAIR', floorNum: 2 };
    return { x: -16.0, y: LOBBY_1F_Y, z: -153.5, floor: '16F_1F', zone: 'DANCHI16_1F', floorNum: 1 };
  }
  if (typeof floorHint === 'string' && floorHint.startsWith('9F_')) {
    if (floorHint === '9F_2F') return { x: 34.0, y: FLOOR_2F_Y, z: -171.3, floor: '9F_2F', zone: 'DANCHI9_2F_CORR', floorNum: 2 };
    if (floorHint === '9F_STAIR') return { x: 39.0, y: FLOOR_2F_Y, z: -169.1, floor: '9F_STAIR', zone: 'DANCHI9_STAIR', floorNum: 2 };
    return { x: 34.0, y: LOBBY_1F_Y, z: -162.5, floor: '9F_1F', zone: 'DANCHI9_1F', floorNum: 1 };
  }
  // Safe recovery fallback by area (handles old saves, boundary edge cases, or out-of-bounds recovery cleanly!)
  if (floorHint === '7F' || y > -1.0) {
    if (z > 0.4) return { x: 0.0, y: 0.0, z: 1.52, floor: '7F', zone: 'CORRIDOR_7F', floorNum: 7 };
    return { x: -1.12, y: 0.0, z: -6.72, floor: '7F', zone: 'ROOM_704', floorNum: 7 };
  }
  if (floorHint === 'STAIR' || (y > LOBBY_1F_Y + 1.0 && y < -1.0)) {
    const fn = computeFloorNumFromY(y);
    const fy = FLOOR_YS[fn - 1];
    return { x: 1.90, y: fy, z: 2.84, floor: fn === 7 ? '7F' : (fn === 1 ? '1F' : 'STAIR'), zone: 'STAIRWELL', floorNum: fn };
  }
  // 1F / Open-World Exterior recovery: try nearest unobstructed point around clamped outdoor coords first!
  const isOutdoor = z < -8.6 || Math.abs(x) > 4.5 || z > 6.5;
  if (isOutdoor) {
    const cx = THREE.MathUtils.clamp(x, WORLD_MIN_X + 2.5, WORLD_MAX_X - 2.5);
    const cz = THREE.MathUtils.clamp(z, WORLD_MIN_Z + 2.5, WORLD_MAX_Z - 2.5);
    const clampedDirect = solvePositionHeight(cx, cz, GROUND_Y);
    if (clampedDirect.ok) {
      return { x: cx, y: clampedDirect.y, z: cz, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
    }
    for (const rad of [2.0, 4.0, 7.0, 11.0]) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const tx = THREE.MathUtils.clamp(cx + Math.cos(ang) * rad, WORLD_MIN_X + 2.0, WORLD_MAX_X - 2.0);
        const tz = THREE.MathUtils.clamp(cz + Math.sin(ang) * rad, WORLD_MIN_Z + 2.0, WORLD_MAX_Z - 2.0);
        const res = solvePositionHeight(tx, tz, GROUND_Y);
        if (res.ok) {
          return { x: tx, y: res.y, z: tz, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
        }
      }
    }
    if (x > 250.0) {
      return { x: TRAM_X, y: GROUND_Y, z: TRAM_Z + 11.0, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
    }
    if (x > 26.0) {
      const safeX = THREE.MathUtils.clamp(x, 24.0, TRAM_X - 4.0);
      return { x: safeX, y: GROUND_Y, z: -26.5, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
    }
    return { x: 0.0, y: GROUND_Y, z: -13.0, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
  }
  return { x: 0.0, y: LOBBY_1F_Y, z: -2.5, floor: '1F', zone: 'LOBBY_1F', floorNum: 1 };
}

function markVisitedZone(x, z, floor, zone) {
  if (isDanchi16Zone(zone)) {
    visitedZones.add('MAP_Danchi16F');
    visitedZones.add('MAP_' + zone);
    return;
  }
  if (isDanchi9Zone(zone)) {
    visitedZones.add('MAP_Danchi9F');
    visitedZones.add('MAP_' + zone);
    return;
  }
  if (zone === 'STAIRWELL') {
    if (state.floorNum >= 5) visitedZones.add('MAP_7F_Stairwell');
    if (state.floorNum <= 2) visitedZones.add('MAP_1F_Stairwell');
    return;
  }
  if (floor === '7F') {
    if (z < 0.25) visitedZones.add('MAP_7F_Room704');
    else if (z > 2.35 && x > -0.6) visitedZones.add('MAP_7F_Stairwell');
    else if (z > 2.0 && x <= -0.6 && x > -4.2) visitedZones.add('MAP_7F_ElevatorHall');
    else visitedZones.add('MAP_7F_Corridor');
  } else {
    if (z > 2.40 && z < 6.45 && Math.abs(x) < 4.5) visitedZones.add('MAP_1F_Stairwell');
    else if (z > -8.60 && z < 6.45 && Math.abs(x) < 4.55) visitedZones.add('MAP_1F_Lobby');
    else {
      visitedZones.add('MAP_Courtyard');
      if (x > 30.0) visitedZones.add('MAP_EastRoad');
      if (x > TRAM_X - 35.0) visitedZones.add('MAP_TramAvenue');
    }
  }
}

// Exterior Building & Obstacle AABB Colliders (populated dynamically from pripyat_world.glb + verified exact fallbacks!)
const exteriorColliders = [
  { name: 'Pripyat_16Story_Tower',        minX: -30.31, maxX:  -1.69, minZ: -167.56, maxZ: -148.44 },
  { name: 'Pripyat_9Story_LongBlock',     minX:  -5.56, maxX:  73.56, minZ: -174.06, maxZ: -157.94 },
];

function buildExteriorCollidersFromScene(root) {
  const buildingPrefixes = [
    'Pripyat_16Story_Tower',
    'Pripyat_9Story_LongBlock',
    'Pripyat_9Story_LeftWing',
    'Pripyat_FarLeft_',
    'Tram_Body_',
    'Car_DistantTaillights',
  ];
  const treePrefixes = [
    'Courtyard_DeadTree_',
    'Route_DeadTree_',
    'OpenWorld_Tree_',
  ];
  const propPrefixes = [
    'Courtyard_Bench_',
    'Courtyard_Playground_',
    'Courtyard_StreetLamp_',
    'Courtyard_Bollard_',
    'Lobby_ExteriorCanopy_Pillar',
    'Lobby_1F_EntranceDoor_',
    'Signal_TrafficLight_',
    'Pole_Tram_',
    'Pole_Route_',
    'Route_StreetLamp_',
    'OpenWorld_NorthLamp_',
  ];

  root.updateMatrixWorld(true);
  const extracted = [];
  const box = new THREE.Box3();

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.name.startsWith('Lobby_CeilingLamp_') || obj.name.startsWith('Corridor_CeilingLamp_')) {
      ceilingLampMeshes.push(obj);
    }
    const isBldg = buildingPrefixes.some((p) => obj.name.startsWith(p));
    const isTree = treePrefixes.some((p) => obj.name.startsWith(p));
    const isProp = propPrefixes.some((p) => obj.name.startsWith(p));
    if (!isBldg && !isTree && !isProp) return;

    box.setFromObject(obj);
    if (!Number.isFinite(box.min.x)) return;
    if (box.min.y > GROUND_Y + 2.5) return;

    if (isTree) {
      // Use tight trunk cylinder footprint (0.62m radius) so players walk freely under canopy branches!
      const cx = (box.min.x + box.max.x) * 0.5;
      const cz = (box.min.z + box.max.z) * 0.5;
      const tr = 0.62;
      extracted.push({
        name: obj.name,
        isBuilding: false,
        minX: cx - tr,
        maxX: cx + tr,
        minZ: cz - tr,
        maxZ: cz + tr,
      });
      return;
    }

    const pad = isBldg ? 0.44 : (obj.name.startsWith('Courtyard_Playground_') || obj.name.startsWith('Courtyard_Bench_') ? 0.34 : 0.24);
    extracted.push({
      name: obj.name,
      isBuilding: isBldg,
      minX: box.min.x - pad,
      maxX: box.max.x + pad,
      minZ: box.min.z - pad,
      maxZ: box.max.z + pad,
    });
    const isEnterableDanchi =
      obj.name.startsWith('Pripyat_16Story_Tower') ||
      obj.name.startsWith('Pripyat_9Story_LongBlock');
    const isCameraPole =
      obj.name.startsWith('Pole_Tram_') ||
      obj.name.startsWith('Pole_Route_') ||
      obj.name.startsWith('Route_StreetLamp_') ||
      obj.name.startsWith('OpenWorld_NorthLamp_') ||
      obj.name.startsWith('Signal_TrafficLight_');
    // Skip solid outer AABB for enterable 16F & 9F buildings so interior cameras are NEVER blocked by outer shell!
    if ((isBldg && !isEnterableDanchi) || isCameraPole) {
      cameraColBoxes.push(box.clone());
    }
  });

  if (extracted.length > 0) {
    exteriorColliders.length = 0;
    exteriorColliders.push(...extracted);
  }
}

function buildDanchiCameraColliders() {
  const y1 = LOBBY_1F_Y, y2 = FLOOR_2F_Y, y3 = FLOOR_3F_Y;
  const addC = (x0, x1, y0, y1b, z0, z1, alsoLos = true) => {
    const b = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1b, z1));
    cameraColBoxes.push(b);
    if (alsoLos) losWallBoxes.push(b);
  };
  // 16F Tower interior floor/ceiling slabs (open at stairwell shaft X[-21.5..-17.5], Z[-163.1..-159.6]!)
  addC(-29.2, -2.5, y1 + 2.74, y1 + 3.04, -159.6, -149.0, false);
  addC(-17.5, -2.5, y1 + 2.74, y1 + 3.04, -166.6, -159.6, false);
  addC(-29.2, -21.5, y1 + 2.74, y1 + 3.04, -166.6, -159.6, false);
  addC(-29.2, -2.5, y2 + 2.76, y2 + 3.04, -159.6, -149.0, false);
  addC(-29.2, -2.5, y3 + 2.76, y3 + 3.10, -166.6, -149.0, false);
  // 16F Stairwell shaft enclosing walls (West, East, South)
  addC(-21.75, -21.48, y1, y3 + 3.1, -163.1, -159.5);
  addC(-17.52, -17.25, y1, y3 + 3.1, -163.1, -159.5);
  addC(-21.75, -17.25, y1, y3 + 3.1, -159.62, -159.35);
  // 16F Lobby perimeter walls (South split around entrance X[-17.4..-14.6])
  addC(-22.2, -17.4, y1, y1 + 2.95, -149.4, -149.0);
  addC(-14.6, -9.8,  y1, y1 + 2.95, -149.4, -149.0);
  addC(-22.2, -21.9, y1, y1 + 2.95, -166.6, -149.0);
  addC(-10.1, -9.8,  y1, y1 + 2.95, -166.6, -149.0);
  addC(-22.2, -9.8,  y1, y1 + 2.95, -166.7, -166.3);
  // 16F 2F/3F Corridor North wall & L-wing/Room partitions (leaving doorways open!)
  addC(-29.2, -9.6, y2, y3 + 3.0, -166.75, -166.45);
  addC(-13.45, -13.12, y2, y3 + 3.0, -163.1, -154.4);
  addC(-9.90, -9.60, y2, y3 + 3.0, -166.6, -157.2);
  addC(-9.90, -9.60, y2, y3 + 3.0, -155.5, -149.3);

  // 9F LongBlock interior floor/ceiling slabs (open at stairwell shaft X[37..41], Z[-169.6..-166.1]!)
  addC(-1.2, 72.4, y1 + 2.74, y1 + 3.04, -166.1, -158.4, false);
  addC(-1.2, 37.0, y1 + 2.74, y1 + 3.04, -173.1, -166.1, false);
  addC(41.0, 72.4, y1 + 2.74, y1 + 3.04, -173.1, -166.1, false);
  addC(-1.2, 72.4, y2 + 2.76, y2 + 3.10, -173.1, -158.4, false);
  // 9F Stairwell shaft enclosing walls (West, East, South)
  addC(36.75, 37.02, y1, y2 + 3.1, -169.6, -166.0);
  addC(40.98, 41.25, y1, y2 + 3.1, -169.6, -166.0);
  addC(36.75, 41.25, y1, y2 + 3.1, -166.12, -165.85);
  // 9F Lobby perimeter walls (South split around entrance X[32.6..35.4])
  addC(26.8, 32.6, y1, y1 + 2.95, -158.85, -158.45);
  addC(35.4, 41.2, y1, y1 + 2.95, -158.85, -158.45);
  addC(26.8, 27.1, y1, y1 + 2.95, -173.1, -158.4);
  addC(40.9, 41.2, y1, y1 + 2.95, -173.1, -158.4);
  addC(26.8, 41.2, y1, y1 + 2.95, -173.2, -172.8);
  // 9F 2F Long Corridor North wall & Room 204/208/212 side walls
  addC(-1.2, 72.4, y2, y2 + 3.0, -173.25, -172.95);
  for (const [rx0, rx1] of [[10.0, 17.6], [28.0, 35.6], [52.0, 59.6]]) {
    addC(rx0 - 0.16, rx0 + 0.16, y2, y2 + 2.95, -169.4, -158.6);
    addC(rx1 - 0.16, rx1 + 0.16, y2, y2 + 2.95, -169.4, -158.6);
  }
}
buildDanchiCameraColliders();

function buildCameraCollidersFromMapData(data) {
  if (!data || !Array.isArray(data.colBoxes)) return;
  for (const c of data.colBoxes) {
    if (c.name.startsWith('COL_Stair_Ramp')) continue;
    if (c.name.startsWith('COL_Courtyard_Bench') || c.name.startsWith('COL_Courtyard_Seesaw')) continue;
    const b = new THREE.Box3(
      new THREE.Vector3(c.minX, c.minY, c.minZ),
      new THREE.Vector3(c.maxX, c.maxY, c.maxZ)
    );
    cameraColBoxes.push(b);
    if (!c.name.includes('_Floor_') && !c.name.includes('_Ground') && !c.name.startsWith('COL_Stair_HalfLand')) {
      losWallBoxes.push(b);
    }
  }
  // Explicit 7F Corridor/Room ceiling & 1F Lobby ceiling (STOPPING at Z = 2.60 so Stairwell Shaft stays OPEN!)
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-18.2, 2.65, -8.6), new THREE.Vector3(18.2, 3.45, 2.60)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-4.6, LOBBY_1F_Y + 2.65, -8.6), new THREE.Vector3(4.6, LOBBY_1F_Y + 3.45, 2.60)));
  // Stairwell horizontal floor landings (2F..8F) & half-landings (1F..8F) + South exterior stairwell wall + East/West core walls
  for (let k = 0; k < FLOOR_YS.length; k++) {
    const fy = FLOOR_YS[k];
    if (k >= 1) {
      cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-0.35, fy - 0.24, 2.40), new THREE.Vector3(4.15, fy + 0.02, 3.28)));
    }
    const hy = fy + STORY_H * 0.5;
    cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-0.35, hy - 0.24, 4.82), new THREE.Vector3(4.15, hy + 0.02, 5.72)));
  }
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-0.55, LOBBY_1F_Y, 5.65), new THREE.Vector3(4.35, 9.5, 6.15)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-0.54, LOBBY_1F_Y, 2.55), new THREE.Vector3(-0.26, 9.5, 5.70)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(4.15, LOBBY_1F_Y, 2.50), new THREE.Vector3(4.55, 9.5, 5.75)));
  // Intermediate 2F..6F stairwell North partition walls so camera & LOS stay strictly inside stairwell!
  const midNorthWall = new THREE.Box3(new THREE.Vector3(-0.4, LOBBY_1F_Y + 2.7, 2.25), new THREE.Vector3(4.2, -0.2, 2.52));
  cameraColBoxes.push(midNorthWall);
  losWallBoxes.push(midNorthWall);
  // Room 704 exterior front wall pier flanks
  const wL = new THREE.Box3(new THREE.Vector3(-3.5, 0.0, -8.55), new THREE.Vector3(-2.62, 3.2, -7.95));
  const wR = new THREE.Box3(new THREE.Vector3( 1.88, 0.0, -8.55), new THREE.Vector3( 3.50, 3.2, -7.95));
  const wT = new THREE.Box3(new THREE.Vector3(-3.5, 2.75, -8.55), new THREE.Vector3( 3.50, 3.3, -7.95));
  cameraColBoxes.push(wL, wR, wT);
  losWallBoxes.push(wL, wR);
  // 1F Lobby Blue Cluster Mailboxes & East Bulletin/Poster Wall volumes
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-4.45, LOBBY_1F_Y, -4.65), new THREE.Vector3(-3.76, LOBBY_1F_Y + 2.35, -1.45)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(4.06, LOBBY_1F_Y, -4.10), new THREE.Vector3(4.45, LOBBY_1F_Y + 2.35, 0.10)));
}

function getZoneDisplayName(zone) {
  switch (zone) {
    case 'ROOM_704':          return '1986 — BLDG 12 // 7F ROOM 704';
    case 'CORRIDOR_7F':       return '1986 — BLDG 12 // 7F CORRIDOR';
    case 'STAIRWELL':         return `1986 — BLDG 12 // STAIRWELL (${state.floorNum}F)`;
    case 'LOBBY_1F':          return '1986 — BLDG 12 // 1F LOBBY';
    case 'DANCHI16_1F':       return '1986 — 16F 団地 // 1F LOBBY';
    case 'DANCHI16_STAIR':    return `1986 — 16F 団地 // STAIRWELL (${state.floorNum}F)`;
    case 'DANCHI16_2F_CORR':  return '1986 — 16F 団地 // 2F VAULTED CORRIDOR';
    case 'DANCHI16_2F_R201':  return '1986 — 16F 団地 // 2F ROOM 201';
    case 'DANCHI16_2F_R202':  return '1986 — 16F 団地 // 2F ROOM 202';
    case 'DANCHI16_3F_CORR':  return '1986 — 16F 団地 // 3F VAULTED CORRIDOR';
    case 'DANCHI16_3F_R301':  return '1986 — 16F 団地 // 3F ROOM 301';
    case 'DANCHI9_1F':        return '1986 — 9F 長大団地 // 1F LOBBY';
    case 'DANCHI9_STAIR':     return `1986 — 9F 長大団地 // STAIRWELL (${state.floorNum}F)`;
    case 'DANCHI9_2F_CORR':   return '1986 — 9F 長大団地 // 2F LONG CORRIDOR';
    case 'DANCHI9_2F_R204':   return '1986 — 9F 長大団地 // 2F ROOM 204';
    case 'DANCHI9_2F_R208':   return '1986 — 9F 長大団地 // 2F ROOM 208';
    case 'DANCHI9_2F_R212':   return '1986 — 9F 長大団地 // 2F ROOM 212';
    case 'EXTERIOR': {
      const px = playerRoot.position.x;
      const pz = playerRoot.position.z;
      if (px > TRAM_X - 35.0 && pz > -115.0 && pz < -10.0) return '1986 — TRAM AVENUE // LINE 8 (#127)';
      if (pz < -130.0 && px < 10.0)                        return '1986 — 16F 団地 前';
      if (pz < -130.0 && px >= 10.0 && px < 90.0)          return '1986 — 9F 長大団地 前';
      if (pz < -78.0)                                      return '1986 — PRIPYAT NORTH AVENUE';
      if (px > 30.0 && pz > -52.0 && pz < 4.0)             return '1986 — PRIPYAT EAST ROAD → TRAM';
      if (px < -30.0 || pz > -8.0 || px > 30.0)            return '1986 — PRIPYAT OUTSKIRTS';
      return '1986 — BLDG 12 COURTYARD';
    }
    default:            return '1986 — BUILDING 12';
  }
}

function getCurrentObjectiveText() {
  if (state.zone === 'ROOM_704') {
    return '704号室のドアから7F廊下へ';
  }
  if (state.zone === 'CORRIDOR_7F') {
    return '中央階段（704向かい右奥）を1Fへ降りる';
  }
  if (state.zone === 'STAIRWELL') {
    if (state.floorNum > 1) {
      return `中央階段を歩いて1Fロビーへ（現在 ${state.floorNum}F → 1F）`;
    }
    return '1Fロビーへ出て避難経路図と正面出口を確認';
  }
  if (state.zone === 'LOBBY_1F') {
    if (!state.evacMapRecorded) {
      return '東壁の避難経路図を調べ、正面出口（EXIT）から中庭へ';
    }
    return '正面出口（EXIT）から中庭へ出る';
  }
  if (isDanchi16Zone(state.zone)) {
    if (state.zone === 'DANCHI16_1F') return `16F団地1Fを探索／北奥の階段から2F・3Fへ（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    if (state.zone === 'DANCHI16_STAIR') return `16F団地 中央階段を移動中（現在 ${state.floorNum}F／1F〜3F移動可）`;
    if (state.zone === 'DANCHI16_2F_CORR') return `16F団地2F廊下を探索（201・202号室入室可／階段で3Fへ）`;
    if (state.zone === 'DANCHI16_3F_CORR') return `16F団地3F廊下を探索（301号室から9F長大団地・雪原を眺望可）`;
    return `16F団地 廃室を調査中（[Tab] 16F団地マップ／調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
  }
  if (isDanchi9Zone(state.zone)) {
    if (state.zone === 'DANCHI9_1F') return `9F長大団地1Fを探索／北奥の階段から2F長廊下へ（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    if (state.zone === 'DANCHI9_STAIR') return `9F長大団地 中央階段を移動中（現在 ${state.floorNum}F／1F⇄2F）`;
    if (state.zone === 'DANCHI9_2F_CORR') return `9F長大団地2F 73m廊下を探索（204・208・212号室へ入室可）`;
    return `9F長大団地 廃室を調査中（[Tab] 9F長大団地マップ／調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
  }
  const px = playerRoot.position.x;
  const pz = playerRoot.position.z;
  const distToTram = Math.round(Math.hypot(TRAM_X - px, TRAM_Z - pz));
  if (distToTram < 38) {
    return `8番路面電車（127号車）周辺を探索（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
  }
  if (examinedSet.size >= TOTAL_EXAMINABLE) {
    return `全${TOTAL_EXAMINABLE}箇所の調査完了 — プリピャチ市街・団地内部を自由探索中`;
  }
  if (pz < -125.0 && px < 80.0) {
    return `北側の16F団地・9F長大団地へ正面入口から入室可能（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
  }
  if (px > 30.0 && pz > -52.0 && pz < 4.0) {
    return `東の大通りを進み路面電車へ（残り約${distToTram}m）／北の16F・9F団地にも入室可`;
  }
  if (px >= -32.0 && px <= 32.0 && pz >= -58.0 && pz <= -8.0) {
    return `中庭を探索／東へ路面電車・北へ16F/9F団地入口（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
  }
  return `自由探索中 — 路面電車 #127 まで約${distToTram}m／北の16F・9F団地入室可`;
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

const VALID_SAVE_FLOORS = new Set(['7F', '1F', 'STAIR', '16F_1F', '16F_STAIR', '16F_2F', '16F_3F', '9F_1F', '9F_STAIR', '9F_2F']);

function loadSaveData() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || data.version !== SAVE_VERSION) return null;
    if (!Array.isArray(data.pos) || data.pos.length !== 3) return null;
    if (!data.pos.every((v) => typeof v === 'number' && Number.isFinite(v))) return null;
    if (!VALID_SAVE_FLOORS.has(data.floor)) return null;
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
      floorNum: state.floorNum,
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
  const sx = Array.isArray(save.pos) ? save.pos[0] : 0;
  const sy = Array.isArray(save.pos) ? save.pos[1] : 0;
  const sz = Array.isArray(save.pos) ? save.pos[2] : 0;
  let zLabel = save.floor || '7F';
  if (save.zone === 'ROOM_704') {
    zLabel = '7F ROOM 704';
  } else if (save.zone === 'CORRIDOR_7F') {
    zLabel = '7F CORRIDOR';
  } else if (save.zone === 'STAIRWELL' || save.floor === 'STAIR') {
    const fn = Number.isInteger(save.floorNum) ? save.floorNum : computeFloorNumFromY(sy);
    zLabel = `中央階段 (${fn}F)`;
  } else if (save.zone === 'LOBBY_1F') {
    zLabel = '1F LOBBY';
  } else if (isDanchi16Zone(save.zone) || (typeof save.floor === 'string' && save.floor.startsWith('16F_'))) {
    const fn = Number.isInteger(save.floorNum) ? save.floorNum : computeFloorNumFromY(sy);
    zLabel = `16F団地 (${fn}F)`;
  } else if (isDanchi9Zone(save.zone) || (typeof save.floor === 'string' && save.floor.startsWith('9F_'))) {
    const fn = Number.isInteger(save.floorNum) ? save.floorNum : computeFloorNumFromY(sy);
    zLabel = `9F長大団地 (${fn}F)`;
  } else if (save.zone === 'EXTERIOR') {
    if (sx > TRAM_X - 35.0 && sz > -115.0 && sz < -10.0) zLabel = 'TRAM AVENUE (#127)';
    else if (sz < -78.0)                                 zLabel = 'PRIPYAT NORTH AVENUE';
    else if (sx > 30.0 && sz > -52.0 && sz < 4.0)        zLabel = 'PRIPYAT EAST ROAD';
    else if (sx < -30.0 || sz > -8.0 || sx > 30.0)       zLabel = 'PRIPYAT OUTSKIRTS';
    else                                                 zLabel = 'COURTYARD';
  }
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
  state.floorNum = 7;
  state.zone = 'ROOM_704';
  state.camModeIdx = 0;
  state.ps2Filter = true;
  state.flashlightOn = false;
  state.autoRun = false;
  state.portalCooldown = 0;
  playerRoot.position.set(-1.12, 0.0, -6.72);
  state.yaw = Math.PI * 0.88;
  playerRoot.rotation.y = state.yaw;
  state.camOrbitYaw = 0.18;
  state.camOrbitPitch = 0.22;
  state.camDist = 2.45;
  state.camActualDist = 2.45;
  if (btnTouchRun) btnTouchRun.classList.remove('active');
  applySavedSettingsToHUD();
}

function restoreFromSaveData(save) {
  examinedSet.clear();
  if (Array.isArray(save.examined)) {
    for (const id of save.examined) {
      if (id === 'TRAM_127') examinedSet.add('INV_14');
      else examinedSet.add(id);
    }
  }
  visitedZones.clear();
  if (Array.isArray(save.visitedZones) && save.visitedZones.length > 0) {
    for (const z of save.visitedZones) visitedZones.add(z);
  } else {
    visitedZones.add('MAP_7F_Room704');
  }
  state.evacMapRecorded = !!save.evacMapRecorded;
  const [rawX, rawY, rawZ] = save.pos;
  const safe = findNearestSafePoint(rawX, rawY, rawZ, save.floor);
  playerRoot.position.set(safe.x, safe.y, safe.z);
  state.floor = safe.floor;
  state.floorNum = safe.floorNum;
  state.zone = safe.zone;
  if (isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone)) {
    ensureDanchiInteriorsLoaded();
  }
  markVisitedZone(safe.x, safe.z, state.floor, state.zone);
  state.yaw = Number.isFinite(save.yaw) ? save.yaw : Math.PI;
  playerRoot.rotation.y = state.yaw;
  state.camOrbitYaw = Number.isFinite(save.camOrbitYaw) ? save.camOrbitYaw : 0.18;
  state.camOrbitPitch = Number.isFinite(save.camOrbitPitch) ? THREE.MathUtils.clamp(save.camOrbitPitch, -0.5, 0.72) : 0.20;
  state.camModeIdx = Number.isInteger(save.camModeIdx) && save.camModeIdx >= 0 && save.camModeIdx < CAM_MODES.length ? save.camModeIdx : 0;
  state.ps2Filter = typeof save.ps2Filter === 'boolean' ? save.ps2Filter : true;
  state.flashlightOn = !!save.flashlightOn;
  state.portalCooldown = 1.0;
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

let danchiInteriorsState = 'idle'; // 'idle' | 'loading' | 'loaded'
function ensureDanchiInteriorsLoaded() {
  if (danchiInteriorsState !== 'idle') return;
  danchiInteriorsState = 'loading';
  loader.load('./assets/danchi_interiors.glb?v=20261215g', (gltf) => {
    const root = gltf.scene;
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.receiveShadow = true;
      obj.castShadow = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) {
          m.map.minFilter = THREE.LinearMipmapLinearFilter;
          m.map.magFilter = THREE.LinearFilter;
          m.map.needsUpdate = true;
        }
        if (m.name === 'Mat_Danchi_GridLight' || m.name === 'Mat_Danchi_Graffiti') {
          m.transparent = true;
          m.depthWrite = false;
          m.polygonOffset = true;
          m.polygonOffsetFactor = -2;
          m.polygonOffsetUnits = -2;
        } else if (m.name === 'Mat_Danchi_GlassDust' || m.name === 'Mat_Danchi_GlassYellow') {
          m.transparent = true;
          m.depthWrite = false;
        }
      }
    });
    scene.add(root);
    danchiInteriorsState = 'loaded';
  }, undefined, (err) => {
    console.warn('danchi_interiors.glb load warning:', err);
    danchiInteriorsState = 'idle';
  });
}

renderCharacterSelector();
updateProgress(15, '12号棟ビル＆プリピャチ市街を読み込み中 (pripyat_world.glb)...');
loader.load('./assets/pripyat_world.glb?v=20261215g', (gltf) => {
  const root = gltf.scene;
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.receiveShadow = true;
      if (
        !obj.name.startsWith('Pripyat_') &&
        !obj.name.startsWith('Distant_') &&
        !obj.name.startsWith('Exterior_') &&
        !obj.name.startsWith('Building12_') &&
        !obj.name.startsWith('SnowReal_') &&
        !obj.name.startsWith('OpenWorld_Tree_') &&
        !obj.name.startsWith('Route_DeadTree_') &&
        !obj.name.startsWith('Pole_')
      ) {
        obj.castShadow = true;
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        const isHighResReal = m.name && (
          m.name.startsWith('Mat_SnowReal_') ||
          m.name.startsWith('Mat_Tram_') ||
          m.name.startsWith('Mat_Pole_') ||
          m.name.startsWith('Mat_Metal_') ||
          m.name.startsWith('Mat_Bark_')
        );
        if (m.map) {
          m.map.minFilter = isHighResReal ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
          m.map.magFilter = isHighResReal ? THREE.LinearFilter : THREE.NearestFilter;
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
          m.name === 'Mat_Tram_Num127' ||
          m.name === 'Mat_Danchi_Sign16F' ||
          m.name === 'Mat_Danchi_Sign9F'
        ) {
          // Keep FrontSide so text ("8", "088", "127", "BLDG 16F/9F") is NEVER visible mirrored from inside/behind!
          m.side = THREE.FrontSide;
        }
      }
    }
  });
  scene.add(root);
  buildExteriorCollidersFromScene(root);
  worldLoaded = true;
  checkReady();
  // Stream lightweight modular 16F & 9F interiors in background right after main world is ready!
  ensureDanchiInteriorsLoaded();
}, undefined, (err) => {
  loadingStatus.textContent = 'シーン読み込みエラー: ' + err.message;
});

// Load MAP_*, INV_01..INV_13, unitDoors, and COL_* metadata exported directly from Blender!
fetch('./assets/world_map_data.json?v=20261215g')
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
    const solved = solvePositionHeight(playerRoot.position.x, playerRoot.position.z, playerRoot.position.y);
    if (solved.ok) {
      state.floor = solved.floor;
      state.floorNum = solved.floorNum;
      state.zone = solved.zone;
    }
    markVisitedZone(playerRoot.position.x, playerRoot.position.z, state.floor, state.zone);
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

// ============================================================================
// MOBILE LANDSCAPE-ONLY GUARD & ORIENTATION LOCK
// ============================================================================
const isTouchDevice =
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0 ||
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

function isPortraitBlocked() {
  return (isTouchDevice || document.body.classList.contains('touch-mode')) && window.innerHeight > window.innerWidth;
}

function updateOrientationGuard() {
  const blocked = isPortraitBlocked();
  state.portraitBlocked = blocked;
  if (rotateOverlay) {
    rotateOverlay.classList.toggle('hidden', !blocked);
  }
  if (!blocked && rotateStatus) {
    rotateStatus.textContent = '';
  }
}

async function tryLockLandscapeFullscreen(silent = false) {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      await el.requestFullscreen();
    }
  } catch {
    // Fullscreen may be unavailable on iOS Safari; continue cleanly
  }
  try {
    if (window.screen && window.screen.orientation && window.screen.orientation.lock) {
      await window.screen.orientation.lock('landscape');
      updateOrientationGuard();
      return true;
    }
  } catch {
    // Orientation lock rejected or unsupported by browser
  }
  updateOrientationGuard();
  if (!silent && rotateStatus && isPortraitBlocked()) {
    rotateStatus.textContent = 'このブラウザでは自動固定非対応のため、端末を横向きに回転してください。';
  }
  return false;
}

if (btnLockLandscape) {
  btnLockLandscape.addEventListener('click', () => {
    tryLockLandscapeFullscreen(false);
  });
}
window.addEventListener('orientationchange', () => {
  setTimeout(() => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    updateOrientationGuard();
  }, 120);
});
if (window.screen && window.screen.orientation && window.screen.orientation.addEventListener) {
  window.screen.orientation.addEventListener('change', () => updateOrientationGuard());
}
updateOrientationGuard();

function beginNewGameNow() {
  if (isPortraitBlocked()) { updateOrientationGuard(); return; }
  if (!worldLoaded || !charLoaded) return;
  if (isTouchDevice) tryLockLandscapeFullscreen(true);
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
  if (isPortraitBlocked()) { updateOrientationGuard(); return; }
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
  if (isPortraitBlocked()) { updateOrientationGuard(); return; }
  if (!worldLoaded || !charLoaded) return;
  if (isTouchDevice) tryLockLandscapeFullscreen(true);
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
  if (isPortraitBlocked()) { updateOrientationGuard(); return; }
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
  // Align look yaw with character facing when entering SHOULDER or FIRST PERSON!
  if (nextMode === 'FIRST PERSON' || nextMode === 'SHOULDER') {
    state.camOrbitYaw = state.yaw - Math.PI;
    state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch, -0.35, 0.35);
  }
  hudCam.textContent = 'CAM: ' + nextMode;
  audio.playClick(true);
  saveGameState(true);
}
function togglePs2Filter() {
  state.ps2Filter = !state.ps2Filter;
  hudPs2.textContent = 'PS2: ' + (state.ps2Filter ? 'ON' : 'OFF');
  canvas.style.imageRendering = state.ps2Filter ? 'pixelated' : 'auto';
  renderer.setSize(window.innerWidth, window.innerHeight, false);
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
    const px = playerRoot.position.x;
    const pz = playerRoot.position.z;
    if (isDanchi16Zone(state.zone)) {
      state.mapViewFloor = '16F';
    } else if (isDanchi9Zone(state.zone)) {
      state.mapViewFloor = '9F';
    } else if (state.zone === 'EXTERIOR' && (px > 25.0 || px < -25.0 || pz < -48.0 || pz > -8.0)) {
      state.mapViewFloor = 'EXT';
    } else if (state.floor === '7F' || (state.zone === 'STAIRWELL' && state.floorNum >= 4)) {
      state.mapViewFloor = '7F';
    } else {
      state.mapViewFloor = '1F';
    }
    updateMapTabsUI();
    renderFloorMap();
    audio.playClick(true);
  } else {
    audio.playClick(false);
  }
}

function updateMapTabsUI() {
  if (mapTab7f)  mapTab7f.classList.toggle('active',  state.mapViewFloor === '7F');
  if (mapTab1f)  mapTab1f.classList.toggle('active',  state.mapViewFloor === '1F');
  if (mapTabExt) mapTabExt.classList.toggle('active', state.mapViewFloor === 'EXT');
  if (mapTab16f) mapTab16f.classList.toggle('active', state.mapViewFloor === '16F');
  if (mapTab9f)  mapTab9f.classList.toggle('active',  state.mapViewFloor === '9F');
  if (mapRecordBanner) {
    if (state.evacMapRecorded) {
      mapRecordBanner.textContent = '避難経路図 記録済み — 12号棟・屋外全体・16F団地・9F長大団地・路面電車';
      mapRecordBanner.classList.add('recorded');
    } else {
      mapRecordBanner.textContent = '避難経路図 未記録（訪問済みエリアのみ表示）— 1Fロビーの避難経路図で全体を記録できます';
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

  // Subtle architectural grid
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

  const view = state.mapViewFloor; // '7F' | '1F' | 'EXT'
  const isFull = state.evacMapRecorded;

  function drawPlayerArrow(toCX, toCY) {
    const px = THREE.MathUtils.clamp(toCX(playerRoot.position.x), 24, W - 24);
    const py = THREE.MathUtils.clamp(toCY(playerRoot.position.z), 36, H - 24);
    const fx = Math.sin(state.yaw);
    const fz = Math.cos(state.yaw);
    const ang = Math.atan2(fz, fx);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = '#c9332b';
    ctx.strokeStyle = '#fff5e6';
    ctx.lineWidth = 2.0;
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

  // === TAB 3: FULL OPEN-WORLD EXTERIOR MAP (Building 12, Courtyard, 16F Tower, East Road, North Loop, Tram #127) ===
  if (view === 'EXT') {
    const extVisited = isFull || state.zone === 'EXTERIOR' || visitedZones.has('MAP_Courtyard') || visitedZones.has('MAP_EastRoad') || visitedZones.has('MAP_EastSnowRoad') || visitedZones.has('MAP_TramAvenue');
    if (!extVisited) {
      ctx.fillStyle = '#4a4334';
      ctx.font = 'bold 13px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('屋外エリアは未訪問です', W * 0.5, H * 0.46);
      ctx.font = '11px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.fillText('1F正面出口から中庭へ出るか、避難経路図を記録すると表示されます', W * 0.5, H * 0.54);
    } else {
      const minX = -96.0, maxX = 396.0;
      const minZ = -184.0, maxZ = 44.0;
      const pad = 34;
      const scale = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
      const offX = (W - (maxX - minX) * scale) * 0.5;
      const offY = (H - (maxZ - minZ) * scale) * 0.5 + 8;
      const toCX = (wx) => offX + (wx - minX) * scale;
      const toCY = (wz) => offY + (wz - minZ) * scale;

      // Full Open-World Walkable Territory + Outer Forest Rim Border
      ctx.fillStyle = 'rgba(136, 152, 124, 0.24)';
      ctx.strokeStyle = '#53684c';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 4]);
      ctx.fillRect(toCX(WORLD_MIN_X), toCY(WORLD_MIN_Z), (WORLD_MAX_X - WORLD_MIN_X) * scale, (WORLD_MAX_Z - WORLD_MIN_Z) * scale);
      ctx.strokeRect(toCX(WORLD_MIN_X), toCY(WORLD_MIN_Z), (WORLD_MAX_X - WORLD_MIN_X) * scale, (WORLD_MAX_Z - WORLD_MIN_Z) * scale);
      ctx.setLineDash([]);

      // Recommended Asphalt Roads: East Road, North Loop Avenue, Tram Avenue
      ctx.fillStyle = 'rgba(116, 114, 102, 0.52)';
      ctx.strokeStyle = '#5a584c';
      ctx.lineWidth = 1.2;
      // East Recommended Road (X: 20..325, Z: -31.5..-21.5)
      ctx.fillRect(toCX(20), toCY(-31.5), 305 * scale, 10 * scale);
      ctx.strokeRect(toCX(20), toCY(-31.5), 305 * scale, 10 * scale);
      // North Loop Avenue (X: -2..322, Z: -101..-91)
      ctx.fillRect(toCX(-2), toCY(-101), 324 * scale, 10 * scale);
      ctx.strokeRect(toCX(-2), toCY(-101), 324 * scale, 10 * scale);
      // Tram Avenue (X: 312..328, Z: -175..20)
      ctx.fillRect(toCX(TRAM_X - 8), toCY(-175), 16 * scale, 195 * scale);
      ctx.strokeRect(toCX(TRAM_X - 8), toCY(-175), 16 * scale, 195 * scale);

      // Courtyard plaza tint
      ctx.fillStyle = 'rgba(154, 174, 142, 0.42)';
      ctx.strokeStyle = '#4c6648';
      ctx.fillRect(toCX(-31), toCY(-56), 62 * scale, 47.5 * scale);
      ctx.strokeRect(toCX(-31), toCY(-56), 62 * scale, 47.5 * scale);

      // Draw Open-World & Route Soviet Buildings directly from scene colliders
      ctx.fillStyle = 'rgba(96, 92, 80, 0.48)';
      ctx.strokeStyle = '#3d382c';
      ctx.lineWidth = 1.0;
      for (let i = 0; i < exteriorColliders.length; i++) {
        const c = exteriorColliders[i];
        if (!c.isBuilding) continue;
        if (c.name.startsWith('Tram_Body_') || c.name.startsWith('Car_')) continue;
        const bx = toCX(c.minX);
        const by = toCY(c.minZ);
        const bw = (c.maxX - c.minX) * scale;
        const bh = (c.maxZ - c.minZ) * scale;
        if (bw < 2 || bh < 2) continue;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
      }

      // Building 12 Footprint (highlighted)
      ctx.fillStyle = 'rgba(102, 96, 80, 0.72)';
      ctx.strokeStyle = '#24211a';
      ctx.lineWidth = 1.8;
      ctx.fillRect(toCX(-18), toCY(-8.5), 36 * scale, 14.5 * scale);
      ctx.strokeRect(toCX(-18), toCY(-8.5), 36 * scale, 14.5 * scale);

      // Tram #127 vehicle icon
      ctx.fillStyle = '#9c2d26';
      ctx.strokeStyle = '#201816';
      ctx.lineWidth = 1.5;
      ctx.fillRect(toCX(TRAM_X - 3.5), toCY(TRAM_Z - 6.5), 7 * scale, 13 * scale);
      ctx.strokeRect(toCX(TRAM_X - 3.5), toCY(TRAM_Z - 6.5), 7 * scale, 13 * scale);

      // Clean non-overlapping labels!
      ctx.fillStyle = '#24211a';
      ctx.font = 'bold 10.5px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('12号棟', toCX(0), toCY(20));
      ctx.fillText('中庭', toCX(0), toCY(-35));
      ctx.fillStyle = '#38362c';
      ctx.fillText('北ループ通り', toCX(165), toCY(-108));
      ctx.fillText('東の雪道（推奨ルート 約300m）→', toCX(165), toCY(-10));
      ctx.fillStyle = '#486042';
      ctx.font = '9.5px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.fillText('外周林（自由探索エリア境界）', toCX(165), toCY(32));

      // Enterable 16F Tower & 9F LongBlock labels + green entrance markers!
      ctx.fillStyle = '#1f643c';
      ctx.font = 'bold 9.5px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.fillText('16F団地', toCX(-16), toCY(-171));
      ctx.fillText('▼入口', toCX(-16), toCY(-138));
      ctx.fillText('9F長大団地', toCX(34), toCY(-176));
      ctx.fillText('▼入口', toCX(34), toCY(-147));

      // Exterior INV points (INV_12, INV_13, INV_14, INV_15, INV_19)
      for (const hs of HOTSPOTS) {
        if (hs.isPortal || hs.floor !== '1F' || hs.pos.z > -9.0) continue;
        const done = examinedSet.has(hs.id);
        if (!isFull && !done) continue;
        const ix = toCX(hs.pos.x);
        const iy = toCY(hs.pos.z);
        ctx.beginPath();
        ctx.arc(ix, iy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#3b8a52' : '#d4891e';
        ctx.fill();
        ctx.strokeStyle = '#fff5e6';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (state.zone === 'EXTERIOR' || state.zone === 'LOBBY_1F' || isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone)) {
        drawPlayerArrow(toCX, toCY);
      }

      // Draw Tram #127 label AFTER player arrow with a crisp blueprint pill so it is NEVER hidden!
      const tramLblX = toCX(TRAM_X + 26);
      const tramLblY = playerRoot.position.z < TRAM_Z ? toCY(TRAM_Z + 18) : toCY(TRAM_Z - 18);
      ctx.font = 'bold 10.5px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(221, 211, 184, 0.88)';
      ctx.fillRect(tramLblX - 44, tramLblY - 9, 88, 18);
      ctx.fillStyle = '#8e241e';
      ctx.fillText('路面電車 #127', tramLblX, tramLblY);
      ctx.textBaseline = 'alphabetic';
    }

    ctx.fillStyle = '#332e24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('N ↑', W - 20, 26);
    ctx.textAlign = 'left';
    ctx.fillText('PRIPYAT OPEN WORLD — FULL EXTERIOR MAP', 20, 26);
    return;
  }

  // === TAB 4 (16F 団地) & TAB 5 (9F 長大団地) INTERIOR FLOORPLANS ===
  if (view === '16F' || view === '9F') {
    const is16 = view === '16F';
    const known = isFull || visitedZones.has(is16 ? 'MAP_Danchi16F' : 'MAP_Danchi9F') || (is16 ? isDanchi16Zone(state.zone) : isDanchi9Zone(state.zone));
    if (!known) {
      ctx.fillStyle = '#4a4334';
      ctx.font = 'bold 13px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${is16 ? '16F団地' : '9F長大団地'} の内部は未訪問です`, W * 0.5, H * 0.46);
      ctx.font = '11px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.fillText('正面入口から入るか、避難経路図を記録すると内部平面図が表示されます', W * 0.5, H * 0.54);
    } else {
      const minX = is16 ? -32.0 : -5.5;
      const maxX = is16 ?  -0.5 : 75.5;
      const minZ = is16 ? -169.5 : -176.5;
      const maxZ = is16 ? -144.5 : -154.0;
      const pad = 38;
      const scale = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
      const offX = (W - (maxX - minX) * scale) * 0.5;
      const offY = (H - (maxZ - minZ) * scale) * 0.5 + 10;
      const toCX = (wx) => offX + (wx - minX) * scale;
      const toCY = (wz) => offY + (wz - minZ) * scale;
      const drawRect = (x0, x1, z0, z1, fill, stroke, labelLines = [], dashed = false) => {
        const rx = toCX(x0), ry = toCY(z0), rw = (x1 - x0) * scale, rh = (z1 - z0) * scale;
        ctx.save();
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.8;
        if (dashed) ctx.setLineDash([5, 4]);
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);
        if (labelLines.length) {
          ctx.fillStyle = '#24211a';
          ctx.font = 'bold 10px "Consolas", "Yu Gothic UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const lh = 13;
          const sy = ry + rh * 0.5 - ((labelLines.length - 1) * lh) * 0.5;
          labelLines.forEach((ln, idx) => ctx.fillText(ln, rx + rw * 0.5, sy + idx * lh));
        }
        ctx.restore();
      };

      if (is16) {
        drawRect(-29.86, -2.14, -167.11, -148.89, 'rgba(116, 110, 92, 0.16)', '#555044', [], true);
        drawRect(-22.0, -10.0, -159.4, -149.2, 'rgba(204, 198, 170, 0.52)', '#4a4538', ['1F ロビー']);
        drawRect(-29.0, -9.8, -166.5, -163.1, 'rgba(222, 214, 186, 0.85)', '#2f2b22', ['2F / 3F ヴォールト廊下']);
        drawRect(-13.2, -9.8, -163.1, -154.5, 'rgba(222, 214, 186, 0.80)', '#2f2b22', ['廊下']);
        drawRect(-21.5, -17.5, -163.1, -159.6, 'rgba(84, 134, 186, 0.42)', '#2a588a', ['階段', '1F⇄3F']);
        drawRect(-29.0, -22.2, -162.9, -155.0, 'rgba(182, 166, 118, 0.55)', '#2f2b22', ['2F 201号室', '(格子窓)']);
        drawRect(-9.6, -2.5, -157.8, -149.3, 'rgba(182, 166, 118, 0.62)', '#2f2b22', ['202 / 301号室', '(東・南 格子窓)']);
        // Green South Entrance indicator
        ctx.strokeStyle = '#267848'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(toCX(-17.3), toCY(-148.9)); ctx.lineTo(toCX(-14.7), toCY(-148.9)); ctx.stroke();
        ctx.fillStyle = '#1f643c'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('▼ 1F 正面入口 (EXIT)', toCX(-16.0), toCY(-146.8));
      } else {
        drawRect(-5.11, 73.11, -173.61, -158.39, 'rgba(116, 110, 92, 0.16)', '#555044', [], true);
        drawRect(27.0, 41.0, -166.0, -158.6, 'rgba(204, 198, 170, 0.52)', '#4a4538', ['1F ロビー']);
        drawRect(-1.0, 72.2, -173.0, -169.6, 'rgba(222, 214, 186, 0.88)', '#2f2b22', ['2F 73m ヴォールト長廊下']);
        drawRect(37.0, 41.0, -169.6, -166.1, 'rgba(84, 134, 186, 0.42)', '#2a588a', ['階段']);
        drawRect(10.0, 17.6, -169.3, -158.7, 'rgba(182, 166, 118, 0.58)', '#2f2b22', ['204号室']);
        drawRect(28.0, 35.6, -169.3, -158.7, 'rgba(182, 166, 118, 0.58)', '#2f2b22', ['208号室']);
        drawRect(52.0, 59.6, -169.3, -158.7, 'rgba(182, 166, 118, 0.58)', '#2f2b22', ['212号室']);
        ctx.strokeStyle = '#267848'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(toCX(32.7), toCY(-158.4)); ctx.lineTo(toCX(35.3), toCY(-158.4)); ctx.stroke();
        ctx.fillStyle = '#1f643c'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('▼ 1F 正面入口 (EXIT)', toCX(34.0), toCY(-156.2));
      }

      // Draw building INV markers
      const invIds = is16 ? ['INV_15', 'INV_16', 'INV_17', 'INV_18'] : ['INV_19', 'INV_20', 'INV_21', 'INV_22'];
      for (const hs of HOTSPOTS) {
        if (!invIds.includes(hs.id)) continue;
        const done = examinedSet.has(hs.id);
        if (!isFull && !done) continue;
        const ix = toCX(hs.pos.x);
        const iy = toCY(hs.pos.z);
        ctx.beginPath(); ctx.arc(ix, iy, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#3b8a52' : '#d4891e'; ctx.fill();
        ctx.strokeStyle = '#fff5e6'; ctx.lineWidth = 1.4; ctx.stroke();
      }
      if ((is16 && isDanchi16Zone(state.zone)) || (!is16 && isDanchi9Zone(state.zone))) {
        drawPlayerArrow(toCX, toCY);
      }
    }

    ctx.fillStyle = '#332e24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('N ↑', W - 20, 26);
    ctx.textAlign = 'left';
    const curFl = ((is16 && isDanchi16Zone(state.zone)) || (!is16 && isDanchi9Zone(state.zone))) ? ` [現在: ${state.floorNum}F]` : '';
    ctx.fillText((is16 ? '16F 団地 — INTERIOR FLOORPLAN (1F / 2F / 3F)' : '9F 長大団地 — INTERIOR FLOORPLAN (1F / 2F 73m)') + curFl, 20, 26);
    return;
  }

  // === TAB 1 (7F) & TAB 2 (1F LOBBY + COURTYARD) ===
  let minX, maxX, minZ, maxZ;
  if (isFull) {
    if (view === '7F') {
      minX = -20.0; maxX = 20.0;
      minZ = -10.5; maxZ = 8.2;
    } else {
      minX = -26.0; maxX = 26.0;
      minZ = -48.0; maxZ = 10.0;
    }
  } else {
    const floorKeys = view === '7F'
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
      minX = -10.0; maxX = 10.0;
      minZ = -10.0; maxZ = 10.0;
    } else {
      const margin = 3.5;
      const spanX = Math.max(11.0, (bMaxX - bMinX) + margin * 2);
      const spanZ = Math.max(11.0, (bMaxZ - bMinZ) + margin * 2);
      const cxMid = (bMinX + bMaxX) * 0.5;
      const czMid = (bMinZ + bMaxZ) * 0.5;
      minX = cxMid - spanX * 0.5;
      maxX = cxMid + spanX * 0.5;
      minZ = czMid - spanZ * 0.5;
      maxZ = czMid + spanZ * 0.5;
    }
  }

  const pad = 40;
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
    const checkKeys = view === '7F'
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
    ctx.fillText('1Fロビー東壁の避難経路図を調べると全フロアが表示されます', W * 0.5, H * 0.54);
  } else if (view === '7F') {
    if (isFull && zones.MAP_Building12_Footprint) {
      drawZoneBox('MAP_Building12_Footprint', [], 'rgba(120, 114, 96, 0.14)', 'rgba(85, 80, 68, 0.5)', true);
    }
    // Labels offset cleanly away from INV_01..06 points and START marker!
    drawZoneBox('MAP_7F_Room704',      ['704号室', '(START)'], 'rgba(182, 166, 118, 0.45)', '#2f2b22', false, [0.0, -1.9]);
    drawZoneBox('MAP_7F_Corridor',     ['7F 共用廊下'], 'rgba(218, 210, 184, 0.72)', '#2f2b22', false, [-11.5, 1.52]);
    drawZoneBox('MAP_7F_ElevatorHall', ['EV'], 'rgba(154, 146, 128, 0.55)', '#3c372c', false, [-2.2, 4.35]);
    drawZoneBox('MAP_7F_Stairwell',    ['中央階段'], 'rgba(84, 134, 186, 0.35)', '#2a588a', false, [2.0, 4.45]);

    // Room 704 open north window (sky-cyan dashed — clearly distinct from stairwell blue!) & doorway gap
    if (isFull || visitedZones.has('MAP_7F_Room704')) {
      ctx.strokeStyle = '#4a9aa4';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(toCX(-2.6), toCY(-8.0));
      ctx.lineTo(toCX( 1.9), toCY(-8.0));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#2d6e76';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('窓 (OPEN)', toCX(-0.35), toCY(-8.7));

      ctx.strokeStyle = '#ddd3b8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(toCX(-0.55), toCY(0.22));
      ctx.lineTo(toCX( 0.55), toCY(0.22));
      ctx.stroke();
    }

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
      ctx.strokeStyle = '#b82e24';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toCX(0.0), toCY(-0.4));
      ctx.lineTo(toCX(0.0), toCY(1.52));
      ctx.lineTo(toCX(1.90), toCY(1.52));
      ctx.lineTo(toCX(1.90), toCY(3.2));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else {
    // 1F Lobby + Central Stairwell + Courtyard (cleanly separated labels with zero overlaps!)
    drawZoneBox('MAP_Courtyard',            ['中庭・遊具広場'], 'rgba(148, 174, 138, 0.30)', '#4c6648', true, [7.5, -36.5]);
    drawZoneBox('MAP_Building12_Footprint', [], 'rgba(110, 104, 88, 0.20)', '#4a4538');
    drawZoneBox('MAP_1F_Lobby',             ['1F ロビー'], 'rgba(218, 210, 184, 0.80)', '#2f2b22', false, [-1.0, -5.2]);
    drawZoneBox('MAP_1F_Stairwell',         ['中央階段'], 'rgba(84, 134, 186, 0.35)', '#2a588a', false, [2.0, 7.2]);

    if (isFull || visitedZones.has('MAP_1F_Lobby')) {
      ctx.strokeStyle = '#267848';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(toCX(-1.2), toCY(-8.4));
      ctx.lineTo(toCX( 1.2), toCY(-8.4));
      ctx.stroke();
      ctx.fillStyle = '#1f643c';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲ EXIT', toCX(0.0), toCY(-10.8));
    }

    if (isFull) {
      ctx.strokeStyle = '#b82e24';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toCX(1.90), toCY(3.2));
      ctx.lineTo(toCX(0.0), toCY(1.6));
      ctx.lineTo(toCX(0.0), toCY(-15.5));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (isFull || visitedZones.has('MAP_Courtyard')) {
      const ry = toCY(-26.5);
      const rx0 = toCX(14.0);
      const rx1 = Math.min(W - 22, toCX(25.5));
      ctx.strokeStyle = '#305482';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(rx0, ry);
      ctx.lineTo(rx1, ry);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#3a4638';
      ctx.font = 'bold 10px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('東の大通り → 路面電車 #127', W - 20, ry - 9);
    }
  }

  // Draw INV_01 .. INV_13 markers on 7F/1F floorplan
  for (const hs of HOTSPOTS) {
    if (hs.isPortal || hs.floor !== view) continue;
    if (view === '1F' && hs.pos.x > 30.0) continue; // INV_14 belongs on EXT tab!
    const done = examinedSet.has(hs.id);
    if (!isFull && !done) continue;
    const ix = toCX(hs.pos.x);
    const iy = toCY(hs.pos.z);
    ctx.beginPath();
    ctx.arc(ix, iy, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#3b8a52' : '#d4891e';
    ctx.fill();
    ctx.strokeStyle = '#fff5e6';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Draw Live Player Position + Facing Arrow on matching floor (including Stairwell intermediate floors!)
  const showPlayerOn7F = (view === '7F' && (state.floor === '7F' || (state.zone === 'STAIRWELL' && state.floorNum >= 4)));
  const showPlayerOn1F = (view === '1F' && (state.floor === '1F' || (state.zone === 'STAIRWELL' && state.floorNum < 4)));
  if (showPlayerOn7F || showPlayerOn1F) {
    const outOf1FFrame = view === '1F' && (
      playerRoot.position.x > 25.0 || playerRoot.position.x < -25.0 ||
      playerRoot.position.z < -47.0 || playerRoot.position.z > 9.0
    );
    if (outOf1FFrame) {
      ctx.fillStyle = '#c9332b';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('現在地は屋外広域エリア →（「屋外全体・路面電車」タブ）', W - 18, H - 18);
    } else {
      drawPlayerArrow(toCX, toCY);
    }
  }

  // Compass N ↑ & Live Floor Stamp
  ctx.fillStyle = '#332e24';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('N ↑', W - 20, 28);
  ctx.textAlign = 'left';
  const stairNote = state.zone === 'STAIRWELL' ? ` [現在: 中央階段 ${state.floorNum}F]` : '';
  ctx.fillText((view === '7F' ? 'FLOOR 07 (ROOM 704 & CORRIDOR)' : 'FLOOR 01 (LOBBY & COURTYARD)') + stairNote, 20, 28);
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
if (mapTabExt) {
  mapTabExt.addEventListener('click', () => {
    state.mapViewFloor = 'EXT';
    updateMapTabsUI();
    renderFloorMap();
    audio.playClick(true);
  });
}
if (mapTab16f) {
  mapTab16f.addEventListener('click', () => {
    state.mapViewFloor = '16F';
    updateMapTabsUI();
    renderFloorMap();
    audio.playClick(true);
  });
}
if (mapTab9f) {
  mapTab9f.addEventListener('click', () => {
    state.mapViewFloor = '9F';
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
if (isTouchDevice) {
  enableTouchMode();
}
updateOrientationGuard();
window.addEventListener('touchstart', () => {
  enableTouchMode();
  updateOrientationGuard();
  if (audio.ctx && audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
}, { passive: true, once: true });

if (btnToggleTouch) {
  btnToggleTouch.addEventListener('click', () => {
    document.body.classList.toggle('touch-mode');
    updateOrientationGuard();
    audio.playClick(true);
  });
}

// Left-thumb 360-degree analog virtual joystick
function updateJoyFromClient(cx, cy) {
  if (!touchJoyZone || !touchJoyKnob) return;
  const rect = touchJoyZone.getBoundingClientRect();
  const centerX = rect.left + rect.width * 0.5;
  const centerY = rect.top + rect.height * 0.5;
  const maxR = Math.max(26, Math.min(44, rect.width * 0.34));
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
  if (state.portraitBlocked) return;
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
  updateOrientationGuard();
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
  if (zone === 'CORRIDOR_7F' || zone === 'LOBBY_1F' || isAnyStairZone(zone) || zone === 'DANCHI16_1F' || zone === 'DANCHI9_1F' || zone === 'DANCHI16_2F_CORR' || zone === 'DANCHI16_3F_CORR' || zone === 'DANCHI9_2F_CORR') return 'corridor';
  if (isDanchi16Zone(zone) || isDanchi9Zone(zone)) return 'glass';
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
    const tiredBreath = 0.015;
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

  // Keep 0.22m safety buffer in front of any hit wall/ceiling/floor/mailbox — NEVER push past minT into the wall!
  if (minT < fullDist) {
    return Math.max(0.12, minT - 0.22);
  }
  return fullDist;
}

// Second-line interior volume clamp so camera can NEVER clip inside walls, doors, ceilings, or ceiling lamps!
function clampCameraInsideInterior(pos, py, zone) {
  if (zone === 'EXTERIOR') {
    pos.y = Math.max(pos.y, GROUND_Y + 0.48);
    return;
  }
  // Strictly below all ceiling slabs & ceiling lamps (2.15m max relative to current floor!)
  pos.y = THREE.MathUtils.clamp(pos.y, py + 0.34, py + 2.15);
  if (zone === 'ROOM_704') {
    pos.x = THREE.MathUtils.clamp(pos.x, -2.74, 2.74);
    pos.z = THREE.MathUtils.clamp(pos.z, -7.72, -0.18);
  } else if (zone === 'CORRIDOR_7F') {
    pos.x = THREE.MathUtils.clamp(pos.x, -17.15, 17.15);
    pos.z = THREE.MathUtils.clamp(pos.z, 0.68, 2.38);
  } else if (zone === 'STAIRWELL') {
    pos.x = THREE.MathUtils.clamp(pos.x, -0.02, 3.92);
    pos.z = THREE.MathUtils.clamp(pos.z, 2.52, 5.42);
  } else if (zone === 'LOBBY_1F') {
    pos.x = THREE.MathUtils.clamp(pos.x, -3.65, 3.90);
    pos.z = THREE.MathUtils.clamp(pos.z, -7.90, 2.40);
  } else if (zone === 'DANCHI16_1F') {
    pos.x = THREE.MathUtils.clamp(pos.x, -21.65, -10.25);
    pos.z = THREE.MathUtils.clamp(pos.z, -166.15, -149.40);
  } else if (zone === 'DANCHI16_STAIR') {
    pos.x = THREE.MathUtils.clamp(pos.x, -21.35, -17.65);
    pos.z = THREE.MathUtils.clamp(pos.z, -163.00, -159.75);
  } else if (zone === 'DANCHI16_2F_CORR' || zone === 'DANCHI16_3F_CORR') {
    pos.x = THREE.MathUtils.clamp(pos.x, -28.80, -9.95);
    pos.z = THREE.MathUtils.clamp(pos.z, -166.28, pos.x >= -13.15 ? -154.75 : -163.28);
  } else if (zone === 'DANCHI16_2F_R201') {
    pos.x = THREE.MathUtils.clamp(pos.x, -28.78, -22.45);
    pos.z = THREE.MathUtils.clamp(pos.z, -162.70, -155.25);
  } else if (zone === 'DANCHI16_2F_R202' || zone === 'DANCHI16_3F_R301') {
    pos.x = THREE.MathUtils.clamp(pos.x, -9.42, -2.75);
    pos.z = THREE.MathUtils.clamp(pos.z, -157.52, -149.55);
  } else if (zone === 'DANCHI9_1F') {
    pos.x = THREE.MathUtils.clamp(pos.x, 27.30, 40.70);
    pos.z = THREE.MathUtils.clamp(pos.z, -172.65, -158.85);
  } else if (zone === 'DANCHI9_STAIR') {
    pos.x = THREE.MathUtils.clamp(pos.x, 37.15, 40.85);
    pos.z = THREE.MathUtils.clamp(pos.z, -169.50, -166.25);
  } else if (zone === 'DANCHI9_2F_CORR') {
    pos.x = THREE.MathUtils.clamp(pos.x, -0.80, 72.00);
    pos.z = THREE.MathUtils.clamp(pos.z, -172.78, -169.78);
  } else if (zone === 'DANCHI9_2F_R204') {
    pos.x = THREE.MathUtils.clamp(pos.x, 10.25, 17.35);
    pos.z = THREE.MathUtils.clamp(pos.z, -169.20, -158.90);
  } else if (zone === 'DANCHI9_2F_R208') {
    pos.x = THREE.MathUtils.clamp(pos.x, 28.25, 35.35);
    pos.z = THREE.MathUtils.clamp(pos.z, -169.20, -158.90);
  } else if (zone === 'DANCHI9_2F_R212') {
    pos.x = THREE.MathUtils.clamp(pos.x, 52.25, 59.35);
    pos.z = THREE.MathUtils.clamp(pos.z, -169.20, -158.90);
  }
}

const _lampPos = new THREE.Vector3();
function updateCeilingLampOcclusion() {
  for (let i = 0; i < ceilingLampMeshes.length; i++) {
    const m = ceilingLampMeshes[i];
    m.getWorldPosition(_lampPos);
    m.visible = camera.position.distanceTo(_lampPos) > 0.92;
  }
}

let _lastCharOpacity = 1.0;
function setCharacterCameraFade(dist) {
  if (!charModel) return;
  if (dist < 0.42) {
    charModel.visible = false;
    return;
  }
  charModel.visible = true;
  const targetAlpha = dist < 0.92 ? 0.36 : 1.0;
  if (Math.abs(targetAlpha - _lastCharOpacity) < 0.02) return;
  _lastCharOpacity = targetAlpha;
  charModel.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (targetAlpha < 0.99) {
        if (m._origTransparent === undefined) m._origTransparent = !!m.transparent;
        if (m._origOpacity === undefined) m._origOpacity = typeof m.opacity === 'number' ? m.opacity : 1.0;
        m.transparent = true;
        m.opacity = targetAlpha;
      } else if (m._origTransparent !== undefined) {
        m.transparent = m._origTransparent;
        m.opacity = m._origOpacity;
      }
    }
  });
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
    updateCeilingLampOcclusion();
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
    updateCeilingLampOcclusion();
    return;
  }

  const mode = CAM_MODES[state.camModeIdx];
  const isPortrait = camera.aspect < 0.85;

  if (mode === 'PS2 FIXED') {
    setCharacterCameraFade(2.0);
    let fcPos = FIXED_CAMS.ROOM_MAIN.pos;
    let fcLook = FIXED_CAMS.ROOM_MAIN.look;
    let fcFov = FIXED_CAMS.ROOM_MAIN.fov;

    if (state.zone === 'ROOM_704') {
      let fc = FIXED_CAMS.ROOM_MAIN;
      if (pz < -5.85) fc = FIXED_CAMS.ROOM_PARAPET;
      else if (pz > -2.55) fc = FIXED_CAMS.ROOM_DOOR;
      else if (px < -1.0 && pz > -4.6) fc = FIXED_CAMS.ROOM_PUDDLE;
      fcPos = fc.pos; fcLook = fc.look; fcFov = fc.fov;
    } else if (state.zone === 'CORRIDOR_7F') {
      let fc = FIXED_CAMS.CORR_CENTER;
      if (px < -10.5) fc = FIXED_CAMS.CORR_FAR_W;
      else if (px < -4.2) fc = FIXED_CAMS.CORR_MID_W;
      else if (px > 10.5) fc = FIXED_CAMS.CORR_FAR_E;
      else if (px > 4.2) fc = FIXED_CAMS.CORR_MID_E;
      fcPos = fc.pos; fcLook = fc.look; fcFov = fc.fov;
    } else if (state.zone === 'STAIRWELL') {
      // Unobstructed per-floor/per-flight Silent Hill 2 stairwell camera (NEVER behind a slab or flight!)
      if (pz <= 3.35) {
        // North main floor landing (same floor level as player)
        _camGoalPos.set(px < 1.95 ? 3.55 : 0.35, py + 1.88, 2.86);
      } else if (pz >= 4.75) {
        // South half-landing (same half-landing level as player)
        _camGoalPos.set(px < 1.95 ? 3.55 : 0.35, py + 1.88, 5.26);
      } else if (px < 1.95) {
        // West Flight B (7F..1F descent)
        _camGoalPos.set(0.95, py + 1.52, pz < 4.05 ? 2.86 : 5.24);
      } else {
        // East Flight A (1F..7F ascent/descent)
        _camGoalPos.set(2.98, py + 1.52, pz < 4.05 ? 2.86 : 5.24);
      }
      _camGoalLook.set(px, py + 1.02, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 62;
    } else if (state.zone === 'LOBBY_1F') {
      const fc = pz > -2.5 ? FIXED_CAMS.LOBBY_1F_S : FIXED_CAMS.LOBBY_1F_N;
      fcPos = fc.pos; fcLook = fc.look; fcFov = fc.fov;
    } else if (isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone)) {
      // Unobstructed architectural PS2 FIXED framing inside 16F & 9F Lobbies, Stairwells, Vaulted Corridors & Gridded-Window Rooms!
      if (state.zone === 'DANCHI16_STAIR') {
        _camGoalPos.set(px < -19.5 ? -17.85 : -21.15, py + 1.82, pz < -161.3 ? -162.65 : -160.05);
      } else if (state.zone === 'DANCHI9_STAIR') {
        _camGoalPos.set(px < 39.0 ? 40.65 : 37.35, py + 1.82, pz < -167.8 ? -169.15 : -166.55);
      } else if (state.zone === 'DANCHI16_2F_CORR' || state.zone === 'DANCHI16_3F_CORR') {
        _camGoalPos.set(px > -14.0 ? -11.4 : (px < -22.0 ? -27.8 : -19.5), py + 2.02, pz > -163.0 ? -155.2 : -164.8);
      } else if (state.zone === 'DANCHI9_2F_CORR') {
        const segX = Math.floor(px / 14.0) * 14.0 + 7.0;
        _camGoalPos.set(THREE.MathUtils.clamp(px >= segX ? segX - 5.5 : segX + 5.5, 0.2, 71.2), py + 2.02, -171.3);
      } else if (state.zone === 'DANCHI16_2F_R201') {
        _camGoalPos.set(-22.9, py + 1.92, -162.1);
      } else if (state.zone === 'DANCHI16_2F_R202' || state.zone === 'DANCHI16_3F_R301') {
        _camGoalPos.set(-8.8, py + 1.92, -156.6);
      } else if (state.zone === 'DANCHI9_2F_R204') {
        _camGoalPos.set(11.0, py + 1.92, -168.4);
      } else if (state.zone === 'DANCHI9_2F_R208') {
        _camGoalPos.set(29.0, py + 1.92, -168.4);
      } else if (state.zone === 'DANCHI9_2F_R212') {
        _camGoalPos.set(53.0, py + 1.92, -168.4);
      } else if (state.zone === 'DANCHI16_1F') {
        _camGoalPos.set(-11.2, LOBBY_1F_Y + 2.05, pz < -158.0 ? -165.4 : -150.4);
      } else {
        _camGoalPos.set(28.2, LOBBY_1F_Y + 2.05, pz < -165.0 ? -172.0 : -159.6);
      }
      clampCameraInsideInterior(_camGoalPos, py, state.zone);
      _camGoalLook.set(px, py + 1.05, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 58;
    } else if (Math.hypot(px - TRAM_X, pz - TRAM_Z) < 28.0) {
      fcPos = FIXED_CAMS.EXT_TRAM.pos; fcLook = FIXED_CAMS.EXT_TRAM.look; fcFov = FIXED_CAMS.EXT_TRAM.fov;
    } else if (px >= -32.0 && px <= 32.0 && pz >= -58.0 && pz <= -8.0) {
      const fc = pz > -34.0 ? FIXED_CAMS.EXT_FACADE : FIXED_CAMS.EXT_BOULEVARD;
      fcPos = fc.pos; fcLook = fc.look; fcFov = fc.fov;
    } else {
      // Open-world grid-snapped fixed PS2 camera (every 28m x 28m) so off-route exploration ALWAYS stays cleanly framed!
      const cellX = Math.floor(px / 28.0) * 28.0 + 14.0;
      const cellZ = Math.floor(pz / 28.0) * 28.0 + 14.0;
      const offX = px >= cellX ? -10.5 : 10.5;
      const offZ = pz >= cellZ ? -10.5 : 10.5;
      _camGoalPos.set(cellX + offX, GROUND_Y + 3.10, cellZ + offZ);
      _camGoalLook.set(px, GROUND_Y + 1.12, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 54;
    }

    camera.fov = isPortrait ? fcFov + 8 : fcFov;
    camera.updateProjectionMatrix();
    // Verify line-of-sight from player to fixed camera so poles/walls never block PS2 FIXED!
    _camPivot.set(px, py + 1.25, pz);
    const fixedSafeDist = resolveCameraCollision(_camPivot, fcPos);
    const fullFixedDist = _camPivot.distanceTo(fcPos);
    if (fixedSafeDist < fullFixedDist - 0.15) {
      _camRayDir.subVectors(fcPos, _camPivot).normalize();
      camera.position.copy(_camPivot).addScaledVector(_camRayDir, fixedSafeDist);
    } else {
      camera.position.copy(fcPos);
    }
    _curLook.set(
      THREE.MathUtils.lerp(fcLook.x, px, 0.55),
      THREE.MathUtils.lerp(fcLook.y, py + 1.06, 0.50),
      THREE.MathUtils.lerp(fcLook.z, pz, 0.55)
    );
    camera.lookAt(_curLook);
  } else if (mode === 'FOLLOW') {
    const baseFov = (state.zone === 'EXTERIOR' ? 58 : (isAnyStairZone(state.zone) ? 60 : 54)) + (isPortrait ? 5 : 0);
    camera.fov = baseFov + state.runFovBoost;
    camera.updateProjectionMatrix();
    const maxZoneDist = isAnyStairZone(state.zone) ? 1.65 : (state.zone === 'CORRIDOR_7F' ? 2.15 : (state.zone === 'EXTERIOR' ? Math.max(state.camDist, 3.25) : Math.min(state.camDist, 2.85)));
    const desiredDist = maxZoneDist + state.runBlend * 0.25;
    const pitchClamped = isAnyStairZone(state.zone)
      ? THREE.MathUtils.clamp(state.camOrbitPitch, 0.06, 0.42)
      : state.camOrbitPitch;
    const ox = Math.sin(state.camOrbitYaw) * Math.cos(pitchClamped) * desiredDist;
    const oy = Math.sin(pitchClamped) * desiredDist;
    const oz = Math.cos(state.camOrbitYaw) * Math.cos(pitchClamped) * desiredDist;

    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.04 * state.runBlend;
    _camPivot.set(px, py + 1.28, pz);
    _camGoalPos.set(px + ox, py + 1.28 + oy + runBobY, pz + oz);
    clampCameraInsideInterior(_camGoalPos, py, state.zone);

    // Multi-ray sphere collision against ALL COL_* + stairwell slabs + poles: snap IN fast on hit, ease OUT smoothly!
    const safeDist = resolveCameraCollision(_camPivot, _camGoalPos);
    const lerpRate = safeDist < state.camActualDist ? 42.0 : 8.5;
    state.camActualDist = THREE.MathUtils.lerp(state.camActualDist, safeDist, 1 - Math.exp(-dt * lerpRate));
    _camRayDir.subVectors(_camGoalPos, _camPivot);
    if (_camRayDir.lengthSq() > 1e-6) {
      _camRayDir.normalize();
      _camGoalPos.copy(_camPivot).addScaledVector(_camRayDir, state.camActualDist);
    }
    clampCameraInsideInterior(_camGoalPos, py, state.zone);

    const skyTilt = state.zone === 'EXTERIOR' ? Math.max(0, -state.camOrbitPitch) * 14.0 : 0.0;
    const lookFwdX = -Math.sin(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 3.2 : 0.85);
    const lookFwdZ = -Math.cos(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 3.2 : 0.85);
    // Lower look target slightly so full body & feet stay cleanly framed above bottom HUD bar!
    const lookY = state.zone === 'EXTERIOR' ? (py + 1.00 + skyTilt) : (py + 1.06);
    _camGoalLook.set(px + lookFwdX, lookY, pz + lookFwdZ);

    // Snap rapidly when constrained by walls so zero wall-clipping frames occur!
    const posRate = safeDist < desiredDist - 0.05 ? 48.0 : 16.0;
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * posRate));
    clampCameraInsideInterior(camera.position, py, state.zone);
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 14));
    camera.lookAt(_curLook);

    setCharacterCameraFade(camera.position.distanceTo(_camPivot));
  } else if (mode === 'SHOULDER') {
    camera.fov = (isPortrait ? 58 : 54) + state.runFovBoost;
    camera.updateProjectionMatrix();
    const shYaw = state.camOrbitYaw + Math.PI;
    const fwdX = Math.sin(shYaw);
    const fwdZ = Math.cos(shYaw);
    const rightX = Math.cos(shYaw);
    const rightZ = -Math.sin(shYaw);
    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.04 * state.runBlend;
    const rightOff = isPortrait ? 0.16 : 0.28;
    const baseBack = isAnyStairZone(state.zone) ? 1.05 : (state.zone === 'EXTERIOR' ? 1.56 : 1.24);
    const backDist = baseBack + state.runBlend * 0.18;
    _camPivot.set(px, py + 1.32, pz);
    _camGoalPos.set(
      px - fwdX * backDist + rightX * rightOff,
      py + 1.36 + runBobY,
      pz - fwdZ * backDist + rightZ * rightOff
    );
    clampCameraInsideInterior(_camGoalPos, py, state.zone);
    const safeDist = resolveCameraCollision(_camPivot, _camGoalPos);
    _camRayDir.subVectors(_camGoalPos, _camPivot);
    if (_camRayDir.lengthSq() > 1e-6) {
      _camRayDir.normalize();
      _camGoalPos.copy(_camPivot).addScaledVector(_camRayDir, safeDist);
    }
    clampCameraInsideInterior(_camGoalPos, py, state.zone);
    _camGoalLook.set(px + fwdX * 5.0 + rightX * (rightOff * 0.35), py + 1.08 - state.camOrbitPitch * 2.5, pz + fwdZ * 5.0 + rightZ * (rightOff * 0.35));
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 24));
    clampCameraInsideInterior(camera.position, py, state.zone);
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 14));
    camera.lookAt(_curLook);
    setCharacterCameraFade(camera.position.distanceTo(_camPivot));
  } else if (mode === 'FIRST PERSON') {
    if (charModel) charModel.visible = false;
    camera.fov = (isPortrait ? 66 : 62) + state.runFovBoost;
    camera.updateProjectionMatrix();
    const fpYaw = state.camOrbitYaw + Math.PI;
    const fwdX = Math.sin(fpYaw);
    const fwdZ = Math.cos(fpYaw);
    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.05 * state.runBlend;
    const eyeY = py + 1.54 + runBobY;
    _camPivot.set(px, eyeY, pz);
    // Keep 0.32m safety clearance from forward & side walls so camera NEVER clips into wall faces!
    _camGoalPos.set(px + fwdX * 0.42, eyeY, pz + fwdZ * 0.42);
    const fwdClear = resolveCameraCollision(_camPivot, _camGoalPos);
    const pullBack = fwdClear < 0.42 ? Math.min(0.24, 0.42 - fwdClear) : 0.0;
    camera.position.set(px - fwdX * pullBack, eyeY, pz - fwdZ * pullBack);
    clampCameraInsideInterior(camera.position, py, state.zone);
    // Extra 0.22m interior wall safety margin in Room/Corridor/Stairwell/Lobby
    if (state.zone === 'CORRIDOR_7F') {
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, 0.84, 2.22);
    } else if (state.zone === 'STAIRWELL') {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, 0.14, 3.76);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, 2.66, 5.32);
    } else if (state.zone === 'ROOM_704') {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -2.52, 2.52);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -7.45, -0.30);
    } else if (state.zone === 'LOBBY_1F') {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.45, 3.68);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -7.75, 2.25);
    }
    const lookPitch = THREE.MathUtils.clamp(state.camOrbitPitch, -0.58, 0.58);
    camera.lookAt(
      camera.position.x + fwdX * 8.0,
      eyeY - Math.sin(lookPitch) * 7.2,
      camera.position.z + fwdZ * 8.0
    );
  }

  updateCeilingLampOcclusion();
}

// ============================================================================
// MAIN LOOP
// ============================================================================
const clock = new THREE.Clock();
const _camDirTmp = new THREE.Vector3();
const _toTargetTmp = new THREE.Vector3();
const _projTmp = new THREE.Vector3();
const _playerProjTmp = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.10);
  const elapsed = performance.now() * 0.001;
  postMat.uniforms.uTime.value += dt;

  // Fast crisp typewriter reveal (full text shown in < 0.5s; tap/E reveals instantly)
  if (state.dialogueOpen && state.typewriterIdx < state.typewriterFull.length) {
    state.typewriterTimer += dt;
    while (state.typewriterTimer >= 0.007 && state.typewriterIdx < state.typewriterFull.length) {
      state.typewriterTimer -= 0.007;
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

  // Unlimited-stamina movement + Continuous 7F<->1F Stairwell + Watertight Exterior Boundaries!
  if (state.portalCooldown > 0) {
    state.portalCooldown = Math.max(0, state.portalCooldown - dt);
  }
  let moveNorm = 0;
  let isSprinting = false;
  if (state.started && !state.portraitBlocked && !state.menuOpen && !state.mapOpen && state.mode === 'play' && !state.dialogueOpen) {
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

    // Unlimited Sprint — ZERO stamina depletion, ZERO TIRED slowdown!
    isSprinting = isMoving && wantsRun;
    const targetRunBlend = isSprinting ? 1.0 : 0.0;
    state.runBlend = THREE.MathUtils.lerp(state.runBlend, targetRunBlend, 1 - Math.exp(-dt * 10.0));
    state.runFovBoost = THREE.MathUtils.lerp(state.runFovBoost, isSprinting ? 5.5 : 0.0, 1 - Math.exp(-dt * 6.0));

    // Align character yaw with view in FIRST PERSON & SHOULDER modes!
    if (camMode === 'FIRST PERSON' || (camMode === 'SHOULDER' && !isMoving)) {
      state.yaw = state.camOrbitYaw + Math.PI;
      playerRoot.rotation.y = state.yaw;
    }

    if (isMoving) {
      const analogMag = Math.min(1.0, rawMag);
      inX /= rawMag;
      inZ /= rawMag;

      let refYaw;
      if (camMode === 'FIRST PERSON' || camMode === 'SHOULDER') {
        refYaw = state.camOrbitYaw + Math.PI;
      } else {
        camera.getWorldDirection(_camDirTmp);
        _camDirTmp.y = 0;
        if (_camDirTmp.lengthSq() < 1e-4) _camDirTmp.set(0, 0, -1);
        _camDirTmp.normalize();
        refYaw = Math.atan2(_camDirTmp.x, _camDirTmp.z);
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

      // Calibrated for ~1 minute continuous dash from Start (704) -> Tram #127 (8.2 m/s outdoor, 5.6 m/s indoor)!
      const walkSpeed = state.zone === 'EXTERIOR' ? 5.20 : 3.50;
      const runSpeed  = state.zone === 'EXTERIOR' ? 8.20 : 5.60;
      const speed = THREE.MathUtils.lerp(walkSpeed, runSpeed, state.runBlend) * analogMag;
      const ox = playerRoot.position.x;
      const oy = playerRoot.position.y;
      const oz = playerRoot.position.z;
      const nx = ox + mdx * speed * dt;
      const nz = oz + mdz * speed * dt;

      // Continuous multi-floor & watertight exterior step solver with smooth zero-stick wall-sliding!
      let solved = solvePositionHeight(nx, nz, oy);
      if (solved.ok) {
        playerRoot.position.x = nx;
        playerRoot.position.z = nz;
      } else {
        const slideX = solvePositionHeight(nx, oz, oy);
        const slideZ = solvePositionHeight(ox, nz, oy);
        if (slideX.ok && (!slideZ.ok || Math.abs(mdx) >= Math.abs(mdz))) {
          // Boost shallow-angle tangential slide so player glides cleanly along stairwell/corridor walls!
          const sxSign = mdx >= 0 ? 1 : -1;
          const sxBoost = ox + sxSign * Math.max(Math.abs(nx - ox), speed * dt * 0.72);
          const slideXBoost = solvePositionHeight(sxBoost, oz, oy);
          solved = slideXBoost.ok ? slideXBoost : slideX;
          playerRoot.position.x = slideXBoost.ok ? sxBoost : nx;
        } else if (slideZ.ok) {
          const szSign = mdz >= 0 ? 1 : -1;
          const szBoost = oz + szSign * Math.max(Math.abs(nz - oz), speed * dt * 0.72);
          const slideZBoost = solvePositionHeight(ox, szBoost, oy);
          solved = slideZBoost.ok ? slideZBoost : slideZ;
          playerRoot.position.z = slideZBoost.ok ? szBoost : nz;
        } else {
          // Corner fallback: try half-step nudge along each axis
          const hX = ox + mdx * speed * dt * 0.45;
          const hZ = oz + mdz * speed * dt * 0.45;
          const sHX = solvePositionHeight(hX, oz, oy);
          const sHZ = solvePositionHeight(ox, hZ, oy);
          if (sHX.ok) {
            solved = sHX;
            playerRoot.position.x = hX;
          } else if (sHZ.ok) {
            solved = sHZ;
            playerRoot.position.z = hZ;
          }
        }
      }

      if (solved.ok) {
        // Smooth vertical step elevation along continuous stairwells & porch steps!
        const yRate = isAnyStairZone(solved.zone) ? 24.0 : 18.0;
        playerRoot.position.y = THREE.MathUtils.lerp(playerRoot.position.y, solved.y, Math.min(1, dt * yRate));
        state.floor = solved.floor;
        state.floorNum = solved.floorNum;
        if (solved.zone !== state.zone) {
          state.zone = solved.zone;
          if (isDanchi16Zone(solved.zone) || isDanchi9Zone(solved.zone)) {
            ensureDanchiInteriorsLoaded();
          }
          updateObjectiveHUD();
          saveGameState(true);
        }
      }

      if (camMode !== 'FIRST PERSON') {
        const targetYaw = Math.atan2(mdx, mdz);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        // Snappy responsive turning so character never feels stuck along walls!
        state.yaw += diff * Math.min(1, dt * 18.0);
        playerRoot.rotation.y = state.yaw;
      }
      moveNorm = analogMag;
    }

    if (hudMoveMode) {
      if (isSprinting) {
        hudMoveMode.textContent = state.autoRun ? 'RUN (AUTO)' : 'RUN';
        hudMoveMode.classList.add('sprinting');
      } else {
        hudMoveMode.textContent = state.autoRun ? 'AUTO-RUN ON' : 'WALK';
        hudMoveMode.classList.toggle('sprinting', state.autoRun);
      }
    }

    // Update live visited MAP_* tracking, location text, objective HUD & periodic auto-save
    markVisitedZone(playerRoot.position.x, playerRoot.position.z, state.floor, state.zone);
    saveGameState(false);
    if (hudLocText) {
      const locStr = getZoneDisplayName(state.zone);
      if (hudLocText.textContent !== locStr) hudLocText.textContent = locStr;
    }
    updateObjectiveHUD();

    // Strict 4-Condition Hotspot Selection: Distance + Player Facing + Camera Facing + Unobstructed Line-of-Sight!
    const pEyeY = playerRoot.position.y + 1.32;
    _losFrom.set(playerRoot.position.x, pEyeY, playerRoot.position.z);
    const faceYaw = (camMode === 'FIRST PERSON' || camMode === 'SHOULDER') ? (state.camOrbitYaw + Math.PI) : state.yaw;
    const faceX = Math.sin(faceYaw);
    const faceZ = Math.cos(faceYaw);
    const minDot = camMode === 'FIRST PERSON' ? 0.56 : 0.40;
    camera.getWorldDirection(_camDirTmp);

    let best = null;
    let bestScore = Infinity;
    let bestMarker = null;

    for (const hs of HOTSPOTS) {
      if (hs.floor !== state.floor) continue;
      if (isAnyStairZone(state.zone)) continue;

      const candidates = [{ pos: hs.pos, markerPos: hs.markerPos || hs.pos }];
      if (Array.isArray(hs.altPoints)) {
        for (const ap of hs.altPoints) candidates.push(ap);
      }

      for (const cand of candidates) {
        const dx = cand.pos.x - playerRoot.position.x;
        const dz = cand.pos.z - playerRoot.position.z;
        const d = Math.hypot(dx, dz);
        if (d >= hs.radius) continue;

        const mPos = cand.markerPos || cand.pos;
        const tdx = mPos.x - playerRoot.position.x;
        const tdz = mPos.z - playerRoot.position.z;
        const tdLen = Math.hypot(tdx, tdz);
        let dot = 1.0;
        if (tdLen > 0.35) {
          dot = (tdx / tdLen) * faceX + (tdz / tdLen) * faceZ;
          if (dot < minDot) continue;
        }

        // Must be strictly inside active camera viewport (never triggers for objects off-screen!)
        _toTargetTmp.subVectors(mPos, camera.position).normalize();
        if (_camDirTmp.dot(_toTargetTmp) < 0.35) continue;
        _projTmp.copy(mPos).project(camera);
        if (_projTmp.z < -1.0 || _projTmp.z > 1.0 || Math.abs(_projTmp.x) > 0.86 || Math.abs(_projTmp.y) > 0.86) continue;

        // Unobstructed LOS from both player eye AND active camera to object!
        if (!hasLineOfSight(_losFrom, mPos)) continue;
        if (!hasLineOfSight(camera.position, mPos)) continue;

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
      const camToMarker = camera.position.distanceTo(bestMarker);
      _projTmp.copy(bestMarker).project(camera);
      _playerProjTmp.set(playerRoot.position.x, playerRoot.position.y + 1.32, playerRoot.position.z).project(camera);
      const overlapsShoulder = camMode !== 'FIRST PERSON' && Math.hypot(_projTmp.x - _playerProjTmp.x, _projTmp.y - _playerProjTmp.y) < 0.14;
      if (camToMarker >= 0.48 && !overlapsShoulder) {
        targetMarkerGroup.visible = true;
        targetMarkerGroup.position.set(
          bestMarker.x,
          bestMarker.y + 0.14 + Math.sin(elapsed * 3.6) * 0.035,
          bestMarker.z
        );
        // Constant apparent size so marker NEVER blows up huge at close range or screen edges!
        const distScale = THREE.MathUtils.clamp(camToMarker * 0.24, 0.20, 0.90);
        targetMarkerGroup.scale.setScalar(distScale);
        markerDiamond.rotation.y = elapsed * 2.1;
        markerDiamond.rotation.x = Math.sin(elapsed * 1.4) * 0.35;
        markerRing.quaternion.copy(camera.quaternion);
        const pulse = 0.92 + 0.10 * Math.sin(elapsed * 4.2);
        markerRing.scale.setScalar(pulse);
      } else {
        targetMarkerGroup.visible = false;
      }

      interactLabel.textContent = best.label;
      interactPrompt.classList.remove('hidden');
      if (btnTouchAct) {
        btnTouchAct.textContent = '調べる';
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

  // Subtle PS2 hallway & 7-story stairwell tungsten flicker + guaranteed minimum ambient floor (never pitch-black!)
  const flicker = 0.92 + 0.08 * Math.sin(elapsed * 21.0) * Math.sin(elapsed * 6.8);
  const softDrop = Math.sin(elapsed * 2.1) > 0.975 ? 0.72 : 1.0;
  for (let i = 0; i < corrLights.length; i++) {
    const cl = corrLights[i];
    const mod = i === 4 ? flicker * softDrop : (i % 2 === 0 ? flicker : (0.95 + 0.05 * Math.sin(elapsed * 10.5 + i)));
    cl.light.intensity = cl.base * mod;
  }
  for (let i = 0; i < stairLights.length; i++) {
    stairLights[i].intensity = 3.8 * (0.95 + 0.05 * Math.sin(elapsed * 8.5 + i * 1.3));
  }
  lobbyLightS.intensity  = 4.6 * (0.96 + 0.04 * Math.sin(elapsed * 12.0));
  lobbyLightN.intensity  = 4.6 * (0.96 + 0.04 * Math.sin(elapsed * 13.5));

  // Toggle & gently flicker 16F & 9F interior fluorescent/window lights only when player is nearby/inside (keeps FPS maxed!)
  const near16F = isDanchi16Zone(state.zone) || (playerRoot.position.z < -128.0 && playerRoot.position.x < 12.0);
  const near9F  = isDanchi9Zone(state.zone)  || (playerRoot.position.z < -135.0 && playerRoot.position.x > -8.0 && playerRoot.position.x < 92.0);
  for (let i = 0; i < danchiInteriorLights.length; i++) {
    const dl = danchiInteriorLights[i];
    const on = dl.bldg === 16 ? near16F : near9F;
    dl.light.visible = on;
    if (on) {
      dl.light.intensity = dl.base * (dl.flick ? (flicker * softDrop) : (0.97 + 0.03 * Math.sin(elapsed * 6.0 + i)));
    }
  }
  danchiPorch16.intensity = 6.5 * (0.96 + 0.04 * Math.sin(elapsed * 9.2));
  danchiPorch9.intensity  = 6.5 * (0.96 + 0.04 * Math.sin(elapsed * 8.4));

  const targetAmb = state.zone === 'EXTERIOR' ? 0.46 : (isAnyStairZone(state.zone) ? 0.58 : (state.zone === 'CORRIDOR_7F' || isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone) ? 0.56 : 0.52));
  ambientFloor.intensity = THREE.MathUtils.lerp(ambientFloor.intensity, targetAmb, Math.min(1, dt * 4));

  // Unified Pripyat overcast olive-gray sky & fog across Courtyard, East Road, North Loop & Tram #127!
  scene.fog.color.copy(_fogDayCol);
  if (scene.background !== skyTex) scene.background = skyTex;
  tramRearGlow.intensity = 11.5 * (0.96 + 0.04 * Math.sin(elapsed * 8.5));

  const flashHemiBoost = state.flashlightOn ? 0.08 : 0.0;
  const targetHemi = (state.zone === 'EXTERIOR' ? 0.90 : (state.zone === 'CORRIDOR_7F' ? 0.95 : 1.00)) + flashHemiBoost;
  hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, targetHemi, Math.min(1, dt * 4));

  // Keep directional shadow frustum centered near player outdoors!
  if (state.zone === 'EXTERIOR') {
    dirKey.position.set(playerRoot.position.x + 10, GROUND_Y + 26, playerRoot.position.z - 16);
    dirKey.target.position.set(playerRoot.position.x, GROUND_Y, playerRoot.position.z);
  } else if (state.floor === '7F') {
    dirKey.position.set(1.5, 12.0, -24.0);
    dirKey.target.position.set(-0.2, 0.0, -3.5);
  }

  // Gentle anti-whiteout flashlight beam & soft spill — dynamically attenuated near walls so nose-to-wall NEVER blows out!
  const py = playerRoot.position.y;
  if (state.flashlightOn) {
    const camModeNow = CAM_MODES[state.camModeIdx];
    const beamYaw = (camModeNow === 'FIRST PERSON' || camModeNow === 'SHOULDER') ? (state.camOrbitYaw + Math.PI) : state.yaw;
    const fx = Math.sin(beamYaw);
    const fz = Math.cos(beamYaw);
    const rx = Math.cos(beamYaw);
    const rz = -Math.sin(beamYaw);
    const fwdOff = camModeNow === 'FIRST PERSON' ? 0.14 : 0.40;
    const sideOff = camModeNow === 'FIRST PERSON' ? 0.14 : 0.0;
    _camPivot.set(playerRoot.position.x, py + 1.32, playerRoot.position.z);
    _camGoalPos.set(playerRoot.position.x + fx * 2.4, py + 1.24, playerRoot.position.z + fz * 2.4);
    const wallDist = resolveCameraCollision(_camPivot, _camGoalPos);
    const wallAtten = THREE.MathUtils.clamp((wallDist - 0.18) / 1.9, 0.24, 1.0);
    flashlight.intensity = (4.8 + Math.sin(elapsed * 22.0) * 0.10) * wallAtten;
    flashFill.intensity = 0.78 * wallAtten;
    flashlight.position.set(playerRoot.position.x + fx * fwdOff + rx * sideOff, py + 1.32, playerRoot.position.z + fz * fwdOff + rz * sideOff);
    flashTarget.position.set(playerRoot.position.x + fx * 10.0, py + 1.18 - state.camOrbitPitch * 2.4, playerRoot.position.z + fz * 10.0);
    flashFill.position.set(playerRoot.position.x + fx * 0.55, py + 1.44, playerRoot.position.z + fz * 0.55);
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
  } else if (state.zone === 'CORRIDOR_7F' || state.zone === 'LOBBY_1F' || isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone)) {
    const isWindowRoom = state.zone.includes('_R');
    windLvl = isWindowRoom ? 0.42 : 0.14;
    radLvl = isDanchi16Zone(state.zone) ? 0.85 : (isDanchi9Zone(state.zone) ? 0.65 : 0.18);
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
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.render(scene, camera);
  }
}

animate();
