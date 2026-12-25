import * as THREE from 'three';
import type { FabricSwatch, GarmentId } from '../data/catalog';
import type { ProceduralTextureSet } from './fabricTextures';

export interface GarmentMaterials {
  fabric: THREE.MeshPhysicalMaterial;
  lining: THREE.MeshStandardMaterial;
  button: THREE.MeshStandardMaterial;
  brass: THREE.MeshPhysicalMaterial;
  accentSilk: THREE.MeshPhysicalMaterial;
  wood: THREE.MeshStandardMaterial;
  plinthStone: THREE.MeshStandardMaterial;
  darkBase: THREE.MeshStandardMaterial;
}

export interface BuiltGarment {
  group: THREE.Group;
  materials: GarmentMaterials;
  dispose: () => void;
}

function createMaterials(
  swatch: FabricSwatch,
  textures: ProceduralTextureSet,
): GarmentMaterials {
  const fabric = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(swatch.hex),
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(swatch.sheenHex),
    bumpMap: textures.weaveBumpMap,
    bumpScale: 0.016,
    roughnessMap: textures.weaveRoughnessMap,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  });

  const lining = new THREE.MeshStandardMaterial({
    color: new THREE.Color(swatch.liningHex),
    roughness: 0.34,
    metalness: 0.06,
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });

  const button = new THREE.MeshStandardMaterial({
    color: new THREE.Color(swatch.buttonHex),
    roughness: 0.32,
    metalness: 0.12,
    envMapIntensity: 0.5,
  });

  const brass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B38F53'),
    roughness: 0.24,
    metalness: 0.94,
    clearcoat: 0.25,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.0,
  });

  const accentSilk = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#EDE6D9'),
    roughness: 0.34,
    metalness: 0.02,
    sheen: 0.6,
    sheenColor: new THREE.Color('#FFFFFF'),
    envMapIntensity: 0.3,
    side: THREE.DoubleSide,
  });

  const wood = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#473425'),
    roughness: 0.52,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  const plinthStone = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFC7BA'),
    roughness: 0.78,
    metalness: 0.01,
    bumpMap: textures.stoneBumpMap,
    bumpScale: 0.012,
    envMapIntensity: 0.25,
  });

  const darkBase = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#23211F'),
    roughness: 0.52,
    metalness: 0.18,
    envMapIntensity: 0.45,
  });

  return {
    fabric,
    lining,
    button,
    brass,
    accentSilk,
    wood,
    plinthStone,
    darkBase,
  };
}

interface TorsoProfile {
  y: number;
  rx: number;
  rz: number;
  pleatAmp: number;
  backFlatten: number;
}

/**
 * Generates a contoured sculpted coat/blazer torso shell with realistic
 * shoulder slope, waist taper, flared skirt pleats, and subtle front overlap.
 */
function createLoftedTorso(
  profile: TorsoProfile[],
  radialSegs = 68,
  vNeckDepth = 0.36,
  vNeckWidth = 0.19,
  centerFrontOverlap = true,
  hasBackVent = true,
): THREE.BufferGeometry {
  const rings = profile.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings; r++) {
    const p = profile[r];
    const v = r / (rings - 1);

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Architectural rounded-shoulder cross section
      const rx = p.rx * (1 + 0.04 * Math.pow(Math.sin(theta * 2), 2));
      const rz = p.rz;

      // Subtle vertical tailoring folds below waist
      const pleatWave =
        Math.sin(theta * 6) * p.pleatAmp +
        Math.sin(theta * 10 + 0.5) * p.pleatAmp * 0.35;

      const backMask = Math.max(0, -cosT);
      const spineDip = backMask * backMask * Math.exp(-Math.pow(sinT * 5, 2)) * 0.016;
      const ventCrease =
        hasBackVent && v < 0.36
          ? backMask * Math.exp(-Math.pow(sinT * 18, 2)) * (0.36 - v) * 0.055
          : 0;

      const frontMask = Math.max(0, cosT);
      const overlapShift =
        centerFrontOverlap && frontMask > 0.72 && sinT > -0.14
          ? Math.max(0, sinT + 0.14) < 0.08
            ? 0.011
            : 0.004
          : 0;

      const x = sinT * (rx + pleatWave * 0.55);
      let z = cosT * (rz + pleatWave) + spineDip - ventCrease + overlapShift;
      if (cosT < 0) {
        z *= 1 - p.backFlatten * 0.14;
      }

      let y = p.y;
      const distFromTop = 1 - v;
      if (cosT > 0.25 && distFromTop < vNeckDepth) {
        const frontFactor = Math.abs(sinT);
        if (frontFactor < vNeckWidth) {
          const notch = 1 - frontFactor / vNeckWidth;
          const plunge = Math.pow(notch, 1.35) * (1 - distFromTop / vNeckDepth);
          y -= plunge * 0.32;
          z -= plunge * 0.058;
        }
      }

      positions.push(x, y, z);
      uvs.push(u * 2.2, v * 1.8);
    }
  }

  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * (radialSegs + 1) + s;
      const b = a + 1;
      const c = (r + 1) * (radialSegs + 1) + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an organically curved, closed-shoulder-cap tailored sleeve
 * that tucks smoothly into the torso armhole without sharp rectangular ledges.
 */
