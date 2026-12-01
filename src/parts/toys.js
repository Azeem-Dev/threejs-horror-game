import * as THREE from "three";
import { mesh, roundedBox } from "../geometry.js";

// Deterministic random. No Math.random or Date.
function rand(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function addFurShells(group, base, material, shells = 4, amount = 0.018) {
  for (let i = 1; i <= shells; i++) {
    const shell = new THREE.Mesh(base.geometry.clone(), material);
    shell.name = `${base.name || "fur"}Shell${i}`;
    shell.position.copy(base.position);
    shell.rotation.copy(base.rotation);
    shell.scale.copy(base.scale).multiplyScalar(1 + (amount * i) / shells);
    shell.castShadow = false;
    shell.receiveShadow = false;
    shell.userData.furShell = true;
    shell.userData.bakeOccluder = false;
    shell.userData.gi = false;
    group.add(shell);
  }
}

function addHairs(group, center, radius, count, length, seed = 71, name = "realHairs") {
  const rng = rand(seed);
  const hairGeo = new THREE.CylinderGeometry(0.00055, 0.00125, length, 5);
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0x8a6646,
    roughness: 0.96,
    metalness: 0,
    sheen: 0.25,
    sheenColor: 0xffffff,
  });
  const hairs = new THREE.InstancedMesh(hairGeo, hairMat, count);
  hairs.name = name;
  hairs.castShadow = true;
  hairs.receiveShadow = false;
  hairs.userData.realHairs = true;
  hairs.userData.gi = false;

  const dummy = new THREE.Object3D();
  const c = center.clone();
  const normal = new THREE.Vector3();
  const target = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    // Fibonacci sphere distribution, then tiny deterministic tilts.
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = i * 2.399963229728653 + rng() * 0.12;
    normal.set(Math.cos(theta) * r, y, Math.sin(theta) * r).normalize();

    dummy.position.copy(c).addScaledVector(normal, radius * 0.98 + length * 0.18);
    target.copy(c).add(normal);
    dummy.lookAt(target);
    dummy.rotateX(Math.PI / 2);
    dummy.rotateZ((rng() - 0.5) * 0.42);
    dummy.rotateX((rng() - 0.5) * 0.28);
    dummy.scale.set(1, 0.65 + rng() * 0.55, 1);
    dummy.updateMatrix();
    hairs.setMatrixAt(i, dummy.matrix);
  }

  hairs.instanceMatrix.needsUpdate = true;
  group.add(hairs);
  return hairs;
}

function addPart(group, geometry, material, opts = {}) {
  const base = mesh(geometry, material, {
    name: opts.name,
    position: opts.position || [0, 0, 0],
    rotation: opts.rotation || [0, 0, 0],
    scale: opts.scale || [1, 1, 1],
    castShadow: opts.castShadow ?? true,
    receiveShadow: opts.receiveShadow ?? true,
  });
  group.add(base);
  if (opts.furShells) addFurShells(group, base, material, opts.furShells, opts.furAmount || 0.018);
  return base;
}

