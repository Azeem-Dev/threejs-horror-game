import * as THREE from "three";
import { roundedBox } from "../geometry.js";
import { buildSpiders, buildSpiderWebs } from "./spiders.js";
import { addCryptSmear, addFixture, addMuddyTracks, addRoomPlaque, dressWalls } from "./dressing.js";
import { dressGrandHall } from "./grand-hall.js";
import { dressCrypt } from "./crypt.js";
import { addAbandonedFurniture } from "./abandoned-furniture.js";

// Mega mansion, procedural, no external models.
export function buildMegaMansion(group, M, opts = {}) {
  const width = opts.width || 44;
  const depth = opts.depth || 36;
  const height = opts.height || 3.4;
  const wallT = opts.wallT || 0.18;
  const floorT = opts.floorT || 0.12;
  const ceilT = opts.ceilT || 0.12;

  const colliders = [];
  const rooms = [];
  const interactables = [];
  const lights = [];
  const walls = [];

  const mansion = new THREE.Group();
  mansion.name = "megaMansion";
  mansion.userData.width = width;
  mansion.userData.depth = depth;
  mansion.userData.height = height;
  group.add(mansion);

  function addCollider(object, name) {
    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object);
    box.expandByScalar(0.01);
    colliders.push({ box, name: name || object.name || "collider", object });
    return object;
  }

  function addBox(w, h, d, material, o = {}) {
    const geo = o.rounded ? roundedBox(w, h, d, o.radius || 0.01, o.segments || 2) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, material);
    m.name = o.name || "box";
    m.position.set(o.x || 0, o.y ?? h / 2, o.z || 0);
    if (o.rotation) m.rotation.set(...o.rotation);
    if (o.scale) m.scale.set(...o.scale);
    m.castShadow = o.castShadow ?? true;
    m.receiveShadow = o.receiveShadow ?? true;
    if (o.userData) Object.assign(m.userData, o.userData);
    mansion.add(m);
    if (o.collider !== false) addCollider(m, m.name);
    return m;
  }

  function addWall(x, z, w, d, h = height, name = "wall", o = {}) {
    const wall = addBox(w, h, d, M.wall, { x, z, y: (o.y ?? 0) + h / 2, name, castShadow: true, receiveShadow: true, ...o });
    wall.userData.blocksSight = true;
    const uv = wall.geometry.attributes.uv;
    const normals = wall.geometry.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const across = Math.abs(normals.getX(i)) > 0.5 ? d : w;
      uv.setXY(i, uv.getX(i) * across / 1.1, uv.getY(i) * h / 1.1);
    }
    walls.push(wall);
    return wall;
  }

  function addPoint(name, x, y, z, intensity = 1.2, color = 0xffd9a8, distance = 8, shadow = false) {
    const light = new THREE.PointLight(color, intensity, distance, 2);
    light.name = name;
    light.position.set(x, y, z);
    light.castShadow = shadow;
    if (shadow) light.shadow.mapSize.set(512, 512);
    mansion.add(light);
    lights.push(light);
    return light;
  }

  // Floor and ceiling.
  addBox(width + wallT * 2, floorT, depth + wallT * 2, M.floor, {
    name: "mansionFloor",
    y: -floorT / 2,
    collider: false,
    castShadow: false,
    receiveShadow: true,
  });
  const hallHeight = 6.8;
  const hallHalfWidth = 9;
  const vestibuleEnd = -9;
  const wingWidth = width / 2 - hallHalfWidth;
  function ceiling(w, d, x, z, y) {
    addBox(w, ceilT, d, M.ceiling, { x, z, y: y + ceilT / 2, collider: false, castShadow: false });
  }
  for (const side of [-1, 1]) ceiling(wingWidth, depth, side * (hallHalfWidth + wingWidth / 2), 0, height);
  ceiling(hallHalfWidth * 2, vestibuleEnd + depth / 2, 0, (-depth / 2 + vestibuleEnd) / 2, height);
  ceiling(hallHalfWidth * 2, depth / 2 - vestibuleEnd, 0, (depth / 2 + vestibuleEnd) / 2, hallHeight);

  // Outer walls.
  addWall(0, -depth / 2 - wallT / 2, width + wallT * 2, wallT, height, "outerWallBack");
  addWall(0, depth / 2 + wallT / 2, width + wallT * 2, wallT, height, "outerWallFront");
  addWall(0, depth / 2 + wallT / 2, hallHalfWidth * 2, wallT, hallHeight - height, "upperHallEnd", { y: height });
  addWall(0, vestibuleEnd, hallHalfWidth * 2, wallT, hallHeight - height, "upperHallEntry", { y: height });
  addWall(-width / 2 - wallT / 2, 0, wallT, depth + wallT * 2, height, "outerWallLeft");
  const exitZ = 13.5;
  const exitWidth = 1.15;
  const eastWallX = width / 2 + wallT / 2;
  const eastWallEnds = [-depth / 2 - wallT, depth / 2 + wallT];
  for (const [from, to] of [[eastWallEnds[0], exitZ - exitWidth / 2], [exitZ + exitWidth / 2, eastWallEnds[1]]]) {
    addWall(eastWallX, (from + to) / 2, wallT, to - from, height, "outerWallRight");
  }

  const t = wallT;
  const h = height;
  const openHeight = 2.8;

  function portalX(x, centerZ, opening, fromZ, toZ, label) {
    for (const [from, to] of [[fromZ, centerZ - opening / 2], [centerZ + opening / 2, toZ]]) {
      addWall(x, (from + to) / 2, t, to - from, h, label);
    }
    addWall(x, centerZ, t, opening, h - openHeight, label, { y: openHeight });
    for (const edge of [-1, 1]) {
      addBox(0.32, openHeight, 0.16, M.shelfWood, {
        x, z: centerZ + edge * opening / 2, collider: false, castShadow: false,
      });
    }
    addBox(0.34, 0.2, opening + 0.18, M.shelfWood, {
      x, y: openHeight, z: centerZ, collider: false, castShadow: false,
    });
  }

  const entryOpening = 2.4;
  const entryWing = hallHalfWidth - entryOpening;
  for (const side of [-1, 1]) {
    addWall(side * (entryOpening + entryWing / 2), vestibuleEnd, entryWing, t, h, "vestibulePartition");
    addBox(0.2, 3.05, 0.35, M.shelfWood, { x: side * entryOpening, z: vestibuleEnd, collider: false });
  }
  addWall(0, vestibuleEnd, entryOpening * 2, t, h - 3, "vestibuleLintel", { y: 3 });
  addBox(entryOpening * 2 + 0.22, 0.22, 0.34, M.shelfWood, {
    y: 3, z: vestibuleEnd, name: "entryLintel", collider: false,
  });

  const wings = [
    { side: -1, names: ["familyCrypt", "library", "ballroom"], titles: ["Family Crypt", "Library", "Ballroom"] },
    { side: 1, names: ["servantsWing", "dining", "kitchen"], titles: ["Servants’ Rooms", "Dining Room", "Kitchen"] },
  ];
  const bays = [[-depth / 2, -8, -13], [-8, 2, -4], [2, depth / 2, 8]];
  const portals = [];
  for (const { side, names, titles } of wings) {
    const x = side * hallHalfWidth;
    for (const [index, [from, to, center]] of bays.entries()) {
      const name = names[index];
      portalX(x, center, 2.3, from, to, name);
      addRoomPlaque(mansion, x, center, titles[index]);
      portals.push({ x, z: center });
      rooms.push({ name, x: side * (hallHalfWidth + wingWidth / 2), z: (from + to) / 2, w: wingWidth, d: to - from });
    }
    const partitionX = side * (hallHalfWidth + wingWidth / 2);
    for (const z of [-8, 2]) addWall(partitionX, z, wingWidth, t, h, "roomPartition");
    addWall(x, (vestibuleEnd + depth / 2) / 2, t, depth / 2 - vestibuleEnd, hallHeight - h, "upperGallery", { y: h });
  }
  rooms.push({ name: "grandHall", x: 0, z: (vestibuleEnd + depth / 2) / 2, w: hallHalfWidth * 2, d: depth / 2 - vestibuleEnd });
  dressWalls(mansion, walls, M);
  dressGrandHall(mansion, M, addCollider);
  dressCrypt(mansion, M, addCollider);
  addAbandonedFurniture(mansion, M, addCollider);
  addMuddyTracks(mansion);
  addCryptSmear(mansion);

  // Furniture. Simple silhouettes, contact shadows, no flat empty areas.
  function furniture(name, x, z, w, d, fh, material, y = 0, collider = true) {
    return addBox(w, fh, d, material, { name, x, z, y: y + fh / 2, rounded: true, radius: 0.012, collider });
  }

  // Grand hall.
  furniture("grandRug", 0, 1.4, 2.9, 18, 0.018, M.runner, 0, false);
  furniture("piano", -6.5, -3.8, 1.4, 0.55, 1.05, M.shadowGap, 0);
  furniture("bookshelf", 6.5, -3.8, 1.5, 0.35, 1.8, M.shelfWood, 0);

  // Library.
  furniture("libraryTable", -15, -4, 1.4, 0.8, 0.75, M.wood, 0);
  furniture("libraryShelf", -19.5, -4, 0.35, 4.2, 1.8, M.shelfWood, 0);
  furniture("libraryShelf", -19.5, -8, 0.35, 2.2, 1.8, M.shelfWood, 0);
  furniture("readingChair", -13.5, -5.5, 0.8, 0.8, 0.85, M.fabric, 0);

  // Dining.
  furniture("diningTable", 15, -4, 3.0, 1.2, 0.78, M.wood, 0);
  for (const x of [13.4, 16.6]) {
    furniture("diningChair", x, -5.6, 0.45, 0.45, 0.85, M.fabric, 0);
    furniture("diningChair", x, -2.4, 0.45, 0.45, 0.85, M.fabric, 0);
  }
  furniture("sideboard", 19.5, -4, 0.4, 2.4, 0.9, M.shelfWood, 0);

  // Kitchen.
  furniture("kitchenCounter", 19.3, 9, 0.75, 4.5, 0.92, M.wall, 0);
  furniture("kitchenIsland", 15, 9, 1.6, 0.9, 0.9, M.wall, 0);
  furniture("fridge", 19.3, 12.5, 0.75, 0.75, 1.8, M.metal, 0);
  furniture("stove", 19.3, 5.5, 0.75, 0.75, 0.92, M.shadowGap, 0);

  // Ballroom.
  furniture("ballroomRug", -15, 9, 6.5, 5.5, 0.018, M.rug, 0, false);
  furniture("ballroomSeating", -18, 11, 0.8, 2.5, 0.85, M.fabric, 0);
  furniture("ballroomSeating", -12, 11, 0.8, 2.5, 0.85, M.fabric, 0);

  // Study.
  furniture("studyDesk", 0, 12, 1.8, 0.8, 0.78, M.wood, 0);
  furniture("studyChair", 0, 13.2, 0.5, 0.5, 0.9, M.fabric, 0);
  furniture("studyShelf", 4.5, 12, 0.35, 3.0, 1.8, M.shelfWood, 0);

  // Servants wing.
  furniture("servantsTable", 15, -13, 1.0, 0.6, 0.75, M.wood, 0);
  furniture("servantsShelf", 19.5, -13, 0.35, 3.0, 1.8, M.shelfWood, 0);

  // Spider webs and spiders. Procedural, no external models, no cute replacements.
  const spiderWebs = buildSpiderWebs(mansion, { width, depth, height });
  const spiders = buildSpiders(mansion, 14);

  // Horror props and interactables.
  const key = addBox(0.09, 0.025, 0.14, M.metal, { name: "exitKey", x: 19.1, z: 10.55, y: 0.936, rounded: true, radius: 0.004, collider: false });
  key.userData.type = "key";
  key.userData.interactable = true;
  key.userData.interactableRoot = key;
  interactables.push(key);
  // Key teeth.
  const tooth = new THREE.Mesh(roundedBox(0.025, 0.018, 0.055, 0.002, 1), M.metal);
  tooth.position.set(0.045, 0, 0.06);
  key.add(tooth);

  const note = addBox(0.18, 0.002, 0.24, M.paper, { name: "note", x: -0.55, z: 12.12, y: 0.782, rounded: true, radius: 0.001, collider: false });
  note.userData.type = "note";
  note.userData.interactable = true;
  note.userData.interactableRoot = note;
  interactables.push(note);

  const hidingSpot = addBox(0.95, h - 0.15, 0.55, M.shadowGap, { name: "hidingSpot", x: -4.55, z: 0.0, y: (h - 0.15) / 2, collider: false });
  hidingSpot.userData.type = "hidingSpot";
  hidingSpot.userData.interactable = true;
  hidingSpot.userData.interactableRoot = hidingSpot;
  hidingSpot.userData.prompt = "E hide";
  interactables.push(hidingSpot);
  // Closet door visual.
  addBox(0.9, h - 0.2, 0.04, M.wall, { name: "closetDoor", x: -4.55, z: 0.29, y: (h - 0.2) / 2, collider: false });

  const exitDoor = addBox(wallT, 2.35, exitWidth, M.wood, { name: "exitDoor", x: eastWallX, z: exitZ });
  exitDoor.userData.type = "exitDoor";
  exitDoor.userData.interactable = true;
  exitDoor.userData.interactableRoot = exitDoor;
  exitDoor.userData.locked = true;
  interactables.push(exitDoor);
  addBox(wallT, h - 2.35, exitWidth, M.wall, {
    name: "exitLintel", x: eastWallX, y: (h + 2.35) / 2, z: exitZ,
  });
  addBox(0.065, 0.08, 0.13, M.metal, {
    name: "exitHandle", x: width / 2 - 0.025, y: 1, z: exitZ + 0.39, collider: false,
  });

  // Horror lights. No decorative particles, no glowing orbs; real practicals only.
  const fixtureY = h - 0.62;
  addPoint("entryPractical", -1.4, fixtureY, -10.8, 11, 0xffc488, 9);
  addPoint("hallPractical", 1.8, fixtureY, -2, 22, 0xffb979, 12);
  addPoint("libraryPractical", -15, fixtureY, -4, 13, 0xffca94, 8);
  addPoint("diningPractical", 15, fixtureY, -4, 16, 0xffbc80, 8);
  addPoint("kitchenPractical", 15, fixtureY, 9, 13, 0xb6d7e5, 8);
  addPoint("ballroomPractical", -15, fixtureY, 9, 17, 0xacc5df, 8);
  addPoint("studyPractical", 0, fixtureY, 12, 11, 0xffbe83, 8);
  addPoint("cellarPractical", -21, fixtureY, -13, 8, 0xa9c4d9, 7);
  addPoint("servantsPractical", 15, fixtureY, -13, 9, 0xe2bd91, 7);
  for (const light of lights) addFixture(mansion, light, h, M.metal);
  addPoint("exitPractical", width / 2 - 0.9, fixtureY, exitZ, 15, 0xffbe83, 6);
  addFixture(mansion, lights.at(-1), h, M.metal);

  return {
    group: mansion,
    colliders,
    rooms,
    portals,
    interactables,
    lights,
    size: { width, depth, height },
    exitDoor,
    key,
    note,
    hidingSpot,
    spiders,
    spiderWebs,
  };
}
