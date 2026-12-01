import * as THREE from "three";
import { LAY } from "../layout.js";
import { mesh, roundedBox } from "../geometry.js";

export function buildShell(group, M) {
  const { w, d, h } = LAY.room;
  const wt = LAY.wallT;
  const ft = LAY.floorT;
  const ct = LAY.ceilT;

  // Real thickness. Inside faces are at x=±w/2, z=0, z=d, y=0, y=h.
  const floor = mesh(new THREE.BoxGeometry(w + 2 * wt, ft, d + 2 * wt), M.floor, {
    name: "floor",
    position: [0, -ft / 2, d / 2],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(floor);

  const ceiling = mesh(new THREE.BoxGeometry(w + 2 * wt, ct, d + 2 * wt), M.ceiling, {
    name: "ceiling",
    position: [0, h + ct / 2, d / 2],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(ceiling);

  const left = mesh(new THREE.BoxGeometry(wt, h, d + 2 * wt), M.wall, {
    name: "wallLeft",
    position: [-w / 2 - wt / 2, h / 2, d / 2],
    receiveShadow: true,
  });
  const right = mesh(new THREE.BoxGeometry(wt, h, d + 2 * wt), M.wall, {
    name: "wallRight",
    position: [w / 2 + wt / 2, h / 2, d / 2],
    receiveShadow: true,
  });
  const back = mesh(new THREE.BoxGeometry(w + 2 * wt, h, wt), M.wall, {
    name: "wallBack",
    position: [0, h / 2, d + wt / 2],
    receiveShadow: true,
  });
  group.add(left, right, back);

  // Window wall at z=0, built as four segments around the opening.
  const { x, width, height, sill } = LAY.win;
  const openingLeft = x - width / 2;
  const openingRight = x + width / 2;
  const roomLeft = -w / 2;
  const roomRight = w / 2;
  const z = -wt / 2;

  const bottomW = w + 2 * wt;
  const bottom = mesh(new THREE.BoxGeometry(bottomW, sill, wt), M.wall, {
    name: "wallWindowBottom",
    position: [0, sill / 2, z],
    receiveShadow: true,
  });
  group.add(bottom);

  const topH = h - sill - height;
  const top = mesh(new THREE.BoxGeometry(bottomW, topH, wt), M.wall, {
    name: "wallWindowTop",
    position: [0, sill + height + topH / 2, z],
    receiveShadow: true,
  });
  group.add(top);

  const leftW = openingLeft - roomLeft + wt;
  const leftSeg = mesh(new THREE.BoxGeometry(Math.max(0.01, leftW), height, wt), M.wall, {
    name: "wallWindowLeft",
    position: [(roomLeft + openingLeft) / 2, sill + height / 2, z],
    receiveShadow: true,
  });
  group.add(leftSeg);

  const rightW = roomRight + wt - openingRight;
  const rightSeg = mesh(new THREE.BoxGeometry(Math.max(0.01, rightW), height, wt), M.wall, {
    name: "wallWindowRight",
    position: [(openingRight + roomRight + wt) / 2, sill + height / 2, z],
    receiveShadow: true,
  });
  group.add(rightSeg);

  // Skirting. Small known shape against the walls.
  const sk = 0.012;
  const sh = 0.09;
  const sw = 0.018;
  const skirts = [
    [0, sh / 2, sw / 2, w, sh, sw],
    [0, sh / 2, d - sw / 2, w, sh, sw],
    [-w / 2 + sw / 2, sh / 2, d / 2, sw, sh, d],
    [w / 2 - sw / 2, sh / 2, d / 2, sw, sh, d],
  ];
  for (const [px, py, pz, sx, sy, sz] of skirts) {
    const m = mesh(roundedBox(sx, sy, sz, sk, 2), M.skirting, {
      name: "skirting",
      position: [px, py, pz],
      castShadow: false,
      receiveShadow: true,
    });
    group.add(m);
  }

  return group;
}