export function buildTeddyBear(group, M, opts = {}) {
  const name = opts.name || "bigTeddyBear";
  const x = opts.x || 0;
  const z = opts.z || 0;
  const rotY = opts.rotY || 0;
  const scale = opts.scale ?? 1;
  const fur = M.fur || M.toyCream;
  const pink = M.toyPink || M.toyCream;
  const cream = M.toyCream || fur;
  const black = M.toyBlack || M.shadowGap;
  const yellow = M.toyYellow || cream;

  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  // Body.
  addPart(g, new THREE.CapsuleGeometry(0.22, 0.28, 8, 16), fur, {
    name: `${name}Body`,
    position: [0, 0.42, 0],
    furShells: 5,
    furAmount: 0.022,
  });
  addHairs(g, new THREE.Vector3(0, 0.42, 0), 0.245, 1200, 0.014, 71, `${name}BodyHairs`);

  // Belly.
  addPart(g, new THREE.SphereGeometry(0.13, 18, 14), cream, {
    name: `${name}Belly`,
    position: [0, 0.43, 0.18],
    scale: [0.82, 1.08, 0.45],
    furShells: 2,
    furAmount: 0.012,
  });

  // Head.
  addPart(g, new THREE.SphereGeometry(0.19, 24, 18), fur, {
    name: `${name}Head`,
    position: [0, 0.84, 0],
    furShells: 5,
    furAmount: 0.018,
  });
  addHairs(g, new THREE.Vector3(0, 0.84, 0), 0.205, 950, 0.012, 83, `${name}HeadHairs`);

  // Snout.
  addPart(g, new THREE.SphereGeometry(0.072, 18, 12), cream, {
    name: `${name}Snout`,
    position: [0, 0.805, 0.175],
    scale: [1.25, 0.75, 0.82],
    furShells: 2,
    furAmount: 0.012,
  });
  addPart(g, new THREE.SphereGeometry(0.018, 12, 10), black, {
    name: `${name}Nose`,
    position: [0, 0.835, 0.235],
    scale: [1.25, 0.85, 0.75],
    castShadow: false,
  });

  // Ears with inner pink. Real fur shells outside.
  for (const side of [-1, 1]) {
    addPart(g, new THREE.SphereGeometry(0.07, 16, 12), fur, {
      name: `${name}Ear`,
      position: [side * 0.145, 0.99, -0.015],
      scale: [1.0, 0.78, 0.55],
      furShells: 3,
      furAmount: 0.018,
    });
    addPart(g, new THREE.SphereGeometry(0.038, 12, 10), pink, {
      name: `${name}EarInner`,
      position: [side * 0.15, 1.0, 0.015],
      scale: [1.0, 0.72, 0.45],
      castShadow: false,
    });
  }

  // Eyes. Small known features, no flat face.
  for (const side of [-1, 1]) {
    addPart(g, new THREE.SphereGeometry(0.014, 12, 10), black, {
      name: `${name}Eye`,
      position: [side * 0.062, 0.885, 0.172],
      scale: [0.85, 1.15, 0.65],
      castShadow: false,
    });
    addPart(g, new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), {
      name: `${name}EyeSpark`,
      position: [side * 0.058, 0.892, 0.183],
      castShadow: false,
      receiveShadow: false,
    });
  }

  // Arms.
  for (const side of [-1, 1]) {
    addPart(g, new THREE.CapsuleGeometry(0.072, 0.20, 6, 12), fur, {
      name: `${name}Arm`,
      position: [side * 0.255, 0.49, 0.025],
      rotation: [0, 0, side * 0.72],
      furShells: 3,
      furAmount: 0.016,
    });
    addPart(g, new THREE.SphereGeometry(0.065, 14, 10), fur, {
      name: `${name}Paw`,
      position: [side * 0.36, 0.42, 0.055],
      scale: [1.1, 0.85, 0.9],
      furShells: 2,
      furAmount: 0.014,
    });
  }

  // Legs.
  for (const side of [-1, 1]) {
    addPart(g, new THREE.CapsuleGeometry(0.095, 0.16, 6, 12), fur, {
      name: `${name}Leg`,
      position: [side * 0.13, 0.18, 0.04],
      furShells: 3,
      furAmount: 0.016,
    });
    addPart(g, new THREE.SphereGeometry(0.082, 14, 10), fur, {
      name: `${name}Foot`,
      position: [side * 0.15, 0.07, 0.09],
      scale: [1.15, 0.65, 1.25],
      furShells: 2,
      furAmount: 0.014,
    });
  }

  // Stitched seams. Real tiny geometry, not texture-only marks.
  const seamMat = M.shadowGap || black;
  const seams = [
    [[0, 0.42, 0.225], [0.001, 0.42, 0.225], [0.18, 0.001, 0.012], [0, 0, 0]],
    [[0, 0.84, 0.195], [0.001, 0.84, 0.195], [0.14, 0.001, 0.010], [0, 0, 0]],
    [[0, 0.72, 0.0], [0.001, 0.72, 0.0], [0.001, 0.001, 0.22], [0, 0, 0]],
  ];
  for (const [a, b, s, r] of seams) {
    const curve = new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b));
    const tube = new THREE.TubeGeometry(curve, 1, 0.0015, 6, false);
    const m = mesh(tube, seamMat, { name: `${name}Stitch`, position: [0, 0, 0], rotation: r, scale: s, castShadow: false });
    // Use scale only for orientation fallback; simple seams are tiny and readable.
    m.scale.set(1, 1, 1);
    g.add(m);
  }

  // Tiny badge stitch on belly, not a glowing accent.
  const badge = mesh(new THREE.TorusGeometry(0.025, 0.0012, 6, 18), yellow, {
    name: `${name}Badge`,
    position: [0, 0.48, 0.245],
    rotation: [Math.PI / 2, 0, 0],
    castShadow: false,
  });
  g.add(badge);

  g.scale.setScalar(scale);
  group.add(g);
  return g;
}

