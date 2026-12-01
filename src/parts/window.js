import * as THREE from "three";
import { LAY } from "../layout.js";
import { mesh, roundedBox } from "../geometry.js";

export function buildWindow(group, M) {
  const { x, width, height, sill, depth, frame } = LAY.win;
  const wt = LAY.wallT;
  const cx = x;
  const cy = sill + height / 2;
  const cz = -wt / 2; // window wall centre

  // Reveal inside the opening. Gives the window depth.
  const revealT = wt;
  const revealZ = revealT / 2;
  const reveal = [
    [cx, sill - 0.005, revealZ, width, 0.01, revealT, [0, 0, 0]],
    [cx, sill + height + 0.005, revealZ, width, 0.01, revealT, [0, 0, 0]],
    [cx - width / 2 + 0.005, cy, revealZ, 0.01, height, revealT, [0, 0, 0]],
    [cx + width / 2 - 0.005, cy, revealZ, 0.01, height, revealT, [0, 0, 0]],
  ];
  for (const [px, py, pz, sx, sy, sz] of reveal) {
    group.add(mesh(new THREE.BoxGeometry(sx, sy, sz), M.shadowGap, { name: "windowReveal", position: [px, py, pz], castShadow: false }));
  }

  // Frame: outer, inner, sash, sill. Simple joinery with small bevels.
  const f = frame;
  const frameZ = cz + depth / 2;
  const outerW = width + 2 * f;
  const outerH = height + 2 * f;

  // Outer frame segments.
  const outer = [
    [cx, sill - f / 2, frameZ, outerW, f, depth],
    [cx, sill + height + f / 2, frameZ, outerW, f, depth],
    [cx - width / 2 - f / 2, cy, frameZ, f, height, depth],
    [cx + width / 2 + f / 2, cy, frameZ, f, height, depth],
  ];
  for (const [px, py, pz, sx, sy, sz] of outer) {
    group.add(mesh(roundedBox(sx, sy, sz, 0.006, 2), M.windowFrame, { name: "windowOuterFrame", position: [px, py, pz] }));
  }

  // Sash inside, slightly proud.
  const sashT = 0.035;
  const sashZ = frameZ + depth / 2 + sashT / 2;
  const sashW = width - 0.01;
  const sashH = height - 0.01;
  const sash = [
    [cx, sill + 0.005 + sashT / 2, sashZ, sashW, sashT, sashT],
    [cx, sill + height - 0.005 - sashT / 2, sashZ, sashW, sashT, sashT],
    [cx - sashW / 2 + sashT / 2, cy, sashZ, sashT, sashH, sashT],
    [cx + sashW / 2 - sashT / 2, cy, sashZ, sashT, sashH, sashT],
  ];
  for (const [px, py, pz, sx, sy, sz] of sash) {
    group.add(mesh(roundedBox(sx, sy, sz, 0.004, 2), M.windowFrame, { name: "windowSash", position: [px, py, pz] }));
  }

  // Glazing beads.
  const bead = 0.012;
  const beadZ = sashZ + sashT / 2 + bead / 2;
  const beads = [
    [cx, sill + 0.018 + bead / 2, beadZ, sashW - 0.02, bead, bead],
    [cx, sill + height - 0.018 - bead / 2, beadZ, sashW - 0.02, bead, bead],
    [cx - sashW / 2 + 0.018 + bead / 2, cy, beadZ, bead, sashH - 0.02, bead],
    [cx + sashW / 2 - 0.018 - bead / 2, cy, beadZ, bead, sashH - 0.02, bead],
  ];
  for (const [px, py, pz, sx, sy, sz] of beads) {
    group.add(mesh(roundedBox(sx, sy, sz, 0.002, 1), M.windowFrame, { name: "glazingBead", position: [px, py, pz], castShadow: false }));
  }

  // Sill, slightly proud.
  group.add(
    mesh(roundedBox(width + 2 * f + 0.08, 0.045, depth + 0.14, 0.006, 2), M.windowFrame, {
      name: "windowSill",
      position: [cx, sill - f - 0.022, cz + depth / 2 + 0.04],
    })
  );

  // Glass, two panes split by a mullion? Keep quiet: one pane with slight thickness.
  const glassW = sashW - 2 * sashT;
  const glassH = sashH - 2 * sashT;
  const glassZ = sashZ + sashT / 2 + 0.004;
  const glass = mesh(new THREE.BoxGeometry(glassW, glassH, 0.008), M.glass, {
    name: "windowGlass",
    position: [cx, cy, glassZ],
    castShadow: false,
    receiveShadow: false,
    gi: false,
  });
  glass.renderOrder = 2;
  group.add(glass);

  // Outside. Not a model, just a quiet background to occlude against.
  const outside = mesh(new THREE.PlaneGeometry(8, 6), M.outside, {
    name: "outside",
    position: [cx, cy, -wt - 0.02],
    rotation: [0, Math.PI, 0],
    castShadow: false,
    receiveShadow: false,
    gi: false,
  });
  group.add(outside);

  // Light-tight blocker outside the room. Never drawn. Keeps no light leaking through seams.
  const blocker = new THREE.Group();
  blocker.name = "lightTightBlocker";
  const { w, d, h } = LAY.room;
  const big = 20;
  const blockMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  blockMat.visible = false;
  const blockers = [
    [0, h / 2, -wt - big / 2, big, big, 0.01],
    [0, h / 2, d + wt + big / 2, big, big, 0.01],
    [-w / 2 - wt - big / 2, h / 2, d / 2, 0.01, big, big],
    [w / 2 + wt + big / 2, h / 2, d / 2, 0.01, big, big],
    [0, h + wt + big / 2, d / 2, big, 0.01, big],
    [0, -big / 2, d / 2, big, 0.01, big],
  ];
  for (const [px, py, pz, sx, sy, sz] of blockers) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), blockMat);
    m.position.set(px, py, pz);
    m.visible = false;
    m.userData.gi = false;
    blocker.add(m);
  }
  group.add(blocker);

  return group;
}
