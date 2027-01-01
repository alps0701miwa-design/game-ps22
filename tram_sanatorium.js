import * as THREE from 'three';
import { FAC_ST_Z, isFactory3Zone } from './factory3.js';

// ============================================================================
// PRIPYAT LINE 8 TRAM #127 (3 STOPS: 0.0km PRIPYAT — 2.5km FACTORY NO.3 — 5.0km SANATORIUM)
// + MONUMENTAL 116m DRUZHBA SANATORIUM V4
// ============================================================================
export const GROUND_Y   = -18.90;
export const TRAM_X     = 320.0;
export const ST1_Z      = -63.4;     // Stop 0 (0.0 km): プリピャチ団地前
export const STF_Z      = FAC_ST_Z;  // Stop 1 (2.5 km): 第3工場前 (-1650.0)
export const ST2_Z      = -900.0;    // Stop 2 (5.0 km): 円盤療養所前 (-900.0)
export const SCENIC_Z   = -2650.0;   // Isolated transit scenic corridor (zero overlap with ST1 / ST2 / STF!)
export const SAN_CX     = 1090.0;    // Monumental 116m x 72m Druzhba Sanatorium (~779m winding uphill road -> ~95s dash!)
export const SAN_CZ     = -900.0;
export const SAN_HILL_H = 26.0;      // Gentle snowy hill plateau elevation (+26.0m above Station 2)
export const SAN_BASE_Y = GROUND_Y + SAN_HILL_H; // +7.10m

export const ROUTE_KM          = 5.0;
export const LEG_KM            = 2.5;
export const RIDE_DURATION_SEC = 56.0;  // ~1 min scenic compressed ride per 2.5km leg!
export const EMPTY_CYCLE_SEC   = 18.0;
export const STATION_DWELL_SEC = 14.0;

export const TRAM_STOPS = [
  { idx: 0, id: 'ST1', name: 'プリピャチ団地前', km: 0.0, z: ST1_Z, zone: 'EXTERIOR', floor: '1F' },
  { idx: 1, id: 'STF', name: '第3工場前',       km: 2.5, z: STF_Z, zone: 'FAC_EXT',  floor: 'FAC_EXT' },
  { idx: 2, id: 'ST2', name: '円盤療養所前',     km: 5.0, z: ST2_Z, zone: 'SAN_EXT',  floor: 'SAN_EXT' },
];

export const SAN_FLOOR_Y = {
  '1F': SAN_BASE_Y +  0.55, //  +7.65 (1F Grand Cavernous Empty Lobby, ceiling +11m)
  '2F': SAN_BASE_Y + 33.00, // +40.10 (2F Lower Tier 1: 24 serrated rooms, dia 100m)
  '3F': SAN_BASE_Y + 37.60, // +44.70 (3F Lower Tier 2: 24 serrated rooms)
  '4F': SAN_BASE_Y + 44.60, // +51.70 (4F Upper Wider Tier 1: 24 serrated rooms, dia 116m)
  '5F': SAN_BASE_Y + 49.20, // +56.30 (5F Upper Wider Tier 2: 24 serrated rooms)
  'RF': SAN_BASE_Y + 54.20, // +61.30 (RF Snowy Rooftop, crown +58.6m, twin antennas +72.0m!)
};
export const SAN_FLOOR_ORDER = ['1F', '2F', '3F', '4F', '5F', 'RF'];
export const SAN_FLOOR_LABELS = {
  '1F': '1F 大ロビー',
  '2F': '2F 下層客室 (201-224)',
  '3F': '3F 下層客室 (301-324)',
  '4F': '4F 上層客室 (401-424)',
  '5F': '5F 上層客室 (501-524)',
  'RF': 'RF 雪の屋上展望',
};

export const SAN_CORE_R  = 12.0;
export const SAN_LOBBY_R = 25.0;
export const SAN_N_BAYS  = 24;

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

// 1:1 synced with build_sanatorium_v4_monumental.py winding uphill S-curve snow road (~779m long -> ~1m35s dash!)
export function getSanatoriumRoadZ(x) {
  const t = THREE.MathUtils.clamp((x - 330.0) / (1054.0 - 330.0), 0, 1);
  const sinPiT = Math.sin(Math.PI * t);
  return ST2_Z + 76.0 * Math.sin(2.0 * Math.PI * t) * sinPiT + 18.0 * Math.sin(3.0 * Math.PI * t) * sinPiT;
}

// 1:1 synced with build_sanatorium_v4_monumental.py analytical hillside snow heightfield!
export function getSanatoriumHillOffset(x, z) {
  if (x <= 355.0) return 0.0;
  const dx = x - SAN_CX;
  const dz = z - SAN_CZ;
  const distP = Math.hypot(dx, dz);
  if (distP <= 38.0) return SAN_HILL_H;
  const rx = dx < 0 ? 520.0 : 280.0;
  const rz = 310.0;
  const dn = Math.hypot(dx / rx, dz / rz);
  const baseBell = Math.exp(-Math.pow(Math.max(0.0, dn - 0.085), 2) * 2.05);
  const stMask = smoothstep01(355.0, 440.0, x);
  const undul = (1.75 * Math.sin(x * 0.018 + 0.4) * Math.cos(z * 0.017 - 0.5)
               + 0.85 * Math.sin((x + z) * 0.029)) * smoothstep01(38.0, 88.0, distP) * stMask;
  let h = SAN_HILL_H * baseBell * stMask + undul * (0.45 + 0.55 * baseBell);
  const platBlend = 1.0 - smoothstep01(38.0, 58.0, distP);
  h = h * (1.0 - platBlend) + SAN_HILL_H * platBlend;
  if (x >= 330.0 && x <= 1056.0) {
    const rd = Math.abs(z - getSanatoriumRoadZ(x));
    const rm = 1.0 - smoothstep01(4.2, 14.0, rd);
    if (rm > 0.001) {
      const tR = smoothstep01(360.0, 1038.0, x);
      const roadH = SAN_HILL_H * tR;
      h = h * (1.0 - rm) + roadH * rm;
    }
  }
  return Math.max(0.0, h);
}

