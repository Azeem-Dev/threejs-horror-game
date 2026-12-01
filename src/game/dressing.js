import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Architectural details share a batch per wall, keeping adjoining rooms independently cullable.
export function dressWalls(parent, walls, materials) {
  for (const wall of walls) {
    const { width, depth } = wall.geometry.parameters;
    const alongX = width > depth;
    const length = alongX ? width : depth;
    if (length < 0.8) continue;

    const wallHeight = wall.geometry.parameters.height;
    const base = wall.position.y - wallHeight / 2;
    if (base > 0 && wallHeight < 1) continue;
    const group = new THREE.Group();
    group.position.copy(wall.position).setY(base);
    group.rotation.y = alongX ? 0 : Math.PI / 2;
    parent.add(group);

    const pieces = [];
    const build = (w, h, d, x, y, z) => {
      pieces.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
    };
    const halfThickness = Math.min(width, depth) / 2;
    const panels = Math.max(1, Math.round(length / 1.1));
    const panelWidth = length / panels;
    for (const side of [-1, 1]) {
      if (base > 0) {
        build(length, 0.15, 0.082, 0, 0.12, side * halfThickness);
        build(length, 0.08, 0.074, 0, wallHeight - 0.13, side * halfThickness);
        continue;
      }
      build(length, 0.97, 0.028, 0, 0.49, side * halfThickness);
      build(length, 0.115, 0.06, 0, 0.065, side * halfThickness);
      build(length, 0.065, 0.075, 0, 0.98, side * halfThickness);
      build(length, 0.065, 0.06, 0, wallHeight - 0.11, side * halfThickness);
      for (let i = 0; i < panels; i++) {
        const x = (i + 0.5) * panelWidth - length / 2;
        const surround = panelWidth - 0.16;
        const z = side * (halfThickness + 0.02);
        build(surround, 0.025, 0.032, x, 0.2, z);
        build(surround, 0.025, 0.032, x, 0.84, z);
        for (const edge of [-1, 1]) build(0.025, 0.64, 0.032, x + edge * surround / 2, 0.52, z);
      }
    }
    const mesh = new THREE.Mesh(mergeGeometries(pieces), materials.shelfWood);
    mesh.receiveShadow = true;
    group.add(mesh);
    for (const piece of pieces) piece.dispose();
  }
}

export function addFixture(parent, light, ceilingHeight, metal) {
  const fixture = new THREE.Group();
  fixture.position.copy(light.position);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.073, 10, 8),
    new THREE.MeshBasicMaterial({ color: light.color.clone().lerp(new THREE.Color(0xffffff), 0.45) }),
  );
  fixture.add(bulb);
  light.userData.bulb = bulb;

  const drop = ceilingHeight - light.position.y;
  const shade = new THREE.CylinderGeometry(0.09, 0.28, 0.16, 12, 1, true).translate(0, 0.1, 0);
  const rod = new THREE.CylinderGeometry(0.018, 0.018, drop - 0.15, 8).translate(0, (drop + 0.15) / 2, 0);
  fixture.add(new THREE.Mesh(mergeGeometries([shade, rod]), metal));
  shade.dispose();
  rod.dispose();
  parent.add(fixture);
}

export function addMuddyTracks(parent) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  let seed = 341;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let step = 0; step < 12; step++) {
    const x = 128 - step * 2.5 + (step % 2 === 0 ? -12 : 12) + random() * 9;
    const y = 39 + step * 39;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((random() - 0.5) * 0.58);
    ctx.fillStyle = `rgba(52, 37, 23, ${0.68 - step * 0.031})`;
    for (let tread = 0; tread < 4; tread++) {
      ctx.beginPath();
      ctx.ellipse(0, -12 + tread * 4.5, 6.8 - tread * 0.6, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(-4.3, 7.4, 8.3, 5.5);
    ctx.restore();
    for (let fleck = 0; fleck < 17; fleck++) {
      ctx.fillStyle = `rgba(70, 46, 28, ${0.09 + random() * 0.48})`;
      ctx.fillRect(x + (random() - 0.5) * 51, y + (random() - 0.5) * 45, 1 + random() * 4, 1 + random() * 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const tracks = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.3), new THREE.MeshStandardMaterial({
    map: texture, transparent: true, depthWrite: false, roughness: 0.91,
  }));
  tracks.rotation.x = -Math.PI / 2;
  tracks.position.set(-1.2, 0.009, -12.7);
  tracks.receiveShadow = true;
  tracks.name = "Muddy tracks through the vestibule";
  parent.add(tracks);
}

export function addRoomPlaque(parent, x, z, title) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#352b22";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#8c7453";
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, 246, 54);
  ctx.fillStyle = "#cbaf84";
  ctx.font = "24px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 128, 33);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.31), new THREE.MeshStandardMaterial({ map }));
  plaque.rotation.y = -Math.sign(x) * Math.PI / 2;
  plaque.position.set(x - Math.sign(x) * 0.105, 3.1, z);
  parent.add(plaque);
}

export function addCryptSmear(parent) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const runs = [[42, 43, 6, 81], [51, 29, 5, 138], [61, 31, 5, 176], [69, 43, 5, 118], [29, 68, 7, 44]];
  for (const [x, y, w, length] of runs) {
    const stain = ctx.createLinearGradient(x, y, x, y + length);
    stain.addColorStop(0, "#541719cf");
    stain.addColorStop(.6, "#3a0e10a6");
    stain.addColorStop(1, "#3a0e1000");
    ctx.fillStyle = stain;
    ctx.beginPath();
    ctx.ellipse(x, y + length / 2, w, length / 2, 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#501719b8";
  ctx.beginPath();
  ctx.ellipse(50, 83, 20, 17, -0.26, 0, Math.PI * 2);
  ctx.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const smear = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.96), new THREE.MeshStandardMaterial({
    map, transparent: true, depthWrite: false, roughness: 0.78,
  }));
  smear.position.set(-8.9, 1.56, -14.62);
  smear.rotation.y = Math.PI / 2;
  smear.receiveShadow = true;
  parent.add(smear);
}