function createSculptedSleeve(
  side: -1 | 1,
  shoulderAnchor: THREE.Vector3,
  deltoidPos: THREE.Vector3,
  elbowPos: THREE.Vector3,
  wristPos: THREE.Vector3,
  radii: [number, number, number, number, number], // tucked-in, shoulder-cap, upper-arm, elbow, cuff
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    shoulderAnchor,
    deltoidPos,
    elbowPos,
    wristPos,
  ]);
  const tubSegs = 32;
  const radSegs = 26;
  const frames = curve.computeFrenetFrames(tubSegs, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    let rad: number;
    if (t < 0.14) {
      // Smooth rounded taper into the armhole so zero ledge shows
      const local = t / 0.14;
      rad = THREE.MathUtils.lerp(radii[0], radii[1], Math.sin(local * Math.PI * 0.5));
    } else if (t < 0.38) {
      rad = THREE.MathUtils.lerp(radii[1], radii[2], (t - 0.14) / 0.24);
    } else if (t < 0.68) {
      rad = THREE.MathUtils.lerp(radii[2], radii[3], (t - 0.38) / 0.3);
    } else {
      rad = THREE.MathUtils.lerp(radii[3], radii[4], (t - 0.68) / 0.32);
    }

    for (let j = 0; j <= radSegs; j++) {
      const u = j / radSegs;
      const angle = u * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      const subtleCrease =
        t > 0.36 && t < 0.72 ? Math.sin(angle * 3 + side) * 0.0035 : 0;
      const rx = rad * 0.96 + subtleCrease;
      const rz = rad * 1.1 + subtleCrease;

      const px = pt.x + (N.x * cos * rx + B.x * sin * rz);
      const py = pt.y + (N.y * cos * rx + B.y * sin * rz);
      const pz = pt.z + (N.z * cos * rx + B.z * sin * rz);

      positions.push(px, py, pz);
      uvs.push(u * 0.9, t * 1.5);
    }
  }

  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * (radSegs + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (radSegs + 1) + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a crisp flat fabric waist belt ribbon hugging an elliptical torso waist cleanly.
 */
function createBeltRibbon(
  rx: number,
  rz: number,
  beltHeight: number,
  thickness: number,
  yCenter: number,
  material: THREE.Material,
): THREE.Mesh {
  const segs = 64;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfH = beltHeight / 2;

  // Outer ring + inner ring extruded as a clean rectangular loop
  const ringProfile: [number, number][] = [
    [0, -halfH],
    [thickness, -halfH],
    [thickness, halfH],
    [0, halfH],
    [0, -halfH],
  ];

  for (let p = 0; p < ringProfile.length; p++) {
    const [dr, dy] = ringProfile[p];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = u * Math.PI * 2;
      const x = Math.sin(theta) * (rx + dr);
      const z = Math.cos(theta) * (rz + dr);
      positions.push(x, yCenter + dy, z);
      uvs.push(u * 3.0, p / (ringProfile.length - 1));
    }
  }

  for (let p = 0; p < ringProfile.length - 1; p++) {
    for (let s = 0; s < segs; s++) {
      const a = p * (segs + 1) + s;
      const b = a + 1;
      const c = (p + 1) * (segs + 1) + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Generates a draped flat ribbon tie end (used for belted overcoat & trench).
 */
function createFlatTieRibbon(
  curve: THREE.CatmullRomCurve3,
  width: number,
  thickness: number,
  material: THREE.Material,
): THREE.Mesh {
  const segs = 20;
  const pts = curve.getPoints(segs);
  const halfW = width / 2;
  const halfT = thickness / 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = pts[i];
    // Slight pointed tailor bevel at very tip
    const tipTaper = t > 0.88 ? 1 - ((t - 0.88) / 0.12) * 0.45 : 1;
    const w = halfW * tipTaper;

    // 4-point cross section loop per row: front-left, front-right, back-right, back-left, front-left
    const corners: [number, number][] = [
      [-w, halfT],
      [w, halfT],
      [w, -halfT],
      [-w, -halfT],
      [-w, halfT],
    ];
    for (let c = 0; c < corners.length; c++) {
      positions.push(p.x + corners[c][0], p.y, p.z + corners[c][1]);
      uvs.push(c / 4, t * 1.4);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let c = 0; c < 4; c++) {
      const a = i * 5 + c;
      const b = a + 1;
      const cIdx = (i + 1) * 5 + c;
      const d = cIdx + 1;
      indices.push(a, b, cIdx);
      indices.push(b, d, cIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a carved horn button with bevelled rim.
 */
function createHornButton(
  radius: number,
  buttonMat: THREE.Material,
  brassMat: THREE.Material,
  withBrassRim = false,
): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.92, radius * 0.42, 24),
    buttonMat,
  );
  disc.rotation.x = Math.PI / 2;
  g.add(disc);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.88, radius * 0.14, 10, 24),
    withBrassRim ? brassMat : buttonMat,
  );
  rim.position.z = radius * 0.16;
  g.add(rim);

  return g;
}

/**
 * Builds a beveled lapel wing using ExtrudeGeometry.
 */
function createLapelMesh(
  points: [number, number][],
  depth: number,
  material: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Sculptural honed limestone plinth + antique brass atelier torso stand grounded flush at y = 0.
 */
function createAtelierStand(
  materials: GarmentMaterials,
  textures: ProceduralTextureSet,
  garmentBaseY: number,
  neckTopY: number,
): THREE.Group {
  const stand = new THREE.Group();

  // Architectural limestone pedestal plinth (flush at y = 0)
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.66, 0.085, 64),
    materials.plinthStone,
  );
  plinth.position.y = 0.0425;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  stand.add(plinth);

  // Subtle brass inlay ring around top edge
  const plinthTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.608, 0.0055, 8, 72),
    materials.brass,
  );
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.y = 0.087;
  stand.add(plinthTrim);

  // Soft radial contact shadow on plinth surface
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 48),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.09;
  stand.add(shadowDisc);

  // Weighted dark iron stand foot
  const standFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.2, 0.042, 36),
    materials.darkBase,
  );
  standFoot.position.y = 0.108;
  standFoot.castShadow = true;
  standFoot.receiveShadow = true;
  stand.add(standFoot);

  const footCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.048, 0.042, 24),
    materials.brass,
  );
  footCollar.position.y = 0.148;
  stand.add(footCollar);

  const poleHeight = Math.max(0.4, garmentBaseY + 0.35);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, poleHeight, 20),
    materials.brass,
  );
  pole.position.y = 0.148 + poleHeight / 2;
  pole.castShadow = true;
  stand.add(pole);

  // Turned walnut neck cap & finial
  const neckCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.086, 0.102, 0.082, 32),
    materials.wood,
  );
  neckCap.position.y = neckTopY + 0.025;
  neckCap.castShadow = true;
  stand.add(neckCap);

  const neckDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.086, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    materials.wood,
  );
  neckDome.scale.set(1, 0.42, 0.94);
  neckDome.position.y = neckTopY + 0.066;
  stand.add(neckDome);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 18, 14),
    materials.brass,
  );
  finial.position.y = neckTopY + 0.116;
  stand.add(finial);

  return stand;
}

