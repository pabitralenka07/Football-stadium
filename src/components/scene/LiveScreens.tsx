import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { stadiumOvalPoint } from '../../data/stadiumLayout';
import { LiveScreenFeed } from '../../utils/proceduralTextures';
import { DevicePreset } from '../../types/stadium';

interface LiveScreensProps {
  preset: DevicePreset;
  isActive: boolean;
}

export function LiveScreens({ preset, isActive }: LiveScreensProps) {
  const { invalidate } = useThree();

  const pitchFeed = useMemo(() => new LiveScreenFeed('pitch'), []);
  const portraitFeed = useMemo(() => new LiveScreenFeed('portrait'), []);

  useEffect(() => {
    return () => {
      pitchFeed.dispose();
      portraitFeed.dispose();
    };
  }, [pitchFeed, portraitFeed]);

  // Update animated screen textures at ~12 fps when visible
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!isActive) return;
    const intervalMs = preset.isLowEnd ? 180 : 90;
    timerRef.current = window.setInterval(() => {
      pitchFeed.draw(intervalMs / 1000);
      portraitFeed.draw(intervalMs / 1000);
      invalidate();
    }, intervalMs);

    return () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
      }
    };
  }, [isActive, preset.isLowEnd, pitchFeed, portraitFeed, invalidate]);

  // 8 portrait screens mounted along the hospitality ring (2 per stand)
  const ringScreens = useMemo(() => {
    const angles = [
      // North (near -Z)
      (3 * Math.PI) / 2 - 0.25,
      (3 * Math.PI) / 2 + 0.25,
      // West (near -X)
      Math.PI - 0.28,
      Math.PI + 0.28,
      // South (near +Z)
      Math.PI / 2 - 0.25,
      Math.PI / 2 + 0.25,
      // East (near +X)
      -0.28,
      0.28,
    ];
    return angles.map((theta) => {
      const pt = stadiumOvalPoint(theta, 61.8, 79.8);
      return {
        pos: [pt.x, 15.2, pt.z] as [number, number, number],
        rotY: Math.atan2(pt.nx, pt.nz),
      };
    });
  }, []);

  return (
    <group>
      {/* 2 Giant Hanging Overhead Scoreboard Rigs (3 portrait panels each = 6 panels) */}
      {[
        { z: -40, rotY: 0 },
        { z: 40, rotY: Math.PI },
      ].map((rig, rIdx) => (
        <group key={rIdx} position={[0, 38.2, rig.z]} rotation={[0, rig.rotY, 0]}>
          {/* Steel truss mount */}
          <mesh position={[0, 2.6, 0]}>
            <boxGeometry args={[16, 0.35, 0.4]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
          </mesh>
          {/* Backing cabinet */}
          <mesh position={[0, 0, -0.25]} castShadow>
            <boxGeometry args={[17.2, 6.2, 0.45]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.5} />
          </mesh>
          {/* 3 side-by-side Football Shorts panels */}
          {[-5.3, 0, 5.3].map((ox, pIdx) => (
            <mesh key={pIdx} position={[ox, 0, 0.02]}>
              <planeGeometry args={[4.7, 5.6]} />
              <meshBasicMaterial map={portraitFeed.texture} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 8 Hospitality Ring Portrait Screens (2 per stand) */}
      {ringScreens.map((scr, idx) => {
        const isLive = idx < preset.maxLiveScreens;
        return (
          <group key={idx} position={scr.pos} rotation={[0, scr.rotY, 0]}>
            <mesh position={[0, 0, -0.14]}>
              <boxGeometry args={[2.9, 4.3, 0.25]} />
              <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <planeGeometry args={[2.55, 3.9]} />
              {isLive ? (
                <meshBasicMaterial map={portraitFeed.texture} toneMapped={false} />
              ) : (
                <meshBasicMaterial color="#1e1b4b" />
              )}
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
