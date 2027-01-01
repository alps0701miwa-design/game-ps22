import * as THREE from 'three';

// ============================================================================
// FACTORY NO.3 (ЗАВОД №3) — MASSIVE SOVIET INDUSTRIAL COMPLEX (2.5km STOP)
// 1:1 synced with build_factory3_zavod.py + factory3_meta.json
// ============================================================================
export const FAC_GROUND_Y = -18.90;
export const FAC_TRAM_X   = 320.0;
export const FAC_ST_Z     = -1650.0;  // Station F: 第3工場前駅 (2.5 km on Line 8!)

export const FAC_H3 = {
  x0: 478.0, x1: 626.0, z0: -1596.0, z1: -1508.0,
  wt: 0.95, catW: 7.0,
  y1f: FAC_GROUND_Y + 0.15,  // -18.75
  y2f: FAC_GROUND_Y + 11.50, //  -7.40
  hWall: 34.0,
  doorSide: 'N', doorX0: 514.0, doorX1: 530.0,
  stairEast: true,
};

export const FAC_H1 = {
  x0: 464.0, x1: 606.0, z0: -1786.0, z1: -1704.0,
  wt: 0.95, catW: 7.0,
  y1f: FAC_GROUND_Y + 0.15,  // -18.75
  y2f: FAC_GROUND_Y + 11.50, //  -7.40
  hWall: 33.0,
  doorSide: 'S', doorX0: 514.0, doorX1: 530.0,
  stairEast: false,
};

export const FAC_TWR = {
  x0: 650.0, x1: 668.0, z0: -1532.0, z1: -1514.0,
  topY: FAC_GROUND_Y + 30.0,  // +11.10 (5 tiers x 6.0m)
};

export const FAC_SILO_TOP_Y = FAC_GROUND_Y + 42.0 + 0.50;  // +23.60 (+42.50m above ground!)

export const FAC_BOUNDS = {
  minX: 170.0, maxX: 1210.0,
  minZ: -2110.0, maxZ: -1190.0,
};

export function isFactory3Zone(z) {
  return typeof z === 'string' && z.startsWith('FAC_');
}

export function isFactory3IndoorZone(z) {
  return (
    z === 'FAC_H3_1F' || z === 'FAC_H3_STAIR' || z === 'FAC_H3_2F' ||
    z === 'FAC_H1_1F' || z === 'FAC_H1_STAIR' || z === 'FAC_H1_2F'
  );
}

export function isFactory3StairZone(z) {
  return z === 'FAC_H3_STAIR' || z === 'FAC_H1_STAIR' || z === 'FAC_SILO_STAIR' || z === 'FAC_TOWER';
}

export function getFactory3ExteriorY(x, z) {
  // Station F raised snow-dusted platform (exact visual snow top = FAC_GROUND_Y + 0.31 = -18.59 across X: 321.55..327.60!)
  if (x >= 321.55 && x <= 327.60 && z >= FAC_ST_Z - 8.5 && z <= FAC_ST_Z + 8.5) {
    const edgeT = Math.min(
      THREE.MathUtils.clamp((x - 321.55) / 0.16, 0, 1),
      THREE.MathUtils.clamp((327.60 - x) / 0.85, 0, 1),
      THREE.MathUtils.clamp((z - (FAC_ST_Z - 8.5)) / 0.45, 0, 1),
      THREE.MathUtils.clamp(((FAC_ST_Z + 8.5) - z) / 0.45, 0, 1)
    );
    return FAC_GROUND_Y + 0.31 * edgeT;
  }
  // Smooth threshold ramp into Hall 3 North open shutter (X: 523.8..534.2, Z: -1582.5..-1579.0)
  if (x >= FAC_H3.doorX0 - 0.3 && x <= FAC_H3.doorX1 + 0.3 && z >= FAC_H3.z0 - 2.5 && z <= FAC_H3.z0 + 1.0) {
    const t = THREE.MathUtils.clamp((z - (FAC_H3.z0 - 2.5)) / 2.6, 0, 1);
    return THREE.MathUtils.lerp(FAC_GROUND_Y, FAC_H3.y1f, t);
  }
  // Smooth threshold ramp into Hall 1 South open shutter (X: 511.8..522.2, Z: -1726.0..-1722.5)
  if (x >= FAC_H1.doorX0 - 0.3 && x <= FAC_H1.doorX1 + 0.3 && z >= FAC_H1.z1 - 1.0 && z <= FAC_H1.z1 + 2.5) {
    const t = THREE.MathUtils.clamp(((FAC_H1.z1 + 2.5) - z) / 2.6, 0, 1);
    return THREE.MathUtils.lerp(FAC_GROUND_Y, FAC_H1.y1f, t);
  }
  // Core industrial yard is flat at FAC_GROUND_Y; gentle rolling winter hills strictly outside [300..900] x [-1920..-1420]
  const dxOut = Math.max(0.0, 300.0 - x, x - 900.0);
  const dzOut = Math.max(0.0, -1920.0 - z, z - -1420.0);
  const dOut = Math.hypot(dxOut, dzOut);
  if (dOut <= 20.0) return FAC_GROUND_Y;
  let m = Math.min(1.0, (dOut - 20.0) / 140.0);
  m = m * m * (3.0 - 2.0 * m);
  return FAC_GROUND_Y + m * (
    4.5 + 3.2 * Math.sin(x * 0.015) * Math.cos(z * 0.014) + 1.8 * Math.sin((x + z) * 0.025)
  );
}