/**
 * Veren Double-Faced Belted Overcoat.
 */
function buildOvercoat(
  materials: GarmentMaterials,
  textures: ProceduralTextureSet,
): THREE.Group {
  const root = new THREE.Group();
  const baseY = 0.36;

  const profile: TorsoProfile[] = [
    { y: 0.0, rx: 0.295, rz: 0.205, pleatAmp: 0.017, backFlatten: 0.2 },
    { y: 0.25, rx: 0.285, rz: 0.198, pleatAmp: 0.014, backFlatten: 0.2 },
    { y: 0.52, rx: 0.272, rz: 0.188, pleatAmp: 0.01, backFlatten: 0.2 },
    { y: 0.78, rx: 0.246, rz: 0.17, pleatAmp: 0.006, backFlatten: 0.24 },
    { y: 0.94, rx: 0.222, rz: 0.152, pleatAmp: 0.004, backFlatten: 0.24 }, // waist cinch
    { y: 1.12, rx: 0.244, rz: 0.165, pleatAmp: 0.002, backFlatten: 0.2 },
    { y: 1.32, rx: 0.264, rz: 0.17, pleatAmp: 0.0, backFlatten: 0.15 },
    { y: 1.48, rx: 0.278, rz: 0.154, pleatAmp: 0.0, backFlatten: 0.1 },
    { y: 1.56, rx: 0.215, rz: 0.125, pleatAmp: 0.0, backFlatten: 0.05 },
    { y: 1.61, rx: 0.114, rz: 0.102, pleatAmp: 0.0, backFlatten: 0.0 },
  ];

  const coat = new THREE.Group();
  coat.position.y = baseY;

  const torso = new THREE.Mesh(
    createLoftedTorso(profile, 68, 0.34, 0.22, true, true),
    materials.fabric,
  );
  torso.castShadow = true;
  torso.receiveShadow = true;
  coat.add(torso);

  // Interior neck lining
  const innerNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.106, 0.132, 0.22, 32, 1, true),
    materials.lining,
  );
  innerNeck.position.y = 1.49;
  coat.add(innerNeck);

  // Tailored stand collar roll
  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.092, 1.54, 0.088),
    new THREE.Vector3(-0.12, 1.615, -0.005),
    new THREE.Vector3(-0.055, 1.65, -0.096),
    new THREE.Vector3(0.0, 1.656, -0.108),
    new THREE.Vector3(0.055, 1.65, -0.096),
    new THREE.Vector3(0.12, 1.615, -0.005),
    new THREE.Vector3(0.092, 1.54, 0.088),
  ]);
  const collarMesh = new THREE.Mesh(
    new THREE.TubeGeometry(collarCurve, 36, 0.025, 12, false),
    materials.fabric,
  );
  collarMesh.scale.set(1, 1.32, 0.85);
  collarMesh.position.y = -0.49;
  collarMesh.castShadow = true;
  coat.add(collarMesh);

  // Notched lapels
  const lapelPts: [number, number][] = [
    [0.0, 0.0],
    [0.088, 0.19],
    [0.045, 0.255],
    [0.094, 0.298],
    [0.05, 0.365],
    [-0.014, 0.285],
    [-0.024, 0.0],
  ];
  [-1, 1].forEach((side) => {
    const lapel = createLapelMesh(lapelPts, 0.018, materials.fabric);
    lapel.position.set(side * 0.028, 1.24, 0.148);
    lapel.rotation.set(-0.22, side * -0.42, side * -0.1);
    if (side === -1) lapel.scale.x = -1;
    coat.add(lapel);
  });

  // Crisp front placket edge
  const placket = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 1.15, 0.016),
    materials.fabric,
  );
  placket.position.set(0.012, 0.61, 0.196);
  placket.rotation.x = 0.036;
  coat.add(placket);

  // 3 clearly visible carved horn buttons seated cleanly outside the placket
  [
    { y: 1.12, z: 0.204 },
    { y: 0.72, z: 0.218 },
    { y: 0.52, z: 0.225 },
  ].forEach(({ y, z }) => {
    const btn = createHornButton(0.025, materials.button, materials.brass);
    btn.position.set(0.016, y, z);
    coat.add(btn);
  });

  // Angled welt pocket flaps
  [-1, 1].forEach((side) => {
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.22, 0.022),
      materials.fabric,
    );
    pocket.position.set(side * 0.195, 0.72, 0.155);
    pocket.rotation.set(0, side * 0.52, side * -0.18);
    pocket.castShadow = true;
    coat.add(pocket);
  });

  // Clean flat tailored waist belt ribbon
  const belt = createBeltRibbon(0.228, 0.158, 0.068, 0.016, 0.94, materials.fabric);
  coat.add(belt);

  // Center belt knot
  const knot = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.078, 0.044),
    materials.fabric,
  );
  knot.position.set(0.058, 0.942, 0.186);
  knot.rotation.set(0.06, -0.22, 0.12);
  knot.castShadow = true;
  coat.add(knot);

  // Flat draped tie ends seated cleanly ahead of skirt pleats
  const tieA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.048, 0.92, 0.195),
    new THREE.Vector3(0.036, 0.72, 0.218),
    new THREE.Vector3(0.028, 0.5, 0.232),
    new THREE.Vector3(0.022, 0.34, 0.238),
  ]);
  const tieB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.078, 0.92, 0.194),
    new THREE.Vector3(0.116, 0.71, 0.21),
    new THREE.Vector3(0.145, 0.49, 0.222),
    new THREE.Vector3(0.16, 0.36, 0.226),
  ]);
  coat.add(createFlatTieRibbon(tieA, 0.062, 0.012, materials.fabric));
  coat.add(createFlatTieRibbon(tieB, 0.062, 0.012, materials.fabric));

  // Organically tucked sleeves (zero flat top ledge!)
  [-1, 1].forEach((side) => {
    const s = side as -1 | 1;
    const sleeveGeo = createSculptedSleeve(
      s,
      new THREE.Vector3(s * 0.185, 1.495, 0.01), // tucked deeply inside torso shoulder
      new THREE.Vector3(s * 0.285, 1.385, 0.012), // rounded deltoid cap
      new THREE.Vector3(s * 0.312, 1.04, -0.012),
      new THREE.Vector3(s * 0.32, 0.67, 0.05),
      [0.052, 0.092, 0.084, 0.072, 0.062],
    );
    const sleeve = new THREE.Mesh(sleeveGeo, materials.fabric);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    coat.add(sleeve);
  });

  root.add(coat);
  root.add(createAtelierStand(materials, textures, baseY, baseY + 1.62));
  return root;
}

