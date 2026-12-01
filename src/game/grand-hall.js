import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function buildBatch(parent, name, material, parts, castShadow = false) {
  const mesh = new THREE.Mesh(mergeGeometries(parts), material);
  for (const part of parts) part.dispose();
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function box(w, h, d, x, y, z) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y, z);
}

function rod(from, to, radius, upperRadius = radius) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const direction = b.clone().sub(a);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return new THREE.CylinderGeometry(upperRadius, radius, direction.length(), 7)
    .applyQuaternion(rotation)
    .translate(...a.addScaledVector(direction, 0.5).toArray());
}

function addStaircase(parent, materials, addCollider) {
  const width = 5.2;
  const start = 15;
  const tread = 0.39;
  const rise = 0.205;
  const steps = 15;
  const landingDepth = 0.75;
  const length = steps * tread + landingDepth;
  const oak = [];
  const walnut = [];
  const runner = [];
  const brass = [];

  for (let i = 0; i < steps; i++) {
    const stepHeight = rise * (i + 1);
    const z = start + tread * (i + 0.5);
    oak.push(box(width, stepHeight, tread, 0, stepHeight / 2, z));
    walnut.push(box(width + 0.065, 0.055, tread + 0.06, 0, stepHeight - 0.027, z - 0.018));
    runner.push(box(1.65, 0.012, tread + 0.055, 0, stepHeight + 0.005, z - 0.013));
    runner.push(box(1.65, rise, 0.012, 0, stepHeight - rise / 2, z - tread / 2 - 0.004));
    for (const x of [-2.43, 2.43]) {
      walnut.push(rod([x, stepHeight, z], [x, stepHeight + 0.78, z + tread / 2], 0.028, 0.038));
    }
  }

  const landingY = rise * steps;
  oak.push(box(width, landingY, landingDepth, 0, landingY / 2, start + length - landingDepth / 2));
  for (const x of [-2.43, 2.43]) {
    walnut.push(rod([x, 0.91, start], [x, landingY + 0.84, start + length - 0.55], 0.085));
    for (const [y, z] of [[0, start], [landingY, start + length - 0.12]]) {
      walnut.push(box(0.23, 1.07, 0.23, x, y + 0.535, z));
      walnut.push(box(0.33, 0.095, 0.33, x, y + 0.11, z));
      brass.push(new THREE.SphereGeometry(0.105, 10, 6).translate(x, y + 1.11, z));
    }
  }

  // Uneven nailed boards make the obstruction visible before the player reaches the steps.
  for (const [y, tilt, z] of [[0.56, -0.095, start - 0.13], [1.02, 0.11, start - 0.23]]) {
    oak.push(new THREE.BoxGeometry(5, 0.22, 0.11).rotateZ(tilt).translate(0, y, z));
    for (const x of [-2.28, 2.28]) {
      brass.push(box(0.035, 0.035, 0.02, x, y + Math.tan(tilt) * x, z - 0.061));
    }
  }

  buildBatch(parent, "oakStaircase", materials.wood, oak, true);
  buildBatch(parent, "stairBalustrades", materials.shelfWood, walnut);
  buildBatch(parent, "stairRunner", materials.rug, runner);
  buildBatch(parent, "stairHardware", materials.metal, brass);
  const footprint = new THREE.Mesh(new THREE.BoxGeometry(width, 1.7, length + 0.26));
  footprint.position.set(0, 0.85, start + length / 2 - 0.13);
  footprint.visible = false;
  parent.add(footprint);
  addCollider(footprint, "boardedStaircase");
}

