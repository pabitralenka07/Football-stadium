import { BlockData, SeatData, SkyboxSeat, StandId, StandSummary, TierId } from '../types/stadium';

const SUPERELLIPSE_EXP = 0.86;

/**
 * Parameterize a stadium-oval point at angle `theta` and radial offset `radialOffset`
 * outside the inner bowl rim (rx=47, rz=65).
 */
export function stadiumOvalPoint(
  theta: number,
  rx: number,
  rz: number,
): { x: number; z: number; nx: number; nz: number } {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const x = rx * Math.sign(cosT) * Math.pow(Math.abs(cosT), SUPERELLIPSE_EXP);
  const z = rz * Math.sign(sinT) * Math.pow(Math.abs(sinT), SUPERELLIPSE_EXP);

  // Approximate inward normal (pointing toward pitch center, weighted by aspect)
  const gx = (Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 - SUPERELLIPSE_EXP)) / rx;
  const gz = (Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 - SUPERELLIPSE_EXP)) / rz;
  const len = Math.hypot(gx, gz) || 1;
  return { x, z, nx: -gx / len, nz: -gz / len };
}

/** Deterministic PRNG so seat availability and trees stay consistent across reloads */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const STAND_LABELS: Record<StandId, string> = {
  north: 'North Stand',
  east: 'East Stand',
  south: 'South Stand',
  west: 'West Stand',
};

const STAND_CENTERS: Record<StandId, number> = {
  north: (3 * Math.PI) / 2,
  west: Math.PI,
  south: Math.PI / 2,
  east: 0,
};

function getSectorStand(sectorIndex: number): StandId {
  if (sectorIndex < 8) return 'north';
  if (sectorIndex < 16) return 'west';
  if (sectorIndex < 24) return 'south';
  return 'east';
}

function getSectorThetaRange(sectorIndex: number): [number, number] {
  // Sector 0 starts at 7*PI/4 and steps clockwise-in-angle (descending theta)
  // Wait: let's step from 7*PI/4 down to 5*PI/4 for North (0..7),
  // 5*PI/4 down to 3*PI/4 for West (8..15),
  // 3*PI/4 down to 1*PI/4 for South (16..23),
  // 1*PI/4 down to -1*PI/4 for East (24..31).
  // That puts Block 107 on North Stand and Block 231 on East Stand!
  const step = (Math.PI * 2) / 32;
  const start = (7 * Math.PI) / 4 - sectorIndex * step;
  const end = start - step;
  return [end, start];
}

function getBlockPrice(stand: StandId, tier: TierId, localIdx: number): number {
  const isCenter = localIdx >= 2 && localIdx <= 5;
  if (tier === 'upper') {
    if ((stand === 'east' || stand === 'west') && isCenter) return 2000;
    return 1500;
  }
  // Lower tier
  if (stand === 'east' || stand === 'west') {
    return isCenter ? 4500 : 3500;
  }
  // North / South lower tier
  return isCenter ? 2500 : 2000;
}

function getBlockGate(stand: StandId, localIdx: number): string {
  const prefix = stand[0].toUpperCase();
  const gateNum = Math.floor(localIdx / 2) + 1;
  return `${prefix}${gateNum}`;
}

export interface StadiumData {
  blocks: BlockData[];
  blockMap: Map<string, BlockData>;
  standSummaries: Record<StandId, StandSummary>;
  totalSeats: number;
  skybox: SkyboxSeat;
}

let cachedStadiumData: StadiumData | null = null;