function buildWoodenTrain(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "woodenTrain";
  g.position.set(opts.x || 0, 0.018, opts.z || 0);
  g.rotation.y = opts.rotY || 0;

  const wood = M.toyWood || M.wood;
  const red = M.toyRed;
  const blue = M.toyBlue;
  const yellow = M.toyYellow;
  const black = M.shadowGap;

  // Engine.
  g.add(mesh(roundedBox(0.16, 0.09, 0.11, 0.008, 2), red, { name: "trainEngine", position: [0, 0.075, 0] }));
  g.add(mesh(roundedBox(0.07, 0.065, 0.09, 0.006, 2), red, { name: "trainCab", position: [0.07, 0.125, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 18), M.ceramic, { name: "trainChimney", position: [-0.045, 0.145, 0], rotation: [Math.PI / 2, 0, 0], castShadow: false }));

  // Cars.
  for (let i = 0; i < 3; i++) {
    const x = -0.15 - i * 0.145;
    const mat = i === 0 ? blue : i === 1 ? yellow : red;
    g.add(mesh(roundedBox(0.12, 0.075, 0.105, 0.006, 2), mat, { name: "trainCar", position: [x, 0.075, 0] }));
    g.add(mesh(roundedBox(0.075, 0.025, 0.09, 0.003, 1), wood, { name: "trainCarBed", position: [x, 0.105, 0], castShadow: false }));
  }

  // Wheels.
  const wheelGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14);
  const wheelCount = 4 + 3 * 4;
  for (let i = 0; i < wheelCount; i++) {
    const carIndex = Math.floor(i / 4);
    const side = i % 2 === 0 ? -1 : 1;
    const axle = i % 4 < 2 ? 0.032 : -0.032;
    const xBase = carIndex === 0 ? 0 : -0.15 - (carIndex - 1) * 0.145;
    const w = mesh(wheelGeo, black, {
      name: "trainWheel",
      position: [xBase + axle, 0.024, side * 0.058],
      rotation: [Math.PI / 2, 0, 0],
      castShadow: true,
    });
    g.add(w);
  }

  group.add(g);
  return g;
}

function buildBlocks(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "woodenBlocks";
  g.position.set(opts.x || 0, 0, opts.z || 0);
  const mats = [M.toyRed, M.toyBlue, M.toyYellow, M.toyGreen, M.toyOrange, M.toyCream, M.toyWood];
  const sizes = [0.075, 0.065, 0.055];
  const cols = 4;
  const rows = 3;
  let i = 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const s = sizes[(i + row) % sizes.length];
      const mat = mats[i % mats.length];
      const stacked = row === 1 && col === 1 ? 0.08 : 0;
      const block = mesh(roundedBox(s, s, s, 0.006, 2), mat, {
        name: "woodenBlock",
        position: [(col - (cols - 1) / 2) * 0.09, s / 2 + stacked, (row - 1) * 0.085],
        rotation: [0, (i % 3 - 1) * 0.12, 0],
      });
      g.add(block);
      i++;
    }
  }
  // A tower of smaller blocks.
  for (let j = 0; j < 4; j++) {
    const s = 0.055 - j * 0.006;
    g.add(mesh(roundedBox(s, s, s, 0.004, 1), mats[(j + 2) % mats.length], {
      name: "blockTower",
      position: [0.48, s / 2 + j * 0.052, -0.07],
      rotation: [0, j * 0.16, 0],
    }));
  }
  group.add(g);
  return g;
}

