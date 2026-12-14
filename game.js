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
const hud            = document.getElementById('hud');
const hudLocText     = document.getElementById('hud-loc-text');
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
const btnToggleTouch = document.getElementById('btn-toggle-touch');

const audio = new PripyatAudio();
const GROUND_Y = -19.5;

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

      // 1) Half-res PS2 additive bloom on bright sky, puddles & hallway bulbs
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

// Camera
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.08, 650);
camera.position.set(-0.28, 1.12, -1.95);
camera.lookAt(-0.18, 0.72, -8.0);

// PS2-Style Lighting (Room 704 + 7F Corridor + 1F Lobby + Exterior Daylight!)
const hemi = new THREE.HemisphereLight(0x9fb0a8, 0x262d28, 0.85);
scene.add(hemi);

const dirKey = new THREE.DirectionalLight(0xd9e8e0, 1.45);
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
const winBounce = new THREE.PointLight(0x9eb5ab, 3.2, 11.5, 1.4);
winBounce.position.set(-0.35, 1.85, -7.2);
scene.add(winBounce);

const roomAmb = new THREE.PointLight(0x708275, 1.4, 12.0, 1.2);
roomAmb.position.set(0.0, 1.9, -2.8);
scene.add(roomAmb);

// 7F Soviet Corridor eerie flickering caged bulbs
const corrLightW = new THREE.PointLight(0xffe4b3, 7.5, 14.0, 1.15);
corrLightW.position.set(-2.8, 2.72, 2.30);
scene.add(corrLightW);

const corrLightE = new THREE.PointLight(0xffdfa6, 8.0, 14.5, 1.15);
corrLightE.position.set(3.2, 2.72, 2.30);
scene.add(corrLightE);

// 1F Entrance Lobby dim bulb + cool courtyard doorway bounce
const lobbyLight = new THREE.PointLight(0xffe5bc, 8.5, 15.0, 1.15);
lobbyLight.position.set(0.0, GROUND_Y + 2.95, -3.80);
scene.add(lobbyLight);

const lobbyDoorBounce = new THREE.PointLight(0xb8ccc3, 7.5, 13.0, 1.15);
lobbyDoorBounce.position.set(0.0, GROUND_Y + 2.1, -8.35);
scene.add(lobbyDoorBounce);

// Dynamic High-Power Player Flashlight (F key toggles!) + Wide Bounce Spill Fill
const flashlight = new THREE.SpotLight(0xfff7e2, 0.0, 45.0, Math.PI / 2.8, 0.62, 0.9);
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(512, 512);
flashlight.shadow.bias = -0.0015;
const flashTarget = new THREE.Object3D();
scene.add(flashlight);
scene.add(flashTarget);
flashlight.target = flashTarget;

const flashFill = new THREE.PointLight(0xfff2d2, 0.0, 16.0, 1.05);
scene.add(flashFill);