export function getStadiumData(): StadiumData {
  if (cachedStadiumData) return cachedStadiumData;

  const rand = mulberry32(20260523);
  const blocks: BlockData[] = [];
  const blockMap = new Map<string, BlockData>();
  let totalSeats = 0;

  const standStats: Record<StandId, { free: number; total: number; minPrice: number }> = {
    north: { free: 0, total: 0, minPrice: Infinity },
    east: { free: 0, total: 0, minPrice: Infinity },
    south: { free: 0, total: 0, minPrice: Infinity },
    west: { free: 0, total: 0, minPrice: Infinity },
  };

  const tiers: { id: TierId; rows: number; baseRx: number; baseRz: number; baseY: number; stepR: number; stepY: number; baseNum: number }[] = [
    {
      id: 'lower',
      rows: 16,
      baseRx: 47.5,
      baseRz: 65.5,
      baseY: 2.2,
      stepR: 0.9,
      stepY: 0.66,
      baseNum: 101,
    },
    {
      id: 'upper',
      rows: 22,
      baseRx: 64.5,
      baseRz: 82.5,
      baseY: 17.4,
      stepR: 0.88,
      stepY: 0.82,
      baseNum: 201,
    },
  ];

  for (let sectorIndex = 0; sectorIndex < 32; sectorIndex++) {
    const stand = getSectorStand(sectorIndex);
    const localIdx = sectorIndex % 8;
    const [thetaMin, thetaMax] = getSectorThetaRange(sectorIndex);
    const midTheta = (thetaMin + thetaMax) * 0.5;
    // Leave small staircase margin on both sides of the sector
    const margin = 0.011;
    const usableMin = thetaMin + margin;
    const usableMax = thetaMax - margin;

    for (const tierCfg of tiers) {
      const blockNumber = tierCfg.baseNum + sectorIndex;
      const blockId = String(blockNumber);
      const price = getBlockPrice(stand, tierCfg.id, localIdx);
      const gate = getBlockGate(stand, localIdx);

      const seats: SeatData[] = [];
      let freeCount = 0;
      let sumX = 0;
      let sumY = 0;
      let sumZ = 0;

      for (let r = 0; r < tierCfg.rows; r++) {
        const rowNum = r + 1;
        const rx = tierCfg.baseRx + r * tierCfg.stepR;
        const rz = tierCfg.baseRz + r * tierCfg.stepR;
        const y = tierCfg.baseY + r * tierCfg.stepY;

        // Estimate arc width at this row so seats maintain consistent ~0.58m spacing
        const pA = stadiumOvalPoint(usableMin, rx, rz);
        const pB = stadiumOvalPoint(usableMax, rx, rz);
        const chord = Math.hypot(pB.x - pA.x, pB.z - pA.z);
        const seatsInRow = Math.max(16, Math.round(chord / 0.57));

        for (let s = 0; s < seatsInRow; s++) {
          const t = seatsInRow === 1 ? 0.5 : s / (seatsInRow - 1);
          const theta = usableMax - t * (usableMax - usableMin);
          const pt = stadiumOvalPoint(theta, rx, rz);

          // ~30% taken, clustered slightly in realistic groups of 2-4
          const clusterNoise = Math.sin(r * 1.7 + s * 0.45 + sectorIndex) * 0.08;
          const taken = rand() + clusterNoise < 0.295;
          if (!taken) freeCount++;

          const rotationY = Math.atan2(pt.nx, pt.nz);
          const seatNumber = s + 1;

          seats.push({
            id: `${blockId}-${rowNum}-${seatNumber}`,
            stand,
            tier: tierCfg.id,
            blockId,
            blockNumber,
            row: rowNum,
            seatNumber,
            price,
            gate,
            taken,
            position: [pt.x, y, pt.z],
            rotationY,
            pitchCenterDir: [pt.nx, 0, pt.nz],
            indexInBlock: seats.length,
          });

          sumX += pt.x;
          sumY += y;
          sumZ += pt.z;
        }
      }

      const count = seats.length;
      const cx = sumX / count;
      const cy = sumY / count;
      const cz = sumZ / count;
      const centerPt = stadiumOvalPoint(
        midTheta,
        tierCfg.baseRx + (tierCfg.rows * 0.5) * tierCfg.stepR,
        tierCfg.baseRz + (tierCfg.rows * 0.5) * tierCfg.stepR,
      );

      // Camera positioned above and slightly forward toward the pitch, looking back at block center
      const camDist = tierCfg.id === 'lower' ? 18 : 22;
      const camHeight = tierCfg.id === 'lower' ? cy + 8.5 : cy + 10.5;
      const camPos: [number, number, number] = [
        cx + centerPt.nx * camDist,
        camHeight,
        cz + centerPt.nz * camDist,
      ];

      const blockData: BlockData = {
        id: blockId,
        blockNumber,
        sectorIndex,
        stand,
        tier: tierCfg.id,
        price,
        gate,
        seats,
        freeCount,
        center: [cx, cy, cz],
        inwardNormal: [centerPt.nx, 0, centerPt.nz],
        cameraPos: camPos,
        cameraTarget: [cx, cy - 0.5, cz],
        boundingRadius: 16,
      };

      blocks.push(blockData);
      blockMap.set(blockId, blockData);
      totalSeats += count;

      standStats[stand].free += freeCount;
      standStats[stand].total += count;
      standStats[stand].minPrice = Math.min(standStats[stand].minPrice, price);
    }
  }

  // Stand camera poses: positioned just past center circle on the opposite side looking at the stand
  const standSummaries = {} as Record<StandId, StandSummary>;
  (Object.keys(STAND_LABELS) as StandId[]).forEach((stand) => {
    const theta = STAND_CENTERS[stand];
    const pt = stadiumOvalPoint(theta, 62, 80);
    const camPos: [number, number, number] = [
      pt.nx * 14,
      29,
      pt.nz * 14,
    ];
    const camTarget: [number, number, number] = [
      pt.x * 0.9,
      13,
      pt.z * 0.9,
    ];

    standSummaries[stand] = {
      id: stand,
      label: STAND_LABELS[stand],
      freeCount: standStats[stand].free,
      totalCount: standStats[stand].total,
      minPrice: standStats[stand].minPrice,
      cameraPos: camPos,
      cameraTarget: camTarget,
    };
  });

  // Hospitality Skybox 18 on the East-North-East ring
  const skyTheta = -0.18;
  const skyPt = stadiumOvalPoint(skyTheta, 62.5, 80.5);
  const skybox: SkyboxSeat = {
    id: 'skybox-18',
    label: 'Skybox 18',
    rowLabel: 'Front row',
    seatNumber: 6,
    price: 12500,
    gate: 'VIP E2',
    cameraPos: [skyPt.x + skyPt.nx * 1.4, 15.2, skyPt.z + skyPt.nz * 1.4],
    cameraTarget: [0, 1.5, 0],
  };

  cachedStadiumData = {
    blocks,
    blockMap,
    standSummaries,
    totalSeats,
    skybox,
  };

  return cachedStadiumData;
}