const FAC_GRID_CELL = 32.0;

function classifyFactory3Collider(a) {
  const nm = a.name || '';
  const isCyl =
    nm.startsWith('Fac_Silo_') ||
    nm.startsWith('Fac_TwinChimney') ||
    nm.startsWith('Fac_SlimChimney') ||
    nm.startsWith('Fac_CycloneTower') ||
    nm.startsWith('Fac_Lamp') ||
    nm.startsWith('Fac_CatenaryPole');
  if (isCyl) {
    const cx = (a.minX + a.maxX) * 0.5;
    const cz = (a.minZ + a.maxZ) * 0.5;
    const r = Math.max(a.maxX - a.minX, a.maxZ - a.minZ) * 0.5;
    return { ...a, shape: 'cyl', cx, cz, r };
  }
  return { ...a, shape: 'box' };
}

function buildSpatialGrid(items, getBounds) {
  const grid = new Map();
  for (let i = 0; i < items.length; i++) {
    const b = getBounds(items[i]);
    const ix0 = Math.floor(b.minX / FAC_GRID_CELL);
    const ix1 = Math.floor(b.maxX / FAC_GRID_CELL);
    const iz0 = Math.floor(b.minZ / FAC_GRID_CELL);
    const iz1 = Math.floor(b.maxZ / FAC_GRID_CELL);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const key = `${ix},${iz}`;
        let arr = grid.get(key);
        if (!arr) { arr = []; grid.set(key, arr); }
        arr.push(items[i]);
      }
    }
  }
  return grid;
}

let _facSolidGrid = null;
let _facSolidGridSrc = null;
function querySpatialGrid(grid, x, z, pad = 2.0) {
  const out = [];
  const seen = new Set();
  const ix0 = Math.floor((x - pad) / FAC_GRID_CELL);
  const ix1 = Math.floor((x + pad) / FAC_GRID_CELL);
  const iz0 = Math.floor((z - pad) / FAC_GRID_CELL);
  const iz1 = Math.floor((z + pad) / FAC_GRID_CELL);
  for (let ix = ix0; ix <= ix1; ix++) {
    for (let iz = iz0; iz <= iz1; iz++) {
      const arr = grid.get(`${ix},${iz}`);
      if (!arr) continue;
      for (let k = 0; k < arr.length; k++) {
        const it = arr[k];
        if (seen.has(it)) continue;
        seen.add(it);
        out.push(it);
      }
    }
  }
  return out;
}

function hitsSolidAABBs(x, z, footY, aabbs, playerR = 0.38, skipPrefix = null) {
  if (!aabbs || aabbs.length === 0) return false;
  if (_facSolidGridSrc !== aabbs) {
    _facSolidGridSrc = aabbs;
    const classified = aabbs.map(classifyFactory3Collider);
    _facSolidGrid = buildSpatialGrid(classified, (b) => b);
  }
  const ix0 = Math.floor((x - playerR) / FAC_GRID_CELL);
  const ix1 = Math.floor((x + playerR) / FAC_GRID_CELL);
  const iz0 = Math.floor((z - playerR) / FAC_GRID_CELL);
  const iz1 = Math.floor((z + playerR) / FAC_GRID_CELL);
  for (let ix = ix0; ix <= ix1; ix++) {
    for (let iz = iz0; iz <= iz1; iz++) {
      const arr = _facSolidGrid.get(`${ix},${iz}`);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const b = arr[i];
        if (skipPrefix && b.name && b.name.startsWith(skipPrefix)) continue;
        // Allow walking cleanly UNDER high overhead bridges/pipes (if footY + 1.85 <= b.minY) or OVER lower decks (if footY >= b.maxY - 0.15)
        if (footY + 1.82 <= b.minY || footY >= b.maxY - 0.15) continue;
        if (b.shape === 'cyl') {
          const dx = x - b.cx, dz = z - b.cz;
          const rr = b.r + playerR;
          if (dx * dx + dz * dz < rr * rr) return true;
        } else if (x >= b.minX - playerR && x <= b.maxX + playerR && z >= b.minZ - playerR && z <= b.maxZ + playerR) {
          return true;
        }
      }
    }
  }
  return false;
}

