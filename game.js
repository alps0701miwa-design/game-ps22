import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PripyatAudio } from './audio.js?v=20261226a';
import {
  createTramAndSanatoriumSystem,
  solveSanatoriumPosition,
  getSanatoriumExteriorY,
  getSanatoriumRoadZ,
  isSanatoriumZone,
  isTramZone,
  SAN_CX,
  SAN_CZ,
  SAN_BASE_Y,
  ST1_Z,
  STF_Z,
  ST2_Z,
  SAN_FLOOR_Y,
  SAN_FLOOR_ORDER,
  SAN_FLOOR_LABELS,
  SAN_CORE_R,
  SAN_LOBBY_R,
  SAN_N_BAYS,
  ROUTE_KM,
  LEG_KM,
  TRAM_STOPS,
} from './tram_sanatorium.js?v=20270102v3';
import {
  createFactory3System,
  solveFactory3Position,
  getFactory3ExteriorY,
  clampCameraInsideFactory3,
  isFactory3Zone,
  isFactory3IndoorZone,
  isFactory3StairZone,
  FAC_ST_Z,
  FAC_H3,
  FAC_H1,
  FAC_TWR,
  FAC_SILO_TOP_Y,
} from './factory3.js?v=20270102v3';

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
const hudAdminBadge  = document.getElementById('hud-admin-badge');
const hudAdminSpeed  = document.getElementById('hud-admin-speed');
const hudObjectiveText = document.getElementById('hud-objective-text');
const hudCam         = document.getElementById('hud-cam');
const hudPs2         = document.getElementById('hud-ps2');
const hudLight       = document.getElementById('hud-light');
const hudMoveMode    = document.getElementById('hud-move-mode');
const hudQuality     = document.getElementById('hud-quality');
const qualBtnLow     = document.getElementById('qual-btn-low');
const qualBtnMed     = document.getElementById('qual-btn-med');
const qualBtnHigh    = document.getElementById('qual-btn-high');
const ps2BtnOn       = document.getElementById('ps2-btn-on');
const ps2BtnOff      = document.getElementById('ps2-btn-off');
const btnTouchQual   = document.getElementById('btn-touch-qual');
const btnTouchSens   = document.getElementById('btn-touch-sens');
const sensBtns       = Array.from(document.querySelectorAll('#title-screen .qual-btn[data-sens]'));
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
const btnToggleKeys  = document.getElementById('btn-toggle-keys');
const hudBottomExtra = document.getElementById('hud-bottom-extra');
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
const mapTabFac      = document.getElementById('map-tab-fac');
const mapTabSan      = document.getElementById('map-tab-san');
const mapCloseBtn    = document.getElementById('map-close-btn');
const mapRecordBanner= document.getElementById('map-record-banner');
const floorMapCanvas = document.getElementById('floor-map-canvas');
const tramRideBanner = document.getElementById('tram-ride-banner');
const tramRideRoute  = document.getElementById('tram-ride-route');
const tramRideStatus = document.getElementById('tram-ride-status');
const tramRideDest   = document.getElementById('tram-ride-dest');
const tramRideBar    = document.getElementById('tram-ride-bar');
const tramRideActions= document.getElementById('tram-ride-actions');
const tramBtnContinue= document.getElementById('tram-btn-continue');
const tramBtnFlip    = document.getElementById('tram-btn-flip');
const elevatorPanel  = document.getElementById('elevator-panel');
const elevNameEl     = document.getElementById('elev-name');
const elevFloorLed   = document.getElementById('elev-floor-led');
const elevStatusEl   = document.getElementById('elev-status');
const elevBtn1f      = document.getElementById('elev-btn-1f');
const elevBtn2f      = document.getElementById('elev-btn-2f');
const elevBtn3f      = document.getElementById('elev-btn-3f');
const elevBtn4f      = document.getElementById('elev-btn-4f');
const elevBtn5f      = document.getElementById('elev-btn-5f');
const elevBtnRf      = document.getElementById('elev-btn-rf');
const rotateOverlay  = document.getElementById('rotate-overlay');
const btnLockLandscape = document.getElementById('btn-lock-landscape');
const rotateStatus   = document.getElementById('rotate-status');
const gamepadToast   = document.getElementById('gamepad-toast');
const teleportModal  = document.getElementById('teleport-modal');
const teleportListEl = document.getElementById('teleport-list');
const teleportCloseBtn = document.getElementById('teleport-close-btn');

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
// QUALITY PRESETS (LOW / MED / HIGH) + SAFE PS2 POST-PROCESSING PIPELINE
// ============================================================================
const QUALITY_STORAGE_KEY = 'game_1986_quality_v1';
const QUALITY_PRESETS = {
  low:  { id: 'low',  label: '低', maxH: 540,  maxDpr: 1.0,  ps2W: 426, ps2H: 240, shadows: false, shadowRes: 256,  shadowHalf: 9,  snowCount: 0,   fogScale: 0.80, lodMax: 175 },
  med:  { id: 'med',  label: '中', maxH: 720,  maxDpr: 1.0,  ps2W: 512, ps2H: 288, shadows: true,  shadowRes: 512,  shadowHalf: 11, snowCount: 220, fogScale: 1.05, lodMax: 245 },
  high: { id: 'high', label: '高', maxH: 1080, maxDpr: 1.25, ps2W: 512, ps2H: 288, shadows: true,  shadowRes: 1024, shadowHalf: 16, snowCount: 440, fogScale: 1.20, lodMax: 290 },
};
const _isCoarseBoot = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || (window.innerWidth <= 920);
let currentQuality = (() => {
  try {
    const q = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (q && QUALITY_PRESETS[q]) return q;
  } catch {}
  return _isCoarseBoot ? 'low' : 'med';
})();

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

let PS2_W = QUALITY_PRESETS[currentQuality].ps2W;
let PS2_H = QUALITY_PRESETS[currentQuality].ps2H;
const ps2Target = new THREE.WebGLRenderTarget(PS2_W, PS2_H, {
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  format: THREE.RGBAFormat,
  depthBuffer: true,
});

function getCappedRenderSize() {
  const qp = QUALITY_PRESETS[currentQuality];
  const vw = Math.max(320, window.innerWidth);
  const vh = Math.max(200, window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, qp.maxDpr);
  let rw = Math.round(vw * dpr);
  let rh = Math.round(vh * dpr);
  // Strict resolution cap so PS2 Filter OFF NEVER stalls on 4K/HiDPI or low-end devices!
  if (rh > qp.maxH) {
    const s = qp.maxH / rh;
    rw = Math.max(320, Math.round(rw * s));
    rh = qp.maxH;
  }
  return { rw, rh };
}

function applyRenderResolution() {
  const { rw, rh } = getCappedRenderSize();
  renderer.setPixelRatio(1);
  renderer.setSize(rw, rh, false);
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
}
applyRenderResolution();

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: ps2Target.texture },
    uRes:     { value: new THREE.Vector2(PS2_W, PS2_H) },
    uTime:    { value: 0 },
    uIndoor:  { value: 0.0 },
    uFlashOn: { value: 0.0 },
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
    uniform float uIndoor;
    uniform float uFlashOn;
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

    vec3 acesFilm(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    vec3 sampleSrgb(vec2 p) {
      vec3 lin = texture2D(tDiffuse, p).rgb * 1.02;
      vec3 tm = acesFilm(max(lin, vec3(0.0)));
      return pow(tm, vec3(1.0 / 2.2));
    }

    void main() {
      vec2 tx = 1.0 / uRes;
      vec2 uv = clamp(vUv, tx * 0.5, 1.0 - tx * 0.5);

      // 1) Coarse PS2 soft-focus optical blur (Fatal Frame 480i composite softness, zero harsh chromatic aberration)
      vec3 c0 = sampleSrgb(uv);
      vec3 cL = sampleSrgb(uv + vec2(-tx.x,  0.0) * 0.90);
      vec3 cR = sampleSrgb(uv + vec2( tx.x,  0.0) * 0.90);
      vec3 cU = sampleSrgb(uv + vec2( 0.0,  tx.y) * 0.90);
      vec3 cD = sampleSrgb(uv + vec2( 0.0, -tx.y) * 0.90);
      vec3 col = c0 * 0.52 + (cL + cR + cU + cD) * 0.12;

      // 2) Dual-ring soft highlight halation / bleed (bright lamps, windows, snow & flashlight softly glow into darkness)
      vec3 bloom = vec3(0.0);
      vec2 b1 = tx * 2.4;
      vec2 b2 = tx * 5.0;
      for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.78539816;
        vec2 dir = vec2(cos(ang), sin(ang));
        vec3 s1 = sampleSrgb(clamp(uv + dir * b1, tx, 1.0 - tx));
        vec3 s2 = sampleSrgb(clamp(uv + dir * b2, tx, 1.0 - tx));
        float l1 = dot(s1, vec3(0.299, 0.587, 0.114));
        float l2 = dot(s2, vec3(0.299, 0.587, 0.114));
        bloom += s1 * smoothstep(0.54, 0.96, l1) * 0.62;
        bloom += s2 * smoothstep(0.50, 0.94, l2) * 0.38;
      }
      bloom /= 8.0;
      col += bloom * mix(0.28, 0.38, uIndoor);

      // 3) Fatal Frame (零) color grade:
      //    Heavy desaturation into cold blue-grey / green-grey; warm interior lights shifted to brownish-amber contrast
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      float warmth = smoothstep(0.035, 0.24, (col.r - col.b) + max(0.0, col.g - col.b) * 0.30);
      float satKeep = mix(0.25, 0.50, warmth);
      col = mix(vec3(lum), col, satKeep);

      vec3 coldTint = mix(vec3(0.86, 0.94, 0.93), vec3(0.85, 0.92, 0.96), smoothstep(0.15, 0.72, lum));
      vec3 warmAmber = vec3(1.13, 0.88, 0.60);
      vec3 gradeTint = mix(coldTint, warmAmber, warmth * mix(0.68, 0.95, uIndoor));
      col *= gradeTint;

      // 4) Low-contrast horror tone curve + slight shadow crush (keeps dark stairwell steps, doors & feet clearly legible!)
      //    First lower contrast gently toward a dim hazy grey, then apply dark moody exposure + subtle shadow toe crush
      col = mix(vec3(0.24, 0.27, 0.26), col, 0.82);
      col *= mix(0.76, 0.82, uIndoor);
      float lPost = dot(col, vec3(0.299, 0.587, 0.114));
      float toe = mix(0.72, 1.0, smoothstep(0.04, 0.26, lPost));
      col *= toe;
      // Soft highlight rolloff so center flashlight/snow/lamps never clip harshly to flat white
      col = col / (col * 0.24 + 0.88);

      // 5) Strong Fatal Frame radial vignette darkening corners & outer edges, pulling brightness toward center
      //    Centered slightly toward lower-middle (0.5, 0.54) so character & feet stay clearly visible; widens when flashlight ON
      vec2 vn = (vUv - vec2(0.50, 0.54)) * vec2(1.16, 1.06);
      vn *= mix(1.0, 0.82, uFlashOn);
      float r2 = dot(vn, vn);
      float vigMin = mix(0.20, 0.28, uIndoor);
      float vig = clamp(1.08 - 0.62 * pow(clamp(r2, 0.0, 2.2), 0.94), vigMin, 1.08);
      col *= vig;

      // 6) Restrained fine analog film/video noise (subtle grain, slightly richer in darks/midtones)
      vec2 grainCoord = floor(vUv * uRes * 1.15);
      float g1 = hash12(grainCoord + vec2(fract(uTime * 29.3) * 113.0, fract(uTime * 17.7) * 71.0));
      float g2 = hash12(grainCoord * 0.5 + vec2(fract(uTime * 41.1) * 89.0, fract(uTime * 23.9) * 53.0));
      float grain = ((g1 * 0.68 + g2 * 0.32) - 0.5) * 0.052 * (1.12 - clamp(lPost, 0.0, 1.0) * 0.52);
      col = clamp(col + vec3(grain), 0.0, 1.0);

      // 7) Very faint 480i interlaced scanline weave + PS2 ordered 4x4 Bayer dithering
      vec2 pix = floor(vUv * uRes);
      float scan = mix(0.972, 1.0, step(0.5, mod(pix.y, 2.0)));
      col *= scan;

      float levels = 40.0;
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
const FOG_HEX = 0x7e8884;
scene.fog = new THREE.Fog(FOG_HEX, 38, 285);

function createOvercastSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.00, '#5a635e');
  grad.addColorStop(0.32, '#828d87');
  grad.addColorStop(0.47, '#8e9993');
  grad.addColorStop(0.54, '#86918b'); // Exact FOG_HEX match at horizon so distant hills melt invisibly into mist!
  grad.addColorStop(0.66, '#86918b');
  grad.addColorStop(1.00, '#626c66');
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
const skyEnvTex = pmrem.fromEquirectangular(skyTex).texture;
// Only enable heavy per-pixel PMREM IBL cubemap sampling on HIGH quality (massive 3x-4x speedup on mobile/integrated GPUs!)
scene.environment = currentQuality === 'high' ? skyEnvTex : null;
scene.environmentIntensity = 0.68;

// Camera (near = 0.12 prevents Z-fighting & inside-surface peeking; far = 900 covers full Tram Avenue)
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.12, 1150);
camera.position.set(-0.28, 1.12, -1.95);
camera.lookAt(-0.18, 0.72, -8.0);

// ============================================================================
// UNIFIED LIGHTWEIGHT LIGHTING (5 FIXED LIGHTS TOTAL -> ZERO SHADER RECOMPILES!)
// Replaces 50+ scattered PointLights with a fixed 3-light local pool that smoothly
// tracks the player's current room, stairwell, corridor, tram, or sanatorium floor!
// ============================================================================
const ambientFloor = new THREE.AmbientLight(0x98aba1, 0.72);
scene.add(ambientFloor);

const hemi = new THREE.HemisphereLight(0xb2c5bc, 0x3f4a43, 1.02);
scene.add(hemi);

const dirKey = new THREE.DirectionalLight(0xdcebe3, 1.32);
dirKey.position.set(1.5, 12.0, -24.0);
dirKey.target.position.set(-0.2, 0.0, -3.5);
dirKey.castShadow = QUALITY_PRESETS[currentQuality].shadows;
dirKey.shadow.mapSize.set(QUALITY_PRESETS[currentQuality].shadowRes, QUALITY_PRESETS[currentQuality].shadowRes);
dirKey.shadow.camera.near = 2;
dirKey.shadow.camera.far = 52;
const _shH = QUALITY_PRESETS[currentQuality].shadowHalf;
dirKey.shadow.camera.left = -_shH;
dirKey.shadow.camera.right = _shH;
dirKey.shadow.camera.top = _shH;
dirKey.shadow.camera.bottom = -_shH;
dirKey.shadow.bias = -0.0005;
dirKey.shadow.normalBias = 0.016;
dirKey.shadow.radius = 2.4;
scene.add(dirKey);
scene.add(dirKey.target);

// Fixed 3-Light Reusable Local Pool (NEVER toggled visible=false -> ZERO mid-game WebGL shader stalls!)
const localPool = [
  new THREE.PointLight(0xdce6df, 2.2, 13.0, 1.45),
  new THREE.PointLight(0xffe4b6, 1.8, 13.5, 1.45),
  new THREE.PointLight(0xffe0ac, 1.4, 13.5, 1.45),
];
localPool[0].position.set(-0.35, 1.95, -6.5);
localPool[1].position.set(0.0, 2.15, -2.2);
localPool[2].position.set(0.0, 2.34, 1.52);
for (const lt of localPool) scene.add(lt);

// Local light anchor presets (pure data, zero GPU cost until assigned to one of the 3 pool slots!)
const TRAM_X = 320.00;
const TRAM_Z = -63.40;
const _fogDayCol         = new THREE.Color(FOG_HEX);
const _fogZeroIndoorCol  = new THREE.Color(0x212727);
const _fogZeroHallCol    = new THREE.Color(0x2b3332);
const _fogZeroOutdoorCol = new THREE.Color(0x636c6b);

// Survival-Horror Flashlight (F key toggles!) — wide, long-reach soft-bleeding beam without blown-out white center!
const flashlight = new THREE.SpotLight(0xf3dab6, 0.0, 76.0, Math.PI / 1.82, 0.96, 0.72);
flashlight.castShadow = false;
const flashTarget = new THREE.Object3D();
scene.add(flashlight);
scene.add(flashTarget);
flashlight.target = flashTarget;
// Secondary wide soft bounce spill so flashlight bleeds smoothly into surrounding darkness without blowing out the center
const flashSpill = new THREE.PointLight(0xecd0a4, 0.0, 26.0, 1.25);
flashSpill.castShadow = false;
scene.add(flashSpill);

// Lightweight Frustum-Local Winter Snow Particles (quality-scaled, ONLY drawn outdoors!)
const MAX_SNOW = 440;
const snowPosArr = new Float32Array(MAX_SNOW * 3);
const snowVelArr = new Float32Array(MAX_SNOW);
for (let i = 0; i < MAX_SNOW; i++) {
  snowPosArr[i * 3]     = (Math.random() - 0.5) * 34;
  snowPosArr[i * 3 + 1] = Math.random() * 14;
  snowPosArr[i * 3 + 2] = (Math.random() - 0.5) * 34;
  snowVelArr[i]         = 1.15 + Math.random() * 1.15;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPosArr, 3));
snowGeo.setDrawRange(0, QUALITY_PRESETS[currentQuality].snowCount);
function createSoftSnowflakeTexture() {
  const sz = 64;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const g = c.getContext('2d');
  const cx = sz * 0.5;
  // Crisp compact winter snowflake core (NO huge blurry bokeh halo!)
  const grad = g.createRadialGradient(cx, cx, 0, cx, cx, cx * 0.72);
  grad.addColorStop(0.00, 'rgba(240, 246, 244, 0.94)');
  grad.addColorStop(0.35, 'rgba(228, 236, 234, 0.72)');
  grad.addColorStop(0.68, 'rgba(216, 226, 224, 0.16)');
  grad.addColorStop(1.00, 'rgba(216, 226, 224, 0.00)');
  g.fillStyle = grad;
  g.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}
const snowSpriteTex = createSoftSnowflakeTexture();
const snowMat = new THREE.PointsMaterial({
  color: 0xd8e0de,
  map: snowSpriteTex,
  size: 0.085,
  transparent: true,
  opacity: 0.62,
  alphaTest: 0.02,
  depthWrite: false,
});
snowMat.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying float vSnowCamDist;\nvoid main() {')
    .replace(
      'if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );',
      'vSnowCamDist = - mvPosition.z;\n\t\tfloat snMin = clamp( scale * 0.0026, 1.0, 1.6 );\n\t\tfloat snMax = clamp( scale * 0.0060, 1.8, 3.2 );\n\t\tif ( isPerspective ) gl_PointSize = clamp( gl_PointSize * ( scale / max( 3.0, vSnowCamDist ) ), snMin, snMax );'
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'varying float vSnowCamDist;\nvoid main() {')
    .replace(
      'vec4 diffuseColor = vec4( diffuse, opacity );',
      'vec4 diffuseColor = vec4( diffuse, opacity * smoothstep( 2.8, 5.4, vSnowCamDist ) );\n\tif ( diffuseColor.a < 0.02 ) discard;'
    );
};
snowMat.customProgramCacheKey = () => 'snow_crisp_small_v3';
const snowPoints = new THREE.Points(snowGeo, snowMat);
snowPoints.frustumCulled = false;
snowPoints.visible = false;
scene.add(snowPoints);

// Spatial indoor check so snow NEVER falls inside any building (Sanatorium 1F..5F/RF elevator corridor, Danchi, Factory 3, Tram)
function isPointInsideBuilding(x, y, z) {
  // 1) Druzhba Sanatorium indoor volumes (RF open rooftop deck r > SAN_CORE_R+0.55 remains outdoors!)
  const dxSan = x - SAN_CX;
  const dzSan = z - SAN_CZ;
  const rSanSq = dxSan * dxSan + dzSan * dzSan;
  if (rSanSq <= 58.6 * 58.6 && y >= SAN_BASE_Y - 1.2 && y <= SAN_FLOOR_Y['RF'] + 7.9) {
    // Central elevator shaft & vestibule drum (all floors 1F..RF including RF elevator hallway!)
    if (rSanSq <= (SAN_CORE_R + 0.55) * (SAN_CORE_R + 0.55)) return true;
    // 1F Grand Lobby & covered lower colonnade
    if (rSanSq <= (SAN_LOBBY_R + 0.85) * (SAN_LOBBY_R + 0.85) && y <= SAN_FLOOR_Y['1F'] + 10.5) return true;
    // 2F..5F circular disc floors (strictly below RF rooftop snow deck!)
    if (y >= SAN_FLOOR_Y['2F'] - 1.5 && y <= SAN_FLOOR_Y['RF'] - 0.15) return true;
  }
  // 2) Building 12 (Room 704, 7F corridor, stairwell, 1F lobby + entrance canopy porch)
  if (x >= -19.2 && x <= 19.2 && z >= -9.6 && z <= 10.6 && y >= GROUND_Y - 1.0 && y <= 5.5) return true;
  // 3) 16F Danchi interior
  if (x >= -28.2 && x <= -3.8 && z >= -176.2 && z <= -146.8 && y >= GROUND_Y - 1.0 && y <= 34.0) return true;
  // 4) 9F Long Danchi interior
  if (x >= -6.2 && x <= 74.2 && z >= -184.2 && z <= -155.8 && y >= GROUND_Y - 1.0 && y <= 14.0) return true;
  // 5) Factory No.3 Hall 3 & Hall 1 interiors
  if (x >= FAC_H3.x0 - 0.8 && x <= FAC_H3.x1 + 0.8 && z >= FAC_H3.z0 - 0.8 && z <= FAC_H3.z1 + 0.8 && y >= FAC_H3.y1f - 1.0 && y <= FAC_H3.y2f + 16.0) return true;
  if (x >= FAC_H1.x0 - 0.8 && x <= FAC_H1.x1 + 0.8 && z >= FAC_H1.z0 - 0.8 && z <= FAC_H1.z1 + 0.8 && y >= FAC_H1.y1f - 1.0 && y <= FAC_H1.y2f + 16.0) return true;
  // 6) Dynamic Tram #127 cabin interior
  if (typeof tramSan !== 'undefined' && tramSan && tramSan.tram) {
    const tz = tramSan.tram.z;
    if (Math.abs(x - TRAM_X) <= 1.75 && Math.abs(z - tz) <= 7.2 && y >= GROUND_Y - 0.5 && y <= GROUND_Y + 3.6) return true;
  }
  return false;
}

function syncQualityUI() {
  const qp = QUALITY_PRESETS[currentQuality];
  if (hudQuality) hudQuality.textContent = `画質: ${qp.label}`;
  if (btnTouchQual) btnTouchQual.textContent = `画質: ${qp.label}`;
  for (const [id, btn] of [['low', qualBtnLow], ['med', qualBtnMed], ['high', qualBtnHigh]]) {
    if (btn) btn.classList.toggle('active', id === currentQuality);
  }
}

function setQualityPreset(qId, persist = true) {
  if (!QUALITY_PRESETS[qId]) return;
  currentQuality = qId;
  const qp = QUALITY_PRESETS[qId];
  PS2_W = qp.ps2W;
  PS2_H = qp.ps2H;
  ps2Target.setSize(PS2_W, PS2_H);
  postMat.uniforms.uRes.value.set(PS2_W, PS2_H);
  scene.environment = qId === 'high' ? skyEnvTex : null;
  localPool[2].visible = qId !== 'low';
  dirKey.castShadow = qp.shadows;
  renderer.shadowMap.enabled = qp.shadows;
  if (qp.shadows) {
    if (dirKey.shadow.mapSize.width !== qp.shadowRes) {
      dirKey.shadow.mapSize.set(qp.shadowRes, qp.shadowRes);
      if (dirKey.shadow.map) {
        dirKey.shadow.map.dispose();
        dirKey.shadow.map = null;
      }
    }
    dirKey.shadow.camera.left = -qp.shadowHalf;
    dirKey.shadow.camera.right = qp.shadowHalf;
    dirKey.shadow.camera.top = qp.shadowHalf;
    dirKey.shadow.camera.bottom = -qp.shadowHalf;
    dirKey.shadow.camera.updateProjectionMatrix();
  }
  snowGeo.setDrawRange(0, qp.snowCount);
  applyRenderResolution();
  syncQualityUI();
  if (persist) {
    try { window.localStorage.setItem(QUALITY_STORAGE_KEY, qId); } catch {}
  }
}

function cycleQualityPreset() {
  const order = ['low', 'med', 'high'];
  const next = order[(order.indexOf(currentQuality) + 1) % order.length];
  setQualityPreset(next, true);
  showMapToast(`画質設定: ${QUALITY_PRESETS[next].label}（影:${QUALITY_PRESETS[next].shadows ? 'ON' : 'OFF'} / 粒子:${QUALITY_PRESETS[next].snowCount}）`);
}
syncQualityUI();
if (qualBtnLow)  qualBtnLow.addEventListener('click',  () => { setQualityPreset('low',  true); });
if (qualBtnMed)  qualBtnMed.addEventListener('click',  () => { setQualityPreset('med',  true); });
if (qualBtnHigh) qualBtnHigh.addEventListener('click', () => { setQualityPreset('high', true); });
if (hudQuality)  hudQuality.addEventListener('click',  (e) => { e.stopPropagation(); cycleQualityPreset(); });
if (btnTouchQual) btnTouchQual.addEventListener('click', (e) => { e.stopPropagation(); cycleQualityPreset(); });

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

function applySignWeathering(g, w, h, seed, outdoor = false) {
  let s = seed | 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  // Soft grime blotches & aged Soviet lacquer darkening
  for (let i = 0; i < 42; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = (0.04 + rnd() * 0.14) * Math.min(w, h);
    const a = 0.04 + rnd() * 0.08;
    g.fillStyle = rnd() > 0.35 ? `rgba(22, 19, 15, ${a.toFixed(3)})` : `rgba(82, 56, 36, ${(a * 0.9).toFixed(3)})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Vertical rain/damp streaks
  const streaks = outdoor ? 26 : 12;
  for (let i = 0; i < streaks; i++) {
    const x = rnd() * w;
    const y = rnd() * h * 0.35;
    const len = (0.25 + rnd() * 0.65) * h;
    const sw = 1 + rnd() * 2.5;
    const a = outdoor ? 0.07 + rnd() * 0.10 : 0.04 + rnd() * 0.06;
    g.fillStyle = `rgba(20, 18, 15, ${a.toFixed(3)})`;
    g.fillRect(x, y, sw, len);
  }
  // Edge rust & corner wear
  const edgeGrad = g.createLinearGradient(0, 0, 0, h);
  edgeGrad.addColorStop(0, outdoor ? 'rgba(195, 202, 206, 0.24)' : 'rgba(26, 22, 18, 0.20)');
  edgeGrad.addColorStop(0.14, 'rgba(0, 0, 0, 0)');
  edgeGrad.addColorStop(0.84, 'rgba(0, 0, 0, 0)');
  edgeGrad.addColorStop(1, 'rgba(54, 34, 20, 0.32)');
  g.fillStyle = edgeGrad;
  g.fillRect(0, 0, w, h);

  // Fine rust chips along border
  for (let i = 0; i < 24; i++) {
    const onTop = rnd() > 0.5;
    const x = rnd() * w;
    const y = onTop ? rnd() * 9 : h - 9 + rnd() * 9;
    g.fillStyle = `rgba(74, 42, 24, ${(0.18 + rnd() * 0.28).toFixed(3)})`;
    g.fillRect(x, y, 2 + rnd() * 8, 2 + rnd() * 5);
  }
  // Subtle frost dust on outdoor top edge
  if (outdoor) {
    for (let i = 0; i < 28; i++) {
      const x = rnd() * w;
      const y = rnd() * (h * 0.14);
      g.fillStyle = `rgba(208, 214, 218, ${(0.12 + rnd() * 0.18).toFixed(3)})`;
      g.fillRect(x, y, 3 + rnd() * 11, 1.5 + rnd() * 4);
    }
  }
}

function buildProceduralWorldSignage(data) {
  if (worldSignageBuilt) return;
  worldSignageBuilt = true;
  const group = new THREE.Group();
  group.name = 'Procedural_Signage_1986';

  // 1) 7F Apartment Corridor Unit Number Plaques (701 .. 709) mounted FLUSH in front of inner plaster walls (Russian only: КВ. 701..709)
  if (data && Array.isArray(data.unitDoors)) {
    for (const ud of data.unitDoors) {
      if (String(ud.unit) === '704') continue; // 704 uses the dedicated un-mirrored Blender plaque (КВ. 704) beside the door!
      const unitNum = Number(ud.unit) || 701;
      const tex = createTextPlateTexture(256, 128, (g, w, h) => {
        g.fillStyle = '#252e33';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#9aa39b';
        g.lineWidth = 6;
        g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#dcd6c4';
        g.font = 'bold 54px "Arial", "Segoe UI", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`КВ. ${ud.unit}`, w * 0.5, h * 0.54);
        applySignWeathering(g, w, h, unitNum * 73, false);
      });
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.84,
        metalness: 0.10,
        emissive: new THREE.Color(0x1b211e),
        emissiveIntensity: 0.22,
        side: THREE.FrontSide,
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.19), mat);
      const isNorth = ud.side === 'N';
      // Corridor inner walls are Z = 0.470 (North) and Z = 2.580 (South); mount 8mm cleanly in front at Y = 2.24m (above 2.10m frame)!
      plate.position.set(ud.pos[0], 2.24, isNorth ? 0.478 : 2.572);
      plate.rotation.set(0, isNorth ? 0 : Math.PI, 0);
      group.add(plate);
    }
  }

  // 1b) Soviet Stenciled Stairwell Floor & Direction Plaques (1..7 ЭТАЖ, Russian only) mounted FLUSH on solid concrete walls
  for (let i = 0; i < FLOOR_YS.length; i++) {
    const fn = i + 1;
    const fy = FLOOR_YS[i];
    if (fn >= 2 && fn <= 6) {
      // Crisp high-res directional plaque on Stair_MidWall_2F..6F (Z = 2.516) — strictly FrontSide, non-mirrored Russian!
      const fTex = createTextPlateTexture(512, 256, (g, w, h) => {
        g.fillStyle = '#252e2a';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#9aa69c';
        g.lineWidth = 10;
        g.strokeRect(10, 10, w - 20, h - 20);
        g.fillStyle = '#e7e1cc';
        g.font = 'bold 88px "Arial", "Segoe UI", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`${fn} ЭТАЖ`, w * 0.5, 82);
        g.fillStyle = '#a4d0b2';
        g.font = 'bold 34px "Arial", "Segoe UI", sans-serif';
        g.fillText('← ↓ 1 ЭТ. ВЫХОД', w * 0.5, 166);
        g.fillStyle = '#cfc7ad';
        g.font = 'bold 30px "Arial", "Segoe UI", sans-serif';
        g.fillText('↑ 7 ЭТ. →', w * 0.5, 214);
        applySignWeathering(g, w, h, fn * 137 + 19, false);
      });
      const fMat = new THREE.MeshStandardMaterial({
        map: fTex,
        roughness: 0.85,
        emissive: new THREE.Color(0x1e2621),
        emissiveIntensity: 0.24,
        side: THREE.FrontSide,
      });
      const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.48), fMat);
      fPlate.position.set(2.95, fy + 1.68, 2.57);
      fPlate.rotation.set(0, 0, 0);
      group.add(fPlate);
    } else {
      // 1F & 7F have open corridor/lobby at North; mount FLUSH on enlarged Stairwell East Wall (X = 6.13) facing West (-X)!
      const fTex = createTextPlateTexture(384, 240, (g, w, h) => {
        g.fillStyle = '#252e2a';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#9aa69c';
        g.lineWidth = 10;
        g.strokeRect(9, 9, w - 18, h - 18);
        g.fillStyle = '#e7e1cc';
        g.font = 'bold 74px "Arial", "Segoe UI", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`${fn} ЭТАЖ`, w * 0.5, 88);
        g.fillStyle = '#a4d0b2';
        g.font = 'bold 32px "Arial", "Segoe UI", sans-serif';
        g.fillText(fn === 7 ? '↓ 1 ЭТ. ВЫХОД' : 'ВЫХОД · ↑ 7 ЭТ.', w * 0.5, 178);
        applySignWeathering(g, w, h, fn * 211 + 7, false);
      });
      const fMat = new THREE.MeshStandardMaterial({
        map: fTex,
        roughness: 0.85,
        emissive: new THREE.Color(0x1e2621),
        emissiveIntensity: 0.24,
        side: THREE.FrontSide,
      });
      const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.44), fMat);
      fPlate.position.set(6.13, fy + 1.68, 3.30);
      fPlate.rotation.set(0, -Math.PI / 2, 0);
      group.add(fPlate);
    }
  }

  // 2) Weathered Soviet Evacuation Route Poster mounted FLUSH on East Lobby Wall (100% Russian)
  const evacTex = createTextPlateTexture(320, 240, (g, w, h) => {
    g.fillStyle = '#c8be9f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#872922';
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#872922';
    g.fillRect(16, 16, w - 32, 38);
    g.fillStyle = '#e8dfd0';
    g.font = 'bold 22px "Arial", "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ПЛАН ЭВАКУАЦИИ', w * 0.5, 36);
    g.strokeStyle = '#2d2b24';
    g.lineWidth = 3;
    g.strokeRect(30, 68, w - 60, 114);
    g.strokeRect(114, 68, 88, 56);
    g.strokeStyle = '#a43026';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(158, 96);
    g.lineTo(158, 148);
    g.lineTo(256, 148);
    g.stroke();
    g.fillStyle = '#225d3b';
    g.fillRect(246, 134, 28, 30);
    g.fillStyle = '#2d2b24';
    g.font = 'bold 17px "Arial", "Segoe UI", sans-serif';
    g.fillText('ДОМ 12 · СХЕМА ВЫХОДОВ', w * 0.5, 208);
    applySignWeathering(g, w, h, 1986, false);
  });
  const evacMat = new THREE.MeshStandardMaterial({
    map: evacTex,
    roughness: 0.86,
    metalness: 0.04,
    emissive: new THREE.Color(0x2c241b),
    emissiveIntensity: 0.22,
    side: THREE.FrontSide,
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

  // 3) Glowing Soviet Green Front Exit Sign flush on 1F Double Doors lintel (100% Russian: ВЫХОД, crisp & never mirrored!)
  const exitTex = createTextPlateTexture(512, 144, (g, w, h) => {
    g.fillStyle = '#143322';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#75bf95';
    g.lineWidth = 9;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#d9f3e2';
    g.font = 'bold 80px "Arial", "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ВЫХОД', w * 0.5, h * 0.54);
    applySignWeathering(g, w, h, 404, false);
  });
  const exitMat = new THREE.MeshStandardMaterial({
    map: exitTex,
    roughness: 0.62,
    emissive: new THREE.Color(0x1f5636),
    emissiveIntensity: 0.34,
    side: THREE.FrontSide,
  });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.30), exitMat);
  exitSign.position.set(0.0, LOBBY_1F_Y + 2.38, -8.025);
  exitSign.rotation.y = 0; // FrontSide facing +Z into 1F Lobby — never mirrored!
  group.add(exitSign);

  // 4) Courtyard East Road Signpost (proper 2-sided FrontSide plates, 100% weathered Russian!)
  const tramDirFrontTex = createTextPlateTexture(384, 144, (g, w, h) => {
    g.fillStyle = '#272d33';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b49c62';
    g.lineWidth = 7;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#e0d3a6';
    g.font = 'bold 34px "Arial", "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ТРАМВАЙ №8  →', w * 0.5, 52);
    g.fillStyle = '#c5d0c9';
    g.font = 'bold 20px "Arial", "Segoe UI", sans-serif';
    g.fillText('ВОСТОЧНЫЙ ПРОСПЕКТ · №127', w * 0.5, 104);
    applySignWeathering(g, w, h, 8127, true);
  });
  const tramDirBackTex = createTextPlateTexture(384, 144, (g, w, h) => {
    g.fillStyle = '#272d33';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8b968e';
    g.lineWidth = 7;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#d4dcd6';
    g.font = 'bold 34px "Arial", "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('←  ДОМ 12', w * 0.5, 52);
    g.fillStyle = '#b9c4bc';
    g.font = 'bold 20px "Arial", "Segoe UI", sans-serif';
    g.fillText('← ДВОР · ЖИЛОЙ КВАРТАЛ', w * 0.5, 104);
    applySignWeathering(g, w, h, 1208, true);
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
    new THREE.MeshStandardMaterial({ map: tramDirFrontTex, roughness: 0.65, emissive: new THREE.Color(0x3a3220), emissiveIntensity: 0.35, side: THREE.FrontSide })
  );
  signFront.position.z = 0.022;
  signHolder.add(signFront);
  const signBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.54),
    new THREE.MeshStandardMaterial({ map: tramDirBackTex, roughness: 0.65, emissive: new THREE.Color(0x28302c), emissiveIntensity: 0.30, side: THREE.FrontSide })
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

  // --- EXTERIOR PRIPYAT COURTYARD (INV_12 .. INV_13; Tram #127 is ride-only!) ---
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

  // --- STATION 2, 555m HILLSIDE ROAD & MONUMENTAL 80m DRUZHBA SANATORIUM (INV_23 .. INV_28) ---
  {
    id: 'INV_23',
    floor: 'SAN_EXT',
    pos: new THREE.Vector3(324.4, GROUND_Y + 0.28, ST2_Z),
    markerPos: new THREE.Vector3(325.8, GROUND_Y + 1.85, ST2_Z),
    radius: 3.8,
    label: '円盤療養所前駅の駅名標と時刻表を調べる',
    title: 'INV_23 // 円盤療養所前駅（САНАТОРИЙ ДРУЖБА — 5.0km）',
    text: 'プリピャチ団地前から5.0km離れた終点停留所。霧の向こうの丘の上に、巨大な円盤状の建物が遠く霞んで聳えている。ここから緩やかに曲がる雪の坂道を登って向かう。',
  },
  {
    id: 'INV_24',
    floor: 'SAN_EXT',
    pos: new THREE.Vector3(680.0, getSanatoriumExteriorY(680.0, getSanatoriumRoadZ(680.0) + 5.8), getSanatoriumRoadZ(680.0) + 5.8),
    markerPos: new THREE.Vector3(680.0, getSanatoriumExteriorY(680.0, getSanatoriumRoadZ(680.0) + 6.2) + 1.35, getSanatoriumRoadZ(680.0) + 6.2),
    altPoints: [
      { pos: new THREE.Vector3(915.0, getSanatoriumExteriorY(915.0, getSanatoriumRoadZ(915.0) - 6.0), getSanatoriumRoadZ(915.0) - 6.0),
        markerPos: new THREE.Vector3(915.0, getSanatoriumExteriorY(915.0, getSanatoriumRoadZ(915.0) - 6.5) + 1.45, getSanatoriumRoadZ(915.0) - 6.5) },
    ],
    radius: 4.8,
    label: '坂道沿いの倒れた案内看板を調べる',
    title: 'INV_24 // 丘の坂道 — 倒れた療養所案内板',
    text: '枯れ木の林を抜ける雪の坂道脇に、錆びて傾いた案内板が雪に埋もれている。「↑ 円盤療養所 — 丘の上」。林の切れ間から、直径116mの巨大な円盤が迫ってくる。',
  },
  {
    id: 'INV_25',
    floor: 'SAN_EXT',
    pos: new THREE.Vector3(SAN_CX - 35.5, SAN_BASE_Y, SAN_CZ),
    markerPos: new THREE.Vector3(SAN_CX - 35.0, SAN_FLOOR_Y['1F'] + 6.2, SAN_CZ),
    altPoints: [
      { pos: new THREE.Vector3(SAN_CX - 18.0, SAN_FLOOR_Y['1F'], SAN_CZ), markerPos: new THREE.Vector3(SAN_CX - 14.0, SAN_FLOOR_Y['1F'] + 2.8, SAN_CZ) },
    ],
    radius: 6.2,
    label: '円盤療養所の正面表札と石積み擁壁を調べる',
    title: 'INV_25 // 円盤療養所（САНАТОРИЙ ДРУЖБА）— 正面エントランス',
    text: '直径116メートル・高さ72メートルの巨大な円盤が、高く伸びた太い中央コンクリート柱に支えられて頭上に覆いかぶさっている。広い1F大ロビー奥の中央エレベーターから2F〜5F客室とRF屋上へ上がれる。',
    recordsEvacMap: true,
  },
  {
    id: 'INV_26',
    floor: 'SAN_2F',
    pos: new THREE.Vector3(SAN_CX - 36.5, SAN_FLOOR_Y['2F'], SAN_CZ),
    markerPos: new THREE.Vector3(SAN_CX - 38.0, SAN_FLOOR_Y['2F'] + 1.25, SAN_CZ),
    altPoints: [
      { pos: new THREE.Vector3(SAN_CX, SAN_FLOOR_Y['2F'], SAN_CZ + 36.5), markerPos: new THREE.Vector3(SAN_CX, SAN_FLOOR_Y['2F'] + 1.25, SAN_CZ + 38.0) },
    ],
    radius: 5.0,
    label: '2F円形客室の倒れた家具と宿泊記録を調べる',
    title: 'INV_26 // 円盤療養所 2F — 下層円形客室（全24室）',
    text: '全周に広がる円形廊下と、歯車のように張り出した24室の客室。部屋ごとに剥がれ方の異なる壁紙や倒れた机・椅子・ベッドが残り、個別の窓とバルコニーから雪の斜面が見下ろせる。',
  },
  {
    id: 'INV_27',
    floor: 'SAN_4F',
    pos: new THREE.Vector3(SAN_CX - 54.0, SAN_FLOOR_Y['4F'], SAN_CZ + 1.2),
    markerPos: new THREE.Vector3(SAN_CX - 56.5, SAN_FLOOR_Y['4F'] + 1.35, SAN_CZ),
    altPoints: [
      { pos: new THREE.Vector3(SAN_CX - 43.0, SAN_FLOOR_Y['4F'], SAN_CZ), markerPos: new THREE.Vector3(SAN_CX - 48.0, SAN_FLOOR_Y['4F'] + 1.35, SAN_CZ) },
    ],
    radius: 5.5,
    label: '4F上層バルコニーから丘と駅を見渡す',
    title: 'INV_27 // 円盤療養所 4F — 上層張り出しバルコニーからの眺望',
    text: '下層よりさらに外へ張り出した直径116m円盤の上層バルコニー。枯れ木の林と約779mの曲がりくねった坂道の遥か彼方に、雪に沈んだ円盤療養所前駅と架線が小さく見える。',
  },
  {
    id: 'INV_28',
    floor: 'SAN_RF',
    pos: new THREE.Vector3(SAN_CX - 16.5, SAN_FLOOR_Y['RF'], SAN_CZ),
    markerPos: new THREE.Vector3(SAN_CX - 12.6, SAN_FLOOR_Y['RF'] + 6.2, SAN_CZ),
    altPoints: [
      { pos: new THREE.Vector3(SAN_CX + 18.0, SAN_FLOOR_Y['RF'], SAN_CZ - 16.0), markerPos: new THREE.Vector3(SAN_CX + 18.0, SAN_FLOOR_Y['RF'] + 3.2, SAN_CZ - 16.0) },
    ],
    radius: 6.0,
    label: '屋上の看板・通信アンテナと雪の円盤展望を調べる',
    title: 'INV_28 // 円盤療養所 RF屋上 — 地上約54mの雪原展望',
    text: '鋭角のパラペットに囲まれた広大な雪の円形屋上。錆びた通信アンテナと換気設備、「САНАТОРИЙ ДРУЖБА 1986」の看板が冷たい曇天の風に軋んでいる。',
  },

  // --- STATION F (2.5km) & FACTORY NO.3 (ЗАВОД №3: INV_29 .. INV_35) ---
  {
    id: 'INV_29',
    floor: 'FAC_EXT',
    pos: new THREE.Vector3(324.4, GROUND_Y + 0.28, FAC_ST_Z - 4.0),
    markerPos: new THREE.Vector3(325.8, GROUND_Y + 1.85, FAC_ST_Z - 4.5),
    radius: 4.8,
    label: '第3工場前駅の駅名標と路線案内を調べる',
    title: 'INV_29 // 第3工場前駅（ЗАВОД №3 — 2.5km）',
    text: 'プリピャチ団地前と円盤療養所前の中間に位置する工業地帯の停留所。雪原の向こうに巨大な双子煙突とサイロ群、ロータリーキルンと3棟の工場群が霧の中に聳え立っている。',
    recordsEvacMap: true,
  },
  {
    id: 'INV_30',
    floor: 'FAC_EXT',
    pos: new THREE.Vector3(562.0, GROUND_Y, -1612.0),
    markerPos: new THREE.Vector3(562.0, GROUND_Y + 6.5, -1620.0),
    altPoints: [
      { pos: new THREE.Vector3(538.0, GROUND_Y, -1626.0), markerPos: new THREE.Vector3(552.0, GROUND_Y + 6.5, -1626.0) },
    ],
    radius: 8.5,
    label: 'サイクロン集塵塔（ОПАСНО）と大型ロータリーキルンを調べる',
    title: 'INV_30 // 第3工場 中央ヤード — サイクロン集塵塔と双子キルン',
    text: '長さ156m・直径9.6mの巨大な回転窯（ロータリーキルン）2基と、高さ52mの曲管を備えた集塵塔。錆びた「ОПАСНО（危険）」の標識と、奥の建屋壁面の「ЗАВОД」の赤い文字が鈍く浮かんでいる。',
  },
  {
    id: 'INV_31',
    floor: 'FAC_H3_1F',
    pos: new THREE.Vector3(534.0, FAC_H3.y1f, -1552.0),
    markerPos: new THREE.Vector3(554.0, FAC_H3.y1f + 4.2, -1552.0),
    altPoints: [
      { pos: new THREE.Vector3(574.0, FAC_H3.y1f, -1552.0), markerPos: new THREE.Vector3(556.0, FAC_H3.y1f + 4.2, -1552.0) },
    ],
    radius: 9.5,
    label: '第3作業場（ЦЕХ №3）のタービン基台と天井クレーンを調べる',
    title: 'INV_31 // 第3作業場（ЦЕХ №3）1F — 大空間ホールと天井クレーン',
    text: '天井高34mの圧倒的なコンクリート柱列ホール。錆びた鉄骨トラス天井から大型ガントリークレーンが垂れ下がり、割れた格子窓から冷たい曇天の光が差し込んでいる。南東の広い鉄骨階段から2Fキャットウォークへ上がれる。',
  },
  {
    id: 'INV_32',
    floor: 'FAC_H3_2F',
    pos: new THREE.Vector3(621.5, FAC_H3.y2f, -1552.2),
    markerPos: new THREE.Vector3(625.0, FAC_H3.y2f + 2.5, -1552.2),
    altPoints: [
      { pos: new THREE.Vector3(608.0, FAC_H3.y2f, -1542.0), markerPos: new THREE.Vector3(621.0, FAC_H3.y2f + 2.5, -1548.0) },
    ],
    radius: 7.0,
    label: '2Fキャットウォークとサイロ連絡橋出口（ВЫХОД）を調べる',
    title: 'INV_32 // 第3作業場（ЦЕХ №3）2F — キャットウォークと空中連絡橋',
    text: '工場内部を一周する幅7m・地上11.5mの鋼製キャットウォーク。東壁の「ВЫХОД（出口）」から、東側の大型サイロ群（全10基）へ直接渡る幅7.6mの空中連絡橋が続いている。',
  },
  {
    id: 'INV_33',
    floor: 'FAC_SILO',
    pos: new THREE.Vector3(772.0, FAC_SILO_TOP_Y, -1631.0),
    markerPos: new THREE.Vector3(772.0, FAC_SILO_TOP_Y + 1.8, -1650.0),
    altPoints: [
      { pos: new THREE.Vector3(772.0, FAC_SILO_TOP_Y, -1580.0), markerPos: new THREE.Vector3(772.0, FAC_SILO_TOP_Y + 1.8, -1598.0) },
    ],
    radius: 8.5,
    label: '大型サイロ上部連絡通路（地上42.5m）から工場全体を見渡す',
    title: 'INV_33 // 大型サイロ群（10基）上部通路 — 地上42.5mの工業全景',
    text: '直径30mの巨大金属サイロ10基を結ぶ地上42.5mの上部連絡通路。手すり越しに双子大煙突（128m）、2本のキルン、第1〜第3作業場、そして遠方の第3工場前駅まで一望できる。',
  },
  {
    id: 'INV_34',
    floor: 'FAC_H1_1F',
    pos: new THREE.Vector3(522.0, FAC_H1.y1f, -1736.0),
    markerPos: new THREE.Vector3(502.0, FAC_H1.y1f + 4.2, -1748.0),
    altPoints: [
      { pos: new THREE.Vector3(524.0, FAC_H1.y1f, -1750.0), markerPos: new THREE.Vector3(504.0, FAC_H1.y1f + 4.2, -1748.0) },
    ],
    radius: 9.5,
    label: '第1作業場（ЦЕХ №1）の破砕機とコンベア基台を調べる',
    title: 'INV_34 // 第1作業場（ЦЕХ №1）1F — 破砕ドラムと西棟連絡口',
    text: '北側ヤードに聳える天井高33mの巨大な第1作業場。重い破砕ドラムとホッパーが停止したまま放置され、北東の広い階段から2Fキャットウォーク回廊へ上がることができる。',
  },
  {
    id: 'INV_35',
    floor: 'FAC_TOWER',
    pos: new THREE.Vector3(659.0, FAC_TWR.topY, -1520.0),
    markerPos: new THREE.Vector3(686.0, FAC_TWR.topY + 14.0, -1596.0),
    radius: 8.0,
    label: '鋼製トラス展望塔（地上30m）から双子大煙突を見上げる',
    title: 'INV_35 // 鋼製トラス展望塔（30m）— 双子大煙突（128m）の威容',
    text: '錆びた鉄骨階段を5層登った地上30mの展望デッキ。すぐ北側に128mの双子大煙突が無彩色のコンクリート肌をさらして直立し、冷たい冬の風が鉄骨を鳴らしている。',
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
  ROOM_MAIN:     { pos: new THREE.Vector3(-0.28, 1.25, -1.75), look: new THREE.Vector3(-0.18, 0.82, -7.8), fov: 50 },
  ROOM_PARAPET:  { pos: new THREE.Vector3( 1.95, 1.55, -6.25), look: new THREE.Vector3(-1.10, 1.10, -7.2), fov: 48 },
  ROOM_PUDDLE:   { pos: new THREE.Vector3( 1.75, 0.78, -2.55), look: new THREE.Vector3(-0.75, 0.92, -6.2), fov: 52 },
  ROOM_DOOR:     { pos: new THREE.Vector3( 1.65, 1.92, -2.25), look: new THREE.Vector3(-0.15, 1.15,  0.4), fov: 56 },
  CORR_FAR_W:    { pos: new THREE.Vector3(-16.2, 1.98,  1.52), look: new THREE.Vector3(-10.0, 1.18,  1.52), fov: 58 },
  CORR_MID_W:    { pos: new THREE.Vector3(-10.2, 1.98,  1.52), look: new THREE.Vector3( -4.2, 1.18,  1.52), fov: 58 },
  CORR_CENTER_W: { pos: new THREE.Vector3( -4.4, 1.98,  1.52), look: new THREE.Vector3(  0.6, 1.18,  1.52), fov: 58 },
  CORR_CENTER:   { pos: new THREE.Vector3( -3.8, 1.92,  1.48), look: new THREE.Vector3(  0.2, 1.16,  1.55), fov: 58 },
  CORR_CENTER_E: { pos: new THREE.Vector3(  4.8, 1.98,  1.52), look: new THREE.Vector3(  0.2, 1.18,  1.52), fov: 58 },
  CORR_MID_E:    { pos: new THREE.Vector3( 10.2, 1.98,  1.52), look: new THREE.Vector3(  4.2, 1.18,  1.52), fov: 58 },
  CORR_FAR_E:    { pos: new THREE.Vector3( 16.2, 1.98,  1.52), look: new THREE.Vector3( 10.0, 1.18,  1.52), fov: 58 },
  LOBBY_1F_S:    { pos: new THREE.Vector3(-2.90, LOBBY_1F_Y + 1.98, -5.00), look: new THREE.Vector3( 0.80, LOBBY_1F_Y + 1.15,  1.80), fov: 58 },
  LOBBY_1F_N:    { pos: new THREE.Vector3(-2.90, LOBBY_1F_Y + 1.98,  1.20), look: new THREE.Vector3( 0.25, LOBBY_1F_Y + 1.15, -7.80), fov: 58 },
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
  shActualDist: 1.56,
  walkPhase: 0,
  stepAccum: 0,
  idleTime: 0,
  activeHotspot: null,
  activeTargetWorldPos: new THREE.Vector3(),
  portalCooldown: 0,
  lastAutoSaveAt: 0,
  lastSavedAt: 0,
  sessionDirty: false,
  shiftHeld: false,
  autoRun: false,
  doubleTapRun: false,
  lastWTap: 0,
  runBlend: 0,
  moveBlend: 0,
  stopBrake: 0,
  slopePitch: 0,
  turnLean: 0,
  fpWallTuck: 0,
  runFovBoost: 0,
  portraitBlocked: false,
  adminMode: false,
  adminSpeedIdx: 2,
  teleportOpen: false,
  teleportCursorIdx: 1,
  teleportPrevOrigin: null,
};

const ADMIN_SPEEDS = [2, 5, 12, 28, 65, 150, 320];
// Unified normal locomotion speeds across EVERY zone (outdoors, interiors, stairs, Factory No.3, Sanatorium, Tram) on BOTH PC & Mobile!
const UNIFIED_WALK_SPEED = 5.20;
const UNIFIED_RUN_SPEED  = 8.20;

const visitedZones = new Set(['MAP_7F_Room704']);
let worldMapData = null;
const cameraColBoxes = []; // THREE.Box3[] populated from COL_* + ceilings/fixtures for camera anti-clipping!
const addedSolidCamBoxes = []; // Solid perimeter AABBs for SouthDanchi & NorthLoop blocks (second-line camera anti-clip!)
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

// Crisp grounded foot-contact AO shadow directly under the character's shoes (anchors feet clearly on concrete, snow & platforms!)
const playerContactShadow = (() => {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  // Soft outer ambient grounding halo
  const gOut = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  gOut.addColorStop(0.00, 'rgba(4, 6, 6, 0.72)');
  gOut.addColorStop(0.42, 'rgba(5, 7, 7, 0.46)');
  gOut.addColorStop(0.76, 'rgba(6, 8, 8, 0.14)');
  gOut.addColorStop(1.00, 'rgba(6, 8, 8, 0.00)');
  ctx.fillStyle = gOut;
  ctx.fillRect(0, 0, 128, 128);
  // Dual darker shoe-sole contact pools directly under left & right feet
  for (const fx of [48, 80]) {
    const gf = ctx.createRadialGradient(fx, 64, 2, fx, 64, 20);
    gf.addColorStop(0.00, 'rgba(2, 3, 3, 0.68)');
    gf.addColorStop(0.60, 'rgba(3, 4, 4, 0.30)');
    gf.addColorStop(1.00, 'rgba(3, 4, 4, 0.00)');
    ctx.fillStyle = gf;
    ctx.beginPath();
    ctx.ellipse(fx, 64, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.68), mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.renderOrder = 2;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
})();

let charModel = null;
let mixer = null;
let standUpAction = null;
let activeCharCfg = null;
let bones = {};
let idleBoneQuats = {};
let boneAxes = {};
let standUpGroundedY = 0.038;
let uprightGroundedY = 0.0;
let charSoleSamples = [];
let _lastSoleAboveFloor = 0.0;
const _soleTmpV = new THREE.Vector3();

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

// Open-World Pripyat Exterior playable area (West Hillside + Courtyard + 16F/9F + Tram + South Danchi Complex!)
const WORLD_MIN_X = -142.0;
const WORLD_MAX_X = 388.0;
const WORLD_MIN_Z = -224.0;
const WORLD_MAX_Z = 128.0;

function smoothstep01(e0, e1, v) {
  const t = THREE.MathUtils.clamp((v - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Winding snow-dusted footpath centerline X(z) extending seamlessly from flat snowfield up the shifted far-left hillside (identical to build_west_hills.py!)
function getWestHillPathX(z) {
  const flatEntry = 26.0 * smoothstep01(-94.0, -58.0, z);
  return -98.0 + 11.5 * Math.sin((z + 88.0) * 0.048) + 5.2 * Math.cos((z + 112.0) * 0.095) + 18.0 * smoothstep01(-108.0, -78.0, z) + flatEntry;
}

// Analytical smooth heightfield strictly in shifted far-left back region (X < -56.0, Z < -76.0).
// Guaranteed EXACTLY 0.000 around Building 12, Courtyard, East/North Roads, Tram Avenue, AND >26m flat snow around 16F & 9F Entrances!
function getWestHillOffset(x, z) {
  if (x >= -56.0 || z >= -76.0) return 0.0;
  const maskX = smoothstep01(-56.0, -86.0, x);
  const maskZ = smoothstep01(-76.0, -112.0, z);
  const outerX = 1.0 - smoothstep01(-142.0, -168.0, x);
  const outerZ = 1.0 - smoothstep01(-226.0, -254.0, z);
  const m = maskX * maskZ * outerX * outerZ;
  if (m <= 1e-5) return 0.0;

  const northClimb = smoothstep01(-120.0, -214.0, z) * (3.65 + 1.45 * smoothstep01(-82.0, -120.0, x));
  const dHollow = Math.hypot((x + 98.0) / 19.0, (z + 124.0) / 19.0);
  const hollow = -1.10 * Math.exp(-dHollow * dHollow * 1.45);
  const dKnoll = Math.hypot((x + 118.0) / 18.0, (z + 166.0) / 21.0);
  const knoll = 1.75 * Math.exp(-dKnoll * dKnoll * 1.25);
  const undul = 0.42 * Math.sin(x * 0.088 + 0.6) * Math.cos(z * 0.080 - 0.4)
              + 0.24 * Math.sin((x - z) * 0.065);

  let h = (northClimb + hollow + knoll + undul) * m;
  const pathDist = Math.abs(x - getWestHillPathX(z));
  const pathFactor = 1.0 - smoothstep01(0.6, 2.3, pathDist);
  h -= 0.08 * pathFactor * m;
  return h;
}

function getExteriorHeightY(x, z) {
  // 2.5km Midpoint: Factory No.3 (ЗАВОД №3) Station F & Industrial Yard (Z <= -1315)
  if (z <= -1315.0) {
    return getFactory3ExteriorY(x, z);
  }
  // 5.0km Terminus: Station 2 & Druzhba Sanatorium exterior/ramps (Z < -400)
  if (z < -400.0) {
    return getSanatoriumExteriorY(x, z);
  }
  // Station 1 raised snow-dusted platform (exact visual snow/curb top = GROUND_Y + 0.295 = -18.605 across X: 321.55..326.85!)
  if (x >= 321.55 && x <= 326.85 && z >= ST1_Z - 7.5 && z <= ST1_Z + 7.5) {
    const edgeT = Math.min(
      THREE.MathUtils.clamp((x - 321.55) / 0.16, 0, 1),
      THREE.MathUtils.clamp((326.85 - x) / 0.35, 0, 1)
    );
    return GROUND_Y + 0.295 * edgeT;
  }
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
  if (z <= -10.10 || z > 2.60 || Math.abs(x) >= 4.5) return GROUND_Y + getWestHillOffset(x, z);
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
  // -1) Dynamic Tram #127 Cabin (handled smoothly in tram-local coordinates while riding!)
  if (typeof tramSan !== 'undefined' && tramSan && tramSan.tram.playerOnboard) {
    return { ok: true, y: GROUND_Y + 0.52, floor: 'TRAM', zone: 'TRAM_CABIN', floorNum: 1 };
  }
  // -0.75) 2.5km Midpoint: Station F & Factory No.3 (ЗАВОД №3: Hall 3, Hall 1, Silo Bridge, 31m Silos, 26m Truss Tower!)
  if (z <= -1315.0) {
    return solveFactory3Position(x, z, curY, typeof factory3Sys !== 'undefined' && factory3Sys ? factory3Sys.getMeta() : null);
  }
  // -0.5) 5.0km Destination: Station 2 & Druzhba Sanatorium (1F Lobby, Central Elevator, 2F-5F 96 Rooms + Balconies, RF Rooftop!)
  if (z < -400.0) {
    return solveSanatoriumPosition(x, z, curY, typeof tramSan !== 'undefined' && tramSan ? tramSan.elevators : null);
  }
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

  // 1) Enlarged Building 12 Central Switchback Stairwell Core (X: 0.00..5.95, Z: 2.52..9.55, continuous 1F..7F!)
  //    Each flight is 2.85m wide (BEFORE: 1.69m), 3.50m run, 23.9 deg gentle slope, 1.80m+ spacious landings!
  const stairMinZ = (curY > -0.78 || curY < LOBBY_1F_Y + 0.78) ? 2.50 : 2.76;
  if (x >= 0.00 && x <= 5.95 && z >= stairMinZ && z <= 9.55) {
    let bestY = null;
    let bestDiff = 1.45;
    const landNorthEnd = 4.35;
    const landSouthBeg = 7.85;
    const flightSpan = landSouthBeg - landNorthEnd; // 3.50m

    if (z <= landNorthEnd) {
      // Wide unobstructed North Main Floor Landings (1F..7F, 6.40m x 1.85m)
      for (let k = 0; k < FLOOR_YS.length; k++) {
        const fy = FLOOR_YS[k];
        const diff = Math.abs(fy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = fy;
        }
      }
    } else if (z >= landSouthBeg) {
      // Wide unobstructed South Half-Landings (1.5F..6.5F, 6.40m x 1.90m)
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const hy = FLOOR_YS[k] + STORY_H * 0.5;
        const diff = Math.abs(hy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = hy;
        }
      }
    } else if (x <= 2.78) {
      // West Flight B (2.85m wide!): walking SOUTH descends 7F -> 6.5F -> ... -> 1.5F
      const t = THREE.MathUtils.clamp((landSouthBeg - z) / flightSpan, 0, 1);
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const sy = FLOOR_YS[k] + STORY_H * 0.5 + t * (STORY_H * 0.5);
        const diff = Math.abs(sy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = sy;
        }
      }
    } else if (x >= 3.10) {
      // East Flight A (2.85m wide!): walking NORTH descends 6.5F -> 6F -> ... -> 1F
      const t = THREE.MathUtils.clamp((z - landNorthEnd) / flightSpan, 0, 1);
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const sy = FLOOR_YS[k] + t * (STORY_H * 0.5);
        const diff = Math.abs(sy - curY);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestY = sy;
        }
      }
    } else {
      // Slim center steel handrail divider strictly between landings
      return { ok: false };
    }

    if (bestY === null) return { ok: false };
    if (bestY > 0.08 || bestY < LOBBY_1F_Y - 0.08) return { ok: false };
    const fn = computeFloorNumFromY(bestY);
    const fl = bestY > -0.85 ? '7F' : (bestY < LOBBY_1F_Y + 0.85 ? '1F' : 'STAIR');
    return { ok: true, y: bestY, floor: fl, zone: 'STAIRWELL', floorNum: fn };
  }

  // 2) 7F Level (Room 704 + Visual-Only Pass-Through Door + Full 35m 7F Corridor + Enlarged Stairwell Entry Threshold)
  if (Math.abs(curY - 0.0) <= 0.72) {
    const inRoom704 = (x >= -2.52 && x <= 2.52 && z >= -7.32 && z <= -0.30);
    const inDoor704 = (x >= -0.44 && x <= 0.44 && z >= -0.55 && z <= 0.92);
    const inCorr7F  = (x >= -16.95 && x <= 16.95 && z >= 0.80 && z <= 2.28);
    const inStairTh = (x >= 0.00 && x <= 5.95 && z >= 2.15 && z <= 2.65);
    if (inRoom704 || inDoor704 || inCorr7F || inStairTh) {
      const zone = z < 0.25 ? 'ROOM_704' : (z > 2.42 ? 'STAIRWELL' : 'CORRIDOR_7F');
      return { ok: true, y: 0.0, floor: '7F', zone, floorNum: 7 };
    }
  }

  // 3) 1F Lobby + Open Front Double Doors + Enlarged Stairwell 1F Threshold
  if (curY <= LOBBY_1F_Y + 0.72 && curY >= GROUND_Y - 0.60) {
    const inLobby     = (x >= -3.58 && x <= 3.72 && z >= -8.02 && z <= 2.34);
    const inStair1FTh = (x >= 0.00 && x <= 5.95 && z >= 2.20 && z <= 2.65);
    const inFrontDoor = (x >= -1.16 && x <= 1.16 && z >= -9.85 && z <= -7.85);
    if (inLobby || inStair1FTh || inFrontDoor) {
      const y = getExteriorHeightY(x, z);
      const zone = z > 2.42 ? 'STAIRWELL' : (z > -8.60 ? 'LOBBY_1F' : 'EXTERIOR');
      return { ok: true, y, floor: '1F', zone, floorNum: 1 };
    }
  }

  // 4) Continuous Open-World Pripyat Exterior (with broad-phase nearby collider culling!)
  const inOpenWorld = (x >= WORLD_MIN_X && x <= WORLD_MAX_X && z >= WORLD_MIN_Z && z <= WORLD_MAX_Z);
  if (inOpenWorld) {
    if (x > -18.55 && x < 18.55 && z > -9.25 && z < 6.45) return { ok: false };
    // Protruding enlarged stairwell bay footprint on Building 12 South face
    if (x > -0.85 && x < 6.75 && z >= 6.15 && z < 10.35) return { ok: false };
    const extY = getExteriorHeightY(x, z);
    if (Math.abs(curY - extY) <= 1.85) {
      // Station 1 Shelter back/side windbreak walls & grounded wooden bench collider (prevents walking through/sinking into bench!)
      if (x >= 326.35 && x <= 327.05 && z >= ST1_Z - 3.55 && z <= ST1_Z + 3.55) return { ok: false };
      if (x >= 324.45 && x <= 326.95 && ((z >= ST1_Z + 3.05 && z <= ST1_Z + 3.55) || (z >= ST1_Z - 3.55 && z <= ST1_Z - 3.05))) return { ok: false };
      if (x >= 325.65 && x <= 326.65 && z >= ST1_Z - 2.35 && z <= ST1_Z + 2.35) return { ok: false };
      const colList = (nearbyExtColliders && Math.hypot(x - _broadPhaseX, z - _broadPhaseZ) < 16.0) ? nearbyExtColliders : exteriorColliders;
      for (let i = 0; i < colList.length; i++) {
        const c = colList[i];
        if (c.shape === 'cyl') {
          const dx = x - c.cx, dz = z - c.cz;
          if (dx * dx + dz * dz < c.r * c.r) return { ok: false };
        } else if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) {
          return { ok: false };
        }
      }
      return { ok: true, y: extY, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
    }
  }

  return { ok: false };
}

function findNearestSafePoint(x, y, z, floorHint) {
  // Tram mid-ride save recovery -> safely restore onto nearest Station platform!
  if (floorHint === 'TRAM' || state.zone === 'TRAM_CABIN') {
    if (z <= -1315.0 && z > -2250.0) {
      return { x: TRAM_X + 2.8, y: GROUND_Y + 0.28, z: FAC_ST_Z + 4.5, floor: 'FAC_EXT', zone: 'FAC_EXT', floorNum: 1 };
    }
    if (z < -400.0 && z > -1315.0) {
      return { x: TRAM_X + 2.8, y: GROUND_Y + 0.28, z: ST2_Z + 4.5, floor: 'SAN_EXT', zone: 'SAN_EXT', floorNum: 1 };
    }
    return { x: TRAM_X + 2.8, y: GROUND_Y + 0.28, z: ST1_Z + 4.5, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
  }
  // Factory No.3 (ЗАВОД №3) & Station F recovery
  if (z <= -1315.0 || (typeof floorHint === 'string' && floorHint.startsWith('FAC_'))) {
    const directFac = solvePositionHeight(x, z, y);
    if (directFac.ok) {
      return { x, y: directFac.y, z, floor: directFac.floor, zone: directFac.zone, floorNum: directFac.floorNum };
    }
    if (floorHint === 'FAC_SILO')   return { x: 772.0, y: FAC_SILO_TOP_Y, z: -1631.0, floor: 'FAC_SILO', zone: 'FAC_SILO_TOP', floorNum: 3 };
    if (floorHint === 'FAC_BRIDGE') return { x: 642.0, y: FAC_H3.y2f, z: -1552.2, floor: 'FAC_BRIDGE', zone: 'FAC_BRIDGE', floorNum: 2 };
    if (floorHint === 'FAC_TOWER')  return { x: 659.0, y: FAC_TWR.topY, z: -1520.0, floor: 'FAC_TOWER', zone: 'FAC_TOWER', floorNum: 5 };
    if (floorHint === 'FAC_H3_2F')  return { x: 522.0, y: FAC_H3.y2f, z: -1591.5, floor: 'FAC_H3_2F', zone: 'FAC_H3_2F', floorNum: 2 };
    if (floorHint === 'FAC_H3_1F' || floorHint === 'FAC_H3_STAIR') return { x: 522.0, y: FAC_H3.y1f, z: -1586.0, floor: 'FAC_H3_1F', zone: 'FAC_H3_1F', floorNum: 1 };
    if (floorHint === 'FAC_H1_2F')  return { x: 522.0, y: FAC_H1.y2f, z: -1708.5, floor: 'FAC_H1_2F', zone: 'FAC_H1_2F', floorNum: 2 };
    if (floorHint === 'FAC_H1_1F' || floorHint === 'FAC_H1_STAIR') return { x: 522.0, y: FAC_H1.y1f, z: -1714.0, floor: 'FAC_H1_1F', zone: 'FAC_H1_1F', floorNum: 1 };
    return { x: TRAM_X + 2.8, y: GROUND_Y + 0.28, z: FAC_ST_Z + 4.5, floor: 'FAC_EXT', zone: 'FAC_EXT', floorNum: 1 };
  }
  // Druzhba Sanatorium & Station 2 recovery (if saved mid-elevator ride -> safely restore to nearest floor landing!)
  if (z < -400.0 || (typeof floorHint === 'string' && floorHint.startsWith('SAN_'))) {
    const directSan = solvePositionHeight(x, z, y);
    if (directSan.ok && !directSan.zone.startsWith('SAN_ELEV_')) {
      return { x, y: directSan.y, z, floor: directSan.floor, zone: directSan.zone, floorNum: directSan.floorNum };
    }
    if (floorHint === 'SAN_RF' || y > SAN_FLOOR_Y['5F'] + 2.5) {
      return { x: SAN_CX - 16.5, y: SAN_FLOOR_Y['RF'], z: SAN_CZ, floor: 'SAN_RF', zone: 'SAN_RF', floorNum: 6 };
    }
    if (floorHint === 'SAN_5F' || y > SAN_FLOOR_Y['4F'] + 2.3) {
      return { x: SAN_CX - 32.5, y: SAN_FLOOR_Y['5F'], z: SAN_CZ, floor: 'SAN_5F', zone: 'SAN_5F_CORR', floorNum: 5 };
    }
    if (floorHint === 'SAN_4F' || y > SAN_FLOOR_Y['3F'] + 3.0) {
      return { x: SAN_CX - 32.5, y: SAN_FLOOR_Y['4F'], z: SAN_CZ, floor: 'SAN_4F', zone: 'SAN_4F_CORR', floorNum: 4 };
    }
    if (floorHint === 'SAN_3F' || y > SAN_FLOOR_Y['2F'] + 2.3) {
      return { x: SAN_CX - 28.8, y: SAN_FLOOR_Y['3F'], z: SAN_CZ, floor: 'SAN_3F', zone: 'SAN_3F_CORR', floorNum: 3 };
    }
    if (floorHint === 'SAN_2F' || y > SAN_FLOOR_Y['1F'] + 12.0) {
      return { x: SAN_CX - 28.8, y: SAN_FLOOR_Y['2F'], z: SAN_CZ, floor: 'SAN_2F', zone: 'SAN_2F_CORR', floorNum: 2 };
    }
    if (floorHint === 'SAN_1F') {
      return { x: SAN_CX - 18.0, y: SAN_FLOOR_Y['1F'], z: SAN_CZ, floor: 'SAN_1F', zone: 'SAN_1F', floorNum: 1 };
    }
    return { x: TRAM_X + 2.8, y: GROUND_Y + 0.28, z: ST2_Z + 4.5, floor: 'SAN_EXT', zone: 'SAN_EXT', floorNum: 1 };
  }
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
    return { x: -0.95, y: 0.0, z: -5.65, floor: '7F', zone: 'ROOM_704', floorNum: 7 };
  }
  if (floorHint === 'STAIR' || (y > LOBBY_1F_Y + 1.0 && y < -1.0)) {
    const fn = computeFloorNumFromY(y);
    const fy = FLOOR_YS[fn - 1];
    return { x: 2.95, y: fy, z: 3.35, floor: fn === 7 ? '7F' : (fn === 1 ? '1F' : 'STAIR'), zone: 'STAIRWELL', floorNum: fn };
  }
  // 1F / Open-World Exterior recovery (including sloped far-left hillside!):
  const isOutdoor = z < -8.6 || Math.abs(x) > 4.5 || z > 6.5;
  if (isOutdoor) {
    const cx = THREE.MathUtils.clamp(x, WORLD_MIN_X + 2.5, WORLD_MAX_X - 2.5);
    const cz = THREE.MathUtils.clamp(z, WORLD_MIN_Z + 2.5, WORLD_MAX_Z - 2.5);
    const groundAtC = getExteriorHeightY(cx, cz);
    const clampedDirect = solvePositionHeight(cx, cz, groundAtC);
    if (clampedDirect.ok) {
      return { x: cx, y: clampedDirect.y, z: cz, floor: '1F', zone: 'EXTERIOR', floorNum: 1 };
    }
    for (const rad of [2.0, 4.0, 7.0, 11.0]) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const tx = THREE.MathUtils.clamp(cx + Math.cos(ang) * rad, WORLD_MIN_X + 2.0, WORLD_MAX_X - 2.0);
        const tz = THREE.MathUtils.clamp(cz + Math.sin(ang) * rad, WORLD_MIN_Z + 2.0, WORLD_MAX_Z - 2.0);
        const res = solvePositionHeight(tx, tz, getExteriorHeightY(tx, tz));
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
  if (isTramZone(zone)) {
    visitedZones.add('MAP_TramAvenue');
    return;
  }
  if (isFactory3Zone(zone)) {
    visitedZones.add('MAP_Factory3');
    visitedZones.add('MAP_' + floor);
    return;
  }
  if (isSanatoriumZone(zone)) {
    visitedZones.add('MAP_Sanatorium');
    visitedZones.add('MAP_' + floor);
    return;
  }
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
    'SouthDanchi_Block_',
    'SouthParking_Car_',
    'NorthLoop_North_',
    'NorthLoop_South_',
    'NorthLoop_Car_',
    'Car_DistantTaillights',
  ];
  const treePrefixes = [
    'Courtyard_DeadTree_',
    'Route_DeadTree_',
    'OpenWorld_Tree_',
    'WestHill_Tree_',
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

  const addedMultiMatGroupPrefixes = [
    'SouthDanchi_Block_',
    'NorthLoop_North_',
    'NorthLoop_South_',
    'SouthParking_Car_',
    'NorthLoop_Car_',
  ];
  const seenAddedNodes = new Set();

  root.updateMatrixWorld(true);
  const extracted = [];
  const box = new THREE.Box3();
  addedSolidCamBoxes.length = 0;

  root.traverse((obj) => {
    // Handle multi-material glTF Groups exported for SouthDanchi (3), NorthLoop (6), and parked cars (18)!
    if (
      addedMultiMatGroupPrefixes.some((p) => obj.name.startsWith(p)) &&
      !seenAddedNodes.has(obj.name) &&
      (obj.isMesh || obj.isGroup || (obj.children && obj.children.length > 0))
    ) {
      seenAddedNodes.add(obj.name);
      box.setFromObject(obj);
      if (Number.isFinite(box.min.x)) {
        const isCar = obj.name.startsWith('SouthParking_Car_') || obj.name.startsWith('NorthLoop_Car_');
        const pad = isCar ? 0.24 : 0.44;
        extracted.push({
          name: obj.name,
          isBuilding: true,
          minX: box.min.x - pad,
          maxX: box.max.x + pad,
          minZ: box.min.z - pad,
          maxZ: box.max.z + pad,
        });
        const camBox = box.clone();
        cameraColBoxes.push(camBox);
        if (!isCar) {
          losWallBoxes.push(camBox);
          addedSolidCamBoxes.push(camBox);
        }
      }
      return;
    }

    if (!obj.isMesh) return;
    if (
      obj.name.endsWith('_Core') ||
      obj.name.endsWith('_UpperCore') ||
      obj.name === 'Pripyat_Unified_UpperDetails' ||
      obj.name === 'Pripyat_Lower_ExteriorEnvelope' ||
      obj.name === 'Pripyat_Side_ExtraDetails'
    ) return;
    if (obj.name.startsWith('Lobby_CeilingLamp_') || obj.name.startsWith('Corridor_CeilingLamp_')) {
      ceilingLampMeshes.push(obj);
    }
    const isBldg = buildingPrefixes.some((p) => obj.name.startsWith(p));
    const isTree = treePrefixes.some((p) => obj.name.startsWith(p));
    const isProp = propPrefixes.some((p) => obj.name.startsWith(p));
    if (!isBldg && !isTree && !isProp) return;

    box.setFromObject(obj);
    if (!Number.isFinite(box.min.x)) return;
    const objCx = (box.min.x + box.max.x) * 0.5;
    const objCz = (box.min.z + box.max.z) * 0.5;
    if (box.min.y > getExteriorHeightY(objCx, objCz) + 2.5) return;

    if (isTree || obj.name.startsWith('Pole_Tram_') || obj.name.startsWith('Pole_Route_') || obj.name.startsWith('Route_StreetLamp_') || obj.name.startsWith('OpenWorld_NorthLamp_') || obj.name.startsWith('Courtyard_StreetLamp_') || obj.name.startsWith('Courtyard_Bollard_') || obj.name.startsWith('Signal_TrafficLight_')) {
      // Exact cylinder footprint (trees: 0.62m trunk radius; poles/lamps/bollards: tight radius) -> rounder, faster, no invisible square corners!
      const cx = (box.min.x + box.max.x) * 0.5;
      const cz = (box.min.z + box.max.z) * 0.5;
      const halfSpan = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * 0.5;
      const tr = isTree ? 0.62 : Math.max(0.24, Math.min(halfSpan + 0.18, 0.58));
      extracted.push({
        name: obj.name,
        shape: 'cyl',
        isBuilding: false,
        cx,
        cz,
        r: tr,
        minX: cx - tr,
        maxX: cx + tr,
        minZ: cz - tr,
        maxZ: cz + tr,
      });
      if (
        obj.name.startsWith('Pole_Tram_') ||
        obj.name.startsWith('Pole_Route_') ||
        obj.name.startsWith('Route_StreetLamp_') ||
        obj.name.startsWith('OpenWorld_NorthLamp_') ||
        obj.name.startsWith('Signal_TrafficLight_')
      ) {
        cameraColBoxes.push(box.clone());
      }
      return;
    }

    const pad = isBldg ? ((obj.name.startsWith('SouthParking_Car_') || obj.name.startsWith('NorthLoop_Car_')) ? 0.24 : 0.44) : (obj.name.startsWith('Courtyard_Playground_') || obj.name.startsWith('Courtyard_Bench_') ? 0.34 : 0.24);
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

// Broad-phase 32m spatial grid + cached subsets (O(1) nearby lookup instead of scanning distant colliders!)
const EXT_GRID_CELL = 32.0;
let _extGrid = null, _extGridLen = -1;
let _camGrid = null, _camGridLen = -1;
let _losGrid = null, _losGridLen = -1;
function buildBoxGrid(items, getMinMax) {
  const g = new Map();
  for (let i = 0; i < items.length; i++) {
    const b = getMinMax(items[i]);
    const ix0 = Math.floor(b.minX / EXT_GRID_CELL);
    const ix1 = Math.floor(b.maxX / EXT_GRID_CELL);
    const iz0 = Math.floor(b.minZ / EXT_GRID_CELL);
    const iz1 = Math.floor(b.maxZ / EXT_GRID_CELL);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const k = `${ix},${iz}`;
        let a = g.get(k);
        if (!a) { a = []; g.set(k, a); }
        a.push(items[i]);
      }
    }
  }
  return g;
}
function queryBoxGrid(grid, px, pz, r) {
  const out = [];
  const seen = new Set();
  const ix0 = Math.floor((px - r) / EXT_GRID_CELL);
  const ix1 = Math.floor((px + r) / EXT_GRID_CELL);
  const iz0 = Math.floor((pz - r) / EXT_GRID_CELL);
  const iz1 = Math.floor((pz + r) / EXT_GRID_CELL);
  for (let ix = ix0; ix <= ix1; ix++) {
    for (let iz = iz0; iz <= iz1; iz++) {
      const a = grid.get(`${ix},${iz}`);
      if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const it = a[k];
        if (seen.has(it)) continue;
        seen.add(it);
        out.push(it);
      }
    }
  }
  return out;
}
let nearbyExtColliders = null;
let nearbyCamBoxes = null;
let nearbyLosBoxes = null;
let _broadPhaseX = 1e9;
let _broadPhaseZ = 1e9;
function refreshBroadPhase(px, pz, force = false) {
  const gridGrew =
    _extGridLen !== exteriorColliders.length ||
    _camGridLen !== cameraColBoxes.length ||
    _losGridLen !== losWallBoxes.length;
  if (!force && !gridGrew && Math.hypot(px - _broadPhaseX, pz - _broadPhaseZ) < 8.0) return;
  _broadPhaseX = px;
  _broadPhaseZ = pz;
  if (_extGridLen !== exteriorColliders.length) {
    _extGridLen = exteriorColliders.length;
    _extGrid = buildBoxGrid(exteriorColliders, (c) => c);
  }
  if (_camGridLen !== cameraColBoxes.length) {
    _camGridLen = cameraColBoxes.length;
    _camGrid = buildBoxGrid(cameraColBoxes, (b) => ({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z }));
  }
  if (_losGridLen !== losWallBoxes.length) {
    _losGridLen = losWallBoxes.length;
    _losGrid = buildBoxGrid(losWallBoxes, (b) => ({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z }));
  }
  nearbyExtColliders = queryBoxGrid(_extGrid, px, pz, 26.0);
  nearbyCamBoxes = queryBoxGrid(_camGrid, px, pz, 24.0);
  nearbyLosBoxes = queryBoxGrid(_losGrid, px, pz, 24.0);
}

function buildCameraCollidersFromMapData(data) {
  if (!data || !Array.isArray(data.colBoxes)) return;
  for (const c of data.colBoxes) {
    // Skip old narrow stairwell boxes & old walls replaced by enlarged Building 12 stairwell!
    if (c.name.startsWith('COL_Stair_Ramp') || c.name.startsWith('COL_Stair_HalfLand') || c.name.startsWith('COL_Stair_ShaftWall')) continue;
    if (c.name === 'COL_7F_Wall_CorrSouthE' || c.name === 'COL_1F_Wall_LobbyE') continue;
    if (c.name.startsWith('COL_Courtyard_Bench') || c.name.startsWith('COL_Courtyard_Seesaw')) continue;
    if (c.name === 'COL_Building_ExtEast') {
      // Split around enlarged stairwell (X: 0..6.15, Z: 2.52..9.75) so East Flight A (X: 3.1..5.95) NEVER hits the old X=4.4 wall!
      const bNorth = new THREE.Box3(new THREE.Vector3(c.minX, c.minY, c.minZ), new THREE.Vector3(c.maxX, c.maxY, 2.52));
      const bEast  = new THREE.Box3(new THREE.Vector3(6.20,   c.minY, 2.40),   new THREE.Vector3(c.maxX, c.maxY, c.maxZ));
      cameraColBoxes.push(bNorth, bEast);
      losWallBoxes.push(bNorth, bEast);
      continue;
    }
    const b = new THREE.Box3(
      new THREE.Vector3(c.minX, c.minY, c.minZ),
      new THREE.Vector3(c.maxX, c.maxY, c.maxZ)
    );
    cameraColBoxes.push(b);
    if (!c.name.includes('_Floor_') && !c.name.includes('_Ground')) {
      losWallBoxes.push(b);
    }
  }
  // Trimmed 7F Corridor South-East wall (X: 6.20..17.50) & 1F Lobby East wall (Z: -8.50..2.58)
  const corrSE = new THREE.Box3(new THREE.Vector3(6.18, 0.0, 2.52), new THREE.Vector3(17.7, 2.75, 2.85));
  const lobE   = new THREE.Box3(new THREE.Vector3(4.15, LOBBY_1F_Y, -8.55), new THREE.Vector3(4.52, LOBBY_1F_Y + 2.75, 2.58));
  cameraColBoxes.push(corrSE, lobE);
  losWallBoxes.push(corrSE, lobE);

  // Explicit 7F Corridor/Room ceiling & 1F Lobby ceiling (STOPPING at Z = 2.60 so Stairwell Shaft stays OPEN!)
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-18.2, 2.65, -8.6), new THREE.Vector3(18.2, 3.45, 2.60)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-4.6, LOBBY_1F_Y + 2.65, -8.6), new THREE.Vector3(4.6, LOBBY_1F_Y + 3.45, 2.60)));

  // Enlarged Stairwell (X: -0.25..6.15, Z: 2.55..9.75) floor landings, half-landings, sloped flights, center divider & outer walls!
  for (let k = 0; k < FLOOR_YS.length; k++) {
    const fy = FLOOR_YS[k];
    if (k >= 1) {
      cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-0.30, fy - 0.28, 2.48), new THREE.Vector3(6.20, fy + 0.02, 4.38)));
    }
    if (k < FLOOR_YS.length - 1) {
      const hy = fy + STORY_H * 0.5;
      cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-0.30, hy - 0.28, 7.82), new THREE.Vector3(6.20, hy + 0.02, 9.80)));
      // Finer 12-step solid slab colliders along sloped East Flight A & West Flight B so camera NEVER clips overhead/underlying steps!
      const steps = 12;
      const z0F = 4.35, z1F = 7.85;
      const dz = (z1F - z0F) / steps;
      for (let s = 0; s < steps; s++) {
        const zs0 = z0F + s * dz - 0.03;
        const zs1 = z0F + (s + 1) * dz + 0.03;
        const tm = (s + 0.5) / steps;
        const yEast = fy + tm * (STORY_H * 0.5);
        const yWest = fy + STORY_H * 0.5 + (1.0 - tm) * (STORY_H * 0.5);
        cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(3.06, yEast - 0.34, zs0), new THREE.Vector3(6.15, yEast - 0.03, zs1)));
        cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-0.25, yWest - 0.34, zs0), new THREE.Vector3(2.84, yWest - 0.03, zs1)));
      }
    }
  }
  // Central stairwell divider / steel handrail column between West Flight B and East Flight A
  const stCenterRail = new THREE.Box3(new THREE.Vector3(2.80, LOBBY_1F_Y, 4.35), new THREE.Vector3(3.10, 3.10, 7.85));
  cameraColBoxes.push(stCenterRail);
  losWallBoxes.push(stCenterRail);
  const stWallS = new THREE.Box3(new THREE.Vector3(-0.65, LOBBY_1F_Y, 9.75), new THREE.Vector3(6.55, 10.5, 10.18));
  const stWallW = new THREE.Box3(new THREE.Vector3(-0.58, LOBBY_1F_Y, 2.55), new THREE.Vector3(-0.25, 10.5, 10.10));
  const stWallE = new THREE.Box3(new THREE.Vector3( 6.15, LOBBY_1F_Y, 2.52), new THREE.Vector3( 6.52, 10.5, 10.10));
  cameraColBoxes.push(stWallS, stWallW, stWallE);
  losWallBoxes.push(stWallS, stWallW, stWallE);

  // Intermediate 2F..6F stairwell North partition walls so camera & LOS stay strictly inside enlarged stairwell!
  const midNorthWall = new THREE.Box3(new THREE.Vector3(-0.35, LOBBY_1F_Y + 2.7, 2.30), new THREE.Vector3(6.20, -0.15, 2.56));
  cameraColBoxes.push(midNorthWall);
  losWallBoxes.push(midNorthWall);
  // Room 704 back wall solid left/right flanks + doorway header lintel (leaving X[-0.55..+0.55], Y[0..2.08] open!)
  const wBackL = new THREE.Box3(new THREE.Vector3(-3.45, 0.0, -0.02), new THREE.Vector3(-0.55, 2.95, 0.48));
  const wBackR = new THREE.Box3(new THREE.Vector3( 0.55, 0.0, -0.02), new THREE.Vector3( 3.45, 2.95, 0.48));
  const wBackH = new THREE.Box3(new THREE.Vector3(-0.60, 2.08, -0.02), new THREE.Vector3( 0.60, 2.95, 0.48));
  cameraColBoxes.push(wBackL, wBackR, wBackH);
  losWallBoxes.push(wBackL, wBackR);
  // Room 704 exterior front wall pier flanks
  const wL = new THREE.Box3(new THREE.Vector3(-3.5, 0.0, -8.55), new THREE.Vector3(-2.62, 3.2, -7.95));
  const wR = new THREE.Box3(new THREE.Vector3( 1.88, 0.0, -8.55), new THREE.Vector3( 3.50, 3.2, -7.95));
  const wT = new THREE.Box3(new THREE.Vector3(-3.5, 2.75, -8.55), new THREE.Vector3( 3.50, 3.3, -7.95));
  cameraColBoxes.push(wL, wR, wT);
  losWallBoxes.push(wL, wR);
  // 1F Lobby Blue Cluster Mailboxes & East Bulletin/Poster Wall volumes
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(-4.45, LOBBY_1F_Y, -4.65), new THREE.Vector3(-3.76, LOBBY_1F_Y + 2.35, -1.45)));
  cameraColBoxes.push(new THREE.Box3(new THREE.Vector3(4.06, LOBBY_1F_Y, -4.10), new THREE.Vector3(4.45, LOBBY_1F_Y + 2.35, 0.10)));
  // Station 1, Station F, and Station 2 Shelter rear/side walls & canopy roofs so camera NEVER clips behind station walls!
  for (const stZ of [ST1_Z, FAC_ST_Z, ST2_Z]) {
    const stRear = new THREE.Box3(new THREE.Vector3(326.32, GROUND_Y - 0.2, stZ - 6.8), new THREE.Vector3(327.55, GROUND_Y + 3.8, stZ + 6.8));
    const stRoof = new THREE.Box3(new THREE.Vector3(323.20, GROUND_Y + 2.95, stZ - 6.8), new THREE.Vector3(327.55, GROUND_Y + 3.85, stZ + 6.8));
    cameraColBoxes.push(stRear, stRoof);
    losWallBoxes.push(stRear);
  }
  refreshBroadPhase(playerRoot.position.x, playerRoot.position.z, true);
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
    case 'TRAM_CABIN': {
      const tr = (typeof tramSan !== 'undefined' && tramSan) ? tramSan.tram : null;
      const toSt = tr ? (TRAM_STOPS[tr.targetStop] || TRAM_STOPS[1]) : TRAM_STOPS[1];
      const remKm = tr ? Math.abs(toSt.km - tr.progressKm) : 0;
      return `1986 — 8番路面電車 127号車（→ ${toSt.name} 残り${remKm.toFixed(2)}km）`;
    }
    case 'FAC_EXT':           return '1986 — 第3工場（ЗАВОД №3）// 屋外ヤード';
    case 'FAC_H3_1F':         return '1986 — 第3工場 // 第3作業場（ЦЕХ №3）1F';
    case 'FAC_H3_STAIR':      return '1986 — 第3工場 // 第3作業場 階段';
    case 'FAC_H3_2F':         return '1986 — 第3工場 // 第3作業場 2Fキャットウォーク';
    case 'FAC_BRIDGE':        return '1986 — 第3工場 // サイロ空中連絡橋';
    case 'FAC_SILO_STAIR':    return '1986 — 第3工場 // サイロ昇降階段';
    case 'FAC_SILO_TOP':      return '1986 — 第3工場 // 大型サイロ上部通路 (42.5m)';
    case 'FAC_H1_1F':         return '1986 — 第3工場 // 第1作業場（ЦЕХ №1）1F';
    case 'FAC_H1_STAIR':      return '1986 — 第3工場 // 第1作業場 階段';
    case 'FAC_H1_2F':         return '1986 — 第3工場 // 第1作業場 2Fキャットウォーク';
    case 'FAC_TOWER':         return '1986 — 第3工場 // 鋼製トラス展望塔';
    case 'SAN_EXT':           return '1986 — 円盤療養所前駅 // 丘の雪道';
    case 'SAN_1F':            return '1986 — 円盤療養所 // 1F 大ロビー';
    case 'SAN_ELEV_CENTRAL':  return `1986 — 円盤療養所 // 中央エレベーター (${state.floor.replace('SAN_', '')})`;
    case 'SAN_2F_CORR':       return '1986 — 円盤療養所 // 2F 下層円形廊下';
    case 'SAN_3F_CORR':       return '1986 — 円盤療養所 // 3F 下層円形廊下';
    case 'SAN_4F_CORR':       return '1986 — 円盤療養所 // 4F 上層円形廊下';
    case 'SAN_5F_CORR':       return '1986 — 円盤療養所 // 5F 上層円形廊下';
    case 'SAN_2F_BALC':       return '1986 — 円盤療養所 // 2F バルコニー';
    case 'SAN_3F_BALC':       return '1986 — 円盤療養所 // 3F バルコニー';
    case 'SAN_4F_BALC':       return '1986 — 円盤療養所 // 4F 上層バルコニー';
    case 'SAN_5F_BALC':       return '1986 — 円盤療養所 // 5F 上層バルコニー';
    case 'SAN_RF':            return '1986 — 円盤療養所 // RF 雪の屋上展望';
    case 'EXTERIOR': {
      const px = playerRoot.position.x;
      const pz = playerRoot.position.z;
      if (px > TRAM_X - 35.0 && pz > -115.0 && pz < -10.0) return '1986 — TRAM AVENUE // LINE 8 (#127)';
      if (px < -58.0 && pz < -78.0)                        return '1986 — PRIPYAT WEST HILLSIDE';
      if (px >= -38.0 && px <= 38.0 && pz >= 14.0 && pz <= 126.0) return '1986 — 南団地（13・14・15号棟）';
      if (px >= 68.0 && px <= 248.0 && pz >= -138.0 && pz <= -54.0) return '1986 — 北ループ通り団地（6棟）';
      if (pz < -130.0 && px < 10.0)                        return '1986 — 16F 団地 前';
      if (pz < -130.0 && px >= 10.0 && px < 90.0)          return '1986 — 9F 長大団地 前';
      if (pz < -78.0)                                      return '1986 — PRIPYAT NORTH AVENUE';
      if (px > 30.0 && pz > -52.0 && pz < 4.0)             return '1986 — PRIPYAT EAST ROAD → TRAM';
      if (px < -30.0 || pz > -8.0 || px > 30.0)            return '1986 — PRIPYAT OUTSKIRTS';
      return '1986 — BLDG 12 COURTYARD';
    }
    default: {
      if (typeof zone === 'string' && /^SAN_[2-5]F_R/.test(zone)) return `1986 — 円盤療養所 // ${zone.slice(4, 6)} ${zone.slice(8)}号室`;
      return '1986 — BUILDING 12';
    }
  }
}

function getCurrentObjectiveText() {
  const hasReachedOutside = visitedZones.has('MAP_Courtyard') || visitedZones.has('MAP_EastRoad') || visitedZones.has('MAP_TramAvenue') || state.evacMapRecorded;
  const hasReachedLobby1F = hasReachedOutside || visitedZones.has('MAP_1F_Lobby');
  const hasLeftRoom704    = hasReachedLobby1F || visitedZones.has('MAP_7F_Corridor') || visitedZones.has('MAP_7F_Stairwell');

  if (state.zone === 'ROOM_704') {
    if (hasReachedOutside) {
      return `プリピャチ市街・団地・路面電車を探索（現在 704号室／調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    }
    if (hasLeftRoom704) {
      return `7F廊下へ戻り、中央階段から1Fロビーへ降りる（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    }
    return '704号室のドアから7F廊下へ';
  }
  if (state.zone === 'CORRIDOR_7F') {
    if (hasReachedOutside) {
      return `中央階段から1F・屋外へ戻る（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    }
    return '中央階段（704向かい右奥）を歩いて1Fへ降りる';
  }
  if (state.zone === 'STAIRWELL') {
    if (state.floorNum > 1) {
      return `中央階段を歩いて1Fロビーへ（現在 ${state.floorNum}F → 1F／西側が下り階段）`;
    }
    if (hasReachedOutside) {
      return `1Fロビー・屋外または上階を探索（現在 1F階段／調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    }
    return '1Fロビーへ出て避難経路図と正面出口を確認';
  }
  if (state.zone === 'LOBBY_1F') {
    if (!state.evacMapRecorded) {
      return '東壁の避難経路図を調べ、正面出口（ВЫХОД）から中庭へ';
    }
    if (hasReachedOutside) {
      return `正面出口から中庭・16F/9F団地・路面電車へ（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    }
    return '正面出口（ВЫХОД）から中庭へ出る';
  }
  if (isDanchi16Zone(state.zone)) {
    if (state.zone === 'DANCHI16_1F') return `16F団地1Fを探索／北奥の階段から2F・3Fへ（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    if (state.zone === 'DANCHI16_STAIR') return `16F団地 中央階段を移動中（現在 ${state.floorNum}F／1F〜3F移動可）`;
    if (state.zone === 'DANCHI16_2F_CORR') return `16F団地2F廊下を探索（201・202号室入室可／階段で3Fへ）`;
    if (state.zone === 'DANCHI16_3F_CORR') return `16F団地3F廊下を探索（301号室から9F長大団地・雪原を眺望可）`;
    return `16F団地 廃室を調査中（[Tab] 16F団地マップ／調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
  }
  if (isTramZone(state.zone) && typeof tramSan !== 'undefined' && tramSan) {
    const tr = tramSan.tram;
    const curSt = TRAM_STOPS[tr.currentStop] || TRAM_STOPS[0];
    const nextSt = TRAM_STOPS[tr.targetStop] || TRAM_STOPS[1];
    const remKm = Math.abs(nextSt.km - tr.progressKm);
    if (tr.phase.startsWith('DWELL_')) {
      const contHint = tr.currentStop === 1 ? `／[R] ${nextSt.name}へ続行／[T] 行先切替` : `／[R] ${nextSt.name}へ発車`;
      return `${curSt.name}駅 到着（ドア開・停車中）— [E] 降車${contHint}`;
    }
    if (tr.phase.startsWith('BOARDED_') || tr.phase.startsWith('BELL_')) {
      const flipHint = (tr.currentStop === 1 && tr.phase.startsWith('BOARDED_')) ? '（[T]で行先切替可）' : '';
      return `8番路面電車 127号車 — まもなく ${nextSt.name} へ発車します${flipHint}`;
    }
    return `8番路面電車 127号車 乗車中 — 次の駅：${nextSt.name}（残り ${remKm.toFixed(2)} km）`;
  }
  if (isFactory3Zone(state.zone)) {
    if (state.zone === 'FAC_EXT') {
      const distH3 = Math.max(0, Math.round(Math.hypot(522.0 - playerRoot.position.x, FAC_H3.z0 - playerRoot.position.z)));
      return distH3 > 20
        ? `第3工場（ЗАВОД №3）を探索中 — 第3作業場（ЦЕХ №3）シャッター入口まで約${distH3}m（[Tab] 第3工場マップ）`
        : `第3作業場（ЦЕХ №3）正面入口 — 開いたシャッターから1F・2F・サイロ連絡橋へ進入可（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    }
    if (state.zone === 'FAC_H3_1F')      return `第3作業場 1Fを探索中 — 南東の鉄骨階段から2Fキャットウォーク・サイロ連絡橋へ（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    if (state.zone === 'FAC_H3_STAIR')   return `第3作業場 鉄骨階段を昇降中（1F ⇄ 2Fキャットウォーク）`;
    if (state.zone === 'FAC_H3_2F')      return `第3作業場 2Fキャットウォーク — 東壁「ВЫХОД」からサイロ空中連絡橋へ渡れます`;
    if (state.zone === 'FAC_BRIDGE')     return `サイロ空中連絡橋を移動中 — 東端の階段から地上42.5m大型サイロ上部へ昇降可`;
    if (state.zone === 'FAC_SILO_STAIR') return `大型サイロ昇降階段を移動中（空中連絡橋 ⇄ 地上42.5m上部通路）`;
    if (state.zone === 'FAC_SILO_TOP')   return `大型サイロ上部通路（地上42.5m）— 全10基のサイロと128m双子大煙突を展望（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    if (state.zone === 'FAC_H1_1F')      return `第1作業場（ЦЕХ №1）1Fを探索中 — 北東階段から2Fキャットウォークへ（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    if (state.zone === 'FAC_H1_STAIR')   return `第1作業場 鉄骨階段を昇降中（1F ⇄ 2Fキャットウォーク）`;
    if (state.zone === 'FAC_H1_2F')      return `第1作業場 2Fキャットウォークを探索中（[Tab] 第3工場マップ）`;
    if (state.zone === 'FAC_TOWER')      return `鋼製トラス展望塔を昇降中 — 地上30mデッキから128m双子煙突と工場全景を展望`;
  }
  if (isSanatoriumZone(state.zone)) {
    if (state.zone === 'SAN_EXT') {
      const distSan = Math.max(0, Math.round(Math.hypot((SAN_CX - 36.0) - playerRoot.position.x, SAN_CZ - playerRoot.position.z)));
      return distSan > 14
        ? `丘の雪道を登り円盤療養所へ（建物入口まで残り約${distSan}m／復路電車で帰還可）`
        : `円盤療養所 正面入口 — 階段から1F大ロビーへ入室可能（調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
    }
    if (state.zone === 'SAN_ELEV_CENTRAL') {
      return `中央エレベーター搭乗中 — [1-6] で行き先階（1F〜5F・RF屋上）を選択`;
    }
    return `円盤療養所を探索中（[Tab] 円盤療養所マップ／中央エレベーターで1F〜RF移動可／調査 ${examinedSet.size}/${TOTAL_EXAMINABLE}）`;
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
    return `8番路面電車（127号車）— ホームのドア横から [E] で乗車（第3工場前 2.5km・円盤療養所 5.0km）`;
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

const VALID_SAVE_FLOORS = new Set([
  '7F', '1F', 'STAIR', '16F_1F', '16F_STAIR', '16F_2F', '16F_3F', '9F_1F', '9F_STAIR', '9F_2F',
  'SAN_EXT', 'SAN_1F', 'SAN_2F', 'SAN_3F', 'SAN_4F', 'SAN_5F', 'SAN_RF',
  'FAC_EXT', 'FAC_H3_1F', 'FAC_H3_STAIR', 'FAC_H3_2F', 'FAC_BRIDGE', 'FAC_SILO', 'FAC_H1_1F', 'FAC_H1_STAIR', 'FAC_H1_2F', 'FAC_TOWER',
  'TRAM'
]);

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

function saveGameState(force = false, isUnload = false) {
  if (!state.started || state.adminMode) return;
  const now = performance.now();
  if (!force && now - state.lastAutoSaveAt < 2500) return;
  // Prevent idle/stale/background tabs from rolling back newer progress saved by another tab!
  if (isUnload) {
    if (!state.sessionDirty) return;
    try {
      const existingRaw = window.localStorage.getItem(SAVE_KEY);
      if (existingRaw) {
        const ex = JSON.parse(existingRaw);
        if (ex && typeof ex.savedAt === 'number' && ex.savedAt > (state.lastSavedAt || 0)) {
          return;
        }
      }
    } catch {}
  }
  state.lastAutoSaveAt = now;
  const saveTs = Date.now();
  state.lastSavedAt = saveTs;
  state.sessionDirty = true;
  try {
    const payload = {
      version: SAVE_VERSION,
      savedAt: saveTs,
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
  } else if (save.floor === 'TRAM' || save.zone === 'TRAM_CABIN') {
    zLabel = '8番路面電車 (最寄り駅復帰)';
  } else if (isFactory3Zone(save.zone) || (typeof save.floor === 'string' && save.floor.startsWith('FAC_'))) {
    const fMap = {
      FAC_EXT: '第3工場 屋外ヤード (2.5km)',
      FAC_H3_1F: '第3工場 ЦЕХ №3 (1F)', FAC_H3_STAIR: '第3工場 ЦЕХ №3 (階段)', FAC_H3_2F: '第3工場 ЦЕХ №3 (2F)',
      FAC_BRIDGE: '第3工場 サイロ連絡橋', FAC_SILO: '第3工場 サイロ上部 (42.5m)',
      FAC_H1_1F: '第3工場 ЦЕХ №1 (1F)', FAC_H1_STAIR: '第3工場 ЦЕХ №1 (階段)', FAC_H1_2F: '第3工場 ЦЕХ №1 (2F)',
      FAC_TOWER: '第3工場 トラス展望塔',
    };
    zLabel = fMap[save.floor] || '第3工場 (ЗАВОД №3)';
  } else if (isSanatoriumZone(save.zone) || (typeof save.floor === 'string' && save.floor.startsWith('SAN_'))) {
    const sfl = typeof save.floor === 'string' ? save.floor.replace('SAN_', '') : 'EXT';
    zLabel = sfl === 'EXT' ? '円盤療養所前駅 (5.0km)' : `円盤療養所 (${sfl})`;
  } else if (save.zone === 'EXTERIOR') {
    if (sx > TRAM_X - 35.0 && sz > -115.0 && sz < -10.0) zLabel = 'TRAM AVENUE (#127)';
    else if (sx < -58.0 && sz < -78.0)                   zLabel = 'PRIPYAT WEST HILLSIDE';
    else if (sx >= -38.0 && sx <= 38.0 && sz >= 14.0 && sz <= 126.0) zLabel = '南団地 (13-15号棟)';
    else if (sx >= 68.0 && sx <= 248.0 && sz >= -138.0 && sz <= -54.0) zLabel = '北ループ通り団地';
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
  syncPs2FilterUI();
  hudLight.textContent = 'LIGHT: ' + (state.flashlightOn ? 'ON' : 'OFF');
  if (btnTouchLight) btnTouchLight.classList.toggle('active', state.flashlightOn);
  foundCountEl.textContent = String(examinedSet.size);
  syncMapStatusUI();
  syncAudioButtonsUI();
  syncAdminBadgeUI();
  if (hudLocText) hudLocText.textContent = getZoneDisplayName(state.zone);
  updateObjectiveHUD();
}

function resetGameToNewState() {
  examinedSet.clear();
  visitedZones.clear();
  visitedZones.add('MAP_7F_Room704');
  state.evacMapRecorded = false;
  state.adminMode = false;
  state.adminSpeedIdx = 2;
  state.teleportOpen = false;
  state.teleportPrevOrigin = null;
  if (teleportModal) teleportModal.classList.add('hidden');
  state.floor = '7F';
  state.floorNum = 7;
  state.zone = 'ROOM_704';
  state.camModeIdx = 0;
  state.ps2Filter = true;
  state.flashlightOn = false;
  state.autoRun = false;
  state.shiftHeld = false;
  state.doubleTapRun = false;
  state.portalCooldown = 0;
  playerRoot.position.set(-0.95, 0.0, -5.65);
  state.yaw = Math.PI * 0.88;
  playerRoot.rotation.y = state.yaw;
  state.camOrbitYaw = 0.18;
  state.camOrbitPitch = 0.22;
  state.camDist = 2.45;
  state.camActualDist = 2.45;
  if (typeof tramSan !== 'undefined' && tramSan) {
    tramSan.dockTramAtNearestStation('ROOM_704', -5.65);
  }
  refreshBroadPhase(-0.95, -5.65, true);
  if (btnTouchRun) btnTouchRun.classList.remove('active');
  applySavedSettingsToHUD();
}

function restoreFromSaveData(save) {
  state.adminMode = false;
  state.adminSpeedIdx = 2;
  state.teleportOpen = false;
  state.teleportPrevOrigin = null;
  if (teleportModal) teleportModal.classList.add('hidden');
  examinedSet.clear();
  if (Array.isArray(save.examined)) {
    for (const id of save.examined) {
      // Tram #127 is ride-only: drop legacy INV_14 / TRAM_127 entries so totals never exceed 34/34!
      if (id === 'TRAM_127' || id === 'INV_14') continue;
      examinedSet.add(id);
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
  if (isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone) || (state.zone === 'EXTERIOR' && safe.z < -80)) {
    ensureDanchiInteriorsLoaded();
  }
  if (state.zone === 'EXTERIOR' || isSanatoriumZone(state.zone) || isFactory3Zone(state.zone) || isTramZone(state.zone)) {
    if (typeof tramSan !== 'undefined' && tramSan) tramSan.loadDynamicTram();
  }
  if (typeof tramSan !== 'undefined' && tramSan) {
    // Always dock tram cleanly at nearest station with doors open so saved tram state NEVER breaks!
    tramSan.dockTramAtNearestStation(state.zone, safe.z);
    if (isSanatoriumZone(state.zone)) tramSan.ensureSanatoriumLoaded();
    if (isFactory3Zone(state.zone) && typeof factory3Sys !== 'undefined' && factory3Sys) factory3Sys.ensureFactory3Loaded();
  }
  refreshBroadPhase(safe.x, safe.z, true);
  markVisitedZone(safe.x, safe.z, state.floor, state.zone);
  state.yaw = Number.isFinite(save.yaw) ? save.yaw : Math.PI;
  playerRoot.rotation.y = state.yaw;
  state.camOrbitYaw = Number.isFinite(save.camOrbitYaw) ? save.camOrbitYaw : 0.18;
  state.camOrbitPitch = Number.isFinite(save.camOrbitPitch) ? THREE.MathUtils.clamp(save.camOrbitPitch, -0.58, 1.32) : 0.20;
  state.camModeIdx = Number.isInteger(save.camModeIdx) && save.camModeIdx >= 0 && save.camModeIdx < CAM_MODES.length ? save.camModeIdx : 0;
  state.ps2Filter = typeof save.ps2Filter === 'boolean' ? save.ps2Filter : true;
  state.flashlightOn = !!save.flashlightOn;
  state.autoRun = false;
  state.shiftHeld = false;
  state.doubleTapRun = false;
  state.portalCooldown = 1.0;
  state.lastSavedAt = typeof save.savedAt === 'number' ? save.savedAt : Date.now();
  state.sessionDirty = false;
  if (typeof save.muted === 'boolean') {
    audio.setMuted(save.muted);
  }
  applyRenderResolution();
  applySavedSettingsToHUD();
  showMapToast(state.ps2Filter ? 'PS2フィルター: ON（[P]キーでOFFに切替できます）' : 'PS2フィルター: OFF（[P]キーでONに戻せます）');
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
    `;
    card.addEventListener('click', () => {
      if (cfg.id === selectedCharId && charLoaded) return;
      selectCharacter(cfg.id);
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
  // Purge ALL previous children from playerRoot so two character models can NEVER overlap or mismatch!
  while (playerRoot.children.length > 0) {
    playerRoot.remove(playerRoot.children[0]);
  }

  activeCharCfg = cfg;
  selectedCharId = cfg.id;
  charModel = entry.scene;
  _fpHeadHidden = false;
  _lastCharOpacity = 1.0;
  bones = entry.bones;
  idleBoneQuats = entry.idleBoneQuats;
  boneAxes = entry.boneAxes;
  mixer = entry.mixer;
  standUpAction = entry.standUpAction;
  uprightGroundedY = entry.uprightGroundedY;
  charSoleSamples = entry.soleSamples || [];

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

  // Normalize ALL 4 characters into a 100% SYMMETRIC, ANATOMICALLY NEUTRAL arms-at-sides standing pose
  // BEFORE sampling charIdleQuats & charBoneAxes!
  // Eliminates Zombie Stand-Up asymmetric arm bias AND T-pose/A-pose sideways windmill flapping on EVERY rig!
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _vCur = new THREE.Vector3();
  const _qFix = new THREE.Quaternion();
  const _qPar = new THREE.Quaternion();
  const _qBoneW = new THREE.Quaternion();

  function findB(shortNm) {
    return charBones['mixamorig' + shortNm] || charBones['mixamorig:' + shortNm] || charBones[shortNm] || null;
  }
  function alignBoneToWorldDir(boneShort, childShort, targetDirWorld) {
    const b = findB(boneShort);
    const ch = findB(childShort);
    if (!b || !ch || !b.parent) return;
    tempRoot.updateMatrixWorld(true);
    b.getWorldPosition(_pA);
    ch.getWorldPosition(_pB);
    _vCur.subVectors(_pB, _pA);
    if (_vCur.lengthSq() < 1e-6) return;
    _vCur.normalize();
    _qFix.setFromUnitVectors(_vCur, targetDirWorld.clone().normalize());
    b.parent.getWorldQuaternion(_qPar);
    b.getWorldQuaternion(_qBoneW);
    // New bone world quat = qFix * qBoneW -> local quat = inv(qPar) * qFix * qBoneW
    b.quaternion.copy(_qPar).invert().multiply(_qFix).multiply(_qBoneW).normalize();
    tempRoot.updateMatrixWorld(true);
  }

  // Level torso & shoulders upright for SURVIVOR 01 (removes residual zombie lean/hunch from standUp frame 4.92)
  if (cfg.hasWakeup) {
    alignBoneToWorldDir('Spine',         'Spine2',   new THREE.Vector3( 0.0,  1.0,  0.02));
    alignBoneToWorldDir('Neck',          'Head',     new THREE.Vector3( 0.0,  1.0,  0.02));
    alignBoneToWorldDir('LeftShoulder',  'LeftArm',  new THREE.Vector3( 0.98, -0.16, 0.0));
    alignBoneToWorldDir('RightShoulder', 'RightArm', new THREE.Vector3(-0.98, -0.16, 0.0));
  }
  // Symmetrical relaxed arms hanging cleanly straight down at the sides (slightly inward-relaxed, NEVER flared sideways!)
  alignBoneToWorldDir('LeftArm',      'LeftForeArm',  new THREE.Vector3( 0.09, -0.994, 0.03));
  alignBoneToWorldDir('RightArm',     'RightForeArm', new THREE.Vector3(-0.09, -0.994, 0.03));
  alignBoneToWorldDir('LeftForeArm',  'LeftHand',     new THREE.Vector3( 0.03, -0.995, 0.09));
  alignBoneToWorldDir('RightForeArm', 'RightHand',    new THREE.Vector3(-0.03, -0.995, 0.09));

  // Capture symmetric upright idle quaternions AND exact world-to-bone-local axes (+X=Left, +Y=Up, +Z=Forward)!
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

  // Measure EXACT skinned shoe-sole lowest vertex Y in neutral standing pose + cache sole sample vertices for live grounding!
  tempRoot.updateMatrixWorld(true);
  const skinnedMeshes = [];
  model.traverse((obj) => {
    if (obj.isSkinnedMesh && obj.geometry && obj.geometry.attributes.position) {
      if (obj.skeleton) obj.skeleton.update();
      skinnedMeshes.push(obj);
    }
  });
  let skinnedMinY = Infinity;
  const _vS = new THREE.Vector3();
  for (const sm of skinnedMeshes) {
    const cnt = sm.geometry.attributes.position.count;
    for (let i = 0; i < cnt; i++) {
      sm.getVertexPosition(i, _vS);
      _vS.applyMatrix4(sm.matrixWorld);
      if (_vS.y < skinnedMinY) skinnedMinY = _vS.y;
    }
  }
  const soleSamples = [];
  if (Number.isFinite(skinnedMinY)) {
    const leftCands = [];
    const rightCands = [];
    for (const sm of skinnedMeshes) {
      const cnt = sm.geometry.attributes.position.count;
      for (let i = 0; i < cnt; i++) {
        sm.getVertexPosition(i, _vS);
        _vS.applyMatrix4(sm.matrixWorld);
        if (_vS.y <= skinnedMinY + 0.028) {
          const rec = { mesh: sm, index: i, x: _vS.x, y: _vS.y, z: _vS.z };
          if (_vS.x >= 0) leftCands.push(rec);
          else rightCands.push(rec);
        }
      }
    }
    const pickSoleVerts = (cands) => {
      if (!cands.length) return [];
      cands.sort((a, b) => a.y - b.y);
      const pool = cands.slice(0, Math.min(64, cands.length));
      let minZ = pool[0], maxZ = pool[0], minX = pool[0], maxX = pool[0];
      for (const c of pool) {
        if (c.z < minZ.z) minZ = c;
        if (c.z > maxZ.z) maxZ = c;
        if (c.x < minX.x) minX = c;
        if (c.x > maxX.x) maxX = c;
      }
      const picked = [];
      for (const c of [pool[0], minZ, maxZ, minX, maxX, pool[Math.floor(pool.length * 0.5)]]) {
        if (c && !picked.includes(c)) picked.push(c);
      }
      return picked.map(({ mesh, index }) => ({ mesh, index }));
    };
    soleSamples.push(...pickSoleVerts(leftCands), ...pickSoleVerts(rightCands));
  }
  let groundedY = 0.0;
  if (Number.isFinite(skinnedMinY)) {
    groundedY = -skinnedMinY - 0.004;
  } else {
    const box = new THREE.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) {
      groundedY = -box.min.y - 0.004;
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
    soleSamples,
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
let danchiInteriorsRoot = null;
const danchiReadyCallbacks = [];
function flushDanchiReadyCallbacks() {
  while (danchiReadyCallbacks.length > 0) {
    const cb = danchiReadyCallbacks.shift();
    try { if (typeof cb === 'function') cb(); } catch (e) { console.warn('danchiReady callback warning:', e); }
  }
}
function ensureDanchiInteriorsLoaded(onReady) {
  if (danchiInteriorsState === 'loaded') {
    if (typeof onReady === 'function') onReady();
    return;
  }
  if (typeof onReady === 'function') danchiReadyCallbacks.push(onReady);
  if (danchiInteriorsState !== 'idle') return;
  danchiInteriorsState = 'loading';
  loader.load('./assets/danchi_interiors.glb?v=20270102v3', (gltf) => {
    const root = gltf.scene;
    danchiInteriorsRoot = root;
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
        if (m.name === 'Mat_Danchi_EvacBoard') {
          m.side = THREE.FrontSide;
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
    flushDanchiReadyCallbacks();
  }, undefined, (err) => {
    console.warn('danchi_interiors.glb load warning:', err);
    danchiInteriorsState = 'idle';
    danchiReadyCallbacks.length = 0;
  });
}

const factory3Sys = createFactory3System({ scene, loader, cameraColBoxes, losWallBoxes });
const tramSan = createTramAndSanatoriumSystem({
  scene,
  loader,
  audio,
  onNeedFactory3: () => factory3Sys.ensureFactory3Loaded(),
});
// NOTE: Lazy-loaded! tram127_dynamic.glb, danchi_interiors.glb, factory3_zone.glb & sanatorium_zone.glb load ONLY when needed!

// LOD & Zone-Culling Registries (populated on pripyat_world.glb load!)
let pripyatWorldRoot = null;
const lodChunks = [];         // { obj, cx, cz, radius }
const pripyatIndoorMeshes = { corr7f: [], lobby1f: [], stair: [], b12Ext: [], room704Hidden: [] };
let pripyatTreesInstanced = null;
const pripyatTreeChunks = []; // { mesh, cx, cz, radius }
let lastCullingTick = 0;
let lastSceneCalls = 0;
let lastSceneTris = 0;

function meshInstKey(obj, clusterTag = '') {
  const geo = obj.geometry;
  const vc = geo && geo.attributes && geo.attributes.position ? geo.attributes.position.count : 0;
  const ic = geo && geo.index ? geo.index.count : 0;
  const mat = obj.material;
  const mKey = mat ? (mat.uuid || mat.name || '') : '';
  return `${clusterTag}|${vc}|${ic}|${mKey}`;
}

function convertRepeatedMeshesToInstanced(root) {
  root.updateMatrixWorld(true);
  pripyatTreeChunks.length = 0;
  pripyatTreesInstanced = null;

  // 1) Deduplicate identical materials across pripyat_world.glb (cuts shader/state switches!)
  const sharedMats = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.visible || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (!m) continue;
      // Safe hidden-backface culling on guaranteed-closed solid exterior apartment buildings & parked cars!
      const nm = obj.name || (obj.parent && obj.parent.name) || '';
      if (
        (nm.startsWith('SouthDanchi_Block_') || nm.startsWith('NorthLoop_North_') || nm.startsWith('NorthLoop_South_') ||
         nm.startsWith('SouthParking_Car_') || nm.startsWith('NorthLoop_Car_') || nm.startsWith('Pripyat_FarLeft_') ||
         nm.startsWith('Pripyat_9Story_LeftWing') || nm === 'Pripyat_16Story_Tower' || nm === 'Pripyat_9Story_LongBlock') &&
        !m.transparent && !nm.includes('Door704')
      ) {
        m.side = THREE.FrontSide;
      }
      const hasVCol = !!(obj.geometry && obj.geometry.attributes && obj.geometry.attributes.color);
      let mUse = m;
      if (mUse.vertexColors && !hasVCol) {
        mUse = mUse.clone();
        mUse.vertexColors = false;
        mUse.needsUpdate = true;
        if (Array.isArray(obj.material)) obj.material[i] = mUse;
        else obj.material = mUse;
      }
      const dk = `${mUse.name}|${mUse.color ? mUse.color.getHexString() : ''}|${mUse.map ? mUse.map.uuid : ''}|${mUse.normalMap ? mUse.normalMap.uuid : ''}|${mUse.roughnessMap ? mUse.roughnessMap.uuid : ''}|${mUse.emissive ? mUse.emissive.getHexString() : ''}|${mUse.emissiveIntensity ?? 0}|${mUse.roughness ?? ''}|${mUse.metalness ?? ''}|${mUse.vertexColors ? 1 : 0}|${mUse.transparent ? 1 : 0}|${mUse.opacity ?? 1}|${mUse.side ?? 0}|${mUse.depthWrite ? 1 : 0}`;
      if (sharedMats.has(dk)) {
        const shared = sharedMats.get(dk);
        if (Array.isArray(obj.material)) obj.material[i] = shared;
        else obj.material = shared;
      } else {
        sharedMats.set(dk, mUse);
      }
    }
    if (obj.geometry && !obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
  });

  // 2) Collect ALL repeated exterior meshes: bare trees (incl. 52 Distant_BareTree!), cars (18 multi-mat!),
  //    South Danchi (3x6=18->6), NorthLoop Danchi (6x6=36->6), poles (11->1), lamps (17->~3), lamp glows (5->1)!
  const treeMeshes = [];
  const groups = new Map();
  const addGroup = (obj, clusterTag) => {
    const k = meshInstKey(obj, clusterTag);
    let arr = groups.get(k);
    if (!arr) { arr = { tag: clusterTag, list: [] }; groups.set(k, arr); }
    arr.list.push(obj);
  };

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    const nm = obj.name || '';
    const pnm = (obj.parent && obj.parent.name) || '';
    const full = nm || pnm;
    if (
      nm.startsWith('Courtyard_DeadTree_') ||
      nm.startsWith('Route_DeadTree_') ||
      nm.startsWith('OpenWorld_Tree_') ||
      nm.startsWith('WestHill_Tree_') ||
      nm.startsWith('Distant_BareTree_')
    ) {
      treeMeshes.push(obj);
    } else if (!Array.isArray(obj.material)) {
      if (full.startsWith('SouthParking_Car_') || full.startsWith('NorthLoop_Car_')) {
        addGroup(obj, full.startsWith('SouthParking_Car_') ? 'SouthCar' : 'NorthCar');
      } else if (full.startsWith('SouthDanchi_Block_')) {
        addGroup(obj, 'SouthDanchi');
      } else if (full.startsWith('NorthLoop_North_') || full.startsWith('NorthLoop_South_')) {
        addGroup(obj, 'NorthLoop');
      } else if (full.startsWith('Pole_Route_')) {
        addGroup(obj, 'PoleRoute');
      } else if (full.startsWith('Route_StreetLamp_')) {
        addGroup(obj, 'RouteLamp');
      } else if (full.startsWith('OpenWorld_NorthLamp_')) {
        addGroup(obj, 'NorthLamp');
      } else if (full.startsWith('Distant_StreetLampGlow_')) {
        addGroup(obj, 'LampGlow');
      }
    }
  });

  // Split ~296 bare winter trees into 4 spatial quadrants with frustumCulled=true + accurate bounding spheres!
  if (treeMeshes.length >= 2) {
    const srcGeo = treeMeshes[0].geometry;
    const srcMat = treeMeshes[0].material;
    const buckets = [[], [], [], []];
    const tp = new THREE.Vector3();
    for (let i = 0; i < treeMeshes.length; i++) {
      const nd = treeMeshes[i];
      tp.setFromMatrixPosition(nd.matrixWorld);
      const qi = (tp.x >= 90.0 ? 1 : 0) + (tp.z >= -60.0 ? 2 : 0);
      buckets[qi].push(nd);
    }
    for (let qi = 0; qi < 4; qi++) {
      const list = buckets[qi];
      if (list.length === 0) continue;
      const inst = new THREE.InstancedMesh(srcGeo, srcMat, list.length);
      inst.name = `Pripyat_BareTrees_Q${qi}`;
      inst.castShadow = false;
      inst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        inst.setMatrixAt(i, list[i].matrixWorld);
        list[i].visible = false;
        if (list[i].parent) list[i].parent.remove(list[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingBox();
      inst.computeBoundingSphere();
      inst.frustumCulled = true;
      root.add(inst);
      if (!pripyatTreesInstanced) pripyatTreesInstanced = inst;
      if (inst.boundingSphere) {
        pripyatTreeChunks.push({ mesh: inst, cx: inst.boundingSphere.center.x, cz: inst.boundingSphere.center.z, radius: inst.boundingSphere.radius });
      }
    }
  }

  for (const [, grp] of groups.entries()) {
    const list = grp.list;
    if (list.length < 2) continue;
    const inst = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
    inst.name = `${grp.tag}_Instanced`;
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      inst.setMatrixAt(i, list[i].matrixWorld);
      list[i].visible = false;
      if (list[i].parent) list[i].parent.remove(list[i]);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingBox();
    inst.computeBoundingSphere();
    inst.frustumCulled = true;
    root.add(inst);
  }
}

function registerLodAndCulling(root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const sphere = new THREE.Sphere();
  lodChunks.length = 0;
  pripyatIndoorMeshes.corr7f.length = 0;
  pripyatIndoorMeshes.lobby1f.length = 0;
  pripyatIndoorMeshes.stair.length = 0;
  pripyatIndoorMeshes.b12Ext.length = 0;
  pripyatIndoorMeshes.room704Hidden.length = 0;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    const nm = obj.name;
    if (nm.includes('7F_Corridor') || nm.startsWith('Corridor_CeilingLamp')) {
      pripyatIndoorMeshes.corr7f.push(obj);
      return;
    }
    if (nm.includes('1F_Lobby') || nm.startsWith('Lobby_CeilingLamp')) {
      pripyatIndoorMeshes.lobby1f.push(obj);
      return;
    }
    if (nm.includes('Stairwell_Wide') || nm.includes('ElevHall_Batched')) {
      pripyatIndoorMeshes.stair.push(obj);
      return;
    }
    if (nm.startsWith('Building12_Exterior_Batched')) {
      pripyatIndoorMeshes.b12Ext.push(obj);
      return;
    }
    if (nm.startsWith('WestHill_Terrain') || nm.startsWith('South_FlatSnow_')) {
      pripyatIndoorMeshes.room704Hidden.push(obj);
      return;
    }
    // Distance-cull distant exterior buildings/cars/props/instanced clusters cleanly beyond fog.far!
    if (
      nm.startsWith('SouthDanchi_') || nm.startsWith('NorthLoop_') ||
      nm.startsWith('SouthCar_') || nm.startsWith('NorthCar_') ||
      nm.startsWith('PoleRoute_') || nm.startsWith('RouteLamp_') ||
      nm.startsWith('NorthLamp_') || nm.startsWith('LampGlow_') ||
      nm.startsWith('Pripyat_FarLeft_') || nm.startsWith('Pripyat_9Story_LeftWing') ||
      nm.startsWith('Pripyat_Station1_') || nm.startsWith('Pripyat_Courtyard_Props') ||
      nm.startsWith('Road_New_StreetLamps') || nm.startsWith('Car_Distant') ||
      nm.startsWith('Signal_Tram') || nm.startsWith('Sidewalk_Tram')
    ) {
      box.setFromObject(obj);
      if (Number.isFinite(box.min.x)) {
        box.getBoundingSphere(sphere);
        lodChunks.push({ obj, cx: sphere.center.x, cz: sphere.center.z, radius: sphere.radius });
      }
    }
  });
}

function updateSceneLodAndCulling(px, pz, zone, floor) {
  const inSan = isSanatoriumZone(zone) || (pz <= -380.0 && pz > -1315.0);
  const inFac = isFactory3Zone(zone) || (pz <= -1315.0 && pz >= -2200.0);
  const inScenic = isTramZone(zone) && pz < -2200.0;
  if (pripyatWorldRoot) {
    pripyatWorldRoot.visible = !inSan && !inFac && !inScenic;
  }
  if (danchiInteriorsRoot) {
    const showDanchiInt = !inSan && !inFac && !inScenic && (isDanchi16Zone(zone) || isDanchi9Zone(zone) || (zone === 'EXTERIOR' && pz < -105.0 && px > -45.0 && px < 95.0));
    danchiInteriorsRoot.visible = showDanchiInt;
  }
  if (typeof tramSan !== 'undefined' && tramSan) {
    tramSan.updateSanatoriumCulling(zone, floor, pz, px);
  }
  if (typeof factory3Sys !== 'undefined' && factory3Sys) {
    factory3Sys.updateFactory3Culling(zone, pz, typeof tramSan !== 'undefined' && tramSan ? tramSan.tram : null, px);
  }
  if (inSan || inFac || inScenic) return;

  // Hide Building 12 interior zones when far outside (> 28m from Building 12) so unseen indoor geometry is NEVER drawn!
  const nearB12 = Math.hypot(px, pz) < 28.0;
  const insideB12 = zone === 'ROOM_704' || zone === 'CORRIDOR_7F' || zone === 'STAIRWELL' || zone === 'LOBBY_1F';
  const show7F = zone === 'ROOM_704' || zone === 'CORRIDOR_7F' || zone === 'STAIRWELL' || (state.adminMode && nearB12);
  const show1F = zone === 'LOBBY_1F' || zone === 'STAIRWELL' || (!insideB12 && nearB12) || (state.adminMode && nearB12);
  const showSt = zone === 'STAIRWELL' || zone === 'CORRIDOR_7F' || zone === 'LOBBY_1F' || (!insideB12 && nearB12) || (state.adminMode && nearB12);
  for (let i = 0; i < pripyatIndoorMeshes.corr7f.length; i++) pripyatIndoorMeshes.corr7f[i].visible = show7F;
  for (let i = 0; i < pripyatIndoorMeshes.lobby1f.length; i++) pripyatIndoorMeshes.lobby1f[i].visible = show1F;
  for (let i = 0; i < pripyatIndoorMeshes.stair.length; i++) pripyatIndoorMeshes.stair[i].visible = showSt;

  // Keep Building 12 exterior facade & courtyard terrain visible in LOBBY_1F (open front doorway looks straight into courtyard!)
  const showB12Ext = state.adminMode || !insideB12 || zone === 'LOBBY_1F';
  for (let i = 0; i < pripyatIndoorMeshes.b12Ext.length; i++) pripyatIndoorMeshes.b12Ext[i].visible = showB12Ext;
  for (let i = 0; i < pripyatIndoorMeshes.room704Hidden.length; i++) pripyatIndoorMeshes.room704Hidden[i].visible = showB12Ext;

  // Hide outdoor instanced tree quadrants ONLY inside closed B12 interiors (7F corridor / stairwell);
  // keep full latest courtyard (trees, streetlamps, swings, benches, bollards, buildings) visible from LOBBY_1F!
  const inClosedB12 = !state.adminMode && (zone === 'CORRIDOR_7F' || zone === 'STAIRWELL');
  const maxDraw = Math.min(scene.fog.far + 16.0, QUALITY_PRESETS[currentQuality].lodMax);
  for (let i = 0; i < pripyatTreeChunks.length; i++) {
    const tc = pripyatTreeChunks[i];
    if (inClosedB12) tc.mesh.visible = false;
    else if (!state.adminMode && (zone === 'ROOM_704' || zone === 'LOBBY_1F') && tc.cz - tc.radius > 4.0) tc.mesh.visible = false;
    else tc.mesh.visible = (Math.hypot(tc.cx - px, tc.cz - pz) - tc.radius) <= maxDraw;
  }

  // Distance/Fog LOD culling for exterior buildings & props (never draw anything hidden beyond fog.far or behind Room 704/1F Lobby's back wall!)
  for (let i = 0; i < lodChunks.length; i++) {
    const c = lodChunks[i];
    if (inClosedB12) {
      c.obj.visible = false;
    } else if (!state.adminMode && zone === 'ROOM_704' && (c.cz > 4.0 || c.cx > 95.0)) {
      c.obj.visible = false;
    } else if (!state.adminMode && zone === 'LOBBY_1F' && c.cz - c.radius > 4.0) {
      c.obj.visible = false;
    } else {
      const d = Math.hypot(c.cx - px, c.cz - pz) - c.radius;
      c.obj.visible = d <= maxDraw;
    }
  }
}

renderCharacterSelector();
updateProgress(15, '12号棟ビル＆プリピャチ市街を読み込み中 (pripyat_world.glb)...');
loader.load('./assets/pripyat_world.glb?v=20270102v3', (gltf) => {
  const root = gltf.scene;
  pripyatWorldRoot = root;
  root.traverse((obj) => {
    if (obj.isMesh) {
      // Defensive guard: never display any leftover collision debug box, cutter, or static duplicate character mesh!
      const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
      if (
        obj.name.startsWith('COL_') ||
        obj.name === 'Mesh_0' ||
        obj.name === 'Building_Below_Facade' ||
        obj.name.includes('DoorCutter') ||
        matsArr.some((m) => m && m.name === 'Mat_Collision_Debug')
      ) {
        obj.visible = false;
        return;
      }
  // Only the player character casts dynamic shadow -> slashes shadow-pass triangle count by > 85%!
  obj.castShadow = false;
  obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        const isHighResReal = m.name && (
          m.name.startsWith('Mat_SnowReal_') ||
          m.name.startsWith('Mat_WestHill_') ||
          m.name.startsWith('Mat_Distant_') ||
          m.name.startsWith('Mat_Pripyat_UpperPanel') ||
          m.name.startsWith('Mat_Pripyat_Concrete_') ||
          m.name.startsWith('Mat_Unified_BareTree_') ||
          m.name.startsWith('Mat_WideRoad_') ||
          m.name.startsWith('Mat_ParkingLot_') ||
          m.name.startsWith('Mat_NorthLoop_') ||
          m.name.startsWith('Mat_Station1_') ||
          m.name.startsWith('Mat_Rooftop_') ||
          m.name.startsWith('Mat_Plaque_') ||
          m.name.startsWith('Mat_Apt_Notice') ||
          m.name.startsWith('Mat_Apt_Evac') ||
          m.name.startsWith('Mat_Danchi_Sign') ||
          m.name.startsWith('Mat_SovietCar_') ||
          m.name.startsWith('Mat_Tram_') ||
          m.name.startsWith('Mat_Pole_') ||
          m.name.startsWith('Mat_Metal_') ||
          m.name.startsWith('Mat_Bark_') ||
          m.name.startsWith('Mat_HQ_') ||
          m.name.startsWith('Mat_Bldg12_') ||
          m.name.startsWith('Mat_Danchi_') ||
          m.name.startsWith('Mat_Heavy_Rust') ||
          m.name.startsWith('Mat_Rusted_Metal') ||
          m.name.startsWith('Mat_Apt_Curtain') ||
          m.name.startsWith('Mat_Broken_Glass') ||
          m.name.startsWith('Mat_Interior_Parapet')
        );
        if (m.map) {
          m.map.minFilter = isHighResReal ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
          m.map.magFilter = isHighResReal ? THREE.LinearFilter : THREE.NearestFilter;
          m.map.needsUpdate = true;
        }
        if (m.normalMap) {
          m.normalMap.minFilter = THREE.LinearMipmapLinearFilter;
          m.normalMap.magFilter = THREE.LinearFilter;
          m.normalMap.needsUpdate = true;
        }
        if (m.roughnessMap) {
          m.roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
          m.roughnessMap.magFilter = THREE.LinearFilter;
          m.roughnessMap.needsUpdate = true;
        }
        if (m.name === 'Mat_Pripyat_Dark_Void' || m.name === 'Mat_Bldg12_WindowVoid') {
          m.color.setRGB(0.02, 0.025, 0.025);
          if (m.emissive) m.emissive.setRGB(0, 0, 0);
          m.emissiveIntensity = 0.0;
          m.roughness = 0.98;
        } else if (m.name === 'Mat_Pripyat_Sign_Steel') {
          // Kill unintended baked emissive that caused glowing white rectangles in 7F Corridor / PS2 FIXED!
          m.color.setRGB(0.11, 0.12, 0.12);
          if (m.emissive) m.emissive.setRGB(0, 0, 0);
          m.emissiveIntensity = 0.0;
          m.roughness = 0.86;
          m.metalness = 0.25;
        } else if (m.name === 'Mat_Floor_Tiles_Puddles') {
          // Lift crushed dark Room 704 & 7F Corridor floor so tiles & grime remain clearly legible!
          m.color.setRGB(1.95, 1.92, 1.82);
          m.roughness = 0.84;
        } else if (m.name === 'Mat_Interior_Plaster_Dirty') {
          // Slightly lift & neutralize greenish plaster tint so corridors look like worn Soviet concrete/plaster
          m.color.setRGB(1.18, 1.12, 1.06);
          m.roughness = 0.94;
        } else if (m.name === 'Mat_Apt_Wallpaper') {
          // Tone down greenish blotch tint on peeling corridor wallpaper scraps
          m.color.setRGB(0.32, 0.30, 0.27);
          m.roughness = 0.94;
        } else if (m.name === 'Mat_StairV8_DirtyConcrete') {
          m.color.setRGB(1.22, 1.20, 1.16);
          m.roughness = 0.90;
        } else if (m.name === 'Mat_StairV8_WallPlaster') {
          m.color.setRGB(1.18, 1.14, 1.08);
          m.roughness = 0.93;
        } else if (m.name === 'Mat_Pripyat_Concrete_Light' || m.name === 'Mat_Pripyat_Concrete_Trim' || m.name === 'Mat_Pripyat_UpperPanel') {
          // Calibrated weathered overcast Soviet concrete & 32-bay varied window atlas (preserves baked glass roughnessMap!)
          m.color.setRGB(0.96, 0.97, 0.96);
          m.roughness = m.roughnessMap ? 1.0 : 0.95;
          m.metalness = 0.0;
          if (obj.name === 'Pripyat_Lower_ExteriorEnvelope') {
            // Strictly FrontSide outward-facing: 100% solid exterior from all outside angles, never blocks interior room windows!
            m.side = THREE.FrontSide;
          }
        } else if (m.name === 'Mat_Subfloor_Mortar') {
          // Lift pitch-black 4% courtyard asphalt/concrete apron right outside Building 12 so ground & flashlight illumination read cleanly!
          const isCourtyardApron = obj.name && obj.name.startsWith('Pripyat_Courtyard_Props');
          if (isCourtyardApron) {
            if (!window.__courtyardApronMat) {
              const sz = 256;
              const ac = document.createElement('canvas');
              ac.width = sz; ac.height = sz;
              const ag = ac.getContext('2d');
              const img = ag.createImageData(sz, sz);
              const d = img.data;
              // Seamless low-contrast weathered Soviet asphalt/concrete (periodic trig fBM + fine mineral grain, zero repeating spots/grid!)
              const TAU = Math.PI * 2;
              for (let y = 0; y < sz; y++) {
                const v = (y / sz) * TAU;
                for (let x = 0; x < sz; x++) {
                  const u = (x / sz) * TAU;
                  const n1 = Math.sin(u + Math.cos(v)) * 0.5 + Math.cos(v * 2.0 - Math.sin(u)) * 0.3;
                  const n2 = Math.sin(u * 3.0 + v * 2.0 + 1.1) * 0.25 + Math.cos(u * 2.0 - v * 3.0 + 0.7) * 0.25;
                  const h = (((x * 374761393 + y * 668265263) ^ (x * 1274126177)) >>> 0) / 4294967295;
                  const base = 98 + n1 * 9.5 + n2 * 6.0 + (h - 0.5) * 14.0;
                  const idx = (y * sz + x) * 4;
                  d[idx]     = Math.max(48, Math.min(148, base - 2));
                  d[idx + 1] = Math.max(48, Math.min(150, base + 1));
                  d[idx + 2] = Math.max(48, Math.min(148, base));
                  d[idx + 3] = 255;
                }
              }
              ag.putImageData(img, 0, 0);
              const atex = new THREE.CanvasTexture(ac);
              atex.colorSpace = THREE.SRGBColorSpace;
              atex.wrapS = THREE.RepeatWrapping;
              atex.wrapT = THREE.RepeatWrapping;
              atex.repeat.set(1.0, 1.0);
              atex.minFilter = THREE.LinearMipmapLinearFilter;
              atex.magFilter = THREE.LinearFilter;
              const apronMat = m.clone();
              apronMat.name = 'Mat_Courtyard_ConcreteApron';
              apronMat.map = atex;
              apronMat.color.setRGB(0.68, 0.71, 0.70);
              apronMat.roughness = 0.93;
              apronMat.metalness = 0.0;
              window.__courtyardApronMat = apronMat;
            }
            if (Array.isArray(obj.material)) obj.material[obj.material.indexOf(m)] = window.__courtyardApronMat;
            else obj.material = window.__courtyardApronMat;
          } else {
            m.color.setRGB(0.16, 0.17, 0.16);
            m.roughness = 0.94;
          }
        } else if (m.name === 'Mat_Interior_Parapet_Concrete') {
          m.color.multiplyScalar(0.76);
        } else if (m.name === 'Mat_Apt_MailboxBlue') {
          // Keep Soviet cluster mailboxes vividly steel-blue without blinding flashlight specular blowout!
          m.color.setRGB(0.14, 0.28, 0.42);
          m.roughness = 0.74;
          m.metalness = 0.22;
        } else if (m.name === 'Mat_StairV8_DirtyGlass') {
          m.transparent = true;
          m.opacity = 0.26;
          m.depthWrite = false;
          m.side = THREE.DoubleSide;
        } else if (m.name === 'Mat_StairV8_YellowGlass') {
          m.transparent = true;
          m.opacity = 0.44;
          m.depthWrite = false;
          m.side = THREE.DoubleSide;
        } else if (m.name === 'Mat_Broken_Glass') {
          m.transparent = true;
          m.opacity = 0.46;
          m.roughness = 0.14;
          m.metalness = 0.28;
        } else if (
          (obj.name.startsWith('Corridor_Unit704_Door') || (obj.parent && obj.parent.name && obj.parent.name.startsWith('Corridor_Unit704_Door'))) &&
          (m.name === 'Mat_Danchi_DoorTeal' || m.name === 'Mat_Door704_Frame')
        ) {
          // Make visual-only walk-through Door 704 unmistakably read as a solid weathered Soviet wooden apartment door (NO nested white-frame hole illusion, ZERO collision!)
          if (m.name === 'Mat_Danchi_DoorTeal') {
            if (!m._door704WoodTex) {
              const dc = document.createElement('canvas');
              dc.width = 256; dc.height = 512;
              const dg = dc.getContext('2d');
              dg.fillStyle = '#4a3d2e';
              dg.fillRect(0, 0, 256, 512);
              for (let x = 0; x < 256; x += 4) {
                const v = Math.floor(Math.sin(x * 0.17) * 9 + (Math.cos(x * 0.43) * 5));
                dg.fillStyle = `rgb(${74 + v}, ${60 + v}, ${45 + v})`;
                dg.fillRect(x, 0, 4, 512);
              }
              // Subtle weathered vertical plank seams (seamless top-to-bottom so GLB UV tiling never shows horizontal splits!)
              dg.fillStyle = 'rgba(26,20,14,0.34)';
              for (let x = 32; x < 256; x += 32) dg.fillRect(x, 0, 2, 512);
              dg.fillStyle = 'rgba(32,26,20,0.16)';
              for (let y = 0; y < 512; y += 64) dg.fillRect(0, y, 256, 2);
              const dtex = new THREE.CanvasTexture(dc);
              dtex.colorSpace = THREE.SRGBColorSpace;
              m._door704WoodTex = dtex;
            }
            const clonedWood = m.clone();
            clonedWood.name = 'Mat_Door704_SolidWood';
            clonedWood.map = m._door704WoodTex;
            clonedWood.color.setRGB(1.0, 1.0, 1.0);
            clonedWood.transparent = false;
            clonedWood.opacity = 1.0;
            clonedWood.depthWrite = true;
            clonedWood.side = THREE.DoubleSide;
            clonedWood.roughness = 0.86;
            clonedWood.metalness = 0.05;
            if (Array.isArray(obj.material)) obj.material[obj.material.indexOf(m)] = clonedWood;
            else obj.material = clonedWood;
          } else if (m.name === 'Mat_Door704_Frame') {
            // Linear dark timber RGB so it stays rich dark weathered Soviet wood trim even under bright flashlight!
            m.color.setRGB(0.045, 0.036, 0.028);
            m.roughness = 0.90;
            m.side = THREE.DoubleSide;
          }
        } else if (
          m.name === 'Mat_Tram_RearWinGlow' ||
          m.name === 'Mat_Tram_SideWinGlow' ||
          m.name === 'Mat_Tram_Sign088' ||
          m.name === 'Mat_Tram_Num127' ||
          m.name === 'Mat_Danchi_Sign16F' ||
          m.name === 'Mat_Danchi_Sign9F' ||
          m.name === 'Mat_Rooftop_9F_Banner' ||
          m.name === 'Mat_Station1_Sign' ||
          m.name === 'Mat_Station1_Timetable' ||
          m.name === 'Mat_Plaque_704' ||
          m.name === 'Mat_Apt_NoticeBoard' ||
          m.name === 'Mat_Apt_EvacPoster'
        ) {
          // Keep FrontSide so text ("8", "088", "127", Russian signs) is NEVER visible mirrored from inside/behind!
          m.side = THREE.FrontSide;
        }
      }
    }
  });
  scene.add(root);
  buildExteriorCollidersFromScene(root);
  convertRepeatedMeshesToInstanced(root);
  registerLodAndCulling(root);
  tramSan.bindSceneSignals(root);
  refreshBroadPhase(playerRoot.position.x, playerRoot.position.z, true);
  updateSceneLodAndCulling(playerRoot.position.x, playerRoot.position.z, state.zone, state.floor);
  worldLoaded = true;
  checkReady();
  // Lazy-loading: danchi_interiors.glb, tram127_dynamic.glb & sanatorium_zone.glb load ONLY when player approaches those areas!
}, undefined, (err) => {
  loadingStatus.textContent = 'シーン読み込みエラー: ' + err.message;
});

// Load MAP_*, INV_01..INV_13, unitDoors, and COL_* metadata exported directly from Blender!
fetch('./assets/world_map_data.json?v=20261216a')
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
  audio.playExamine();
}

function closeDialogue() {
  state.dialogueOpen = false;
  dialogueBox.classList.add('hidden');
  if (state.mode === 'gaze') {
    setFirstPersonHeadHidden(false);
    state.mode = 'play';
  }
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
  if (state.teleportOpen) toggleTeleportModal(false);
  if (state.mapOpen) toggleFloorMap(false);
  saveGameState(true);
  titleScreen.classList.remove('hidden');
  hud.classList.add('hidden');
  state.menuOpen = true;
  checkReady();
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
    applyRenderResolution();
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
  // Immediately place camera in guaranteed unobstructed interior/exterior space (never stuck in a corner or face!)
  snapCameraToPlayerImmediate();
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
  });
}
window.addEventListener('beforeunload', () => saveGameState(true, true));
window.addEventListener('pagehide', () => saveGameState(true, true));
window.addEventListener('storage', (e) => {
  if (e.key === SAVE_KEY && e.newValue) {
    try {
      const other = JSON.parse(e.newValue);
      if (other && typeof other.savedAt === 'number' && other.savedAt > (state.lastSavedAt || 0)) {
        state.sessionDirty = false;
      }
    } catch {}
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    for (const k of Object.keys(keys)) keys[k] = false;
    state.shiftHeld = false;
    state.doubleTapRun = false;
    saveGameState(true, true);
  }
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
  executeActiveAction();
});

// Shared action toggles (used by BOTH keyboard & smartphone touch buttons!)
function toggleAutoRun() {
  state.autoRun = !state.autoRun;
  if (btnTouchRun) btnTouchRun.classList.toggle('active', state.autoRun);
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
  saveGameState(true);
}
function syncPs2FilterUI() {
  if (hudPs2) hudPs2.textContent = 'PS2: ' + (state.ps2Filter ? 'ON' : 'OFF');
  canvas.style.imageRendering = 'auto';
  if (btnTouchPs2) btnTouchPs2.classList.toggle('active', state.ps2Filter);
  if (ps2BtnOn)  ps2BtnOn.classList.toggle('active',  state.ps2Filter);
  if (ps2BtnOff) ps2BtnOff.classList.toggle('active', !state.ps2Filter);
}
function setPs2FilterEnabled(enabled, showToast = false) {
  state.ps2Filter = Boolean(enabled);
  syncPs2FilterUI();
  applyRenderResolution();
  saveGameState(true);
  if (showToast) {
    showMapToast(state.ps2Filter ? 'PS2フィルター: ON（零風ホラー画質）' : `PS2フィルター: OFF（通常画質・上限 ${QUALITY_PRESETS[currentQuality].maxH}p）`);
  }
}
function togglePs2Filter() {
  setPs2FilterEnabled(!state.ps2Filter, true);
}
if (ps2BtnOn)  ps2BtnOn.addEventListener('click',  () => setPs2FilterEnabled(true, false));
if (ps2BtnOff) ps2BtnOff.addEventListener('click', () => setPs2FilterEnabled(false, false));
if (hudPs2)    hudPs2.addEventListener('click',    (e) => { e.stopPropagation(); togglePs2Filter(); });
syncPs2FilterUI();
function toggleFlashlight() {
  state.flashlightOn = !state.flashlightOn;
  hudLight.textContent = 'LIGHT: ' + (state.flashlightOn ? 'ON' : 'OFF');
  if (btnTouchLight) btnTouchLight.classList.toggle('active', state.flashlightOn);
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
if (btnToggleKeys && hudBottomExtra) {
  btnToggleKeys.addEventListener('click', (e) => {
    e.stopPropagation();
    const isNowHidden = hudBottomExtra.classList.toggle('hidden');
    btnToggleKeys.textContent = isNowHidden ? '[操作詳細]' : '[操作を閉じる]';
  });
}
syncAudioButtonsUI();
syncMapStatusUI();

// ============================================================================
// ADMIN FREE-FLIGHT / NOCLIP MODE (Toggle: N | Move: WASD + Space/Shift | Speed: Wheel / Z / X)
// ============================================================================
function syncAdminBadgeUI() {
  if (hudAdminBadge) {
    hudAdminBadge.classList.toggle('hidden', !state.adminMode);
  }
  if (hudAdminSpeed) {
    hudAdminSpeed.textContent = `${ADMIN_SPEEDS[state.adminSpeedIdx]}m/s`;
  }
}

function setAdminSpeedStep(delta) {
  if (!state.adminMode) return;
  const nextIdx = THREE.MathUtils.clamp(state.adminSpeedIdx + delta, 0, ADMIN_SPEEDS.length - 1);
  if (nextIdx === state.adminSpeedIdx) return;
  state.adminSpeedIdx = nextIdx;
  syncAdminBadgeUI();
}

function syncAdminZoneAndAssets(x, y, z) {
  // Progressive lazy loading of distant zones while flying freely
  if (typeof tramSan !== 'undefined' && tramSan) {
    if (!tramSan.isTramLoaded() && (x > 18.0 || z < -14.0 || y < -3.0)) {
      tramSan.loadDynamicTram();
    }
    if (z <= -360.0 || x > 220.0) {
      tramSan.ensureSanatoriumLoaded();
    }
  }
  if (typeof factory3Sys !== 'undefined' && factory3Sys) {
    if (z <= -1150.0 || x > 220.0) {
      factory3Sys.ensureFactory3Loaded();
    }
  }
  if (z < -70.0 && z > -380.0) {
    ensureDanchiInteriorsLoaded();
  }

  let nextZone = state.zone;
  let nextFloor = state.floor;
  let nextFloorNum = state.floorNum;

  if (z <= -1315.0) {
    const fRes = solveFactory3Position(x, z, y);
    if (fRes.ok) {
      nextZone = fRes.zone; nextFloor = fRes.floor; nextFloorNum = fRes.floorNum;
    } else if (x >= FAC_H3.x0 && x <= FAC_H3.x1 && z >= FAC_H3.z0 && z <= FAC_H3.z1 && y >= FAC_H3.y1f - 1.5 && y <= FAC_H3.y2f + 16.0) {
      const is2F = y >= FAC_H3.y2f - 1.0;
      nextZone = is2F ? 'FAC_H3_2F' : 'FAC_H3_1F'; nextFloor = nextZone; nextFloorNum = is2F ? 2 : 1;
    } else if (x >= FAC_H1.x0 && x <= FAC_H1.x1 && z >= FAC_H1.z0 && z <= FAC_H1.z1 && y >= FAC_H1.y1f - 1.5 && y <= FAC_H1.y2f + 16.0) {
      const is2F = y >= FAC_H1.y2f - 1.0;
      nextZone = is2F ? 'FAC_H1_2F' : 'FAC_H1_1F'; nextFloor = nextZone; nextFloorNum = is2F ? 2 : 1;
    } else {
      nextZone = 'FAC_EXT'; nextFloor = 'FAC_EXT'; nextFloorNum = 1;
    }
  } else if (z <= -380.0) {
    const sRes = solveSanatoriumPosition(x, z, y, typeof tramSan !== 'undefined' && tramSan ? tramSan.elevators : null);
    if (sRes.ok && !sRes.zone.startsWith('SAN_ELEV_')) {
      nextZone = sRes.zone; nextFloor = sRes.floor; nextFloorNum = sRes.floorNum;
    } else {
      const rS = Math.hypot(x - SAN_CX, z - SAN_CZ);
      if (rS <= 60.0 && y >= SAN_FLOOR_Y['1F'] - 1.5 && y <= SAN_FLOOR_Y['RF'] + 8.0) {
        if (y >= SAN_FLOOR_Y['RF'] - 1.2) { nextZone = 'SAN_RF'; nextFloor = 'SAN_RF'; nextFloorNum = 6; }
        else if (y >= SAN_FLOOR_Y['5F'] - 1.2) { nextZone = 'SAN_5F_CORR'; nextFloor = 'SAN_5F'; nextFloorNum = 5; }
        else if (y >= SAN_FLOOR_Y['4F'] - 1.2) { nextZone = 'SAN_4F_CORR'; nextFloor = 'SAN_4F'; nextFloorNum = 4; }
        else if (y >= SAN_FLOOR_Y['3F'] - 1.2) { nextZone = 'SAN_3F_CORR'; nextFloor = 'SAN_3F'; nextFloorNum = 3; }
        else if (y >= SAN_FLOOR_Y['2F'] - 1.2) { nextZone = 'SAN_2F_CORR'; nextFloor = 'SAN_2F'; nextFloorNum = 2; }
        else { nextZone = 'SAN_1F'; nextFloor = 'SAN_1F'; nextFloorNum = 1; }
      } else {
        nextZone = 'SAN_EXT'; nextFloor = 'SAN_EXT'; nextFloorNum = 1;
      }
    }
  } else {
    if (x >= -2.95 && x <= 2.95 && z >= -7.85 && z <= 0.15 && y >= -0.6 && y <= 2.95) {
      nextZone = 'ROOM_704'; nextFloor = '7F'; nextFloorNum = 7;
    } else if (x >= -17.6 && x <= 17.6 && z >= 0.15 && z <= 2.65 && y >= -0.6 && y <= 2.95) {
      nextZone = 'CORRIDOR_7F'; nextFloor = '7F'; nextFloorNum = 7;
    } else if (x >= -0.15 && x <= 6.15 && z >= 2.35 && z <= 9.75 && y >= LOBBY_1F_Y - 0.8 && y <= 2.95) {
      nextZone = 'STAIRWELL'; nextFloorNum = computeFloorNumFromY(y);
      nextFloor = nextFloorNum === 7 ? '7F' : (nextFloorNum === 1 ? '1F' : 'STAIR');
    } else if (x >= -3.95 && x <= 4.15 && z >= -8.35 && z <= 2.65 && y >= LOBBY_1F_Y - 0.8 && y <= LOBBY_1F_Y + 3.0) {
      nextZone = 'LOBBY_1F'; nextFloor = '1F'; nextFloorNum = 1;
    } else {
      const pRes = solvePositionHeight(x, z, y);
      if (pRes.ok && (isDanchi16Zone(pRes.zone) || isDanchi9Zone(pRes.zone)) && Math.abs(pRes.y - y) <= 2.4) {
        nextZone = pRes.zone; nextFloor = pRes.floor; nextFloorNum = pRes.floorNum;
      } else {
        nextZone = 'EXTERIOR'; nextFloor = '1F'; nextFloorNum = 1;
      }
    }
  }

  const changed = nextZone !== state.zone || nextFloor !== state.floor;
  state.zone = nextZone;
  state.floor = nextFloor;
  state.floorNum = nextFloorNum;
  if (changed) {
    updateSceneLodAndCulling(x, z, state.zone, state.floor);
  }
}

function exitAdminModeSafely() {
  const px = playerRoot.position.x;
  const py = playerRoot.position.y;
  const pz = playerRoot.position.z;

  syncAdminZoneAndAssets(px, py, pz);
  refreshBroadPhase(px, pz, true);

  const isStandable = (res) => Boolean(res && res.ok && typeof res.zone === 'string' && !res.zone.startsWith('SAN_ELEV_'));

  let safe = null;
  // 1) Try direct vertical snap at current (px, pz)
  const direct = solvePositionHeight(px, pz, py);
  if (isStandable(direct)) {
    const isOutdoorZ = direct.zone === 'EXTERIOR' || direct.zone === 'SAN_EXT' || direct.zone === 'FAC_EXT';
    if (isOutdoorZ || Math.abs(direct.y - py) <= 4.0) {
      safe = { x: px, y: direct.y, z: pz, floor: direct.floor, zone: direct.zone, floorNum: direct.floorNum };
    }
  }

  // 2) Try all floor levels directly above/below (px, pz) (handles sky-high OR underground positions!)
  if (!safe) {
    let candYs;
    if (pz <= -1315.0) {
      candYs = [getFactory3ExteriorY(px, pz), FAC_H3.y1f, FAC_H3.y2f, FAC_H1.y1f, FAC_H1.y2f, FAC_SILO_TOP_Y, FAC_TWR.topY];
    } else if (pz <= -380.0) {
      candYs = [SAN_FLOOR_Y['1F'], SAN_FLOOR_Y['2F'], SAN_FLOOR_Y['3F'], SAN_FLOOR_Y['4F'], SAN_FLOOR_Y['5F'], SAN_FLOOR_Y['RF'], getSanatoriumExteriorY(px, pz)];
    } else {
      candYs = [0.0, FLOOR_3F_Y, FLOOR_2F_Y, LOBBY_1F_Y, getExteriorHeightY(px, pz)];
    }
    let bestDy = Infinity;
    for (const cy of candYs) {
      const r = solvePositionHeight(px, pz, cy);
      if (isStandable(r)) {
        const dy = Math.abs(r.y - py);
        if (dy < bestDy) {
          bestDy = dy;
          safe = { x: px, y: r.y, z: pz, floor: r.floor, zone: r.zone, floorNum: r.floorNum };
        }
      }
    }
  }

  // 3) If inside a solid wall/pillar/non-enterable building, search concentric rings for nearest standable spot
  if (!safe) {
    const radii = [0.8, 1.6, 2.8, 4.5, 7.0, 11.0, 16.0, 24.0];
    outerSearch:
    for (const rad of radii) {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const tx = px + Math.cos(ang) * rad;
        const tz = pz + Math.sin(ang) * rad;
        const testYs = pz <= -1315.0
          ? [py, getFactory3ExteriorY(tx, tz), FAC_H3.y1f, FAC_H1.y1f]
          : (pz <= -380.0
            ? [py, SAN_FLOOR_Y['1F'], getSanatoriumExteriorY(tx, tz), SAN_FLOOR_Y['2F'], SAN_FLOOR_Y['4F']]
            : [py, getExteriorHeightY(tx, tz), LOBBY_1F_Y, 0.0]);
        for (const ty of testYs) {
          const r = solvePositionHeight(tx, tz, ty);
          if (isStandable(r)) {
            safe = { x: tx, y: r.y, z: tz, floor: r.floor, zone: r.zone, floorNum: r.floorNum };
            break outerSearch;
          }
        }
      }
    }
  }

  // 4) Guaranteed final fallback (never falls forever, never gets stuck!)
  if (!safe) {
    safe = findNearestSafePoint(px, py, pz, state.floor);
  }

  state.adminMode = false;
  state.teleportOpen = false;
  if (teleportModal) teleportModal.classList.add('hidden');
  state.shiftHeld = false;
  state.autoRun = false;
  state.moveBlend = 0;
  state.runBlend = 0;
  state.runFovBoost = 0;
  if (btnTouchRun) btnTouchRun.classList.remove('active');

  playerRoot.position.set(safe.x, safe.y, safe.z);
  state.floor = safe.floor;
  state.zone = safe.zone;
  state.floorNum = safe.floorNum;

  const isFpNow = CAM_MODES[state.camModeIdx] === 'FIRST PERSON';
  state.camOrbitPitch = THREE.MathUtils.clamp(
    state.camOrbitPitch,
    isFpNow ? -0.58 : (state.zone === 'EXTERIOR' ? -0.52 : -0.30),
    isFpNow ? 1.32 : 0.56
  );

  // Reset/clamp distance so exiting Admin mode NEVER leaves the camera stranded far away!
  state.camDist = THREE.MathUtils.clamp(
    state.camDist,
    1.35,
    (state.zone === 'EXTERIOR' || state.zone === 'SAN_EXT' || state.zone === 'SAN_RF') ? 3.25 : 2.55
  );
  syncAdminBadgeUI();
  refreshBroadPhase(safe.x, safe.z, true);
  updateSceneLodAndCulling(safe.x, safe.z, state.zone, state.floor);
  if (hudLocText) hudLocText.textContent = getZoneDisplayName(state.zone);
  updateObjectiveHUD();
  snapCameraToPlayerImmediate(true);
}

function toggleAdminMode() {
  if (!state.started || state.menuOpen || state.mapOpen || state.dialogueOpen || state.mode === 'transition') return;
  if (!state.adminMode) {
    if (state.mode === 'wakeup' || state.mode === 'gaze') {
      enterPlayableMode();
    }
    if (typeof tramSan !== 'undefined' && tramSan && tramSan.tram.playerOnboard) {
      tramSan.tram.playerOnboard = false;
      tramSan.tram.awaitingExit = false;
    }
    state.adminMode = true;
    state.autoRun = false;
    state.moveBlend = 0;
    state.runBlend = 0;
    state.runFovBoost = 0;
    state.activeHotspot = null;
    state.activeDynamicAction = null;
    if (btnTouchRun) btnTouchRun.classList.remove('active');
    if (interactPrompt) interactPrompt.classList.add('hidden');
    if (btnTouchAct) btnTouchAct.classList.add('hidden');
    targetMarkerGroup.visible = false;
    syncAdminBadgeUI();
    syncAdminZoneAndAssets(playerRoot.position.x, playerRoot.position.y, playerRoot.position.z);
    updateSceneLodAndCulling(playerRoot.position.x, playerRoot.position.z, state.zone, state.floor);
  } else {
    toggleTeleportModal(false);
    exitAdminModeSafely();
  }
}
syncAdminBadgeUI();

// ============================================================================
// ADMIN-ONLY TELEPORT MENU ([J] IN ADMIN MODE ONLY)
// ============================================================================
const ADMIN_TELEPORT_DESTINATIONS = [
  { id: 'back',         label: '戻る（テレポート前の場所へ）',   tag: '履歴',          isBack: true },
  { id: 'room704',      label: '704号室',                        tag: '12号棟 7F',     x: -0.95,         y: 0.0,                 z: -5.65,   zone: 'ROOM_704',  floor: '7F',        floorNum: 7, camOrbitYaw: 0.18,            camOrbitPitch: 0.14 },
  { id: 'lobby1f',      label: '12号棟1Fロビー',                 tag: '12号棟 1F',     x: 0.0,           y: LOBBY_1F_Y,          z: -3.2,    zone: 'LOBBY_1F',  floor: '1F',        floorNum: 1, camOrbitYaw: 0.0,             camOrbitPitch: 0.14 },
  { id: 'courtyard',    label: '中庭',                           tag: 'プリピャチ',    x: 0.0,           y: GROUND_Y,            z: -18.0,   zone: 'EXTERIOR',  floor: '1F',        floorNum: 1, camOrbitYaw: 0.0,             camOrbitPitch: 0.12 },
  { id: 'tram_stop',    label: '路面電車の停留所',               tag: '8番系統 0km',   x: 323.6,         y: GROUND_Y + 0.295,    z: ST1_Z + 4.0,   zone: 'EXTERIOR',  floor: '1F',        floorNum: 1, camOrbitYaw: 0.0,   camOrbitPitch: 0.08, dockTram: true },
  { id: 'fac_station',  label: '第3工場前駅',                    tag: '2.5km',         x: 323.6,         y: GROUND_Y + 0.31,     z: FAC_ST_Z + 4.0,zone: 'FAC_EXT',   floor: 'FAC_EXT',   floorNum: 1, camOrbitYaw: 0.0,   camOrbitPitch: 0.08, loadFac: true, dockTram: true },
  { id: 'fac_entrance', label: '第3工場の入口',                  tag: '第3工場',       x: 522.0,         y: GROUND_Y,            z: -1604.0,       zone: 'FAC_EXT',   floor: 'FAC_EXT',   floorNum: 1, camOrbitYaw: Math.PI,         camOrbitPitch: 0.10, loadFac: true },
  { id: 'fac_hall1f',   label: '第3工場1Fホール',                tag: '第3作業場',     x: 522.0,         y: FAC_H3.y1f,          z: -1586.0,       zone: 'FAC_H3_1F', floor: 'FAC_H3_1F', floorNum: 1, camOrbitYaw: Math.PI * 0.85,  camOrbitPitch: 0.10, loadFac: true },
  { id: 'san_station',  label: '円盤療養所の駅',                 tag: '5.0km',         x: 323.6,         y: GROUND_Y + 0.31,     z: ST2_Z + 4.0,   zone: 'SAN_EXT',   floor: 'SAN_EXT',   floorNum: 1, camOrbitYaw: 0.0,   camOrbitPitch: 0.08, loadSan: true, dockTram: true },
  { id: 'san_elev1f',   label: '円盤建物1F中央エレベーター前',   tag: '円盤療養所 1F', x: SAN_CX - 20.0, y: SAN_FLOOR_Y['1F'],   z: SAN_CZ,  zone: 'SAN_1F',    floor: 'SAN_1F',    floorNum: 1, camOrbitYaw: -Math.PI * 0.5,  camOrbitPitch: 0.04, loadSan: true },
  { id: 'san_roof',     label: '円盤建物の屋上',                 tag: '円盤療養所 RF', x: SAN_CX - 28.5, y: SAN_FLOOR_Y['RF'],   z: SAN_CZ,  zone: 'SAN_RF',    floor: 'SAN_RF',    floorNum: 6, camOrbitYaw: -Math.PI * 0.5,  camOrbitPitch: 0.02, loadSan: true },
  { id: 'danchi16_ent', label: '16F団地の入口',                  tag: '16F 団地',      x: -16.0,         y: GROUND_Y,            z: -144.0,  zone: 'EXTERIOR',  floor: '1F',        floorNum: 1, camOrbitYaw: 0.0,             camOrbitPitch: 0.10, loadDanchi: true },
  { id: 'danchi9_ent',  label: '9F団地の入口',                   tag: '9F 長大団地',   x: 34.0,          y: GROUND_Y,            z: -153.5,  zone: 'EXTERIOR',  floor: '1F',        floorNum: 1, camOrbitYaw: 0.0,             camOrbitPitch: 0.10, loadDanchi: true },
];

function renderTeleportList() {
  if (!teleportListEl) return;
  teleportListEl.innerHTML = '';
  ADMIN_TELEPORT_DESTINATIONS.forEach((dest, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'teleport-item' + (dest.isBack ? ' teleport-item-back' : '') + (idx === state.teleportCursorIdx ? ' active' : '');
    btn.dataset.tpIdx = String(idx);
    btn.dataset.tpId = dest.id;
    const disabled = Boolean(dest.isBack && !state.teleportPrevOrigin);
    btn.disabled = disabled;
    const tagText = dest.isBack
      ? (state.teleportPrevOrigin ? '直前の位置' : '履歴なし')
      : dest.tag;
    btn.innerHTML = `<span>${dest.label}</span><span class="teleport-item-tag">${tagText}</span>`;
    btn.addEventListener('mouseenter', () => {
      if (disabled) return;
      state.teleportCursorIdx = idx;
      updateTeleportCursorUI();
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (disabled) return;
      executeAdminTeleport(dest);
    });
    teleportListEl.appendChild(btn);
  });
}

function updateTeleportCursorUI() {
  if (!teleportListEl) return;
  const items = teleportListEl.querySelectorAll('.teleport-item');
  items.forEach((el, idx) => {
    const active = idx === state.teleportCursorIdx;
    el.classList.toggle('active', active);
    if (active && el.scrollIntoView) {
      el.scrollIntoView({ block: 'nearest' });
    }
  });
}

function moveTeleportCursor(delta) {
  const n = ADMIN_TELEPORT_DESTINATIONS.length;
  let next = state.teleportCursorIdx;
  for (let tries = 0; tries < n; tries++) {
    next = (next + delta + n) % n;
    const d = ADMIN_TELEPORT_DESTINATIONS[next];
    if (!(d.isBack && !state.teleportPrevOrigin)) break;
  }
  state.teleportCursorIdx = next;
  updateTeleportCursorUI();
}

function toggleTeleportModal(forceState) {
  const wantOpen = typeof forceState === 'boolean' ? forceState : !state.teleportOpen;
  if (wantOpen) {
    // Strictly Admin-Mode ONLY!
    if (!state.adminMode || !state.started || state.menuOpen || state.mapOpen || state.dialogueOpen || state.mode !== 'play') {
      return;
    }
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight']) {
      keys[k] = false;
    }
    state.teleportOpen = true;
    // Default cursor to first destination (704号室) when no back history, or keep valid index
    if (state.teleportCursorIdx === 0 && !state.teleportPrevOrigin) {
      state.teleportCursorIdx = 1;
    }
    renderTeleportList();
    if (teleportModal) teleportModal.classList.remove('hidden');
    updateTeleportCursorUI();
  } else {
    state.teleportOpen = false;
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight']) {
      keys[k] = false;
    }
    if (teleportModal) teleportModal.classList.add('hidden');
  }
}

function resolveTeleportStandableSpot(tx, ty, tz, floorHint) {
  const isStandable = (res) => Boolean(res && res.ok && typeof res.zone === 'string' && !res.zone.startsWith('SAN_ELEV_'));
  refreshBroadPhase(tx, tz, true);

  const direct = solvePositionHeight(tx, tz, ty);
  if (isStandable(direct)) {
    const isOut = direct.zone === 'EXTERIOR' || direct.zone === 'SAN_EXT' || direct.zone === 'FAC_EXT';
    if (isOut || Math.abs(direct.y - ty) <= 3.5) {
      return { x: tx, y: direct.y, z: tz, zone: direct.zone, floor: direct.floor, floorNum: direct.floorNum };
    }
  }

  // Test vertical floor levels directly at (tx, tz)
  const candYs = tz <= -1315.0
    ? [getFactory3ExteriorY(tx, tz), FAC_H3.y1f, FAC_H3.y2f, FAC_H1.y1f, FAC_H1.y2f, FAC_SILO_TOP_Y, FAC_TWR.topY]
    : (tz <= -380.0
      ? [SAN_FLOOR_Y['1F'], SAN_FLOOR_Y['2F'], SAN_FLOOR_Y['3F'], SAN_FLOOR_Y['4F'], SAN_FLOOR_Y['5F'], SAN_FLOOR_Y['RF'], getSanatoriumExteriorY(tx, tz)]
      : [0.0, FLOOR_3F_Y, FLOOR_2F_Y, LOBBY_1F_Y, getExteriorHeightY(tx, tz)]);
  let best = null;
  let bestDy = Infinity;
  for (const cy of candYs) {
    const r = solvePositionHeight(tx, tz, cy);
    if (isStandable(r)) {
      const dy = Math.abs(r.y - ty);
      if (dy < bestDy) {
        bestDy = dy;
        best = { x: tx, y: r.y, z: tz, zone: r.zone, floor: r.floor, floorNum: r.floorNum };
      }
    }
  }
  if (best) return best;

  // Small concentric ring search if origin was inside a solid wall
  for (const rad of [0.8, 1.8, 3.2, 5.5, 9.0]) {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rx = tx + Math.cos(ang) * rad;
      const rz = tz + Math.sin(ang) * rad;
      const r = solvePositionHeight(rx, rz, ty);
      if (isStandable(r)) {
        return { x: rx, y: r.y, z: rz, zone: r.zone, floor: r.floor, floorNum: r.floorNum };
      }
    }
  }

  return findNearestSafePoint(tx, ty, tz, floorHint);
}

function snapZoneEnvironmentImmediate() {
  const pxNow = playerRoot.position.x;
  const pyNow = playerRoot.position.y;
  const pzNow = playerRoot.position.z;
  const isOutdoorVis = (
    state.zone === 'EXTERIOR' || state.zone === 'SAN_EXT' || state.zone === 'SAN_RF' ||
    state.zone === 'FAC_EXT' || state.zone === 'FAC_BRIDGE' || state.zone === 'FAC_SILO_TOP' ||
    state.zone === 'FAC_SILO_STAIR' || state.zone === 'FAC_TOWER'
  );
  const isFacIn = isFactory3IndoorZone(state.zone);
  const isSanIn = isSanatoriumZone(state.zone) && !isOutdoorVis;
  const isDarkTightIndoor = (
    state.zone === 'STAIRWELL' || state.zone === 'CORRIDOR_7F' ||
    isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone)
  );
  const wideFog = (
    state.zone === 'SAN_EXT' || state.zone === 'SAN_RF' ||
    state.zone === 'FAC_EXT' || state.zone === 'FAC_BRIDGE' || state.zone === 'FAC_SILO_TOP' ||
    state.zone === 'FAC_SILO_STAIR' || state.zone === 'FAC_TOWER'
  );
  const fScale = QUALITY_PRESETS[currentQuality].fogScale;
  if (state.ps2Filter) {
    if (isDarkTightIndoor) {
      scene.fog.color.copy(_fogZeroIndoorCol);
      scene.fog.near = state.zone === 'STAIRWELL' ? 3.2 : 3.0;
      scene.fog.far  = state.zone === 'STAIRWELL' ? 24.0 : 28.0;
    } else if (isSanIn || isFacIn) {
      scene.fog.color.copy(_fogZeroHallCol);
      scene.fog.near = 4.5;
      scene.fog.far  = state.zone === 'SAN_1F' ? 54.0 : 46.0;
    } else if (state.zone === 'ROOM_704') {
      scene.fog.color.copy(_fogZeroOutdoorCol);
      scene.fog.near = 8.0;
      scene.fog.far  = 112.0;
    } else if (wideFog) {
      scene.fog.color.copy(_fogZeroOutdoorCol);
      scene.fog.near = Math.max(14.0, 18.0 * fScale);
      scene.fog.far  = Math.max(165.0, 205.0 * fScale);
    } else {
      scene.fog.color.copy(_fogZeroOutdoorCol);
      scene.fog.near = Math.max(9.0, 11.5 * fScale);
      scene.fog.far  = Math.max(105.0, 132.0 * fScale);
    }
  } else {
    scene.fog.color.copy(_fogDayCol);
    scene.fog.near = wideFog ? Math.max(88, 108 * fScale) : (isSanIn || isFacIn ? 36 : 42 * fScale);
    scene.fog.far  = wideFog ? Math.max(960, 1220 * fScale) : (isSanIn || isFacIn ? 240 : 285 * fScale);
  }
  const ps2SafeLift = state.ps2Filter ? (state.zone === 'STAIRWELL' ? 0.16 : ((state.zone === 'CORRIDOR_7F' || isSanIn) ? 0.08 : 0.0)) : 0.0;
  const lobbyBaseAmb = state.flashlightOn ? 0.94 : 0.74;
  ambientFloor.intensity = (
    state.zone === 'SAN_RF' ? 0.78 : (isOutdoorVis ? 0.56 : (isFacIn ? (state.flashlightOn ? 0.82 : 0.62) : (state.zone === 'SAN_1F' ? (state.flashlightOn ? 1.12 : 0.84) : (isSanIn ? (state.flashlightOn ? 0.86 : 0.60) : (state.zone === 'STAIRWELL' ? (state.flashlightOn ? 1.24 : 0.66) : (state.zone === 'CORRIDOR_7F' ? (state.flashlightOn ? 1.12 : 0.74) : (state.zone === 'ROOM_704' ? (state.flashlightOn ? 0.96 : 0.78) : lobbyBaseAmb)))))))
  ) + ps2SafeLift;
  const flashHemiBoost = state.flashlightOn ? (state.zone === 'STAIRWELL' ? 0.38 : (state.zone === 'CORRIDOR_7F' ? 0.24 : (isSanIn || isFacIn ? 0.16 : 0.08))) : 0.0;
  hemi.intensity = (state.zone === 'SAN_RF' ? 1.12 : (isOutdoorVis ? 0.90 : (isSanIn || isFacIn ? 0.80 : (isAnyStairZone(state.zone) ? 0.94 : 0.96)))) + flashHemiBoost;
  if (postMat && postMat.uniforms) {
    postMat.uniforms.uIndoor.value = (!isOutdoorVis || isPointInsideBuilding(pxNow, pyNow + 1.0, pzNow)) ? 1.0 : 0.0;
  }
  if (typeof tramSan !== 'undefined' && tramSan && tramSan.updateSanIndoorLight) {
    tramSan.updateSanIndoorLight(playerRoot, state);
  }
  snowPoints.visible = isOutdoorVis && !isPointInsideBuilding(pxNow, pyNow + 1.0, pzNow) && QUALITY_PRESETS[currentQuality].snowCount > 0 && state.started;
}

let teleportReqSeq = 0;
function executeAdminTeleport(dest) {
  if (!state.adminMode || !dest) return;
  let target = dest;
  const isBack = Boolean(dest.isBack);
  if (isBack) {
    if (!state.teleportPrevOrigin) return;
    target = state.teleportPrevOrigin;
  }

  const reqId = ++teleportReqSeq;
  const needSan = Boolean(target.loadSan || (target.z <= -360.0 && target.z > -1315.0));
  const needFac = Boolean(target.loadFac || target.z <= -1150.0);
  const needDanchi = Boolean(target.loadDanchi || (target.z < -70.0 && target.z > -380.0));
  const needTram = Boolean(target.dockTram || target.x > 100.0 || target.z < -200.0);

  if (typeof tramSan !== 'undefined' && tramSan && needTram) {
    tramSan.loadDynamicTram();
  }

  const finishTeleport = () => {
    if (reqId !== teleportReqSeq) return;
    if (isBack) {
      state.teleportPrevOrigin = null;
    } else {
      state.teleportPrevOrigin = {
        x: playerRoot.position.x,
        y: playerRoot.position.y,
        z: playerRoot.position.z,
        yaw: state.yaw,
        camOrbitYaw: state.camOrbitYaw,
        camOrbitPitch: state.camOrbitPitch,
        zone: state.zone,
        floor: state.floor,
        floorNum: state.floorNum,
        loadFac: state.zone && state.zone.startsWith('FAC_'),
        loadSan: isSanatoriumZone(state.zone),
        loadDanchi: isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone),
      };
    }

    if (typeof tramSan !== 'undefined' && tramSan && target.dockTram) {
      tramSan.dockTramAtNearestStation(target.zone, target.z);
    }

    // Resolve guaranteed standable landing spot (never inside wall, below floor, or falling)
    const landed = resolveTeleportStandableSpot(target.x, target.y, target.z, target.floor);
    playerRoot.position.set(landed.x, landed.y, landed.z);
    state.zone = landed.zone;
    state.floor = landed.floor;
    state.floorNum = landed.floorNum;

    if (typeof target.camOrbitYaw === 'number') state.camOrbitYaw = target.camOrbitYaw;
    if (typeof target.camOrbitPitch === 'number') state.camOrbitPitch = target.camOrbitPitch;
    state.yaw = state.camOrbitYaw + Math.PI;
    playerRoot.rotation.y = state.yaw;

    // Keep Admin Mode ON and keep current adminSpeedIdx unchanged, but cap camera distance so teleports never leave camera far behind!
    state.camDist = THREE.MathUtils.clamp(
      state.camDist,
      1.35,
      (state.zone === 'EXTERIOR' || state.zone === 'SAN_EXT' || state.zone === 'SAN_RF') ? 3.25 : (state.zone === 'SAN_1F' ? 3.85 : 2.55)
    );
    toggleTeleportModal(false);
    syncAdminBadgeUI();
    syncAdminZoneAndAssets(landed.x, landed.y, landed.z);
    updateSceneLodAndCulling(landed.x, landed.z, state.zone, state.floor);
    lastCullingTick = 8;
    if (hudLocText) hudLocText.textContent = getZoneDisplayName(state.zone);
    if (mapToast) mapToast.classList.add('hidden');
    updateObjectiveHUD();
    snapCameraToPlayerImmediate(false);
    snapZoneEnvironmentImmediate();
  };

  // Wait for unloaded destination GLB BEFORE switching position/visibility so player NEVER lands in empty white fog!
  if (needSan && typeof tramSan !== 'undefined' && tramSan && !tramSan.isSanatoriumLoaded()) {
    toggleTeleportModal(false);
    showMapToast('円盤療養所を読み込み中...');
    tramSan.ensureSanatoriumLoaded(finishTeleport);
    return;
  }
  if (needFac && typeof factory3Sys !== 'undefined' && factory3Sys && !factory3Sys.isLoaded()) {
    toggleTeleportModal(false);
    showMapToast('第3工場を読み込み中...');
    factory3Sys.ensureFactory3Loaded(finishTeleport);
    return;
  }
  if (needDanchi && danchiInteriorsState !== 'loaded') {
    toggleTeleportModal(false);
    showMapToast('団地内部を読み込み中...');
    ensureDanchiInteriorsLoaded(finishTeleport);
    return;
  }

  finishTeleport();
}

if (teleportCloseBtn) {
  teleportCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleTeleportModal(false);
  });
}
if (teleportModal) {
  teleportModal.addEventListener('click', (e) => {
    if (e.target === teleportModal) toggleTeleportModal(false);
  });
}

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
    if (isSanatoriumZone(state.zone)) {
      state.mapViewFloor = 'SAN';
    } else if (isFactory3Zone(state.zone) || (isTramZone(state.zone) && tramSan.tram.progressKm >= 1.2 && tramSan.tram.progressKm <= 3.8)) {
      state.mapViewFloor = 'FAC';
    } else if (isDanchi16Zone(state.zone)) {
      state.mapViewFloor = '16F';
    } else if (isDanchi9Zone(state.zone)) {
      state.mapViewFloor = '9F';
    } else if (state.zone === 'STAIRWELL' && state.floorNum >= 2 && state.floorNum <= 6) {
      state.mapViewFloor = 'STAIR';
    } else if (state.zone === 'EXTERIOR' && (px > 25.0 || px < -25.0 || pz < -48.0 || pz > -8.0)) {
      state.mapViewFloor = 'EXT';
    } else if (state.floor === '7F') {
      state.mapViewFloor = '7F';
    } else {
      state.mapViewFloor = '1F';
    }
    updateMapTabsUI();
    renderFloorMap();
  }
}

function updateMapTabsUI() {
  if (mapTab7f)  mapTab7f.classList.toggle('active',  state.mapViewFloor === '7F');
  if (mapTab1f)  mapTab1f.classList.toggle('active',  state.mapViewFloor === '1F');
  if (mapTabExt) mapTabExt.classList.toggle('active', state.mapViewFloor === 'EXT');
  if (mapTab16f) mapTab16f.classList.toggle('active', state.mapViewFloor === '16F');
  if (mapTab9f)  mapTab9f.classList.toggle('active',  state.mapViewFloor === '9F');
  if (mapTabFac) mapTabFac.classList.toggle('active', state.mapViewFloor === 'FAC');
  if (mapTabSan) mapTabSan.classList.toggle('active', state.mapViewFloor === 'SAN');
  // Update Map Modal Heading dynamically to match the currently displayed building/area (NEVER stuck on "12号棟 平面図"!)
  const mapTitleEl = document.getElementById('map-sheet-title');
  const mapKickerEl = document.querySelector('.map-sheet-kicker');
  if (mapTitleEl) {
    const tMap = {
      '7F':  ['12号棟 平面図（7F 居住階）',           'BUILDING 12 // 7F FLOORPLAN'],
      '1F':  ['12号棟 平面図（1F ロビー）',           'BUILDING 12 // 1F FLOORPLAN'],
      'EXT': ['プリピャチ市街・屋外全体図',            'PRIPYAT DISTRICT // EXTERIOR MAP'],
      '16F': ['16F 団地 平面図',                      '16F TOWER // INTERIOR FLOORPLAN'],
      '9F':  ['9F 長大団地 平面図',                   '9F LONG BLOCK // INTERIOR FLOORPLAN'],
      'FAC': ['第3工場（ЗАВОД №3）全体平面図',        'FACTORY NO.3 (2.5km) // INDUSTRIAL COMPLEX'],
      'SAN': ['円盤療養所（САНАТОРИЙ ДРУЖБА）平面図',  'DRUZHBA SANATORIUM // FLOORPLAN & HILLSIDE'],
    };
    const pair = tMap[state.mapViewFloor] || tMap['7F'];
    mapTitleEl.textContent = pair[0];
    if (mapKickerEl) mapKickerEl.textContent = pair[1];
  }
  if (mapRecordBanner) {
    if (state.evacMapRecorded) {
      mapRecordBanner.textContent = '避難経路図 記録済み — 12号棟・屋外・16F/9F団地・8番電車・第3工場(2.5km)・円盤療養所(5.0km)';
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

  // === INTERMEDIATE STAIRWELL FLOORPLAN (2F .. 6F — never shows 7F when player is on 6F..2F!) ===
  if (view === 'STAIR') {
    const fn = state.floorNum;
    const minX = -3.8, maxX = 6.2;
    const minZ =  0.8, maxZ = 7.2;
    const pad = 42;
    const scale = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
    const offX = (W - (maxX - minX) * scale) * 0.5;
    const offY = (H - (maxZ - minZ) * scale) * 0.5 + 10;
    const toCX = (wx) => offX + (wx - minX) * scale;
    const toCY = (wz) => offY + (wz - minZ) * scale;

    // Closed Mid-Floor North Wall & Elevator Shaft (no corridor access on 2F..6F)
    ctx.fillStyle = 'rgba(116, 110, 92, 0.25)';
    ctx.strokeStyle = '#4a4538';
    ctx.lineWidth = 2;
    ctx.fillRect(toCX(-3.2), toCY(2.5), 2.9 * scale, 3.1 * scale);
    ctx.strokeRect(toCX(-3.2), toCY(2.5), 2.9 * scale, 3.1 * scale);
    ctx.fillStyle = '#3c372c';
    ctx.font = 'bold 11px "Consolas", "Yu Gothic UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EV (停止中)', toCX(-1.75), toCY(4.05));

    // Stairwell Shaft (X: 0.0..3.9, Z: 2.5..5.6)
    ctx.fillStyle = 'rgba(84, 134, 186, 0.26)';
    ctx.strokeStyle = '#2a588a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(toCX(0.0), toCY(2.5), 3.9 * scale, 3.1 * scale);
    ctx.strokeRect(toCX(0.0), toCY(2.5), 3.9 * scale, 3.1 * scale);

    // North Main Floor Landing (fn F) & South Half-Landing (fn-0.5 F)
    ctx.fillStyle = 'rgba(218, 210, 184, 0.80)';
    ctx.fillRect(toCX(0.0), toCY(2.5), 3.9 * scale, 0.92 * scale);
    ctx.fillRect(toCX(0.0), toCY(4.68), 3.9 * scale, 0.92 * scale);

    // Center Rail Line
    ctx.strokeStyle = '#5a5244';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(toCX(1.95), toCY(3.42)); ctx.lineTo(toCX(1.95), toCY(4.68)); ctx.stroke();

    // Directional guidance arrows (West = DOWN to 1F, East = UP to 7F)
    ctx.fillStyle = '#1f643c';
    ctx.font = 'bold 11px "Consolas", "Yu Gothic UI", sans-serif';
    ctx.fillText(`▼ 下り階段 (${fn}F→${fn - 1}F)`, toCX(0.95), toCY(4.05));
    ctx.fillStyle = '#7a4a1e';
    ctx.fillText(`▲ 上り階段 (${fn}F→${Math.min(7, fn + 1)}F)`, toCX(2.95), toCY(4.05));
    ctx.fillStyle = '#24211a';
    ctx.fillText(`${fn}F 踊り場（北壁：閉鎖）`, toCX(1.95), toCY(2.95));
    ctx.fillText(`中踊り場 (${fn - 1}.5F)`, toCX(1.95), toCY(5.15));

    // Floor stack mini-indicator on right side (7F .. 1F)
    for (let f = 7; f >= 1; f--) {
      const fy = 86 + (7 - f) * 38;
      const isCur = f === fn;
      ctx.fillStyle = isCur ? '#c9332b' : 'rgba(116, 110, 92, 0.28)';
      ctx.fillRect(W - 118, fy, 84, 28);
      ctx.strokeStyle = isCur ? '#fff5e6' : '#555044';
      ctx.lineWidth = isCur ? 2 : 1;
      ctx.strokeRect(W - 118, fy, 84, 28);
      ctx.fillStyle = isCur ? '#fff8eb' : '#2f2b22';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(f === 7 ? '7F (704)' : (f === 1 ? '1F (出口)' : `${f}F 階段`), W - 76, fy + 18);
    }

    drawPlayerArrow(toCX, toCY);

    ctx.fillStyle = '#332e24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('N ↑', W - 20, 26);
    ctx.textAlign = 'left';
    ctx.fillText(`FLOOR 0${fn} — BUILDING 12 CENTRAL STAIRWELL (${fn}F)`, 20, 26);
    return;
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
      const minX = -152.0, maxX = 398.0;
      const minZ = -244.0, maxZ = 148.0;
      const pad = 28;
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

      // Wide Connected Asphalt Road Network (East Road, North Loop, North Spine -> 16F/9F T-Junction, South Danchi Loop & Parking A/B!)
      ctx.fillStyle = 'rgba(104, 102, 92, 0.62)';
      ctx.strokeStyle = '#4e4c42';
      ctx.lineWidth = 1.1;
      const drawRoadRect = (x0, z0, x1, z1) => {
        ctx.fillRect(toCX(x0), toCY(z0), (x1 - x0) * scale, (z1 - z0) * scale);
        ctx.strokeRect(toCX(x0), toCY(z0), (x1 - x0) * scale, (z1 - z0) * scale);
      };
      // East Snow Road & Courtyard Cross (X:-32..325, Z:-31..-22)
      drawRoadRect(-32, -31.5, 325, -21.5);
      // Widened North Loop Avenue (X:-4.5..322, Z:-102.4..-89.6)
      drawRoadRect(-4.5, -102.4, 322, -89.6);
      // Tram Avenue (X:312..328, Z:-175..20)
      drawRoadRect(TRAM_X - 8, -175, TRAM_X + 8, 20);
      // Courtyard -> North Spine Avenue (X:-4.5..4.5, Z:-136..-22)
      drawRoadRect(-4.5, -136.5, 4.5, -22);
      // 16F & 9F T-Branch (X:-20.5..38.5, Z:-136.5..-127.5) + Entrance Spurs!
      drawRoadRect(-20.5, -136.5, 38.5, -127.5);
      drawRoadRect(-20.5, -147.5, -11.5, -132);
      drawRoadRect(29.5, -157.0, 38.5, -132);
      // South Danchi Perimeter Loop (West X:-32..-24, East X:24..32, Cross Z:12..21, South Z:110.5..119.5)
      drawRoadRect(-32.5, -26.5, -23.5, 119.5);
      drawRoadRect(23.5, -26.5, 32.5, 119.5);
      drawRoadRect(-32.5, 12.0, 32.5, 21.0);
      drawRoadRect(-32.5, 110.5, 32.5, 119.5);
      // Parking Lots A (Z:42..60.5) & B (Z:76..94.5) + North Loop Parking Strips (North Z:-115..-105, South Z:-87..-77)!
      ctx.fillStyle = 'rgba(128, 126, 118, 0.56)';
      drawRoadRect(-24.2, 42.2, 24.2, 60.4);
      drawRoadRect(-24.2, 76.2, 24.2, 94.4);
      drawRoadRect(75.0, -115.0, 237.0, -105.2);
      drawRoadRect(75.0,  -86.8, 237.0,  -77.0);
      ctx.fillStyle = '#e7e2cc';
      ctx.font = 'bold 8.5px "Consolas", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('P', toCX(0), toCY(53.5));
      ctx.fillText('P', toCX(0), toCY(87.5));
      ctx.fillText('P', toCX(156), toCY(-108.5));
      ctx.fillText('P', toCX(156), toCY(-80.0));

      // Courtyard plaza tint
      ctx.fillStyle = 'rgba(154, 174, 142, 0.42)';
      ctx.strokeStyle = '#4c6648';
      ctx.fillRect(toCX(-31), toCY(-56), 62 * scale, 47.5 * scale);
      ctx.strokeRect(toCX(-31), toCY(-56), 62 * scale, 47.5 * scale);

      // Shifted Far-Left Wooded Hillside contour region & continuous winding snow-dusted footpath (西の丘・踏み分け道)
      ctx.save();
      ctx.fillStyle = 'rgba(116, 134, 96, 0.30)';
      ctx.strokeStyle = 'rgba(72, 92, 64, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(toCX(-104), toCY(-162), 34 * scale, 56 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(toCX(-112), toCY(-194), 22 * scale, 26 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Winding snow footpath polyline extending smoothly from flat snowfield (Z=-58) up the shifted hillside (Z=-218)
      ctx.strokeStyle = '#efe8d4';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let z = -58; z >= -218; z -= 4) {
        const wx = getWestHillPathX(z);
        if (z === -58) ctx.moveTo(toCX(wx), toCY(z));
        else ctx.lineTo(toCX(wx), toCY(z));
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#3d4f34';
      ctx.font = 'bold 9.5px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('西の丘 (小道)', toCX(-92), toCY(-122));
      ctx.restore();

      // Draw Open-World & Route Soviet Buildings directly from scene colliders
      ctx.fillStyle = 'rgba(96, 92, 80, 0.48)';
      ctx.strokeStyle = '#3d382c';
      ctx.lineWidth = 1.0;
      for (let i = 0; i < exteriorColliders.length; i++) {
        const c = exteriorColliders[i];
        if (!c.isBuilding) continue;
        if (c.name.startsWith('Tram_Body_') || c.name.startsWith('Car_') || c.name.startsWith('SouthParking_Car_') || c.name.startsWith('NorthLoop_Car_')) continue;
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

      // Live Moving Tram #127 icon on Pripyat tracks + Station 1 marker + 5.0km Destination Inset Bar!
      const liveTramZ = THREE.MathUtils.clamp(tramSan.tram.z, -172, 16);
      const showOnPripyat = tramSan.tram.progressKm < 1.2;
      if (showOnPripyat) {
        ctx.fillStyle = '#9c2d26';
        ctx.strokeStyle = '#fff5e6';
        ctx.lineWidth = 1.5;
        ctx.fillRect(toCX(TRAM_X - 3.5), toCY(liveTramZ - 6.0), 7 * scale, 12 * scale);
        ctx.strokeRect(toCX(TRAM_X - 3.5), toCY(liveTramZ - 6.0), 7 * scale, 12 * scale);
      }
      // Station 1 platform badge
      ctx.fillStyle = '#28527a';
      ctx.fillRect(toCX(TRAM_X + 3.5), toCY(ST1_Z - 7.5), 6.5 * scale, 15 * scale);

      // 3-Stop 5.0km Route Mini-Bar Inset (top-right inside EXT map: 0km Pripyat — 2.5km Factory No.3 — 5.0km Sanatorium!)
      ctx.save();
      const bx = W - 284, by = 34, bw = 266, bh = 50;
      ctx.fillStyle = 'rgba(232, 224, 198, 0.94)';
      ctx.strokeStyle = '#4a4538';
      ctx.lineWidth = 1.4;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#28241c';
      ctx.font = 'bold 9.2px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('8番系統 (5.0km): プリピャチ — 第3工場 — 療養所', bx + 8, by + 13);
      const lx0 = bx + 18, lxMid = bx + bw * 0.5, lx1 = bx + bw - 18, ly = by + 29;
      ctx.strokeStyle = '#5a5548'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx0, ly); ctx.lineTo(lx1, ly); ctx.stroke();
      ctx.fillStyle = '#28527a';
      for (const sx of [lx0, lxMid, lx1]) {
        ctx.beginPath(); ctx.arc(sx, ly, 4.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#443e32'; ctx.font = '8.5px "Consolas", "Yu Gothic UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('0km', lx0, by + 44);
      ctx.fillText('第3工場 2.5km', lxMid, by + 44);
      ctx.fillText('5km', lx1, by + 44);
      // Live Tram #127 dot moving accurately along 5.0km 3-stop bar!
      const tFrac = THREE.MathUtils.clamp(tramSan.tram.progressKm / ROUTE_KM, 0, 1);
      const txDot = lx0 + (lx1 - lx0) * tFrac;
      ctx.fillStyle = '#c9332b';
      ctx.strokeStyle = '#fff5e6';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(txDot, ly, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      // Clean non-overlapping labels (pill-backed where near buildings/roads)!
      const pillLabel = (txt, wx, wz, fg = '#24211a', bg = 'rgba(229, 221, 196, 0.88)', font = 'bold 9.5px "Consolas", "Yu Gothic UI", sans-serif') => {
        const lx = toCX(wx), ly = toCY(wz);
        ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(txt).width;
        ctx.fillStyle = bg; ctx.fillRect(lx - tw * 0.5 - 4, ly - 7, tw + 8, 14);
        ctx.fillStyle = fg; ctx.fillText(txt, lx, ly);
        ctx.textBaseline = 'alphabetic';
      };
      pillLabel('12号棟', 0, 2, '#24211a');
      pillLabel('中庭', 20, -37, '#24211a');
      pillLabel('南団地 (13・14・15号棟)', 90, 71, '#2f2b22');
      pillLabel('北ループ通り・団地 (6棟)', 156, -138, '#38362c');
      pillLabel('東の雪道（推奨 約300m）→', 165, -8, '#38362c');
      ctx.fillStyle = '#486042';
      ctx.font = '9.5px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('外周林（自由探索エリア境界）', toCX(195), toCY(122));

      // Enterable 16F Tower & 9F LongBlock labels — cleanly separated with pill backdrops!
      pillLabel('16F団地 (入室可)', -46, -184, '#145230', 'rgba(226, 238, 224, 0.92)');
      pillLabel('▼16F入口', -19, -124, '#145230', 'rgba(226, 238, 224, 0.90)');
      pillLabel('9F長大団地 (入室可)', 52, -189, '#145230', 'rgba(226, 238, 224, 0.92)');
      pillLabel('▼9F入口', 40, -143, '#145230', 'rgba(226, 238, 224, 0.90)');

      // Clear Map Legend (explains "P" = 駐車場 and marker colors!)
      ctx.save();
      const lgX = 18, lgY = H - 68, lgW = 212, lgH = 52;
      ctx.fillStyle = 'rgba(232, 224, 198, 0.94)'; ctx.strokeStyle = '#4a4538'; ctx.lineWidth = 1.2;
      ctx.fillRect(lgX, lgY, lgW, lgH); ctx.strokeRect(lgX, lgY, lgW, lgH);
      ctx.fillStyle = '#24211a'; ctx.font = 'bold 9.2px "Consolas", "Yu Gothic UI", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('凡例:  [P] = 駐車場 (Parking)', lgX + 8, lgY + 15);
      ctx.fillStyle = '#145230'; ctx.fillText('緑文字 = 入室可建物・入口', lgX + 8, lgY + 30);
      ctx.fillStyle = '#d4891e'; ctx.beginPath(); ctx.arc(lgX + 13, lgY + 42, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#24211a'; ctx.fillText('未調査', lgX + 21, lgY + 45);
      ctx.fillStyle = '#3b8a52'; ctx.beginPath(); ctx.arc(lgX + 74, lgY + 42, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#24211a'; ctx.fillText('調査済', lgX + 82, lgY + 45);
      ctx.restore();

      // Exterior INV points (INV_12, INV_13, INV_15, INV_19; Tram #127 is ride-only)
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

      if (state.zone === 'EXTERIOR' || state.zone === 'LOBBY_1F' || isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone) || (isTramZone(state.zone) && tramSan.tram.progressKm < 1.0)) {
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

  // === TAB 6A: STATION F (2.5km) & FACTORY NO.3 (ЗАВОД №3) FULL ARCHITECTURAL BLUEPRINT ===
  if (view === 'FAC') {
    const known = isFull || visitedZones.has('MAP_Factory3') || isFactory3Zone(state.zone);
    if (!known) {
      ctx.fillStyle = '#4a4334';
      ctx.font = 'bold 13px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('第3工場前駅（ЗАВОД №3 — 2.5km先）は未訪問です', W * 0.5, H * 0.45);
      ctx.font = '11px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.fillText('プリピャチ団地前駅または円盤療養所前駅から8番路面電車127号車で向かうと表示されます', W * 0.5, H * 0.54);
    } else {
      const minX = 304.0, maxX = 856.0;
      const minZ = -1910.0, maxZ = -1460.0;
      const pad = 30;
      const scale = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
      const offX = (W - (maxX - minX) * scale) * 0.5;
      const offY = (H - (maxZ - minZ) * scale) * 0.5 + 12;
      const toCX = (wx) => offX + (wx - minX) * scale;
      const toCY = (wz) => offY + (wz - minZ) * scale;
      const rect = (x0, x1, z0, z1, fill, stroke, lw = 1.4) => {
        ctx.fillStyle = fill;
        ctx.fillRect(toCX(x0), toCY(z0), (x1 - x0) * scale, (z1 - z0) * scale);
        if (stroke) {
          ctx.strokeStyle = stroke; ctx.lineWidth = lw;
          ctx.strokeRect(toCX(x0), toCY(z0), (x1 - x0) * scale, (z1 - z0) * scale);
        }
      };

      // Tram Line #8 tracks + Station F platform + Yard rail sidings
      rect(316.0, 324.0, -1895.0, -1466.0, 'rgba(104, 102, 92, 0.56)', null);
      rect(321.5, 328.5, FAC_ST_Z - 9.0, FAC_ST_Z + 9.0, '#28527a', '#163450', 1.2);
      if (tramSan.tram.progressKm >= 1.2 && tramSan.tram.progressKm <= 3.8) {
        const tzf = THREE.MathUtils.clamp(tramSan.tram.z, -1870, -1480);
        rect(318.2, 321.8, tzf - 7.5, tzf + 7.5, '#9c2d26', '#fff5e6', 1.3);
      }

      // Industrial Access Roads & Tight Parking Lots (1:1 synced with V2 Monumental Layout!)
      for (const [rx0, rx1, rz0, rz1] of [
        [327, 342, -1654, -1466], [332, 740, -1480, -1466],
        [420, 436, -1832, -1466], [420, 646, -1616, -1596],
        [630, 740, -1582, -1568], [420, 650, -1704, -1688],
        [420, 810, -1803, -1787], [630, 646, -1616, -1466],
        [722, 738, -1803, -1466], [327, 436, -1654, -1642],
        [442, 475, -1588, -1514], [490, 616, -1506, -1481],
      ]) {
        rect(rx0, rx1, rz0, rz1, 'rgba(90, 88, 78, 0.52)', null);
      }

      // Rail sidings + 6 Freight Railcars
      ctx.strokeStyle = 'rgba(72, 66, 56, 0.72)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(toCX(320), toCY(-1620)); ctx.lineTo(toCX(358), toCY(-1595)); ctx.lineTo(toCX(420), toCY(-1595));
      ctx.stroke();
      for (const [fx, fz] of [[368,-1595],[388,-1595],[408,-1595],[348,-1685],[356,-1564],[366,-1546]]) {
        rect(fx - 6.5, fx + 6.5, fz - 2.4, fz + 2.4, '#7b4c36', '#3d2418', 1.0);
      }

      // Hall 2 (ЦЕХ №2 — 226x78x38m exterior-only rear hall)
      rect(574, 800, -1882, -1804, 'rgba(130, 126, 114, 0.80)', '#38342a', 1.7);

      // Enterable Hall 1 (ЦЕХ №1 142x82x33m + 48m West Process Tower) — highlighted green border!
      rect(438, 468, -1786, -1734, 'rgba(132, 128, 116, 0.84)', '#38342a', 1.5);
      rect(FAC_H1.x0, FAC_H1.x1, FAC_H1.z0, FAC_H1.z1, 'rgba(154, 178, 146, 0.64)', '#1f643c', 2.0);
      // Enterable Hall 3 (ЦЕХ №3 148x88x34m) — highlighted green border!
      rect(FAC_H3.x0, FAC_H3.x1, FAC_H3.z0, FAC_H3.z1, 'rgba(154, 178, 146, 0.70)', '#1f643c', 2.0);

      // Rotary Kilns (2 parallel 156m x 9.6m drums, tight 6m gap!) + Feed/Firing Houses + 52m Cyclone Tower
      rect(464, 502, -1686, -1638, 'rgba(146, 140, 124, 0.84)', '#3c362c', 1.4);
      rect(654, 710, -1690, -1630, 'rgba(134, 128, 116, 0.86)', '#3c362c', 1.6);
      rect(500, 656, -1676.8, -1667.2, '#845038', '#42261a', 1.2);
      rect(500, 656, -1661.2, -1651.6, '#845038', '#42261a', 1.2);
      ctx.fillStyle = '#8d4c32'; ctx.strokeStyle = '#3a2216'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(toCX(562), toCY(-1626), Math.max(5.2, 7.6 * scale), 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Thick 7.6m Elevated Silo Bridge + 7m Silo Ramp + 10 Tightly-Packed 30m-dia Silos + 10m Silo Top Walkway
      rect(FAC_H3.x1, 749, -1556, -1548.4, '#a56e40', '#482e18', 1.3);
      rect(742, 749, -1635, -1556, '#a56e40', '#482e18', 1.3);
      ctx.fillStyle = 'rgba(166, 166, 158, 0.86)'; ctx.strokeStyle = '#363632'; ctx.lineWidth = 1.2;
      for (const sz of [-1730,-1697,-1664,-1631,-1598,-1565]) {
        ctx.beginPath(); ctx.arc(toCX(772), toCY(sz), 15 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      for (const sz of [-1713.5,-1680.5,-1647.5,-1614.5]) {
        ctx.beginPath(); ctx.arc(toCX(808), toCY(sz), 15 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      rect(767, 777, -1746, -1548, 'rgba(176, 120, 62, 0.78)', '#4c2c12', 1.2);

      // Twin 128m Monochrome Chimneys + 5 Secondary 74-96m Chimneys + 38m Climbable Truss Tower
      ctx.fillStyle = '#5c5a54'; ctx.strokeStyle = '#1f1e1b'; ctx.lineWidth = 1.6;
      for (const [cx, cz] of [[668,-1596],[704,-1596]]) {
        ctx.beginPath(); ctx.arc(toCX(cx), toCY(cz), Math.max(5.5, 8.2 * scale), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      for (const [cx, cz] of [[515,-1838],[612,-1894],[758,-1894],[448,-1718],[836,-1680]]) {
        ctx.beginPath(); ctx.arc(toCX(cx), toCY(cz), Math.max(3.0, 4.0 * scale), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      rect(FAC_TWR.x0, FAC_TWR.x1, FAC_TWR.z0, FAC_TWR.z1, 'rgba(178, 122, 64, 0.80)', '#1f643c', 1.7);

      // 3-Stop Mini-Bar at top-right of Factory Map!
      ctx.save();
      const bx = W - 266, by = 34, bw = 248, bh = 44;
      ctx.fillStyle = 'rgba(232, 224, 198, 0.94)'; ctx.strokeStyle = '#4a4538'; ctx.lineWidth = 1.2;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#28241c'; ctx.font = 'bold 8.8px "Consolas", "Yu Gothic UI", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('8番系統: プリピャチ — 第3工場 — 療養所', bx + 8, by + 13);
      const lx0 = bx + 16, lxM = bx + bw * 0.5, lx1 = bx + bw - 16, ly = by + 29;
      ctx.strokeStyle = '#5a5548'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(lx0, ly); ctx.lineTo(lx1, ly); ctx.stroke();
      ctx.fillStyle = '#28527a';
      for (const sx of [lx0, lxM, lx1]) { ctx.beginPath(); ctx.arc(sx, ly, 3.8, 0, Math.PI * 2); ctx.fill(); }
      const txD = lx0 + (lx1 - lx0) * THREE.MathUtils.clamp(tramSan.tram.progressKm / ROUTE_KM, 0, 1);
      ctx.fillStyle = '#c9332b'; ctx.strokeStyle = '#fff5e6'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(txD, ly, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      // Clean Architectural Japanese + Cyrillic Labels
      ctx.fillStyle = '#24211a'; ctx.font = 'bold 9.5px "Consolas", "Yu Gothic UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('第3工場前駅', toCX(355), toCY(FAC_ST_Z - 18));
      ctx.fillText('貨車', toCX(388), toCY(-1608));
      ctx.fillText('第2作業場 (ЦЕХ №2)', toCX(687), toCY(-1842));
      ctx.fillText('キルン×2 (156m)', toCX(578), toCY(-1662));
      ctx.fillText('ЗАВОД', toCX(682), toCY(-1658));
      ctx.fillText('集塵塔', toCX(562), toCY(-1639));
      ctx.fillText('双子煙突 (128m)', toCX(686), toCY(-1612));
      ctx.fillText('サイロ×10 (42m)', toCX(790), toCY(-1756));
      ctx.fillStyle = '#145230';
      ctx.fillText('第1作業場 (ЦЕХ №1 / 入室可)', toCX(535), toCY(-1745));
      ctx.fillText('▲入口', toCX(522), toCY(-1695));
      ctx.fillText('第3作業場 (ЦЕХ №3 / 1F・2F)', toCX(552), toCY(-1550));
      ctx.fillText('▼入口', toCX(522), toCY(-1602));
      ctx.fillText('空中連絡橋→', toCX(686), toCY(-1541));
      ctx.fillText('展望塔 (30m)', toCX(659), toCY(-1501));

      // Factory No.3 INV_29..INV_35 markers
      const facInvIds = ['INV_29', 'INV_30', 'INV_31', 'INV_32', 'INV_33', 'INV_34', 'INV_35'];
      for (const hs of HOTSPOTS) {
        if (!facInvIds.includes(hs.id)) continue;
        const done = examinedSet.has(hs.id);
        if (!isFull && !done) continue;
        const ix = toCX(hs.pos.x), iy = toCY(hs.pos.z);
        if (ix < 14 || ix > W - 14 || iy < 26 || iy > H - 14) continue;
        ctx.beginPath(); ctx.arc(ix, iy, 4.3, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#3b8a52' : '#d4891e'; ctx.fill();
        ctx.strokeStyle = '#fff5e6'; ctx.lineWidth = 1.3; ctx.stroke();
      }
      if (isFactory3Zone(state.zone) || (isTramZone(state.zone) && tramSan.tram.progressKm >= 1.2 && tramSan.tram.progressKm <= 3.8)) {
        drawPlayerArrow(toCX, toCY);
      }
    }
    ctx.fillStyle = '#332e24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('N ↑', W - 20, 26);
    ctx.textAlign = 'left';
    ctx.fillText('FACTORY NO.3 (ЗАВОД №3) — INDUSTRIAL COMPLEX MAP', 20, 26);
    return;
  }

  // === TAB 6B: STATION 2 (5.0km), 779m HILLSIDE ROAD & 116m DRUZHBA SANATORIUM (1F..5F / RF) ===
  if (view === 'SAN') {
    const known = isFull || visitedZones.has('MAP_Sanatorium') || isSanatoriumZone(state.zone);
    if (!known) {
      ctx.fillStyle = '#4a4334';
      ctx.font = 'bold 13px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('円盤療養所前駅（5.0km先）は未訪問です', W * 0.5, H * 0.45);
      ctx.font = '11px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.fillText('プリピャチ団地前駅から8番路面電車127号車に乗って向かうと表示されます', W * 0.5, H * 0.54);
    } else {
      const inSanBuilding = isSanatoriumZone(state.zone) && state.zone !== 'SAN_EXT';
      // Zoom cleanly onto the 116m Sanatorium floorplan when inside, OR show full Station 2 + ~779m winding hillside road + Sanatorium when outdoors!
      const minX = inSanBuilding ? (SAN_CX - 68.0) : 296.0;
      const maxX = inSanBuilding ? (SAN_CX + 68.0) : 1190.0;
      const minZ = inSanBuilding ? (SAN_CZ - 66.0) : (SAN_CZ - 220.0);
      const maxZ = inSanBuilding ? (SAN_CZ + 66.0) : (SAN_CZ + 220.0);
      const pad = 34;
      const scale = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
      const offX = (W - (maxX - minX) * scale) * 0.5;
      const offY = (H - (maxZ - minZ) * scale) * 0.5 + 10;
      const toCX = (wx) => offX + (wx - minX) * scale;
      const toCY = (wz) => offY + (wz - minZ) * scale;

      const scx = toCX(SAN_CX), scy = toCY(SAN_CZ);
      if (!inSanBuilding) {
        // Gentle hillside elevation contour rings around Sanatorium plateau!
        ctx.save();
        ctx.strokeStyle = 'rgba(72, 92, 64, 0.48)';
        ctx.fillStyle = 'rgba(122, 138, 108, 0.16)';
        ctx.lineWidth = 1.2;
        for (const [rxH, ryH] of [[290, 195], [190, 130], [95, 72]]) {
          ctx.beginPath(); ctx.ellipse(scx, scy, rxH * scale, ryH * scale, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        // Tram tracks & Station 2 platform
        ctx.fillStyle = 'rgba(104, 102, 92, 0.58)';
        ctx.fillRect(toCX(316.0), toCY(SAN_CZ - 135), 8.0 * scale, 270 * scale);
        ctx.fillStyle = '#28527a';
        ctx.fillRect(toCX(321.5), toCY(SAN_CZ - 12), 7.5 * scale, 24 * scale);
        if (tramSan.tram.progressKm > 3.8) {
          const tz2 = THREE.MathUtils.clamp(tramSan.tram.z, SAN_CZ - 120, SAN_CZ + 120);
          ctx.fillStyle = '#9c2d26';
          ctx.fillRect(toCX(318.0), toCY(tz2 - 8), 4.0 * scale, 16 * scale);
        }
        // ~779m Winding Uphill Road polyline from Station 2 -> Sanatorium Grand Entrance!
        ctx.strokeStyle = '#4e4c42';
        ctx.lineWidth = Math.max(3.5, 10.0 * scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let rx = 328; rx <= 1054; rx += 14) {
          const pxr = toCX(rx), pyr = toCY(getSanatoriumRoadZ(rx));
          if (rx === 328) ctx.moveTo(pxr, pyr); else ctx.lineTo(pxr, pyr);
        }
        ctx.stroke();
        ctx.strokeStyle = '#efe8d4';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Monumental 116m Druzhba Sanatorium Circular Architectural Plan (1F..5F / RF) — CENTRAL ELEVATOR ONLY!
      const activeFloor = inSanBuilding ? state.floor.replace('SAN_', '') : '4F';
      const rOuter = (activeFloor === '4F' || activeFloor === '5F') ? 58.0 : (activeFloor === 'RF' ? 57.5 : (activeFloor === '1F' ? 25.0 : 50.0));
      ctx.save();
      ctx.fillStyle = 'rgba(186, 178, 148, 0.62)';
      ctx.strokeStyle = '#2f2b22';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(scx, scy, rOuter * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (activeFloor === '2F' || activeFloor === '3F' || activeFloor === '4F' || activeFloor === '5F') {
        const rIn  = (activeFloor === '4F' || activeFloor === '5F') ? 30.0 : 26.0;
        const rOut = (activeFloor === '4F' || activeFloor === '5F') ? 35.5 : 31.5;
        ctx.fillStyle = 'rgba(224, 216, 188, 0.86)';
        ctx.beginPath(); ctx.arc(scx, scy, rOut * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ddd3b8';
        ctx.beginPath(); ctx.arc(scx, scy, rIn * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Enclosed West Bridge connecting Central Elevator directly to Circular Corridor
        ctx.fillStyle = 'rgba(224, 216, 188, 0.92)';
        ctx.fillRect(toCX(SAN_CX - rIn), toCY(SAN_CZ - 2.2), (rIn - SAN_CORE_R) * scale, 4.4 * scale);
        ctx.strokeRect(toCX(SAN_CX - rIn), toCY(SAN_CZ - 2.2), (rIn - SAN_CORE_R) * scale, 4.4 * scale);
        // 24 individual radial guest room partition spokes!
        ctx.strokeStyle = 'rgba(54, 50, 40, 0.65)'; ctx.lineWidth = 1.0;
        for (let k = 0; k < SAN_N_BAYS; k++) {
          const a = (k + 0.5) * (Math.PI * 2 / SAN_N_BAYS);
          ctx.beginPath();
          ctx.moveTo(scx + Math.cos(a) * rOut * scale, scy + Math.sin(a) * rOut * scale);
          ctx.lineTo(scx + Math.cos(a) * rOuter * scale, scy + Math.sin(a) * rOuter * scale);
          ctx.stroke();
        }
      }
      // SINGLE Working Central Core Elevator (ZERO NW/SW towers!)
      ctx.fillStyle = 'rgba(84, 134, 186, 0.82)';
      ctx.strokeStyle = '#1e4268'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(scx, scy, Math.max(6.5, SAN_CORE_R * scale), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (inSanBuilding) {
        ctx.fillStyle = '#fff8ea'; ctx.font = 'bold 9.5px monospace'; ctx.textAlign = 'center';
        ctx.fillText('中央EV', scx, scy + 3);
      }
      ctx.restore();

      ctx.fillStyle = '#24211a';
      ctx.font = 'bold 10px "Consolas", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      if (!inSanBuilding) {
        ctx.fillText('円盤療養所前駅 (5.0km)', toCX(360), toCY(SAN_CZ - 44));
        ctx.fillText('丘の曲がり坂道（約779m）', toCX(680), toCY(SAN_CZ - 92));
        ctx.fillText('円盤療養所 (直径116m / 中央EV)', scx, toCY(SAN_CZ - 76));
      } else {
        ctx.fillText(`円盤療養所 (${SAN_FLOOR_LABELS[activeFloor] || activeFloor}・中央EV)`, scx, toCY(SAN_CZ - 60));
      }

      // Sanatorium INV_23..INV_28 markers
      const sanInvIds = ['INV_23', 'INV_24', 'INV_25', 'INV_26', 'INV_27', 'INV_28'];
      for (const hs of HOTSPOTS) {
        if (!sanInvIds.includes(hs.id)) continue;
        const done = examinedSet.has(hs.id);
        if (!isFull && !done) continue;
        const ix = toCX(hs.pos.x), iy = toCY(hs.pos.z);
        if (ix < 14 || ix > W - 14 || iy < 26 || iy > H - 14) continue;
        ctx.beginPath(); ctx.arc(ix, iy, 4.3, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#3b8a52' : '#d4891e'; ctx.fill();
        ctx.strokeStyle = '#fff5e6'; ctx.lineWidth = 1.3; ctx.stroke();
      }
      if (isSanatoriumZone(state.zone) || (isTramZone(state.zone) && tramSan.tram.progressKm > 3.8)) {
        drawPlayerArrow(toCX, toCY);
      }
    }
    ctx.fillStyle = '#332e24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('N ↑', W - 20, 26);
    ctx.textAlign = 'left';
    const flNow = isSanatoriumZone(state.zone) ? ` [現在: ${state.floor.replace('SAN_', '')}]` : '';
    ctx.fillText('DRUZHBA SANATORIUM (116m) & 779m HILLSIDE ROAD' + flNow, 20, 26);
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
        ctx.fillText('▼ 1F 正面入口 (ВЫХОД)', toCX(-16.0), toCY(-146.8));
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
        ctx.fillText('▼ 1F 正面入口 (ВЫХОД)', toCX(34.0), toCY(-156.2));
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
      ctx.fillText('▲ ВЫХОД', toCX(0.0), toCY(-10.8));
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
    if (view === '1F' && hs.pos.x > 30.0) continue;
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
  });
}
if (mapTab1f) {
  mapTab1f.addEventListener('click', () => {
    state.mapViewFloor = '1F';
    updateMapTabsUI();
    renderFloorMap();
  });
}
if (mapTabExt) {
  mapTabExt.addEventListener('click', () => {
    state.mapViewFloor = 'EXT';
    updateMapTabsUI();
    renderFloorMap();
  });
}
if (mapTab16f) {
  mapTab16f.addEventListener('click', () => {
    state.mapViewFloor = '16F';
    updateMapTabsUI();
    renderFloorMap();
  });
}
if (mapTab9f) {
  mapTab9f.addEventListener('click', () => {
    state.mapViewFloor = '9F';
    updateMapTabsUI();
    renderFloorMap();
  });
}
if (mapTabFac) {
  mapTabFac.addEventListener('click', () => {
    state.mapViewFloor = 'FAC';
    updateMapTabsUI();
    renderFloorMap();
  });
}
if (tramBtnContinue) {
  tramBtnContinue.addEventListener('click', (e) => {
    e.stopPropagation();
    if (tramSan.departFromCurrentStop()) {
      updateObjectiveHUD();
    }
  });
}
if (tramBtnFlip) {
  tramBtnFlip.addEventListener('click', (e) => {
    e.stopPropagation();
    if (tramSan.toggleTramDirection()) {
      updateObjectiveHUD();
    }
  });
}
if (mapTabSan) {
  mapTabSan.addEventListener('click', () => {
    state.mapViewFloor = 'SAN';
    updateMapTabsUI();
    renderFloorMap();
  });
}

// Sanatorium Working Elevator Floor Selector Buttons (1F / 2F / 3F / 4F / 5F / RF — CENTRAL ELEVATOR ONLY!)
function getActiveElevKey() {
  if (state.zone === 'SAN_ELEV_CENTRAL') return 'central';
  return null;
}
function handleElevatorFloorSelect(targetFl) {
  const elevKey = getActiveElevKey();
  if (!elevKey) return;
  tramSan.commandElevator(elevKey, targetFl);
}
if (elevBtn1f) elevBtn1f.addEventListener('click', (e) => { e.stopPropagation(); handleElevatorFloorSelect('1F'); });
if (elevBtn2f) elevBtn2f.addEventListener('click', (e) => { e.stopPropagation(); handleElevatorFloorSelect('2F'); });
if (elevBtn3f) elevBtn3f.addEventListener('click', (e) => { e.stopPropagation(); handleElevatorFloorSelect('3F'); });
if (elevBtn4f) elevBtn4f.addEventListener('click', (e) => { e.stopPropagation(); handleElevatorFloorSelect('4F'); });
if (elevBtn5f) elevBtn5f.addEventListener('click', (e) => { e.stopPropagation(); handleElevatorFloorSelect('5F'); });
if (elevBtnRf) elevBtnRf.addEventListener('click', (e) => { e.stopPropagation(); handleElevatorFloorSelect('RF'); });

// ============================================================================
// MOBILE / SMARTPHONE MULTI-TOUCH CONTROLS (VIRTUAL STICK + FRAME-LOCKED CAMERA SWIPE + SENSITIVITY)
// ============================================================================
const TOUCH_SENS_STORAGE_KEY = 'game_1986_touch_sens_v1';
const TOUCH_SENS_PRESETS = [
  { val: 0.6, label: '遅め' },
  { val: 0.8, label: 'やや遅' },
  { val: 1.0, label: '標準' },
  { val: 1.3, label: 'やや速' },
  { val: 1.6, label: '速め' },
];
let touchLookSensIdx = (() => {
  try {
    const saved = parseFloat(window.localStorage.getItem(TOUCH_SENS_STORAGE_KEY));
    const idx = TOUCH_SENS_PRESETS.findIndex((p) => Math.abs(p.val - saved) < 0.05);
    if (idx >= 0) return idx;
  } catch {}
  return 2; // Default 1.0 (標準)
})();

function getTouchLookSens() {
  return TOUCH_SENS_PRESETS[touchLookSensIdx].val;
}

function updateTouchSensUI() {
  const cur = TOUCH_SENS_PRESETS[touchLookSensIdx];
  if (btnTouchSens) {
    btnTouchSens.textContent = `感度: ${cur.label}`;
  }
  for (const btn of sensBtns) {
    const v = parseFloat(btn.dataset.sens || '1.0');
    btn.classList.toggle('active', Math.abs(v - cur.val) < 0.05);
  }
}

function setTouchLookSensByValue(val, showToastMsg = false) {
  const idx = TOUCH_SENS_PRESETS.findIndex((p) => Math.abs(p.val - val) < 0.05);
  if (idx < 0) return;
  touchLookSensIdx = idx;
  try { window.localStorage.setItem(TOUCH_SENS_STORAGE_KEY, String(TOUCH_SENS_PRESETS[idx].val)); } catch {}
  updateTouchSensUI();
  if (showToastMsg && typeof showMapToast === 'function') {
    showMapToast(`視点感度：${TOUCH_SENS_PRESETS[idx].label}（${TOUCH_SENS_PRESETS[idx].val.toFixed(1)}x）`);
  }
}

function cycleTouchLookSens() {
  const next = (touchLookSensIdx + 1) % TOUCH_SENS_PRESETS.length;
  setTouchLookSensByValue(TOUCH_SENS_PRESETS[next].val, true);
}

for (const btn of sensBtns) {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setTouchLookSensByValue(parseFloat(btn.dataset.sens || '1.0'), false);
  });
}
if (btnTouchSens) {
  btnTouchSens.addEventListener('click', (e) => {
    e.stopPropagation();
    cycleTouchLookSens();
  });
}
updateTouchSensUI();

function getActivePitchBounds() {
  if (state.adminMode) return { min: -1.40, max: 1.40 };
  const mode = CAM_MODES[state.camModeIdx];
  if (mode === 'FIRST PERSON') return { min: -0.58, max: 1.32 };
  if (mode === 'SHOULDER') return { min: -0.34, max: 0.34 };
  if (isAnyStairZone(state.zone)) return { min: 0.06, max: 0.24 };
  if (state.zone === 'TRAM_CABIN') return { min: -0.14, max: 0.22 };
  // Strict FOLLOW pitch cap prevents flipping overhead & exposing outer terrain edges around Danchi!
  return { min: -0.36, max: 0.36 };
}

const touchState = {
  joyId: null,
  joyX: 0,
  joyY: 0,
  joyRect: null,
  camId: null,
  camLastX: 0,
  camLastY: 0,
  camStartX: 0,
  camStartY: 0,
  camMoved: false,
  pendingDX: 0,
  pendingDY: 0,
  pinchIdA: null,
  pinchIdB: null,
  pinchDist: 0,
  lastTouchAt: -9999,
};

function cacheJoyRect() {
  if (!touchJoyZone) { touchState.joyRect = null; return; }
  const r = touchJoyZone.getBoundingClientRect();
  if (r.width > 0 && r.height > 0) touchState.joyRect = r;
}

function enableTouchMode() {
  if (!document.body.classList.contains('touch-mode')) {
    document.body.classList.add('touch-mode');
    cacheJoyRect();
  }
}

// Auto-enable touch controls on smartphones / tablets / coarse pointers
if (isTouchDevice) {
  enableTouchMode();
}
updateOrientationGuard();
window.addEventListener('touchstart', () => {
  touchState.lastTouchAt = performance.now();
  enableTouchMode();
  updateOrientationGuard();
  if (audio.ctx && audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
}, { passive: true, once: true });

if (btnToggleTouch) {
  btnToggleTouch.addEventListener('click', () => {
    document.body.classList.toggle('touch-mode');
    cacheJoyRect();
    updateOrientationGuard();
  });
}

// Left-thumb 360-degree analog virtual joystick (cached rect -> ZERO forced layout reflow during touchmove!)
function updateJoyFromClient(cx, cy) {
  if (!touchJoyZone || !touchJoyKnob) return;
  if (!touchState.joyRect || touchState.joyRect.width <= 0) cacheJoyRect();
  const rect = touchState.joyRect;
  if (!rect) return;
  const centerX = rect.left + rect.width * 0.5;
  const centerY = rect.top + rect.height * 0.5;
  const maxR = Math.max(26, Math.min(44, rect.width * 0.34));
  let dx = cx - centerX;
  let dy = cy - centerY;
  const d = Math.hypot(dx, dy);
  let knobX = dx;
  let knobY = dy;
  if (d > maxR) {
    knobX = (dx / d) * maxR;
    knobY = (dy / d) * maxR;
  }
  touchJoyKnob.style.transform = `translate3d(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px, 0)`;
  const dead = 6;
  if (d < dead) {
    touchState.joyX = 0;
    touchState.joyY = 0;
  } else {
    // Smooth radial saturation reaching full 1.0 speed at 82% thumb throw -> matches PC WASD speed effortlessly!
    const effR = Math.max(12, maxR * 0.82 - dead);
    const normMag = Math.min(1.0, (d - dead) / effR);
    touchState.joyX = (dx / d) * normMag;
    touchState.joyY = (-dy / d) * normMag;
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

function clearPinch() {
  touchState.pinchIdA = null;
  touchState.pinchIdB = null;
  touchState.pinchDist = 0;
}

if (touchJoyZone) {
  touchJoyZone.addEventListener('touchstart', (e) => {
    touchState.lastTouchAt = performance.now();
    e.preventDefault();
    e.stopPropagation();
    if (touchState.joyId !== null) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== touchState.camId && t.identifier !== touchState.pinchIdA && t.identifier !== touchState.pinchIdB) {
        cacheJoyRect();
        touchState.joyId = t.identifier;
        updateJoyFromClient(t.clientX, t.clientY);
        break;
      }
    }
  }, { passive: false });

  // Also allow mouse drag on the virtual stick when testing on desktop!
  let mouseJoyActive = false;
  touchJoyZone.addEventListener('mousedown', (e) => {
    if (performance.now() - touchState.lastTouchAt < 800) return;
    e.stopPropagation();
    cacheJoyRect();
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

// Independent Canvas Touch Camera Look + True 2-Canvas-Finger Pinch Zoom (NEVER steals or cancels joystick finger!)
canvas.addEventListener('touchstart', (e) => {
  touchState.lastTouchAt = performance.now();
  if (!state.started || state.menuOpen || state.mapOpen || state.teleportOpen) return;
  e.preventDefault();

  // Only consider touches actually on the canvas that are NOT the active movement joystick!
  const nonJoyCanvasTouches = [];
  for (let i = 0; i < e.touches.length; i++) {
    const t = e.touches[i];
    if (t.identifier !== touchState.joyId && t.target === canvas) {
      nonJoyCanvasTouches.push(t);
    }
  }
  if (nonJoyCanvasTouches.length === 2 && touchState.joyId === null) {
    // 2-finger pinch zoom strictly when BOTH fingers are on canvas & NOT walking with joystick!
    const a = nonJoyCanvasTouches[0];
    const b = nonJoyCanvasTouches[1];
    touchState.pinchIdA = a.identifier;
    touchState.pinchIdB = b.identifier;
    touchState.pinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    touchState.camId = null;
    touchState.pendingDX = 0;
    touchState.pendingDY = 0;
    return;
  }

  if (touchState.camId === null && touchState.pinchDist === 0) {
    for (const t of e.changedTouches) {
      if (t.identifier !== touchState.joyId) {
        touchState.camId = t.identifier;
        touchState.camLastX = t.clientX;
        touchState.camLastY = t.clientY;
        touchState.camStartX = t.clientX;
        touchState.camStartY = t.clientY;
        touchState.camMoved = false;
        touchState.pendingDX = 0;
        touchState.pendingDY = 0;
        break;
      }
    }
  }
}, { passive: false });

// Single unified window touchmove/touchend/touchcancel so joystick AND camera look NEVER drop when thumbs drift near edges!
window.addEventListener('touchmove', (e) => {
  touchState.lastTouchAt = performance.now();
  if (touchState.joyId === null && touchState.camId === null && touchState.pinchDist === 0) return;
  let handled = false;

  if (touchState.pinchDist > 0 && touchState.pinchIdA !== null && touchState.pinchIdB !== null) {
    let ta = null, tb = null;
    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      if (t.identifier === touchState.pinchIdA) ta = t;
      else if (t.identifier === touchState.pinchIdB) tb = t;
    }
    if (ta && tb) {
      const nd = Math.hypot(ta.clientX - tb.clientX, ta.clientY - tb.clientY);
      const delta = touchState.pinchDist - nd;
      touchState.pinchDist = nd;
      const maxDist = state.zone === 'EXTERIOR' ? 7.5 : 4.2;
      state.camDist = THREE.MathUtils.clamp(state.camDist + delta * 0.014, 1.35, maxDist);
      handled = true;
    }
  }

  for (const t of e.changedTouches) {
    if (t.identifier === touchState.joyId) {
      updateJoyFromClient(t.clientX, t.clientY);
      handled = true;
    } else if (t.identifier === touchState.camId) {
      const dx = t.clientX - touchState.camLastX;
      const dy = t.clientY - touchState.camLastY;
      touchState.camLastX = t.clientX;
      touchState.camLastY = t.clientY;
      if (Math.hypot(t.clientX - touchState.camStartX, t.clientY - touchState.camStartY) > 5) {
        touchState.camMoved = true;
      }
      // Guard only against impossible browser ID-teleport spikes (>280px in one touch event), preserving all legitimate fast/slow swipes 1:1!
      if (state.started && !state.menuOpen && !state.dialogueOpen && !state.mapOpen && !state.teleportOpen && state.mode !== 'transition') {
        if (Math.abs(dx) < 280 && Math.abs(dy) < 280) {
          touchState.pendingDX += dx;
          touchState.pendingDY += dy;
        }
      }
      handled = true;
    }
  }
  if (handled) e.preventDefault();
}, { passive: false });

const handleUnifiedTouchEnd = (e) => {
  touchState.lastTouchAt = performance.now();
  for (const t of e.changedTouches) {
    if (t.identifier === touchState.joyId) {
      resetJoy();
    }
    if (t.identifier === touchState.camId) {
      if (!touchState.camMoved && state.mode === 'wakeup') {
        enterPlayableMode();
      }
      touchState.camId = null;
      touchState.pendingDX = 0;
      touchState.pendingDY = 0;
    }
    if (t.identifier === touchState.pinchIdA || t.identifier === touchState.pinchIdB) {
      const survivorId = (t.identifier === touchState.pinchIdA) ? touchState.pinchIdB : touchState.pinchIdA;
      clearPinch();
      // Seamlessly hand remaining canvas finger back to camera look with fresh anchor (zero jump!)
      if (survivorId !== null && survivorId !== touchState.joyId && touchState.camId === null) {
        for (let i = 0; i < e.touches.length; i++) {
          const rt = e.touches[i];
          if (rt.identifier === survivorId) {
            touchState.camId = rt.identifier;
            touchState.camLastX = rt.clientX;
            touchState.camLastY = rt.clientY;
            touchState.camStartX = rt.clientX;
            touchState.camStartY = rt.clientY;
            touchState.camMoved = true;
            touchState.pendingDX = 0;
            touchState.pendingDY = 0;
            break;
          }
        }
      }
    }
  }
};
window.addEventListener('touchend', handleUnifiedTouchEnd, { passive: true });
window.addEventListener('touchcancel', handleUnifiedTouchEnd, { passive: true });

// Consume accumulated touch camera look cleanly ONCE per RAF frame right before movement & camera update -> ZERO stutter, ZERO lag, ZERO wobble!
function consumePendingTouchLook() {
  const dx = touchState.pendingDX;
  const dy = touchState.pendingDY;
  touchState.pendingDX = 0;
  touchState.pendingDY = 0;
  if (dx === 0 && dy === 0) return;
  if (!state.started || state.menuOpen || state.dialogueOpen || state.mapOpen || state.teleportOpen || state.mode === 'transition') return;
  const sens = getTouchLookSens();
  // Smooth 1:1 responsive spherical angle tracking (normalized gently for screen size so phone/tablet feel consistent)
  const vpScale = THREE.MathUtils.clamp(720 / Math.max(360, Math.min(window.innerWidth, window.innerHeight) * 1.65), 0.85, 1.20);
  state.camOrbitYaw -= dx * 0.0068 * sens * vpScale;
  const bounds = getActivePitchBounds();
  state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch + dy * 0.0052 * sens * vpScale, bounds.min, bounds.max);
}

// Touch action & utility buttons
if (btnTouchPs2) btnTouchPs2.classList.add('active');
if (btnTouchMute) btnTouchMute.classList.add('active');

if (btnTouchRun) {
  btnTouchRun.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleAutoRun();
  });
}
function executeActiveAction() {
  if (state.mode !== 'play') return;
  if (state.activeDynamicAction) {
    const act = state.activeDynamicAction;
    if (act.action === 'board_tram') {
      tramSan.boardTram(playerRoot, state, act.targetStop);
      updateObjectiveHUD();
      saveGameState(true);
      return;
    }
    if (act.action === 'exit_tram') {
      tramSan.exitTram(playerRoot, state);
      updateObjectiveHUD();
      saveGameState(true);
      return;
    }
    if (act.action === 'call_elev') {
      tramSan.commandElevator(act.elevKey, act.targetFloor);
      return;
    }
  }
  if (state.activeHotspot) {
    triggerHotspot(state.activeHotspot);
  }
}

if (btnTouchAct) {
  btnTouchAct.addEventListener('click', (e) => {
    e.stopPropagation();
    executeActiveAction();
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
  keys[code] = true;
  // Strictly track physical Shift key state (zero sticky dash!)
  if (code === 'ShiftLeft' || code === 'ShiftRight') {
    state.shiftHeld = true;
  } else {
    state.shiftHeld = Boolean(e.shiftKey) && !!(keys['ShiftLeft'] || keys['ShiftRight'] || e.shiftKey);
  }
  // Pressing backward (S / ArrowDown) immediately cancels AUTO-RUN so player can stop anytime!
  if ((code === 'KeyS' || code === 'ArrowDown') && state.autoRun) {
    state.autoRun = false;
    if (btnTouchRun) btnTouchRun.classList.remove('active');
  }

  if (!state.started || state.menuOpen) {
    if (code === 'Enter' || code === 'Space') startGame();
    if (code === 'Escape' && state.menuOpen) startGame();
    return;
  }

  if (state.mode === 'transition') return;

  if (state.teleportOpen) {
    if (code === 'Escape' || code === 'KeyJ') {
      e.preventDefault();
      toggleTeleportModal(false);
    } else if (code === 'KeyN') {
      e.preventDefault();
      toggleAdminMode();
    } else if (code === 'ArrowUp') {
      e.preventDefault();
      moveTeleportCursor(-1);
    } else if (code === 'ArrowDown') {
      e.preventDefault();
      moveTeleportCursor(1);
    } else if (code === 'Enter') {
      e.preventDefault();
      const chosen = ADMIN_TELEPORT_DESTINATIONS[state.teleportCursorIdx];
      if (chosen && !(chosen.isBack && !state.teleportPrevOrigin)) {
        executeAdminTeleport(chosen);
      }
    } else if (code === 'Space') {
      e.preventDefault();
    }
    return;
  }

  if (code === 'Tab' || code === 'KeyV') {
    e.preventDefault();
    if (!state.dialogueOpen && state.mode === 'play') {
      toggleFloorMap();
    }
    return;
  }

  if (code === 'Escape' && state.autoRun && !state.mapOpen && !state.dialogueOpen) {
    state.autoRun = false;
    if (btnTouchRun) btnTouchRun.classList.remove('active');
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

  if (code === 'Space' && state.adminMode) {
    e.preventDefault();
  }

  if (code === 'KeyN') {
    e.preventDefault();
    toggleAdminMode();
  } else if (code === 'KeyJ' && state.adminMode) {
    e.preventDefault();
    toggleTeleportModal();
  } else if (state.adminMode && (code === 'KeyZ' || code === 'BracketLeft')) {
    setAdminSpeedStep(-1);
  } else if (state.adminMode && (code === 'KeyX' || code === 'BracketRight')) {
    setAdminSpeedStep(1);
  } else if (code === 'KeyQ' && !state.adminMode) {
    toggleAutoRun();
  } else if (code === 'KeyC') {
    cycleCameraMode();
  } else if (code === 'KeyP') {
    togglePs2Filter();
  } else if (code === 'KeyG') {
    cycleQualityPreset();
  } else if (code === 'KeyF') {
    toggleFlashlight();
  } else if (code === 'KeyM') {
    toggleSoundMute();
  } else if (code === 'KeyH') {
    openHomeMenu();
  } else if (code === 'KeyR' && state.zone === 'TRAM_CABIN' && state.mode === 'play') {
    if (tramSan.departFromCurrentStop()) updateObjectiveHUD();
  } else if (code === 'KeyT' && state.zone === 'TRAM_CABIN' && state.mode === 'play') {
    if (tramSan.toggleTramDirection()) updateObjectiveHUD();
  } else if (code === 'KeyR' && !state.adminMode && activeCharCfg && activeCharCfg.hasWakeup && standUpAction && state.mode === 'play') {
    state.mode = 'wakeup';
    standUpAction.reset();
    standUpAction.paused = false;
    standUpAction.play();
  } else if (code === 'Digit1' && getActiveElevKey()) {
    handleElevatorFloorSelect('1F');
  } else if (code === 'Digit2' && getActiveElevKey()) {
    handleElevatorFloorSelect('2F');
  } else if (code === 'Digit3' && getActiveElevKey()) {
    handleElevatorFloorSelect('3F');
  } else if (code === 'Digit4' && getActiveElevKey()) {
    handleElevatorFloorSelect('4F');
  } else if (code === 'Digit5' && getActiveElevKey()) {
    handleElevatorFloorSelect('5F');
  } else if (code === 'Digit6' && getActiveElevKey()) {
    handleElevatorFloorSelect('RF');
  } else if (!state.adminMode && (code === 'KeyE' || code === 'Space') && state.mode === 'play' && (state.activeDynamicAction || state.activeHotspot)) {
    executeActiveAction();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  // Immediately release dash when Shift is released (never stays stuck!)
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || !e.shiftKey) {
    state.shiftHeld = Boolean(e.shiftKey) && !!(keys['ShiftLeft'] || keys['ShiftRight']);
  }
  state.doubleTapRun = false;
});

window.addEventListener('blur', () => {
  for (const k of Object.keys(keys)) keys[k] = false;
  state.shiftHeld = false;
  state.doubleTapRun = false;
  state.autoRun = false;
  if (btnTouchRun) btnTouchRun.classList.remove('active');
  resetGamepadInputs();
});

// ============================================================================
// PC GAMEPAD / CONTROLLER SUPPORT (W3C Standard: Xbox & PlayStation)
// Left Stick: Analog Move | Right Stick: Camera Look | A/X: Confirm/Examine/Board
// B/O: Back/Cancel | X/Sq: Light | Y/Tri: Camera | RT/R2 or L3: Dash
// View/Share: Map | Menu/Options: Menu | D-Pad & LB/RB: UI / Map Tabs / Tram / Elevator
// ============================================================================
const GP_DEADZONE = 0.18;
const GP_LOOK_SPEED_YAW = 2.35;
const GP_LOOK_SPEED_PITCH = 1.75;
const GP_MAP_TABS = ['7F', '1F', 'EXT', '16F', '9F', 'FAC', 'SAN'];
const GP_ELEV_FLOORS = ['1F', '2F', '3F', '4F', '5F', 'RF'];

const gpState = {
  connected: false,
  index: -1,
  id: '',
  moveX: 0,
  moveY: 0,
  lookX: 0,
  lookY: 0,
  sprintHeld: false,
  adminUpHeld: false,
  adminDownHeld: false,
  prevButtons: new Array(20).fill(false),
  prevNavX: 0,
  prevNavY: 0,
  navRepeatTimer: 0,
  titleRow: 0,       // 0: Character cards, 1: CONTINUE / NEW GAME
  titleActionIdx: 0, // 0: CONTINUE (if enabled), 1: NEW GAME
  confirmIdx: 0,     // 0: YES, 1: NO
  elevCursorIdx: 0,  // 0..5 -> 1F..RF
  wasInElev: false,
  toastTimer: null,
};

function detectControllerFamily(idStr) {
  const s = String(idStr || '');
  if (/dualsense|dualshock|playstation|sony|054c/i.test(s)) return 'PlayStation系コントローラー';
  if (/xbox|xinput|microsoft|045e/i.test(s)) return 'Xbox系コントローラー';
  return 'コントローラー';
}

function showGamepadToast(msg, isDisconnect = false) {
  if (!gamepadToast) return;
  gamepadToast.textContent = msg;
  gamepadToast.classList.toggle('disconnected', !!isDisconnect);
  gamepadToast.classList.remove('hidden');
  if (gpState.toastTimer) clearTimeout(gpState.toastTimer);
  gpState.toastTimer = setTimeout(() => {
    gamepadToast.classList.add('hidden');
  }, 4200);
}

function clearGamepadFocusUI() {
  document.querySelectorAll('.gp-focus').forEach((el) => el.classList.remove('gp-focus'));
}

function resetGamepadInputs() {
  gpState.moveX = 0;
  gpState.moveY = 0;
  gpState.lookX = 0;
  gpState.lookY = 0;
  gpState.sprintHeld = false;
  gpState.adminUpHeld = false;
  gpState.adminDownHeld = false;
  gpState.prevNavX = 0;
  gpState.prevNavY = 0;
  gpState.navRepeatTimer = 0;
  for (let i = 0; i < gpState.prevButtons.length; i++) gpState.prevButtons[i] = false;
  if (!gpState.connected) clearGamepadFocusUI();
}

function getSafeGamepads() {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return [];
  try {
    const raw = navigator.getGamepads();
    return raw ? Array.from(raw) : [];
  } catch {
    return [];
  }
}

function findActiveGamepad() {
  const list = getSafeGamepads();
  if (gpState.index >= 0) {
    const cur = list.find((g) => g && g.connected && g.index === gpState.index);
    if (cur) return cur;
  }
  return list.find((g) => g && g.connected) || null;
}

function markGamepadConnected(gp) {
  if (!gp) return;
  const wasConnected = gpState.connected && gpState.index === gp.index;
  gpState.connected = true;
  gpState.index = gp.index;
  gpState.id = gp.id || '';
  if (!wasConnected) {
    for (let i = 0; i < gpState.prevButtons.length; i++) {
      const b = gp.buttons && gp.buttons[i];
      gpState.prevButtons[i] = Boolean(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.45)));
    }
    gpState.titleRow = 0;
    gpState.titleActionIdx = (continueBtn && !continueBtn.disabled) ? 0 : 1;
    showGamepadToast(`${detectControllerFamily(gp.id)}を接続しました（左スティック移動 / 右スティック視点 / A・×決定）`, false);
    updateGamepadFocusUI();
  }
}

function markGamepadDisconnected(disconnectedIdx) {
  if (!gpState.connected) return;
  if (typeof disconnectedIdx === 'number' && disconnectedIdx !== gpState.index) return;
  // Check if another controller is still connected
  const list = getSafeGamepads();
  const fallback = list.find((g) => g && g.connected && g.index !== disconnectedIdx);
  if (fallback) {
    gpState.index = fallback.index;
    gpState.id = fallback.id || '';
    resetGamepadInputs();
    return;
  }
  gpState.connected = false;
  gpState.index = -1;
  gpState.id = '';
  resetGamepadInputs();
  clearGamepadFocusUI();
  showGamepadToast('コントローラーが切断されました — キーボード・マウスでそのまま操作できます', true);
}

window.addEventListener('gamepadconnected', (e) => {
  if (e && e.gamepad) markGamepadConnected(e.gamepad);
});
window.addEventListener('gamepaddisconnected', (e) => {
  markGamepadDisconnected(e && e.gamepad ? e.gamepad.index : gpState.index);
});

function sampleGamepadStick(rawX, rawY, deadzone = GP_DEADZONE, minOut = 0.12, power = 1.5) {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const y = Number.isFinite(rawY) ? rawY : 0;
  const mag = Math.hypot(x, y);
  if (mag <= deadzone) return { x: 0, y: 0, mag: 0 };
  const norm = Math.min(1.0, (mag - deadzone) / (1.0 - deadzone));
  const curved = minOut + (1.0 - minOut) * Math.pow(norm, power);
  return { x: (x / mag) * curved, y: (y / mag) * curved, mag: curved };
}

function updateGamepadFocusUI() {
  clearGamepadFocusUI();
  if (!gpState.connected) return;
  const confirmOpen = newGameConfirm && !newGameConfirm.classList.contains('hidden');
  if (confirmOpen) {
    const el = gpState.confirmIdx === 0 ? confirmNewYes : confirmNewNo;
    if (el) el.classList.add('gp-focus');
    return;
  }
  if (!state.started || state.menuOpen) {
    if (gpState.titleRow === 0 && charSelectGrid) {
      const selCard = charSelectGrid.querySelector(`.char-card[data-char-id="${selectedCharId}"]`) || charSelectGrid.querySelector('.char-card');
      if (selCard) selCard.classList.add('gp-focus');
    } else {
      const canContinue = continueBtn && !continueBtn.disabled;
      if (!canContinue) gpState.titleActionIdx = 1;
      const btn = gpState.titleActionIdx === 0 && canContinue ? continueBtn : startBtn;
      if (btn) btn.classList.add('gp-focus');
    }
    return;
  }
  const elevKey = getActiveElevKey();
  if (elevKey && !state.mapOpen && !state.dialogueOpen) {
    const elevBtns = [elevBtn1f, elevBtn2f, elevBtn3f, elevBtn4f, elevBtn5f, elevBtnRf];
    const btn = elevBtns[gpState.elevCursorIdx];
    if (btn) btn.classList.add('gp-focus');
  }
}

function pollGamepad(dt) {
  if (state.portraitBlocked) {
    resetGamepadInputs();
    return;
  }
  const gp = findActiveGamepad();
  if (!gp) {
    if (gpState.connected) {
      markGamepadDisconnected(gpState.index);
    }
    return;
  }
  if (!gpState.connected || gp.index !== gpState.index) {
    markGamepadConnected(gp);
  }

  const btns = gp.buttons || [];
  const axes = gp.axes || [];
  const cur = new Array(20).fill(false);
  for (let i = 0; i < 20; i++) {
    const b = btns[i];
    if (!b) continue;
    if (i === 6 || i === 7) {
      cur[i] = Boolean(b.pressed || (typeof b.value === 'number' && b.value > 0.35));
    } else {
      cur[i] = Boolean(b.pressed || (typeof b.value === 'number' && b.value > 0.5));
    }
  }
  const jp = (idx) => cur[idx] && !gpState.prevButtons[idx];

  // Sample sticks with radial deadzone
  const ls = sampleGamepadStick(axes[0] || 0, axes[1] || 0, GP_DEADZONE, 0.12, 1.5);
  const rs = sampleGamepadStick(axes[2] || 0, axes[3] || 0, GP_DEADZONE, 0.0, 1.65);

  // Discrete UI navigation with clean edge + hold repeat (D-Pad OR Left Stick)
  const rawNavX = (cur[15] ? 1 : 0) - (cur[14] ? 1 : 0) || (axes[0] > 0.55 ? 1 : (axes[0] < -0.55 ? -1 : 0));
  const rawNavY = (cur[13] ? 1 : 0) - (cur[12] ? 1 : 0) || (axes[1] > 0.55 ? 1 : (axes[1] < -0.55 ? -1 : 0));
  let stepX = 0;
  let stepY = 0;
  if (rawNavX !== gpState.prevNavX || rawNavY !== gpState.prevNavY) {
    stepX = rawNavX;
    stepY = rawNavY;
    gpState.navRepeatTimer = 0.36;
  } else if (rawNavX !== 0 || rawNavY !== 0) {
    gpState.navRepeatTimer -= dt;
    if (gpState.navRepeatTimer <= 0) {
      stepX = rawNavX;
      stepY = rawNavY;
      gpState.navRepeatTimer = 0.22;
    }
  } else {
    gpState.navRepeatTimer = 0;
  }
  gpState.prevNavX = rawNavX;
  gpState.prevNavY = rawNavY;

  // Always zero live locomotion before handling modal states so menus never drift player!
  gpState.moveX = 0;
  gpState.moveY = 0;
  gpState.lookX = 0;
  gpState.lookY = 0;
  gpState.sprintHeld = false;
  gpState.adminUpHeld = false;
  gpState.adminDownHeld = false;

  // 1) Overwrite New Game Confirmation Modal
  const confirmOpen = newGameConfirm && !newGameConfirm.classList.contains('hidden');
  if (confirmOpen) {
    if (stepX !== 0) {
      gpState.confirmIdx = (gpState.confirmIdx + 1) & 1;
      updateGamepadFocusUI();
    }
    if (jp(0)) {
      const btn = gpState.confirmIdx === 0 ? confirmNewYes : confirmNewNo;
      if (btn) btn.click();
    } else if (jp(1)) {
      if (confirmNewNo) confirmNewNo.click();
    }
    updateGamepadFocusUI();
    for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
    return;
  }

  // 2) Title Screen / Home Character-Select Menu
  if (!state.started || state.menuOpen) {
    const cycleChar = (dir) => {
      if (!CHARACTER_ROSTER.length) return;
      const idx = Math.max(0, CHARACTER_ROSTER.findIndex((c) => c.id === selectedCharId));
      const nextIdx = (idx + dir + CHARACTER_ROSTER.length) % CHARACTER_ROSTER.length;
      selectCharacter(CHARACTER_ROSTER[nextIdx].id);
      updateGamepadFocusUI();
    };
    if (jp(4)) cycleChar(-1);
    else if (jp(5)) cycleChar(1);

    if (stepY !== 0) {
      gpState.titleRow = (gpState.titleRow + 1) & 1;
      if (gpState.titleRow === 1) {
        gpState.titleActionIdx = (continueBtn && !continueBtn.disabled) ? 0 : 1;
      }
      updateGamepadFocusUI();
    }
    if (stepX !== 0) {
      if (gpState.titleRow === 0) {
        cycleChar(stepX > 0 ? 1 : -1);
      } else {
        const canContinue = continueBtn && !continueBtn.disabled;
        gpState.titleActionIdx = canContinue ? ((gpState.titleActionIdx + 1) & 1) : 1;
        updateGamepadFocusUI();
      }
    }

    if (jp(0)) {
      if (gpState.titleRow === 1) {
        const canContinue = continueBtn && !continueBtn.disabled;
        const btn = (gpState.titleActionIdx === 0 && canContinue) ? continueBtn : startBtn;
        if (btn && !btn.disabled) {
          if (btn === startBtn) gpState.confirmIdx = 0;
          btn.click();
        }
      } else {
        startGame();
      }
    } else if (jp(9)) {
      startGame();
    } else if (jp(1) && state.menuOpen && state.started) {
      continueOrResumeGame();
    }
    updateGamepadFocusUI();
    for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
    return;
  }

  if (state.mode === 'transition') {
    for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
    return;
  }

  // 2.5) Admin-Only Teleport Modal
  if (state.teleportOpen) {
    if (jp(1)) {
      toggleTeleportModal(false);
    } else if (stepY !== 0) {
      moveTeleportCursor(stepY > 0 ? 1 : -1);
    } else if (jp(0)) {
      const chosen = ADMIN_TELEPORT_DESTINATIONS[state.teleportCursorIdx];
      if (chosen && !(chosen.isBack && !state.teleportPrevOrigin)) {
        executeAdminTeleport(chosen);
      }
    }
    for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
    return;
  }

  // 3) Evacuation Floorplan Map Modal
  if (state.mapOpen) {
    if (jp(1) || jp(8) || jp(9)) {
      toggleFloorMap(false);
    } else if (stepX !== 0 || jp(4) || jp(5)) {
      const dir = (stepX > 0 || jp(5)) ? 1 : -1;
      const curIdx = Math.max(0, GP_MAP_TABS.indexOf(state.mapViewFloor));
      state.mapViewFloor = GP_MAP_TABS[(curIdx + dir + GP_MAP_TABS.length) % GP_MAP_TABS.length];
      updateMapTabsUI();
      renderFloorMap();
    }
    for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
    return;
  }

  // 4) Examination / Subtitle Dialogue
  if (state.dialogueOpen) {
    if (jp(0)) {
      if (state.typewriterIdx < state.typewriterFull.length) {
        state.typewriterIdx = state.typewriterFull.length;
        dialogueText.textContent = state.typewriterFull;
      } else {
        closeDialogue();
      }
    } else if (jp(1)) {
      closeDialogue();
    }
    for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
    return;
  }

  // 5) Wake-up Sequence
  if (state.mode === 'wakeup') {
    if (jp(0) || jp(1) || jp(9)) {
      enterPlayableMode();
    }
    for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
    return;
  }

  // 6) Active Gameplay (Normal + Admin + Tram + Sanatorium Elevator)
  // Left Stick: analog move (axes[1] negative is forward -> negate to +Z)
  gpState.moveX = ls.x;
  gpState.moveY = -ls.y;
  if (gpState.moveY < -0.35 && state.autoRun) {
    state.autoRun = false;
    if (btnTouchRun) btnTouchRun.classList.remove('active');
  }

  // Right Stick: smooth camera orbit look (same sign convention as mouse drag)
  gpState.lookX = rs.x;
  gpState.lookY = rs.y;
  if (rs.mag > 0) {
    state.camOrbitYaw -= rs.x * GP_LOOK_SPEED_YAW * dt;
    const boundsGp = getActivePitchBounds();
    state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch + rs.y * GP_LOOK_SPEED_PITCH * dt, boundsGp.min, boundsGp.max);
  }

  // Global in-game utility buttons
  if (jp(8) && state.mode === 'play') {
    toggleFloorMap();
  } else if (jp(9)) {
    openHomeMenu();
  } else if (jp(3)) {
    cycleCameraMode();
  } else if (jp(2)) {
    toggleFlashlight();
  }

  if (state.adminMode) {
    gpState.adminUpHeld = cur[0];
    gpState.adminDownHeld = cur[6];
    if (jp(4)) setAdminSpeedStep(-1);
    if (jp(5)) setAdminSpeedStep(1);
  } else {
    // Dash hold: RT/R2 (7) or L3 (10)
    gpState.sprintHeld = cur[7] || cur[10];

    // Tram #127 onboard controls: RB/R1 = depart next stop, LB/L1 = flip direction at Factory No.3
    if (state.zone === 'TRAM_CABIN' && state.mode === 'play') {
      if (jp(5)) {
        if (tramSan.departFromCurrentStop()) updateObjectiveHUD();
      } else if (jp(4)) {
        if (tramSan.toggleTramDirection()) updateObjectiveHUD();
      }
    }

    // Sanatorium Central Elevator floor selection: D-Pad Up/Down or LB/RB moves cursor, A/X confirms floor!
    const elevKey = getActiveElevKey();
    if (elevKey) {
      const ev = tramSan.elevators[elevKey];
      if (!gpState.wasInElev && ev) {
        const idx = GP_ELEV_FLOORS.indexOf(ev.currentFloor);
        gpState.elevCursorIdx = idx >= 0 ? idx : 0;
        gpState.wasInElev = true;
      }
      const dpadUp = jp(12) || jp(4);
      const dpadDown = jp(13) || jp(5);
      if (dpadUp) {
        gpState.elevCursorIdx = (gpState.elevCursorIdx - 1 + GP_ELEV_FLOORS.length) % GP_ELEV_FLOORS.length;
      } else if (dpadDown) {
        gpState.elevCursorIdx = (gpState.elevCursorIdx + 1) % GP_ELEV_FLOORS.length;
      }
      updateGamepadFocusUI();
    } else if (gpState.wasInElev) {
      gpState.wasInElev = false;
      clearGamepadFocusUI();
    }

    // A/X: Examine / Board or Exit Tram / Call Elevator / Confirm Elevator Floor
    if (jp(0) && state.mode === 'play') {
      if (state.activeDynamicAction || state.activeHotspot) {
        executeActiveAction();
      } else if (elevKey) {
        handleElevatorFloorSelect(GP_ELEV_FLOORS[gpState.elevCursorIdx]);
      }
    }

    // B/O: Cancel auto-run or exit gaze mode
    if (jp(1)) {
      if (state.mode === 'gaze') {
        enterPlayableMode();
      } else if (state.autoRun) {
        state.autoRun = false;
        if (btnTouchRun) btnTouchRun.classList.remove('active');
      }
    }
  }

  for (let i = 0; i < 20; i++) gpState.prevButtons[i] = cur[i];
}

canvas.addEventListener('mousedown', (e) => {
  if (!state.started) return;
  // Ignore synthetic mobile compatibility mouse events right after touch -> prevents duplicate camera jumps!
  if (performance.now() - touchState.lastTouchAt < 800) return;
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!isDragging || state.dialogueOpen || state.teleportOpen || state.mode === 'transition') return;
  if (performance.now() - touchState.lastTouchAt < 800) { isDragging = false; return; }
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  state.camOrbitYaw -= dx * 0.0065;
  const boundsM = getActivePitchBounds();
  state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch + dy * 0.005, boundsM.min, boundsM.max);
});
canvas.addEventListener('wheel', (e) => {
  if (state.teleportOpen) return;
  if (state.adminMode && state.started && !state.menuOpen && !state.mapOpen && !state.dialogueOpen) {
    if (e.deltaY < 0) setAdminSpeedStep(1);
    else if (e.deltaY > 0) setAdminSpeedStep(-1);
    return;
  }
  const maxDist = state.zone === 'EXTERIOR' ? 7.5 : 4.2;
  state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.0025, 1.35, maxDist);
}, { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  applyRenderResolution();
  updateOrientationGuard();
  cacheJoyRect();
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
    }
  }
  openDialogue(hs.title, hs.text);
}

function getFloorSurface(x, z, zone) {
  if (zone === 'EXTERIOR' || zone === 'SAN_EXT' || zone === 'FAC_EXT') return 'pavement';
  if (isFactory3Zone(zone)) return 'corridor';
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

function updateProceduralPose(dt, actualMoveDist, isMoving, runBlend) {
  if (!charModel || Object.keys(idleBoneQuats).length === 0) return;

  state.idleTime += dt;
  const breath = Math.sin(state.idleTime * (1.85 + runBlend * 2.2));

  // Smooth acceleration / walk<->dash blend (zero sudden snapping!)
  const targetMove = isMoving ? 1.0 : 0.0;
  const moveRate = isMoving ? 10.5 : 8.0;
  state.moveBlend = THREE.MathUtils.lerp(state.moveBlend, targetMove, 1 - Math.exp(-dt * moveRate));

  const m = state.moveBlend;
  const r = THREE.MathUtils.clamp(runBlend, 0.0, 1.0);

  if (m > 0.02) {
    // Original 72f6827 walk cadence (freq 8.8) smoothly blending into current athletic dash stride!
    const freq = THREE.MathUtils.lerp(8.8, 13.8, r);
    const dPhase = dt * freq * m;
    state.walkPhase += dPhase;
    state.stepAccum += dPhase;
    if (state.stepAccum >= Math.PI && isMoving) {
      state.stepAccum -= Math.PI;
      const surf = getFloorSurface(playerRoot.position.x, playerRoot.position.z, state.zone);
      audio.playFootstep(surf, r > 0.45);
    }

    const s = Math.sin(state.walkPhase);
    const c = Math.cos(state.walkPhase);

    // 1) LEGS: Original 72f6827 natural walk (r=0) smoothly blended into current high-drive dash (r=1)!
    const legAmp      = THREE.MathUtils.lerp(0.50, 0.88, r) * m;
    const kneeAmp     = THREE.MathUtils.lerp(0.52, 1.32, r) * m;
    const forwardBias = (-0.16 * r) * m;
    const lSwingRec   = Math.cos(state.walkPhase + 0.45);
    const rSwingRec   = -lSwingRec;
    const walkKneeL   = Math.max(0, s) * kneeAmp;
    const walkKneeR   = Math.max(0, -s) * kneeAmp;
    const runKneeL    = (0.14 * m) + Math.max(0, lSwingRec) * kneeAmp;
    const runKneeR    = (0.14 * m) + Math.max(0, rSwingRec) * kneeAmp;

    applyCharSpaceBoneRot('LeftUpLeg',  forwardBias - s * legAmp, 0, 0);
    applyCharSpaceBoneRot('RightUpLeg', forwardBias + s * legAmp, 0, 0);
    applyCharSpaceBoneRot('LeftLeg',    THREE.MathUtils.lerp(walkKneeL, runKneeL, r), 0, 0);
    applyCharSpaceBoneRot('RightLeg',   THREE.MathUtils.lerp(walkKneeR, runKneeR, r), 0, 0);
    applyCharSpaceBoneRot('LeftFoot',   0, 0, 0);
    applyCharSpaceBoneRot('RightFoot',  0, 0, 0);

    // 2) ARMS: Natural walk/dash swing; in FIRST PERSON keep real SENTINEL arms low & compact near bottom edges (never covering screen at doors!)
    const isFP        = (CAM_MODES[state.camModeIdx] === 'FIRST PERSON' && state.started && state.mode === 'play');
    const fpTuck      = isFP ? THREE.MathUtils.clamp(state.fpWallTuck || 0, 0, 1) : 0;
    const armAmp      = THREE.MathUtils.lerp(isFP ? 0.24 : 0.38, isFP ? 0.44 : 0.86, r) * m * (1.0 - 0.70 * fpTuck);
    const armFwdBias  = ((-0.10 * r) * m) + (isFP ? -0.14 * (1.0 - fpTuck) : 0.0);
    const armOutClear = THREE.MathUtils.lerp(0.06, 0.055, r) * m + (isFP ? 0.07 * (1.0 - 0.5 * fpTuck) : 0.0);
    applyCharSpaceBoneRot('LeftArm',  armFwdBias + s * armAmp, 0,  armOutClear);
    applyCharSpaceBoneRot('RightArm', armFwdBias - s * armAmp, 0, -armOutClear);

    const elbowBase   = THREE.MathUtils.lerp(0.14, isFP ? 0.68 : 1.54, r) * m + (isFP ? 0.22 * (1.0 - fpTuck) : 0.0);
    const elbowPump   = THREE.MathUtils.lerp(0.04, isFP ? 0.14 : 0.28, r) * m * (1.0 - 0.70 * fpTuck);
    const inwardTuck  = (0.14 * r) * m + (isFP ? 0.04 * (1.0 - fpTuck) : 0.0);
    applyCharSpaceBoneRot('LeftForeArm',  -(elbowBase + Math.max(0, -s) * elbowPump), -inwardTuck, 0);
    applyCharSpaceBoneRot('RightForeArm', -(elbowBase + Math.max(0,  s) * elbowPump),  inwardTuck, 0);

    // 3) TORSO & HEAD: Original subtle walk posture (r=0) -> current sprint forward lean (r=1)
    const lean  = THREE.MathUtils.lerp(0.04, 0.28, r) * m;
    const twist = THREE.MathUtils.lerp(0.05, 0.14, r) * m;
    const idleB = (1.0 - m) * 0.015 * breath;
    applyCharSpaceBoneRot('Spine',  lean * 0.55 + idleB, THREE.MathUtils.lerp(c, s, r) * twist, 0);
    applyCharSpaceBoneRot('Spine1', lean * 0.30,        -s * twist * 0.5, 0);
    applyCharSpaceBoneRot('Spine2', lean * 0.22 + idleB,-s * twist * 0.7, 0);
    applyCharSpaceBoneRot('Head',  -lean * 0.85 + 0.02 * breath, s * 0.05 * (1.0 - r) * m, 0);

    // 4) EXACT SKINNED SHOE-SOLE GROUNDING (keeps stance foot planted flush on floor during walk/run — zero floating, zero sinking!)
    const sprintLift = Math.abs(s) * 0.016 * r * m;
    groundCharacterFeetToFloor(sprintLift);
  } else {
    const lookUpPitch = (state.mode === 'gaze' && (state.gazeType === 'bldg12' || state.gazeType === 'tower16')) ? -0.34 : (state.mode === 'gaze' ? -0.10 : 0.0);
    const gazeHeadYaw = state.mode === 'gaze' ? Math.sin(state.idleTime * 0.35) * 0.14 : Math.sin(state.idleTime * 0.45) * 0.08;
    const tiredBreath = 0.015;
    applyCharSpaceBoneRot('LeftUpLeg',    0, 0, 0);
    applyCharSpaceBoneRot('LeftLeg',      0, 0, 0);
    applyCharSpaceBoneRot('RightUpLeg',   0, 0, 0);
    applyCharSpaceBoneRot('RightLeg',     0, 0, 0);
    applyCharSpaceBoneRot('LeftFoot',     0, 0, 0);
    applyCharSpaceBoneRot('RightFoot',    0, 0, 0);
    const isFP = (CAM_MODES[state.camModeIdx] === 'FIRST PERSON' && state.started && state.mode === 'play');
    const fpTuck = isFP ? THREE.MathUtils.clamp(state.fpWallTuck || 0, 0, 1) : 0;
    applyCharSpaceBoneRot('LeftArm',      isFP ? -0.10 * (1.0 - fpTuck) : 0, 0, isFP ?  0.06 : 0);
    applyCharSpaceBoneRot('RightArm',     isFP ? -0.10 * (1.0 - fpTuck) : 0, 0, isFP ? -0.06 : 0);
    applyCharSpaceBoneRot('LeftForeArm',  isFP ? -0.18 * (1.0 - fpTuck) : 0, isFP ? -0.04 : 0, 0);
    applyCharSpaceBoneRot('RightForeArm', isFP ? -0.18 * (1.0 - fpTuck) : 0, isFP ?  0.04 : 0, 0);
    applyCharSpaceBoneRot('Spine',        tiredBreath * breath, 0, 0);
    applyCharSpaceBoneRot('Spine1',       0, 0, 0);
    applyCharSpaceBoneRot('Spine2',       tiredBreath * 1.2 * breath, 0, 0);
    applyCharSpaceBoneRot('Head',         lookUpPitch + tiredBreath * breath, gazeHeadYaw, 0);
    groundCharacterFeetToFloor(0.0);
  }
}

function groundCharacterFeetToFloor(desiredLift = 0.0) {
  if (!charModel) return;
  charModel.position.y = uprightGroundedY;
  if (!charSoleSamples || charSoleSamples.length === 0) {
    _lastSoleAboveFloor = 0.0;
    return;
  }
  playerRoot.updateMatrixWorld(true);
  let lastMesh = null;
  let minAbove = Infinity;
  const floorY = playerRoot.position.y;
  for (let i = 0; i < charSoleSamples.length; i++) {
    const s = charSoleSamples[i];
    const sm = s.mesh;
    if (sm !== lastMesh) {
      if (sm.skeleton) sm.skeleton.update();
      lastMesh = sm;
    }
    sm.getVertexPosition(s.index, _soleTmpV);
    _soleTmpV.applyMatrix4(sm.matrixWorld);
    const above = _soleTmpV.y - floorY;
    if (above < minAbove) minAbove = above;
  }
  if (Number.isFinite(minAbove)) {
    const target = desiredLift - 0.006;
    const delta = THREE.MathUtils.clamp(target - minAbove, -0.22, 0.16);
    charModel.position.y = uprightGroundedY + delta;
    _lastSoleAboveFloor = minAbove + delta;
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
  const boxes = nearbyLosBoxes || losWallBoxes;
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    if (box.containsPoint(fromPos) || box.containsPoint(toPos)) continue;
    if (_losRay.intersectBox(box, _losHit)) {
      const d = fromPos.distanceTo(_losHit);
      if (d < fullDist - 0.20) return false;
    }
  }
  return true;
}

const _safeEuler = new THREE.Euler(0, 0, 0, 'YXZ');
function safeLookAtHorizontal(targetPos) {
  camera.up.set(0, 1, 0);
  // Guarantee non-degenerate horizontal separation so camera.lookAt NEVER hits the gimbal pole or tilts roll!
  const dx = targetPos.x - camera.position.x;
  const dz = targetPos.z - camera.position.z;
  const hDist = Math.hypot(dx, dz);
  if (hDist < 0.28) {
    const fYaw = state.camOrbitYaw + Math.PI;
    targetPos.x = camera.position.x + Math.sin(fYaw) * 0.65;
    targetPos.z = camera.position.z + Math.cos(fYaw) * 0.65;
  }
  camera.lookAt(targetPos);
  // Hard-zero camera roll (Z rotation in YXZ order) so screen horizon NEVER tilts!
  _safeEuler.setFromQuaternion(camera.quaternion, 'YXZ');
  if (Math.abs(_safeEuler.z) > 1e-4) {
    _safeEuler.z = 0;
    camera.quaternion.setFromEuler(_safeEuler);
  }
}

let _prevCamZone = '';
function snapCameraToPlayerImmediate(preferPlayerForward = false) {
  const px = playerRoot.position.x;
  const py = playerRoot.position.y;
  const pz = playerRoot.position.z;
  const isSanIndoor = isSanatoriumZone(state.zone) && state.zone !== 'SAN_EXT';
  // On elevator exit / admin exit, default behind player's facing direction so the camera looks cleanly forward down the corridor!
  const defaultYaw = preferPlayerForward ? (state.yaw + Math.PI) : state.camOrbitYaw;
  let bestYaw = defaultYaw;
  let bestClear = -1;
  const probeY = py + 1.28;
  _camPivot.set(px, probeY, pz);
  clampCameraInsideInterior(_camPivot, py, state.zone);
  const baseGoalDist = state.zone === 'SAN_1F' ? 3.4 : (isSanIndoor && state.zone.endsWith('_CORR') ? 2.45 : 2.25);
  const candidateYaws = [defaultYaw, state.camOrbitYaw, 0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5, Math.PI * 0.25, -Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75];
  for (const cy of candidateYaws) {
    _camGoalPos.set(_camPivot.x + Math.sin(cy) * baseGoalDist, py + 1.44, _camPivot.z + Math.cos(cy) * baseGoalDist);
    clampCameraInsideInterior(_camGoalPos, py, state.zone);
    const d = Math.min(resolveCameraCollision(_camPivot, _camGoalPos), _camPivot.distanceTo(_camGoalPos));
    if (d > bestClear + 0.08) {
      bestClear = d;
      bestYaw = cy;
    }
    if (cy === defaultYaw && d >= 1.25) break; // Default behind-player angle already has plenty of room!
  }
  state.camOrbitYaw = bestYaw;
  state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch, -0.20, 0.30);
  const useDist = Math.max(0.75, Math.min(baseGoalDist, bestClear));
  state.camActualDist = useDist;
  camera.position.set(
    _camPivot.x + Math.sin(bestYaw) * useDist,
    py + 1.44,
    _camPivot.z + Math.cos(bestYaw) * useDist
  );
  pushCameraOutOfBoxes(camera.position, _camPivot, 0.20);
  clampCameraInsideInterior(camera.position, py, state.zone);
  _curLook.set(px - Math.sin(bestYaw) * 1.15, py + 1.08, pz - Math.cos(bestYaw) * 1.15);
  safeLookAtHorizontal(_curLook);
  setCharacterCameraFade(camera.position.distanceTo(_camPivot));
  _prevCamZone = state.zone;
}

const _expBox = new THREE.Box3();
// Exact analytical Sanatorium wall/drum/jamb/pillar/roof/hut blocker for line-of-sight camera ray-marching!
// Guarantees FOLLOW/SHOULDER cameras NEVER clip inside cylindrical drum walls, doorway jambs, 2F bridge walls,
// 1F columns, RF disc roof, or RF huts — even when entering the RF/1F elevator sideways or spinning 360° against walls!
function isSanatoriumCameraBlocked(sx, sy, sz, py, zone) {
  const dx = sx - SAN_CX;
  const dz = sz - SAN_CZ;
  const r  = Math.hypot(dx, dz);
  const ry = sy - py;
  if (ry < 0.34) return true;
  const ev = (typeof tramSan !== 'undefined' && tramSan) ? tramSan.elevators.central : null;

  if (zone === 'SAN_ELEV_CENTRAL') {
    const cabOpen = Boolean(ev && !ev.moving && (ev.doorOpen > 0.35 || ev.doorTarget > 0.5));
    if (cabOpen && dx < -1.25 && dx >= -11.5 && Math.abs(dz) <= 1.05 && ry <= 2.16) return false;
    return Math.abs(dx) > 1.32 || Math.abs(dz) > 1.32 || ry > 2.22;
  }

  const floorKey = zone === 'SAN_1F' ? '1F' : (zone === 'SAN_RF' ? 'RF' : zone.slice(4, 6));
  const flDoorOpen  = Boolean(ev && ev.currentFloor === floorKey && !ev.moving && ev.doorOpen > 0.55);
  const outer1fOpen = Boolean(ev && ev.currentFloor === '1F' && (ev.lobby1fDoorOpen ?? 1.0) >= 0.55);
  const outerRfOpen = Boolean(ev && ev.currentFloor === 'RF' && (ev.rfDoorOpen ?? 1.0) >= 0.55);

  // 1) Inner circular shaft drum wall (r < 3.48 outside doorway) & closed cab door (x > cx - 2.38 inside drum)
  if (r < 3.48 && Math.abs(dz) >= 0.88) return true;
  if (r < 11.45 && dx > -2.38) {
    if (flDoorOpen && ry <= 2.16 && dx <= 1.32 && (dx <= -1.55 ? Math.abs(dz) <= 0.66 : Math.abs(dz) <= 1.32)) {
      return false;
    }
    return true;
  }

  // 2) Drum vestibule side walls & ceiling (inside central core r < 11.75, x <= cx - 2.38)
  if (r < 11.75) {
    const vestCeil = zone === 'SAN_RF' ? 3.12 : 3.04;
    if (Math.abs(dz) >= 1.52 || ry >= vestCeil || dx > -2.38) return true;
    return false;
  }

  // 3) SOLID CENTRAL CYLINDRICAL DRUM WALL (r ∈ [11.55 .. 12.56]):
  //    Open ONLY inside the exact West doorway aperture (blocks sideways clipping into concrete jambs & drum walls!)
  const drumTop = zone === 'SAN_RF' ? 7.65 : (zone === 'SAN_1F' ? 6.60 : 4.20);
  if (r >= 11.55 && r <= 12.56 && ry <= drumTop) {
    if (zone === 'SAN_1F') {
      if (outer1fOpen && dx < -10.5 && Math.abs(dz) <= 0.78 && ry <= 2.24) return false;
      return true;
    }
    if (zone === 'SAN_RF') {
      if (outerRfOpen && dx < -10.5 && Math.abs(dz) <= 0.78 && ry <= 2.24) return false;
      return true;
    }
    // 2F-5F open West bridge transition into drum vestibule (below 2.75m lintel beam!)
    if (dx < -10.5 && Math.abs(dz) <= 1.50 && ry <= 2.46) return false;
    return true;
  }

  // 4) SAN_1F Grand Lobby: outer circular wall, ceiling/arches, and 20 structural concrete columns
  if (zone === 'SAN_1F') {
    if (ry >= 5.15) return true;
    if (r >= SAN_LOBBY_R - 0.92 && !(dx < -12.0 && Math.abs(dz) <= 4.10)) return true;
    const colRadii = [14.20, 20.80];
    const colStep = (Math.PI * 2.0) / 10;
    for (let ri = 0; ri < 2; ri++) {
      const cr = colRadii[ri];
      if (Math.abs(r - cr) > 1.55) continue;
      for (let k = 0; k < 10; k++) {
        const ang = Math.PI + (k + 0.5) * colStep;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const lx = dx - ca * cr, lz = dz - sa * cr;
        if (Math.abs(lx * ca + lz * sa) < 1.04 && Math.abs(-lx * sa + lz * ca) < 1.04) return true;
      }
    }
    return false;
  }

  // 5) SAN_RF Rooftop: cantilevered disc roof, truss signboard, foreground equipment huts & curb
  if (zone === 'SAN_RF') {
    if (r <= 17.95 && ry >= 6.38 && ry <= 9.25) return true;
    if (dx >= -18.0 && dx <= -11.4 && dz >= -12.2 && dz <= -0.6 && ry >= 3.65 && ry <= 6.75) return true;
    if (r >= 32.95 && r <= 34.05 && ry <= 0.78) return true;
    if (r >= 54.5) return true;
    const rfHuts = [
      [Math.PI - 0.36, 25.0, 5.2, 4.1, 4.6],
      [Math.PI + 0.56, 30.8, 4.2, 3.3, 3.8],
    ];
    for (let i = 0; i < rfHuts.length; i++) {
      const [hAng, hR, szR, szH, szT] = rfHuts[i];
      if (ry > szH + 0.75) continue;
      const ca = Math.cos(hAng), sa = Math.sin(hAng);
      const lx = dx - ca * hR, lz = dz - sa * hR;
      if (Math.abs(lx * ca + lz * sa) <= szR * 0.5 + 0.58 && Math.abs(-lx * sa + lz * ca) <= szT * 0.5 + 0.98) return true;
    }
    return false;
  }

  // 6) SAN_2F..5F West Bridge, Circular Corridor, Rooms & Balconies
  const isUpper  = zone.startsWith('SAN_4F') || zone.startsWith('SAN_5F');
  const rCorrIn  = isUpper ? 30.0 : 26.0;
  const rCorrOut = isUpper ? 35.5 : 31.5;
  const rRoomOut = isUpper ? 51.0 : 44.0;
  const rBalcOut = isUpper ? 58.0 : 50.0;
  if (zone.endsWith('_CORR')) {
    if (r <= rCorrIn + 0.50) {
      if (dx < -11.5 && Math.abs(dz) <= 1.48 && ry <= 2.48) return false;
      return true;
    }
    if (r >= rCorrOut - 0.48 || ry >= 3.65) return true;
    return false;
  }
  if (zone.includes('_R')) {
    if (r <= rCorrOut + 0.36 || r >= rRoomOut - 0.44 || ry >= 3.72) return true;
    return false;
  }
  if (zone.endsWith('_BALC')) {
    if (r <= rRoomOut - 0.45 || r >= rBalcOut - 0.48) return true;
    return false;
  }
  return false;
}

const _tramDynBox = new THREE.Box3();
function getLiveTramObstacleBox() {
  if (typeof tramSan === 'undefined' || !tramSan || !tramSan.tram || tramSan.tram.playerOnboard) return null;
  const tz = tramSan.tram.z;
  _tramDynBox.min.set(TRAM_X - 1.42, GROUND_Y + 0.15, tz - 5.95);
  _tramDynBox.max.set(TRAM_X + 1.42, GROUND_Y + 3.55, tz + 5.95);
  return _tramDynBox;
}

function resolveCameraCollision(pivot, desiredPos, pad = 0.22) {
  _camRayDir.subVectors(desiredPos, pivot);
  const fullDist = _camRayDir.length();
  if (fullDist < 0.04) return fullDist;
  _camRayDir.divideScalar(fullDist);

  // Sweep inflated AABBs (Minkowski sum = exact sphere/box clearance probe against walls, floors, ceilings, doors, railings, shelters & tram body!)
  let minT = fullDist;
  const boxes = nearbyCamBoxes || cameraColBoxes;
  const liveTramBox = (state.zone === 'EXTERIOR' || state.zone === 'FAC_EXT' || state.zone === 'SAN_EXT') ? getLiveTramObstacleBox() : null;
  const totalBoxes = boxes.length + (liveTramBox ? 1 : 0);
  for (let i = 0; i < totalBoxes; i++) {
    const box = i < boxes.length ? boxes[i] : liveTramBox;
    if (box.containsPoint(pivot)) continue;
    _expBox.copy(box).expandByScalar(pad);
    if (_expBox.containsPoint(pivot)) {
      // Pivot is within `pad` of this solid wall/slab: test raw box so we pull right up to the safe face instead of skipping the wall!
      _camRay.set(pivot, _camRayDir);
      if (_camRay.intersectBox(box, _camHit)) {
        const dRaw = Math.max(0.0, pivot.distanceTo(_camHit) - pad);
        if (dRaw < minT) minT = dRaw;
      }
      continue;
    }
    _camRay.set(pivot, _camRayDir);
    if (_camRay.intersectBox(_expBox, _camHit)) {
      const d = pivot.distanceTo(_camHit);
      if (d < minT) minT = d;
    }
  }

  // Exact analytical Sanatorium line-of-sight wall/drum/jamb/pillar/roof/hut ray-march!
  if (!state.adminMode && isSanatoriumZone(state.zone) && state.zone !== 'SAN_EXT') {
    const pyFloor = playerRoot.position.y;
    const steps = Math.max(20, Math.ceil(fullDist / 0.09));
    for (let s = 1; s <= steps; s++) {
      const frac = s / steps;
      const sx = pivot.x + _camRayDir.x * fullDist * frac;
      const sy = pivot.y + _camRayDir.y * fullDist * frac;
      const sz = pivot.z + _camRayDir.z * fullDist * frac;
      if (isSanatoriumCameraBlocked(sx, sy, sz, pyFloor, state.zone)) {
        const hitD = Math.max(0.45, fullDist * ((s - 1) / steps) - 0.08);
        if (hitD < minT) minT = hitD;
        break;
      }
    }
  }

  // Terrain slope clearance probe when outdoors (prevents camera from ever clipping into hillside ridges or slopes!)
  if (state.zone === 'EXTERIOR' || state.zone === 'SAN_EXT' || state.zone === 'FAC_EXT') {
    for (let s = 1; s <= 8; s++) {
      const frac = s / 8;
      const sx = pivot.x + _camRayDir.x * fullDist * frac;
      const sy = pivot.y + _camRayDir.y * fullDist * frac;
      const sz = pivot.z + _camRayDir.z * fullDist * frac;
      const terrY = getExteriorHeightY(sx, sz) + 0.46;
      if (sy < terrY) {
        const hitD = Math.max(0.12, fullDist * frac - 0.16);
        if (hitD < minT) minT = hitD;
        break;
      }
    }
  }

  if (minT < fullDist) {
    return Math.max(0.08, minT - 0.06);
  }
  return fullDist;
}

// Final solid-volume guard: if camera position ever lands inside or within `pad` of ANY wall/slab/pillar/door box,
// pull it straight toward the guaranteed-safe pivot until clear!
function pushCameraOutOfBoxes(pos, pivot, pad = 0.18) {
  const boxes = nearbyCamBoxes || cameraColBoxes;
  const liveTramBox = (state.zone === 'EXTERIOR' || state.zone === 'FAC_EXT' || state.zone === 'SAN_EXT') ? getLiveTramObstacleBox() : null;
  const totalBoxes = boxes.length + (liveTramBox ? 1 : 0);
  for (let pass = 0; pass < 3; pass++) {
    let hitAny = false;
    for (let i = 0; i < totalBoxes; i++) {
      const box = i < boxes.length ? boxes[i] : liveTramBox;
      if (box.containsPoint(pivot)) continue;
      _expBox.copy(box).expandByScalar(pad);
      if (_expBox.containsPoint(pos)) {
        hitAny = true;
        // Pull pos back to just outside the box along pivot -> pos
        const dSafe = resolveCameraCollision(pivot, pos, pad);
        _camRayDir.subVectors(pos, pivot);
        const curD = _camRayDir.length();
        if (curD > 1e-4) {
          pos.copy(pivot).addScaledVector(_camRayDir, Math.min(1.0, dSafe / curD));
        } else {
          pos.copy(pivot);
        }
      }
    }
    if (!hitAny) break;
  }
}

// Second-line interior/terrain volume clamp so camera can NEVER clip inside walls, doors, ceilings, or sloped hillside!
function clampCameraInsideInterior(pos, py, zone) {
  if (zone === 'EXTERIOR' || zone === 'SAN_EXT') {
    const surfY = getExteriorHeightY(pos.x, pos.z);
    pos.y = Math.max(pos.y, surfY + 0.56);
    if (zone === 'EXTERIOR' && addedSolidCamBoxes.length > 0) {
      const m = 0.26;
      for (let i = 0; i < addedSolidCamBoxes.length; i++) {
        const b = addedSolidCamBoxes[i];
        if (pos.y < b.min.y - 0.5 || pos.y > b.max.y + 0.5) continue;
        if (pos.x > b.min.x - m && pos.x < b.max.x + m && pos.z > b.min.z - m && pos.z < b.max.z + m) {
          const dL = Math.abs(pos.x - (b.min.x - m));
          const dR = Math.abs((b.max.x + m) - pos.x);
          const dN = Math.abs(pos.z - (b.min.z - m));
          const dS = Math.abs((b.max.z + m) - pos.z);
          const mn = Math.min(dL, dR, dN, dS);
          if (mn === dL) pos.x = b.min.x - m;
          else if (mn === dR) pos.x = b.max.x + m;
          else if (mn === dN) pos.z = b.min.z - m;
          else pos.z = b.max.z + m;
        }
      }
    }
    return;
  }
  if (zone === 'SAN_RF') {
    const dxR = pos.x - SAN_CX;
    const dzR = pos.z - SAN_CZ;
    const rR = Math.hypot(dxR, dzR);
    const evRf = (typeof tramSan !== 'undefined' && tramSan) ? tramSan.elevators.central : null;
    const rfDoorOpen = Boolean(evRf && evRf.currentFloor === 'RF' && !evRf.moving && evRf.doorOpen > 0.55);
    const outerRfOpen = Boolean(evRf && evRf.currentFloor === 'RF' && (evRf.rfDoorOpen ?? 1.0) >= 0.52);
    const playerInRfVest = (typeof playerRoot !== 'undefined' && playerRoot) && (playerRoot.position.x > SAN_CX - SAN_CORE_R - 0.08 && playerRoot.position.x <= SAN_CX - 1.45 && Math.abs(playerRoot.position.z - SAN_CZ) <= 2.35);
    // NEVER trap camera on opposite side of closed RF outer steel door / drum wall from player!
    if (!playerInRfVest && !outerRfOpen && pos.x > SAN_CX - SAN_CORE_R - 0.45 && Math.abs(dzR) <= 3.1) {
      pos.x = SAN_CX - SAN_CORE_R - 0.45;
    }
    // Allow camera seamlessly inside the RF rooftop drum vestibule & open elevator doorway (NEVER snap past the drum wall!)
    if ((playerInRfVest && pos.x > SAN_CX - SAN_CORE_R - 0.35) || (pos.x > SAN_CX - SAN_CORE_R - 0.12 && pos.x <= SAN_CX + 1.45 && Math.abs(dzR) <= 2.35 && (playerInRfVest || outerRfOpen))) {
      if (pos.x > SAN_CX - 2.32 && rfDoorOpen && Math.abs(dzR) <= 1.25) {
        pos.x = Math.min(pos.x, SAN_CX + 1.35);
        pos.z = THREE.MathUtils.clamp(pos.z, SAN_CZ - (pos.x > SAN_CX - 1.58 ? 1.38 : 0.70), SAN_CZ + (pos.x > SAN_CX - 1.58 ? 1.38 : 0.70));
        pos.y = THREE.MathUtils.clamp(pos.y, py + 0.46, py + 2.20);
      } else {
        pos.x = Math.min(pos.x, SAN_CX - 2.32);
        if (!outerRfOpen) pos.x = Math.max(pos.x, SAN_CX - SAN_CORE_R + 0.35);
        pos.z = THREE.MathUtils.clamp(pos.z, SAN_CZ - 1.44, SAN_CZ + 1.44);
        pos.y = THREE.MathUtils.clamp(pos.y, py + 0.46, py + 2.38);
      }
      return;
    }
    // Keep camera below 2.55m RF outer doorway lintel when walking through threshold
    if (pos.x >= SAN_CX - SAN_CORE_R - 0.65 && pos.x <= SAN_CX - SAN_CORE_R + 0.10 && Math.abs(dzR) <= 1.45) {
      pos.y = THREE.MathUtils.clamp(pos.y, py + 0.46, py + 2.28);
      if (!outerRfOpen) pos.x = Math.min(pos.x, SAN_CX - SAN_CORE_R - 0.45);
      return;
    }
    pos.y = Math.max(pos.y, py + 0.48);
    if (rR > 54.5) {
      pos.x = SAN_CX + (dxR / rR) * 54.5;
      pos.z = SAN_CZ + (dzR / rR) * 54.5;
    } else if (rR < SAN_CORE_R + 0.62 && rR > 1e-4) {
      pos.x = SAN_CX + (dxR / rR) * (SAN_CORE_R + 0.62);
      pos.z = SAN_CZ + (dzR / rR) * (SAN_CORE_R + 0.62);
    }
    return;
  }
  if (zone === 'TRAM_CABIN') {
    const tz = (typeof tramSan !== 'undefined' && tramSan) ? tramSan.tram.z : ST1_Z;
    // Keep camera strictly inside clear center aisle corridor (clear of seats, walls & ceiling!)
    pos.x = THREE.MathUtils.clamp(pos.x, TRAM_X - 0.56, TRAM_X + 0.56);
    pos.z = THREE.MathUtils.clamp(pos.z, tz - 4.70, tz + 4.70);
    pos.y = THREE.MathUtils.clamp(pos.y, py + 0.58, py + 1.98);
    return;
  }
  if (zone === 'SAN_ELEV_CENTRAL') {
    const ev = (typeof tramSan !== 'undefined' && tramSan) ? tramSan.elevators.central : null;
    if (ev) {
      const cabOpen = !ev.moving && (ev.doorOpen > 0.35 || ev.doorTarget > 0.5);
      const minX = (cabOpen && Math.abs(pos.z - ev.cz) <= 1.02) ? (ev.cx - 4.20) : (ev.cx - 1.30);
      pos.x = THREE.MathUtils.clamp(pos.x, minX, ev.cx + 1.30);
      pos.z = THREE.MathUtils.clamp(pos.z, ev.cz - 1.30, ev.cz + 1.30);
      pos.y = THREE.MathUtils.clamp(pos.y, ev.y + 0.48, ev.y + 2.16);
    }
    return;
  }
  if (isFactory3Zone(zone)) {
    clampCameraInsideFactory3(pos, py, zone, typeof factory3Sys !== 'undefined' && factory3Sys ? factory3Sys.getCamBoxes() : null);
    return;
  }
  if (isSanatoriumZone(zone)) {
    // Full watertight polar-coordinate & West vestibule/bridge camera clamp inside Sanatorium 1F Lobby, 2F-5F Corridors, Rooms & Balconies!
    const ev = (typeof tramSan !== 'undefined' && tramSan) ? tramSan.elevators.central : null;
    pos.y = THREE.MathUtils.clamp(pos.y, py + 0.44, py + 3.55);
    const dxS = pos.x - SAN_CX;
    const dzS = pos.z - SAN_CZ;
    const rS = Math.hypot(dxS, dzS);
    const angS = Math.atan2(dzS, dxS);
    const inWestEntry = (pos.x >= SAN_CX - 36.0 && pos.x <= SAN_CX - 12.0 && Math.abs(dzS) <= 4.5);

    if (zone === 'SAN_1F') {
      const door1fOpen = Boolean(ev && ev.currentFloor === '1F' && !ev.moving && ev.doorOpen > 0.55);
      const outer1fOpen = Boolean(ev && ev.currentFloor === '1F' && (ev.lobby1fDoorOpen ?? 1.0) >= 0.52);
      const playerIn1FVest = (typeof playerRoot !== 'undefined' && playerRoot) && (playerRoot.position.x > SAN_CX - SAN_CORE_R - 0.08 && playerRoot.position.x <= SAN_CX - 1.45 && Math.abs(playerRoot.position.z - SAN_CZ) <= 2.35);
      // NEVER let the camera sit on the opposite side of the closed 1F outer steel door / drum wall from the player!
      if (!playerIn1FVest && !outer1fOpen && pos.x > SAN_CX - SAN_CORE_R - 0.45 && Math.abs(dzS) <= 3.1) {
        pos.x = SAN_CX - SAN_CORE_R - 0.45;
      }
      // Inside 1F drum vestibule or open central elevator cab threshold (NEVER snap past the solid drum wall!)
      if (pos.x > SAN_CX - SAN_CORE_R - 0.12 && pos.x <= SAN_CX + 1.45 && Math.abs(dzS) <= 2.35 && (playerIn1FVest || outer1fOpen)) {
        if (pos.x > SAN_CX - 2.28 && door1fOpen && Math.abs(dzS) <= 1.25) {
          pos.x = Math.min(pos.x, SAN_CX + 1.35);
          pos.z = THREE.MathUtils.clamp(pos.z, SAN_CZ - (pos.x > SAN_CX - 1.58 ? 1.42 : 0.72), SAN_CZ + (pos.x > SAN_CX - 1.58 ? 1.42 : 0.72));
          pos.y = THREE.MathUtils.clamp(pos.y, py + 0.44, py + 2.20);
        } else {
          pos.x = Math.min(pos.x, SAN_CX - 2.28);
          if (!outer1fOpen) pos.x = Math.max(pos.x, SAN_CX - SAN_CORE_R + 0.35);
          pos.z = THREE.MathUtils.clamp(pos.z, SAN_CZ - 1.56, SAN_CZ + 1.56);
          pos.y = THREE.MathUtils.clamp(pos.y, py + 0.44, py + 2.38);
        }
        return;
      }
      // Keep camera safely below the 2.55m 1F outer door lintel right at the doorway transition!
      if (pos.x >= SAN_CX - SAN_CORE_R - 0.65 && pos.x <= SAN_CX - SAN_CORE_R + 0.10 && Math.abs(dzS) <= 1.45) {
        pos.y = THREE.MathUtils.clamp(pos.y, py + 0.44, py + 2.28);
        if (!outer1fOpen) pos.x = Math.min(pos.x, SAN_CX - SAN_CORE_R - 0.45);
      } else if (!inWestEntry) {
        const clR = THREE.MathUtils.clamp(rS, SAN_CORE_R + 0.65, SAN_LOBBY_R - 1.15);
        if (rS > 1e-4) { pos.x = SAN_CX + (dxS / rS) * clR; pos.z = SAN_CZ + (dzS / rS) * clR; }
      }
      // Also prevent camera from sitting right inside the drum wall facade when near the closed elevator door!
      if (!playerIn1FVest && !outer1fOpen && rS < SAN_CORE_R + 0.48 && rS > 1e-4 && !(Math.abs(dzS) <= 2.35 && pos.x <= SAN_CX - SAN_CORE_R - 0.44)) {
        pos.x = SAN_CX + (dxS / rS) * (SAN_CORE_R + 0.65);
        pos.z = SAN_CZ + (dzS / rS) * (SAN_CORE_R + 0.65);
      }
      // Push camera cleanly outside the 20 structural 1F concrete columns (2-tier plinth half-size 0.78m + 0.28m pad)
      const colRadii = [14.20, 20.80];
      const colStep = (Math.PI * 2.0) / 10;
      for (let ri = 0; ri < colRadii.length; ri++) {
        const cr = colRadii[ri];
        for (let k = 0; k < 10; k++) {
          const ca = Math.cos(Math.PI + (k + 0.5) * colStep);
          const sa = Math.sin(Math.PI + (k + 0.5) * colStep);
          const lx = (pos.x - SAN_CX) - ca * cr;
          const lz = (pos.z - SAN_CZ) - sa * cr;
          const pr = lx * ca + lz * sa;
          const pt = -lx * sa + lz * ca;
          const halfP = 1.06;
          if (Math.abs(pr) < halfP && Math.abs(pt) < halfP) {
            const ox = halfP - Math.abs(pr);
            const oz = halfP - Math.abs(pt);
            if (ox < oz) {
              const s = pr >= 0 ? 1 : -1;
              pos.x = SAN_CX + ca * cr + ca * (s * halfP) - sa * pt;
              pos.z = SAN_CZ + sa * cr + sa * (s * halfP) + ca * pt;
            } else {
              const s = pt >= 0 ? 1 : -1;
              pos.x = SAN_CX + ca * cr + ca * pr - sa * (s * halfP);
              pos.z = SAN_CZ + sa * cr + sa * pr + ca * (s * halfP);
            }
          }
        }
      }
      return;
    }

    const floorKey = zone.slice(4, 6); // '2F'..'5F'
    const isUpper = zone.startsWith('SAN_4F') || zone.startsWith('SAN_5F');
    const rCorrIn  = isUpper ? 30.0 : 26.0;
    const rCorrOut = isUpper ? 35.5 : 31.5;
    const rRoomOut = isUpper ? 51.0 : 44.0;
    const rBalcOut = isUpper ? 58.0 : 50.0;
    if (zone.endsWith('_CORR')) {
      const flDoorOpen = Boolean(ev && ev.currentFloor === floorKey && !ev.moving && ev.doorOpen > 0.55);
      const playerInWestBridge = (typeof playerRoot !== 'undefined' && playerRoot) && (playerRoot.position.x >= SAN_CX - rCorrIn - 0.85 && playerRoot.position.x <= SAN_CX - 1.45 && Math.abs(playerRoot.position.z - SAN_CZ) <= 2.35);
      // Continuous West Elevator Vestibule + Bridge Corridor (from cab x=cx+1.35 all the way to circular corridor ring x=cx-rCorrIn-0.85!)
      // Checking playerInWestBridge too ensures 360° camera rotation near bridge side walls NEVER teleports camera 24m down the hall!
      if ((playerInWestBridge && pos.x >= SAN_CX - rCorrIn - 1.55) || (pos.x >= SAN_CX - rCorrIn - 0.85 && pos.x <= SAN_CX + 1.45 && Math.abs(dzS) <= 2.35)) {
        if (pos.x > SAN_CX - 2.32 && flDoorOpen && Math.abs(dzS) <= 1.25) {
          // Safely inside the open elevator cab doorway right behind the exiting player!
          pos.x = Math.min(pos.x, SAN_CX + 1.35);
          pos.z = THREE.MathUtils.clamp(pos.z, SAN_CZ - (pos.x > SAN_CX - 1.58 ? 1.38 : 0.70), SAN_CZ + (pos.x > SAN_CX - 1.58 ? 1.38 : 0.70));
          pos.y = THREE.MathUtils.clamp(pos.y, py + 0.44, py + 2.20);
        } else {
          // Inside West drum vestibule & bridge corridor (strictly inside side walls ±1.44 & below 2.75m lintel beam!)
          pos.x = Math.min(pos.x, SAN_CX - 2.32);
          pos.z = THREE.MathUtils.clamp(pos.z, SAN_CZ - 1.44, SAN_CZ + 1.44);
          pos.y = THREE.MathUtils.clamp(pos.y, py + 0.44, py + 2.45);
        }
        return;
      }
      // Circular corridor ring (actual wall faces rIn+0.365 .. rOut-0.325; player [rIn+0.85..rOut-0.85] -> camera stays >= 0.48m clear of walls & >= 0.35m from player!)
      const clR = THREE.MathUtils.clamp(rS, rCorrIn + 0.52, rCorrOut - 0.50);
      if (rS > 1e-4) { pos.x = SAN_CX + (dxS / rS) * clR; pos.z = SAN_CZ + (dzS / rS) * clR; }
      pos.y = THREE.MathUtils.clamp(pos.y, py + 0.44, py + 2.85);
    } else if (zone.includes('_R')) {
      const stepA = (Math.PI * 2) / SAN_N_BAYS;
      const roomNum = parseInt(zone.slice(-2), 10);
      const bayIdx = Number.isFinite(roomNum) && roomNum >= 1 ? (roomNum - 1) : (((Math.round(angS / stepA)) % SAN_N_BAYS) + SAN_N_BAYS) % SAN_N_BAYS;
      const bayAng = bayIdx * stepA;
      let dAng = angS - bayAng;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      const clR = THREE.MathUtils.clamp(rS, rCorrOut + 0.56, rRoomOut - 0.56);
      const clAng = bayAng + THREE.MathUtils.clamp(dAng, -stepA * 0.36, stepA * 0.36);
      pos.x = SAN_CX + Math.cos(clAng) * clR;
      pos.z = SAN_CZ + Math.sin(clAng) * clR;
    } else if (zone.endsWith('_BALC')) {
      const clR = THREE.MathUtils.clamp(rS, rRoomOut - 0.35, rBalcOut - 0.62);
      if (rS > 1e-4) { pos.x = SAN_CX + (dxS / rS) * clR; pos.z = SAN_CZ + (dzS / rS) * clR; }
    }
    return;
  }
  // Strictly below all ceiling slabs & ceiling lamps (2.10m max relative to current floor!)
  pos.y = THREE.MathUtils.clamp(pos.y, py + 0.36, py + 2.10);
  if (zone === 'ROOM_704') {
    pos.x = THREE.MathUtils.clamp(pos.x, -2.62, 2.62);
    pos.z = THREE.MathUtils.clamp(pos.z, -7.52, -0.34);
  } else if (zone === 'CORRIDOR_7F') {
    pos.x = THREE.MathUtils.clamp(pos.x, -17.00, 17.00);
    pos.z = THREE.MathUtils.clamp(pos.z, 0.82, 2.26);
  } else if (zone === 'STAIRWELL') {
    // Enlarged 6.40m x 7.20m Building 12 Stairwell safe inner volume (clear of outer walls, flights & overhead landings!)
    const minStairCamZ = (py > -0.78 || py < LOBBY_1F_Y + 0.78) ? 2.74 : 2.94;
    pos.x = THREE.MathUtils.clamp(pos.x, 0.24, 5.72);
    pos.z = THREE.MathUtils.clamp(pos.z, minStairCamZ, 9.32);
    // Exact analytical floor & overhead flight/landing slab height at camera (pos.x, pos.z) so camera NEVER clips 6F/5F/4F/3F/2F slabs!
    let camFloorY = py;
    let camCeilY = py + 2.25;
    if (pos.z <= 4.38) {
      let bestF = py, bestD = 99;
      for (let k = 0; k < FLOOR_YS.length; k++) {
        const d = Math.abs(FLOOR_YS[k] - py);
        if (d < bestD) { bestD = d; bestF = FLOOR_YS[k]; }
      }
      camFloorY = bestF;
      if (bestF < -0.5) camCeilY = bestF + STORY_H - 0.46;
    } else if (pos.z >= 7.82) {
      let bestH = py, bestD = 99;
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const hy = FLOOR_YS[k] + STORY_H * 0.5;
        const d = Math.abs(hy - py);
        if (d < bestD) { bestD = d; bestH = hy; }
      }
      camFloorY = bestH;
      if (bestH < -1.8) camCeilY = bestH + STORY_H - 0.46;
    } else {
      const tF = THREE.MathUtils.clamp((pos.z - 4.35) / 3.50, 0, 1);
      const isWest = pos.x < 2.95;
      let bestS = py, bestD = 99;
      for (let k = 0; k < FLOOR_YS.length - 1; k++) {
        const sy = isWest
          ? (FLOOR_YS[k] + STORY_H * 0.5 + (1.0 - tF) * (STORY_H * 0.5))
          : (FLOOR_YS[k] + tF * (STORY_H * 0.5));
        const d = Math.abs(sy - py);
        if (d < bestD) { bestD = d; bestS = sy; }
      }
      camFloorY = bestS;
      if (bestS < -1.2) camCeilY = bestS + STORY_H - 0.62;
    }
    const maxSafeY = Math.min(py + 1.88, camCeilY);
    const minSafeY = Math.max(py + 0.42, camFloorY + 0.44);
    pos.y = THREE.MathUtils.clamp(pos.y, minSafeY, Math.max(minSafeY + 0.15, maxSafeY));
  } else if (zone === 'LOBBY_1F') {
    pos.x = THREE.MathUtils.clamp(pos.x, -3.55, 3.80);
    // Allow camera to glide seamlessly through the open North front doorway (|x| <= 1.05) when entering/exiting!
    const minLobbyZ = (Math.abs(pos.x) <= 1.05 && Math.abs(playerRoot.position.x) <= 1.35 && playerRoot.position.z < -5.2) ? -13.50 : -7.80;
    pos.z = THREE.MathUtils.clamp(pos.z, minLobbyZ, 2.34);
    if (pos.z < -7.75 && pos.z > -9.25) {
      pos.y = Math.min(pos.y, LOBBY_1F_Y + 2.02);
    }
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

let _fpHeadHidden = false;
function findCharBone(shortNm) {
  if (!bones) return null;
  return bones['mixamorig' + shortNm] || bones['mixamorig:' + shortNm] || bones[shortNm] || null;
}
function setFirstPersonHeadHidden(hidden) {
  if (!charModel) return;
  const neckB = findCharBone('Neck');
  const headB = findCharBone('Head');
  if (hidden) {
    if (neckB) {
      if (!neckB._origFpScale) neckB._origFpScale = neckB.scale.clone();
      neckB.scale.set(0.0001, 0.0001, 0.0001);
    }
    if (headB) {
      if (!headB._origFpScale) headB._origFpScale = headB.scale.clone();
      headB.scale.set(0.0001, 0.0001, 0.0001);
    }
    _fpHeadHidden = true;
  } else if (_fpHeadHidden) {
    if (neckB && neckB._origFpScale) neckB.scale.copy(neckB._origFpScale);
    if (headB && headB._origFpScale) headB.scale.copy(headB._origFpScale);
    charModel.position.x = 0;
    charModel.position.z = 0;
    _fpHeadHidden = false;
  }
}

function forceCharacterOpaque() {
  if (!charModel) return;
  charModel.visible = true;
  if (_lastCharOpacity >= 0.99) return;
  _lastCharOpacity = 1.0;
  charModel.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m || m._origTransparent === undefined) continue;
      m.transparent = m._origTransparent;
      m.opacity = m._origOpacity;
    }
  });
}

let _lastCharOpacity = 1.0;
function setCharacterCameraFade(dist) {
  if (!charModel) return;
  setFirstPersonHeadHidden(false);
  // Keep character strictly OPAQUE everywhere (never ghostly alpha-sorted clothing!) — only hide cleanly if literally touching lens (< 0.42m)!
  if (dist < 0.42) {
    charModel.visible = false;
    return;
  }
  forceCharacterOpaque();
}

function updateCamera(dt) {
  const px = playerRoot.position.x;
  const py = playerRoot.position.y;
  const pz = playerRoot.position.z;

  if (!state.started) {
    setFirstPersonHeadHidden(false);
    const t = performance.now() * 0.00025;
    camera.position.set(-0.28 + Math.sin(t) * 0.14, 1.12 + Math.cos(t * 0.7) * 0.03, -1.95);
    camera.lookAt(-0.18, 0.78, -8.0);
    return;
  }

  if (state.mode === 'wakeup') {
    setFirstPersonHeadHidden(false);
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
    setFirstPersonHeadHidden(false);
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

  // Immediate camera snap when Central Elevator arrives at a floor: lock camera strictly EAST (+X) behind player looking straight WEST out open door!
  if (state._elevJustArrived && !state.adminMode) {
    state._elevJustArrived = false;
    const evArr = (typeof tramSan !== 'undefined' && tramSan) ? tramSan.elevators.central : null;
    state.camOrbitYaw = Math.PI * 0.5;
    state.camOrbitPitch = 0.08;
    state.camActualDist = 1.24;
    if (evArr && (mode === 'FOLLOW' || mode === 'SHOULDER')) {
      camera.position.set(Math.min(evArr.cx + 1.24, px + 1.24), py + 1.38, pz);
      _curLook.set(px - 6.0, py + 0.85, pz);
      safeLookAtHorizontal(_curLook);
      forceCharacterOpaque();
    }
  }
  const exitedSanElev = (_prevCamZone === 'SAN_ELEV_CENTRAL' && state.zone !== 'SAN_ELEV_CENTRAL');
  if (exitedSanElev && !state.adminMode) {
    state.camDist = state.zone === 'SAN_1F' ? 3.85 : 2.45;
    state.camActualDist = state.camDist;
    if (mode === 'FOLLOW' || mode === 'SHOULDER') {
      // Central elevator always exits West (-X): camera at East (+X, orbitYaw = +PI/2) looks straight ahead behind the player!
      state.camOrbitYaw = Math.PI * 0.5;
      state.camOrbitPitch = THREE.MathUtils.clamp(state.camOrbitPitch, -0.10, 0.14);
      snapCameraToPlayerImmediate(false);
    }
  }
  _prevCamZone = state.zone;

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
      if (px < -11.5) fc = FIXED_CAMS.CORR_FAR_W;
      else if (px < -6.0) fc = FIXED_CAMS.CORR_MID_W;
      else if (px < -1.5) fc = FIXED_CAMS.CORR_CENTER_W;
      else if (px > 11.5) fc = FIXED_CAMS.CORR_FAR_E;
      else if (px > 6.0) fc = FIXED_CAMS.CORR_MID_E;
      else if (px > 2.2) fc = FIXED_CAMS.CORR_CENTER_E;
      _camGoalPos.copy(fc.pos);
      if (Math.hypot(px - _camGoalPos.x, pz - _camGoalPos.z) < 2.2) {
        _camGoalPos.x = THREE.MathUtils.clamp(px + (px < 0 ? 3.8 : -3.8), -17.5, 17.5);
        _camGoalPos.y = py + 1.88;
        _camGoalPos.z = 1.48;
      }
      clampCameraInsideInterior(_camGoalPos, py, state.zone);
      _camGoalLook.set(px, py + 1.12, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = fc.fov;
    } else if (state.zone === 'STAIRWELL') {
      // Unobstructed per-landing/per-flight PS2 FIXED camera inside enlarged 6.40m x 7.20m shaft!
      if (pz <= 4.35) {
        _camGoalPos.set(px < 2.95 ? 5.35 : 0.55, py + 1.88, 3.35);
      } else if (pz >= 7.85) {
        _camGoalPos.set(px < 2.95 ? 5.35 : 0.55, py + 1.88, 8.85);
      } else if (px < 2.95) {
        // Wide West Flight B (X: 0.00..2.85)
        _camGoalPos.set(1.42, py + 1.72, pz < 6.10 ? 3.55 : 8.65);
      } else {
        // Wide East Flight A (X: 3.03..5.88)
        _camGoalPos.set(4.45, py + 1.72, pz < 6.10 ? 3.55 : 8.65);
      }
      clampCameraInsideInterior(_camGoalPos, py, state.zone);
      _camGoalLook.set(px, py + 1.05, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 60;
    } else if (state.zone === 'LOBBY_1F') {
      const fc = pz > -2.5 ? FIXED_CAMS.LOBBY_1F_S : FIXED_CAMS.LOBBY_1F_N;
      fcPos = fc.pos; fcLook = fc.look; fcFov = fc.fov;
    } else if (state.zone === 'TRAM_CABIN') {
      const tz = tramSan.tram.z;
      const zCam = pz > tz ? tz - 3.6 : tz + 3.6;
      _camGoalPos.set(TRAM_X - 0.65, py + 1.78, zCam);
      _camGoalLook.set(px, py + 1.15, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 62;
    } else if (state.zone === 'SAN_ELEV_CENTRAL') {
      const ev = tramSan.elevators.central;
      _camGoalPos.set(ev.cx + 1.25, ev.y + 2.22, ev.cz + 1.25);
      _camGoalLook.set(px, ev.y + 1.05, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 64;
    } else if (isFactory3IndoorZone(state.zone)) {
      const H = state.zone.startsWith('FAC_H3') ? FAC_H3 : FAC_H1;
      const cxH = (H.x0 + H.x1) * 0.5;
      const czH = (H.z0 + H.z1) * 0.5;
      _camGoalPos.set(px + (cxH - px) * 0.16, py + 3.4, pz + (czH - pz) * 0.16);
      clampCameraInsideInterior(_camGoalPos, py, state.zone);
      _camGoalLook.set(px, py + 1.15, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 60;
    } else if (isSanatoriumZone(state.zone) && state.zone !== 'SAN_EXT' && state.zone !== 'SAN_RF') {
      // Polar-tangent unobstructed PS2 FIXED camera clamped strictly inside active Sanatorium corridor/room/lobby!
      const dxS = px - SAN_CX, dzS = pz - SAN_CZ;
      const rS = Math.hypot(dxS, dzS);
      const aS = Math.atan2(dzS, dxS);
      const aOff = state.zone.includes('_R') ? 0.0 : (state.zone === 'SAN_1F' ? 0.24 : 0.14);
      const useR = state.zone.includes('_R') ? Math.max(rS - 2.6, 26.0) : rS;
      _camGoalPos.set(SAN_CX + Math.cos(aS + aOff) * useR, py + 2.35, SAN_CZ + Math.sin(aS + aOff) * useR);
      clampCameraInsideInterior(_camGoalPos, py, state.zone);
      _camGoalLook.set(px, py + 1.12, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 60;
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
      // Open-world grid-snapped fixed PS2 camera (every 28m x 28m) anchored safely above hillside terrain!
      const cellX = Math.floor(px / 28.0) * 28.0 + 14.0;
      const cellZ = Math.floor(pz / 28.0) * 28.0 + 14.0;
      const offX = px >= cellX ? -10.5 : 10.5;
      const offZ = pz >= cellZ ? -10.5 : 10.5;
      const camX = cellX + offX;
      const camZ = cellZ + offZ;
      _camGoalPos.set(camX, Math.max(getExteriorHeightY(camX, camZ), py) + 3.10, camZ);
      _camGoalLook.set(px, py + 1.12, pz);
      fcPos = _camGoalPos; fcLook = _camGoalLook; fcFov = 54;
    }

    camera.fov = isPortrait ? fcFov + 8 : fcFov;
    camera.near = 0.05;
    camera.updateProjectionMatrix();
    _camPivot.set(px, py + 1.25, pz);
    if (state.adminMode) {
      // Unobstructed free-flight camera in Admin mode (passes cleanly through walls & ceilings)
      const adminP = THREE.MathUtils.clamp(state.camOrbitPitch, -1.40, 1.40);
      const aDist = 3.2;
      _camGoalPos.set(
        _camPivot.x + Math.sin(state.camOrbitYaw) * Math.cos(adminP) * aDist,
        _camPivot.y + Math.sin(adminP) * aDist,
        _camPivot.z + Math.cos(state.camOrbitYaw) * Math.cos(adminP) * aDist
      );
      camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 18.0));
      const lookX = -Math.sin(state.camOrbitYaw) * Math.cos(adminP) * 6.0;
      const lookY = -Math.sin(adminP) * 6.0;
      const lookZ = -Math.cos(state.camOrbitYaw) * Math.cos(adminP) * 6.0;
      _curLook.set(_camPivot.x + lookX, _camPivot.y + lookY, _camPivot.z + lookZ);
      safeLookAtHorizontal(_curLook);
      setCharacterCameraFade(camera.position.distanceTo(_camPivot));
    } else {
      // Verify line-of-sight from player to fixed camera + solid-box pushout + interior clamp so walls/poles NEVER block PS2 FIXED!
      clampCameraInsideInterior(_camPivot, py, state.zone);
      const fixedSafeDist = resolveCameraCollision(_camPivot, fcPos, 0.22);
      const fullFixedDist = _camPivot.distanceTo(fcPos);
      if (fixedSafeDist < fullFixedDist - 0.06) {
        _camRayDir.subVectors(fcPos, _camPivot).normalize();
        camera.position.copy(_camPivot).addScaledVector(_camRayDir, fixedSafeDist);
      } else {
        camera.position.copy(fcPos);
      }
      pushCameraOutOfBoxes(camera.position, _camPivot, 0.20);
      clampCameraInsideInterior(camera.position, py, state.zone);
      _curLook.set(
        THREE.MathUtils.lerp(fcLook.x, px, 0.58),
        THREE.MathUtils.lerp(fcLook.y, py + 1.06, 0.52),
        THREE.MathUtils.lerp(fcLook.z, pz, 0.58)
      );
      safeLookAtHorizontal(_curLook);
      const _fixedCharDist = camera.position.distanceTo(_camPivot);
      setCharacterCameraFade(_fixedCharDist < 0.72 ? _fixedCharDist : Math.max(_fixedCharDist, 1.45));
    }
  } else if (mode === 'FOLLOW') {
    const isOpenOutdoor = (
      state.adminMode ||
      state.zone === 'EXTERIOR' || state.zone === 'SAN_EXT' || state.zone === 'SAN_RF' || state.zone === 'SAN_1F' ||
      state.zone === 'FAC_EXT' || state.zone === 'FAC_BRIDGE' || state.zone === 'FAC_SILO_TOP' ||
      state.zone === 'FAC_SILO_STAIR' || state.zone === 'FAC_TOWER' || isFactory3IndoorZone(state.zone)
    );
    const isTramCab  = !state.adminMode && state.zone === 'TRAM_CABIN';
    const isElevCab  = !state.adminMode && state.zone.startsWith('SAN_ELEV_');
    const baseFov = (isOpenOutdoor ? 58 : (isAnyStairZone(state.zone) || isTramCab || isElevCab ? 62 : 54)) + (isPortrait ? 5 : 0);
    camera.fov = baseFov + state.runFovBoost;
    camera.near = 0.05;
    camera.updateProjectionMatrix();
    const maxZoneDist = state.adminMode
      ? Math.max(state.camDist, 3.0)
      : (isElevCab ? 1.24 : (isTramCab ? 2.30 : (isAnyStairZone(state.zone) ? 1.65 : (state.zone === 'CORRIDOR_7F' ? 2.15 : (state.zone === 'SAN_1F' ? Math.max(state.camDist, 3.85) : (isOpenOutdoor ? Math.max(state.camDist, 3.35) : Math.min(state.camDist, 2.85)))))));
    const desiredDist = maxZoneDist + state.runBlend * 0.25;
    const activeBoundsF = getActivePitchBounds();
    const pitchClamped = THREE.MathUtils.clamp(state.camOrbitPitch, activeBoundsF.min, activeBoundsF.max);
    const ox = Math.sin(state.camOrbitYaw) * Math.cos(pitchClamped) * desiredDist;
    const oy = Math.sin(pitchClamped) * desiredDist;
    const oz = Math.cos(state.camOrbitYaw) * Math.cos(pitchClamped) * desiredDist;

    const runBobY = state.adminMode ? 0.0 : (Math.abs(Math.sin(state.walkPhase)) * 0.010 * state.runBlend);
    _camPivot.set(px, py + (isTramCab ? 1.20 : 1.24), pz);
    if (state.adminMode) {
      // Full noclip camera in Admin mode: zero wall/ceiling/box clipping resistance!
      _camGoalPos.set(_camPivot.x + ox, _camPivot.y + oy, _camPivot.z + oz);
      state.camActualDist = desiredDist;
      const cosP = Math.cos(pitchClamped);
      const sinP = Math.sin(pitchClamped);
      _camGoalLook.set(
        _camPivot.x - Math.sin(state.camOrbitYaw) * cosP * 8.0,
        _camPivot.y - sinP * 8.0,
        _camPivot.z - Math.cos(state.camOrbitYaw) * cosP * 8.0
      );
      camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 22.0));
      _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 22.0));
      safeLookAtHorizontal(_curLook);
      setCharacterCameraFade(camera.position.distanceTo(_camPivot));
    } else {
      clampCameraInsideInterior(_camPivot, py, state.zone);
      // Cast ray against UNCLAMPED desired orbit position so wall/slab hits ALWAYS pull camera inward cleanly (never wall-sliding into black voids!)
      _camGoalPos.set(_camPivot.x + ox, _camPivot.y + oy + runBobY, _camPivot.z + oz);
      const safeDist = resolveCameraCollision(_camPivot, _camGoalPos, 0.24);
      // Instant snap-IN on wall/slab contact (ZERO black frames!), smooth ease-out when leaving wall,
      // and DIRECT spherical placement (ZERO Cartesian chord-lerp / openSpaceRetreat alternating snap-lag stutter!)
      if (!Number.isFinite(state.camActualDist) || state.camActualDist <= 0.05) {
        state.camActualDist = safeDist;
      } else if (safeDist <= state.camActualDist) {
        state.camActualDist = safeDist;
      } else if (safeDist - state.camActualDist < 0.003) {
        state.camActualDist = safeDist;
      } else {
        state.camActualDist = THREE.MathUtils.lerp(state.camActualDist, safeDist, 1 - Math.exp(-dt * 14.0));
      }
      _camRayDir.subVectors(_camGoalPos, _camPivot);
      if (_camRayDir.lengthSq() > 1e-6) {
        _camRayDir.normalize();
        camera.position.copy(_camPivot).addScaledVector(_camRayDir, state.camActualDist);
      } else {
        camera.position.copy(_camPivot);
      }
      // When squeezed tight against a curved corridor wall (< 0.78m), slide camera slightly over-shoulder so character stays clearly visible!
      if (state.camActualDist < 0.78 && !isElevCab && !isTramCab) {
        const sqAmt = THREE.MathUtils.clamp((0.78 - state.camActualDist) / 0.38, 0.0, 1.0);
        const sideX = Math.cos(state.camOrbitYaw) * (0.34 * sqAmt);
        const sideZ = -Math.sin(state.camOrbitYaw) * (0.34 * sqAmt);
        camera.position.x += sideX;
        camera.position.z += sideZ;
      }
      pushCameraOutOfBoxes(camera.position, _camPivot, 0.20);
      clampCameraInsideInterior(camera.position, py, state.zone);
      // Final line-of-sight pull-in if clamping slid camera behind a curved Sanatorium drum wall or doorway jamb!
      if (isSanatoriumZone(state.zone) && state.zone !== 'SAN_EXT') {
        const losD = resolveCameraCollision(_camPivot, camera.position, 0.22);
        _camRayDir.subVectors(camera.position, _camPivot);
        const nowD = _camRayDir.length();
        if (nowD > losD + 0.01 && nowD > 1e-4) {
          camera.position.copy(_camPivot).addScaledVector(_camRayDir, losD / nowD);
        }
      }
      // Guarantee camera is ALWAYS strictly within max FOLLOW distance of the player even after clamping!
      const finalDist = camera.position.distanceTo(_camPivot);
      if (finalDist > desiredDist + 0.20 && finalDist > 1e-4) {
        _camRayDir.subVectors(camera.position, _camPivot).multiplyScalar(desiredDist / finalDist);
        camera.position.copy(_camPivot).add(_camRayDir);
        clampCameraInsideInterior(camera.position, py, state.zone);
      }

      const skyTilt = state.zone === 'EXTERIOR' ? Math.max(0, -pitchClamped) * 6.5 : 0.0;
      const lookFwdX = -Math.sin(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 2.6 : 1.15);
      const lookFwdZ = -Math.cos(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 2.6 : 1.15);
      // Frame character slightly higher in viewport so shoes & grounded contact shadow sit clearly above the bottom controls bar!
      const lookY = state.zone === 'EXTERIOR'
        ? (py + 0.68 + skyTilt)
        : (isAnyStairZone(state.zone) ? (py + 0.62) : (isTramCab ? (py + 0.88) : (py + 0.66)));
      _curLook.set(px + lookFwdX, lookY, pz + lookFwdZ);
      safeLookAtHorizontal(_curLook);

      setCharacterCameraFade(camera.position.distanceTo(_camPivot));
    }
  } else if (mode === 'SHOULDER') {
    const isNarrowCorr = !state.adminMode && (state.zone === 'CORRIDOR_7F' || isAnyStairZone(state.zone) || (isSanatoriumZone(state.zone) && state.zone.endsWith('_CORR')));
    camera.fov = (isPortrait ? 60 : (isNarrowCorr ? 58 : 54)) + state.runFovBoost;
    camera.near = 0.05;
    camera.updateProjectionMatrix();
    const shYaw = state.camOrbitYaw + Math.PI;
    const fwdX = Math.sin(shYaw);
    const fwdZ = Math.cos(shYaw);
    const rightX = Math.cos(shYaw);
    const rightZ = -Math.sin(shYaw);
    const runBobY = state.adminMode ? 0.0 : (Math.abs(Math.sin(state.walkPhase)) * 0.010 * state.runBlend);
    const rightOff = isPortrait ? 0.18 : (isNarrowCorr ? 0.34 : 0.30);
    const baseBack = isAnyStairZone(state.zone) && !state.adminMode ? 1.28 : (state.zone === 'EXTERIOR' || state.adminMode ? 1.72 : 1.56);
    const backDist = baseBack + state.runBlend * 0.18;
    _camPivot.set(px, py + 1.32, pz);
    if (state.adminMode) {
      const adminP = THREE.MathUtils.clamp(state.camOrbitPitch, -1.40, 1.40);
      const cosP = Math.cos(adminP);
      const sinP = Math.sin(adminP);
      _camGoalPos.set(
        _camPivot.x - fwdX * cosP * backDist + rightX * rightOff,
        _camPivot.y + sinP * backDist + 0.04,
        _camPivot.z - fwdZ * cosP * backDist + rightZ * rightOff
      );
      _camGoalLook.set(
        _camPivot.x + fwdX * cosP * 8.0 + rightX * (rightOff * 0.35),
        _camPivot.y - sinP * 8.0,
        _camPivot.z + fwdZ * cosP * 8.0 + rightZ * (rightOff * 0.35)
      );
      camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 24));
      _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 24));
      safeLookAtHorizontal(_curLook);
      setCharacterCameraFade(camera.position.distanceTo(_camPivot));
    } else {
      clampCameraInsideInterior(_camPivot, py, state.zone);
      _camGoalPos.set(
        _camPivot.x - fwdX * backDist + rightX * rightOff,
        _camPivot.y + 0.04 + runBobY,
        _camPivot.z - fwdZ * backDist + rightZ * rightOff
      );
      const safeDist = resolveCameraCollision(_camPivot, _camGoalPos, 0.24);
      if (!Number.isFinite(state.shActualDist) || state.shActualDist <= 0.05) {
        state.shActualDist = safeDist;
      } else if (safeDist <= state.shActualDist) {
        state.shActualDist = safeDist;
      } else if (safeDist - state.shActualDist < 0.003) {
        state.shActualDist = safeDist;
      } else {
        state.shActualDist = THREE.MathUtils.lerp(state.shActualDist, safeDist, 1 - Math.exp(-dt * 14.0));
      }
      _camRayDir.subVectors(_camGoalPos, _camPivot);
      if (_camRayDir.lengthSq() > 1e-6) {
        _camRayDir.normalize();
        camera.position.copy(_camPivot).addScaledVector(_camRayDir, state.shActualDist);
      } else {
        camera.position.copy(_camPivot);
      }
      pushCameraOutOfBoxes(camera.position, _camPivot, 0.20);
      clampCameraInsideInterior(camera.position, py, state.zone);
      _curLook.set(px + fwdX * 5.0 + rightX * (rightOff * 0.35), py + 1.08 - THREE.MathUtils.clamp(state.camOrbitPitch, -0.45, 0.45) * 2.5, pz + fwdZ * 5.0 + rightZ * (rightOff * 0.35));
      safeLookAtHorizontal(_curLook);
      setCharacterCameraFade(camera.position.distanceTo(_camPivot));
    }
  } else if (mode === 'FIRST PERSON') {
    // True full-body First-Person using the real loaded character model (SENTINEL gas-mask rig):
    // Head/Neck/Gas-Mask bones are collapsed invisibly while real arms, hands, clothing & legs/shoes remain visible!
    forceCharacterOpaque();
    setFirstPersonHeadHidden(true);
    camera.fov = (isPortrait ? 82 : 76) + state.runFovBoost;
    camera.near = 0.05;
    camera.updateProjectionMatrix();

    const fpYaw = state.camOrbitYaw + Math.PI;
    const fwdX = Math.sin(fpYaw);
    const fwdZ = Math.cos(fpYaw);
    const rightX = Math.cos(fpYaw);
    const rightZ = -Math.sin(fpYaw);
    // Allow full downward look up to 1.32 rad (~75.6 deg) so real SENTINEL legs & shoes are clearly visible when looking down!
    const lookPitch = state.adminMode
      ? THREE.MathUtils.clamp(state.camOrbitPitch, -1.40, 1.40)
      : THREE.MathUtils.clamp(state.camOrbitPitch, -0.58, 1.32);
    state.yaw = fpYaw;
    playerRoot.rotation.y = fpYaw;

    const runBobY = state.adminMode ? 0.0 : (Math.abs(Math.sin(state.walkPhase)) * 0.016 * state.runBlend);
    const walkBobY = state.adminMode ? 0.0 : (Math.abs(Math.sin(state.walkPhase)) * 0.012 * state.moveBlend * (1.0 - state.runBlend));
    const eyeY = py + 1.54 + runBobY + walkBobY;

    if (state.adminMode) {
      state.fpWallTuck = 0.0;
      camera.position.set(px + fwdX * 0.08, eyeY, pz + fwdZ * 0.08);
      if (charModel) {
        charModel.position.x = 0;
        charModel.position.z = 0;
      }
    } else {
      // Forward + side clearance rays covering walls & doorways so arms NEVER blow up or poke into doorways!
      _camPivot.set(px, eyeY, pz);
      clampCameraInsideInterior(_camPivot, py, state.zone);
      _camGoalPos.set(_camPivot.x + fwdX * 0.72, eyeY, _camPivot.z + fwdZ * 0.72);
      const fwdClear = resolveCameraCollision(_camPivot, _camGoalPos, 0.16);
      _camGoalPos.set(_camPivot.x - rightX * 0.55, eyeY - 0.25, _camPivot.z - rightZ * 0.55);
      const leftClear = resolveCameraCollision(_camPivot, _camGoalPos, 0.14);
      _camGoalPos.set(_camPivot.x + rightX * 0.55, eyeY - 0.25, _camPivot.z + rightZ * 0.55);
      const rightClear = resolveCameraCollision(_camPivot, _camGoalPos, 0.14);
      const minSideClear = Math.min(leftClear, rightClear);
      state.fpWallTuck = Math.max(
        THREE.MathUtils.clamp((0.68 - fwdClear) / 0.42, 0.0, 1.0),
        THREE.MathUtils.clamp((0.46 - minSideClear) / 0.28, 0.0, 1.0)
      );

      // Shift eye forward smoothly as player looks downward so torso/collar NEVER blocks legs & shoes!
      const downT = THREE.MathUtils.clamp((lookPitch - 0.12) / 1.08, 0.0, 1.0);
      const targetFwd = 0.06 + downT * 0.22; // +0.06m level -> +0.28m looking straight down at boots!
      const maxSafeFwd = Math.max(0.0, fwdClear - 0.14);
      const camFwdOffset = Math.min(targetFwd, maxSafeFwd);
      camera.position.set(
        _camPivot.x + fwdX * camFwdOffset,
        eyeY,
        _camPivot.z + fwdZ * camFwdOffset
      );
      pushCameraOutOfBoxes(camera.position, _camPivot, 0.16);
      clampCameraInsideInterior(camera.position, py, state.zone);

      // Extra interior wall safety margin in Room/Corridor/Stairwell/Lobby
      if (state.zone === 'CORRIDOR_7F') {
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, 0.90, 2.18);
      } else if (state.zone === 'STAIRWELL') {
        const fpMinZ = (py > -0.78 || py < LOBBY_1F_Y + 0.78) ? 2.72 : 2.94;
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, 0.20, 5.76);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, fpMinZ, 9.32);
      } else if (state.zone === 'ROOM_704') {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -2.44, 2.44);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -7.12, -0.38);
      } else if (state.zone === 'LOBBY_1F') {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.42, 3.64);
        const fpMinLobbyZ = (Math.abs(camera.position.x) <= 1.05) ? -9.50 : -7.72;
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, fpMinLobbyZ, 2.22);
      }

      // Keep real character mesh cleanly aligned behind eye (never pushed INTO lens when clamped near a door/wall!)
      if (charModel) {
        const actualFwd = (camera.position.x - px) * fwdX + (camera.position.z - pz) * fwdZ;
        const clampShift = Math.min(0.0, actualFwd - targetFwd);
        const wallShift = fwdClear < 0.56 ? -(0.56 - fwdClear) * 0.45 : 0.0;
        charModel.position.x = 0;
        charModel.position.z = Math.max(-0.32, Math.min(wallShift, clampShift - 0.02));
      }
    }

    // True spherical pitch so looking down reaches ~75 deg and clearly frames real legs, shoes & stepping stride!
    const cosP = Math.cos(lookPitch);
    const sinP = Math.sin(lookPitch);
    _curLook.set(
      camera.position.x + fwdX * cosP * 8.0,
      eyeY - sinP * 8.0,
      camera.position.z + fwdZ * cosP * 8.0
    );
    safeLookAtHorizontal(_curLook);
  }

  updateCeilingLampOcclusion();
}

// ============================================================================
// MAIN LOOP
// ============================================================================
let _fixedMoveRefYaw = null;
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

  // Poll PC Gamepad / Controller input (runs smoothly across Title, Map, Dialogue, Tram, Elevator & Gameplay)
  pollGamepad(dt);
  // Apply accumulated mobile touch camera look ONCE per frame BEFORE movement & camera so walk+look stay 100% locked!
  consumePendingTouchLook();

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
  if (state.started && !state.portraitBlocked && !state.menuOpen && !state.mapOpen) {
    tramSan.updateTram(dt, elapsed, playerRoot, state);
    tramSan.updateElevators(dt, elapsed, playerRoot, state);
  }
  // Update live Tram #127 3-Stop 5.0km Transit HUD & Sanatorium Working Elevator Panel
  if (tramRideBanner) {
    const showTramHud = state.started && tramSan.tram.playerOnboard;
    tramRideBanner.classList.toggle('hidden', !showTramHud);
    if (showTramHud) {
      const tr = tramSan.tram;
      const curSt  = TRAM_STOPS[tr.currentStop] || TRAM_STOPS[0];
      const nextSt = TRAM_STOPS[tr.targetStop]  || TRAM_STOPS[1];
      const remKm  = Math.abs(nextSt.km - tr.progressKm);
      const legFrac = tr.phase.startsWith('TRANSIT_')
        ? THREE.MathUtils.clamp(1.0 - remKm / LEG_KM, 0, 1)
        : (tr.phase.startsWith('DWELL_') ? 1.0 : 0.0);
      if (tramRideStatus) {
        tramRideStatus.textContent = tr.phase.startsWith('DWELL_')
          ? '到着・停車中（ドア開）'
          : (tr.phase.startsWith('BOARDED_') ? 'まもなく発車...' : (tr.phase.startsWith('BELL_') ? '発車ベル・ドア閉' : `走行中 ${Math.round(tr.speed * 2.2)} km/h`));
      }
      if (tramRideDest) {
        tramRideDest.textContent = tr.phase.startsWith('DWELL_')
          ? `停車駅：${curSt.name}（${curSt.km.toFixed(1)}km）— [E] で降車`
          : `次の駅：${nextSt.name}（残り ${remKm.toFixed(2)} km）`;
      }
      if (tramRideBar) tramRideBar.style.width = `${(legFrac * 100).toFixed(1)}%`;
      const showCont = tr.phase.startsWith('DWELL_');
      const showFlip = tr.currentStop === 1 && (tr.phase.startsWith('DWELL_') || tr.phase.startsWith('BOARDED_'));
      if (tramRideActions) tramRideActions.classList.toggle('hidden', !showCont && !showFlip);
      if (tramBtnContinue) {
        tramBtnContinue.classList.toggle('hidden', !showCont);
        tramBtnContinue.textContent = `[R] ${nextSt.name}へ発車`;
      }
      if (tramBtnFlip) {
        tramBtnFlip.classList.toggle('hidden', !showFlip);
        const altSt = TRAM_STOPS[tr.targetStop === 2 ? 0 : 2];
        tramBtnFlip.textContent = `[T] → ${altSt.name}に変更`;
      }
    }
  }
  if (elevatorPanel) {
    const inElevKey = getActiveElevKey();
    elevatorPanel.classList.toggle('hidden', !(state.started && inElevKey && !state.mapOpen && !state.dialogueOpen));
    if (inElevKey) {
      const ev = tramSan.elevators[inElevKey];
      if (elevNameEl)   elevNameEl.textContent   = ev.name;
      if (elevFloorLed) elevFloorLed.textContent = ev.currentFloor;
      if (elevStatusEl) elevStatusEl.textContent = ev.moving ? `${ev.targetFloor} へ移動中...` : '到着（ドア開）— [1-6] で階選択';
      [elevBtn1f, elevBtn2f, elevBtn3f, elevBtn4f, elevBtn5f, elevBtnRf].forEach((btn) => {
        if (!btn) return;
        btn.classList.toggle('active', btn.dataset.floor === (ev.moving ? ev.targetFloor : ev.currentFloor));
      });
    }
  }

  let actualMoveDist = 0;
  let isActivelyMoving = false;
  let isSprinting = false;
  if (state.started && !state.portraitBlocked && !state.menuOpen && !state.mapOpen && !state.teleportOpen && state.mode === 'play' && !state.dialogueOpen) {
    if (state.adminMode) {
      // Creative-style Admin Free-Flight & Noclip: zero gravity, hover on stop, 3D look-direction WASD, Space up, Shift down
      let inX = touchState.joyX + gpState.moveX;
      let inZ = touchState.joyY + gpState.moveY;
      let inY = 0;
      if (keys['KeyW'] || keys['ArrowUp'])    inZ += 1;
      if (keys['KeyS'] || keys['ArrowDown'])  inZ -= 1;
      if (keys['KeyA'] || keys['ArrowLeft'])  inX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
      if (keys['Space'] || gpState.adminUpHeld)                      inY += 1;
      if (keys['ShiftLeft'] || keys['ShiftRight'] || gpState.adminDownHeld) inY -= 1;

      const refYaw = state.camOrbitYaw + Math.PI;
      const pitch = THREE.MathUtils.clamp(state.camOrbitPitch, -1.42, 1.42);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const fwdX = Math.sin(refYaw);
      const fwdZ = Math.cos(refYaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;

      let vx = fwdX * cosP * inZ + rightX * inX;
      let vy = (-sinP) * inZ + inY;
      let vz = fwdZ * cosP * inZ + rightZ * inX;
      const vLen = Math.hypot(vx, vy, vz);
      const adminSpeed = ADMIN_SPEEDS[state.adminSpeedIdx];
      if (vLen > 0.01) {
        const scale = vLen > 1.0 ? (1.0 / vLen) : 1.0;
        vx *= scale; vy *= scale; vz *= scale;
        playerRoot.position.x += vx * adminSpeed * dt;
        playerRoot.position.y += vy * adminSpeed * dt;
        playerRoot.position.z += vz * adminSpeed * dt;
      }

      state.yaw = refYaw;
      playerRoot.rotation.y = state.yaw;
      state.runBlend = 0;
      state.moveBlend = 0;
      state.runFovBoost = 0;
      state.slopePitch = 0;
      state.turnLean = 0;
      actualMoveDist = 0;
      isActivelyMoving = false;

      syncAdminZoneAndAssets(playerRoot.position.x, playerRoot.position.y, playerRoot.position.z);
      if (hudMoveMode) {
        hudMoveMode.textContent = `ADMIN ${adminSpeed}m/s`;
        hudMoveMode.classList.add('sprinting');
      }
      if (hudLocText) {
        const locStr = getZoneDisplayName(state.zone);
        if (hudLocText.textContent !== locStr) hudLocText.textContent = locStr;
      }
      updateObjectiveHUD();
      state.activeHotspot = null;
      state.activeDynamicAction = null;
      targetMarkerGroup.visible = false;
      interactPrompt.classList.add('hidden');
      if (btnTouchAct) btnTouchAct.classList.add('hidden');
    } else {
    const camMode = CAM_MODES[state.camModeIdx];
    let inX = touchState.joyX + gpState.moveX;
    let inZ = touchState.joyY + gpState.moveY;
    if (keys['KeyW'] || keys['ArrowUp'])    inZ += 1;
    if (keys['KeyS'] || keys['ArrowDown'])  inZ -= 1;
    if (keys['KeyA'] || keys['ArrowLeft'])  inX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
    const rawMag = Math.hypot(inX, inZ);
    const isMoving = rawMag > 0.08;
    isActivelyMoving = isMoving;
    // Strict dash release: ONLY sprints while Shift / Gamepad Dash (RT/L3) is physically held OR AUTO-RUN is ON! Zero sticky double-tap latch!
    const physicalShift = state.shiftHeld && !!(keys['ShiftLeft'] || keys['ShiftRight']);
    const wantsRun = physicalShift || state.autoRun || gpState.sprintHeld;

    // Smooth non-snapping transition between walk and dash (stops immediately when keys released!)
    isSprinting = isMoving && wantsRun;
    const targetRunBlend = isSprinting ? 1.0 : 0.0;
    const runRate = isSprinting ? 8.5 : 14.5;
    state.runBlend = THREE.MathUtils.lerp(state.runBlend, targetRunBlend, 1 - Math.exp(-dt * runRate));
    state.runFovBoost = THREE.MathUtils.lerp(state.runFovBoost, isSprinting ? 4.4 : 0.0, 1 - Math.exp(-dt * 6.5));

    // Align character yaw with view in FIRST PERSON & SHOULDER modes!
    if (camMode === 'FIRST PERSON' || (camMode === 'SHOULDER' && !isMoving)) {
      state.yaw = state.camOrbitYaw + Math.PI;
      playerRoot.rotation.y = state.yaw;
    }

    if (!isMoving) _fixedMoveRefYaw = null;
    if (isMoving) {
      const analogMag = Math.min(1.0, rawMag);
      inX /= rawMag;
      inZ /= rawMag;

      let refYaw;
      if (camMode === 'FIRST PERSON' || camMode === 'SHOULDER' || camMode === 'FOLLOW') {
        // Strictly locked to player's controlled orbit yaw (NEVER fed back from lerped/collided camera -> ZERO curved drift!)
        refYaw = state.camOrbitYaw + Math.PI;
        _fixedMoveRefYaw = null;
      } else {
        // In PS2 FIXED mode, latch movement reference yaw when key-press begins so holding W walks dead-straight across fixed cuts!
        if (_fixedMoveRefYaw === null) {
          camera.getWorldDirection(_camDirTmp);
          _camDirTmp.y = 0;
          if (_camDirTmp.lengthSq() < 1e-4) _camDirTmp.set(0, 0, -1);
          _camDirTmp.normalize();
          _fixedMoveRefYaw = Math.atan2(_camDirTmp.x, _camDirTmp.z);
        }
        refYaw = _fixedMoveRefYaw;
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

      // Unified walk & run speeds across EVERY single zone (outdoors, interiors, stairs, Factory No.3, Sanatorium & Tram) on BOTH PC & Mobile!
      const walkSpeed = UNIFIED_WALK_SPEED;
      const runSpeed  = UNIFIED_RUN_SPEED;
      const speed = THREE.MathUtils.lerp(walkSpeed, runSpeed, state.runBlend) * analogMag;
      const ox = playerRoot.position.x;
      const oy = playerRoot.position.y;
      const oz = playerRoot.position.z;

      // Walking smoothly inside moving Tram #127 cabin at the exact same unified speed!
      let solved = { ok: false };
      if (tramSan.tram.playerOnboard) {
        const prevLX = tramSan.tram.localX, prevLZ = tramSan.tram.localZ;
        tramSan.movePlayerInTram(mdx * speed * dt, mdz * speed * dt);
        actualMoveDist = Math.hypot(tramSan.tram.localX - prevLX, tramSan.tram.localZ - prevLZ);
        playerRoot.position.x = TRAM_X + tramSan.tram.localX;
        playerRoot.position.z = tramSan.tram.z + tramSan.tram.localZ;
        solved = { ok: true, y: GROUND_Y + 0.52 + tramSan.tram.swayBounce, floor: 'TRAM', zone: 'TRAM_CABIN', floorNum: 1 };
      } else {
        // Sub-stepped continuous 3D locomotion (max 0.18m per substep -> ZERO doorway/stair snagging & identical speed up/down stairs at any FPS!)
        const totalDist = speed * dt;
        const subSteps = Math.max(1, Math.min(6, Math.ceil(totalDist / 0.18)));
        const stepDist = totalDist / subSteps;
        let curX = ox;
        let curY = oy;
        let curZ = oz;
        let lastOkSolved = null;

        for (let si = 0; si < subSteps; si++) {
          let sx = curX + mdx * stepDist;
          let sz = curZ + mdz * stepDist;
          // Smooth doorway centering funnel when pushing West out of Central Elevator cab so corners NEVER block exit!
          if (state.zone === 'SAN_ELEV_CENTRAL' && mdx < -0.20 && sx < SAN_CX - 1.20 && Math.abs(sz - SAN_CZ) > 0.85) {
            const pull = Math.sign(SAN_CZ - sz) * Math.min(Math.abs(SAN_CZ - sz), stepDist * 1.15);
            sz += pull;
          }
          let stepRes = solvePositionHeight(sx, sz, curY);
          if (stepRes.ok) {
            curX = sx;
            curZ = sz;
            curY = stepRes.y;
            lastOkSolved = stepRes;
          } else {
            // Actual wall/furniture contact: slide cleanly along whichever axis remains open!
            const slideX = solvePositionHeight(sx, curZ, curY);
            const slideZ = solvePositionHeight(curX, sz, curY);
            if (slideX.ok && (!slideZ.ok || Math.abs(mdx) >= Math.abs(mdz))) {
              curX = sx;
              curY = slideX.y;
              lastOkSolved = slideX;
            } else if (slideZ.ok) {
              curZ = sz;
              curY = slideZ.y;
              lastOkSolved = slideZ;
            } else {
              // Tight corner fallback: try half-step nudge along each axis
              const hX = curX + mdx * stepDist * 0.5;
              const hZ = curZ + mdz * stepDist * 0.5;
              const sHX = solvePositionHeight(hX, curZ, curY);
              const sHZ = solvePositionHeight(curX, hZ, curY);
              if (sHX.ok) {
                curX = hX;
                curY = sHX.y;
                lastOkSolved = sHX;
              } else if (sHZ.ok) {
                curZ = hZ;
                curY = sHZ.y;
                lastOkSolved = sHZ;
              } else {
                break;
              }
            }
          }
        }

        if (lastOkSolved) {
          solved = lastOkSolved;
          playerRoot.position.x = curX;
          playerRoot.position.z = curZ;
        }
      }

      if (solved.ok) {
        // Track elevation crisply on ALL stairs (both UP and DOWN!) and slopes so feet never sink or lag!
        const prevY = playerRoot.position.y;
        const isSlopeOrOutdoor = (solved.zone === 'EXTERIOR' || solved.zone === 'SAN_EXT' || solved.zone === 'FAC_EXT');
        const isStairOrRamp = isAnyStairZone(solved.zone) || isFactory3StairZone(solved.zone);
        if (isStairOrRamp || (solved.y >= prevY && isSlopeOrOutdoor)) {
          playerRoot.position.y = solved.y;
        } else {
          const yRate = isSlopeOrOutdoor ? 32.0 : 26.0;
          playerRoot.position.y = THREE.MathUtils.lerp(prevY, solved.y, Math.min(1, dt * yRate));
          if (isSlopeOrOutdoor && playerRoot.position.y < solved.y - 0.01) {
            playerRoot.position.y = solved.y;
          }
        }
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
        const horizMoved = tramSan.tram.playerOnboard
          ? actualMoveDist
          : Math.hypot(playerRoot.position.x - ox, playerRoot.position.z - oz);
        actualMoveDist = horizMoved;
        if (horizMoved > 0.002) {
          state._wallStickTime = 0;
          const targetSlope = Math.atan2(solved.y - oy, horizMoved);
          state.slopePitch = THREE.MathUtils.lerp(state.slopePitch, THREE.MathUtils.clamp(targetSlope, -0.45, 0.45), Math.min(1, dt * 10.0));
        } else if (state.autoRun) {
          // Auto-cancel AUTO-RUN if colliding against a wall/building so player NEVER sticks!
          state._wallStickTime = (state._wallStickTime || 0) + dt;
          if (state._wallStickTime > 0.18) {
            state.autoRun = false;
            state._wallStickTime = 0;
            if (btnTouchRun) btnTouchRun.classList.remove('active');
          }
        }
        // Mark session dirty when player genuinely moves!
        if (horizMoved > 0.008) state.sessionDirty = true;
        // Progressive Lazy-Loading by area proximity (saves > 10 MB on initial boot!)
        if (state.zone === 'EXTERIOR') {
          if (!tramSan.isTramLoaded()) tramSan.loadDynamicTram();
          if (playerRoot.position.z < -85.0) ensureDanchiInteriorsLoaded();
          if (playerRoot.position.x > 255.0) {
            factory3Sys.ensureFactory3Loaded();
            tramSan.ensureSanatoriumLoaded();
          }
        }
      } else if (state.autoRun) {
        state._wallStickTime = (state._wallStickTime || 0) + dt;
        if (state._wallStickTime > 0.18) {
          state.autoRun = false;
          state._wallStickTime = 0;
          if (btnTouchRun) btnTouchRun.classList.remove('active');
        }
      }

      if (camMode !== 'FIRST PERSON') {
        const targetYaw = Math.atan2(mdx, mdz);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        // Natural smooth turning (zero instant 180-deg flip!) with subtle turn lean into corners
        const maxTurnStep = 6.8 * dt;
        const turnDelta = THREE.MathUtils.clamp(diff * Math.min(1, dt * 8.5), -maxTurnStep, maxTurnStep);
        state.yaw += turnDelta;
        playerRoot.rotation.y = state.yaw;
        state.turnLean = THREE.MathUtils.lerp(state.turnLean, THREE.MathUtils.clamp(-diff * 0.22, -0.14, 0.14), Math.min(1, dt * 8.0));
      }
    } else {
      state.turnLean = THREE.MathUtils.lerp(state.turnLean, 0.0, Math.min(1, dt * 8.0));
      state.slopePitch = THREE.MathUtils.lerp(state.slopePitch, 0.0, Math.min(1, dt * 8.0));
    }

    if (hudMoveMode) {
      const nextMoveTxt = isSprinting
        ? (state.autoRun ? 'RUN (AUTO)' : 'RUN')
        : (state.autoRun ? 'AUTO-RUN ON' : 'WALK');
      if (hudMoveMode.textContent !== nextMoveTxt) hudMoveMode.textContent = nextMoveTxt;
      hudMoveMode.classList.toggle('sprinting', isSprinting || state.autoRun);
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
      if (state.zone === 'TRAM_CABIN') continue;
      if (isAnyStairZone(state.zone)) continue;
      // Strict same-zone wall-isolation guard: Room 704 / 7F Corridor / 1F Lobby / Exterior NEVER bleed through walls!
      const hsIs704 = hs.floor === '7F' && hs.pos.z < 0.15;
      const hsIsCorr7 = hs.floor === '7F' && hs.pos.z >= 0.15;
      const hsIsLobby1 = hs.floor === '1F' && hs.pos.z > -8.6 && Math.abs(hs.pos.x) < 5.0;
      if (state.zone === 'ROOM_704' && !hsIs704) continue;
      if (state.zone === 'CORRIDOR_7F' && !hsIsCorr7) continue;
      if (state.zone === 'LOBBY_1F' && !hsIsLobby1) continue;
      if (state.zone === 'EXTERIOR' && hsIsLobby1) continue;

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

        // Must be strictly inside active camera viewport (tighter edge margin: never triggers at extreme screen edge!)
        _toTargetTmp.subVectors(mPos, camera.position).normalize();
        if (_camDirTmp.dot(_toTargetTmp) < 0.50) continue;
        _projTmp.copy(mPos).project(camera);
        if (_projTmp.z < -1.0 || _projTmp.z > 1.0 || Math.abs(_projTmp.x) > 0.72 || Math.abs(_projTmp.y) > 0.72) continue;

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

    state.activeDynamicAction = tramSan.getTramActionPrompt(playerRoot, state) || tramSan.getElevatorActionPrompt(playerRoot, state);
    state.activeHotspot = state.activeDynamicAction ? null : best;
    if (state.activeDynamicAction) {
      targetMarkerGroup.visible = false;
      interactLabel.textContent = state.activeDynamicAction.label;
      interactPrompt.classList.remove('hidden');
      if (btnTouchAct) {
        btnTouchAct.textContent = state.activeDynamicAction.action === 'board_tram' ? '乗る' : (state.activeDynamicAction.action === 'exit_tram' ? '降りる' : '呼ぶ');
        btnTouchAct.classList.remove('hidden');
      }
    } else if (best && bestMarker) {
      state.activeTargetWorldPos.copy(bestMarker);
      const camToMarker = camera.position.distanceTo(bestMarker);
      _projTmp.copy(bestMarker).project(camera);
      _playerProjTmp.set(playerRoot.position.x, playerRoot.position.y + 1.28, playerRoot.position.z).project(camera);
      const overlapsCharBody =
        camMode !== 'FIRST PERSON' &&
        Math.abs(_projTmp.x - _playerProjTmp.x) < 0.18 &&
        Math.abs(_projTmp.y - _playerProjTmp.y) < 0.26;
      if (camToMarker >= 0.75 && !overlapsCharBody) {
        targetMarkerGroup.visible = true;
        targetMarkerGroup.position.set(
          bestMarker.x,
          bestMarker.y + 0.12 + Math.sin(elapsed * 3.6) * 0.03,
          bestMarker.z
        );
        // Compact constant apparent size — NEVER blows up huge near camera or edges!
        const distScale = THREE.MathUtils.clamp(camToMarker * 0.14, 0.14, 0.42);
        targetMarkerGroup.scale.setScalar(distScale);
        markerDiamond.rotation.y = elapsed * 2.1;
        markerDiamond.rotation.x = Math.sin(elapsed * 1.4) * 0.35;
        markerRing.quaternion.copy(camera.quaternion);
        const pulse = 0.94 + 0.08 * Math.sin(elapsed * 4.2);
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
    }
  } else {
    state.runBlend = THREE.MathUtils.lerp(state.runBlend, 0.0, 1 - Math.exp(-dt * 8));
    state.runFovBoost = THREE.MathUtils.lerp(state.runFovBoost, 0.0, 1 - Math.exp(-dt * 6));
    targetMarkerGroup.visible = false;
    interactPrompt.classList.add('hidden');
    if (btnTouchAct) btnTouchAct.classList.add('hidden');
  }

  if (state.started && (state.mode === 'play' || state.mode === 'gaze')) {
    updateProceduralPose(dt, actualMoveDist, isActivelyMoving && actualMoveDist > 0.001, state.runBlend);
  }

  // ============================================================================
  // UNIFIED 3-LIGHT LOCAL POOL + LOD/CULLING + BROAD-PHASE + FRUSTUM SNOW!
  // ZERO light-count toggling -> ZERO mid-game WebGL shader recompiles!
  // ============================================================================
  const pyNow = playerRoot.position.y;
  const pxNow = playerRoot.position.x;
  const pzNow = playerRoot.position.z;

  refreshBroadPhase(pxNow, pzNow, false);
  lastCullingTick++;
  if (lastCullingTick >= 8) {
    lastCullingTick = 0;
    updateSceneLodAndCulling(pxNow, pzNow, state.zone, state.floor);
  }

  // Smooth spatial doorway blend between Building 12 1F Lobby (z >= -5.0 -> 1.0) and Courtyard (z <= -13.5 -> 0.0)
  // Eliminates ANY abrupt lighting, ambient, hemi, or filter jump when walking LOBBY_1F <-> EXTERIOR!
  const nearB12LobbyDoor = (
    (state.zone === 'LOBBY_1F' || state.zone === 'EXTERIOR') &&
    Math.abs(pxNow) <= 7.5 && pzNow >= -14.0 && pzNow <= 3.5 &&
    pyNow <= LOBBY_1F_Y + 2.2 && pyNow >= GROUND_Y - 1.2
  );
  const b12DoorT = nearB12LobbyDoor ? THREE.MathUtils.clamp((pzNow - (-13.5)) / 8.5, 0.0, 1.0) : (state.zone === 'LOBBY_1F' ? 1.0 : 0.0);
  const b12LobbyBlend = b12DoorT * b12DoorT * (3.0 - 2.0 * b12DoorT);

  const flicker = 0.94 + 0.06 * Math.sin(elapsed * 18.0) * Math.sin(elapsed * 6.4);
  const lp0 = localPool[0], lp1 = localPool[1], lp2 = localPool[2];
  if (state.zone === 'ROOM_704') {
    const rBoost = state.flashlightOn ? 1.45 : 1.0;
    lp0.color.setHex(0xc4d8cf); lp0.position.set(-0.35, 1.95, -6.5); lp0.intensity = 3.2 * rBoost; lp0.distance = 15.0;
    lp1.color.setHex(0xc0cec6); lp1.position.set( 0.00, 2.25, -2.0); lp1.intensity = 2.8 * rBoost; lp1.distance = 14.5;
    lp2.color.setHex(0xffe4b6); lp2.position.set( 0.00, 2.34,  1.52); lp2.intensity = 2.0;          lp2.distance = 12.0;
  } else if (state.zone === 'CORRIDOR_7F') {
    const cxSnap = THREE.MathUtils.clamp(Math.round(pxNow / 7.0) * 7.0, -14.0, 14.0);
    const cBoost = state.flashlightOn ? 2.35 : 0.96;
    lp0.color.setHex(0xffe9c8); lp0.position.set(pxNow,        2.28, 1.52); lp0.intensity = 3.8 * cBoost * flicker; lp0.distance = 18.0;
    lp1.color.setHex(0xffe4bc); lp1.position.set(cxSnap - 6.5, 2.24, 1.52); lp1.intensity = 2.9 * cBoost;           lp1.distance = 16.5;
    lp2.color.setHex(0xffe4bc); lp2.position.set(cxSnap + 6.5, 2.24, 1.52); lp2.intensity = 2.9 * cBoost;           lp2.distance = 16.5;
  } else if (state.zone === 'STAIRWELL') {
    // Clear illumination of concrete treads, lower body/feet & landings when LIGHT ON (never pitch black!)
    const isLight = state.flashlightOn;
    const stepFillZ = pzNow < 6.10 ? Math.min(8.60, pzNow + 1.45) : Math.max(3.50, pzNow - 1.45);
    lp0.color.setHex(0xf6ecd6); lp0.position.set(pxNow, pyNow + 2.25, pzNow);      lp0.intensity = isLight ? 8.2 : 3.2; lp0.distance = 18.5;
    lp1.color.setHex(0xe4eee8); lp1.position.set(pxNow, pyNow + 1.05, stepFillZ);  lp1.intensity = isLight ? 5.8 : 2.3; lp1.distance = 16.5;
    lp2.color.setHex(0xeee2c4); lp2.position.set(2.95,  pyNow + 2.15, pzNow < 6.10 ? 8.55 : 3.55); lp2.intensity = isLight ? 5.4 : 2.2; lp2.distance = 18.5;
  } else if (state.zone === 'LOBBY_1F' || (state.zone === 'EXTERIOR' && b12LobbyBlend > 0.005)) {
    lp0.color.setHex(0xffe6be); lp0.position.set(0.0, LOBBY_1F_Y + 2.30,  0.40); lp0.intensity = 2.8 * flicker * b12LobbyBlend; lp0.distance = 14.0;
    lp1.color.setHex(0xffe7c4); lp1.position.set(0.0, LOBBY_1F_Y + 2.30, -4.60); lp1.intensity = 2.8 * b12LobbyBlend;           lp1.distance = 14.0;
    lp2.color.setHex(0xc8ddd3); lp2.position.set(0.0, LOBBY_1F_Y + 2.10, -8.50); lp2.intensity = 2.4 * b12LobbyBlend;           lp2.distance = 14.0;
  } else if (state.zone === 'TRAM_CABIN') {
    const tz = tramSan.tram.z;
    lp0.color.setHex(0xffcb7a); lp0.position.set(TRAM_X, GROUND_Y + 2.55, tz + 1.8); lp0.intensity = 3.4; lp0.distance = 14.0;
    lp1.color.setHex(0xffd796); lp1.position.set(TRAM_X, GROUND_Y + 2.55, tz - 2.2); lp1.intensity = 2.8; lp1.distance = 14.0;
    lp2.intensity = 0.0;
  } else if (isFactory3IndoorZone(state.zone)) {
    // Huge 24m Soviet factory hall interior: cool overcast window daylight + crisp flashlight illumination!
    const facBoost = state.flashlightOn ? 1.45 : 0.92;
    lp0.color.setHex(0xd6deda); lp0.position.set(pxNow, pyNow + 6.5, pzNow); lp0.intensity = 3.6 * facBoost; lp0.distance = 36.0;
    lp1.color.setHex(0xc8d2ce); lp1.position.set(pxNow + 12.0, pyNow + 10.0, pzNow); lp1.intensity = 2.6 * facBoost; lp1.distance = 40.0;
    lp2.color.setHex(0xc8d2ce); lp2.position.set(pxNow - 12.0, pyNow + 10.0, pzNow); lp2.intensity = 2.6 * facBoost; lp2.distance = 40.0;
  } else if (state.zone === 'FAC_EXT' && pxNow < TRAM_X + 65.0 && Math.abs(pzNow - FAC_ST_Z) < 65.0) {
    const tz = tramSan.tram.z;
    lp0.color.setHex(0xffbd58); lp0.position.set(TRAM_X, GROUND_Y + 2.15, tz + 6.4); lp0.intensity = 8.5; lp0.distance = 24.0;
    lp1.color.setHex(0xffe7b2); lp1.position.set(TRAM_X, GROUND_Y + 1.45, tz - 6.8); lp1.intensity = 6.0; lp1.distance = 18.0;
    lp2.intensity = 0.0;
  } else if (isSanatoriumZone(state.zone) && state.zone !== 'SAN_EXT' && state.zone !== 'SAN_RF') {
    // Moody dim Soviet sanatorium interior: clearly illuminated when LIGHT ON, never pitch-black, never blown-out white!
    const sanBoost = state.flashlightOn ? 1.75 : 0.96;
    lp0.color.setHex(0xf0e2c2); lp0.position.set(pxNow, pyNow + 2.65, pzNow); lp0.intensity = 3.6 * sanBoost; lp0.distance = 28.0;
    if (state.zone === 'SAN_1F') {
      lp0.color.setHex(0xe2e6de); lp0.position.set(SAN_CX - 14.2, SAN_FLOOR_Y['1F'] + 5.2, SAN_CZ); lp0.intensity = 7.2 * sanBoost; lp0.distance = 38.0;
      lp1.color.setHex(0xd6e0db); lp1.position.set(SAN_CX - 19.6, SAN_FLOOR_Y['1F'] + 5.7, SAN_CZ - 5.5); lp1.intensity = 6.2; lp1.distance = 40.0;
      lp2.color.setHex(0xd6e0db); lp2.position.set(SAN_CX - 19.6, SAN_FLOOR_Y['1F'] + 5.7, SAN_CZ + 5.5); lp2.intensity = 6.2; lp2.distance = 40.0;
    } else if (state.zone === 'SAN_ELEV_CENTRAL') {
      lp1.color.setHex(0xf6e2b8); lp1.position.set(SAN_CX, pyNow + 2.35, SAN_CZ); lp1.intensity = 3.8; lp1.distance = 14.0;
      lp2.intensity = 0.0;
    } else {
      lp1.color.setHex(0xd2e0de); lp1.position.set(pxNow + (pxNow - SAN_CX) * 0.14, pyNow + 2.6, pzNow + (pzNow - SAN_CZ) * 0.14); lp1.intensity = 2.9 * sanBoost; lp1.distance = 26.0;
      lp2.intensity = 0.0;
    }
  } else if (isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone)) {
    lp0.color.setHex(0xe8e2cc); lp0.position.set(pxNow, pyNow + 2.28, pzNow); lp0.intensity = 2.8 * flicker; lp0.distance = 16.0;
    lp1.color.setHex(0xc8dad2); lp1.position.set(pxNow + 5.5, pyNow + 2.20, pzNow); lp1.intensity = 2.0; lp1.distance = 16.0;
    lp2.color.setHex(0xc8dad2); lp2.position.set(pxNow - 5.5, pyNow + 2.20, pzNow); lp2.intensity = 2.0; lp2.distance = 16.0;
  } else if (state.zone === 'SAN_RF') {
    // Overcast snowy daytime sky/snow bounce on RF rooftop (reveals drum concrete, radial underside beams, ЛИФТ doors, truss sign & railings clearly without blowing out snow!)
    lp0.color.setHex(0xd6dfdb); lp0.position.set(SAN_CX - 22.0, SAN_FLOOR_Y['RF'] + 9.5, SAN_CZ - 3.5); lp0.intensity = 5.4; lp0.distance = 58.0;
    lp1.color.setHex(0xcbd5d0); lp1.position.set(SAN_CX - 25.0, SAN_FLOOR_Y['RF'] + 4.8, SAN_CZ + 13.0); lp1.intensity = 3.8; lp1.distance = 52.0;
    lp2.color.setHex(0xc8d2cd); lp2.position.set(SAN_CX + 18.0, SAN_FLOOR_Y['RF'] + 9.0, SAN_CZ); lp2.intensity = 3.4; lp2.distance = 56.0;
  } else if (state.zone === 'EXTERIOR' && pxNow > TRAM_X - 70.0) {
    const tz = tramSan.tram.z;
    lp0.color.setHex(0xffbd58); lp0.position.set(TRAM_X, GROUND_Y + 2.15, tz + 6.4); lp0.intensity = 8.5; lp0.distance = 24.0;
    lp1.color.setHex(0xffe7b2); lp1.position.set(TRAM_X, GROUND_Y + 1.45, tz - 6.8); lp1.intensity = 6.0; lp1.distance = 18.0;
    lp2.intensity = 0.0;
  } else {
    // Open snowfield: zero wasted local PointLight fill (sun + hemi + overcast sky carry the scene!)
    lp0.intensity = 0.0; lp1.intensity = 0.0; lp2.intensity = 0.0;
  }

  // Balanced indoor ambient floor (dim moody overcast ruin; LIGHT ON genuinely reveals treads/corridors/halls without whiteout!)
  const isOutdoorVis = (
    state.zone === 'EXTERIOR' || state.zone === 'SAN_EXT' || state.zone === 'SAN_RF' ||
    state.zone === 'FAC_EXT' || state.zone === 'FAC_BRIDGE' || state.zone === 'FAC_SILO_TOP' ||
    state.zone === 'FAC_SILO_STAIR' || state.zone === 'FAC_TOWER'
  );
  const isFacIn = isFactory3IndoorZone(state.zone);
  const isSanIn = isSanatoriumZone(state.zone) && !isOutdoorVis;
  const isDarkTightIndoor = (
    state.zone === 'STAIRWELL' || state.zone === 'CORRIDOR_7F' ||
    isDanchi16Zone(state.zone) || isDanchi9Zone(state.zone)
  );
  // Keep stairwells & corridors safely legible even with Fatal Frame PS2 filter ON (never pitch black around feet/treads!)
  const ps2SafeLift = state.ps2Filter ? (state.zone === 'STAIRWELL' ? 0.16 : ((state.zone === 'CORRIDOR_7F' || isSanIn) ? 0.08 : (nearB12LobbyDoor ? 0.08 * b12LobbyBlend : 0.0))) : 0.0;
  const lobbyBaseAmb = state.flashlightOn ? 0.94 : 0.74;
  const targetAmb = (
    nearB12LobbyDoor
      ? THREE.MathUtils.lerp(0.56, lobbyBaseAmb, b12LobbyBlend)
      : (state.zone === 'SAN_RF' ? 0.78 : (isOutdoorVis ? 0.56 : (isFacIn ? (state.flashlightOn ? 0.82 : 0.62) : (state.zone === 'SAN_1F' ? (state.flashlightOn ? 1.12 : 0.84) : (isSanIn ? (state.flashlightOn ? 0.86 : 0.60) : (state.zone === 'STAIRWELL' ? (state.flashlightOn ? 1.24 : 0.66) : (state.zone === 'CORRIDOR_7F' ? (state.flashlightOn ? 1.12 : 0.74) : (state.zone === 'ROOM_704' ? (state.flashlightOn ? 0.96 : 0.78) : lobbyBaseAmb))))))))
  ) + ps2SafeLift;
  ambientFloor.intensity = THREE.MathUtils.lerp(ambientFloor.intensity, targetAmb, Math.min(1, dt * 5));

  // Quality-scaled Fog sightline:
  //   PS2 Filter ON  -> denser atmospheric horror haze; LOBBY_1F shares exact EXTERIOR fog so courtyard never jumps at doorway!
  //   PS2 Filter OFF -> exact original fog color, near & far!
  const wideFog = (
    state.zone === 'SAN_EXT' || state.zone === 'SAN_RF' ||
    state.zone === 'FAC_EXT' || state.zone === 'FAC_BRIDGE' || state.zone === 'FAC_SILO_TOP' ||
    state.zone === 'FAC_SILO_STAIR' || state.zone === 'FAC_TOWER'
  );
  const fScale = QUALITY_PRESETS[currentQuality].fogScale;
  let targetFogNear, targetFogFar;
  if (state.ps2Filter) {
    if (isDarkTightIndoor) {
      scene.fog.color.lerp(_fogZeroIndoorCol, Math.min(1, dt * 6));
      targetFogNear = state.zone === 'STAIRWELL' ? 3.2 : 3.0;
      targetFogFar  = state.zone === 'STAIRWELL' ? 24.0 : 28.0;
    } else if (isSanIn || isFacIn) {
      scene.fog.color.lerp(_fogZeroHallCol, Math.min(1, dt * 6));
      targetFogNear = 4.5;
      targetFogFar  = state.zone === 'SAN_1F' ? 54.0 : 46.0;
    } else if (state.zone === 'ROOM_704') {
      scene.fog.color.lerp(_fogZeroOutdoorCol, Math.min(1, dt * 6));
      targetFogNear = 8.0;
      targetFogFar  = 112.0;
    } else if (wideFog) {
      scene.fog.color.lerp(_fogZeroOutdoorCol, Math.min(1, dt * 6));
      targetFogNear = Math.max(14.0, 18.0 * fScale);
      targetFogFar  = Math.max(165.0, 205.0 * fScale);
    } else {
      scene.fog.color.lerp(_fogZeroOutdoorCol, Math.min(1, dt * 6));
      targetFogNear = Math.max(9.0, 11.5 * fScale);
      targetFogFar  = Math.max(105.0, 132.0 * fScale);
    }
  } else {
    scene.fog.color.copy(_fogDayCol);
    targetFogNear = wideFog ? Math.max(88, 108 * fScale) : (isSanIn || isFacIn ? 36 : 42 * fScale);
    targetFogFar  = wideFog ? Math.max(960, 1220 * fScale) : (isSanIn || isFacIn ? 240 : 285 * fScale);
  }
  scene.fog.near = THREE.MathUtils.lerp(scene.fog.near, targetFogNear, Math.min(1, dt * 5));
  scene.fog.far  = THREE.MathUtils.lerp(scene.fog.far,  targetFogFar,  Math.min(1, dt * 5));
  if (scene.background !== skyTex) scene.background = skyTex;
  if (postMat && postMat.uniforms) {
    const inTarget = nearB12LobbyDoor
      ? b12LobbyBlend
      : ((!isOutdoorVis || isPointInsideBuilding(pxNow, pyNow + 1.0, pzNow)) ? 1.0 : 0.0);
    postMat.uniforms.uIndoor.value  = THREE.MathUtils.lerp(postMat.uniforms.uIndoor.value,  inTarget, Math.min(1, dt * 6));
    postMat.uniforms.uFlashOn.value = THREE.MathUtils.lerp(postMat.uniforms.uFlashOn.value, state.flashlightOn ? 1.0 : 0.0, Math.min(1, dt * 8));
  }

  const flashHemiBoost = state.flashlightOn ? (state.zone === 'STAIRWELL' ? 0.38 : (state.zone === 'CORRIDOR_7F' ? 0.24 : (isSanIn || isFacIn ? 0.16 : 0.08))) : 0.0;
  const targetHemi = (
    nearB12LobbyDoor
      ? THREE.MathUtils.lerp(0.90, 0.96, b12LobbyBlend)
      : (state.zone === 'SAN_RF' ? 1.12 : (isOutdoorVis ? 0.90 : (isSanIn || isFacIn ? 0.80 : (isAnyStairZone(state.zone) ? 0.94 : 0.96))))
  ) + flashHemiBoost;
  hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, targetHemi, Math.min(1, dt * 5));

  // Frustum-Local Winter Snow Particles (quality-scaled, STRICTLY outdoors only — NEVER inside 1F Lobby or any interior!)
  if (tramSan && tramSan.updateSanIndoorLight) tramSan.updateSanIndoorLight(playerRoot, state);
  const snowCnt = QUALITY_PRESETS[currentQuality].snowCount;
  const inIndoorSpace = (
    !isOutdoorVis ||
    isPointInsideBuilding(pxNow, pyNow + 1.0, pzNow) ||
    isPointInsideBuilding(camera.position.x, camera.position.y, camera.position.z)
  );
  const showSnow = !inIndoorSpace && snowCnt > 0 && state.started;
  snowPoints.visible = showSnow;
  if (showSnow) {
    const attr = snowGeo.attributes.position;
    const arr = attr.array;
    const cxS = camera.position.x;
    const cyS = camera.position.y;
    const czS = camera.position.z;
    for (let i = 0; i < snowCnt; i++) {
      const i3 = i * 3;
      let sx = arr[i3]     - 0.65 * dt;
      let sy = arr[i3 + 1] - snowVelArr[i] * dt;
      let sz = arr[i3 + 2] + 0.35 * dt;
      const dcx = sx - cxS, dcy = sy - cyS, dcz = sz - czS;
      const nearCamSq = dcx * dcx + dcy * dcy + dcz * dcz;
      const needsRespawn = (
        sy < cyS - 4.0 || sy > cyS + 12.0 ||
        Math.abs(dcx) > 18.0 || Math.abs(dcz) > 18.0 ||
        nearCamSq < 9.00 ||
        isPointInsideBuilding(sx, sy, sz)
      );
      if (needsRespawn) {
        let placed = false;
        for (let attempt = 0; attempt < 6; attempt++) {
          const rx = cxS + (Math.random() - 0.5) * 34.0;
          const ry = cyS + (attempt === 0 ? (2.5 + Math.random() * 9.5) : (-2.0 + Math.random() * 14.0));
          const rz = czS + (Math.random() - 0.5) * 34.0;
          const ndx = rx - cxS, ndy = ry - cyS, ndz = rz - czS;
          if ((ndx * ndx + ndy * ndy + ndz * ndz) >= 11.56 && !isPointInsideBuilding(rx, ry, rz)) {
            sx = rx; sy = ry; sz = rz;
            placed = true;
            break;
          }
        }
        if (!placed) {
          sx = cxS; sy = cyS - 999.0; sz = czS;
        }
      }
      arr[i3] = sx; arr[i3 + 1] = sy; arr[i3 + 2] = sz;
    }
    attr.needsUpdate = true;
  }

  // Update crisp grounded foot-contact AO shadow directly beneath shoes (visible on EVERY floor, platform, factory, sanatorium & tram!)
  const showContactShadow = (
    state.started &&
    state.mode !== 'wakeup' &&
    !state.adminMode &&
    CAM_MODES[state.camModeIdx] !== 'FIRST PERSON' &&
    charModel && charModel.visible
  );
  playerContactShadow.visible = showContactShadow;
  if (showContactShadow) {
    const onStairs = isAnyStairZone(state.zone);
    playerContactShadow.position.set(pxNow, pyNow + 0.008, pzNow);
    playerContactShadow.rotation.z = -playerRoot.rotation.y;
    playerContactShadow.scale.setScalar(onStairs ? 0.66 : 1.0);
    playerContactShadow.material.opacity = onStairs ? 0.60 : 0.92;
  }

  // Keep directional shadow frustum centered near player outdoors AND in 1F Lobby (prevents shadow pop at doorway!)
  if (dirKey.castShadow) {
    if (isOutdoorVis || state.zone === 'LOBBY_1F') {
      dirKey.position.set(pxNow + 10, pyNow + 26, pzNow - 16);
      dirKey.target.position.set(pxNow, pyNow, pzNow);
    } else if (state.floor === '7F') {
      dirKey.position.set(1.5, 12.0, -24.0);
      dirKey.target.position.set(-0.2, 0.0, -3.5);
    }
  }

  // Wide, long-reach soft-bleeding horror flashlight — visible ONLY when toggled ON (no blown-out white center!)
  const py = pyNow;
  flashlight.visible = state.flashlightOn;
  flashSpill.visible = state.flashlightOn;
  if (state.flashlightOn) {
    const camModeNow = CAM_MODES[state.camModeIdx];
    const beamYaw = (camModeNow === 'FIRST PERSON' || camModeNow === 'SHOULDER') ? (state.camOrbitYaw + Math.PI) : state.yaw;
    const fx = Math.sin(beamYaw);
    const fz = Math.cos(beamYaw);
    const rx = Math.cos(beamYaw);
    const rz = -Math.sin(beamYaw);
    const fwdOff = camModeNow === 'FIRST PERSON' ? 0.52 : 0.40;
    const sideOff = camModeNow === 'FIRST PERSON' ? 0.10 : 0.0;
    _camPivot.set(pxNow, py + 1.32, pzNow);
    _camGoalPos.set(pxNow + fx * 3.2, py + 1.24, pzNow + fz * 3.2);
    const wallDist = resolveCameraCollision(_camPivot, _camGoalPos);
    const isStairOrCorr = (state.zone === 'STAIRWELL' || state.zone === 'CORRIDOR_7F' || state.zone === 'LOBBY_1F');
    const wallAtten = THREE.MathUtils.clamp((wallDist - 0.18) / 2.2, isStairOrCorr ? 0.54 : 0.30, 1.0);
    // Broad, even intensity (penumbra=0.96, wide angle, low decay) -> illuminates outdoor ground & corridors wide/far without center whiteout!
    const beamBase = isStairOrCorr ? 9.2 : ((isSanIn || isFacIn) ? 8.6 : (isOutdoorVis ? 12.2 : 7.6));
    flashlight.angle = isOutdoorVis ? (Math.PI / 1.68) : (Math.PI / 1.82);
    flashlight.decay = isOutdoorVis ? 0.66 : 0.72;
    flashlight.distance = (isSanIn || isFacIn || isStairOrCorr) ? 76.0 : 76.0;
    flashlight.intensity = (beamBase + Math.sin(elapsed * 20.0) * 0.04) * wallAtten;
    flashlight.position.set(pxNow + fx * fwdOff + rx * sideOff, py + (isOutdoorVis ? 1.48 : 1.38), pzNow + fz * fwdOff + rz * sideOff);
    const tgtDist = isOutdoorVis ? 14.5 : 15.0;
    const tgtBaseY = isOutdoorVis ? 0.14 : (isStairOrCorr ? 0.90 : 1.05);
    flashTarget.position.set(pxNow + fx * tgtDist, py + tgtBaseY - state.camOrbitPitch * (isOutdoorVis ? 3.8 : 3.2), pzNow + fz * tgtDist);
    // Soft forward spill light so illumination bleeds widely onto foreground ground & feet without blowing out center
    const spillFwd = isOutdoorVis ? Math.min(2.8, Math.max(0.90, wallDist * 0.75)) : Math.min(2.3, Math.max(0.70, wallDist * 0.65));
    flashSpill.position.set(pxNow + fx * spillFwd, py + (isOutdoorVis ? 1.22 : 1.32), pzNow + fz * spillFwd);
    flashSpill.distance = isOutdoorVis ? 32.0 : ((isSanIn || isFacIn || isStairOrCorr) ? 26.0 : 22.0);
    flashSpill.intensity = (isOutdoorVis ? 3.6 : (isStairOrCorr ? 2.5 : ((isSanIn || isFacIn) ? 2.3 : 1.9))) * Math.max(0.58, wallAtten);
  } else {
    flashlight.intensity = 0.0;
    flashSpill.intensity = 0.0;
  }

  // Dynamic Wind & Geiger Counter across zones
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
    audio.update(dt, windLvl);
    // Throttle Geiger DOM text writes to ~5.5Hz (avoids 60Hz mobile layout/paint thrash while keeping crisp live readout!)
    if (!state._lastGeigerUiAt || elapsed - state._lastGeigerUiAt >= 0.18) {
      state._lastGeigerUiAt = elapsed;
      const rad = 0.28 + radLvl * 1.95 + Math.sin(elapsed * 7.0) * 0.08 + Math.random() * 0.06;
      geigerVal.textContent = rad.toFixed(2);
      hudGeiger.classList.toggle('high', rad > 1.35);
    }
  }

  updateCamera(dt);

  if (state.ps2Filter) {
    renderer.setRenderTarget(ps2Target);
    renderer.render(scene, camera);
    lastSceneCalls = renderer.info.render.calls;
    lastSceneTris = renderer.info.render.triangles;
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  } else {
    const { rw, rh } = getCappedRenderSize();
    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, rw, rh);
    renderer.render(scene, camera);
    lastSceneCalls = renderer.info.render.calls;
    lastSceneTris = renderer.info.render.triangles;
  }
}

// Lightweight read-only telemetry hook for automated FPS/draw-call/walkthrough verification
window.__1986_DEBUG = () => ({
  quality: currentQuality,
  ps2Filter: state.ps2Filter,
  camMode: CAM_MODES[state.camModeIdx],
  adminMode: state.adminMode,
  adminSpeed: ADMIN_SPEEDS[state.adminSpeedIdx],
  teleportOpen: state.teleportOpen,
  teleportHasBack: Boolean(state.teleportPrevOrigin),
  gamepadConnected: gpState.connected,
  gamepadId: gpState.id,
  gamepadElevCursor: GP_ELEV_FLOORS[gpState.elevCursorIdx],
  flashlightOn: state.flashlightOn,
  mapOpen: state.mapOpen,
  mapViewFloor: state.mapViewFloor,
  menuOpen: state.menuOpen,
  runBlend: Number(state.runBlend.toFixed(2)),
  camOrbitYaw: Number(state.camOrbitYaw.toFixed(4)),
  camOrbitPitch: Number(state.camOrbitPitch.toFixed(4)),
  touchSens: getTouchLookSens(),
  joyActive: touchState.joyId !== null,
  camTouchActive: touchState.camId !== null,
  walkSpeedUnified: UNIFIED_WALK_SPEED,
  runSpeedUnified: UNIFIED_RUN_SPEED,
  examinedCount: examinedSet.size,
  zone: state.zone,
  floor: state.floor,
  floorNum: state.floorNum,
  charId: activeCharCfg ? activeCharCfg.id : selectedCharId,
  pos: [Number(playerRoot.position.x.toFixed(2)), Number(playerRoot.position.y.toFixed(2)), Number(playerRoot.position.z.toFixed(2))],
  camPos: [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))],
  camRollDeg: Number((THREE.MathUtils.radToDeg(new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ').z)).toFixed(3)),
  snowVisible: snowPoints.visible,
  uprightGroundedY: Number(uprightGroundedY.toFixed(4)),
  charY: charModel ? Number(charModel.position.y.toFixed(4)) : 0,
  soleMinAboveFloor: Number(_lastSoleAboveFloor.toFixed(4)),
  tramPhase: tramSan.tram.phase,
  tramStop: tramSan.tram.currentStop,
  tramTargetStop: tramSan.tram.targetStop,
  tramKm: Number(tramSan.tram.progressKm.toFixed(2)),
  tramZ: Number(tramSan.tram.z.toFixed(2)),
  tramOnboard: tramSan.tram.playerOnboard,
  tramLoaded: tramSan.isTramLoaded(),
  facLoaded: factory3Sys.isLoaded(),
  facMetaLoaded: factory3Sys.isMetaLoaded(),
  sanLoaded: tramSan.isSanatoriumLoaded(),
  danchiLoaded: danchiInteriorsState === 'loaded',
  calls: lastSceneCalls || renderer.info.render.calls,
  triangles: lastSceneTris || renderer.info.render.triangles,
  geometries: renderer.info.memory.geometries,
  textures: renderer.info.memory.textures,
});

animate();
