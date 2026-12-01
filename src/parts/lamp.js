import * as THREE from "three";
import { LAY } from "../layout.js";
import { mesh } from "../geometry.js";

export function buildLamp(group, M) {
  const { x, z, ceilingGap, shadeR, shadeH, cord } = LAY.furniture.lamp;
  const { h } = LAY.room;
  const lamp = new THREE.Group();
  lamp.name = "pendantLamp";
  lamp.position.set(x, h, z);

  const cordMesh = mesh(new THREE.CylinderGeometry(0.006, 0.006, cord, 8), M.metal, {
    name: "lampCord",
    position: [0, -cord / 2, 0],
    castShadow: false,
  });
  lamp.add(cordMesh);

  const shadeY = -cord - shadeH / 2;
  // Shade shell, open bottom. Not a glowing orb.
  const shade = mesh(new THREE.CylinderGeometry(shadeR, shadeR * 0.82, shadeH, 32, 1, true), M.lampShade, {
    name: "lampShade",
    position: [0, shadeY, 0],
    castShadow: false,
    receiveShadow: false,
  });
  shade.userData.gi = false;
  lamp.add(shade);

  // Top cap.
  lamp.add(
    mesh(new THREE.CylinderGeometry(shadeR * 0.35, shadeR * 0.2, 0.025, 24), M.lampShade, {
      name: "lampCap",
      position: [0, shadeY + shadeH / 2 + 0.012, 0],
      castShadow: false,
      receiveShadow: false,
    })
  );

  // Small bulb. Real source, not decorative glow.
  const bulb = mesh(new THREE.SphereGeometry(0.035, 16, 12), M.bulb, {
    name: "lampBulb",
    position: [0, shadeY - 0.015, 0],
    castShadow: false,
    receiveShadow: false,
    gi: false,
  });
  lamp.add(bulb);

  // Anchor for the point light. Height above bulb slightly.
  const anchor = new THREE.Object3D();
  anchor.name = "lampAnchor";
  anchor.position.set(0, shadeY - 0.01, 0);
  lamp.add(anchor);

  // Ceiling rose.
  lamp.add(
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 24), M.metal, {
      name: "ceilingRose",
      position: [0, -0.012, 0],
      castShadow: false,
    })
  );

  group.add(lamp);
  return group;
}