/**
 * Soren Double-Breasted Structured Blazer.
 */
function buildBlazer(
  materials: GarmentMaterials,
  textures: ProceduralTextureSet,
): THREE.Group {
  const root = new THREE.Group();
  const baseY = 0.64;

  const profile: TorsoProfile[] = [
    { y: 0.0, rx: 0.268, rz: 0.18, pleatAmp: 0.005, backFlatten: 0.25 },
    { y: 0.22, rx: 0.256, rz: 0.172, pleatAmp: 0.004, backFlatten: 0.25 },
    { y: 0.42, rx: 0.218, rz: 0.152, pleatAmp: 0.002, backFlatten: 0.28 },
    { y: 0.62, rx: 0.248, rz: 0.165, pleatAmp: 0.0, backFlatten: 0.2 },
    { y: 0.84, rx: 0.272, rz: 0.17, pleatAmp: 0.0, backFlatten: 0.16 },
    { y: 1.0, rx: 0.282, rz: 0.154, pleatAmp: 0.0, backFlatten: 0.1 },
    { y: 1.08, rx: 0.22, rz: 0.125, pleatAmp: 0.0, backFlatten: 0.05 },
    { y: 1.13, rx: 0.114, rz: 0.1, pleatAmp: 0.0, backFlatten: 0.0 },
  ];

  const blazer = new THREE.Group();
  blazer.position.y = baseY;

  const torso = new THREE.Mesh(
    createLoftedTorso(profile, 68, 0.45, 0.25, true, true),
    materials.fabric,
  );
  torso.castShadow = true;
  torso.receiveShadow = true;
  blazer.add(torso);

  const innerNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.104, 0.135, 0.24, 32, 1, true),
    materials.lining,
  );
  innerNeck.position.y = 0.99;
  blazer.add(innerNeck);

  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.092, 1.06, 0.088),
    new THREE.Vector3(-0.12, 1.132, -0.005),
    new THREE.Vector3(-0.054, 1.164, -0.096),
    new THREE.Vector3(0.0, 1.17, -0.106),
    new THREE.Vector3(0.054, 1.164, -0.096),
    new THREE.Vector3(0.12, 1.132, -0.005),
    new THREE.Vector3(0.092, 1.06, 0.088),
  ]);
  const collarMesh = new THREE.Mesh(
    new THREE.TubeGeometry(collarCurve, 36, 0.022, 12, false),
    materials.fabric,
  );
  collarMesh.scale.set(1, 1.25, 0.85);
  collarMesh.position.y = -0.28;
  collarMesh.castShadow = true;
  blazer.add(collarMesh);

  // Sharp Peak Lapels
  const peakPts: [number, number][] = [
    [0.0, 0.0],
    [0.095, 0.24],
    [0.142, 0.36],
    [0.078, 0.38],
    [0.094, 0.435],
    [0.044, 0.478],
    [-0.015, 0.365],
    [-0.024, 0.0],
  ];
  [-1, 1].forEach((side) => {
    const lapel = createLapelMesh(peakPts, 0.016, materials.fabric);
    lapel.position.set(side * 0.026, 0.64, 0.146);
    lapel.rotation.set(-0.2, side * -0.4, side * -0.08);
    if (side === -1) lapel.scale.x = -1;
    blazer.add(lapel);
  });

  // Double-breasted 2x3 smoked horn button array with brass subtle inner rim glint
  const btnCols = [-0.088, 0.088];
  const btnRows = [0.62, 0.42, 0.24];
  btnRows.forEach((by, ri) => {
    btnCols.forEach((bx) => {
      const btn = createHornButton(0.022, materials.button, materials.brass, false);
      const zOff = ri === 0 ? 0.172 : ri === 1 ? 0.164 : 0.178;
      btn.position.set(bx, by, zOff);
      btn.rotation.y = bx * 2.0;
      blazer.add(btn);
    });
  });

  // Straight waist pocket flaps
  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.056, 0.018),
      materials.fabric,
    );
    flap.position.set(side * 0.165, 0.28, 0.156);
    flap.rotation.y = side * 0.56;
    flap.castShadow = true;
    blazer.add(flap);
  });

  // Chest welt + silk pocket square
  const welt = new THREE.Mesh(
    new THREE.BoxGeometry(0.102, 0.022, 0.016),
    materials.fabric,
  );
  welt.position.set(0.148, 0.78, 0.162);
  welt.rotation.set(-0.08, 0.46, 0.06);
  blazer.add(welt);

  const pocketSquare = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.028, 0.008),
    materials.accentSilk,
  );
  pocketSquare.position.set(0.15, 0.798, 0.158);
  pocketSquare.rotation.set(-0.08, 0.46, 0.08);
  blazer.add(pocketSquare);

  // Smoothly tucked tailored sleeves + 4 kissing cuff buttons
  [-1, 1].forEach((side) => {
    const s = side as -1 | 1;
    const sleeveGeo = createSculptedSleeve(
      s,
      new THREE.Vector3(s * 0.195, 1.02, 0.01),
      new THREE.Vector3(s * 0.295, 0.915, 0.01),
      new THREE.Vector3(s * 0.318, 0.58, -0.01),
      new THREE.Vector3(s * 0.322, 0.2, 0.048),
      [0.05, 0.09, 0.082, 0.068, 0.058],
    );
    const sleeve = new THREE.Mesh(sleeveGeo, materials.fabric);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    blazer.add(sleeve);

    for (let b = 0; b < 4; b++) {
      const cBtn = createHornButton(0.011, materials.button, materials.brass);
      cBtn.position.set(s * 0.378, 0.255 + b * 0.025, 0.042);
      cBtn.rotation.y = s * Math.PI * 0.5;
      blazer.add(cBtn);
    }
  });

  root.add(blazer);
  root.add(createAtelierStand(materials, textures, baseY, baseY + 1.14));
  return root;
}

