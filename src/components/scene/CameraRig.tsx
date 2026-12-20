import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { BlockData, FlowMode, SeatData, SkyboxSeat, StandId, StandSummary } from '../../types/stadium';

export const AERIAL_POSE = {
  position: [0, 152, 165] as [number, number, number],
  target: [0, 8, 0] as [number, number, number],
};

interface CameraRigProps {
  mode: FlowMode;
  selectedStand: StandId | null;
  selectedBlock: BlockData | null;
  selectedSeat: SeatData | null;
  standSummaries: Record<StandId, StandSummary>;
  skybox: SkyboxSeat;
  onSceneReady: () => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function CameraRig({
  mode,
  selectedStand,
  selectedBlock,
  selectedSeat,
  standSummaries,
  skybox,
  onSceneReady,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, gl, scene, invalidate } = useThree();
  const compiledRef = useRef(false);
  const readyDoneRef = useRef(false);
  const onSceneReadyRef = useRef(onSceneReady);
  onSceneReadyRef.current = onSceneReady;

  const [isFlying, setIsFlying] = useState(false);

  const flightRef = useRef<{
    active: boolean;
    elapsed: number;
    duration: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    currentTarget: THREE.Vector3;
    fromFov: number;
    toFov: number;
  }>({
    active: false,
    elapsed: 0,
    duration: 1.0,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(...AERIAL_POSE.position),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(...AERIAL_POSE.target),
    currentTarget: new THREE.Vector3(...AERIAL_POSE.target),
    fromFov: 44,
    toFov: 44,
  });

  // Pre-compile shaders once and reliably signal ready (StrictMode-safe)
  useEffect(() => {
    if (!compiledRef.current) {
      compiledRef.current = true;
      try {
        gl.compile(scene, camera);
      } catch {
        // Safe fallback if compile isn't supported
      }
    }
    invalidate();

    if (readyDoneRef.current) return;
    const timer = window.setTimeout(() => {
      readyDoneRef.current = true;
      onSceneReadyRef.current();
    }, 300);
    return () => clearTimeout(timer);
  }, [gl, scene, camera, invalidate]);

  // Trigger camera flight whenever navigation state changes
  useEffect(() => {
    let targetPos: [number, number, number] = AERIAL_POSE.position;
    let targetLook: [number, number, number] = AERIAL_POSE.target;
    let duration = 1.05;
    let nextFov = 44;

    if (mode === 'AERIAL' || mode === 'CONFIRM') {
      targetPos = AERIAL_POSE.position;
      targetLook = AERIAL_POSE.target;
      duration = 1.1;
    } else if (mode === 'STAND' && selectedStand) {
      const summary = standSummaries[selectedStand];
      targetPos = summary.cameraPos;
      targetLook = summary.cameraTarget;
      duration = 0.95;
    } else if (mode === 'BLOCK' && selectedBlock) {
      targetPos = selectedBlock.cameraPos;
      targetLook = selectedBlock.cameraTarget;
      duration = 0.9;
    } else if (mode === 'SEAT' && selectedSeat) {
      const [sx, sy, sz] = selectedSeat.position;
      const [nx, , nz] = selectedSeat.pitchCenterDir;
      targetPos = [sx + nx * 3.1, sy + 1.9, sz + nz * 3.1];
      targetLook = [sx, sy + 0.45, sz];
      duration = 0.75;
    } else if (mode === 'VIEW' && selectedSeat) {
      const [sx, sy, sz] = selectedSeat.position;
      const [nx, , nz] = selectedSeat.pitchCenterDir;
      const eyeX = sx + nx * 0.35;
      const eyeY = sy + 1.28;
      const eyeZ = sz + nz * 0.35;
      const toCenter = new THREE.Vector3(0 - eyeX, 1.5 - eyeY, 0 - eyeZ).normalize();
      targetPos = [eyeX, eyeY, eyeZ];
      targetLook = [eyeX + toCenter.x * 0.25, eyeY + toCenter.y * 0.25, eyeZ + toCenter.z * 0.25];
      duration = 0.85;
      nextFov = 54;
    } else if (mode === 'SKYBOX') {
      const [kx, ky, kz] = skybox.cameraPos;
      const toCenter = new THREE.Vector3(0 - kx, 1.5 - ky, 0 - kz).normalize();
      targetPos = [kx, ky, kz];
      targetLook = [kx + toCenter.x * 0.25, ky + toCenter.y * 0.25, kz + toCenter.z * 0.25];
      duration = 0.95;
      nextFov = 54;
    }

    const fl = flightRef.current;
    fl.active = true;
    fl.elapsed = 0;
    fl.duration = duration;
    fl.fromPos.copy(camera.position);
    fl.toPos.set(...targetPos);
    if (controlsRef.current) {
      fl.fromTarget.copy(controlsRef.current.target);
    } else {
      fl.fromTarget.set(...AERIAL_POSE.target);
    }
    fl.toTarget.set(...targetLook);

    const persp = camera as THREE.PerspectiveCamera;
    fl.fromFov = persp.fov || 44;
    fl.toFov = nextFov;

    setIsFlying(true);
    invalidate();
  }, [mode, selectedStand, selectedBlock, selectedSeat, standSummaries, skybox, camera, invalidate]);

  // Wheel zoom for first-person VIEW / SKYBOX modes (adjusts FOV cleanly)
  useEffect(() => {
    if (mode !== 'VIEW' && mode !== 'SKYBOX') return;
    const dom = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      const persp = camera as THREE.PerspectiveCamera;
      if (!persp.isPerspectiveCamera) return;
      persp.fov = THREE.MathUtils.clamp(persp.fov + e.deltaY * 0.03, 28, 74);
      persp.updateProjectionMatrix();
      invalidate();
    };
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => dom.removeEventListener('wheel', onWheel);
  }, [mode, gl, camera, invalidate]);