// Glossy reflective rainwater puddle plane in Room 704
function addFloorPuddles() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 128);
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
// INTERACTIVE HOTSPOTS & STAIRWELL PORTALS (ROOM 704 -> 7F CORRIDOR -> 1F LOBBY -> COURTYARD!)
// ============================================================================
const HOTSPOTS = [
  // --- 7F ROOM 704 (6) ---
  {
    id: 'window',
    floor: '7F',
    pos: new THREE.Vector3(-0.7, 0.0, -7.25),
    radius: 1.85,
    label: '窓の外を眺める',
    title: '吹き抜けの窓枠 — PRIPYAT SKYLINE',
    text: 'ガラスの砕け散った窓の向こうに、霧に沈んだ16階建ての団地とソ連の紋章が見える。屋上の看板には「原子を兵士ではなく労働者に」と記されたままだ。',
    gazeMode: 'window',
  },
  {
    id: 'panels',
    floor: '7F',
    pos: new THREE.Vector3(0.25, 0.0, -4.3),
    radius: 1.25,
    label: '錆びた配電盤の蓋を調べる',
    title: '錆びた配電盤パネル',
    text: '赤錆と雨水が溜まった重い鉄製の蓋が何枚も重なっている。表面の水たまりが、曇天の灰色の空だけを静かに映し返している。',
  },
  {
    id: 'glass',
    floor: '7F',
    pos: new THREE.Vector3(1.15, 0.0, -6.3),
    radius: 1.35,
    label: '砕けたガラス片を調べる',
    title: '割れたソ連製窓ガラス',
    text: '厚手の緑がかったガラス片が床一面に散乱している。外からの爆風か、長い年月の劣化か——踏むたびに鋭い乾いた音が響く。',
  },
  {
    id: 'tile_hole',
    floor: '7F',
    pos: new THREE.Vector3(-0.94, 0.0, -4.21),
    radius: 1.05,
    label: '剥がれたタイルの窪みを調べる',
    title: '欠損した床タイル — 発見アイテム',
    text: '黒く淀んだ雨水の底から、錆びたソ連製の個人線量計バッジを見つけた。日付の刻印は擦り切れているが、まだかすかに針が震えている。',
  },
  {
    id: 'plaster',
    floor: '7F',
    pos: new THREE.Vector3(-2.55, 0.0, -6.1),
    radius: 1.25,
    label: '剥がれた漆喰の壁を調べる',
    title: '左壁の剥がれた漆喰',
    text: '雨漏りとカビで崩れ落ちた漆喰の下に、誰かが爪か金属片で刻んだ日付「26.04.86」がかすかに残っている。',
  },
  {
    id: 'pipe',
    floor: '7F',
    pos: new THREE.Vector3(1.88, 0.0, -3.82),
    radius: 1.15,
    label: '錆びた鉄管を調べる',
    title: '放置された暖房用鉄管',
    text: '壁から引き剥がされた古いスチーム管。冷え切った鉄の匂いと、湿ったコンクリートの臭いが室内に満ちている。',
  },

  // --- 7F SOVIET CORRIDOR & STAIRWELL ---
  {
    id: 'door_703',
    floor: '7F',
    pos: new THREE.Vector3(-5.2, 0.0, 1.05),
    radius: 1.35,
    label: '703号室のドアを調べる',
    title: '703号室 — 施錠された木製扉',
    text: '剥がれかけた緑色のペンキの扉は内側から固く閉ざされている。ドアの隙間から埃と古紙の匂いが微かに漂ってくる。',
  },
  {
    id: 'fusebox',
    floor: '7F',
    pos: new THREE.Vector3(3.75, 0.0, 1.05),
    radius: 1.30,
    label: '廊下の配電盤を調べる',
    title: '7階共用配電盤',
    text: '錆びついた鉄箱の中で、古い変圧器が低く唸り続けている。天井の裸電球が時折チカチカと明滅しているのは、この生き残った予備回線のせいだろうか。',
  },
  {
    id: 'stairs_down',
    floor: '7F',
    pos: new THREE.Vector3(4.65, 0.0, 2.95),
    radius: 1.55,
    label: '階段で1階ロビーへ降りる (7F → 1F)',
    isPortal: true,
    targetFloor: '1F',
    targetPos: new THREE.Vector3(1.45, GROUND_Y, -2.15),
    targetYaw: Math.PI, // face straight out toward open 1F front entrance doorway!
    targetOrbitYaw: 0.0,
    targetOrbitPitch: 0.14,
    fadeText: 'BUILDING 12 — 1F ENTRANCE LOBBY',
    goingDown: true,
  },

  // --- 1F ENTRANCE LOBBY ---
  {
    id: 'mailboxes',
    floor: '1F',
    pos: new THREE.Vector3(-2.65, GROUND_Y, -3.40),
    radius: 1.45,
    label: '青い集合郵便受けを調べる',
    title: '1階ロビー — 集合郵便受け',
    text: '色褪せた青い金属製の郵便受けが並んでいる。704号室の箱には、1986年4月27日付の避難通知ビラが黄ばんだまま挟まっていた。',
  },
  {
    id: 'stairs_up',
    floor: '1F',
    pos: new THREE.Vector3(1.85, GROUND_Y, -0.85),
    radius: 1.60,
    label: '階段で7階廊下へ戻る (1F → 7F)',
    isPortal: true,
    targetFloor: '7F',
    targetPos: new THREE.Vector3(4.25, 0.0, 2.75),
    targetYaw: -Math.PI * 0.5, // face West down the 7F corridor toward Room 704!
    targetOrbitYaw: Math.PI * 0.5,
    targetOrbitPitch: 0.16,
    fadeText: 'BUILDING 12 — 7F CORRIDOR',
    goingDown: false,
  },

  // --- EXTERIOR PRIPYAT COURTYARD & BOULEVARD ---
  {
    id: 'look_up_bldg12',
    floor: '1F',
    pos: new THREE.Vector3(0.0, GROUND_Y, -17.5),
    radius: 2.6,
    label: '12号棟を見上げる',
    title: '12号棟 9階建て集合住宅 — 704号室',
    text: '見上げると、灰色のプレハブ団地の7階にガラスの抜け落ちた大きな開口部が見える。ついさっきまで自分が目を覚ました部屋だ。',
    gazeMode: 'bldg12',
  },
  {
    id: 'yard_bench',
    floor: '1F',
    pos: new THREE.Vector3(4.2, GROUND_Y, -18.5),
    radius: 1.85,
    label: '中庭のベンチを調べる',
    title: '朽ちた中庭の木製ベンチ',
    text: '塗装が剥がれ落ちたソ連時代の公園ベンチ。周囲には人影ひとつなく、冷たい風だけが歩道の落ち葉を転がしている。',
  },
  {
    id: 'car_wreck',
    floor: '1F',
    pos: new THREE.Vector3(10.0, GROUND_Y, -34.0),
    radius: 2.6,
    label: '放置された旧ソ連車を調べる',
    title: '赤錆びた乗用車の残骸',
    text: 'タイヤの抜けた古いセダンが中庭の端に放置されている。急な避難の日から一度も動かされていないのだろう。',
  },
  {
    id: 'emblem_plaza',
    floor: '1F',
    pos: new THREE.Vector3(-14.0, GROUND_Y, -144.0),
    radius: 7.5,
    label: '16階建て団地を見上げる',
    title: '16階建て高層団地 — ソ連紋章塔',
    text: '窓から遠く眺めていた16階建ての団地が、今まさに頭上にそびえ立っている。屋上の巨大な紋章が灰色の雲の下で静かに見下ろしている。',
    gazeMode: 'tower16',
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
  ROOM_MAIN:    { pos: new THREE.Vector3(-0.28, 1.12, -1.95), look: new THREE.Vector3(-0.18, 0.72, -8.0), fov: 50 },
  ROOM_PARAPET: { pos: new THREE.Vector3( 1.95, 1.55, -6.65), look: new THREE.Vector3(-1.10, 1.10, -7.2), fov: 48 },
  ROOM_PUDDLE:  { pos: new THREE.Vector3( 1.75, 0.48, -2.55), look: new THREE.Vector3(-0.75, 0.92, -6.2), fov: 52 },
  ROOM_DOOR:    { pos: new THREE.Vector3(-2.35, 2.25, -2.45), look: new THREE.Vector3( 0.00, 1.10,  1.2), fov: 56 },
  CORR_WEST:    { pos: new THREE.Vector3(-6.60, 2.25,  3.55), look: new THREE.Vector3( 0.20, 1.15,  1.6), fov: 54 },
  CORR_EAST:    { pos: new THREE.Vector3( 6.65, 2.25,  1.20), look: new THREE.Vector3( 0.80, 1.10,  2.5), fov: 54 },
  LOBBY_1F:     { pos: new THREE.Vector3(-2.75, GROUND_Y + 2.35, -1.10), look: new THREE.Vector3( 0.20, GROUND_Y + 1.15, -8.5), fov: 56 },
  EXT_FACADE:   { pos: new THREE.Vector3( 7.50, GROUND_Y + 2.10, -23.5), look: new THREE.Vector3( 0.00, GROUND_Y + 4.50, -8.4), fov: 56 },
  EXT_BOULEVARD:{ pos: new THREE.Vector3( 8.20, GROUND_Y + 3.40, -34.0), look: new THREE.Vector3(-3.50, GROUND_Y + 2.20, -75.0), fov: 52 },
};

const state = {
  started: false,
  menuOpen: false,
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
  walkPhase: 0,
  stepAccum: 0,
  idleTime: 0,
  activeHotspot: null,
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
    return z < 0.25 ? 'ROOM_704' : 'CORRIDOR_7F';
  }
  if (z > -8.60 && Math.abs(x) < 3.6) return 'LOBBY_1F';
  return 'EXTERIOR';
}

