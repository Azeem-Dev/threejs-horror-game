import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paintTexture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function flagstoneTexture() {
  const random = seededRandom(4132);
  const texture = paintTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#191b1a";
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col < 4; col++) {
        const x = col * 64 + (row % 2) * 32;
        const y = row * 64;
        const shade = 48 + Math.floor(random() * 12);
        ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 2})`;
        ctx.fillRect(x + 1, y + 1, 62, 62);
        ctx.fillStyle = "#77796f55";
        ctx.fillRect(x + 1, y + 1, 62, 1);
      }
    }
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = random() > 0.6 ? "#92948815" : "#080b092b";
      ctx.fillRect(random() * 256, random() * 256, random() * 3 + 0.5, random() * 2 + 0.5);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 4);
  return texture;
}

function bloodTexture() {
  const random = seededRandom(1237);
  return paintTexture(512, 256, (ctx) => {
    // The trail leads from the aisle toward a disturbed grave.
    for (let i = 0; i < 90; i++) {
      const progress = random();
      const x = 42 + progress * 430;
      const y = 65 + progress * 88 + Math.sin(progress * 9) * 20;
      const spread = 5 + progress * 30;
      ctx.beginPath();
      ctx.ellipse(x, y + (random() - 0.5) * spread * 2,
        1 + random() * (progress > 0.6 ? 17 : 6), 1 + random() * 6, random() * Math.PI, 0, Math.PI * 2);
      ctx.fillStyle = i % 4 === 0 ? "#751a22aa" : "#4d1019c6";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(341, 160);
    ctx.bezierCurveTo(383, 136, 429, 145, 457, 160);
    ctx.bezierCurveTo(491, 170, 481, 205, 439, 198);
    ctx.bezierCurveTo(397, 197, 414, 172, 341, 160);
    ctx.fillStyle = "#57121bdd";
    ctx.fill();
  });
}

function headstoneGeometry(width, height, depth) {
  const outline = new THREE.Shape();
  outline.moveTo(-width / 2, 0);
  outline.lineTo(width / 2, 0);
  outline.lineTo(width / 2, height - width * 0.34);
  outline.quadraticCurveTo(width * 0.38, height - 0.05, 0, height);
  outline.quadraticCurveTo(-width * 0.38, height - 0.05, -width / 2, height - width * 0.34);
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline, {
    depth, curveSegments: 6, bevelThickness: 0.022, bevelSize: 0.018, bevelSegments: 1,
  });
}

export function dressCrypt(parent, materials, addCollider) {
  const crypt = new THREE.Group();
  crypt.name = "familyCrypt";
  parent.add(crypt);
  const stone = new THREE.MeshStandardMaterial({ color: 0x626a62, roughness: 0.94 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x3d4947, roughness: 0.9 });
  const iron = materials.shadowGap;
  const batches = new Map();

  function addPiece(geometry, material) {
    if (geometry.index) {
      const indexed = geometry;
      geometry = indexed.toNonIndexed();
      indexed.dispose();
    }
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  }

  function box(material, width, height, depth, x, y, z) {
    addPiece(new THREE.BoxGeometry(width, height, depth).translate(x, y, z), material);
  }

  function blockMovement(width, height, depth, x, z) {
    const bounds = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), stone);
    bounds.position.set(x, height / 2, z);
    addCollider(bounds, "familyGrave");
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18.7, 15.8),
    new THREE.MeshStandardMaterial({ map: flagstoneTexture(), roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(-18.55, 0.007, -16);
  floor.receiveShadow = true;
  crypt.add(floor);

  const headstones = [
    [-12.7, -10.5, 1.25], [-16.4, -10.5, 1.12], [-20.1, -10.5, 1.42], [-23.8, -10.5, 0.96],
    [-12.7, -16.45, 1.12], [-16.4, -16.45, 1.44], [-20.1, -16.45, 1.2], [-23.8, -16.45, 1.3],
    [-14.5, -20.25, 1.22], [-18.2, -20.25, 0.93], [-21.9, -20.25, 1.34],
  ];
  for (const [index, [x, z, height]] of headstones.entries()) {
    box(trim, 2.62, 0.17, 1.4, x, 0.085, z);
    box(stone, 2.27, 0.15, 1.12, x, 0.225, z);
    const cover = new THREE.BoxGeometry(1.85, 0.07, 0.96);
    if (index === 5) cover.rotateY(0.15).translate(0.19, 0, 0.09);
    addPiece(cover.translate(x + 0.08, 0.335, z), index === 5 ? iron : trim);
    addPiece(headstoneGeometry(1.05, height, 0.18).rotateY(Math.PI / 2).translate(x - 1.12, 0.17, z), stone);
    // Recessed iron cross set against the upper part of the grave marker.
    box(iron, 0.028, 0.29, 0.075, x - 0.928, height * 0.76 + 0.17, z);
    box(iron, 0.028, 0.067, 0.24, x - 0.928, height * 0.79 + 0.17, z);
    blockMovement(2.62, height + 0.17, 1.4, x, z);
  }

  // A family vault terminates the aisle and anchors the cemetery silhouette.
  box(trim, 0.65, 0.35, 3.08, -27.38, 0.175, -13);
  box(stone, 0.42, 2.75, 3.05, -27.46, 1.58, -13);
  addPiece(headstoneGeometry(2.08, 2.34, 0.09).rotateY(Math.PI / 2).translate(-27.24, 0.32, -13), iron);
  for (const side of [-1, 1]) {
    box(trim, 0.48, 2.34, 0.31, -27.18, 1.46, -13 + side * 1.24);
    box(stone, 0.52, 0.18, 0.47, -27.15, 2.58, -13 + side * 1.24);
  }
  for (let i = -5; i <= 5; i++) {
    box(materials.metal, 0.043, 1.99 - Math.abs(i) * 0.05, 0.045, -27.096, 1.46, -13 + i * 0.16);
  }
  box(iron, 0.068, 0.11, 1.87, -27.058, 1.31, -13);
  blockMovement(0.76, 2.93, 3.08, -27.38, -13);

  const plaqueMap = paintTexture(384, 128, (ctx) => {
    ctx.fillStyle = "#403b31";
    ctx.fillRect(0, 0, 384, 128);
    ctx.strokeStyle = "#a89977";
    ctx.lineWidth = 2;
    ctx.strokeRect(7, 7, 370, 114);
    ctx.fillStyle = "#c0b38d";
    ctx.font = "32px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("BLACKWOOD", 192, 60);
    ctx.font = "18px Georgia";
    ctx.fillText("FAMILY VAULT", 192, 91);
  });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.47),
    new THREE.MeshStandardMaterial({ map: plaqueMap, roughness: 0.7 }));
  plaque.rotation.y = Math.PI / 2;
  plaque.position.set(-27.057, 2.91, -13);
  crypt.add(plaque);

  const stains = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 4.3),
    new THREE.MeshStandardMaterial({
      map: bloodTexture(), transparent: true, depthWrite: false, roughness: 0.58,
      emissive: 0x280308, emissiveIntensity: 0.18,
    }));
  stains.rotation.x = -Math.PI / 2;
  stains.rotation.z = Math.PI;
  stains.position.set(-14.08, 0.012, -14.29);
  stains.receiveShadow = true;
  crypt.add(stains);

  for (const [material, pieces] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    crypt.add(mesh);
    for (const piece of pieces) piece.dispose();
  }
  return crypt;
}
