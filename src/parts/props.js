import * as THREE from "three";
import { LAY } from "../layout.js";
import { mesh, roundedBox } from "../geometry.js";

export function buildProps(group, M) {
  const { table } = LAY.furniture;
  const tableTopY = table.top + table.h;

  // Closed book on the table.
  const book = new THREE.Group();
  book.name = "book";
  book.position.set(table.x - 0.18, tableTopY + 0.014, table.z + 0.03);
  book.rotation.y = 0.18;
  const bookW = 0.18;
  const bookD = 0.24;
  const bookH = 0.028;
  book.add(mesh(roundedBox(bookW, bookH, bookD, 0.004, 2), M.bookCover, { name: "bookCover", position: [0, 0, 0] }));
  book.add(mesh(roundedBox(bookW - 0.012, 0.018, bookD - 0.012, 0.002, 1), M.paper, { name: "bookPages", position: [0, 0.002, 0], castShadow: false }));
  // Slightly proud spine.
  book.add(mesh(roundedBox(0.012, bookH + 0.002, bookD, 0.003, 1), M.bookCover, { name: "bookSpine", position: [-bookW / 2 + 0.006, 0, 0], castShadow: false }));
  group.add(book);

  // Ceramic cup and saucer.
  const cupX = table.x + 0.22;
  const cupZ = table.z - 0.08;
  const saucer = mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.012, 32), M.ceramic, {
    name: "saucer",
    position: [cupX, tableTopY + 0.006, cupZ],
  });
  group.add(saucer);

  const cupMat = M.ceramic.clone();
  cupMat.side = THREE.DoubleSide;
  const cup = mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.09, 32, 1, true), cupMat, {
    name: "cup",
    position: [cupX, tableTopY + 0.012 + 0.045, cupZ],
    receiveShadow: true,
  });
  cup.castShadow = true;
  group.add(cup);

  const cupBottom = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.006, 32), M.ceramic, {
    name: "cupBottom",
    position: [cupX, tableTopY + 0.012 + 0.003, cupZ],
    castShadow: false,
  });
  group.add(cupBottom);

  // Cup handle: U-shaped tube on +X, connected to the cup rim. No odd torus rotation.
  const cupY = tableTopY + 0.012 + 0.045;
  const handleReach = 0.036;
  const handleRise = 0.026;
  const handleRadius = 0.007;
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(cupX + 0.042, cupY + handleRise, cupZ),
    new THREE.Vector3(cupX + 0.048 + handleReach * 0.45, cupY + handleRise, cupZ),
    new THREE.Vector3(cupX + 0.048 + handleReach, cupY, cupZ),
    new THREE.Vector3(cupX + 0.048 + handleReach * 0.45, cupY - handleRise, cupZ),
    new THREE.Vector3(cupX + 0.042, cupY - handleRise, cupZ),
  ]);
  const handle = mesh(new THREE.TubeGeometry(handleCurve, 24, handleRadius, 8, false), M.ceramic, {
    name: "cupHandle",
    castShadow: true,
  });
  group.add(handle);

  // Two quiet books on shelf. Small known objects.
  const shelf = LAY.furniture.shelf;
  const shelfBook1 = mesh(roundedBox(0.04, 0.16, 0.12, 0.003, 1), M.bookCover, {
    name: "shelfBook",
    position: [shelf.x - 0.22, shelf.y + 0.10, shelf.z],
  });
  const shelfBook2 = mesh(roundedBox(0.035, 0.13, 0.10, 0.003, 1), M.paper, {
    name: "shelfBook",
    position: [shelf.x - 0.16, shelf.y + 0.085, shelf.z + 0.01],
  });
  group.add(shelfBook1, shelfBook2);

  return group;
}