// Exterior Building & Obstacle AABB Colliders (populated dynamically from pripyat_world.glb + verified exact fallbacks!)
const exteriorColliders = [
  // All 7 exterior Pripyat buildings (padded by player radius 0.45m; Building 12 handled separately for open 1F doorway!)
  { name: 'Pripyat_Midground_LowBlock',   minX:  -4.99, maxX:  10.59, minZ:  -98.54, maxZ:  -85.46 },
  { name: 'Pripyat_Midground_LowAnnex_R', minX:  12.46, maxX:  39.54, minZ: -114.04, maxZ: -101.96 },
  { name: 'Pripyat_16Story_Tower',        minX: -30.31, maxX:  -1.69, minZ: -167.56, maxZ: -148.44 },
  { name: 'Pripyat_9Story_LongBlock',     minX:  -5.56, maxX:  73.56, minZ: -174.06, maxZ: -157.94 },
  { name: 'Pripyat_9Story_LeftWing',      minX: -18.56, maxX:   8.56, minZ: -181.56, maxZ: -166.44 },
  { name: 'Pripyat_FarLeft_Block_A',      minX: -66.54, maxX: -37.46, minZ: -191.54, maxZ: -178.46 },
  { name: 'Pripyat_FarLeft_Block_B',      minX: -93.54, maxX: -62.46, minZ: -216.54, maxZ: -203.46 },
];

