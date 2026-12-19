import * as THREE from 'three';

// ============================================================================
// PRIPYAT LINE 8 TRAM #127 (5.0km TRANSIT) + MONUMENTAL 80m DRUZHBA SANATORIUM V2
// ============================================================================
export const GROUND_Y   = -18.90;
export const TRAM_X     = 320.0;
export const ST1_Z      = -63.4;   // Station 1: プリピャチ団地前
export const ST2_Z      = -900.0;  // Station 2: 円盤療養所前 (5.0 km away!)
export const SAN_CX     = 830.0;   // Monumental 80m Druzhba Sanatorium (~555m winding uphill road -> ~70s dash!)
export const SAN_CZ     = -900.0;
export const SAN_HILL_H = 18.0;    // Gentle snowy hill plateau elevation (+18.0m above Station 2)
export const SAN_BASE_Y = GROUND_Y + SAN_HILL_H; // -0.90m

export const ROUTE_KM   = 5.0;
export const RIDE_DURATION_SEC = 75.0;  // 1m15s scenic tram ride (1-2 min target!)
export const EMPTY_CYCLE_SEC   = 18.0;
export const STATION_DWELL_SEC = 14.0;

export const SAN_FLOOR_Y = {
  '1F': SAN_BASE_Y +  0.45, //  -0.45 (1F Grand Cavernous Lobby)
  '2F': SAN_BASE_Y + 22.80, // +21.90 (2F Lower Tier 1: 20 serrated rooms)
  '3F': SAN_BASE_Y + 26.40, // +25.50 (3F Lower Tier 2: 20 serrated rooms)
  '4F': SAN_BASE_Y + 31.60, // +30.70 (4F Upper Wider Tier 1: 20 serrated rooms)
  '5F': SAN_BASE_Y + 35.20, // +34.30 (5F Upper Wider Tier 2: 20 serrated rooms)
  'RF': SAN_BASE_Y + 39.20, // +38.30 (RF Snowy Rooftop, crown +42.6m, antenna +48.5m)
};
export const SAN_FLOOR_ORDER = ['1F', '2F', '3F', '4F', '5F', 'RF'];
export const SAN_FLOOR_LABELS = {
  '1F': '1F 大ロビー',
  '2F': '2F 下層客室 (201-220)',
  '3F': '3F 下層客室 (301-320)',
  '4F': '4F 上層客室 (401-420)',
  '5F': '5F 上層客室 (501-520)',
  'RF': 'RF 雪の屋上展望',
};

export const ELEV_LEFT_ANG  = (126.0 * Math.PI) / 180.0;
export const ELEV_RIGHT_ANG = (234.0 * Math.PI) / 180.0;
export const ELEV_EXT_R     = 15.8;

export function isSanatoriumZone(z) {
  return typeof z === 'string' && (z === 'SAN_EXT' || z.startsWith('SAN_'));
}

export function isTramZone(z) {
  return z === 'TRAM_CABIN';
}