function solveHallInterior(x, z, curY, H, tag, aabbs) {
  const { x0, x1, z0, z1, wt, catW, y1f, y2f, doorSide, doorX0, doorX1, stairEast } = H;
  const yMid = (y1f + y2f) * 0.5;
  const ix0 = x0 + wt + catW;
  const ix1 = x1 - wt - catW;
  const iz0 = z0 + wt + catW;
  const iz1 = z1 - wt - catW;
  const pad = 0.34;

  // Switchback staircase coordinates (5.2m wide flights, 1:1 synced with build_factory3_zavod.py!)
  const stX1a = x1 - 38.0, stX1b = x1 - 32.8;
  const stX2a = x1 - 30.8, stX2b = x1 - 25.6;

  // 1) 2F CATWALK GALLERY (7.0m wide) + TOP STAIR LANDING BRIDGE (6.0m) + HALL 3 SILO BRIDGE DOORWAY (7.6m)
  if (Math.abs(curY - y2f) <= 1.65) {
    // Hall 3 East 2F doorway into Elevated Silo Bridge (X: x1-wt..x1+0.9, Z: -1555.65..-1548.75)
    if (tag === 'H3' && x >= x1 - wt - 0.8 && x <= x1 + 0.9 && z >= -1555.65 && z <= -1548.75) {
      return { ok: true, y: y2f, floor: 'FAC_H3_2F', zone: x > x1 ? 'FAC_BRIDGE' : 'FAC_H3_2F', floorNum: 2 };
    }
    // Top Landing Bridge connecting Flight 2 straight East into East Catwalk
    const topZ0 = stairEast ? (z1 - 31.0 - 6.0) : (z0 + 31.0);
    const topZ1 = stairEast ? (z1 - 31.0)       : (z0 + 31.0 + 6.0);
    if (x >= stX2a + pad && x <= ix1 + 0.75 && z >= topZ0 + pad && z <= topZ1 - pad) {
      return { ok: true, y: y2f, floor: `FAC_${tag}_2F`, zone: `FAC_${tag}_2F`, floorNum: 2 };
    }
    // 4-sided 2F Catwalk Gallery Perimeter Ring (guarded strictly by inner atrium railing!)
    const insideWalls = x >= x0 + wt + pad && x <= x1 - wt - pad && z >= z0 + wt + pad && z <= z1 - wt - pad;
    const inAtriumHole = x > ix0 - pad && x < ix1 + pad && z > iz0 - pad && z < iz1 + pad;
    if (insideWalls && !inAtriumHole) {
      return { ok: true, y: y2f, floor: `FAC_${tag}_2F`, zone: `FAC_${tag}_2F`, floorNum: 2 };
    }
  }

  // 2) WIDE 5.2m SWITCHBACK STEEL STAIRCASE (1F <-> MID LANDING <-> 2F, 16m run!)
  if (stairEast) {
    // Hall 3 (SE corner): Flight 1 goes South Z: -1539 -> -1523; Mid Z: -1523..-1517.5; Flight 2 goes North Z: -1523 -> -1539
    const stZN = z1 - 31.0;     // -1539.0
    const stZS = z1 - 15.0;     // -1523.0
    const stZMidS = z1 - 9.5;   // -1517.5
    // Flight 1 (West leg)
    if (x >= stX1a + pad && x <= stX1b - pad && z >= stZN - 0.5 && z <= stZS + 0.4) {
      const t = THREE.MathUtils.clamp((z - stZN) / (stZS - stZN), 0, 1);
      const sy = THREE.MathUtils.lerp(y1f, yMid, t);
      if (Math.abs(curY - sy) <= 1.65) {
        return { ok: true, y: sy, floor: `FAC_${tag}_STAIR`, zone: `FAC_${tag}_STAIR`, floorNum: sy > yMid ? 2 : 1 };
      }
    }
    // Mid-Landing
    if (x >= stX1a + pad && x <= stX2b - pad && z >= stZS - 0.3 && z <= stZMidS - pad) {
      if (Math.abs(curY - yMid) <= 1.65) {
        return { ok: true, y: yMid, floor: `FAC_${tag}_STAIR`, zone: `FAC_${tag}_STAIR`, floorNum: 1 };
      }
    }
    // Flight 2 (East leg)
    if (x >= stX2a + pad && x <= stX2b - pad && z >= stZN - 0.6 && z <= stZS + 0.4) {
      const t = THREE.MathUtils.clamp((stZS - z) / (stZS - stZN), 0, 1);
      const sy = THREE.MathUtils.lerp(yMid, y2f, t);
      if (Math.abs(curY - sy) <= 1.65) {
        return { ok: true, y: sy, floor: `FAC_${tag}_STAIR`, zone: `FAC_${tag}_STAIR`, floorNum: 2 };
      }
    }
  } else {
    // Hall 1 (NE corner): Flight 1 goes North Z: -1755 -> -1771; Mid Z: -1776.5..-1771; Flight 2 goes South Z: -1771 -> -1755
    const stZS = z0 + 31.0;     // -1755.0
    const stZN = z0 + 15.0;     // -1771.0
    const stZMidN = z0 + 9.5;   // -1776.5
    if (x >= stX1a + pad && x <= stX1b - pad && z >= stZN - 0.4 && z <= stZS + 0.5) {
      const t = THREE.MathUtils.clamp((stZS - z) / (stZS - stZN), 0, 1);
      const sy = THREE.MathUtils.lerp(y1f, yMid, t);
      if (Math.abs(curY - sy) <= 1.65) {
        return { ok: true, y: sy, floor: `FAC_${tag}_STAIR`, zone: `FAC_${tag}_STAIR`, floorNum: sy > yMid ? 2 : 1 };
      }
    }
    if (x >= stX1a + pad && x <= stX2b - pad && z >= stZMidN + pad && z <= stZN + 0.3) {
      if (Math.abs(curY - yMid) <= 1.65) {
        return { ok: true, y: yMid, floor: `FAC_${tag}_STAIR`, zone: `FAC_${tag}_STAIR`, floorNum: 1 };
      }
    }
    if (x >= stX2a + pad && x <= stX2b - pad && z >= stZN - 0.4 && z <= stZS + 0.6) {
      const t = THREE.MathUtils.clamp((z - stZN) / (stZS - stZN), 0, 1);
      const sy = THREE.MathUtils.lerp(yMid, y2f, t);
      if (Math.abs(curY - sy) <= 1.65) {
        return { ok: true, y: sy, floor: `FAC_${tag}_STAIR`, zone: `FAC_${tag}_STAIR`, floorNum: 2 };
      }
    }
  }

  // 3) 1F OPEN ROLLING SHUTTER THRESHOLD + 1F HALL FLOOR
  if (Math.abs(curY - y1f) <= 1.55) {
    // Open Rolling Shutter Doorway (clean continuous transition exterior <-> 1F hall!)
    if (doorSide === 'N' && x >= doorX0 + 0.36 && x <= doorX1 - 0.36 && z >= z0 - 1.6 && z <= z0 + wt + 0.6) {
      const inside = z > z0 + 0.2;
      return {
        ok: true,
        y: inside ? y1f : getFactory3ExteriorY(x, z),
        floor: inside ? `FAC_${tag}_1F` : 'FAC_EXT',
        zone: inside ? `FAC_${tag}_1F` : 'FAC_EXT',
        floorNum: 1,
      };
    }
    if (doorSide === 'S' && x >= doorX0 + 0.36 && x <= doorX1 - 0.36 && z >= z1 - wt - 0.6 && z <= z1 + 1.6) {
      const inside = z < z1 - 0.2;
      return {
        ok: true,
        y: inside ? y1f : getFactory3ExteriorY(x, z),
        floor: inside ? `FAC_${tag}_1F` : 'FAC_EXT',
        zone: inside ? `FAC_${tag}_1F` : 'FAC_EXT',
        floorNum: 1,
      };
    }

    // 1F Hall Interior Floor (solid collision against interior concrete pillars & industrial machinery!)
    if (x >= x0 + wt + 0.36 && x <= x1 - wt - 0.36 && z >= z0 + wt + 0.36 && z <= z1 - wt - 0.36) {
      // Block clipping into low side of Flight 1 under-stair clearance
      if (stairEast && x >= stX1a - 0.3 && x <= stX1b + 0.3 && z >= z1 - 29.5 && z <= z1 - 19.0) return { ok: false };
      if (!stairEast && x >= stX1a - 0.3 && x <= stX1b + 0.3 && z >= z0 + 19.0 && z <= z0 + 29.5) return { ok: false };
      if (hitsSolidAABBs(x, z, y1f, aabbs, 0.38)) return { ok: false };
      return { ok: true, y: y1f, floor: `FAC_${tag}_1F`, zone: `FAC_${tag}_1F`, floorNum: 1 };
    }
  }

  return null;
}

