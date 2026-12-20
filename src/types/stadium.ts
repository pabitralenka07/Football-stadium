export type StandId = 'north' | 'east' | 'south' | 'west';

export type TierId = 'lower' | 'upper';

export type FlowMode =
  | 'AERIAL'
  | 'STAND'
  | 'BLOCK'
  | 'SEAT'
  | 'VIEW'
  | 'SKYBOX'
  | 'CONFIRM';

export interface SeatData {
  /** Global unique seat id, e.g. "107-12-19" */
  id: string;
  stand: StandId;
  tier: TierId;
  blockId: string;
  blockNumber: number;
  row: number;
  seatNumber: number;
  price: number;
  gate: string;
  taken: boolean;
  /** World position of the seat base */
  position: [number, number, number];
  /** Y-axis rotation (radians) so the seat faces the pitch */
  rotationY: number;
  /** Slight tilt backward for realistic stadium rake */
  pitchCenterDir: [number, number, number];
  /** Index inside its parent block's seat array */
  indexInBlock: number;
}

export interface BlockData {
  id: string;
  blockNumber: number;
  sectorIndex: number; // 0..31
  stand: StandId;
  tier: TierId;
  price: number;
  gate: string;
  seats: SeatData[];
  freeCount: number;
  /** Representative world center of the block */
  center: [number, number, number];
  /** Normal pointing inward toward the pitch */
  inwardNormal: [number, number, number];
  /** Ideal camera position & lookAt when viewing this block */
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  /** Bounding sphere radius for culling/hit-testing */
  boundingRadius: number;
}

export interface StandSummary {
  id: StandId;
  label: string;
  freeCount: number;
  totalCount: number;
  minPrice: number;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface DevicePreset {
  isMobile: boolean;
  isLowEnd: boolean;
  isHQ: boolean;
  dpr: number;
  minDpr: number;
  shadowMapSize: number;
  antialias: boolean;
  maxLiveScreens: number;
  glassBlur: boolean;
}

export interface SkyboxSeat {
  id: string;
  label: string;
  rowLabel: string;
  seatNumber: number;
  price: number;
  gate: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}
