import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { stadiumOvalPoint, getStadiumData } from '../../data/stadiumLayout';

/**
 * Generates a continuous stepped stadium bowl profile extruded around the superellipse.
 */
function buildSteppedRingGeometry(
  rxStart: number,
  rzStart: number,
  yStart: number,
  steps: number,
  stepR: number,
  stepY: number,
  segments = 96,
): THREE.BufferGeometry {
  // Cross-section profile points (dr, dy) from inner front wall up across all steps and down back wall
  const profile: [number, number][] = [];
  profile.push([0, 0]);
  profile.push([0, yStart]);
  for (let s = 0; s < steps; s++) {
    const r0 = s * stepR;
    const y0 = yStart + s * stepY;
    profile.push([r0, y0]);
    profile.push([r0 + stepR, y0]);
  }
  const endR = steps * stepR + 1.2;
  const endY = yStart + steps * stepY;
  profile.push([endR, endY]);
  profile.push([endR, 0]);

  const pLen = profile.length;
  const verts: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    for (let p = 0; p < pLen; p++) {
      const [dr, py] = profile[p];
      const pt = stadiumOvalPoint(theta, rxStart + dr, rzStart + dr);
      verts.push(pt.x, py, pt.z);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let p = 0; p < pLen - 1; p++) {
      const a = i * pLen + p;
      const b = (i + 1) * pLen + p;
      const c = (i + 1) * pLen + p + 1;
      const d = i * pLen + p + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates an elliptical flat ring (for concourse floor, hospitality overhang, or roof canopy).
 */
function buildOvalRingGeometry(
  rxInner: number,
  rzInner: number,
  rxOuter: number,
  rzOuter: number,
  yInner: number,
  yOuter: number,
  segments = 96,
): THREE.BufferGeometry {
  const verts: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const pIn = stadiumOvalPoint(theta, rxInner, rzInner);
    const pOut = stadiumOvalPoint(theta, rxOuter, rzOuter);
    verts.push(pIn.x, yInner, pIn.z);
    verts.push(pOut.x, yOuter, pOut.z);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    const c = (i + 1) * 2 + 1;
    const d = i * 2 + 1;
    indices.push(a, b, d);
    indices.push(b, c, d);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function StadiumStructure() {
  const lowerBowl = useMemo(
    () => buildSteppedRingGeometry(46.8, 64.8, 2.0, 16, 0.9, 0.66, 96),
    [],
  );
  const upperBowl = useMemo(
    () => buildSteppedRingGeometry(63.8, 81.8, 17.2, 22, 0.88, 0.82, 96),
    [],
  );
  const roofCanopy = useMemo(
    () => buildOvalRingGeometry(43.5, 61.5, 86.5, 104.5, 41.2, 37.8, 96),
    [],
  );
  const glassRing = useMemo(
    () => buildOvalRingGeometry(62.8, 80.8, 62.85, 80.85, 13.0, 16.4, 96),
    [],
  );
  const facadeWall = useMemo(
    () => buildOvalRingGeometry(85.2, 103.2, 85.4, 103.4, 0.0, 37.8, 64),
    [],
  );

  useEffect(() => {
    return () => {
      lowerBowl.dispose();
      upperBowl.dispose();
      roofCanopy.dispose();
      glassRing.dispose();
      facadeWall.dispose();
    };
  }, [lowerBowl, upperBowl, roofCanopy, glassRing, facadeWall]);

  // 32 radial roof trusses casting crisp shadows across pitch & stands
  const trusses = useMemo(() => {
    const items: {
      start: [number, number, number];
      end: [number, number, number];
      mid: [number, number, number];
      len: number;
      rotY: number;
      tilt: number;
    }[] = [];

    for (let i = 0; i < 32; i++) {
      const theta = (i / 32) * Math.PI * 2;
      const pIn = stadiumOvalPoint(theta, 42.5, 60.5);
      const pOut = stadiumOvalPoint(theta, 86.5, 104.5);
      const yIn = 40.6;
      const yOut = 37.4;

      const dx = pOut.x - pIn.x;
      const dy = yOut - yIn;
      const dz = pOut.z - pIn.z;
      const len = Math.hypot(dx, dy, dz);
      const horiz = Math.hypot(dx, dz);

      items.push({
        start: [pIn.x, yIn, pIn.z],
        end: [pOut.x, yOut, pOut.z],
        mid: [(pIn.x + pOut.x) / 2, (yIn + yOut) / 2, (pIn.z + pOut.z) / 2],
        len,
        rotY: Math.atan2(dx, dz),
        tilt: Math.atan2(dy, horiz),
      });
    }
    return items;
  }, []);

  // Corner floodlight & architectural towers (matching 01-aerial.jpg)
  const cornerTowers = useMemo(() => {
    const angles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    return angles.map((theta) => {
      const pt = stadiumOvalPoint(theta, 92, 110);
      return { x: pt.x, z: pt.z, rotY: Math.atan2(-pt.nx, -pt.nz) };
    });
  }, []);

  // Skybox 18 furniture
  const { skybox } = useMemo(() => getStadiumData(), []);
  const skyboxCenter = useMemo(() => {
    const pt = stadiumOvalPoint(-0.18, 62.5, 80.5);
    return { x: pt.x, y: 13.6, z: pt.z, rotY: Math.atan2(pt.nx, pt.nz) };
  }, []);

  return (
    <group>
      {/* Concrete Stepped Tiers */}
      <mesh geometry={lowerBowl} receiveShadow castShadow>
        <meshStandardMaterial color="#8f8d87" roughness={0.92} metalness={0.04} />
      </mesh>
      <mesh geometry={upperBowl} receiveShadow castShadow>
        <meshStandardMaterial color="#898780" roughness={0.92} metalness={0.04} />
      </mesh>

      {/* Hospitality Ring Glass Band */}
      <mesh geometry={glassRing}>
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.18}
          metalness={0.65}
          transparent
          opacity={0.72}
        />
      </mesh>

      {/* Exterior Concrete Bowl Wall */}
      <mesh geometry={facadeWall} receiveShadow castShadow>
        <meshStandardMaterial color="#6b7280" roughness={0.85} metalness={0.15} side={THREE.DoubleSide} />
      </mesh>

      {/* Translucent Stadium Roof Canopy */}
      <mesh geometry={roofCanopy} castShadow receiveShadow>
        <meshStandardMaterial
          color="#cfd6de"
          roughness={0.5}
          metalness={0.25}
          transparent
          opacity={0.34}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Radial Roof Steel Trusses (cast signature diagonal truss shadows) */}
      {trusses.map((t, idx) => (
        <group key={idx} position={t.mid} rotation={[0, t.rotY, 0]}>
          <mesh rotation={[-t.tilt, 0, 0]} castShadow>
            <boxGeometry args={[0.55, 1.35, t.len]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Inner Roof Tension Ring */}
      <mesh position={[0, 40.6, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[52, 0.45, 6, 48]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
      </mesh>

      {/* 4 Corner Stair/Floodlight Towers */}
      {cornerTowers.map((tower, idx) => (
        <group key={idx} position={[tower.x, 0, tower.z]} rotation={[0, tower.rotY, 0]}>
          <mesh position={[0, 22, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[3.4, 4.2, 44, 12]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.7} metalness={0.2} />
          </mesh>
          <mesh position={[0, 45.5, 0]} castShadow>
            <cylinderGeometry args={[4.8, 3.6, 3.2, 12]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Hospitality Skybox 18 Interior Lounge */}
      <group
        position={[skyboxCenter.x, skyboxCenter.y, skyboxCenter.z]}
        rotation={[0, skyboxCenter.rotY, 0]}
        name={skybox.id}
      >
        {/* Lounge floor */}
        <mesh position={[0, -0.1, -1.5]} receiveShadow>
          <boxGeometry args={[10, 0.2, 5.5]} />
          <meshStandardMaterial color="#451a03" roughness={0.6} />
        </mesh>
        {/* 6 VIP Leather Armchairs */}
        {[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((ox, i) => (
          <group key={i} position={[ox, 0, 0.4]}>
            <mesh position={[0, 0.42, 0]} castShadow>
              <boxGeometry args={[0.68, 0.22, 0.65]} />
              <meshStandardMaterial color={i === 5 ? '#f25c19' : '#78350f'} roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.78, -0.25]} castShadow>
              <boxGeometry args={[0.68, 0.65, 0.18]} />
              <meshStandardMaterial color={i === 5 ? '#f25c19' : '#78350f'} roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
