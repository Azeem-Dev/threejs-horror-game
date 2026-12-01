import * as THREE from "three";
import { LAY } from "../layout.js";
import { mesh, roundedBox } from "../geometry.js";

export function buildFurniture(group, M) {
  const { rug, table, chair, shelf } = LAY.furniture;

  // Rug. Thin flat on floor. Not a shadow occluder for baked light in this live scene.
  const rugMesh = mesh(roundedBox(rug.w, rug.t, rug.d, 0.004, 1), M.rug, {
    name: "rug",
    position: [rug.x, rug.y, rug.z],
    castShadow: false,
    receiveShadow: true,
    bakeOccluder: false,
  });
  group.add(rugMesh);

  // Small wooden table near the window.
  const tableGroup = new THREE.Group();
  tableGroup.name = "table";
  tableGroup.position.set(table.x, table.y, table.z);

  const top = mesh(roundedBox(table.w, table.h, table.d, 0.012, 3), M.wood, {
    name: "tableTop",
    position: [0, table.top + table.h / 2, 0],
  });
  tableGroup.add(top);

  const legH = table.top;
  const legR = table.leg / 2;
  const legInsetX = table.w / 2 - table.leg * 0.9;
  const legInsetZ = table.d / 2 - table.leg * 0.9;
  const legGeo = new THREE.CylinderGeometry(legR, legR * 0.85, legH, 16);
  const legs = [
    [-legInsetX, legH / 2, -legInsetZ],
    [legInsetX, legH / 2, -legInsetZ],
    [-legInsetX, legH / 2, legInsetZ],
    [legInsetX, legH / 2, legInsetZ],
  ];
  for (const [px, py, pz] of legs) {
    tableGroup.add(mesh(legGeo, M.wood, { name: "tableLeg", position: [px, py, pz] }));
  }

  // Small stretcher under top. Bevelled.
  tableGroup.add(
    mesh(roundedBox(table.w - 0.18, 0.025, 0.035, 0.004, 2), M.wood, {
      name: "tableStretcher",
      position: [0, legH - 0.055, 0],
      castShadow: false,
    })
  );
  group.add(tableGroup);

  // Simple upholstered chair.
  const chairGroup = new THREE.Group();
  chairGroup.name = "chair";
  chairGroup.position.set(chair.x, chair.y, chair.z);
  chairGroup.rotation.y = chair.rotY;

  const seatH = chair.seat;
  const seat = mesh(roundedBox(chair.w, 0.09, chair.d, 0.025, 3), M.fabric, {
    name: "chairSeat",
    position: [0, seatH - 0.045, 0],
  });
  chairGroup.add(seat);

  const back = mesh(roundedBox(chair.w, chair.back - seatH + 0.06, 0.08, 0.025, 3), M.fabric, {
    name: "chairBack",
    position: [0, seatH + (chair.back - seatH) / 2 + 0.02, -chair.d / 2 + 0.04],
  });
  chairGroup.add(back);

  // Cushion fold on back.
  chairGroup.add(
    mesh(roundedBox(chair.w - 0.08, 0.05, 0.045, 0.012, 2), M.fabric, {
      name: "chairBackFold",
      position: [0, seatH + 0.12, -chair.d / 2 + 0.085],
      castShadow: false,
    })
  );

  const chairLegR = 0.026;
  const chairLegH = seatH - 0.09;
  const chairLegGeo = new THREE.CylinderGeometry(chairLegR, chairLegR * 0.8, chairLegH, 12);
  const cInset = chair.w / 2 - 0.08;
  const cInsetZ = chair.d / 2 - 0.08;
  for (const [px, pz] of [
    [-cInset, -cInsetZ],
    [cInset, -cInsetZ],
    [-cInset, cInsetZ],
    [cInset, cInsetZ],
  ]) {
    chairGroup.add(mesh(chairLegGeo, M.metal, { name: "chairLeg", position: [px, chairLegH / 2, pz] }));
  }
  group.add(chairGroup);

  // Back-wall shelf. Quiet, no decoration.
  const shelfGroup = new THREE.Group();
  shelfGroup.name = "shelf";
  shelfGroup.position.set(shelf.x, shelf.y, shelf.z);
  shelfGroup.add(mesh(roundedBox(shelf.w, shelf.h, shelf.d, 0.006, 2), M.shelfWood, { name: "shelfTop", position: [0, 0, 0] }));
  const bracketGeo = roundedBox(0.025, 0.12, 0.14, 0.003, 1);
  shelfGroup.add(mesh(bracketGeo, M.metal, { name: "shelfBracket", position: [-shelf.w / 2 + 0.09, -0.08, -0.02], castShadow: false }));
  shelfGroup.add(mesh(bracketGeo, M.metal, { name: "shelfBracket", position: [shelf.w / 2 - 0.09, -0.08, -0.02], castShadow: false }));
  group.add(shelfGroup);

  return group;
}