function createStainedGlass() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  const shades = ["#38616b", "#244654", "#476c72", "#43535e", "#676a53"];
  ctx.fillStyle = shades[0];
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Paint individual cloudy panes and lead seams into a single texture.
  ctx.strokeStyle = "#1a242b";
  ctx.lineWidth = 3;
  for (let row = 0; row < 10; row++) {
    for (let column = 0; column < 9; column++) {
      const x = column * 32 + (row % 2) * 16;
      const y = row * 32;
      const gradient = ctx.createLinearGradient(x - 12, y - 18, x + 12, y + 18);
      gradient.addColorStop(0, shades[(row * 3 + column * 7) % shades.length]);
      gradient.addColorStop(1, "#1c3341");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(x, y - 31);
      ctx.lineTo(x + 16, y);
      ctx.lineTo(x, y + 31);
      ctx.lineTo(x - 16, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#988766";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 110, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    ctx.beginPath();
    ctx.ellipse(128 + 20 * Math.cos(angle), 110 + 20 * Math.sin(angle), 19, 7, angle, 0, Math.PI * 2);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function archShape(width, height) {
  const half = width / 2;
  const spring = height * 0.58;
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, spring);
  shape.quadraticCurveTo(half * 0.95, height * 0.78, 0, height);
  shape.quadraticCurveTo(-half * 0.95, height * 0.78, -half, spring);
  shape.closePath();
  return shape;
}

function addWindow(parent, materials) {
  const width = 3.55;
  const height = 3.9;
  const y = 2.35;
  const z = 23.84;
  const trim = new THREE.ShapeGeometry(archShape(width + 0.34, height + 0.29), 12);
  trim.rotateY(Math.PI).translate(0, y - 0.13, z + 0.055);
  const frame = [
    trim,
    box(width + 0.5, 0.13, 0.22, 0, y - 0.065, z - 0.02),
    box(0.07, height * 0.97, 0.08, 0, y + height * 0.485, z - 0.04),
    box(width, 0.07, 0.08, 0, y + height * 0.57, z - 0.04),
    box(width, 0.07, 0.08, 0, y + height * 0.25, z - 0.04),
  ];
  // The flat surround has the same indexed vertex attributes as the trim boxes.
  buildBatch(parent, "stainedGlassStoneSurround", materials.shadowGap, frame);
  const geometry = new THREE.ShapeGeometry(archShape(width, height), 12);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / width + 0.5, uv.getY(i) / height);
  }
  geometry.rotateY(Math.PI).translate(0, y, z);
  const glass = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: createStainedGlass(), color: 0xacc7d6 }));
  glass.name = "stainedGlass";
  parent.add(glass);
  const light = new THREE.PointLight(0x88b5d3, 67, 14, 2);
  light.name = "stairWindowLight";
  light.position.set(0, 4.25, 22.95);
  parent.add(light);
  return light;
}

function addChandelier(parent, materials) {
  const y = 4.43;
  const z = 7.2;
  const radius = 1.03;
  const frame = [
    rod([0, y + 0.8, z], [0, 6.79, z], 0.035),
    new THREE.TorusGeometry(radius, 0.057, 6, 36).rotateX(Math.PI / 2).translate(0, y, z),
    new THREE.TorusGeometry(0.42, 0.06, 6, 20).rotateX(Math.PI / 2).translate(0, y - 0.19, z),
  ];
  const wax = [];
  const flames = [];
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    const x = dx * radius;
    const armZ = z + dz * radius;
    frame.push(rod([dx * 0.42, y - 0.19, z + dz * 0.42], [x, y, armZ], 0.032));
    if (i % 2 === 0) frame.push(rod([x, y, armZ], [0, y + 0.8, z], 0.024));
    wax.push(new THREE.CylinderGeometry(0.039, 0.045, 0.23, 8).translate(x, y + 0.125, armZ));
    flames.push(new THREE.SphereGeometry(0.035, 8, 5).scale(0.64, 1.7, 0.64).translate(x, y + 0.29, armZ));
  }
  buildBatch(parent, "chandelierFrame", materials.metal, frame);
  buildBatch(parent, "chandelierCandles", materials.paper, wax);
  buildBatch(parent, "chandelierFlames", new THREE.MeshBasicMaterial({ color: 0xffbd72 }), flames);
  const light = new THREE.PointLight(0xeeb47c, 94, 17, 2);
  light.name = "chandelierLight";
  light.position.set(0, y + 0.2, z);
  parent.add(light);
  return light;
}

export function dressGrandHall(parent, materials, addCollider) {
  addStaircase(parent, materials, addCollider);
  const windowLight = addWindow(parent, materials);
  const chandelierLight = addChandelier(parent, materials);
  return { chandelierLight, windowLight };
}