function solveTrussTower(x, z, curY) {
  const { x0, x1, z0, z1 } = FAC_TWR;
  const pad = 0.36;
  const inFootprint = x >= x0 - 0.6 && x <= x1 + 0.6 && z >= z0 - 0.6 && z <= z1 + 0.6;
  if (!inFootprint) return null;

  // 5 switchback levels (18x18m, 6m/tier -> +30m walkable deck!):
  // lv=0 (+0->+6, N), lv=1 (+6->+12, S), lv=2 (+12->+18, N), lv=3 (+18->+24, S), lv=4 (+24->+30, N -> East top arrival!)
  for (let lv = 4; lv >= 0; lv--) {
    const yLo = FAC_GROUND_Y + lv * 6.0;
    const yHi = FAC_GROUND_Y + (lv + 1) * 6.0;
    const goingEast = (lv % 2 === 0);
    const fz0 = goingEast ? (z0 + 0.8 + pad) : (z1 - 5.8 + pad);
    const fz1 = goingEast ? (z0 + 5.8 - pad) : (z1 - 0.8 - pad);

    // Top Observation Deck at lv=4 (yHi = +30m, leaving North stair arrival slot open!)
    if (lv === 4 && Math.abs(curY - yHi) <= 1.65) {
      const onMainTop = x >= x0 + pad && x <= x1 - pad && z >= z0 + 5.8 + pad && z <= z1 - pad;
      const onEastCap = x >= x1 - 3.4 + pad && x <= x1 - pad && z >= z0 + pad && z <= z0 + 6.2;
      if (onMainTop || onEastCap) {
        return { ok: true, y: yHi, floor: 'FAC_TOWER', zone: 'FAC_TOWER', floorNum: 5 };
      }
    }
    // Intermediate Landing at yHi (lv=0..3, 3.4m wide!)
    if (lv < 4 && Math.abs(curY - yHi) <= 1.65) {
      const lx0 = goingEast ? (x1 - 3.4 + pad) : (x0 + pad);
      const lx1 = goingEast ? (x1 - pad)       : (x0 + 3.4 - pad);
      if (x >= lx0 && x <= lx1 && z >= z0 + pad && z <= z1 - pad) {
        return { ok: true, y: yHi, floor: 'FAC_TOWER', zone: 'FAC_TOWER', floorNum: lv + 2 };
      }
    }
    // Wide 5.0m Flight Steps (X: x0+3.4 .. x1-3.4 = 11.2m horizontal run)
    if (z >= fz0 && z <= fz1 && x >= x0 + 3.0 && x <= x1 - 3.0) {
      const t = goingEast
        ? THREE.MathUtils.clamp((x - (x0 + 3.4)) / 11.2, 0, 1)
        : THREE.MathUtils.clamp(((x1 - 3.4) - x) / 11.2, 0, 1);
      const sy = THREE.MathUtils.lerp(yLo, yHi, t);
      if (Math.abs(curY - sy) <= 1.75) {
        return { ok: true, y: sy, floor: 'FAC_TOWER', zone: 'FAC_TOWER', floorNum: lv + 1 };
      }
    }
  }

  // West ground entry doorway at lv=0 (X: x0-0.6..x0+3.6, Z: z0+1.16..z0+5.44)
  if (Math.abs(curY - FAC_GROUND_Y) <= 1.45 && x >= x0 - 0.6 && x <= x0 + 3.6 && z >= z0 + 1.16 && z <= z0 + 5.44) {
    const inside = x > x0 + 0.1;
    return {
      ok: true,
      y: FAC_GROUND_Y,
      floor: inside ? 'FAC_TOWER' : 'FAC_EXT',
      zone: inside ? 'FAC_TOWER' : 'FAC_EXT',
      floorNum: 1,
    };
  }

  // Outside entry / falling past railings -> solid block!
  return { ok: false };
}

