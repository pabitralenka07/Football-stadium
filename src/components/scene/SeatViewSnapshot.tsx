import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SeatData } from '../../types/stadium';

interface SeatViewSnapshotProps {
  seat: SeatData | null;
  onSnapshotReady: (dataUrl: string) => void;
}

/**
 * Renders a crisp off-screen preview from the exact chosen seat's eye position
 * into a small WebGLRenderTarget so the ticket card displays the real view.
 */
export function SeatViewSnapshot({ seat, onSnapshotReady }: SeatViewSnapshotProps) {
  const { gl, scene } = useThree();

  const renderTarget = useMemo(
    () =>
      new THREE.WebGLRenderTarget(480, 270, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
      }),
    [],
  );

  const snapCamera = useMemo(() => new THREE.PerspectiveCamera(56, 480 / 270, 0.4, 900), []);

  useEffect(() => {
    return () => {
      renderTarget.dispose();
    };
  }, [renderTarget]);

  useEffect(() => {
    if (!seat) return;

    const timer = window.setTimeout(() => {
      const [sx, sy, sz] = seat.position;
      const [nx, , nz] = seat.pitchCenterDir;
      snapCamera.position.set(sx + nx * 0.35, sy + 1.28, sz + nz * 0.35);
      snapCamera.lookAt(0, 1.5, 0);
      snapCamera.updateMatrixWorld();

      const prevTarget = gl.getRenderTarget();
      gl.setRenderTarget(renderTarget);
      gl.clear();
      gl.render(scene, snapCamera);

      const width = renderTarget.width;
      const height = renderTarget.height;
      const pixels = new Uint8Array(width * height * 4);
      gl.readRenderTargetPixels(renderTarget, 0, 0, width, height, pixels);
      gl.setRenderTarget(prevTarget);

      // Flip Y vertically onto a 2D canvas and export JPEG data URL
      const outCanvas = document.createElement('canvas');
      outCanvas.width = width;
      outCanvas.height = height;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return;

      const imageData = ctx.createImageData(width, height);
      const gammaLut = new Uint8Array(256);
      for (let i = 0; i < 256; i++) {
        gammaLut[i] = Math.min(255, Math.round(Math.pow(i / 255, 1 / 2.15) * 255));
      }

      for (let y = 0; y < height; y++) {
        const srcRow = (height - 1 - y) * width * 4;
        const dstRow = y * width * 4;
        for (let x = 0; x < width; x++) {
          const p = x * 4;
          imageData.data[dstRow + p] = gammaLut[pixels[srcRow + p]];
          imageData.data[dstRow + p + 1] = gammaLut[pixels[srcRow + p + 1]];
          imageData.data[dstRow + p + 2] = gammaLut[pixels[srcRow + p + 2]];
          imageData.data[dstRow + p + 3] = 255;
        }
      }
      ctx.putImageData(imageData, 0, 0);
      onSnapshotReady(outCanvas.toDataURL('image/jpeg', 0.88));
    }, 60);

    return () => clearTimeout(timer);
  }, [seat, gl, scene, renderTarget, snapCamera, onSnapshotReady]);

  return null;
}
