import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const overhang = 0.3;

function soil(u, v, seed) {
  const x = u + 0.05 * Math.sin(v * 22 + seed);
  const z = v + 0.075 * Math.sin(u * 18 - seed);
  const mildew = Math.sin(x * 11 + z * 7 + seed) * Math.cos(z * 22 - x * 9);
  const dust = Math.sin(x * 36 + z * 31) * Math.sin(x * 49 - z * 38);
  const waterline = Math.exp(-3 * ((x + 0.42) ** 2 + 2 * (z - 0.14) ** 2));
  const spreadingStain = smoothstep(waterline + mildew * 0.09, 0.57, 0.95);
  return clamp(0.16 + smoothstep(mildew, 0.11, 0.8) * 0.29 + spreadingStain * 0.50 + dust * 0.075, 0, 1);
}

function buildSheet({ halfWidth, halfDepth, shape, seed, tint }) {
  const columns = 58;
  const rows = 48;
  const positions = [];
  const colors = [];
  const indices = [];
  const linen = new THREE.Color(tint);
  const grime = new THREE.Color(0x4b4737);
  const color = new THREE.Color();

  for (let row = 0; row <= rows; row++) {
    const v = lerp(-1 - overhang, 1 + overhang, row / rows);
    for (let column = 0; column <= columns; column++) {
      const u = lerp(-1 - overhang, 1 + overhang, column / columns);
      const innerU = clamp(u, -1, 1);
      const innerV = clamp(v, -1, 1);
      const dropX = Math.max(0, Math.abs(u) - 1) / overhang;
      const dropZ = Math.max(0, Math.abs(v) - 1) / overhang;
      const drop = Math.max(dropX, dropZ);
      const corner = Math.abs(innerU * innerV) ** 8;
      const height = shape(innerU, innerV);
      const phase = dropX > dropZ ? innerV * 17 : innerU * 24;
      const fold = Math.sin(phase + Math.sin(phase * 0.37 + seed) + drop * 1.7);
      const fluting = 0.105 + (0.027 + 0.036 * drop) * fold;
      const hem = 0.105 + 0.057 * Math.sin(phase * 0.34 + seed) + 0.04 * fold;
      const drape = 1 - Math.cos(drop * Math.PI / 2);
      const tuck = 0.027 * Math.cos(innerU * 15 + innerV * 7 + seed) * Math.cos(innerV * 11);
      const elevation = lerp(height + tuck, hem + 0.1 * corner, drape);
      positions.push(
        innerU * (halfWidth - 0.085 * corner) + Math.sign(u) * fluting * Math.sin(dropX * Math.PI / 2),
        elevation,
        innerV * (halfDepth - 0.085 * corner) + Math.sign(v) * fluting * Math.sin(dropZ * Math.PI / 2),
      );

      const stain = soil(u, v, seed);
      const darkHem = smoothstep(drop, 0.78, 1) * 0.19;
      const darkFold = drop * Math.max(0, -fold) * 0.14;
      color.copy(linen).lerp(grime, clamp(stain + darkHem + darkFold, 0, 0.88));
      colors.push(color.r, color.g, color.b);

      if (row === rows || column === columns) continue;
      const i = row * (columns + 1) + column;
      const next = i + columns + 1;
      indices.push(i, next, i + 1, next, next + 1, i + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addFrame(group, material, w, d, bed) {
  const pieces = [new THREE.BoxGeometry(w, 0.17, d).translate(0, 0.26, 0)];
  for (const x of [-w / 2 + 0.11, w / 2 - 0.11]) {
    for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) {
      pieces.push(new THREE.CylinderGeometry(0.073, 0.047, 0.25, 8).translate(x, 0.125, z));
    }
  }
  if (bed) {
    const back = d / 2 + 0.08;
    pieces.push(new THREE.BoxGeometry(w + 0.12, 0.74, 0.12).translate(0, 0.85, back));
    pieces.push(new THREE.BoxGeometry(w * 0.72, 0.13, 0.135).translate(0, 1.25, back));
    for (const x of [-w / 2, w / 2]) {
      pieces.push(new THREE.CylinderGeometry(0.061, 0.082, 1.36, 8).translate(x, 0.68, back));
      pieces.push(new THREE.SphereGeometry(0.088, 10, 6).translate(x, 1.38, back));
    }
  }
  const frame = new THREE.Mesh(mergeGeometries(pieces), material);
  for (const piece of pieces) piece.dispose();
  frame.receiveShadow = true;
  group.add(frame);
}

function couchShape(u, v) {
  const back = 0.59 * smoothstep(v, 0.32, 0.94) * (1 - 0.13 * u ** 6);
  const rolledArm = 0.34 * Math.exp(-((Math.abs(u) - 0.85) ** 2) / 0.013);
  const seatDivisions = 0.022 * Math.cos(u * 3 * Math.PI) * (1 - smoothstep(v, 0.27, 0.67));
  return 0.49 + Math.max(back, rolledArm) + seatDivisions;
}

function bedShape(u, v) {
  const pillow = 0.22 * Math.exp(-((Math.abs(u) - 0.42) ** 4 * 65 + (v - 0.67) ** 4 * 390));
  const bunchAtFoot = 0.057 * Math.exp(-((v + 0.67 + u * 0.12) ** 2) * 48);
  return 0.63 + pillow + bunchAtFoot;
}

export function addAbandonedFurniture(parent, materials, addCollider) {
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, side: THREE.DoubleSide });
  const placements = [
    { name: "ballroomChesterfield", x: -22, z: 10, yaw: -Math.PI / 2, halfWidth: 1.49, halfDepth: 0.49, tint: 0xb1a48b, seed: 1.3 },
    { name: "hallChesterfield", x: -7.7, z: 3.7, yaw: -Math.PI / 2, halfWidth: 1.23, halfDepth: 0.47, tint: 0xbaa990, seed: 2.5 },
    { name: "servantsBed", x: 21, z: -15, yaw: Math.PI / 2, halfWidth: 0.77, halfDepth: 1.10, tint: 0xa5a090, seed: 3.8, bed: true },
  ];
  for (const placement of placements) {
    const { name, x, z, yaw, halfWidth, halfDepth, bed } = placement;
    const piece = new THREE.Group();
    piece.name = name;
    piece.position.set(x, 0, z);
    piece.rotation.y = yaw;
    addFrame(piece, materials.shelfWood, halfWidth * 1.98, halfDepth * 1.94, bed);
    const sheet = new THREE.Mesh(buildSheet({ ...placement, shape: bed ? bedShape : couchShape }), cloth);
    sheet.name = "dustSheet";
    sheet.receiveShadow = true;
    sheet.castShadow = true;
    piece.add(sheet);
    parent.add(piece);
    addCollider(piece, name);
  }
}