export function solveFactory3Position(x, z, curY, meta) {
  const aabbs = meta && Array.isArray(meta.solidAABBs) ? meta.solidAABBs : [];

  // 1) SILO TOP WALKWAY (10m wide, +42.5m above ground — spanning all 6 front silos, strictly rail-guarded!)
  if (Math.abs(curY - FAC_SILO_TOP_Y) <= 1.65) {
    const onMainSiloWalk = x >= 767.45 && x <= 776.55 && z >= -1745.55 && z <= -1548.45;
    const onTopLink      = x >= 742.40 && x <= 768.00 && z >= -1634.55 && z <= -1627.45;
    if (onMainSiloWalk || onTopLink) {
      return { ok: true, y: FAC_SILO_TOP_Y, floor: 'FAC_SILO', zone: 'FAC_SILO_TOP', floorNum: 3 };
    }
  }

  // 2) SILO CONTINUOUS STAIR RAMP (7m wide! X: 742.40..748.60, Z: -1628.6..-1555.5, Y: +11.50m -> +42.50m!)
  if (x >= 742.40 && x <= 748.60 && z >= -1628.6 && z <= -1555.5) {
    const t = THREE.MathUtils.clamp((-1556.0 - z) / 72.0, 0, 1);
    const yRamp = THREE.MathUtils.lerp(FAC_H3.y2f, FAC_SILO_TOP_Y, t);
    if (Math.abs(curY - yRamp) <= 1.85) {
      return { ok: true, y: yRamp, floor: 'FAC_SILO', zone: 'FAC_SILO_STAIR', floorNum: t > 0.5 ? 3 : 2 };
    }
  }

  // 3) THICK 7.6m ELEVATED SILO BRIDGE + EAST BRIDGE LANDING (Y = FAC_H3.y2f = -7.40m, strictly rail-guarded!)
  if (Math.abs(curY - FAC_H3.y2f) <= 1.65) {
    const onBridge  = x >= FAC_H3.x1 - 0.9 && x <= 745.5 && z >= -1555.65 && z <= -1548.75;
    const onLanding = x >= 740.40 && x <= 749.60 && z >= -1556.60 && z <= -1547.40;
    if (onBridge || onLanding) {
      return { ok: true, y: FAC_H3.y2f, floor: 'FAC_BRIDGE', zone: 'FAC_BRIDGE', floorNum: 2 };
    }
  }

  // 4) CLIMBABLE 38m STEEL TRUSS TOWER (X: 650..668, Z: -1532..-1514, 30m deck!)
  const twrRes = solveTrussTower(x, z, curY);
  if (twrRes !== null) return twrRes;

  // 5) ENTERABLE HALL 3 (ЦЕХ №3) & HALL 1 (ЦЕХ №1)
  if (x >= FAC_H3.x0 - 0.5 && x <= FAC_H3.x1 + 1.0 && z >= FAC_H3.z0 - 1.7 && z <= FAC_H3.z1 + 0.5) {
    const h3 = solveHallInterior(x, z, curY, FAC_H3, 'H3', aabbs);
    if (h3 !== null) return h3;
    // Block passing through Hall 3 exterior walls / elevated void!
    if (x >= FAC_H3.x0 - 0.36 && x <= FAC_H3.x1 + 0.36 && z >= FAC_H3.z0 - 0.36 && z <= FAC_H3.z1 + 0.36) {
      return { ok: false };
    }
  }
  if (x >= FAC_H1.x0 - 0.5 && x <= FAC_H1.x1 + 0.5 && z >= FAC_H1.z0 - 0.5 && z <= FAC_H1.z1 + 1.7) {
    const h1 = solveHallInterior(x, z, curY, FAC_H1, 'H1', aabbs);
    if (h1 !== null) return h1;
    if (x >= FAC_H1.x0 - 0.36 && x <= FAC_H1.x1 + 0.36 && z >= FAC_H1.z0 - 0.36 && z <= FAC_H1.z1 + 0.36) {
      return { ok: false };
    }
  }

  // If player is high up (on elevated catwalk/bridge/silo/tower), NEVER teleport-drop them to ground!
  const extY = getFactory3ExteriorY(x, z);
  if (Math.abs(curY - extY) > 2.15) {
    return { ok: false };
  }

  // 6) OPEN FACTORY YARD & OUTER WINTER FOREST EXTERIOR (natural forest edge, NO tight invisible walls!)
  if (x < FAC_BOUNDS.minX || x > FAC_BOUNDS.maxX || z < FAC_BOUNDS.minZ || z > FAC_BOUNDS.maxZ) {
    return { ok: false };
  }

  // Station F bench & shelter rear wall solid footprint (prevents walking through/sinking into bench!)
  if (x >= 325.60 && x <= 327.05 && z >= FAC_ST_Z - 6.65 && z <= FAC_ST_Z - 2.80) {
    return { ok: false };
  }
  if (x >= 326.75 && x <= 327.55 && z >= FAC_ST_Z - 8.20 && z <= FAC_ST_Z - 1.10) {
    return { ok: false };
  }

  // Solid collision against ALL Factory No.3 exterior structures, Hall 2, Silos, Chimneys, Kilns, Cyclone, Freight Cars, Cars, Station Shelter!
  if (hitsSolidAABBs(x, z, extY, aabbs, 0.38)) {
    return { ok: false };
  }

  return { ok: true, y: extY, floor: 'FAC_EXT', zone: 'FAC_EXT', floorNum: 1 };
}