function buildExteriorCollidersFromScene(root) {
  // Automatically extract exact AABB colliders from every exterior building & solid ground-level courtyard obstacle!
  const buildingPrefixes = [
    'Pripyat_Midground_',
    'Pripyat_16Story_Tower',
    'Pripyat_9Story_LongBlock',
    'Pripyat_9Story_LeftWing',
    'Pripyat_FarLeft_',
  ];
  const propPrefixes = [
    'Yard_Bench_',
    'Yard_CarWreck_',
    'Yard_Bollard_',
    'Yard_LampPole_',
    'Yard_MetalFrame_L',
    'Yard_MetalFrame_R',
    'Lobby1F_CanopyP_',
    'Lobby1F_SteelDoor',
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
    // Only collide ground-level structures (touches or rises from GROUND_Y area!)
    if (box.min.y > GROUND_Y + 2.5) return;

    const pad = isBldg ? 0.48 : (obj.name.startsWith('Yard_CarWreck') || obj.name.startsWith('Yard_Bench') ? 0.40 : 0.28);
    extracted.push({
      name: obj.name,
      minX: box.min.x - pad,
      maxX: box.max.x + pad,
      minZ: box.min.z - pad,
      maxZ: box.max.z + pad,
    });
  });

  if (extracted.length > 0) {
    exteriorColliders.length = 0;
    exteriorColliders.push(...extracted);
  }
}

function isWalkable(x, z, floor) {
  if (floor === '7F') {
    // 1. Room 704 interior
    if (x >= -2.55 && x <= 2.55 && z >= -7.42 && z <= -0.32) return true;
    // 2. Room 704 back doorway pass-through
    if (x >= -0.44 && x <= 0.44 && z >= -0.55 && z <= 0.92) return true;
    // 3. 7F Corridor main hall
    if (x >= -6.75 && x <= 4.86 && z >= 0.80 && z <= 3.76) return true;
    // 4. 7F Corridor East stairwell side landing (north of guard rail)
    if (x >= 4.70 && x <= 6.80 && z >= 0.80 && z <= 1.76) return true;
    return false;
  }

  // floor === '1F' (1F Entrance Lobby + Open Front Doorway + Full Explorable Pripyat District!)
  // 1. 1F Entrance Lobby interior
  if (x >= -2.85 && x <= 2.85 && z >= -8.15 && z <= 1.35) {
    if (x > 0.82 && z > -0.68) return false;
    return true;
  }
  // 2. 1F Wide Front Entrance Doorway pass-through
  if (x >= -0.96 && x <= 0.96 && z >= -9.20 && z <= -7.95) return true;

  // 3. Explorable Pripyat Courtyard, Boulevard & Surrounding Blocks
  if (x >= -98.0 && x <= 88.0 && z >= -224.0 && z <= 28.0) {
    // Collide against Building 12's 9-story exterior walls everywhere outside the front doorway
    if (x > -14.65 && x < 14.65 && z > -9.25 && z < 5.65) return false;
    // Collide against ALL exterior Pripyat buildings & ground-level courtyard obstacles!
    for (let i = 0; i < exteriorColliders.length; i++) {
      const c = exteriorColliders[i];
      if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return false;
    }
    return true;
  }
  return false;
}