function buildStackingRings(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "stackingRings";
  g.position.set(opts.x || 0, 0, opts.z || 0);
  const mats = [M.toyRed, M.toyBlue, M.toyYellow, M.toyGreen, M.toyOrange];
  const pegH = 0.30;
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, pegH, 18), M.toyWood || M.wood, { name: "ringPeg", position: [0, pegH / 2, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.018, 24), M.toyWood || M.wood, { name: "ringBase", position: [0, 0.009, 0] }));
  const ringGeo = new THREE.TorusGeometry(0.055, 0.009, 10, 28);
  for (let i = 0; i < 5; i++) {
    const r = 0.055 - i * 0.006;
    const geo = new THREE.TorusGeometry(r, 0.008, 10, 28);
    g.add(mesh(geo, mats[i % mats.length], { name: "stackingRing", position: [0, 0.035 + i * 0.025, 0], rotation: [Math.PI / 2, 0, 0] }));
  }
  group.add(g);
  return g;
}

function buildRattle(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "rattle";
  g.position.set(opts.x || 0, 0.075, opts.z || 0);
  g.rotation.z = 0.35;
  const red = M.toyRed;
  const yellow = M.toyYellow;
  g.add(mesh(new THREE.CapsuleGeometry(0.025, 0.09, 6, 12), red, { name: "rattleHandle", position: [0, 0, 0], rotation: [0, 0, Math.PI / 2] }));
  g.add(mesh(new THREE.SphereGeometry(0.055, 18, 12), yellow, { name: "rattleBall", position: [0.075, 0, 0] }));
  const beadGeo = new THREE.SphereGeometry(0.012, 10, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(mesh(beadGeo, i % 2 ? red : M.toyBlue, { name: "rattleBead", position: [0.075 + Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0], castShadow: true }));
  }
  group.add(g);
  return g;
}

function buildSoftBall(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "softBall";
  g.position.set(opts.x || 0, opts.y ?? 0.11, opts.z || 0);
  const ball = mesh(new THREE.SphereGeometry(opts.r || 0.11, 32, 24), M.toyBall || M.toyBlue, { name: "softBallSurface", position: [0, 0, 0] });
  g.add(ball);
  // Simple stitch lines. No flat sphere.
  const stitch = new THREE.TorusGeometry(0.08, 0.002, 6, 32, Math.PI * 1.2);
  g.add(mesh(stitch, M.shadowGap, { name: "ballStitch", position: [0, 0, 0], rotation: [Math.PI / 2, 0.3, 0], castShadow: false }));
  group.add(g);
  return g;
}

function buildStuffedBunny(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "stuffedBunny";
  g.position.set(opts.x || 0, 0, opts.z || 0);
  g.rotation.y = opts.rotY || 0;
  const fur = M.toyCream;
  const pink = M.toyPink;
  g.add(mesh(new THREE.SphereGeometry(0.13, 18, 14), fur, { name: "bunnyBody", position: [0, 0.14, 0] }));
  g.add(mesh(new THREE.SphereGeometry(0.1, 18, 14), fur, { name: "bunnyHead", position: [0, 0.3, 0.02] }));
  for (const side of [-1, 1]) {
    g.add(mesh(new THREE.CapsuleGeometry(0.025, 0.12, 6, 10), fur, { name: "bunnyEar", position: [side * 0.045, 0.43, -0.01], rotation: [0, 0, side * 0.12] }));
    g.add(mesh(new THREE.CapsuleGeometry(0.014, 0.065, 6, 10), pink, { name: "bunnyEarInner", position: [side * 0.045, 0.43, 0.015], rotation: [0, 0, side * 0.12], castShadow: false }));
  }
  g.add(mesh(new THREE.SphereGeometry(0.025, 10, 8), pink, { name: "bunnyNose", position: [0, 0.295, 0.105], castShadow: false }));
  g.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), fur, { name: "bunnyTail", position: [0, 0.15, -0.125] }));
  group.add(g);
  return g;
}