  // 1-second safety redraw net per PSEUDOCODE.md
  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 1000);
    return () => clearInterval(id);
  }, [invalidate]);

  useFrame((_, delta) => {
    const fl = flightRef.current;
    if (!fl.active) return;

    fl.elapsed += Math.min(delta, 0.05);
    const rawT = Math.min(fl.elapsed / fl.duration, 1);
    const t = easeInOutCubic(rawT);

    camera.position.lerpVectors(fl.fromPos, fl.toPos, t);
    fl.currentTarget.lerpVectors(fl.fromTarget, fl.toTarget, t);
    camera.lookAt(fl.currentTarget);

    const persp = camera as THREE.PerspectiveCamera;
    if (persp.isPerspectiveCamera && Math.abs(fl.fromFov - fl.toFov) > 0.05) {
      persp.fov = THREE.MathUtils.lerp(fl.fromFov, fl.toFov, t);
      persp.updateProjectionMatrix();
    }

    if (rawT >= 1) {
      fl.active = false;
      if (controlsRef.current) {
        controlsRef.current.target.copy(fl.toTarget);
        controlsRef.current.update();
      }
      setIsFlying(false);
    }
    invalidate();
  });

  const isFirstPerson = mode === 'VIEW' || mode === 'SKYBOX';

  const minDistance = isFlying
    ? 0.05
    : isFirstPerson
      ? 0.05
      : mode === 'SEAT'
        ? 1.8
        : mode === 'BLOCK'
          ? 8
          : mode === 'STAND'
            ? 25
            : 70;

  const maxDistance = isFlying
    ? 400
    : isFirstPerson
      ? 0.5
      : mode === 'AERIAL' || mode === 'CONFIRM'
        ? 280
        : mode === 'STAND'
          ? 140
          : 65;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isFlying}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      enableZoom={!isFirstPerson}
      rotateSpeed={isFirstPerson ? -0.45 : 0.65}
      minDistance={minDistance}
      maxDistance={maxDistance}
      minPolarAngle={isFirstPerson ? 0.25 : 0.15}
      maxPolarAngle={isFirstPerson ? Math.PI * 0.72 : Math.PI * 0.47}
      onChange={() => invalidate()}
    />
  );
}