function getZoneDisplayName(zone) {
  switch (zone) {
    case 'ROOM_704':    return 'PRIPYAT — BLDG 12 // 7F ROOM 704';
    case 'CORRIDOR_7F': return 'PRIPYAT — BLDG 12 // 7F CORRIDOR';
    case 'LOBBY_1F':    return 'PRIPYAT — BLDG 12 // 1F LOBBY';
    case 'EXTERIOR':    return playerRoot.position.z < -115.0
      ? 'PRIPYAT — 16F SOVIET EMBLEM PLAZA'
      : 'PRIPYAT — BLDG 12 COURTYARD (OUTSIDE)';
    default:            return 'PRIPYAT — BUILDING 12';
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

function checkReady() {
  if (worldLoaded && charLoaded) {
    const label = activeCharCfg ? activeCharCfg.name : 'CHARACTER';
    updateProgress(100, `準備完了 [${label}] — クリックまたは Enter で開始`);
    startBtn.disabled = false;
    startBtn.textContent = state.started
      ? 'RESUME EXPLORATION'
      : (activeCharCfg && activeCharCfg.hasWakeup ? 'PRESS TO WAKE UP' : 'START EXPLORATION');
  }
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
  startBtn.disabled = true;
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
  buildExteriorCollidersFromScene(root);
  worldLoaded = true;
  checkReady();
}, undefined, (err) => {
  loadingStatus.textContent = 'シーン読み込みエラー: ' + err.message;
});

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
  interactPrompt.classList.add('hidden');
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
    state.zone = getCurrentZone(playerRoot.position.x, playerRoot.position.z, state.floor);
    if (hudLocText) hudLocText.textContent = getZoneDisplayName(state.zone);

    // Snap camera immediately behind player on arrival so there's zero disorienting lerp through floors!
    const py = playerRoot.position.y;
    camera.position.set(
      playerRoot.position.x + Math.sin(state.camOrbitYaw) * 2.4,
      py + 1.55,
      playerRoot.position.z + Math.cos(state.camOrbitYaw) * 2.4
    );
    _curLook.set(playerRoot.position.x, py + 1.25, playerRoot.position.z - 2.0);
    camera.lookAt(_curLook);
  }, 620);

  setTimeout(() => {
    fadeOverlay.classList.remove('active');
    state.mode = 'play';
  }, 1220);
}

function openHomeMenu() {
  if (state.mode === 'transition' || state.dialogueOpen) return;
  titleScreen.classList.remove('hidden');
  hud.classList.add('hidden');
  state.menuOpen = true;
  checkReady();
  audio.playClick(false);
}

function startGame() {
  if (!worldLoaded || !charLoaded) return;
  if (state.started && !state.menuOpen) return;
  audio.init();
  audio.playChime();
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');

  if (state.menuOpen) {
    state.menuOpen = false;
    enterPlayableMode();
    return;
  }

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
}

