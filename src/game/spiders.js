import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Old webs hang between a few sheltered corners, with missing strands and loose outer threads.
const silk = new THREE.LineBasicMaterial({
  color: 0x9a9590, transparent: true, opacity: 0.25, depthWrite: false,
});

function addSpiderWeb(parent, x, y, z, scale, rotationY) {
  const anchors = [[-0.57, 0.14], [-0.43, 0.29], [-0.22, 0.31], [0.11, 0.28],
    [0.4, 0.17], [0.53, -0.07], [0.25, -0.21], [-0.17, -0.38], [-0.45, -0.19]];
  const points = [];
  const hub = new THREE.Vector3(-0.09, -0.055, 0);
  const spokes = anchors.map(([x, y], i) => new THREE.Vector3(x, y, Math.sin(i * 2.1) * 0.041));
  const at = (spoke, radius) => hub.clone().lerp(spoke, radius);
  for (let i = 0; i < spokes.length; i++) {
    points.push(hub, spokes[i]);
    for (let ring = 1; ring < 7; ring++) {
      if ((i * 7 + ring * 3) % 13 < 3) continue;
      const radius = ring / 7;
      const first = at(spokes[i], radius);
      const second = at(spokes[(i + 1) % spokes.length], radius + 0.018);
      const sag = first.clone().lerp(second, 0.5);
      sag.y -= 0.018 * radius;
      sag.z += 0.017 * radius;
      points.push(first, sag, sag, second);
    }
  }
  const web = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), silk);
  web.name = "Corner cobweb";
  web.position.set(x, y, z);
  web.rotation.y = rotationY;
  web.scale.setScalar(scale);
  parent.add(web);
  return web;
}

export function buildSpiderWebs(mansion) {
  const spots = [
    [-2.27, 2.92, -9.14, 0.84, 0.1],
    [-9.16, 2.72, -14.03, 1.08, Math.PI / 2],
    [-26.95, 2.93, -14.27, 1.24, Math.PI / 2],
    [-19.45, 1.65, -7.04, 0.73, Math.PI / 2],
    [9.14, 2.76, 6.92, 0.77, Math.PI / 2],
    [-2.35, 0.96, 20.58, 0.68, -0.3],
  ];
  return spots.map((spot) => addSpiderWeb(mansion, ...spot));
}

// Small realistic procedural spiders. Eight legs, segmented abdomen, pedipalps.
export class Spider {
  constructor(parent, opts = {}) {
    this.group = new THREE.Group();
    this.group.name = opts.name || "spider";
    this.group.position.set(opts.x || 0, opts.y ?? 0.04, opts.z || 0);
    this.group.rotation.y = opts.rotY || 0;
    this.group.scale.setScalar(opts.scale || 1);

    const black = new THREE.MeshPhysicalMaterial({ color: 0x080808, roughness: 0.68, metalness: 0.02 });
    const shell = new THREE.MeshPhysicalMaterial({ color: 0x14100f, roughness: 0.5, metalness: 0.03 });
    const red = new THREE.MeshBasicMaterial({ color: 0x5a0707 });

    const parts = new Map([[black, []], [shell, []], [red, []]]);
    function add(geo, mat, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
      geo.scale(...scale);
      geo.rotateX(rot[0]);
      geo.rotateY(rot[1]);
      geo.rotateZ(rot[2]);
      geo.translate(...pos);
      parts.get(mat).push(geo);
    }

    // Body.
    add(new THREE.SphereGeometry(0.055, 16, 12), shell, [0, 0.045, -0.06], [0, 0, 0], [1.25, 0.85, 1.35]);
    add(new THREE.SphereGeometry(0.038, 14, 10), black, [0, 0.04, 0.035], [0, 0, 0], [1.05, 0.85, 1.0]);
    add(new THREE.SphereGeometry(0.024, 12, 8), black, [0, 0.038, 0.075]);
    // Eyes.
    for (const x of [-0.012, 0.012, -0.02, 0.02]) {
      add(new THREE.SphereGeometry(0.004, 8, 6), red, [x, 0.052, 0.093]);
    }
    // Pedipalps.
    add(new THREE.CylinderGeometry(0.002, 0.003, 0.045, 5), black, [-0.018, 0.035, 0.095], [Math.PI / 2, 0, -0.25]);
    add(new THREE.CylinderGeometry(0.002, 0.003, 0.045, 5), black, [0.018, 0.035, 0.095], [Math.PI / 2, 0, 0.25]);

    // Eight segmented legs.
    const legMat = black;
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const row = i % 4;
      const base = side * 0.035;
      const z = -0.045 + row * 0.028;
      const spread = side * (0.07 + row * 0.015);
      // upper segment
      add(new THREE.CylinderGeometry(0.0025, 0.0035, 0.075, 6), legMat, [base + side * 0.025, 0.045, z], [0, 0, side * (Math.PI / 2 - 0.25)]);
      // lower segment
      add(new THREE.CylinderGeometry(0.0018, 0.0025, 0.075, 6), legMat, [spread, 0.018, z + side * 0.01], [0.25, 0, side * (Math.PI / 2 - 0.15)]);
      // foot
      add(new THREE.SphereGeometry(0.0025, 6, 5), legMat, [spread + side * 0.025, 0.006, z + side * 0.015]);
    }

    for (const [material, geometries] of parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
      mesh.receiveShadow = true;
      this.group.add(mesh);
      for (const geometry of geometries) geometry.dispose();
    }

    this.phase = opts.phase || 0;
    this.speed = opts.speed || 0.25;
    this.radius = opts.radius || 0.18;
    this.origin = this.group.position.clone();
    this.web = opts.web || null;
    parent.add(this.group);
  }

  update(dt, t) {
    // Slow procedural leg shiver and tiny web-bound sway. No decorative particles.
    const sway = Math.sin(t * 2.2 + this.phase) * 0.012;
    this.group.rotation.z = sway;
    this.group.rotation.x = Math.sin(t * 1.7 + this.phase) * 0.01;
    this.group.position.x = this.origin.x + Math.sin(t * this.speed + this.phase) * this.radius;
    this.group.position.z = this.origin.z + Math.cos(t * this.speed * 0.8 + this.phase) * this.radius * 0.55;
  }
}

export function buildSpiders(mansion, count = 12) {
  const spiders = [];
  const spots = [
    [-27, 3.42, -23, 0.55], [27, 3.42, -23, 0.55], [-27, 3.42, 23, 0.55], [27, 3.42, 23, 0.55],
    [-8.8, 3.35, -4, 0.75], [8.8, 3.35, -4, 0.75], [-8.8, 3.35, 9, 0.75], [8.8, 3.35, 9, 0.75],
    [-4.75, 3.3, 0, 0.65], [4.75, 3.3, 0, 0.65], [-19.8, 3.35, -4, 0.7], [19.8, 3.35, -4, 0.7],
    [-19.8, 3.35, 9, 0.7], [19.8, 3.35, 9, 0.7], [0, 3.35, -23.8, 0.65], [0, 3.35, 23.8, 0.65],
  ];
  for (let i = 0; i < Math.min(count, spots.length); i++) {
    const [x, y, z, scale] = spots[i];
    spiders.push(new Spider(mansion, { name: `spider${i + 1}`, x, y, z, scale, phase: i * 0.7, radius: 0.04 + (i % 3) * 0.02 }));
  }
  return spiders;
}