/**
 * Laurent Belted Cotton Gabardine Trench Coat.
 */
function buildTrench(
  materials: GarmentMaterials,
  textures: ProceduralTextureSet,
): THREE.Group {
  const root = new THREE.Group();
  const baseY = 0.35;

  const profile: TorsoProfile[] = [
    { y: 0.0, rx: 0.325, rz: 0.222, pleatAmp: 0.02, backFlatten: 0.18 },
    { y: 0.28, rx: 0.305, rz: 0.208, pleatAmp: 0.016, backFlatten: 0.18 },
    { y: 0.56, rx: 0.28, rz: 0.194, pleatAmp: 0.012, backFlatten: 0.2 },
    { y: 0.8, rx: 0.252, rz: 0.175, pleatAmp: 0.007, backFlatten: 0.22 },
    { y: 0.96, rx: 0.222, rz: 0.154, pleatAmp: 0.004, backFlatten: 0.24 },
    { y: 1.14, rx: 0.246, rz: 0.168, pleatAmp: 0.002, backFlatten: 0.2 },
    { y: 1.34, rx: 0.268, rz: 0.172, pleatAmp: 0.0, backFlatten: 0.16 },
    { y: 1.5, rx: 0.278, rz: 0.154, pleatAmp: 0.0, backFlatten: 0.12 },
    { y: 1.58, rx: 0.214, rz: 0.122, pleatAmp: 0.0, backFlatten: 0.06 },
    { y: 1.63, rx: 0.116, rz: 0.104, pleatAmp: 0.0, backFlatten: 0.0 },
  ];

  const trench = new THREE.Group();
  trench.position.y = baseY;

  const torso = new THREE.Mesh(
    createLoftedTorso(profile, 68, 0.15, 0.13, true, true),
    materials.fabric,
  );
  torso.castShadow = true;
  torso.receiveShadow = true;
  trench.add(torso);

  const innerNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.106, 0.13, 0.2, 32, 1, true),
    materials.lining,
  );
  innerNeck.position.y = 1.53;
  trench.add(innerNeck);

  // Structured stand collar
  const collarRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.134, 0.105, 36, 1, true),
    materials.fabric,
  );
  collarRing.position.y = 1.64;
  collarRing.castShadow = true;
  trench.add(collarRing);

  // Softly angled folded collar points seated downward over upper chest
  [-1, 1].forEach((side) => {
    const flap = createLapelMesh(
      [
        [0, 0],
        [0.098, -0.055],
        [0.088, 0.058],
        [0.0, 0.078],
      ],
      0.012,
      materials.fabric,
    );
    flap.position.set(side * 0.022, 1.56, 0.126);
    flap.rotation.set(0.28, side * -0.52, side * 0.08);
    if (side === -1) flap.scale.x = -1;
    trench.add(flap);
  });

  // Front concealed storm placket
  const placket = new THREE.Mesh(
    new THREE.BoxGeometry(0.084, 1.38, 0.018),
    materials.fabric,
  );
  placket.position.set(0.0, 0.85, 0.186);
  placket.rotation.x = 0.035;
  placket.castShadow = true;
  trench.add(placket);

  const topBtn = createHornButton(0.02, materials.button, materials.brass, true);
  topBtn.position.set(0.02, 1.525, 0.142);
  trench.add(topBtn);

  // Asymmetrical front storm/gun flap
  const gunFlap = createLapelMesh(
    [
      [0.0, 0.0],
      [0.175, -0.01],
      [0.185, 0.22],
      [0.0, 0.245],
    ],
    0.012,
    materials.fabric,
  );
  gunFlap.position.set(0.032, 1.25, 0.168);
  gunFlap.rotation.set(-0.08, 0.24, 0.02);
  trench.add(gunFlap);

  const gunBtn = createHornButton(0.014, materials.button, materials.brass);
  gunBtn.position.set(0.112, 1.3, 0.192);
  gunBtn.rotation.y = 0.24;
  trench.add(gunBtn);

  // Back rain shield storm cape
  const backCape = createLapelMesh(
    [
      [-0.245, 0.0],
      [0.245, 0.0],
      [0.22, 0.28],
      [-0.22, 0.28],
    ],
    0.012,
    materials.fabric,
  );
  backCape.position.set(0, 1.22, -0.17);
  backCape.rotation.set(0.09, Math.PI, 0);
  trench.add(backCape);

  // Shoulder epaulettes + brass buttons
  [-1, 1].forEach((side) => {
    const ep = new THREE.Mesh(
      new THREE.BoxGeometry(0.132, 0.016, 0.044),
      materials.fabric,
    );
    ep.position.set(side * 0.182, 1.565, 0.012);
    ep.rotation.z = side * -0.26;
    ep.castShadow = true;
    trench.add(ep);

    const epBtn = createHornButton(0.011, materials.button, materials.brass, true);
    epBtn.position.set(side * 0.132, 1.588, 0.012);
    epBtn.rotation.x = -Math.PI / 2;
    trench.add(epBtn);
  });

  // Angled buttoned storm pockets
  [-1, 1].forEach((side) => {
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.064, 0.23, 0.02),
      materials.fabric,
    );
    pocket.position.set(side * 0.205, 0.72, 0.152);
    pocket.rotation.set(0, side * 0.56, side * -0.2);
    pocket.castShadow = true;
    trench.add(pocket);

    const pBtn = createHornButton(0.014, materials.button, materials.brass);
    pBtn.position.set(side * 0.205, 0.73, 0.174);
    pBtn.rotation.y = side * 0.56;
    trench.add(pBtn);
  });

  // Flat tailored waist belt ribbon
  const belt = createBeltRibbon(0.228, 0.16, 0.068, 0.016, 0.96, materials.fabric);
  trench.add(belt);

  // Sculpted brushed antique brass D-ring buckle seated cleanly outside belt ribbon
  const buckle = new THREE.Mesh(
    new THREE.TorusGeometry(0.04, 0.0075, 10, 28, Math.PI * 1.4),
    materials.brass,
  );
  buckle.position.set(0.012, 0.96, 0.206);
  buckle.rotation.z = -Math.PI * 0.7;
  trench.add(buckle);

  const buckleBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.08, 10),
    materials.brass,
  );
  buckleBar.position.set(-0.004, 0.96, 0.208);
  trench.add(buckleBar);

  // Flat hanging belt tail ribbon
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.092, 0.94, 0.192),
    new THREE.Vector3(0.118, 0.71, 0.212),
    new THREE.Vector3(0.132, 0.45, 0.226),
  ]);
  trench.add(createFlatTieRibbon(tailCurve, 0.06, 0.012, materials.fabric));

  // Smoothly tucked raglan trench sleeves + buckled wrist straps
  [-1, 1].forEach((side) => {
    const s = side as -1 | 1;
    const sleeveGeo = createSculptedSleeve(
      s,
      new THREE.Vector3(s * 0.185, 1.505, 0.01),
      new THREE.Vector3(s * 0.292, 1.405, 0.012),
      new THREE.Vector3(s * 0.318, 1.07, -0.012),
      new THREE.Vector3(s * 0.328, 0.69, 0.052),
      [0.054, 0.098, 0.09, 0.08, 0.068],
    );
    const sleeve = new THREE.Mesh(sleeveGeo, materials.fabric);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    trench.add(sleeve);

    const cuffStrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.074, 0.036, 28, 1, true),
      materials.fabric,
    );
    cuffStrap.position.set(s * 0.326, 0.76, 0.044);
    cuffStrap.rotation.x = 0.16;
    cuffStrap.scale.set(0.96, 1, 1.1);
    trench.add(cuffStrap);

    const cBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.036, 0.03),
      materials.brass,
    );
    cBuckle.position.set(s * 0.398, 0.76, 0.044);
    trench.add(cBuckle);
  });

  root.add(trench);
  root.add(createAtelierStand(materials, textures, baseY, baseY + 1.64));
  return root;
}

export function buildGarmentModel(
  garmentId: GarmentId,
  swatch: FabricSwatch,
  textures: ProceduralTextureSet,
): BuiltGarment {
  const materials = createMaterials(swatch, textures);

  let group: THREE.Group;
  switch (garmentId) {
    case 'blazer':
      group = buildBlazer(materials, textures);
      break;
    case 'trench':
      group = buildTrench(materials, textures);
      break;
    case 'overcoat':
    default:
      group = buildOvercoat(materials, textures);
      break;
  }

  group.position.set(0, 0, 0);

  const dispose = () => {
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        if (
          mesh.material instanceof THREE.MeshBasicMaterial &&
          mesh.material.map === textures.contactShadowMap
        ) {
          mesh.material.dispose();
        }
      }
    });
    Object.values(materials).forEach((m) => m.dispose());
  };

  return { group, materials, dispose };
}