startBtn.addEventListener('click', startGame);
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
  hudCam.textContent = 'CAM: ' + CAM_MODES[state.camModeIdx];
  audio.playClick(true);
}
function togglePs2Filter() {
  state.ps2Filter = !state.ps2Filter;
  hudPs2.textContent = 'PS2: ' + (state.ps2Filter ? 'ON' : 'OFF');
  canvas.style.imageRendering = state.ps2Filter ? 'pixelated' : 'auto';
  if (btnTouchPs2) btnTouchPs2.classList.toggle('active', state.ps2Filter);
  audio.playClick(true);
}
function toggleFlashlight() {
  state.flashlightOn = !state.flashlightOn;
  hudLight.textContent = 'LIGHT: ' + (state.flashlightOn ? 'ON' : 'OFF');
  if (btnTouchLight) btnTouchLight.classList.toggle('active', state.flashlightOn);
  audio.playClick(state.flashlightOn);
}
function toggleSoundMute() {
  const muted = audio.toggleMute();
  if (btnTouchMute) {
    btnTouchMute.textContent = muted ? 'MUTE' : 'SFX';
    btnTouchMute.classList.toggle('active', !muted);
  }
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
  examinedSet.add(hs.id);
  foundCountEl.textContent = String(examinedSet.size);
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
// CAMERA UPDATE (MULTI-ZONE CLAMPING + DRAMATIC EXTERIOR LOOKING UP AT BUILDING 12!)
// ============================================================================
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _curLook = new THREE.Vector3(-0.18, 0.72, -8.0);

function clampCameraForZone(vec, px, py, pz, zone) {
  if (zone === 'ROOM_704') {
    const nearBackDoor = Math.abs(px) < 1.0 && pz > -1.8;
    vec.x = THREE.MathUtils.clamp(vec.x, -2.72, 2.72);
    vec.y = THREE.MathUtils.clamp(vec.y, py + 0.35, py + 2.72);
    vec.z = THREE.MathUtils.clamp(vec.z, -7.70, nearBackDoor ? 1.55 : -0.25);
  } else if (zone === 'CORRIDOR_7F') {
    const nearRoomDoor = Math.abs(px) < 1.1 && pz < 1.9;
    vec.x = THREE.MathUtils.clamp(vec.x, -6.95, 7.05);
    vec.y = THREE.MathUtils.clamp(vec.y, py + 0.40, py + 2.70);
    vec.z = THREE.MathUtils.clamp(vec.z, nearRoomDoor ? -1.10 : 0.68, 3.96);
  } else if (zone === 'LOBBY_1F') {
    const nearFrontDoor = Math.abs(px) < 1.5 && pz < -5.8;
    vec.x = THREE.MathUtils.clamp(vec.x, -3.08, 3.08);
    vec.y = THREE.MathUtils.clamp(vec.y, py + 0.42, py + 2.88);
    vec.z = THREE.MathUtils.clamp(vec.z, nearFrontDoor ? -13.0 : -8.20, 1.65);
  } else {
    // EXTERIOR: free skyward & 360° courtyard camera, only keep above ground!
    vec.y = Math.max(vec.y, GROUND_Y + 0.48);
  }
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
      // Dramatic low-angle shot from the Pripyat courtyard looking UP at all 9 floors of Building 12 & Room 704's blown-out 7F window!
      _camGoalPos.set(px + 3.2, GROUND_Y + 1.35, pz - 4.8);
      _camGoalLook.set(-0.2, 0.8, -8.4);
    } else if (state.gazeType === 'tower16') {
      // Looking UP at the towering 16-story Soviet emblem block!
      _camGoalPos.set(px + 2.4, GROUND_Y + 1.45, pz + 4.2);
      _camGoalLook.set(-15.5, 16.0, -158.0);
    }
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 3.2));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 3.2));
    camera.lookAt(_curLook);
    if (charModel) charModel.visible = true;
    return;
  }

  const mode = CAM_MODES[state.camModeIdx];
  if (charModel) charModel.visible = (mode !== 'FIRST PERSON');

  if (mode === 'PS2 FIXED') {
    let fc = FIXED_CAMS.ROOM_MAIN;
    if (state.zone === 'ROOM_704') {
      if (pz < -6.35) fc = FIXED_CAMS.ROOM_PARAPET;
      else if (pz > -2.35) fc = FIXED_CAMS.ROOM_DOOR;
      else if (px < -1.1 && pz > -4.6) fc = FIXED_CAMS.ROOM_PUDDLE;
      else fc = FIXED_CAMS.ROOM_MAIN;
    } else if (state.zone === 'CORRIDOR_7F') {
      fc = px < 0.0 ? FIXED_CAMS.CORR_WEST : FIXED_CAMS.CORR_EAST;
    } else if (state.zone === 'LOBBY_1F') {
      fc = FIXED_CAMS.LOBBY_1F;
    } else {
      fc = pz > -32.0 ? FIXED_CAMS.EXT_FACADE : FIXED_CAMS.EXT_BOULEVARD;
    }
    camera.fov = fc.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(fc.pos);
    _curLook.set(
      THREE.MathUtils.lerp(fc.look.x, px, 0.28),
      THREE.MathUtils.lerp(fc.look.y, py + 1.25, 0.25),
      THREE.MathUtils.lerp(fc.look.z, pz, 0.25)
    );
    camera.lookAt(_curLook);
  } else if (mode === 'FOLLOW') {
    const baseFov = state.zone === 'EXTERIOR' ? 56 : 52;
    camera.fov = baseFov + state.runFovBoost;
    camera.updateProjectionMatrix();
    const dist = (state.zone === 'EXTERIOR' ? Math.max(state.camDist, 3.1) : Math.min(state.camDist, 3.4)) + state.runBlend * 0.35;
    const ox = Math.sin(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * dist;
    const oy = Math.sin(state.camOrbitPitch) * dist;
    const oz = Math.cos(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * dist;

    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.045 * state.runBlend;
    _camGoalPos.set(px + ox, py + 1.32 + oy + runBobY, pz + oz);
    clampCameraForZone(_camGoalPos, px, py, pz, state.zone);

    // When pitching camera low outdoors (negative pitch), tilt look target UP so player sees Building 12's 7F window clearly!
    const skyTilt = state.zone === 'EXTERIOR' ? Math.max(0, -state.camOrbitPitch) * 14.0 : 0.0;
    const lookFwdX = -Math.sin(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 4.5 : 0.9);
    const lookFwdZ = -Math.cos(state.camOrbitYaw) * (state.zone === 'EXTERIOR' ? 4.5 : 0.9);
    _camGoalLook.set(px + lookFwdX, py + 1.28 + skyTilt, pz + lookFwdZ);

    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 9));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 11));
    camera.lookAt(_curLook);
  } else if (mode === 'SHOULDER') {
    camera.fov = 48 + state.runFovBoost;
    camera.updateProjectionMatrix();
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    const rightX = Math.cos(state.yaw);
    const rightZ = -Math.sin(state.yaw);
    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.05 * state.runBlend;
    _camGoalPos.set(px - fwdX * (1.45 + state.runBlend * 0.25) + rightX * 0.42, py + 1.48 + runBobY, pz - fwdZ * (1.45 + state.runBlend * 0.25) + rightZ * 0.42);
    clampCameraForZone(_camGoalPos, px, py, pz, state.zone);
    _camGoalLook.set(px + fwdX * 6.0, py + 1.34 - state.camOrbitPitch * 3.0, pz + fwdZ * 6.0);
    camera.position.lerp(_camGoalPos, 1 - Math.exp(-dt * 9));
    _curLook.lerp(_camGoalLook, 1 - Math.exp(-dt * 10));
    camera.lookAt(_curLook);
  } else if (mode === 'FIRST PERSON') {
    camera.fov = 62 + state.runFovBoost;
    camera.updateProjectionMatrix();
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    const runBobY = Math.abs(Math.sin(state.walkPhase)) * 0.065 * state.runBlend;
    camera.position.set(px, py + 1.56 + runBobY, pz);
    camera.lookAt(px + fwdX * 8.0, py + 1.56 - state.camOrbitPitch * 5.2, pz + fwdZ * 8.0);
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
  let moveNorm = 0;
  let isSprinting = false;
  if (state.started && !state.menuOpen && state.mode === 'play' && !state.dialogueOpen) {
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

    if (isMoving) {
      const analogMag = Math.min(1.0, rawMag);
      inX /= rawMag;
      inZ /= rawMag;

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

      // Brisk default movement speed -> fast sprint (3.1/5.6 indoors, 4.6/9.2 outdoors!)
      const walkSpeed = state.zone === 'EXTERIOR' ? 4.60 : 3.10;
      const runSpeed  = state.zone === 'EXTERIOR' ? 9.20 : 5.60;
      const speed = THREE.MathUtils.lerp(walkSpeed, runSpeed, state.runBlend) * analogMag;
      const ox = playerRoot.position.x;
      const oz = playerRoot.position.z;
      const nx = ox + moveDir.x * speed * dt;
      const nz = oz + moveDir.z * speed * dt;

      // Axis-sliding collision against Room 704 / 7F Corridor / 1F Lobby / Exterior Building 12 walls!
      if (isWalkable(nx, nz, state.floor)) {
        playerRoot.position.x = nx;
        playerRoot.position.z = nz;
      } else if (isWalkable(nx, oz, state.floor)) {
        playerRoot.position.x = nx;
      } else if (isWalkable(ox, nz, state.floor)) {
        playerRoot.position.z = nz;
      }

      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - state.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.yaw += diff * Math.min(1, dt * (11 + state.runBlend * 4));
      playerRoot.rotation.y = state.yaw;
      moveNorm = analogMag;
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

    // Update live zone & HUD title
    const newZone = getCurrentZone(playerRoot.position.x, playerRoot.position.z, state.floor);
    if (newZone !== state.zone) {
      state.zone = newZone;
    }
    if (hudLocText) {
      const locStr = getZoneDisplayName(state.zone);
      if (hudLocText.textContent !== locStr) hudLocText.textContent = locStr;
    }

    // Nearest interactive hotspot or stairwell portal on current floor
    let best = null;
    let bestD = Infinity;
    for (const hs of HOTSPOTS) {
      if (hs.floor !== state.floor) continue;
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
      if (btnTouchAct) {
        btnTouchAct.textContent = best.isPortal ? '階段移動' : '調べる';
        btnTouchAct.classList.remove('hidden');
      }
    } else {
      interactPrompt.classList.add('hidden');
      if (btnTouchAct) btnTouchAct.classList.add('hidden');
    }
  } else {
    state.runBlend = THREE.MathUtils.lerp(state.runBlend, 0.0, 1 - Math.exp(-dt * 8));
    state.runFovBoost = THREE.MathUtils.lerp(state.runFovBoost, 0.0, 1 - Math.exp(-dt * 6));
    interactPrompt.classList.add('hidden');
    if (btnTouchAct) btnTouchAct.classList.add('hidden');
  }

  if (state.started && (state.mode === 'play' || state.mode === 'gaze')) {
    updateProceduralPose(dt, moveNorm, state.runBlend);
  }

  // Eerie PS2 hallway tungsten bulb flicker & dynamic outdoor daylight lighting boost
  const flicker = 0.90 + 0.10 * Math.sin(elapsed * 23.0) * Math.sin(elapsed * 7.3);
  const hardDrop = Math.sin(elapsed * 2.1) > 0.965 ? 0.55 : 1.0;
  corrLightW.intensity = 7.5 * flicker;
  corrLightE.intensity = 8.0 * flicker * hardDrop;
  lobbyLight.intensity = 8.5 * (0.95 + 0.05 * Math.sin(elapsed * 14.0));

  const flashHemiBoost = state.flashlightOn ? 0.24 : 0.0;
  const targetHemi = (state.zone === 'EXTERIOR' ? 1.32 : (state.zone === 'CORRIDOR_7F' ? 0.78 : 0.95)) + flashHemiBoost;
  hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, targetHemi, Math.min(1, dt * 4));

  // Keep directional shadow frustum centered near player outdoors!
  if (state.zone === 'EXTERIOR') {
    dirKey.position.set(playerRoot.position.x + 10, GROUND_Y + 26, playerRoot.position.z - 16);
    dirKey.target.position.set(playerRoot.position.x, GROUND_Y, playerRoot.position.z);
  } else if (state.floor === '7F') {
    dirKey.position.set(1.5, 12.0, -24.0);
    dirKey.target.position.set(-0.2, 0.0, -3.5);
  }

  // Update high-power flashlight beam & wide wall-bounce fill (relative to current floor Y!)
  const py = playerRoot.position.y;
  if (state.flashlightOn) {
    flashlight.intensity = 85.0 + Math.sin(elapsed * 25.0) * 1.4;
    flashFill.intensity = 18.0;
    const fx = Math.sin(state.yaw);
    const fz = Math.cos(state.yaw);
    flashlight.position.set(playerRoot.position.x + fx * 0.26, py + 1.38, playerRoot.position.z + fz * 0.26);
    flashTarget.position.set(playerRoot.position.x + fx * 10.0, py + 1.24 - state.camOrbitPitch * 2.4, playerRoot.position.z + fz * 10.0);
    flashFill.position.set(playerRoot.position.x + fx * 1.45, py + 1.55, playerRoot.position.z + fz * 1.45);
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
