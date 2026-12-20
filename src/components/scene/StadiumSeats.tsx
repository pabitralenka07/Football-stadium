import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BlockData, DevicePreset, FlowMode, SeatData, StandId } from '../../types/stadium';
import {
  createHighDetailSeatGeometry,
  createLowPolySeatGeometry,
  createSeatPedestalGeometry,
} from '../../utils/seatGeometry';

interface StadiumSeatsProps {
  blocks: BlockData[];
  mode: FlowMode;
  preset: DevicePreset;
  hoveredStand: StandId | null;
  selectedStand: StandId | null;
  hoveredBlockId: string | null;
  selectedBlockId: string | null;
  hoveredSeat: SeatData | null;
  selectedSeat: SeatData | null;
  confirmedSeatIds: Set<string>;
  onHoverStand: (stand: StandId | null) => void;
  onSelectStand: (stand: StandId) => void;
  onHoverBlock: (block: BlockData | null) => void;
  onSelectBlock: (block: BlockData) => void;
  onHoverSeat: (seat: SeatData | null) => void;
  onSelectSeat: (seat: SeatData) => void;
}

const COLOR_FREE_RED = new THREE.Color('#c82829');
const COLOR_HOVER_STAND_RED = new THREE.Color('#ef4444');
const COLOR_TAKEN_BLUE = new THREE.Color('#1d4ed8');
const COLOR_ACTIVE_ORANGE = new THREE.Color('#e67717');
const COLOR_HOVER_ORANGE = new THREE.Color('#fb923c');
const COLOR_CHOSEN_ORANGE = new THREE.Color('#f25c19');
const COLOR_MUTED_WHITE = new THREE.Color('#e2e8f0');
const COLOR_MUTED_TAKEN = new THREE.Color('#94a3b8');

export function StadiumSeats({
  blocks,
  mode,
  preset,
  hoveredStand,
  selectedStand,
  hoveredBlockId,
  selectedBlockId,
  hoveredSeat,
  selectedSeat,
  confirmedSeatIds,
  onHoverStand,
  onSelectStand,
  onHoverBlock,
  onSelectBlock,
  onHoverSeat,
  onSelectSeat,
}: StadiumSeatsProps) {
  const { invalidate, gl } = useThree();
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

  const lowPolyGeo = useMemo(() => createLowPolySeatGeometry(), []);
  const highDetailGeo = useMemo(() => createHighDetailSeatGeometry(), []);
  const pedestalGeo = useMemo(() => createSeatPedestalGeometry(), []);

  useEffect(() => {
    return () => {
      lowPolyGeo.dispose();
      highDetailGeo.dispose();
      pedestalGeo.dispose();
    };
  }, [lowPolyGeo, highDetailGeo, pedestalGeo]);

  useEffect(() => {
    const dom = gl.domElement;
    const onDown = (e: PointerEvent) => {
      pointerDownPos.current = { x: e.clientX, y: e.clientY };
    };
    dom.addEventListener('pointerdown', onDown, { passive: true });
    return () => dom.removeEventListener('pointerdown', onDown);
  }, [gl]);

  const isTapOrClick = (e: ThreeEvent<MouseEvent>) => {
    if (!pointerDownPos.current) return true;
    const dist = Math.hypot(
      e.nativeEvent.clientX - pointerDownPos.current.x,
      e.nativeEvent.clientY - pointerDownPos.current.y,
    );
    return dist < 7;
  };

  return (
    <group>
      {blocks.map((block) => {
        const isActiveBlock =
          (mode === 'BLOCK' || mode === 'SEAT') && block.id === selectedBlockId;

        return (
          <SeatBlockMesh
            key={block.id}
            block={block}
            isActiveBlock={isActiveBlock}
            mode={mode}
            preset={preset}
            isStandHovered={mode === 'AERIAL' && hoveredStand === block.stand}
            isBlockHovered={
              (mode === 'STAND' || mode === 'BLOCK') && hoveredBlockId === block.id
            }
            isStandSelected={selectedStand === block.stand}
            hoveredSeatId={hoveredSeat?.id ?? null}
            selectedSeatId={selectedSeat?.id ?? null}
            confirmedSeatIds={confirmedSeatIds}
            lowPolyGeo={lowPolyGeo}
            highDetailGeo={highDetailGeo}
            pedestalGeo={pedestalGeo}
            invalidate={invalidate}
            onPointerMove={(seatIdx) => {
              if (preset.isMobile) return;
              if (mode === 'AERIAL') {
                onHoverStand(block.stand);
              } else if (mode === 'STAND') {
                if (block.stand === selectedStand) {
                  onHoverBlock(block);
                } else {
                  onHoverBlock(null);
                }
              } else if (mode === 'BLOCK') {
                if (block.id === selectedBlockId && seatIdx !== undefined) {
                  const seat = block.seats[seatIdx];
                  onHoverSeat(seat ?? null);
                } else {
                  onHoverSeat(null);
                  onHoverBlock(block);
                }
              }
            }}
            onPointerOut={() => {
              if (preset.isMobile) return;
              if (mode === 'AERIAL') onHoverStand(null);
              if (mode === 'STAND') onHoverBlock(null);
              if (mode === 'BLOCK') {
                onHoverSeat(null);
                onHoverBlock(null);
              }
            }}
            onClick={(e, seatIdx) => {
              e.stopPropagation();
              if (!isTapOrClick(e)) return;

              if (mode === 'AERIAL') {
                if (preset.isMobile && hoveredStand !== block.stand) {
                  onHoverStand(block.stand);
                } else {
                  onSelectStand(block.stand);
                }
                return;
              }

              if (mode === 'STAND') {
                if (block.stand !== selectedStand) {
                  // Clicking another stand's seats switches or selects block directly
                  onSelectBlock(block);
                  return;
                }
                if (preset.isMobile && hoveredBlockId !== block.id) {
                  onHoverBlock(block);
                } else {
                  onSelectBlock(block);
                }
                return;
              }

              if (mode === 'BLOCK') {
                if (block.id !== selectedBlockId) {
                  // Clicking an adjacent block jumps to that block (per screenshot hint)
                  onSelectBlock(block);
                  return;
                }
                if (seatIdx !== undefined) {
                  const seat = block.seats[seatIdx];
                  if (!seat) return;
                  const isTaken = seat.taken || confirmedSeatIds.has(seat.id);
                  if (isTaken) {
                    onHoverSeat(seat);
                    return;
                  }
                  if (preset.isMobile && hoveredSeat?.id !== seat.id) {
                    onHoverSeat(seat);
                  } else {
                    onSelectSeat(seat);
                  }
                }
              }
            }}
          />
        );
      })}
    </group>
  );
}