export function getSanatoriumExteriorY(x, z) {
  // Station 2 raised snow-dusted platform (exact visual snow top = GROUND_Y + 0.31 = -18.59 across X: 321.55..327.60!)
  if (x >= 321.55 && x <= 327.60 && z >= ST2_Z - 7.5 && z <= ST2_Z + 7.5) {
    const edgeT = Math.min(
      THREE.MathUtils.clamp((x - 321.55) / 0.16, 0, 1),
      THREE.MathUtils.clamp((327.60 - x) / 0.85, 0, 1)
    );
    return GROUND_Y + 0.31 * edgeT;
  }
  // Smooth grand staircase ramp into Sanatorium 1F Lobby (X: SAN_CX-36.4 .. SAN_CX-23.5, |Z-SAN_CZ| <= 6.0)
  if (x >= SAN_CX - 36.4 && x <= SAN_CX - 23.5 && Math.abs(z - SAN_CZ) <= 6.0) {
    const t = THREE.MathUtils.clamp((x - (SAN_CX - 36.4)) / 2.6, 0, 1);
    return THREE.MathUtils.lerp(SAN_BASE_Y, SAN_FLOOR_Y['1F'], t);
  }
  // Slight +0.18m road deck elevation matching Sanatorium_HillRoad so player feet stay flush on the road!
  let baseY = GROUND_Y + getSanatoriumHillOffset(x, z);
  if (x >= 327.0 && x <= 1054.5) {
    const rd = Math.abs(z - getSanatoriumRoadZ(x));
    if (rd <= 5.2) {
      baseY += 0.22 * (1.0 - smoothstep01(3.6, 5.2, rd));
    }
  }
  return baseY;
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
// POLAR-COORDINATE WATERTIGHT SOLVER FOR MONUMENTAL 116m DRUZHBA SANATORIUM V4
// - ONLY 1 Central Working Elevator (ZERO NW/SW external shafts!)
// - 4 Watertight Circular Floors (2F/3F/4F/5F) x 24 Rooms = 96 Enterable Rooms + Balconies + RF!
// - Exact Furniture Height Matching (bed / desk / chair -> zero floating feet!)
// ============================================================================
// 1F Lobby Architectural Layout (1:1 synced with rebuild_sanatorium_1f_lobby.py!)
const LOBBY_1F_N_COLS = 10;
const LOBBY_1F_COL_STEP = (Math.PI * 2.0) / LOBBY_1F_N_COLS;
const LOBBY_1F_COL_ANGLES = Array.from({ length: LOBBY_1F_N_COLS }, (_, k) => Math.PI + (k + 0.5) * LOBBY_1F_COL_STEP);
const LOBBY_1F_COL_RADII = [14.20, 20.80];
const LOBBY_1F_BENCH_SPECS = [
  [Math.PI + 0.36, 22.85],
  [Math.PI - 0.36, 22.85],
  [Math.PI + 0.94, 22.85],
  [Math.PI - 0.94, 22.85],
];

function hitsSanatorium1FProp(x, z) {
  const dx = x - SAN_CX;
  const dz = z - SAN_CZ;
  // 20 structural concrete columns (2-tier plinth half-size 0.78m + 0.32m player pad = 1.10m)
  for (let ri = 0; ri < LOBBY_1F_COL_RADII.length; ri++) {
    const cr = LOBBY_1F_COL_RADII[ri];
    for (let k = 0; k < LOBBY_1F_N_COLS; k++) {
      const ang = LOBBY_1F_COL_ANGLES[k];
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const lx = dx - ca * cr;
      const lz = dz - sa * cr;
      const projR = Math.abs(lx * ca + lz * sa);
      const projT = Math.abs(-lx * sa + lz * ca);
      if (projR <= 1.06 && projT <= 1.06) return true;
    }
  }
  // 4 grounded waiting benches along perimeter walls (seat half-width 1.28m, depth 0.28m + player pad)
  for (let bi = 0; bi < LOBBY_1F_BENCH_SPECS.length; bi++) {
    const [bAng, bR] = LOBBY_1F_BENCH_SPECS[bi];
    const ca = Math.cos(bAng), sa = Math.sin(bAng);
    const lx = dx - ca * bR;
    const lz = dz - sa * bR;
    const projR = Math.abs(lx * ca + lz * sa);
    const projT = Math.abs(-lx * sa + lz * ca);
    if (projR <= 0.56 && projT <= 1.56) return true;
  }
  return false;
}

// RF Rooftop Architectural Layout (1:1 synced with rebuild_sanatorium_rf_rooftop.py!)
export const SAN_RF_TERRACE_R = 33.50;
const RF_INNER_HUTS = [
  // [ang, radius, size_radial, size_tangent]
  [Math.PI - 0.36, 25.0, 5.2, 4.6], // Foreground RIGHT (SW) mechanical hut + duct
  [Math.PI + 0.56, 30.8, 4.2, 3.8], // Foreground LEFT (NW) louvered hut + duct
];

function hitsSanatoriumRFProp(x, z) {
  const dx = x - SAN_CX;
  const dz = z - SAN_CZ;
  for (let i = 0; i < RF_INNER_HUTS.length; i++) {
    const [hAng, hR, szR, szT] = RF_INNER_HUTS[i];
    const ca = Math.cos(hAng), sa = Math.sin(hAng);
    const lx = dx - ca * hR;
    const lz = dz - sa * hR;
    const projR = Math.abs(lx * ca + lz * sa);
    const projT = Math.abs(-lx * sa + lz * ca);
    // Include concrete plinth + side duct elbow clearance (+0.65m radial, +1.05m tangential)
    if (projR <= szR * 0.5 + 0.62 && projT <= szT * 0.5 + 1.05) return true;
  }
  return false;
}

export function solveSanatoriumPosition(x, z, curY, elevs) {
  const dx = x - SAN_CX;
  const dz = z - SAN_CZ;
  const r  = Math.hypot(dx, dz);
  const ang = normAngle0To2Pi(Math.atan2(dz, dx));

  // 0) SINGLE WORKING CENTRAL ELEVATOR CAB + DOORWAY THRESHOLD (X: cx±1.62, Z: cz±1.62, West door at X=cx-1.9)
  if (elevs && elevs.central) {
    const ev = elevs.central;
    const ex = x - ev.cx;
    const ez = z - ev.cz;
    const inCab = Math.abs(ex) <= 1.56 && Math.abs(ez) <= 1.56;
    if (inCab && Math.abs(curY - ev.y) <= 1.75) {
      return {
        ok: true,
        y: ev.y,
        floor: `SAN_${ev.currentFloor}`,
        zone: 'SAN_ELEV_CENTRAL',
        floorNum: SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1,
        elevKey: 'central',
      };
    }
    // West vestibule & doorway threshold connecting central elevator cab to active floor (instant smooth exit on arrival!)
    if (!ev.moving && (ev.doorOpen > 0.32 || ev.doorTarget > 0.5) && Math.abs(curY - ev.y) <= 1.25) {
      if (x >= ev.cx - SAN_CORE_R - 0.5 && x <= ev.cx - 1.38 && Math.abs(ez) <= (x > ev.cx - 3.60 ? 1.22 : (x < ev.cx - SAN_CORE_R + 0.65 ? 1.12 : 1.72))) {
        // Check 1F & RF outer landing doors when walking across x = ev.cx - 12.0!
        if (ev.currentFloor === '1F' && x >= ev.cx - SAN_CORE_R - 0.35 && x <= ev.cx - SAN_CORE_R + 0.55) {
          if ((ev.lobby1fDoorOpen ?? 1.0) < 0.35 && (ev.lobby1fDoorTarget ?? 0) < 0.5) return { ok: false };
        }
        if (ev.currentFloor === 'RF' && x >= ev.cx - SAN_CORE_R - 0.35 && x <= ev.cx - SAN_CORE_R + 0.55) {
          if ((ev.rfDoorOpen ?? 1.0) < 0.35 && (ev.rfDoorTarget ?? 0) < 0.5) return { ok: false };
        }
        const targetZone = ev.currentFloor === '1F' ? 'SAN_1F' : (ev.currentFloor === 'RF' ? 'SAN_RF' : `SAN_${ev.currentFloor}_CORR`);
        const fNum = SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1;
        return { ok: true, y: ev.y, floor: `SAN_${ev.currentFloor}`, zone: targetZone, floorNum: fNum };
      }
    }
    // Always allow walking inside the West vestibule up to the closed elevator door (keeping clear of the inner circular shaft drum at r=3.1m!)
    if (x >= ev.cx - SAN_CORE_R + 0.55 && x <= ev.cx - 2.65 && Math.abs(ez) <= (x > ev.cx - 3.60 ? 1.15 : 1.72)) {
      for (const fk of SAN_FLOOR_ORDER) {
        const fy = SAN_FLOOR_Y[fk];
        if (Math.abs(curY - fy) <= 1.15) {
          const targetZone = fk === '1F' ? 'SAN_1F' : (fk === 'RF' ? 'SAN_RF' : `SAN_${fk}_CORR`);
          return { ok: true, y: fy, floor: `SAN_${fk}`, zone: targetZone, floorNum: SAN_FLOOR_ORDER.indexOf(fk) + 1 };
        }
      }
    }
  }

  // 1) RF SNOWY CIRCULAR ROOFTOP (Y = +61.30, walkable deck R ∈ [12.45 .. 32.70] enclosed by continuous 360° curb & metal railing!)
  if (Math.abs(curY - SAN_FLOOR_Y['RF']) <= 1.15 && r <= 56.30) {
    if (r >= SAN_CORE_R + 0.45 && r <= SAN_RF_TERRACE_R - 0.80) {
      if (hitsSanatoriumRFProp(x, z)) return { ok: false };
      return { ok: true, y: SAN_FLOOR_Y['RF'], floor: 'SAN_RF', zone: 'SAN_RF', floorNum: 6 };
    }
    return { ok: false };
  }

  // 2) 4 WATERTIGHT CIRCULAR GUEST FLOORS (2F/3F LOWER TIER + 4F/5F UPPER WIDER TIER — 24 SERRATED ROOMS EACH = 96 ROOMS!)
  const discSpecs = [
    { key: '2F', y: SAN_FLOOR_Y['2F'], fNum: 2, rCorrIn: 26.0, rCorrOut: 31.5, rRoomOut: 44.0, rBalcOut: 50.0 },
    { key: '3F', y: SAN_FLOOR_Y['3F'], fNum: 3, rCorrIn: 26.0, rCorrOut: 31.5, rRoomOut: 44.0, rBalcOut: 50.0 },
    { key: '4F', y: SAN_FLOOR_Y['4F'], fNum: 4, rCorrIn: 30.0, rCorrOut: 35.5, rRoomOut: 51.0, rBalcOut: 58.0 },
    { key: '5F', y: SAN_FLOOR_Y['5F'], fNum: 5, rCorrIn: 30.0, rCorrOut: 35.5, rRoomOut: 51.0, rBalcOut: 58.0 },
  ];
  for (const d of discSpecs) {
    if (Math.abs(curY - d.y) > 1.25) continue;
    // A) Enclosed West Bridge connecting Central Core Elevator Vestibule (X=cx-12.0) to Circular Corridor (X=cx-rCorrIn)
    if (x >= SAN_CX - d.rCorrIn - 0.8 && x <= SAN_CX - SAN_CORE_R + 0.4 && Math.abs(dz) <= 1.78) {
      return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_CORR`, floorNum: d.fNum };
    }
    // B) Full 360° Watertight Circular Corridor Ring (actual inner plaster walls are rIn+0.365 .. rOut-0.325 -> 0.85m clearance keeps player & camera 100% clear!)
    if (r >= d.rCorrIn + 0.85 && r <= d.rCorrOut - 0.85) {
      return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_CORR`, floorNum: d.fNum };
    }
    // C) 24 Individual Radial Sawtooth Guest Rooms + Private Balconies (every 15° around 360°!)
    if (r > d.rCorrOut - 0.85 && r <= d.rBalcOut - 0.42) {
      const stepA = (Math.PI * 2) / SAN_N_BAYS;
      const bayIdx = ((Math.round(ang / stepA) % SAN_N_BAYS) + SAN_N_BAYS) % SAN_N_BAYS;
      const bayAng = bayIdx * stepA;
      const dAng = shortestAngDiff(ang, bayAng);
      const tangOff = dAng * r;
      const roomNum = d.fNum * 100 + (bayIdx + 1); // 201..224 .. 501..524!
      const bayW = 2.0 * d.rRoomOut * Math.tan(stepA * 0.5) * 0.94;

      // Corridor -> Room doorway threshold
      if (r <= d.rCorrOut + 0.36) {
        if (Math.abs(tangOff) <= 0.68) {
          return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_R${roomNum}`, floorNum: d.fNum, roomNum };
        }
        return { ok: false };
      }
      // Inside Guest Room (exact furniture top-surface height matching so feet NEVER float on beds/desks!)
      if (r <= d.rRoomOut - 0.32) {
        if (Math.abs(dAng) <= stepA * 0.44) {
          let floorY = d.y;
          const rmMid = (d.rCorrOut + d.rRoomOut) * 0.52;
          const varIdx = (bayIdx * 5 + d.fNum * 3) % 4;
          // Bed footprint (top surface = d.y + 0.56m -> smoothly stepable, feet flush on mattress!)
          const bedR = rmMid + (varIdx % 2 === 0 ? 0.45 : -0.45);
          const bedT = -bayW * 0.26;
          if (Math.abs(r - bedR) <= 1.12 && Math.abs(tangOff - bedT) <= 0.56) {
            floorY = d.y + 0.56;
          }
          // Desk footprint (upright = 0.78m solid obstacle, tilted = 0.46m stepable!)
          const dkR = rmMid - 0.55;
          const dkT = bayW * 0.28;
          if (Math.abs(r - dkR) <= 0.48 && Math.abs(tangOff - dkT) <= 0.72) {
            if (varIdx === 3) floorY = Math.max(floorY, d.y + 0.46);
            else return { ok: false };
          }
          // Chair footprint (upright = 0.45m, toppled = 0.24m)
          const chR = dkR + 0.92;
          const chT = dkT - 0.22;
          if (Math.abs(r - chR) <= 0.30 && Math.abs(tangOff - chT) <= 0.30) {
            floorY = Math.max(floorY, d.y + (varIdx === 1 || varIdx === 2 ? 0.24 : 0.45));
          }
          return { ok: true, y: floorY, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_R${roomNum}`, floorNum: d.fNum, roomNum };
        }
        return { ok: false };
      }
      // Open balcony doorway on positive-tangent side of the center concrete mullion!
      if (r <= d.rRoomOut + 0.36) {
        if (tangOff >= 0.14 && tangOff <= bayW * 0.42) {
          return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_BALC`, floorNum: d.fNum, roomNum };
        }
        return { ok: false };
      }
      // Projecting Sawtooth Balcony (guarded strictly by vertical-baluster railing collider at r <= rBalcOut - 0.42 -> ZERO falling!)
      if (Math.abs(dAng) <= stepA * 0.42) {
        return { ok: true, y: d.y, floor: `SAN_${d.key}`, zone: `SAN_${d.key}_BALC`, floorNum: d.fNum, roomNum };
      }
    }
    return { ok: false };
  }

  // 3) 1F GRAND CAVERNOUS EMPTY LOBBY (ZERO reception/mailboxes/notice/evac!) + GRAND WEST ENTRANCE + HILLSIDE EXTERIOR!
  const extY = getSanatoriumExteriorY(x, z);
  if (Math.abs(curY - SAN_FLOOR_Y['1F']) <= 1.35 || Math.abs(curY - extY) <= 2.10) {
    // Grand West Entrance Staircase & Wide Threshold (X: SAN_CX-36.4 .. SAN_CX-23.5, |Z-SAN_CZ| <= 5.75)
    if (x >= SAN_CX - 36.4 && x <= SAN_CX - 23.5 && Math.abs(dz) <= 5.75) {
      const inLobbySide = x > SAN_CX - 25.2;
      return { ok: true, y: extY, floor: inLobbySide ? 'SAN_1F' : 'SAN_EXT', zone: inLobbySide ? 'SAN_1F' : 'SAN_EXT', floorNum: 1 };
    }
    // Wide Empty Circular 1F Lobby Hall (R ∈ [12.30 .. 24.10], with solid collision on columns, benches & cylindrical drum wall!)
    if (r >= SAN_CORE_R + 0.36 && r <= SAN_LOBBY_R - 0.90 && Math.abs(curY - SAN_FLOOR_Y['1F']) <= 1.35) {
      if (hitsSanatorium1FProp(x, z)) return { ok: false };
      return { ok: true, y: SAN_FLOOR_Y['1F'], floor: 'SAN_1F', zone: 'SAN_1F', floorNum: 1 };
    }
    // Wide Open-World Hillside, ~779m Winding Road & Station 2 (X ∈ [220..1410], Z ∈ [-1310..-490]!)
    if (x >= 220.0 && x <= 1410.0 && z >= ST2_Z - 410.0 && z <= ST2_Z + 410.0) {
      if (r < SAN_LOBBY_R + 0.85) return { ok: false };
      // Stone retaining walls (open cleanly at West approach!)
      const inWestApproach = x < SAN_CX - 22.0 && Math.abs(dz) < 12.5;
      if (!inWestApproach && ((r >= 32.8 && r <= 36.2) || (r >= 44.8 && r <= 48.2))) return { ok: false };
      // Station 2 shelter walls & grounded wooden bench collider (prevents sinking inside bench!)
      const inSt2Back  = (x >= 326.35 && x <= 327.05 && z >= ST2_Z - 3.55 && z <= ST2_Z + 3.55);
      const inSt2SideN = (x >= 324.45 && x <= 326.95 && z >= ST2_Z + 3.05 && z <= ST2_Z + 3.55);
      const inSt2SideS = (x >= 324.45 && x <= 326.95 && z >= ST2_Z - 3.55 && z <= ST2_Z - 3.05);
      const inSt2Bench = (x >= 325.20 && x <= 326.55 && z >= ST2_Z - 2.80 && z <= ST2_Z + 2.80);
      if (inSt2Back || inSt2SideN || inSt2SideS || inSt2Bench) return { ok: false };
      return { ok: true, y: extY, floor: 'SAN_EXT', zone: 'SAN_EXT', floorNum: 1 };
    }
  }

  return { ok: false };
}

// ============================================================================
// CREATE TRAM #127 + 5KM SCENIC STREAMING CORRIDOR + SINGLE CENTRAL SANATORIUM ELEVATOR
// ============================================================================
export function createTramAndSanatoriumSystem({ scene, loader, audio, onNeedFactory3 = null }) {
  const elevators = {
    central: {
      key: 'central',
      name: '中央エレベーター',
      cx: SAN_CX,
      cz: SAN_CZ,
      doorSide: 'W',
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
      door1fL: null,
      door1fR: null,
      lobby1fDoorOpen: 0.0,
      lobby1fDoorTarget: 0.0,
      lobby1fManualOpen: false,
      doorRfL: null,
      doorRfR: null,
      rfDoorOpen: 0.0,
      rfDoorTarget: 0.0,
      rfManualOpen: false,
      indMesh: null,
      indCanvas: null,
      indCtx: null,
      indTex: null,
      lastIndFloor: '',
    },
  };

  function updateFloorIndicatorTexture(floorKey) {
    const ev = elevators.central;
    if (!ev.indMesh || !ev.indCtx || !ev.indTex) return;
    if (ev.lastIndFloor === floorKey) return;
    ev.lastIndFloor = floorKey;
    const ctx = ev.indCtx;
    const W = ev.indCanvas.width, H = ev.indCanvas.height;
    ctx.fillStyle = '#25211b';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#53493a';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    // Dim backlit aged glass panel (matches muted Soviet lobby aesthetic, no neon glare!)
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, 6, W * 0.5, H * 0.5, W * 0.45);
    grad.addColorStop(0, '#c8b48a');
    grad.addColorStop(1, '#6f624c');
    ctx.fillStyle = grad;
    ctx.fillRect(14, 14, W - 28, H - 28);
    ctx.fillStyle = '#221c14';
    ctx.font = 'bold 74px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = floorKey === 'RF' ? 'R' : String(floorKey).replace('F', '');
    ctx.fillText(glyph, W * 0.5, H * 0.54);
    ev.indTex.needsUpdate = true;
  }

  function commandElevator(elevKey, targetFloorKey) {
    const ev = elevators[elevKey || 'central'] || elevators.central;
    if (!ev || SAN_FLOOR_Y[targetFloorKey] === undefined) return false;
    if (ev.targetFloor === targetFloorKey && (ev.moving || ev.currentFloor === targetFloorKey)) {
      if (!ev.moving && (ev.doorTarget < 0.5 || (targetFloorKey === '1F' && ev.lobby1fDoorTarget < 0.5) || (targetFloorKey === 'RF' && ev.rfDoorTarget < 0.5))) {
        ev.doorTarget = 1.0;
        if (targetFloorKey === '1F') ev.lobby1fManualOpen = true;
        if (targetFloorKey === 'RF') ev.rfManualOpen = true;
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
      if (targetFloorKey === '1F') ev.lobby1fManualOpen = true;
      if (targetFloorKey === 'RF') ev.rfManualOpen = true;
      audio.playElevatorDoor(true);
      return true;
    }
    ev.doorTarget = 0.0;
    ev.lobby1fManualOpen = false;
    ev.rfManualOpen = false;
    ev.waitBeforeMove = 0.65;
    ev.moving = true;
    audio.playElevatorDoor(false);
    return true;
  }

  function updateElevators(dt, elapsed, playerRoot, state) {
    let anyPlayerElevMoving = false;
    const ev = elevators.central;
    ev.doorOpen = THREE.MathUtils.lerp(ev.doorOpen, ev.doorTarget, Math.min(1, dt * 6.0));
    if (ev.doorL && ev.doorR) {
      const slide = ev.doorOpen * 0.84;
      ev.doorL.position.z = -slide;
      ev.doorR.position.z =  slide;
    }

    // 1F Outer Cylindrical Drum Doors:
    // - CLOSED when viewing from 1F lobby (x < cx - 13.7, matching target image!)
    // - SMOOTHLY OPENS when player walks close (x >= cx - 13.35), inside elevator/vestibule, or presses E!
    const px = playerRoot.position.x, pz = playerRoot.position.z;
    const near1fDoor = state.zone === 'SAN_1F' && px >= ev.cx - SAN_CORE_R - 1.55 && Math.abs(pz - ev.cz) <= 2.4;
    const insideDrum = state.zone === 'SAN_ELEV_CENTRAL' || (isSanatoriumZone(state.zone) && ev.currentFloor === '1F' && px >= ev.cx - SAN_CORE_R - 0.15 && Math.abs(pz - ev.cz) <= 2.2);
    if (ev.currentFloor === '1F' && !ev.moving) {
      if (near1fDoor || insideDrum) {
        if (ev.lobby1fDoorTarget < 0.5) {
          ev.lobby1fDoorTarget = 1.0;
          ev.doorTarget = 1.0;
          if (state.zone === 'SAN_1F') audio.playElevatorDoor(true);
        }
      } else if (ev.lobby1fManualOpen && px >= ev.cx - SAN_CORE_R - 3.6 && Math.abs(pz - ev.cz) <= 2.8) {
        ev.lobby1fDoorTarget = 1.0;
      } else {
        if (ev.lobby1fDoorTarget > 0.5) {
          ev.lobby1fDoorTarget = 0.0;
          ev.lobby1fManualOpen = false;
        }
      }
    } else {
      ev.lobby1fDoorTarget = 0.0;
      ev.lobby1fManualOpen = false;
    }
    ev.lobby1fDoorOpen = THREE.MathUtils.lerp(ev.lobby1fDoorOpen, ev.lobby1fDoorTarget, Math.min(1, dt * 5.2));
    if (ev.door1fL && ev.door1fR) {
      const s1f = ev.lobby1fDoorOpen * 1.12;
      ev.door1fL.position.z = ev.cz - s1f;
      ev.door1fR.position.z = ev.cz + s1f;
    }

    // RF Outer Cylindrical Drum Doors (exact same clean behavior: CLOSED from rooftop hero view, smoothly OPENS on approach/E/cab exit!)
    const nearRfDoor = state.zone === 'SAN_RF' && px >= ev.cx - SAN_CORE_R - 1.55 && Math.abs(pz - ev.cz) <= 2.4;
    const insideRfDrum = state.zone === 'SAN_ELEV_CENTRAL' || (state.zone === 'SAN_RF' && ev.currentFloor === 'RF' && px >= ev.cx - SAN_CORE_R - 0.15 && Math.abs(pz - ev.cz) <= 2.2);
    if (ev.currentFloor === 'RF' && !ev.moving) {
      if (nearRfDoor || insideRfDrum) {
        if (ev.rfDoorTarget < 0.5) {
          ev.rfDoorTarget = 1.0;
          ev.doorTarget = 1.0;
          if (state.zone === 'SAN_RF') audio.playElevatorDoor(true);
        }
      } else if (ev.rfManualOpen && px >= ev.cx - SAN_CORE_R - 3.6 && Math.abs(pz - ev.cz) <= 2.8) {
        ev.rfDoorTarget = 1.0;
      } else {
        if (ev.rfDoorTarget > 0.5) {
          ev.rfDoorTarget = 0.0;
          ev.rfManualOpen = false;
        }
      }
    } else {
      ev.rfDoorTarget = 0.0;
      ev.rfManualOpen = false;
    }
    ev.rfDoorOpen = THREE.MathUtils.lerp(ev.rfDoorOpen, ev.rfDoorTarget, Math.min(1, dt * 5.2));
    if (ev.doorRfL && ev.doorRfR) {
      const srf = ev.rfDoorOpen * 1.12;
      ev.doorRfL.position.z = ev.cz - srf;
      ev.doorRfR.position.z = ev.cz + srf;
    }

    updateFloorIndicatorTexture(ev.currentFloor);
    if (ev.moving) {
      if (ev.waitBeforeMove > 0) {
        ev.waitBeforeMove = Math.max(0, ev.waitBeforeMove - dt);
      } else {
        const speed = 6.2; // Smooth ~5.2s climb up 32.5m tall pillar shaft, ~0.8s between guest floors!
        const diff = ev.targetY - ev.y;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
        ev.y += step;

        let bestF = ev.currentFloor, bestD = Infinity;
        for (const fk of SAN_FLOOR_ORDER) {
          const dd = Math.abs(SAN_FLOOR_Y[fk] - ev.y);
          if (dd < bestD) { bestD = dd; bestF = fk; }
        }
        ev.currentFloor = bestF;

        const playerInThis = state.zone === 'SAN_ELEV_CENTRAL';
        if (playerInThis) {
          anyPlayerElevMoving = true;
          // Gentle vertical elevator cab vibration & strict cab containment (ZERO falling out!)
          playerRoot.position.x = THREE.MathUtils.clamp(playerRoot.position.x, ev.cx - 1.52, ev.cx + 1.52);
          playerRoot.position.z = THREE.MathUtils.clamp(playerRoot.position.z, ev.cz - 1.52, ev.cz + 1.52);
          playerRoot.position.y = ev.y + Math.sin(elapsed * 26.0) * 0.007;
          state.floor = `SAN_${ev.currentFloor}`;
          state.floorNum = SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1;
        }

        if (Math.abs(ev.targetY - ev.y) < 0.02) {
          ev.y = ev.targetY;
          ev.currentFloor = ev.targetFloor;
          ev.moving = false;
          ev.doorTarget = 1.0;
          ev.doorOpen = Math.max(ev.doorOpen, 0.65);
          if (playerInThis) {
            playerRoot.position.y = ev.y;
            // Position cleanly at center-west of cab facing STRAIGHT OUT the opening West doorway (1.28m clearance behind for camera!)
            playerRoot.position.x = THREE.MathUtils.clamp(playerRoot.position.x, ev.cx - 0.55, ev.cx - 0.10);
            playerRoot.position.z = THREE.MathUtils.clamp(playerRoot.position.z, ev.cz - 0.45, ev.cz + 0.45);
            state.floor = `SAN_${ev.currentFloor}`;
            state.floorNum = SAN_FLOOR_ORDER.indexOf(ev.currentFloor) + 1;
            if (!state.adminMode) {
              state.yaw = -Math.PI * 0.5;
              playerRoot.rotation.y = state.yaw;
              state.camOrbitYaw = Math.PI * 0.5;
              state.camOrbitPitch = 0.08;
              state._elevJustArrived = true;
            }
          }
          audio.playElevatorDoor(true);
        }
      }
    }
    if (ev.cabObj) {
      const vib = ev.moving && ev.waitBeforeMove <= 0 ? Math.sin(elapsed * 26.0) * 0.007 : 0;
      ev.cabObj.position.y = ev.y + vib;
    }
    audio.updateElevatorAudio(anyPlayerElevMoving);
  }

  // --- DYNAMIC RIDEABLE TRAM #127 + 5KM SCENIC STREAMING WINTER CORRIDOR (PRESERVED UNCHANGED!) ---
  const tramGroup = new THREE.Group();
  tramGroup.position.set(TRAM_X, GROUND_Y, ST1_Z);
  scene.add(tramGroup);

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
    currentStop: 0,      // 0 = ST1 (Pripyat), 1 = STF (Factory No.3), 2 = ST2 (Sanatorium)
    fromStop: 0,
    targetStop: 1,
    direction: -1,       // -1 = outbound (0->1->2), +1 = inbound (2->1->0)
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
  const sanReadyCallbacks = [];
  function flushSanReadyCallbacks() {
    while (sanReadyCallbacks.length > 0) {
      const cb = sanReadyCallbacks.shift();
      try { if (typeof cb === 'function') cb(); } catch (e) { console.warn('sanReady callback warning:', e); }
    }
  }
  let signalMatGlow = null;
  const sanRoomInteriors = { '2F': null, '3F': null, '4F': null, '5F': null };
  const sanCorrDetails = { '2F': null, '3F': null, '4F': null, '5F': null };
  const sanRoomSectors = { '2F': [], '3F': [], '4F': [], '5F': [] }; // 4 angular quadrants per floor (6 rooms each!)
  const sanExtOnlyMeshes = [];
  let sanTreeInstanced = null;
  const sanTreeChunks = []; // { mesh, cx, cz, radius }
  let sanTreeData = [];
  let lastSanCulledKey = '';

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
    loader.load('./assets/tram127_dynamic.glb?v=20270102v3', (gltf) => {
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

  function ensureSanatoriumLoaded(onReady) {
    if (sanatoriumState === 'loaded') {
      if (typeof onReady === 'function') onReady();
      return;
    }
    if (typeof onReady === 'function') sanReadyCallbacks.push(onReady);
    if (sanatoriumState !== 'idle') return;
    sanatoriumState = 'loading';
    loader.load('./assets/sanatorium_zone.glb?v=20270102v3', (gltf) => {
      sanatoriumRoot = gltf.scene;
      sanatoriumRoot.updateMatrixWorld(true);
      const bareTreeNodes = [];
      const sharedSanMats = new Map();
      const sanMatKey = (m) => `${m.name}|${m.color ? m.color.getHexString() : ''}|${m.map ? m.map.uuid : ''}|${m.normalMap ? m.normalMap.uuid : ''}|${m.roughnessMap ? m.roughnessMap.uuid : ''}|${m.roughness ?? ''}|${m.metalness ?? ''}|${m.vertexColors ? 1 : 0}|${m.transparent ? 1 : 0}|${m.opacity ?? 1}|${m.side ?? 0}|${m.depthWrite ? 1 : 0}`;
      sanExtOnlyMeshes.length = 0;
      sanTreeChunks.length = 0;
      for (const fl of ['2F', '3F', '4F', '5F']) sanRoomSectors[fl] = [];
      sanatoriumRoot.traverse((obj) => {
        if (obj.name === 'Sanatorium_ElevCab_Central') {
          elevators.central.cabObj = obj;
          // Dedicated soft warm ceiling lamp inside central elevator cab (always bright!)
          const cabLight = new THREE.PointLight(0xf4eedc, 5.2, 10.5, 1.05);
          cabLight.position.set(0, 2.25, 0);
          obj.add(cabLight);
        }
        if (obj.name === 'Sanatorium_ElevCab_Central_Door_L') elevators.central.doorL  = obj;
        if (obj.name === 'Sanatorium_ElevCab_Central_Door_R') elevators.central.doorR  = obj;
        if (obj.name === 'Sanatorium_1F_ElevDoor_L')          elevators.central.door1fL = obj;
        if (obj.name === 'Sanatorium_1F_ElevDoor_R')          elevators.central.door1fR = obj;
        if (obj.name === 'Sanatorium_RF_ElevDoor_L')          elevators.central.doorRfL = obj;
        if (obj.name === 'Sanatorium_RF_ElevDoor_R')          elevators.central.doorRfR = obj;
        if (obj.name === 'Sanatorium_1F_FloorInd') {
          elevators.central.indMesh = obj;
          const ic = document.createElement('canvas');
          ic.width = 256; ic.height = 112;
          const ictx = ic.getContext('2d');
          const itex = new THREE.CanvasTexture(ic);
          itex.flipY = false;
          itex.colorSpace = THREE.SRGBColorSpace;
          elevators.central.indCanvas = ic;
          elevators.central.indCtx = ictx;
          elevators.central.indTex = itex;
          elevators.central.lastIndFloor = '';
          obj.material = new THREE.MeshStandardMaterial({
            map: itex,
            emissive: new THREE.Color(0x9a8969),
            emissiveMap: itex,
            emissiveIntensity: 0.45,
            roughness: 0.42,
            metalness: 0.08,
            side: THREE.FrontSide,
          });
          updateFloorIndicatorTexture(elevators.central.currentFloor);
        }
        if (obj.name === 'Sanatorium_RoomInteriors_2F')       sanRoomInteriors['2F']   = obj;
        if (obj.name === 'Sanatorium_RoomInteriors_3F')       sanRoomInteriors['3F']   = obj;
        if (obj.name === 'Sanatorium_RoomInteriors_4F')       sanRoomInteriors['4F']   = obj;
        if (obj.name === 'Sanatorium_RoomInteriors_5F')       sanRoomInteriors['5F']   = obj;
        if (obj.name === 'Sanatorium_CorrDetails_2F')         sanCorrDetails['2F']     = obj;
        if (obj.name === 'Sanatorium_CorrDetails_3F')         sanCorrDetails['3F']     = obj;
        if (obj.name === 'Sanatorium_CorrDetails_4F')         sanCorrDetails['4F']     = obj;
        if (obj.name === 'Sanatorium_CorrDetails_5F')         sanCorrDetails['5F']     = obj;
        if (obj.isMesh && obj.name.startsWith('Sanatorium_BareTree_')) {
          bareTreeNodes.push(obj);
          return;
        }
        if (!obj.isMesh) return;
        const pnm = (obj.parent && obj.parent.name) || '';
        if (
          obj.name.startsWith('Sanatorium_RoadProps') || pnm.startsWith('Sanatorium_RoadProps') ||
          obj.name.startsWith('Sanatorium_Station2_Platform') || pnm.startsWith('Sanatorium_Station2_Platform') ||
          obj.name.startsWith('Sanatorium_HillRoad') || pnm.startsWith('Sanatorium_HillRoad')
        ) {
          sanExtOnlyMeshes.push(obj);
        }
        obj.receiveShadow = true;
        obj.castShadow = false;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let mi = 0; mi < mats.length; mi++) {
          const m = mats[mi];
          if (!m) continue;
          if (m.map) {
            m.map.minFilter = THREE.LinearMipmapLinearFilter;
            m.map.magFilter = THREE.LinearFilter;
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
          if (m.name === 'Mat_SanV4_DirtyGlass' || m.name === 'Mat_SanV2_FrostedGlass') {
            m.transparent = true; m.opacity = 0.48; m.depthWrite = false; m.side = THREE.DoubleSide;
          }
          if (m.name === 'Mat_SanV4_WinYellow' || m.name === 'Mat_SanV2_WinYellow') {
            m.transparent = true; m.opacity = 0.56; m.depthWrite = false; m.side = THREE.DoubleSide;
          }
          if (m.name === 'Mat_SanV4_IntFloor') {
            // Neutral calm concrete terrazzo (weak mottling, never pitch-black, never green!)
            m.color.setRGB(1.32, 1.30, 1.26);
            m.roughness = 0.88;
          }
          if (m.name === 'Mat_SanV4_CorrWall') {
            m.color.setRGB(1.26, 1.24, 1.18);
            m.roughness = 0.92;
          }
          if (m.name === 'Mat_SanV4_RoomWall_A' || m.name === 'Mat_SanV4_RoomWall_B') {
            m.color.setRGB(1.24, 1.21, 1.16);
            m.roughness = 0.93;
          }
          if (m.name === 'Mat_SanV4_Mattress') {
            m.color.setRGB(0.62, 0.59, 0.54);
          }
          if (m.name === 'Mat_SanV4_Blanket') {
            m.color.setRGB(0.32, 0.36, 0.40);
          }
          if (m.name === 'Mat_Station2_Sign' || m.name === 'Mat_Station_Timetable' || m.name === 'Mat_SanV4_Plaque' || m.name === 'Mat_SanV4_RoofSign' || m.name === 'Mat_SanV4_RoadSign' || m.name === 'Mat_SanV4_RoadSign_2' || m.name.startsWith('Mat_San1F_Sign_') || m.name === 'Mat_SanRF_BigSign' || m.name === 'Mat_SanRF_LiftSign' || m.name === 'Mat_SanRF_Louver' || m.name === 'Mat_SanCorr_RoomPlaques') {
            m.side = THREE.FrontSide;
          }
          if (m.name === 'Mat_SanRF_SnowFloor') {
            m.roughness = 0.88;
            m.metalness = 0.02;
          }
          if (m.name === 'Mat_SanRF_Concrete') {
            m.roughness = m.roughnessMap ? 1.0 : 0.90;
          }
          if (m.name === 'Mat_SanRF_ElevDoor') {
            m.roughness = 0.52;
            m.metalness = 0.18;
          }
          if (m.name === 'Mat_San1F_StoneFloor') {
            m.roughness = 0.78;
            m.metalness = 0.05;
          }
          if (m.name === 'Mat_San1F_ElevDoor') {
            m.roughness = 0.48;
            m.metalness = 0.56;
          }
          if ((m.name === 'Mat_San1F_FluorTube' || m.name === 'Mat_SanFluo_Tube') && m.emissive) {
            m.emissive.setRGB(0.64, 0.68, 0.65);
            m.emissiveIntensity = 0.90;
          }
          if (m.name === 'Mat_SanFluo_Housing') {
            m.roughness = 0.62;
            m.metalness = 0.20;
          }
          const dk = sanMatKey(m);
          if (sharedSanMats.has(dk)) {
            const shared = sharedSanMats.get(dk);
            if (Array.isArray(obj.material)) obj.material[mi] = shared;
            else obj.material = shared;
          } else {
            sharedSanMats.set(dk, m);
          }
        }
        if (obj.geometry && !obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
      });

      // Split ~237 Sanatorium bare winter trees into 4 spatial quadrants with frustumCulled=true + accurate bounding spheres!
      if (bareTreeNodes.length > 0) {
        const srcGeo = bareTreeNodes[0].geometry;
        const srcMat = bareTreeNodes[0].material;
        const buckets = [[], [], [], []];
        const tp = new THREE.Vector3();
        sanTreeData = [];
        for (let i = 0; i < bareTreeNodes.length; i++) {
          const nd = bareTreeNodes[i];
          tp.setFromMatrixPosition(nd.matrixWorld);
          sanTreeData.push({ x: nd.position.x, z: nd.position.z });
          const qi = (tp.x >= SAN_CX ? 1 : 0) + (tp.z >= SAN_CZ ? 2 : 0);
          buckets[qi].push(nd);
        }
        for (let qi = 0; qi < 4; qi++) {
          const list = buckets[qi];
          if (list.length === 0) continue;
          const inst = new THREE.InstancedMesh(srcGeo, srcMat, list.length);
          inst.name = `Sanatorium_BareTrees_Q${qi}`;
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
          sanatoriumRoot.add(inst);
          if (!sanTreeInstanced) sanTreeInstanced = inst;
          if (inst.boundingSphere) {
            sanTreeChunks.push({ mesh: inst, cx: inst.boundingSphere.center.x, cz: inst.boundingSphere.center.z, radius: inst.boundingSphere.radius });
          }
        }
      }

      // Split each floor's 24 guest-room interiors into 4 angular sectors (E/N/W/S) via zero-copy index slicing!
      // Inside a guest room -> ONLY 1 sector drawn (75% fewer interior tris!). In circular corridor -> 2 adjacent sectors!
      const wpA = new THREE.Vector3(), wpB = new THREE.Vector3(), wpC = new THREE.Vector3();
      for (const fl of ['2F', '3F', '4F', '5F']) {
        const grp = sanRoomInteriors[fl];
        if (!grp) continue;
        grp.updateMatrixWorld(true);
        const meshes = [];
        grp.traverse((c) => { if (c.isMesh && c.geometry && c.geometry.index) meshes.push(c); });
        const secGroups = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()];
        let splitOk = false;
        for (const m of meshes) {
          const geo = m.geometry;
          const posAttr = geo.attributes.position;
          const idxArr = geo.index.array;
          if (!posAttr || !idxArr || idxArr.length < 12) continue;
          const secIdx = [[], [], [], []];
          for (let t = 0; t < idxArr.length; t += 3) {
            const i0 = idxArr[t], i1 = idxArr[t + 1], i2 = idxArr[t + 2];
            wpA.fromBufferAttribute(posAttr, i0).applyMatrix4(m.matrixWorld);
            wpB.fromBufferAttribute(posAttr, i1).applyMatrix4(m.matrixWorld);
            wpC.fromBufferAttribute(posAttr, i2).applyMatrix4(m.matrixWorld);
            const cx = (wpA.x + wpB.x + wpC.x) / 3 - SAN_CX;
            const cz = (wpA.z + wpB.z + wpC.z) / 3 - SAN_CZ;
            let ang = Math.atan2(cz, cx);
            if (ang < 0) ang += Math.PI * 2;
            const si = Math.floor(((ang + Math.PI * 0.25) % (Math.PI * 2)) / (Math.PI * 0.5)) & 3;
            secIdx[si].push(i0, i1, i2);
          }
          for (let si = 0; si < 4; si++) {
            if (secIdx[si].length === 0) continue;
            const subGeo = new THREE.BufferGeometry();
            for (const attrName of Object.keys(geo.attributes)) {
              subGeo.setAttribute(attrName, geo.attributes[attrName]);
            }
            subGeo.setIndex(secIdx[si]);
            subGeo.computeBoundingSphere();
            const subMesh = new THREE.Mesh(subGeo, m.material);
            subMesh.receiveShadow = true;
            subMesh.castShadow = false;
            subMesh.frustumCulled = true;
            subMesh.applyMatrix4(m.matrixWorld);
            secGroups[si].add(subMesh);
            splitOk = true;
          }
        }
        if (splitOk) {
          grp.visible = false;
          for (let si = 0; si < 4; si++) {
            secGroups[si].name = `Sanatorium_RoomSec_${fl}_S${si}`;
            secGroups[si].visible = false;
            sanatoriumRoot.add(secGroups[si]);
            sanRoomSectors[fl].push(secGroups[si]);
          }
        } else {
          grp.visible = false;
        }
      }
      if (elevators.central.cabObj) elevators.central.cabObj.position.y = elevators.central.y;

      // 1-draw-call visual-only ajar Soviet wooden doors on ALL 96 Sanatorium guest room doorways (ZERO collision!)
      {
        const doorGeo = new THREE.BoxGeometry(0.06, 2.08, 1.05);
        const doorMat = new THREE.MeshStandardMaterial({ color: 0x4b3f31, roughness: 0.88, metalness: 0.04 });
        const doorInst = new THREE.InstancedMesh(doorGeo, doorMat, SAN_N_BAYS * 4);
        doorInst.name = 'Sanatorium_GuestRoom_VisualDoors';
        doorInst.castShadow = false;
        doorInst.receiveShadow = true;
        const dummy = new THREE.Object3D();
        let di = 0;
        const stepA = (Math.PI * 2) / SAN_N_BAYS;
        const floors = [
          { y: SAN_FLOOR_Y['2F'], rOut: 31.5 },
          { y: SAN_FLOOR_Y['3F'], rOut: 31.5 },
          { y: SAN_FLOOR_Y['4F'], rOut: 35.5 },
          { y: SAN_FLOOR_Y['5F'], rOut: 35.5 },
        ];
        for (const fl of floors) {
          for (let k = 0; k < SAN_N_BAYS; k++) {
            const ang = k * stepA;
            const ca = Math.cos(ang), sa = Math.sin(ang);
            const tx = -sa, tz = ca;
            const hingeR = fl.rOut + 0.16;
            const hingeT = -0.64;
            const ajar = ((k * 7 + Math.round(fl.y)) % 3 === 0) ? 1.15 : (((k + Math.round(fl.y)) % 2 === 0) ? 0.92 : 1.32);
            dummy.position.set(
              SAN_CX + ca * (hingeR + Math.sin(ajar) * 0.50) + tx * (hingeT + Math.cos(ajar) * 0.50),
              fl.y + 1.04,
              SAN_CZ + sa * (hingeR + Math.sin(ajar) * 0.50) + tz * (hingeT + Math.cos(ajar) * 0.50)
            );
            dummy.rotation.set(0, -ang - ajar, 0);
            dummy.updateMatrix();
            doorInst.setMatrixAt(di++, dummy.matrix);
          }
        }
        doorInst.instanceMatrix.needsUpdate = true;
        sanatoriumRoot.add(doorInst);
      }

      scene.add(sanatoriumRoot);
      sanatoriumState = 'loaded';
      flushSanReadyCallbacks();
    }, undefined, (err) => {
      console.warn('sanatorium_zone.glb load warning:', err);
      sanatoriumState = 'idle';
      sanReadyCallbacks.length = 0;
    });
  }

  function updateSanatoriumCulling(playerZone, playerFloor, playerZ, playerX = SAN_CX) {
    if (!sanatoriumRoot) return;
    const tramNearSan = tram.playerOnboard && (tram.z <= -380.0 && tram.z > -1315.0);
    const inSanArea = isSanatoriumZone(playerZone) || (playerZ <= -380.0 && playerZ > -1315.0) || tramNearSan;
    sanatoriumRoot.visible = inSanArea;
    if (!inSanArea) return;

    const inElev = playerZone === 'SAN_ELEV_CENTRAL';
    const inRoom = typeof playerZone === 'string' && playerZone.includes('_R') && playerZone !== 'SAN_RF';
    const activeFl = (!inElev && typeof playerFloor === 'string' && playerFloor.startsWith('SAN_')) ? playerFloor.slice(4) : '';
    let ang = Math.atan2(playerZ - SAN_CZ, playerX - SAN_CX);
    if (ang < 0) ang += Math.PI * 2;
    const curSec = Math.floor(((ang + Math.PI * 0.25) % (Math.PI * 2)) / (Math.PI * 0.5)) & 3;
    const altSec = ((Math.floor(ang / (Math.PI * 0.5)) & 3) === curSec) ? ((curSec + 1) & 3) : ((curSec + 3) & 3);
    const cullKey = `${activeFl}|${inRoom ? 1 : 0}|${inElev ? 1 : 0}|${curSec}|${altSec}`;
    if (cullKey !== lastSanCulledKey) {
      lastSanCulledKey = cullKey;
      for (const fl of ['2F', '3F', '4F', '5F']) {
        if (sanCorrDetails[fl]) {
          sanCorrDetails[fl].visible = (activeFl === fl) || (inElev && elevators.central.currentFloor === fl);
        }
        const secs = sanRoomSectors[fl];
        if (secs && secs.length === 4) {
          for (let si = 0; si < 4; si++) {
            if (activeFl !== fl) secs[si].visible = false;
            else if (inRoom) secs[si].visible = (si === curSec);
            else secs[si].visible = (si === curSec || si === altSec);
          }
          if (sanRoomInteriors[fl]) sanRoomInteriors[fl].visible = false;
        } else if (sanRoomInteriors[fl]) {
          sanRoomInteriors[fl].visible = (activeFl === fl);
        }
      }
      for (let i = 0; i < sanExtOnlyMeshes.length; i++) {
        sanExtOnlyMeshes[i].visible = !inElev && !inRoom;
      }
      for (let i = 0; i < sanTreeChunks.length; i++) {
        sanTreeChunks[i].mesh.visible = !inElev;
      }
    }
  }

  function isDwellPhase(ph) {
    return ph === 'DWELL_ST1' || ph === 'DWELL_STF' || ph === 'DWELL_ST2';
  }
  function isBoardedPhase(ph) {
    return ph === 'BOARDED_ST1' || ph === 'BOARDED_STF' || ph === 'BOARDED_ST2';
  }
  function isBellPhase(ph) {
    return ph === 'BELL_ST1' || ph === 'BELL_STF' || ph === 'BELL_ST2';
  }
  function isTransitPhase(ph) {
    return ph === 'TRANSIT_TO_ST1' || ph === 'TRANSIT_TO_STF' || ph === 'TRANSIT_TO_ST2';
  }
  function preloadStopAssets(stopIdx) {
    if (stopIdx === 1 && typeof onNeedFactory3 === 'function') onNeedFactory3();
    if (stopIdx === 2) ensureSanatoriumLoaded();
  }

  function dockTramAtNearestStation(playerZone, playerZ) {
    let stopIdx = 0;
    if (isFactory3Zone(playerZone) || (Number.isFinite(playerZ) && playerZ <= -1315.0)) {
      stopIdx = 1;
    } else if (isSanatoriumZone(playerZone) || (Number.isFinite(playerZ) && playerZ <= -380.0)) {
      stopIdx = 2;
    }
    const stop = TRAM_STOPS[stopIdx];
    tram.playerOnboard = false;
    tram.awaitingExit = false;
    tram.speed = 0.0;
    tram.speedNorm = 0.0;
    tram.timer = 0.0;
    tram.doorOpen = 1.0;
    tram.doorTarget = 1.0;
    tram.signalAspect = 'RED';
    tram.currentStop = stopIdx;
    tram.fromStop = stopIdx;
    tram.targetStop = stopIdx === 2 ? 1 : (stopIdx === 0 ? 1 : 2);
    tram.direction = tram.targetStop > stopIdx ? -1 : 1;
    tram.phase = `DWELL_${stop.id}`;
    tram.z = stop.z;
    tram.progressKm = stop.km;
    scenicGroup.visible = false;
    tramGroup.position.set(TRAM_X, GROUND_Y, tram.z);
    tramGroup.rotation.z = 0.0;
    if (tramDoorFront) tramDoorFront.position.z = -1.32;
    if (tramDoorRear)  tramDoorRear.position.z  =  1.32;
    preloadStopAssets(stopIdx);
  }

  function getTramActionPrompt(playerRoot) {
    const curStop = TRAM_STOPS[tram.currentStop] || TRAM_STOPS[0];
    if (tram.playerOnboard) {
      if ((isDwellPhase(tram.phase) || isBoardedPhase(tram.phase)) && tram.doorOpen > 0.55) {
        return { action: 'exit_tram', label: `降りる（${curStop.name}ホームへ）` };
      }
      return null;
    }
    if (isDwellPhase(tram.phase) && tram.doorOpen > 0.55) {
      const px = playerRoot.position.x, pz = playerRoot.position.z;
      if (px >= TRAM_X + 0.5 && px <= TRAM_X + 6.8 && Math.abs(pz - tram.z) < 8.5) {
        let destIdx = 1;
        if (tram.currentStop === 0) destIdx = 1;
        else if (tram.currentStop === 2) destIdx = 1;
        else destIdx = (pz < STF_Z) ? 2 : 0; // On Factory No.3 platform: North side -> Sanatorium, South side -> Pripyat (also toggleable onboard with [T]!)
        const destStop = TRAM_STOPS[destIdx];
        const hint = tram.currentStop === 1 ? '／乗車後[T]で行先切替可' : '';
        return {
          action: 'board_tram',
          targetStop: destIdx,
          label: `路面電車127号車に乗る（→ ${destStop.name} 2.5km${hint}）`,
        };
      }
    }
    return null;
  }

  function boardTram(playerRoot, state, preferredTargetStop = null) {
    if (tram.playerOnboard) return false;
    if (!isDwellPhase(tram.phase)) return false;
    const curIdx = tram.currentStop;
    let destIdx;
    if (curIdx === 0) destIdx = 1;
    else if (curIdx === 2) destIdx = 1;
    else if (preferredTargetStop === 0 || preferredTargetStop === 2) destIdx = preferredTargetStop;
    else destIdx = (playerRoot.position.z < STF_Z) ? 2 : 0;

    preloadStopAssets(destIdx);
    tram.playerOnboard = true;
    tram.awaitingExit = false;
    tram.fromStop = curIdx;
    tram.targetStop = destIdx;
    tram.direction = destIdx > curIdx ? -1 : 1;
    tram.localX = 0.0;
    tram.localZ = THREE.MathUtils.clamp(playerRoot.position.z - tram.z, -2.6, 2.6);
    tram.phase = `BOARDED_${TRAM_STOPS[curIdx].id}`;
    tram.timer = 0.0;
    state.zone = 'TRAM_CABIN';
    state.floor = 'TRAM';
    state.floorNum = 1;
    playerRoot.position.set(TRAM_X + tram.localX, GROUND_Y + 0.52, tram.z + tram.localZ);
    // Align camera lengthwise down the center aisle (NEVER sideways across narrow cabin width!)
    state.camOrbitYaw = 0.0;
    state.camOrbitPitch = 0.08;
    state.yaw = Math.PI;
    playerRoot.rotation.y = Math.PI;
    state.camActualDist = 2.25;
    return true;
  }

  function departFromCurrentStop(preferredTargetStop = null) {
    if (!tram.playerOnboard) return false;
    if (!isDwellPhase(tram.phase)) return false;
    const curIdx = tram.currentStop;
    let destIdx;
    if (curIdx === 0) destIdx = 1;
    else if (curIdx === 2) destIdx = 1;
    else if (preferredTargetStop === 0 || preferredTargetStop === 2) destIdx = preferredTargetStop;
    else destIdx = tram.direction < 0 ? 2 : 0; // Keep traveling in current direction across Factory No.3!
    preloadStopAssets(destIdx);
    tram.fromStop = curIdx;
    tram.targetStop = destIdx;
    tram.direction = destIdx > curIdx ? -1 : 1;
    tram.awaitingExit = false;
    tram.phase = `BOARDED_${TRAM_STOPS[curIdx].id}`;
    tram.timer = 0.6;
    return true;
  }

  function toggleTramDirection() {
    if (!tram.playerOnboard || tram.currentStop !== 1) return false;
    if (!isDwellPhase(tram.phase) && !isBoardedPhase(tram.phase)) return false;
    const nextIdx = (tram.targetStop === 2) ? 0 : 2;
    tram.targetStop = nextIdx;
    tram.direction = nextIdx > 1 ? -1 : 1;
    preloadStopAssets(nextIdx);
    if (isBoardedPhase(tram.phase)) tram.timer = 0.0; // Reset countdown so player never departs by surprise!
    return true;
  }

  function exitTram(playerRoot, state) {
    if (!tram.playerOnboard) return false;
    if (!isDwellPhase(tram.phase) && !isBoardedPhase(tram.phase)) return false;
    const stop = TRAM_STOPS[tram.currentStop] || TRAM_STOPS[0];
    tram.playerOnboard = false;
    tram.awaitingExit = false;
    scenicGroup.visible = false;
    tram.phase = `DWELL_${stop.id}`;
    tram.timer = 0.0;
    tram.doorTarget = 1.0;
    const exitZ = stop.z + 4.0;
    playerRoot.position.set(TRAM_X + 3.6, GROUND_Y + 0.31, exitZ);
    state.zone = stop.zone;
    state.floor = stop.floor;
    state.floorNum = 1;
    state.camOrbitYaw = 0.0;
    state.camOrbitPitch = 0.08;
    state.yaw = Math.PI;
    playerRoot.rotation.y = Math.PI;
    preloadStopAssets(tram.currentStop);
    return true;
  }

  function updateTram(dt, elapsed, playerRoot) {
    const px = playerRoot.position.x, pz = playerRoot.position.z;
    const distToPlayer = tram.playerOnboard ? 0.0 : Math.hypot(px - TRAM_X, pz - tram.z);

    if (!tram.playerOnboard && isDwellPhase(tram.phase) && distToPlayer > 165.0) {
      tramGroup.visible = false;
      audio.updateTramAudio(dt, 0.0, 0.0);
      return;
    }
    tramGroup.visible = true;
    const prox = tram.playerOnboard ? 1.0 : THREE.MathUtils.clamp(1.0 - distToPlayer / 75.0, 0.0, 1.0);
    tram.yieldStop = false;

    const curStop = TRAM_STOPS[tram.currentStop] || TRAM_STOPS[0];
    if (isDwellPhase(tram.phase)) {
      tram.speed = THREE.MathUtils.lerp(tram.speed, 0.0, Math.min(1, dt * 6));
      tram.doorTarget = 1.0;
      tram.signalAspect = 'RED';
      tram.z = curStop.z;
      tram.progressKm = curStop.km;
      tram.timer = 0.0;
    } else if (isBoardedPhase(tram.phase)) {
      tram.speed = 0.0;
      tram.doorTarget = 1.0;
      tram.signalAspect = 'RED';
      tram.z = curStop.z;
      tram.progressKm = curStop.km;
      if (!tram.playerOnboard) {
        tram.phase = `DWELL_${curStop.id}`;
        tram.timer = 0.0;
      } else {
        tram.timer += dt;
        const dwellLim = tram.currentStop === 1 ? 3.2 : 2.4;
        if (tram.timer >= dwellLim) {
          tram.phase = `BELL_${curStop.id}`;
          tram.timer = 0.0;
          tram.doorTarget = 0.0;
          tram.signalAspect = 'AMBER';
          audio.playTramBell(1.0);
          audio.playTramDoor(false, 1.0);
        }
      }
    } else if (isBellPhase(tram.phase)) {
      tram.speed = 0.0;
      tram.doorTarget = 0.0;
      tram.signalAspect = 'AMBER';
      tram.timer += dt;
      if (tram.timer >= 2.2) {
        const destStop = TRAM_STOPS[tram.targetStop] || TRAM_STOPS[1];
        preloadStopAssets(tram.targetStop);
        tram.phase = `TRANSIT_TO_${destStop.id}`;
        tram.direction = tram.targetStop > tram.fromStop ? -1 : 1;
        tram.timer = 0.0;
        tram.signalAspect = 'GREEN';
      }
    } else if (isTransitPhase(tram.phase)) {
      tram.doorTarget = 0.0;
      tram.signalAspect = 'GREEN';
      const fromSt = TRAM_STOPS[tram.fromStop] || TRAM_STOPS[0];
      const toSt   = TRAM_STOPS[tram.targetStop] || TRAM_STOPS[1];
      const dur = RIDE_DURATION_SEC;
      tram.timer += dt;
      const u = THREE.MathUtils.clamp(tram.timer / dur, 0.0, 1.0);
      const easeU = u * u * (3.0 - 2.0 * u);
      const velProfile = Math.sin(u * Math.PI);
      tram.speed = THREE.MathUtils.lerp(tram.speed, velProfile * 18.0, Math.min(1, dt * 4.5));
      tram.progressKm = THREE.MathUtils.lerp(fromSt.km, toSt.km, easeU);

      if (u < 0.14) {
        const tLoc = u / 0.14;
        tram.z = fromSt.z + tram.direction * (tLoc * tLoc * 108.0);
        scenicGroup.visible = false;
      } else if (u > 0.86) {
        const tLoc = (1.0 - u) / 0.14;
        tram.z = toSt.z - tram.direction * (tLoc * tLoc * 108.0);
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
        tram.currentStop = toSt.idx;
        tram.fromStop = toSt.idx;
        // Default next stop if continuing straight through Factory No.3, or turning around at terminus!
        if (toSt.idx === 0) { tram.targetStop = 1; tram.direction = -1; }
        else if (toSt.idx === 2) { tram.targetStop = 1; tram.direction = 1; }
        else { tram.targetStop = (tram.direction < 0) ? 2 : 0; }
        tram.phase = `DWELL_${toSt.id}`;
        tram.z = toSt.z;
        tram.progressKm = toSt.km;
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
    // Strictly keep player inside clear center aisle (seats occupy |X| >= 0.60 -> clamp [-0.30, +0.30] prevents any seat overlap!)
    tram.localX = THREE.MathUtils.clamp(tram.localX + dx, -0.30, 0.30);
    tram.localZ = THREE.MathUtils.clamp(tram.localZ + dz, -4.15, 4.35);
  }

  function getElevatorActionPrompt(playerRoot, state) {
    if (!isSanatoriumZone(state.zone)) return null;
    if (state.zone === 'SAN_ELEV_CENTRAL') return null;
    const px = playerRoot.position.x, pz = playerRoot.position.z;
    const curFl = state.floor.replace('SAN_', '');
    if (SAN_FLOOR_Y[curFl] === undefined) return null;

    const ev = elevators.central;
    // Call / Open prompt available in front of the Central Elevator doors (both inside drum vestibule and right outside 1F drum door!)
    if (px >= ev.cx - SAN_CORE_R - 3.0 && px <= ev.cx - 2.2 && Math.abs(pz - ev.cz) <= 2.4) {
      if (ev.currentFloor !== curFl || ev.moving || ev.doorOpen < 0.65 || (curFl === '1F' && ev.lobby1fDoorOpen < 0.55) || (curFl === 'RF' && ev.rfDoorOpen < 0.55)) {
        const verb = (ev.currentFloor === curFl && !ev.moving) ? '中央エレベーターのドアを開ける' : `中央エレベーターを呼ぶ（現在 ${ev.currentFloor}）`;
        return { action: 'call_elev', elevKey: 'central', targetFloor: curFl, label: verb };
      }
    }
    return null;
  }

  // Local dynamic soft ceiling bounce light inside Sanatorium (lights whichever lobby, corridor, room, or vestibule player occupies!)
  const sanIndoorLight = new THREE.PointLight(0xeaeae2, 0.0, 34.0, 1.05);
  sanIndoorLight.castShadow = false;
  scene.add(sanIndoorLight);
  const sanIndoorLight2 = new THREE.PointLight(0xe6e8ea, 0.0, 26.0, 1.10);
  sanIndoorLight2.castShadow = false;
  scene.add(sanIndoorLight2);

  function updateSanIndoorLight(playerRoot, state) {
    if (!sanatoriumRoot || !isSanatoriumZone(state.zone) || state.zone === 'SAN_EXT') {
      sanIndoorLight.intensity = 0.0;
      sanIndoorLight2.intensity = 0.0;
      return;
    }
    const px = playerRoot.position.x, py = playerRoot.position.y, pz = playerRoot.position.z;
    if (state.zone === 'SAN_RF') {
      // Outside on snowy rooftop -> keep natural overcast rooftop lighting unchanged!
      // Inside the sealed RF concrete elevator vestibule hallway -> gentle flush ceiling fluorescent wash!
      if (px >= SAN_CX - SAN_CORE_R - 0.6 && Math.abs(pz - SAN_CZ) <= 2.4) {
        sanIndoorLight.color.setHex(0xe2e8e2);
        sanIndoorLight.intensity = 4.8;
        sanIndoorLight.distance = 22.0;
        sanIndoorLight.position.set(SAN_CX - 7.0, py + 2.95, SAN_CZ);
        sanIndoorLight2.color.setHex(0xd8dfd9);
        sanIndoorLight2.intensity = 3.2;
        sanIndoorLight2.distance = 16.0;
        sanIndoorLight2.position.set(SAN_CX - 3.6, py + 2.85, SAN_CZ);
      } else {
        sanIndoorLight.intensity = 0.0;
        sanIndoorLight2.intensity = 0.0;
      }
      return;
    }
    const isLobby = state.zone === 'SAN_1F';
    const isElev  = state.zone === 'SAN_ELEV_CENTRAL';
    if (isElev) {
      sanIndoorLight.intensity = 2.6;
      sanIndoorLight.position.set(px - 2.6, py + 2.35, pz);
      sanIndoorLight2.intensity = 0.0;
      return;
    }
    if (isLobby) {
      // Soft overcast-cool ceiling fluorescent wash highlighting the metal elevator doors, ЛИФТ sign, columns, arches & stone floor without whiteout!
      sanIndoorLight.color.setHex(0xe2e8e2);
      sanIndoorLight.intensity = 9.0;
      sanIndoorLight.distance = 48.0;
      sanIndoorLight.position.set(SAN_CX - 15.8, py + 5.7, SAN_CZ);
      sanIndoorLight2.color.setHex(0xd8dfd9);
      sanIndoorLight2.intensity = 7.2;
      sanIndoorLight2.distance = 44.0;
      sanIndoorLight2.position.set(px + 0.8, py + 5.6, pz);
      return;
    }
    // 2F..5F circular corridors, bridges, guest rooms (201..524), balconies
    sanIndoorLight.intensity = state.zone.includes('_BALC') ? 2.4 : 5.8;
    sanIndoorLight.distance = 34.0;
    sanIndoorLight.position.set(px, py + 3.25, pz);
    // Offset 2nd soft fill along radial outward direction toward ceiling/windows so rooms & furniture have natural depth!
    const dx = px - SAN_CX, dz = pz - SAN_CZ;
    const r = Math.hypot(dx, dz) || 1.0;
    const tx = -dz / r, tz = dx / r;
    sanIndoorLight2.intensity = state.zone.includes('_CORR') ? 4.4 : 3.8;
    sanIndoorLight2.distance = 28.0;
    sanIndoorLight2.position.set(px + tx * 6.5, py + 3.10, pz + tz * 6.5);
  }

  return {
    elevators,
    tram,
    tramGroup,
    scenicGroup,
    loadDynamicTram,
    ensureSanatoriumLoaded,
    updateSanatoriumCulling,
    updateSanIndoorLight,
    dockTramAtNearestStation,
    bindSceneSignals,
    commandElevator,
    updateElevators,
    updateTram,
    movePlayerInTram,
    boardTram,
    exitTram,
    departFromCurrentStop,
    toggleTramDirection,
    getTramActionPrompt,
    getElevatorActionPrompt,
    isSanatoriumLoaded: () => sanatoriumState === 'loaded',
    isTramLoaded: () => tramLoaded,
  };
}
