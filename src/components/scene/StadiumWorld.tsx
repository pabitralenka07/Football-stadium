import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createParkTexture, createPitchTexture } from '../../utils/proceduralTextures';
import { DevicePreset } from '../../types/stadium';

interface StadiumWorldProps {
  preset: DevicePreset;
}

export function StadiumWorld({ preset }: StadiumWorldProps) {
  const pitchTexture = useMemo(() => createPitchTexture(), []);
  const parkTexture = useMemo(() => createParkTexture(), []);

  useEffect(() => {
    return () => {
      pitchTexture.dispose();
      parkTexture.dispose();
    };
  }, [pitchTexture, parkTexture]);

  // Precompute ~1,100 park tree transforms outside the stadium perimeter
  const trees = useMemo(() => {
    const items: { x: number; z: number; scale: number; shade: number }[] = [];
    let seed = 918273;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 1200; i++) {
      const angle = nextRand() * Math.PI * 2;
      const dist = 122 + nextRand() * 210;
      const x = Math.cos(angle) * dist * 0.92;
      const z = Math.sin(angle) * dist * 1.08;
      // Leave clear corridors along main stadium plaza paths
      if (Math.hypot(x / 104, z / 122) < 1.06) continue;
      items.push({
        x,
        z,
        scale: 0.75 + nextRand() * 1.15,
        shade: 0.78 + nextRand() * 0.36,
      });
    }
    return items;
  }, []);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const trunkMesh = trunkRef.current;
    const crownMesh = crownRef.current;
    if (!trunkMesh || !crownMesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, idx) => {
      dummy.position.set(t.x, 1.8 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(t.x, 5.1 * t.scale, t.z);
      dummy.scale.set(t.scale * 1.1, t.scale * 1.25, t.scale * 1.1);
      dummy.updateMatrix();
      crownMesh.setMatrixAt(idx, dummy.matrix);

      color.setRGB(0.18 * t.shade, 0.42 * t.shade, 0.14 * t.shade);
      crownMesh.setColorAt(idx, color);
    });

    trunkMesh.instanceMatrix.needsUpdate = true;
    crownMesh.instanceMatrix.needsUpdate = true;
    if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
  }, [trees]);

  // Procedural sky gradient dome
  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#4a77b5') },
        midColor: { value: new THREE.Color('#8cb3db') },
        bottomColor: { value: new THREE.Color('#cbd8e4') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.25, h));
          col = mix(col, topColor, smoothstep(0.25, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  useEffect(() => {
    return () => skyMaterial.dispose();
  }, [skyMaterial]);

  return (
    <group>
      {/* Sky dome */}
      <mesh material={skyMaterial}>
        <sphereGeometry args={[520, 24, 16]} />
      </mesh>

      {/* Atmospheric fog for far horizon */}
      <fog attach="fog" args={['#b8cad9', 260, 560]} />

      {/* Sun + Hemisphere sky lighting */}
      <hemisphereLight args={['#dcebfa', '#3b5729', 0.72]} />
      <ambientLight intensity={0.28} />
      <directionalLight
        position={[115, 135, 65]}
        intensity={2.35}
        color="#fff6e6"
        castShadow
        shadow-mapSize-width={preset.shadowMapSize}
        shadow-mapSize-height={preset.shadowMapSize}
        shadow-camera-near={20}
        shadow-camera-far={340}
        shadow-camera-left={-115}
        shadow-camera-right={115}
        shadow-camera-top={115}
        shadow-camera-bottom={-115}
        shadow-bias={-0.00035}
        shadow-normalBias={0.03}
      />

      {/* Park terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
        <planeGeometry args={[720, 720]} />
        <meshStandardMaterial map={parkTexture} roughness={0.95} metalness={0} />
      </mesh>

      {/* Instanced park trees */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow={false}>
        <cylinderGeometry args={[0.35, 0.55, 3.6, 5]} />
        <meshStandardMaterial color="#4a3728" roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={crownRef}
        args={[undefined, undefined, trees.length]}
        castShadow={!preset.isLowEnd}
        receiveShadow
      >
        <dodecahedronGeometry args={[2.9, 1]} />
        <meshStandardMaterial roughness={0.9} metalness={0} />
      </instancedMesh>

      {/* Concrete / dark track pitch apron */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[94, 132]} />
        <meshStandardMaterial color="#4b5158" roughness={0.9} />
      </mesh>

      {/* Football Pitch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[74, 113]} />
        <meshStandardMaterial map={pitchTexture} roughness={0.85} metalness={0.02} />
      </mesh>

      {/* North & South 3D Goals */}
      <GoalPost z={-52.5} facing={1} />
      <GoalPost z={52.5} facing={-1} />

      {/* Red LED perimeter advertising boards */}
      <PerimeterBoards />
    </group>
  );
}

function GoalPost({ z, facing }: { z: number; facing: 1 | -1 }) {
  const w = 7.32;
  const h = 2.44;
  const d = 2.1;
  const netZ = z - facing * (d / 2);

  return (
    <group>
      {/* Left post */}
      <mesh position={[-w / 2, h / 2, z]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, h, 8]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      {/* Right post */}
      <mesh position={[w / 2, h / 2, z]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, h, 8]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      {/* Crossbar */}
      <mesh position={[0, h, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, w + 0.14, 8]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      {/* Netting box */}
      <mesh position={[0, h / 2, netZ]}>
        <boxGeometry args={[w, h, d]} />
        <meshBasicMaterial color="#e2e8f0" wireframe transparent opacity={0.42} />
      </mesh>
    </group>
  );
}

function PerimeterBoards() {
  return (
    <group position={[0, 0.58, 0]}>
      {/* North & South boards */}
      <mesh position={[0, 0, -58.5]} castShadow receiveShadow>
        <boxGeometry args={[76, 1.15, 0.4]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 58.5]} castShadow receiveShadow>
        <boxGeometry args={[76, 1.15, 0.4]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} />
      </mesh>
      {/* East & West boards */}
      <mesh position={[39.5, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 1.15, 114]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} />
      </mesh>
      <mesh position={[-39.5, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 1.15, 114]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} />
      </mesh>
      {/* Team dugouts on West touchline */}
      <mesh position={[-37.5, 0.7, -14]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 1.9, 9.5]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      <mesh position={[-37.5, 0.7, 14]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 1.9, 9.5]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
    </group>
  );
}