// Second-line camera anti-clipping clamp for Factory No.3 interiors & exterior structures!
export function clampCameraInsideFactory3(pos, py, zone, camBoxes) {
  if (zone === 'FAC_H3_1F' || zone === 'FAC_H3_STAIR' || zone === 'FAC_H3_2F') {
    const nearShutter = pos.x >= FAC_H3.doorX0 + 0.3 && pos.x <= FAC_H3.doorX1 - 0.3 && pos.z <= FAC_H3.z0 + 2.5 && py < FAC_H3.y1f + 4.5;
    const nearBridge  = pos.z >= -1555.65 && pos.z <= -1548.75 && pos.x >= FAC_H3.x1 - 2.8 && py > FAC_H3.y2f - 1.5;
    if (!nearShutter) pos.z = THREE.MathUtils.clamp(pos.z, FAC_H3.z0 + 1.28, FAC_H3.z1 - 1.28);
    else pos.z = Math.min(pos.z, FAC_H3.z1 - 1.28);
    if (!nearBridge) pos.x = THREE.MathUtils.clamp(pos.x, FAC_H3.x0 + 1.28, FAC_H3.x1 - 1.28);
    else pos.x = Math.max(pos.x, FAC_H3.x0 + 1.28);
    pos.y = THREE.MathUtils.clamp(pos.y, FAC_H3.y1f + 0.42, FAC_H3.y1f + FAC_H3.hWall - 2.5);
  } else if (zone === 'FAC_H1_1F' || zone === 'FAC_H1_STAIR' || zone === 'FAC_H1_2F') {
    const nearShutter = pos.x >= FAC_H1.doorX0 + 0.3 && pos.x <= FAC_H1.doorX1 - 0.3 && pos.z >= FAC_H1.z1 - 2.5 && py < FAC_H1.y1f + 4.5;
    if (!nearShutter) pos.z = THREE.MathUtils.clamp(pos.z, FAC_H1.z0 + 1.28, FAC_H1.z1 - 1.28);
    else pos.z = Math.max(pos.z, FAC_H1.z0 + 1.28);
    pos.x = THREE.MathUtils.clamp(pos.x, FAC_H1.x0 + 1.28, FAC_H1.x1 - 1.28);
    pos.y = THREE.MathUtils.clamp(pos.y, FAC_H1.y1f + 0.42, FAC_H1.y1f + FAC_H1.hWall - 2.5);
  } else {
    // Exterior, Bridge, Silo Walkway, Truss Tower: stay cleanly above terrain surface!
    const surfY = getFactory3ExteriorY(pos.x, pos.z);
    pos.y = Math.max(pos.y, surfY + 0.56);
  }

  // Push camera smoothly out of nearby solid Factory No.3 AABBs (32m spatial grid!)
  if (camBoxes && camBoxes.length > 0) {
    if (!camBoxes._grid || camBoxes._gridLen !== camBoxes.length) {
      camBoxes._gridLen = camBoxes.length;
      camBoxes._grid = buildSpatialGrid(camBoxes, (b) => ({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z }));
    }
    const m = 0.28;
    const nearby = querySpatialGrid(camBoxes._grid, pos.x, pos.z, m + 1.0);
    for (let i = 0; i < nearby.length; i++) {
      const b = nearby[i];
      if (pos.y < b.min.y - 0.35 || pos.y > b.max.y + 0.35) continue;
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
}

// ============================================================================
// CREATE FACTORY NO.3 LAZY-LOADED SYSTEM (GLB + META AABBs + INSTANCED TREES)
// ============================================================================
export function createFactory3System({ scene, loader, cameraColBoxes, losWallBoxes }) {
  let loadState = 'idle'; // 'idle' | 'loading' | 'loaded'
  let root = null;
  let meta = null;
  let treeInstanced = null;
  let treeTotalCount = 0;
  const treeChunks = []; // { mesh, cx, cz, radius }
  const facParts = {
    h3Int: [], h1Int: [], h3Shell: [], h1Shell: [],
    hall2: [], yardProps: [], freightCars: [], stationF: [],
    yardRoads: [], rails: [], cyclone: [], truss: [],
  };
  const camBoxes = [];

  function matDedupKey(m) {
    return `${m.name}|${m.color ? m.color.getHexString() : ''}|${m.map ? m.map.uuid : ''}|${m.normalMap ? m.normalMap.uuid : ''}|${m.roughnessMap ? m.roughnessMap.uuid : ''}|${m.roughness ?? ''}|${m.metalness ?? ''}|${m.vertexColors ? 1 : 0}|${m.transparent ? 1 : 0}|${m.opacity ?? 1}|${m.side ?? 0}|${m.depthWrite ? 1 : 0}`;
  }

  function registerMetaAABBs(data) {
    meta = data;
    camBoxes.length = 0;
    if (!data || !Array.isArray(data.solidAABBs)) return;
    for (const a of data.solidAABBs) {
      if (!a.camBlock) continue;
      const box = new THREE.Box3(
        new THREE.Vector3(a.minX, a.minY, a.minZ),
        new THREE.Vector3(a.maxX, a.maxY, a.maxZ)
      );
      camBoxes.push(box);
      if (cameraColBoxes) cameraColBoxes.push(box);
      if (losWallBoxes && !a.lowProp) losWallBoxes.push(box);
    }
  }

  const facReadyCallbacks = [];
  function flushFacReadyCallbacks() {
    while (facReadyCallbacks.length > 0) {
      const cb = facReadyCallbacks.shift();
      try { if (typeof cb === 'function') cb(); } catch (e) { console.warn('facReady callback warning:', e); }
    }
  }

  function ensureFactory3Loaded(onReady) {
    if (loadState === 'loaded') {
      if (typeof onReady === 'function') onReady();
      return;
    }
    if (typeof onReady === 'function') facReadyCallbacks.push(onReady);
    if (loadState !== 'idle') return;
    loadState = 'loading';

    // Load exact Blender-exported collision metadata JSON in parallel!
    fetch('./assets/factory3_meta.json?v=20261225a')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data) registerMetaAABBs(data); })
      .catch((err) => console.warn('factory3_meta.json warning:', err));

    loader.load('./assets/factory3_zone.glb?v=20270102v3', (gltf) => {
      root = gltf.scene;
      root.updateMatrixWorld(true);
      const bareTreeNodes = [];
      const sharedMats = new Map();
      const tmpBox = new THREE.Box3();
      const tmpSph = new THREE.Sphere();
      for (const k of Object.keys(facParts)) facParts[k].length = 0;
      treeChunks.length = 0;

      root.traverse((obj) => {
        if (obj.isMesh && obj.name.startsWith('Factory3_BareTree_')) {
          bareTreeNodes.push(obj);
          return;
        }
        if (!obj.isMesh) return;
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
          if (m.name === 'Mat_Fac_GlassDirty') {
            m.transparent = true; m.opacity = 0.78; m.depthWrite = false; m.side = THREE.DoubleSide;
            m.color.setRGB(0.84, 0.86, 0.84);
          }
          if (m.name === 'Mat_Fac_GlassYellow') {
            m.transparent = true; m.opacity = 0.80; m.depthWrite = false; m.side = THREE.DoubleSide;
            m.color.setRGB(0.86, 0.85, 0.80);
          }
          if (m.name && m.name.startsWith('Mat_Fac_Sign')) {
            m.side = THREE.FrontSide;
          }
          if (m.name === 'Mat_Fac_SnowYard') {
            // Neutral overcast cold gray snow (weak mottling, zero ash-green cast!)
            m.color.setRGB(1.02, 1.00, 1.00);
          }
          const dk = matDedupKey(m);
          if (sharedMats.has(dk)) {
            const shared = sharedMats.get(dk);
            if (Array.isArray(obj.material)) obj.material[mi] = shared;
            else obj.material = shared;
          } else {
            sharedMats.set(dk, m);
          }
        }
        const nm = obj.name || (obj.parent && obj.parent.name) || '';
        if (nm.includes('Hall3_CatwalkStairs') || nm.includes('Hall3_Skeleton')) facParts.h3Int.push(obj);
        else if (nm.includes('Hall1_CatwalkStairs') || nm.includes('Hall1_Skeleton')) facParts.h1Int.push(obj);
        else if (nm.includes('Hall3_Shell')) facParts.h3Shell.push(obj);
        else if (nm.includes('Hall1_Shell')) facParts.h1Shell.push(obj);
        else if (nm.includes('Hall2')) facParts.hall2.push(obj);
        else if (nm.includes('YardProps')) facParts.yardProps.push(obj);
        else if (nm.includes('FreightCars')) facParts.freightCars.push(obj);
        else if (nm.includes('StationF')) facParts.stationF.push(obj);
        else if (nm.includes('YardRoads')) facParts.yardRoads.push(obj);
        else if (nm.includes('TramAndSidingRails')) facParts.rails.push(obj);
        else if (nm.includes('CycloneTower')) facParts.cyclone.push(obj);
        else if (nm.includes('TrussTower')) facParts.truss.push(obj);
        // Compute tight bounding sphere for reliable frustum culling!
        if (obj.geometry && !obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
      });

      // Split ~235 bare winter trees into 4 spatial quadrants with frustumCulled=true + accurate bounding spheres!
      if (bareTreeNodes.length > 0) {
        const srcGeo = bareTreeNodes[0].geometry;
        const srcMat = bareTreeNodes[0].material;
        const buckets = [[], [], [], []];
        const tp = new THREE.Vector3();
        for (let i = 0; i < bareTreeNodes.length; i++) {
          const nd = bareTreeNodes[i];
          tp.setFromMatrixPosition(nd.matrixWorld);
          const qi = (tp.x >= 560.0 ? 1 : 0) + (tp.z >= -1650.0 ? 2 : 0);
          buckets[qi].push(nd);
        }
        treeTotalCount = bareTreeNodes.length;
        for (let qi = 0; qi < 4; qi++) {
          const list = buckets[qi];
          if (list.length === 0) continue;
          const inst = new THREE.InstancedMesh(srcGeo, srcMat, list.length);
          inst.name = `Factory3_BareTrees_Q${qi}`;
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
          if (!treeInstanced) treeInstanced = inst;
          if (inst.boundingSphere) {
            tmpSph.copy(inst.boundingSphere);
            treeChunks.push({ mesh: inst, cx: tmpSph.center.x, cz: tmpSph.center.z, radius: tmpSph.radius });
          } else {
            tmpBox.setFromObject(inst);
            tmpBox.getBoundingSphere(tmpSph);
            treeChunks.push({ mesh: inst, cx: tmpSph.center.x, cz: tmpSph.center.z, radius: tmpSph.radius });
          }
        }
      }

      scene.add(root);
      loadState = 'loaded';
      flushFacReadyCallbacks();
    }, undefined, (err) => {
      console.warn('factory3_zone.glb load warning:', err);
      loadState = 'idle';
      facReadyCallbacks.length = 0;
    });
  }

  function setListVisible(arr, v) {
    for (let i = 0; i < arr.length; i++) arr[i].visible = v;
  }

  function updateFactory3Culling(playerZone, playerZ, tram, playerX = 410.0) {
    if (!root) return;
    const tramNearFac = !!(tram && tram.playerOnboard && (
      tram.currentStop === 1 || tram.targetStop === 1 ||
      (tram.z <= -1315.0 && tram.z >= -2200.0)
    ));
    const inFac = isFactory3Zone(playerZone) || (playerZ <= -1315.0 && playerZ >= -2200.0) || tramNearFac;
    root.visible = inFac;
    if (!inFac) return;

    const inH3 = playerZone === 'FAC_H3_1F' || playerZone === 'FAC_H3_STAIR' || playerZone === 'FAC_H3_2F';
    const inH1 = playerZone === 'FAC_H1_1F' || playerZone === 'FAC_H1_STAIR' || playerZone === 'FAC_H1_2F';
    // Show hall interior catwalks/skeletons when inside OR approaching shutter doorway (zero pop-in!)
    const nearH3Door = playerX >= FAC_H3.doorX0 - 28 && playerX <= FAC_H3.doorX1 + 28 && playerZ >= FAC_H3.z0 - 34 && playerZ <= FAC_H3.z1 + 12;
    const nearH1Door = playerX >= FAC_H1.doorX0 - 28 && playerX <= FAC_H1.doorX1 + 28 && playerZ >= FAC_H1.z0 - 12 && playerZ <= FAC_H1.z1 + 34;

    setListVisible(facParts.h3Int, inH3 || nearH3Door);
    setListVisible(facParts.h1Int, inH1 || nearH1Door);
    setListVisible(facParts.h3Shell, true);
    setListVisible(facParts.h1Shell, true);
    setListVisible(facParts.hall2, !(inH3 || inH1));
    setListVisible(facParts.stationF, !(inH3 || inH1));
    setListVisible(facParts.yardProps, !(inH3 || inH1));
    setListVisible(facParts.yardRoads, !(inH3 || inH1));
    setListVisible(facParts.freightCars, !inH3);
    setListVisible(facParts.rails, !(inH3 || inH1));
    setListVisible(facParts.cyclone, !inH1);
    setListVisible(facParts.truss, !inH1);

    // Distance/indoor culling on Factory No.3 bare tree quadrant InstancedMeshes!
    const maxTreeDraw = (inH3 || inH1) ? 260.0 : 420.0;
    for (let i = 0; i < treeChunks.length; i++) {
      const tc = treeChunks[i];
      const d = Math.hypot(tc.cx - playerX, tc.cz - playerZ) - tc.radius;
      tc.mesh.visible = d <= maxTreeDraw;
    }
  }

  return {
    ensureFactory3Loaded,
    updateFactory3Culling,
    getMeta: () => meta,
    getCamBoxes: () => camBoxes,
    isLoaded: () => loadState === 'loaded',
    isMetaLoaded: () => !!meta,
    getRoot: () => root,
    getTreeCount: () => treeTotalCount,
  };
}