function buildKitchenSet(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "toyKitchenSet";
  g.position.set(opts.x || 0, 0, opts.z || 0);
  const red = M.toyRed;
  const blue = M.toyBlue;
  const yellow = M.toyYellow;
  const cream = M.toyCream;
  // Mini fridge/pantry.
  g.add(mesh(roundedBox(0.16, 0.22, 0.12, 0.008, 2), red, { name: "toyFridge", position: [0, 0.11, 0] }));
  g.add(mesh(roundedBox(0.12, 0.075, 0.09, 0.006, 2), cream, { name: "toyPot", position: [0.02, 0.037, 0.16] }));
  // Spoon.
  g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 8), M.metal, { name: "toySpoon", position: [-0.13, 0.02, 0.11], rotation: [0, 0, Math.PI / 2] }));
  g.add(mesh(new THREE.SphereGeometry(0.014, 10, 8), M.metal, { name: "toySpoonHead", position: [-0.07, 0.02, 0.11], scale: [1.4, 0.55, 1], castShadow: false }));
  // Plate and cup.
  g.add(mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.008, 24), cream, { name: "toyPlate", position: [0.15, 0.004, 0.09] }));
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.06, 20, 1, true), blue, { name: "toyCup", position: [0.15, 0.03, -0.04] }));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 20), blue, { name: "toyCupBottom", position: [0.15, 0.002, -0.04], castShadow: false }));
  // Tiny food blocks.
  g.add(mesh(roundedBox(0.025, 0.025, 0.025, 0.003, 1), yellow, { name: "toyFood", position: [0.13, 0.016, 0.10] }));
  g.add(mesh(roundedBox(0.025, 0.025, 0.025, 0.003, 1), red, { name: "toyFood", position: [0.17, 0.016, 0.10] }));
  group.add(g);
  return g;
}

function buildToyChest(group, M, opts = {}) {
  const g = new THREE.Group();
  g.name = "toyChest";
  g.position.set(opts.x || 0, 0, opts.z || 0);
  const wood = M.toyWood || M.wood;
  const red = M.toyRed;
  const w = 0.55;
  const d = 0.34;
  const h = 0.28;
  const t = 0.035;
  // Box walls.
  g.add(mesh(roundedBox(w, t, d, 0.006, 1), wood, { name: "chestFloor", position: [0, t / 2, 0] }));
  g.add(mesh(roundedBox(w, h, t, 0.006, 1), wood, { name: "chestFront", position: [0, h / 2, d / 2 - t / 2] }));
  g.add(mesh(roundedBox(w, h, t, 0.006, 1), wood, { name: "chestBack", position: [0, h / 2, -d / 2 + t / 2] }));
  g.add(mesh(roundedBox(t, h, d, 0.006, 1), wood, { name: "chestSide", position: [-w / 2 + t / 2, h / 2, 0] }));
  g.add(mesh(roundedBox(t, h, d, 0.006, 1), wood, { name: "chestSide", position: [w / 2 - t / 2, h / 2, 0] }));
  // Open lid, hinged back.
  const lid = mesh(roundedBox(w + 0.02, t, d + 0.02, 0.006, 1), red, {
    name: "chestOpenLid",
    position: [0, h + t / 2, -d / 2 - t / 2],
    rotation: [1.05, 0, 0],
  });
  g.add(lid);
  // Red rim.
  g.add(mesh(roundedBox(w + 0.01, 0.018, 0.012, 0.003, 1), red, { name: "chestRim", position: [0, h - 0.009, d / 2], castShadow: false }));
  // Hardware.
  g.add(mesh(roundedBox(0.06, 0.025, 0.012, 0.003, 1), M.metal, { name: "chestLatch", position: [0, h * 0.55, d / 2 + 0.006], castShadow: false }));
  group.add(g);
  return g;
}

export function buildToys(group, M) {
  const toys = new THREE.Group();
  toys.name = "toys";

  // Big teddy bear with real instanced hairs plus fur shells.
  buildTeddyBear(toys, M, { name: "bigTeddyBear", x: -1.72, z: 0.78, rotY: 0.28, scale: 1.02 });
  buildTeddyBear(toys, M, { name: "smallStuffedTeddy", x: 1.45, z: 1.28, rotY: -0.5, scale: 0.42 });

  buildToyChest(toys, M, { x: 1.70, z: 0.55, rotY: 0 });
  buildWoodenTrain(toys, M, { x: 0.72, z: 3.22, rotY: 0.12 });
  buildBlocks(toys, M, { x: 1.62, z: 2.98 });
  buildStackingRings(toys, M, { x: -1.78, z: 2.58 });
  buildRattle(toys, M, { x: -1.52, z: 1.42 });
  buildSoftBall(toys, M, { x: 1.70, z: 1.70, r: 0.105 });
  buildStuffedBunny(toys, M, { x: -0.62, z: 3.45, rotY: 0.3 });
  buildKitchenSet(toys, M, { x: -1.62, z: 3.28 });

  group.add(toys);
  return toys;
}
