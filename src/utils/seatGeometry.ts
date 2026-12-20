import * as THREE from 'three';

function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;

  for (const g of geometries) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIndices);

  let vertOffset = 0;
  let idxOffset = 0;

  for (const g of geometries) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    positions.set(pos.array as Float32Array, vertOffset * 3);
    normals.set(norm.array as Float32Array, vertOffset * 3);

    if (g.index) {
      const idxArr = g.index.array;
      for (let i = 0; i < idxArr.length; i++) {
        indices[idxOffset + i] = idxArr[i] + vertOffset;
      }
      idxOffset += idxArr.length;
    } else {
      for (let i = 0; i < pos.count; i++) {
        indices[idxOffset + i] = vertOffset + i;
      }
      idxOffset += pos.count;
    }
    vertOffset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/**
 * Ultra-lightweight seat geometry (~24 tris) for all 64 instanced stadium blocks.
 * Faces +Z.
 */
export function createLowPolySeatGeometry(): THREE.BufferGeometry {
  const cushion = new THREE.BoxGeometry(0.42, 0.08, 0.36);
  cushion.translate(0, 0.24, 0.04);

  const backrest = new THREE.BoxGeometry(0.42, 0.44, 0.08);
  backrest.rotateX(-0.08);
  backrest.translate(0, 0.48, -0.13);

  return mergeGeometries([cushion, backrest]);
}

/**
 * Rounded, high-detail stadium seat geometry for the active zoomed-in block.
 * Matches the rounded cushions & backrests seen in close-up screenshots.
 */
export function createHighDetailSeatGeometry(): THREE.BufferGeometry {
  const roundedRectShape = (w: number, h: number, r: number) => {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };

  // Seat cushion extruded + beveled
  const cushionShape = roundedRectShape(0.4, 0.34, 0.055);
  const cushion = new THREE.ExtrudeGeometry(cushionShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 4,
  });
  cushion.rotateX(Math.PI / 2);
  cushion.translate(0, 0.27, 0.05);

  // Backrest extruded + beveled
  const backShape = roundedRectShape(0.39, 0.43, 0.055);
  const backrest = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 4,
  });
  backrest.rotateX(-0.1);
  backrest.translate(0, 0.5, -0.15);

  return mergeGeometries([cushion, backrest]);
}

/**
 * Dark pedestal mount under each high-detail seat in the active block.
 */
export function createSeatPedestalGeometry(): THREE.BufferGeometry {
  const leg = new THREE.BoxGeometry(0.08, 0.26, 0.08);
  leg.translate(0, 0.13, -0.01);
  const bracket = new THREE.BoxGeometry(0.14, 0.05, 0.18);
  bracket.translate(0, 0.22, 0.01);
  return mergeGeometries([leg, bracket]);
}