interface SeatBlockMeshProps {
  block: BlockData;
  isActiveBlock: boolean;
  mode: FlowMode;
  preset: DevicePreset;
  isStandHovered: boolean;
  isBlockHovered: boolean;
  isStandSelected: boolean;
  hoveredSeatId: string | null;
  selectedSeatId: string | null;
  confirmedSeatIds: Set<string>;
  lowPolyGeo: THREE.BufferGeometry;
  highDetailGeo: THREE.BufferGeometry;
  pedestalGeo: THREE.BufferGeometry;
  invalidate: () => void;
  onPointerMove: (seatIdx: number | undefined) => void;
  onPointerOut: () => void;
  onClick: (e: ThreeEvent<MouseEvent>, seatIdx: number | undefined) => void;
}

function SeatBlockMesh({
  block,
  isActiveBlock,
  mode,
  preset,
  isStandHovered,
  isBlockHovered,
  hoveredSeatId,
  selectedSeatId,
  confirmedSeatIds,
  lowPolyGeo,
  highDetailGeo,
  pedestalGeo,
  invalidate,
  onPointerMove,
  onPointerOut,
  onClick,
}: SeatBlockMeshProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const pedestalRef = useRef<THREE.InstancedMesh>(null);
  const count = block.seats.length;

  // Populate transforms whenever geometry mode (low vs high detail) mounts/updates
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const seat = block.seats[i];
      dummy.position.set(seat.position[0], seat.position[1], seat.position[2]);
      dummy.rotation.set(0, seat.rotationY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (pedestalRef.current) {
        pedestalRef.current.setMatrixAt(i, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();

    if (pedestalRef.current) {
      pedestalRef.current.instanceMatrix.needsUpdate = true;
      pedestalRef.current.computeBoundingBox();
      pedestalRef.current.computeBoundingSphere();
    }
    invalidate();
  }, [block, count, isActiveBlock, invalidate]);

  // Repaint instance colors when selection/hover state changes
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < count; i++) {
      const seat = block.seats[i];
      const isTaken = seat.taken || confirmedSeatIds.has(seat.id);
      let c = COLOR_FREE_RED;

      if (isActiveBlock) {
        if (mode === 'SEAT') {
          if (seat.id === selectedSeatId) {
            c = COLOR_CHOSEN_ORANGE;
          } else if (isTaken) {
            c = COLOR_MUTED_TAKEN;
          } else {
            c = COLOR_MUTED_WHITE;
          }
        } else {
          // BLOCK mode
          if (isTaken) {
            c = COLOR_TAKEN_BLUE;
          } else if (seat.id === hoveredSeatId) {
            c = COLOR_HOVER_ORANGE;
          } else {
            c = COLOR_ACTIVE_ORANGE;
          }
        }
      } else {
        if (isTaken) {
          c = COLOR_TAKEN_BLUE;
        } else if (isBlockHovered) {
          c = COLOR_ACTIVE_ORANGE;
        } else if (isStandHovered) {
          c = COLOR_HOVER_STAND_RED;
        } else {
          c = COLOR_FREE_RED;
        }
      }

      mesh.setColorAt(i, c);
    }

    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    invalidate();
  }, [
    block,
    count,
    isActiveBlock,
    mode,
    isStandHovered,
    isBlockHovered,
    hoveredSeatId,
    selectedSeatId,
    confirmedSeatIds,
    invalidate,
  ]);

  return (
    <group>
      <instancedMesh
        key={isActiveBlock ? 'hi' : 'lo'}
        ref={meshRef}
        args={[isActiveBlock ? highDetailGeo : lowPolyGeo, undefined, count]}
        castShadow={isActiveBlock || preset.isHQ}
        receiveShadow
        onPointerMove={(e) => {
          e.stopPropagation();
          onPointerMove(e.instanceId);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onPointerOut();
        }}
        onClick={(e) => onClick(e, e.instanceId)}
      >
        <meshStandardMaterial
          color="#ffffff"
          roughness={isActiveBlock ? 0.32 : 0.52}
          metalness={isActiveBlock ? 0.08 : 0.02}
        />
      </instancedMesh>

      {isActiveBlock && (
        <instancedMesh
          ref={pedestalRef}
          args={[pedestalGeo, undefined, count]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.3} />
        </instancedMesh>
      )}
    </group>
  );
}