function smoothstep01(e0, e1, v) {
  const t = THREE.MathUtils.clamp((v - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// 1:1 synced with build_sanatorium_v2.py winding uphill S-curve snow road (~555m long!)
export function getSanatoriumRoadZ(x) {
  const t = THREE.MathUtils.clamp((x - 330.0) / (804.0 - 330.0), 0, 1);
  return ST2_Z + 52.0 * Math.sin(2.0 * Math.PI * t) * Math.sin(Math.PI * t);
}

// 1:1 synced with build_sanatorium_v2.py analytical hillside snow heightfield!
export function getSanatoriumHillOffset(x, z) {
  if (x <= 355.0) return 0.0;
  const dx = x - SAN_CX;
  const dz = z - SAN_CZ;
  const distP = Math.hypot(dx, dz);
  if (distP <= 28.0) return SAN_HILL_H;
  const rx = dx < 0 ? 340.0 : 210.0;
  const rz = 230.0;
  const dn = Math.hypot(dx / rx, dz / rz);
  const baseBell = Math.exp(-Math.pow(Math.max(0.0, dn - 0.085), 2) * 2.15);
  const stMask = smoothstep01(355.0, 425.0, x);
  const undul = (1.35 * Math.sin(x * 0.024 + 0.4) * Math.cos(z * 0.022 - 0.5)
               + 0.65 * Math.sin((x + z) * 0.038)) * smoothstep01(28.0, 68.0, distP) * stMask;
  let h = SAN_HILL_H * baseBell * stMask + undul * (0.45 + 0.55 * baseBell);
  const platBlend = 1.0 - smoothstep01(28.0, 44.0, distP);
  h = h * (1.0 - platBlend) + SAN_HILL_H * platBlend;
  if (x >= 330.0 && x <= 804.0) {
    const rd = Math.abs(z - getSanatoriumRoadZ(x));
    const rm = 1.0 - smoothstep01(3.8, 12.0, rd);
    if (rm > 0.001) {
      const tR = smoothstep01(360.0, 792.0, x);
      const roadH = SAN_HILL_H * tR;
      h = h * (1.0 - rm) + roadH * rm;
    }
  }
  return Math.max(0.0, h);
}

export function getSanatoriumExteriorY(x, z) {
  // Station 2 raised snow-dusted platform (X: 321.55..327.6, Z: -907.5..-892.5) with smooth 1.1m ramp onto hillside road!
  if (x >= 321.55 && x <= 327.60 && z >= ST2_Z - 7.5 && z <= ST2_Z + 7.5) {
    const edgeT = Math.min(
      THREE.MathUtils.clamp((x - 321.55) / 0.45, 0, 1),
      THREE.MathUtils.clamp((327.60 - x) / 1.15, 0, 1)
    );
    return GROUND_Y + 0.28 * edgeT;
  }
  // Smooth grand staircase ramp into Sanatorium 1F Lobby (X: SAN_CX-25.8 .. SAN_CX-15.5, |Z-SAN_CZ| <= 4.35)
  if (x >= SAN_CX - 25.8 && x <= SAN_CX - 15.5 && Math.abs(z - SAN_CZ) <= 4.35) {
    const t = THREE.MathUtils.clamp((x - (SAN_CX - 25.8)) / 2.6, 0, 1);
    return THREE.MathUtils.lerp(SAN_BASE_Y, SAN_FLOOR_Y['1F'], t);
  }
  return GROUND_Y + getSanatoriumHillOffset(x, z);
}

function normAngle0To2Pi(a) {
  let r = a % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r;
}

function shortestAngDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ============================================================================
// POLAR-COORDINATE WATERTIGHT SOLVER FOR MONUMENTAL 80m DRUZHBA SANATORIUM V2
// Supports: Station 2, 555m Winding Uphill Road & Open Hillside, Stone Terraces,
// Empty Cavernous 1F Lobby, 3 Working Elevators (Central + Left/Right Panoramic),
// 4 Circular Floors (2F/3F/4F/5F) x 20 Rooms = 80 Enterable Rooms + Balconies + RF!
// ============================================================================
export function solveSanatoriumPosition(x, z, curY, elevs) {
  const dx = x - SAN_CX;
  const dz = z - SAN_CZ;
  const r  = Math.hypot(dx, dz);
  const ang = normAngle0To2Pi(Math.atan2(dz, dx));

  // 0) Inside any of the 3 Working Elevators (Central Core, Left Panoramic Tower, Right Panoramic Tower)
  if (elevs) {
    for (const key of ['central', 'left', 'right']) {
      const ev = elevs[key];
      if (!ev) continue;
      const ex = x - ev.cx;
      const ez = z - ev.cz;
      const inCab = Math.abs(ex) <= 1.18 && Math.abs(ez) <= 1.18;
      if (inCab && Math.abs(curY - ev.y) <= 1.55) {
        const zName = key === 'central' ? 'SAN_ELEV_CENTRAL' : (key === 'left' ? 'SAN_ELEV_LEFT' : 'SAN_ELEV_RIGHT');
        return {
          ok: true,
          y: ev.y,
          floor: `SAN_${ev.currentFloor}`,
          zone: zName,
          floorNum: SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1,
          elevKey: key,
        };
      }
      // Doorway threshold connecting elevator cab to active floor landing (ONLY when stationary & doors open!)
      if (!ev.moving && ev.doorOpen > 0.55 && Math.abs(curY - ev.y) <= 0.95) {
        const targetZone = ev.currentFloor === '1F' ? 'SAN_1F' : (ev.currentFloor === 'RF' ? 'SAN_RF' : `SAN_${ev.currentFloor}_CORR`);
        const fNum = SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1;
        if (key === 'central' && x >= ev.cx - 7.75 && x <= ev.cx - 1.0 && Math.abs(ez) <= 0.85) {
          return { ok: true, y: ev.y, floor: `SAN_${ev.currentFloor}`, zone: targetZone, floorNum: fNum };
        }
        if (key === 'left' && Math.abs(ex) <= 0.92 && z >= ev.cz - 2.65 && z <= ev.cz - 1.0) {
          return { ok: true, y: ev.y, floor: `SAN_${ev.currentFloor}`, zone: targetZone, floorNum: fNum };
        }
        if (key === 'right' && Math.abs(ex) <= 0.92 && z >= ev.cz + 1.0 && z <= ev.cz + 2.65) {
          return { ok: true, y: ev.y, floor: `SAN_${ev.currentFloor}`, zone: targetZone, floorNum: fNum };
        }
      }
    }
  }

  // 1) RF SNOWY CIRCULAR ROOFTOP (Y = +38.30, full 360° deck R ∈ [7.55 .. 38.25], parapet prevents falling!)
  if (Math.abs(curY - SAN_FLOOR_Y['RF']) <= 1.0 && r <= 38.40) {
    if (r >= 7.55 && r <= 38.25) {
      // Avoid Left & Right rooftop elevator headhouse boxes (except open doorways handled above!)
      const elX = SAN_CX + Math.cos(ELEV_LEFT_ANG) * ELEV_EXT_R;
      const elZ = SAN_CZ + Math.sin(ELEV_LEFT_ANG) * ELEV_EXT_R;
      const erX = SAN_CX + Math.cos(ELEV_RIGHT_ANG) * ELEV_EXT_R;
      const erZ = SAN_CZ + Math.sin(ELEV_RIGHT_ANG) * ELEV_EXT_R;
      const inLeftHead  = Math.abs(x - elX) <= 2.35 && Math.abs(z - elZ) <= 2.35;
      const inRightHead = Math.abs(x - erX) <= 2.35 && Math.abs(z - erZ) <= 2.35;
      if (!inLeftHead && !inRightHead) {
        return { ok: true, y: SAN_FLOOR_Y['RF'], floor: 'SAN_RF', zone: 'SAN_RF', floorNum: 6 };
      }
    }
    return { ok: false };
  }

  // 2) 4 CIRCULAR GUEST FLOORS (2F/3F LOWER TIER + 4F/5F UPPER WIDER TIER — 20 SERRATED ROOMS EACH = 80 ROOMS!)
  const discSpecs = [
    { key: '2F', y: SAN_FLOOR_Y['2F'], fNum: 2, rCorrIn: 18.8, rCorrOut: 22.8, rRoomOut: 31.8, rBalcOut: 35.4 },
    { key: '3F', y: SAN_FLOOR_Y['3F'], fNum: 3, rCorrIn: 18.8, rCorrOut: 22.8, rRoomOut: 31.8, rBalcOut: 35.4 },
    { key: '4F', y: SAN_FLOOR_Y['4F'], fNum: 4, rCorrIn: 21.6, rCorrOut: 25.6, rRoomOut: 36.0, rBalcOut: 40.0 },
    { key: '5F', y: SAN_FLOOR_Y['5F'], fNum: 5, rCorrIn: 21.6, rCorrOut: 25.6, rRoomOut: 36.0, rBalcOut: 40.0 },
  ];
  for (const d of discSpecs) {
    if (Math.abs(curY - d.y) > 0.95) continue;
    // A) West Bridge connecting Central Core Elevator (X=SAN_CX-7.35) to Circular Corridor
    if (x >= SAN_CX - d.rCorrIn - 0.6 && x <= SAN_CX - 7.1 && Math.abs(dz) <= 1.48) {
      return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_CORR`, floorNum: d.fNum };
    }
    // B) Left & Right External Panoramic Elevator Tower Radial Bridges into Circular Corridor!
    for (const tang of [ELEV_LEFT_ANG, ELEV_RIGHT_ANG]) {
      const caT = Math.cos(tang), saT = Math.sin(tang);
      const txT = -saT, tzT = caT;
      const projR = dx * caT + dz * saT;
      const projT = dx * txT + dz * tzT;
      // Connecting landing around external tower doorway to corridor inner ring
      if (projR >= ELEV_EXT_R - 2.6 && projR <= d.rCorrIn + 0.8 && Math.abs(projT) <= 2.4) {
        return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_CORR`, floorNum: d.fNum };
      }
    }
    // C) Full 360° Circular Corridor Ring
    if (r >= d.rCorrIn + 0.28 && r <= d.rCorrOut - 0.26) {
      return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_CORR`, floorNum: d.fNum };
    }
    // D) 20 Individual Radial Sawtooth Guest Rooms + Private Balconies (every 18° around 360°!)
    if (r > d.rCorrOut - 0.30 && r <= d.rBalcOut - 0.34) {
      const N_BAYS = 20;
      const stepA = (Math.PI * 2) / N_BAYS;
      const bayIdx = ((Math.round(ang / stepA) % N_BAYS) + N_BAYS) % N_BAYS;
      const bayAng = bayIdx * stepA;
      const dAng = shortestAngDiff(ang, bayAng);
      const tangOff = dAng * r;
      const roomNum = d.fNum * 100 + (bayIdx + 1); // 201..220 .. 501..520!

      if (r <= d.rCorrOut + 0.34) {
        if (Math.abs(tangOff) <= 0.68) {
          return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_R${roomNum}`, floorNum: d.fNum, roomNum };
        }
        return { ok: false };
      }
      if (r <= d.rRoomOut - 0.26) {
        if (Math.abs(dAng) <= 0.122) {
          return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_R${roomNum}`, floorNum: d.fNum, roomNum };
        }
        return { ok: false };
      }
      // Open balcony doorway on positive-tangent side of the center concrete mullion!
      if (r <= d.rRoomOut + 0.32) {
        if (tangOff >= 0.08 && tangOff <= 3.65) {
          return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_BALC`, floorNum: d.fNum, roomNum };
        }
        return { ok: false };
      }
      // Projecting Sawtooth Balcony (guarded strictly by railing collider at r <= rBalcOut - 0.34 -> ZERO falling!)
      if (Math.abs(dAng) <= 0.115) {
        return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_BALC`, floorNum: d.fNum, roomNum };
      }
    }
    return { ok: false };
  }

  // 3) 1F GRAND CAVERNOUS LOBBY (ZERO reception/mailboxes/notice/evac obstacles!) + GRAND WEST ENTRANCE + HILLSIDE EXTERIOR!
  const extY = getSanatoriumExteriorY(x, z);
  if (Math.abs(curY - SAN_FLOOR_Y['1F']) <= 1.25 || Math.abs(curY - extY) <= 1.85) {
    // Grand West Entrance Staircase & Open Threshold (X: SAN_CX-25.8 .. SAN_CX-15.8, |Z-SAN_CZ| <= 4.15)
    if (x >= SAN_CX - 25.8 && x <= SAN_CX - 15.8 && Math.abs(dz) <= 4.15) {
      const inLobbySide = x > SAN_CX - 17.5;
      return { ok: true, y: extY, floor: inLobbySide ? 'SAN_1F' : 'SAN_EXT', zone: inLobbySide ? 'SAN_1F' : 'SAN_EXT', floorNum: 1 };
    }
    // Cavernous Circular 1F Lobby Hall (R ∈ [7.55 .. 16.75], completely open & clear to all 3 elevator bays!)
    if (r >= 7.55 && r <= 16.75 && Math.abs(curY - SAN_FLOOR_Y['1F']) <= 1.25) {
      const elX = SAN_CX + Math.cos(ELEV_LEFT_ANG) * ELEV_EXT_R;
      const elZ = SAN_CZ + Math.sin(ELEV_LEFT_ANG) * ELEV_EXT_R;
      const erX = SAN_CX + Math.cos(ELEV_RIGHT_ANG) * ELEV_EXT_R;
      const erZ = SAN_CZ + Math.sin(ELEV_RIGHT_ANG) * ELEV_EXT_R;
      // Keep solid steel tower columns outside cab doors cleanly solid
      const hitLeftShaft  = Math.abs(x - elX) <= 2.15 && z >= elZ - 1.35 && z <= elZ + 2.15;
      const hitRightShaft = Math.abs(x - erX) <= 2.15 && z >= erZ - 2.15 && z <= erZ + 1.35;
      if (!hitLeftShaft && !hitRightShaft) {
        return { ok: true, y: SAN_FLOOR_Y['1F'], floor: 'SAN_1F', zone: 'SAN_1F', floorNum: 1 };
      }
      return { ok: false };
    }
    // Wide Open-World Hillside & 555m Winding Road & Station 2 (X ∈ [240..1080], Z ∈ [-1180..-620]!)
    if (x >= 240.0 && x <= 1080.0 && z >= ST2_Z - 280.0 && z <= ST2_Z + 280.0) {
      if (r < 18.15) return { ok: false };
      // Stone retaining walls (open cleanly at West approach!)
      const inWestApproach = x < SAN_CX - 15.0 && Math.abs(dz) < 8.5;
      if (!inWestApproach && ((r >= 24.1 && r <= 26.5) || (r >= 33.1 && r <= 35.5))) return { ok: false };
      // Station 2 shelter walls
      const inSt2Back  = (x >= 326.35 && x <= 327.05 && z >= ST2_Z - 3.55 && z <= ST2_Z + 3.55);
      const inSt2SideN = (x >= 324.45 && x <= 326.95 && z >= ST2_Z + 3.05 && z <= ST2_Z + 3.55);
      const inSt2SideS = (x >= 324.45 && x <= 326.95 && z >= ST2_Z - 3.55 && z <= ST2_Z - 3.05);
      if (inSt2Back || inSt2SideN || inSt2SideS) return { ok: false };
      return { ok: true, y: extY, floor: 'SAN_EXT', zone: 'SAN_EXT', floorNum: 1 };
    }
  }

  return { ok: false };
}

// ============================================================================
// CREATE TRAM #127 + 5KM SCENIC STREAMING CORRIDOR + 3 WORKING SANATORIUM ELEVATORS
// ============================================================================
export function createTramAndSanatoriumSystem({ scene, loader, audio }) {
  const elX = SAN_CX + Math.cos(ELEV_LEFT_ANG)  * ELEV_EXT_R;
  const elZ = SAN_CZ + Math.sin(ELEV_LEFT_ANG)  * ELEV_EXT_R;
  const erX = SAN_CX + Math.cos(ELEV_RIGHT_ANG) * ELEV_EXT_R;
  const erZ = SAN_CZ + Math.sin(ELEV_RIGHT_ANG) * ELEV_EXT_R;

  const makeElevState = (key, name, cx, cz, doorSide) => ({
    key, name, cx, cz, doorSide,
    y: SAN_FLOOR_Y['1F'],
    targetY: SAN_FLOOR_Y['1F'],
    currentFloor: '1F',
    targetFloor: '1F',
    moving: false,
    doorOpen: 1.0,
    doorTarget: 1.0,
    waitBeforeMove: 0,
    cabObj: null,
    doorL: null,
    doorR: null,
  });

  const elevators = {
    central: makeElevState('central', '中央柱・エレベーター',     SAN_CX, SAN_CZ, 'W'),
    left:    makeElevState('left',    '北西・外部展望エレベーター', elX,    elZ,    'S'),
    right:   makeElevState('right',   '南西・外部展望エレベーター', erX,    erZ,    'N'),
  };

  function commandElevator(elevKey, targetFloorKey) {
    const ev = elevators[elevKey];
    if (!ev || SAN_FLOOR_Y[targetFloorKey] === undefined) return false;
    if (ev.targetFloor === targetFloorKey && (ev.moving || ev.currentFloor === targetFloorKey)) {
      if (!ev.moving && ev.doorTarget < 0.5) {
        ev.doorTarget = 1.0;
        audio.playElevatorDoor(true);
      }
      return true;
    }
    ev.targetFloor = targetFloorKey;
    ev.targetY = SAN_FLOOR_Y[targetFloorKey];
    if (Math.abs(ev.y - ev.targetY) < 0.05) {
      ev.moving = false;
      ev.currentFloor = targetFloorKey;
      ev.doorTarget = 1.0;
      audio.playElevatorChime();
      audio.playElevatorDoor(true);
      return true;
    }
    ev.doorTarget = 0.0;
    ev.waitBeforeMove = 0.65;
    ev.moving = true;
    audio.playElevatorDoor(false);
    return true;
  }

  function updateElevators(dt, elapsed, playerRoot, state) {
    let anyPlayerElevMoving = false;
    for (const key of ['central', 'left', 'right']) {
      const ev = elevators[key];
      ev.doorOpen = THREE.MathUtils.lerp(ev.doorOpen, ev.doorTarget, Math.min(1, dt * 6.0));
      if (ev.doorL && ev.doorR) {
        const slide = ev.doorOpen * 0.68;
        if (ev.doorSide === 'W') {
          ev.doorL.position.z = -slide;
          ev.doorR.position.z =  slide;
        } else {
          ev.doorL.position.x = -slide;
          ev.doorR.position.x =  slide;
        }
      }
      if (ev.moving) {
        if (ev.waitBeforeMove > 0) {
          ev.waitBeforeMove = Math.max(0, ev.waitBeforeMove - dt);
        } else {
          const speed = 4.6; // Smooth ~5s climb up 22m shaft, ~1.0s between guest floors!
          const diff = ev.targetY - ev.y;
          const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
          ev.y += step;

          let bestF = ev.currentFloor, bestD = Infinity;
          for (const fk of SAN_FLOOR_ORDER) {
            const dd = Math.abs(SAN_FLOOR_Y[fk] - ev.y);
            if (dd < bestD) { bestD = dd; bestF = fk; }
          }
          ev.currentFloor = bestF;

          const zName = key === 'central' ? 'SAN_ELEV_CENTRAL' : (key === 'left' ? 'SAN_ELEV_LEFT' : 'SAN_ELEV_RIGHT');
          const playerInThis = state.zone === zName;
          if (playerInThis) {
            anyPlayerElevMoving = true;
            playerRoot.position.y = ev.y + Math.sin(elapsed * 26.0) * 0.006;
            state.floor = `SAN_${ev.currentFloor}`;
            state.floorNum = SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1;
          }

          if (Math.abs(ev.targetY - ev.y) < 0.02) {
            ev.y = ev.targetY;
            ev.currentFloor = ev.targetFloor;
            ev.moving = false;
            ev.doorTarget = 1.0;
            if (playerInThis) {
              playerRoot.position.y = ev.y;
              state.floor = `SAN_${ev.currentFloor}`;
              state.floorNum = SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1;
            }
            audio.playElevatorChime();
            audio.playElevatorDoor(true);
          }
        }
      }
      if (ev.cabObj) {
        const vib = ev.moving && ev.waitBeforeMove <= 0 ? Math.sin(elapsed * 26.0) * 0.006 : 0;
        ev.cabObj.position.y = ev.y + vib;
      }
    }
    audio.updateElevatorAudio(anyPlayerElevMoving);
  }

  // --- DYNAMIC RIDEABLE TRAM #127 + 5KM SCENIC STREAMING WINTER CORRIDOR ---
  const tramGroup = new THREE.Group();
  tramGroup.position.set(TRAM_X, GROUND_Y, ST1_Z);
  scene.add(tramGroup);

  // NOTE: Tram cabin lighting is supplied by game.js's unified 3-light pool -> ZERO extra fragment-shader lights!
  const tramCabLight = null;

  let tramDoorFront = null;
  let tramDoorRear  = null;
  let tramLoaded    = false;

  const tram = {
    phase: 'DWELL_ST1',
    timer: 0.0,
    z: ST1_Z,
    speed: 0.0,
    speedNorm: 0.0,
    doorOpen: 1.0,
    doorTarget: 1.0,
    progressKm: 0.0,
    direction: -1,
    playerOnboard: false,
    awaitingExit: false,
    localX: 0.0,
    localZ: 0.0,
    yieldStop: false,
    swayRoll: 0.0,
    swayBounce: 0.0,
    signalAspect: 'RED',
  };

  const scenicGroup = new THREE.Group();
  scenicGroup.visible = false;
  scene.add(scenicGroup);

  const scenicSnowMat = new THREE.MeshStandardMaterial({ color: 0xa6aeb0, roughness: 0.94, metalness: 0.0 });
  const scenicRoadMat = new THREE.MeshStandardMaterial({ color: 0x565a5c, roughness: 0.84, metalness: 0.05 });
  const scenicRailMat = new THREE.MeshStandardMaterial({ color: 0x383a3c, roughness: 0.45, metalness: 0.65 });
  const scenicBarkMat = new THREE.MeshStandardMaterial({ color: 0x3b3833, roughness: 0.94, metalness: 0.0 });
  const scenicBldgMat = new THREE.MeshStandardMaterial({ color: 0x707470, roughness: 0.94, metalness: 0.0 });
  const scenicPoleMat = new THREE.MeshStandardMaterial({ color: 0x5a5d5b, roughness: 0.92, metalness: 0.1 });

  const scGround = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), scenicSnowMat);
  scGround.rotation.x = -Math.PI * 0.5;
  scGround.position.set(TRAM_X, GROUND_Y - 0.02, 0);
  scenicGroup.add(scGround);

  const scTrackBed = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 360), scenicRoadMat);
  scTrackBed.rotation.x = -Math.PI * 0.5;
  scTrackBed.position.set(TRAM_X, GROUND_Y + 0.01, 0);
  scenicGroup.add(scTrackBed);

  for (const rx of [-0.76, 0.76]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 360), scenicRailMat);
    rail.position.set(TRAM_X + rx, GROUND_Y + 0.04, 0);
    scenicGroup.add(rail);
  }
  const scWire = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 360), scenicRailMat);
  scWire.position.set(TRAM_X, GROUND_Y + 5.95, 0);
  scenicGroup.add(scWire);

  const SCENIC_SPAN = 264.0;
  const scLoopItems = [];
  const poleGeo = new THREE.BoxGeometry(0.24, 7.2, 0.24);
  const crossGeo = new THREE.BoxGeometry(8.6, 0.09, 0.09);
  const treeTrunkGeo = new THREE.CylinderGeometry(0.09, 0.20, 6.2, 5);
  const treeBranchGeo = new THREE.CylinderGeometry(0.03, 0.08, 2.6, 4);
  const bldgGeo = new THREE.BoxGeometry(36.0, 17.5, 13.0);

  for (let i = 0; i < 11; i++) {
    const zOff = (i - 5) * 24.0;
    const grp = new THREE.Group();
    grp.userData.baseZ = zOff;
    const pL = new THREE.Mesh(poleGeo, scenicPoleMat); pL.position.set(TRAM_X - 3.6, GROUND_Y + 3.6, 0); grp.add(pL);
    const pR = new THREE.Mesh(poleGeo, scenicPoleMat); pR.position.set(TRAM_X + 4.8, GROUND_Y + 3.6, 0); grp.add(pR);
    const cr = new THREE.Mesh(crossGeo, scenicRailMat); cr.position.set(TRAM_X + 0.6, GROUND_Y + 6.45, 0); grp.add(cr);
    for (const [tx, ts] of [[-12.5 - (i % 3) * 4.5, 0.95], [14.0 + ((i + 1) % 3) * 5.0, 1.1], [-28.0 - (i % 4) * 6.0, 1.25], [32.0 + (i % 3) * 6.5, 1.15]]) {
      const tr = new THREE.Group();
      const tk = new THREE.Mesh(treeTrunkGeo, scenicBarkMat); tk.position.y = 3.1; tr.add(tk);
      for (const [by, bzRot, byRot] of [[3.8, 0.55, 0.4], [4.4, -0.52, 2.3], [4.9, 0.48, 4.1]]) {
        const br = new THREE.Mesh(treeBranchGeo, scenicBarkMat);
        br.position.y = by; br.rotation.set(0, byRot, bzRot); tr.add(br);
      }
      tr.position.set(TRAM_X + tx, GROUND_Y, ((i * 7) % 11) - 5.5);
      tr.scale.setScalar(ts);
      grp.add(tr);
    }
    if (i % 2 === 0) {
      const side = (i % 4 === 0) ? -1 : 1;
      const bk = new THREE.Mesh(bldgGeo, scenicBldgMat);
      bk.position.set(TRAM_X + side * (58.0 + (i % 3) * 14.0), GROUND_Y + 8.7, 0);
      grp.add(bk);
    }
    scenicGroup.add(grp);
    scLoopItems.push(grp);
  }
  let scenicScroll = 0.0;

  let sanatoriumState = 'idle';
  let sanatoriumRoot = null;
  let signalMatGlow = null;
  const sanRoomInteriors = { '2F': null, '3F': null, '4F': null, '5F': null };
  let sanTreeInstanced = null;
  let sanTreeData = [];
  let lastSanCulledFloor = '';

  function bindSceneSignals(worldRoot) {
    worldRoot.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m && m.name === 'Mat_Signal_Glow') signalMatGlow = m;
      }
    });
  }

  function loadDynamicTram() {
    if (tramLoaded) return;
    loader.load('./assets/tram127_dynamic.glb?v=20261219e', (gltf) => {
      const root = gltf.scene;
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.receiveShadow = true;
        obj.castShadow = false;
        if (obj.name === 'Tram127_Door_Front') tramDoorFront = obj;
        if (obj.name === 'Tram127_Door_Rear')  tramDoorRear  = obj;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          if (m.map) {
            m.map.minFilter = THREE.LinearMipmapLinearFilter;
            m.map.magFilter = THREE.LinearFilter;
            m.map.needsUpdate = true;
          }
          if (m.name === 'Mat_Tram_FrostedGlass') {
            m.transparent = true; m.opacity = 0.34; m.depthWrite = false; m.side = THREE.DoubleSide;
          }
          if (m.name === 'Mat_Tram_RearWinGlow' || m.name === 'Mat_Tram_Sign088' || m.name === 'Mat_Tram_Num127') {
            m.side = THREE.FrontSide;
          }
        }
      });
      tramGroup.add(root);
      tramLoaded = true;
    }, undefined, (err) => console.warn('tram127_dynamic.glb load warning:', err));
  }

  function ensureSanatoriumLoaded() {
    if (sanatoriumState !== 'idle') return;
    sanatoriumState = 'loading';
    loader.load('./assets/sanatorium_zone.glb?v=20261219e', (gltf) => {
      sanatoriumRoot = gltf.scene;
      const bareTreeNodes = [];
      sanatoriumRoot.traverse((obj) => {
        if (obj.name === 'Sanatorium_ElevCab_Central')        elevators.central.cabObj = obj;
        if (obj.name === 'Sanatorium_ElevCab_Central_Door_L') elevators.central.doorL  = obj;
        if (obj.name === 'Sanatorium_ElevCab_Central_Door_R') elevators.central.doorR  = obj;
        if (obj.name === 'Sanatorium_ElevCab_Left')           elevators.left.cabObj    = obj;
        if (obj.name === 'Sanatorium_ElevCab_Left_Door_L')    elevators.left.doorL     = obj;
        if (obj.name === 'Sanatorium_ElevCab_Left_Door_R')    elevators.left.doorR     = obj;
        if (obj.name === 'Sanatorium_ElevCab_Right')          elevators.right.cabObj   = obj;
        if (obj.name === 'Sanatorium_ElevCab_Right_Door_L')   elevators.right.doorL    = obj;
        if (obj.name === 'Sanatorium_ElevCab_Right_Door_R')   elevators.right.doorR    = obj;
        if (obj.name === 'Sanatorium_RoomInteriors_2F')       sanRoomInteriors['2F']   = obj;
        if (obj.name === 'Sanatorium_RoomInteriors_3F')       sanRoomInteriors['3F']   = obj;
        if (obj.name === 'Sanatorium_RoomInteriors_4F')       sanRoomInteriors['4F']   = obj;
        if (obj.name === 'Sanatorium_RoomInteriors_5F')       sanRoomInteriors['5F']   = obj;
        if (obj.isMesh && obj.name.startsWith('Sanatorium_BareTree_')) {
          bareTreeNodes.push(obj);
          return;
        }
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
          if (m.name === 'Mat_SanV2_FrostedGlass') {
            m.transparent = true; m.opacity = 0.34; m.depthWrite = false;
          }
          if (m.name === 'Mat_SanV2_WinYellow') {
            m.transparent = true; m.opacity = 0.66; m.depthWrite = false;
          }
          if (m.name === 'Mat_Station2_Sign' || m.name === 'Mat_Station_Timetable' || m.name === 'Mat_SanV2_Plaque') {
            m.side = THREE.FrontSide;
          }
        }
      });

      // GPU-instance all 185 Sanatorium bare winter trees into ONE single InstancedMesh (185 draw calls -> 1!)
      if (bareTreeNodes.length > 0) {
        sanatoriumRoot.updateMatrixWorld(true);
        const srcGeo = bareTreeNodes[0].geometry;
        const srcMat = bareTreeNodes[0].material;
        const inst = new THREE.InstancedMesh(srcGeo, srcMat, bareTreeNodes.length);
        inst.name = 'Sanatorium_BareTrees_Instanced';
        inst.castShadow = false;
        inst.receiveShadow = true;
        inst.frustumCulled = false;
        sanTreeData = [];
        for (let i = 0; i < bareTreeNodes.length; i++) {
          const nd = bareTreeNodes[i];
          inst.setMatrixAt(i, nd.matrixWorld);
          sanTreeData.push({ x: nd.position.x, z: nd.position.z });
          nd.visible = false;
          if (nd.parent) nd.parent.remove(nd);
        }
        inst.instanceMatrix.needsUpdate = true;
        sanatoriumRoot.add(inst);
        sanTreeInstanced = inst;
      }

      // Cull unentered guest-room interiors by default until player enters that floor!
      for (const fl of ['2F', '3F', '4F', '5F']) {
        if (sanRoomInteriors[fl]) sanRoomInteriors[fl].visible = false;
      }

      for (const k of ['central', 'left', 'right']) {
        if (elevators[k].cabObj) elevators[k].cabObj.position.y = elevators[k].y;
      }
      scene.add(sanatoriumRoot);
      // Local lighting inside Sanatorium lobby/entrance is handled by game.js's unified 3-light pool (0 shader recompile!)
      sanatoriumState = 'loaded';
    }, undefined, (err) => {
      console.warn('sanatorium_zone.glb load warning:', err);
      sanatoriumState = 'idle';
    });
  }

  function updateSanatoriumCulling(playerZone, playerFloor, playerZ) {
    if (!sanatoriumRoot) return;
    const inSanArea = isSanatoriumZone(playerZone) || (tram.playerOnboard && (tram.phase === 'TRANSIT_TO_ST2' || tram.phase === 'DWELL_ST2' || tram.phase === 'BOARDED_ST2' || tram.phase === 'BELL_ST2')) || playerZ < -380.0;
    sanatoriumRoot.visible = inSanArea;
    if (!inSanArea) return;
    const activeFl = typeof playerFloor === 'string' && playerFloor.startsWith('SAN_') ? playerFloor.slice(4) : '';
    if (activeFl !== lastSanCulledFloor) {
      lastSanCulledFloor = activeFl;
      for (const fl of ['2F', '3F', '4F', '5F']) {
        if (sanRoomInteriors[fl]) {
          sanRoomInteriors[fl].visible = (activeFl === fl);
        }
      }
    }
  }

  function dockTramAtNearestStation(playerZone, playerZ) {
    const atSt2 = isSanatoriumZone(playerZone) || (Number.isFinite(playerZ) && playerZ < -420.0);
    tram.playerOnboard = false;
    tram.awaitingExit = false;
    tram.speed = 0.0;
    tram.speedNorm = 0.0;
    tram.timer = 0.0;
    tram.doorOpen = 1.0;
    tram.doorTarget = 1.0;
    tram.signalAspect = 'RED';
    tram.phase = atSt2 ? 'DWELL_ST2' : 'DWELL_ST1';
    tram.z = atSt2 ? ST2_Z : ST1_Z;
    tram.progressKm = atSt2 ? ROUTE_KM : 0.0;
    tram.direction = atSt2 ? 1 : -1;
    scenicGroup.visible = false;
    tramGroup.position.set(TRAM_X, GROUND_Y, tram.z);
    tramGroup.rotation.z = 0.0;
    if (tramDoorFront) tramDoorFront.position.z = -1.32;
    if (tramDoorRear)  tramDoorRear.position.z  =  1.32;
    if (atSt2) ensureSanatoriumLoaded();
  }

  function getTramActionPrompt(playerRoot) {
    if (tram.playerOnboard) {
      if ((tram.phase === 'DWELL_ST1' || tram.phase === 'DWELL_ST2' || tram.phase === 'BOARDED_ST1' || tram.phase === 'BOARDED_ST2') && tram.doorOpen > 0.55) {
        const atSt1 = tram.phase === 'DWELL_ST1' || tram.phase === 'BOARDED_ST1';
        const stName = atSt1 ? 'プリピャチ団地前ホーム' : '円盤療養所前ホーム';
        return { action: 'exit_tram', label: `降りる（${stName}へ）` };
      }
      return null;
    }
    if ((tram.phase === 'DWELL_ST1' || tram.phase === 'DWELL_ST2') && tram.doorOpen > 0.55) {
      const px = playerRoot.position.x, pz = playerRoot.position.z;
      if (px >= TRAM_X + 0.9 && px <= TRAM_X + 6.2 && Math.abs(pz - tram.z) < 6.8) {
        const dest = tram.phase === 'DWELL_ST1' ? '円盤療養所前 5.0km' : 'プリピャチ団地前 5.0km';
        return { action: 'board_tram', label: `路面電車127号車に乗る（→ ${dest}）` };
      }
    }
    return null;
  }

  function boardTram(playerRoot, state) {
    if (tram.playerOnboard) return false;
    if (tram.phase !== 'DWELL_ST1' && tram.phase !== 'DWELL_ST2') return false;
    ensureSanatoriumLoaded();
    tram.playerOnboard = true;
    tram.awaitingExit = false;
    tram.localX = 0.0;
    tram.localZ = THREE.MathUtils.clamp(playerRoot.position.z - tram.z, -3.6, 3.6);
    // Start short player boarding delay (~2.4s) before ringing bell & departing!
    tram.phase = tram.phase === 'DWELL_ST1' ? 'BOARDED_ST1' : 'BOARDED_ST2';
    tram.direction = tram.phase === 'BOARDED_ST1' ? -1 : 1;
    tram.timer = 0.0;
    state.zone = 'TRAM_CABIN';
    state.floor = 'TRAM';
    state.floorNum = 1;
    playerRoot.position.set(TRAM_X + tram.localX, GROUND_Y + 0.52, tram.z + tram.localZ);
    audio.playClick(true);
    return true;
  }

  function exitTram(playerRoot, state) {
    if (!tram.playerOnboard) return false;
    if (tram.phase !== 'DWELL_ST1' && tram.phase !== 'DWELL_ST2' && tram.phase !== 'BOARDED_ST1' && tram.phase !== 'BOARDED_ST2') return false;
    tram.playerOnboard = false;
    tram.awaitingExit = false;
    scenicGroup.visible = false;
    const atSt2 = tram.phase === 'DWELL_ST2' || tram.phase === 'BOARDED_ST2';
    // Return tram to stationary waiting state at this station (ready for opposite-direction trip when player boards again!)
    tram.phase = atSt2 ? 'DWELL_ST2' : 'DWELL_ST1';
    tram.direction = atSt2 ? 1 : -1;
    tram.timer = 0.0;
    tram.doorTarget = 1.0;
    const exitZ = (atSt2 ? ST2_Z : ST1_Z) + 4.5;
    playerRoot.position.set(TRAM_X + 2.8, GROUND_Y + 0.28, exitZ);
    state.zone = atSt2 ? 'SAN_EXT' : 'EXTERIOR';
    state.floor = atSt2 ? 'SAN_EXT' : '1F';
    state.floorNum = 1;
    audio.playClick(true);
    return true;
  }

  function updateTram(dt, elapsed, playerRoot) {
    const px = playerRoot.position.x, pz = playerRoot.position.z;
    const distToPlayer = tram.playerOnboard ? 0.0 : Math.hypot(px - TRAM_X, pz - tram.z);

    // Performance gate: pause distant tram animation & audio when stationary and far away (> 140m)!
    if (!tram.playerOnboard && (tram.phase === 'DWELL_ST1' || tram.phase === 'DWELL_ST2') && distToPlayer > 140.0) {
      tramGroup.visible = false;
      audio.updateTramAudio(dt, 0.0, 0.0);
      return;
    }
    tramGroup.visible = true;
    const prox = tram.playerOnboard ? 1.0 : THREE.MathUtils.clamp(1.0 - distToPlayer / 75.0, 0.0, 1.0);

    tram.yieldStop = false;

    if (tram.phase === 'DWELL_ST1' || tram.phase === 'DWELL_ST2') {
      // STRICT WAIT-FOR-PLAYER: Never departs until player boards (and after arriving, waits until player exits)!
      tram.speed = THREE.MathUtils.lerp(tram.speed, 0.0, Math.min(1, dt * 6));
      tram.doorTarget = 1.0;
      tram.signalAspect = 'RED';
      tram.z = tram.phase === 'DWELL_ST1' ? ST1_Z : ST2_Z;
      tram.progressKm = tram.phase === 'DWELL_ST1' ? 0.0 : ROUTE_KM;
      tram.direction = tram.phase === 'DWELL_ST1' ? -1 : 1;
      tram.timer = 0.0;
    } else if (tram.phase === 'BOARDED_ST1' || tram.phase === 'BOARDED_ST2') {
      // Player just boarded -> brief 2.4s settle wait with doors open, then ring bell & close doors!
      tram.speed = 0.0;
      tram.doorTarget = 1.0;
      tram.signalAspect = 'RED';
      tram.z = tram.phase === 'BOARDED_ST1' ? ST1_Z : ST2_Z;
      tram.progressKm = tram.phase === 'BOARDED_ST1' ? 0.0 : ROUTE_KM;
      if (!tram.playerOnboard) {
        tram.phase = tram.phase === 'BOARDED_ST1' ? 'DWELL_ST1' : 'DWELL_ST2';
        tram.timer = 0.0;
      } else {
        tram.timer += dt;
        if (tram.timer >= 2.4) {
          tram.phase = tram.phase === 'BOARDED_ST1' ? 'BELL_ST1' : 'BELL_ST2';
          tram.timer = 0.0;
          tram.doorTarget = 0.0;
          tram.signalAspect = 'AMBER';
          audio.playTramBell(1.0);
          audio.playTramDoor(false, 1.0);
        }
      }
    } else if (tram.phase === 'BELL_ST1' || tram.phase === 'BELL_ST2') {
      tram.speed = 0.0;
      tram.doorTarget = 0.0;
      tram.signalAspect = 'AMBER';
      tram.timer += dt;
      if (tram.timer >= 2.2) {
        const toSt2 = tram.phase === 'BELL_ST1';
        tram.phase = toSt2 ? 'TRANSIT_TO_ST2' : 'TRANSIT_TO_ST1';
        tram.direction = toSt2 ? -1 : 1;
        tram.timer = 0.0;
        tram.signalAspect = 'GREEN';
      }
    } else if (tram.phase === 'TRANSIT_TO_ST2' || tram.phase === 'TRANSIT_TO_ST1') {
      tram.doorTarget = 0.0;
      tram.signalAspect = 'GREEN';
      const toSt2 = tram.phase === 'TRANSIT_TO_ST2';
      const dur = RIDE_DURATION_SEC;
      tram.timer += dt;
      const u = THREE.MathUtils.clamp(tram.timer / dur, 0.0, 1.0);
      const easeU = u * u * (3.0 - 2.0 * u);
      const velProfile = Math.sin(u * Math.PI);
      tram.speed = THREE.MathUtils.lerp(tram.speed, velProfile * 18.0, Math.min(1, dt * 4.5));
      tram.progressKm = toSt2 ? easeU * ROUTE_KM : (1.0 - easeU) * ROUTE_KM;

      const SCENIC_Z = -480.0;
      if (u < 0.12) {
        const tLoc = u / 0.12;
        tram.z = (toSt2 ? ST1_Z : ST2_Z) + tram.direction * (tLoc * tLoc * 105.0);
        scenicGroup.visible = false;
      } else if (u > 0.88) {
        const tLoc = (1.0 - u) / 0.12;
        tram.z = (toSt2 ? ST2_Z : ST1_Z) - tram.direction * (tLoc * tLoc * 105.0);
        scenicGroup.visible = false;
      } else {
        tram.z = SCENIC_Z;
        scenicGroup.visible = true;
        scenicGroup.position.set(0, 0, SCENIC_Z);
        scenicScroll += tram.direction * tram.speed * dt;
        for (let i = 0; i < scLoopItems.length; i++) {
          const it = scLoopItems[i];
          let relZ = (it.userData.baseZ - scenicScroll) % SCENIC_SPAN;
          if (relZ > SCENIC_SPAN * 0.5)  relZ -= SCENIC_SPAN;
          if (relZ < -SCENIC_SPAN * 0.5) relZ += SCENIC_SPAN;
          it.position.z = relZ;
        }
      }

      if (u >= 1.0) {
        tram.phase = toSt2 ? 'DWELL_ST2' : 'DWELL_ST1';
        tram.z = toSt2 ? ST2_Z : ST1_Z;
        tram.progressKm = toSt2 ? ROUTE_KM : 0.0;
        tram.direction = toSt2 ? 1 : -1;
        tram.awaitingExit = tram.playerOnboard;
        tram.timer = 0.0;
        tram.speed = 0.0;
        tram.doorTarget = 1.0;
        tram.signalAspect = 'RED';
        scenicGroup.visible = false;
        audio.playTramDoor(true, 1.0);
      }
    }

    tram.doorOpen = THREE.MathUtils.lerp(tram.doorOpen, tram.doorTarget, Math.min(1, dt * 5.2));
    if (tramDoorFront) tramDoorFront.position.z = -tram.doorOpen * 1.32;
    if (tramDoorRear)  tramDoorRear.position.z  =  tram.doorOpen * 1.32;

    tram.speedNorm = THREE.MathUtils.clamp(tram.speed / 18.0, 0.0, 1.0);
    tram.swayRoll   = Math.sin(elapsed * 3.8) * 0.014 * tram.speedNorm;
    tram.swayBounce = Math.sin(elapsed * 7.6) * 0.014 * tram.speedNorm;

    tramGroup.position.set(TRAM_X, GROUND_Y + tram.swayBounce, tram.z);
    tramGroup.rotation.z = tram.swayRoll;

    if (tram.playerOnboard) {
      playerRoot.position.set(TRAM_X + tram.localX, GROUND_Y + 0.52 + tram.swayBounce, tram.z + tram.localZ);
    }

    if (signalMatGlow && signalMatGlow.emissive) {
      if (tram.signalAspect === 'GREEN')      signalMatGlow.emissive.setRGB(0.25, 0.95, 0.40);
      else if (tram.signalAspect === 'AMBER') signalMatGlow.emissive.setRGB(0.95, 0.72, 0.18);
      else                                    signalMatGlow.emissive.setRGB(0.92, 0.18, 0.14);
    }
    audio.updateTramAudio(dt, tram.speedNorm, prox);
  }

  function movePlayerInTram(dx, dz) {
    tram.localX = THREE.MathUtils.clamp(tram.localX + dx, -0.58, 0.58);
    tram.localZ = THREE.MathUtils.clamp(tram.localZ + dz, -4.25, 4.45);
  }

  function getElevatorActionPrompt(playerRoot, state) {
    if (!isSanatoriumZone(state.zone)) return null;
    if (state.zone.startsWith('SAN_ELEV_')) return null;
    const px = playerRoot.position.x, pz = playerRoot.position.z;
    const curFl = state.floor.replace('SAN_', '');
    if (SAN_FLOOR_Y[curFl] === undefined) return null;

    for (const key of ['central', 'left', 'right']) {
      const ev = elevators[key];
      const callX = key === 'central' ? (ev.cx - 7.55) : ev.cx;
      const callZ = key === 'central' ? ev.cz : (key === 'left' ? ev.cz - 2.35 : ev.cz + 2.35);
      if (Math.hypot(px - callX, pz - callZ) < 2.8) {
        if (ev.currentFloor !== curFl || ev.moving || ev.doorOpen < 0.65) {
          return { action: 'call_elev', elevKey: key, targetFloor: curFl, label: `${ev.name}を呼ぶ（現在 ${ev.currentFloor}）` };
        }
      }
    }
    return null;
  }

  return {
    elevators,
    tram,
    tramGroup,
    scenicGroup,
    loadDynamicTram,
    ensureSanatoriumLoaded,
    updateSanatoriumCulling,
    dockTramAtNearestStation,
    bindSceneSignals,
    commandElevator,
    updateElevators,
    updateTram,
    movePlayerInTram,
    boardTram,
    exitTram,
    getTramActionPrompt,
    getElevatorActionPrompt,
    isSanatoriumLoaded: () => sanatoriumState === 'loaded',
    isTramLoaded: () => tramLoaded,
  };
}
