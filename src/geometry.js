import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function roundedBox(w, h, d, radius = 0.012, segments = 3) {
  const r = Math.min(radius, w / 2, h / 2, d / 2, 0.08);
  return new RoundedBoxGeometry(w, h, d, segments, Math.max(0.001, r));
}

export function mesh(geometry, material, opts = {}) {
  const m = new THREE.Mesh(geometry, material);
  if (opts.name) m.name = opts.name;
  if (opts.position) m.position.set(...opts.position);
  if (opts.rotation) m.rotation.set(...opts.rotation);
  if (opts.scale) m.scale.set(...opts.scale);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  m.userData.bakeOccluder = opts.bakeOccluder ?? true;
  m.userData.gi = opts.gi ?? true;
  return m;
}
