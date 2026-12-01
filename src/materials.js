import * as THREE from "three";
import { LOOK } from "./look.js";
import { makeFabricTexture, makeFurTexture, makePlasterTexture, makeRugTexture, makeWoodTexture, repeatTexture } from "./textures.js";

// One material factory. Surfaces are layered and never one flat colour.
export function pbr(params = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    roughness: 0.8,
    metalness: 0,
    envMapIntensity: 1.0,
    ...params,
  });
  if (params.color !== undefined) m.color.set(params.color);
  return m;
}

export function createMaterials() {
  const plaster = makePlasterTexture(11);
  const woodFloor = makeWoodTexture(23, "#8b5a3c", "#4b2f20", "#a8754f");
  const woodTable = makeWoodTexture(29, "#6f4a32", "#3d281b", "#8a5d3e");
  const woodShelf = makeWoodTexture(31, "#6f4a32", "#3d281b", "#8a5d3e");
  const fabric = makeFabricTexture(37, "#7b8b86");
  const rugTex = makeRugTexture(53, "#8a9a96");
  const furTex = makeFurTexture(71, "#8c6848");

  const wall = pbr({
    color: LOOK.colours.wall,
    map: repeatTexture(plaster, 3.5, 2.5),
    roughness: 0.92,
    metalness: 0,
  });

  const floor = pbr({
    color: 0xffffff,
    map: repeatTexture(woodFloor, 4.0, 3.0),
    roughness: 0.58,
    metalness: 0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.55,
  });

  const wood = pbr({
    color: 0xffffff,
    map: repeatTexture(woodTable, 2.0, 1.2),
    roughness: 0.52,
    metalness: 0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.45,
  });

  const shelfWood = pbr({
    color: 0xffffff,
    map: repeatTexture(woodShelf, 2.0, 1.0),
    roughness: 0.55,
    metalness: 0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.5,
  });

  const ceiling = pbr({
    color: LOOK.colours.ceiling,
    roughness: 0.94,
    metalness: 0,
  });

  const skirting = pbr({
    color: 0xe8e2d9,
    roughness: 0.85,
    metalness: 0,
  });

  const shadowGap = pbr({
    color: LOOK.colours.shadowGap,
    roughness: 0.95,
    metalness: 0,
  });

  const fabricMat = pbr({
    color: 0xffffff,
    map: repeatTexture(fabric, 2.0, 2.0),
    roughness: 0.88,
    metalness: 0,
    sheen: 0.45,
    sheenColor: 0xc8d4d0,
    sheenRoughness: 0.72,
  });

  const rug = pbr({
    color: 0xffffff,
    map: repeatTexture(rugTex, 2.0, 1.4),
    roughness: 0.94,
    metalness: 0,
  });

  const ceramic = pbr({
    color: LOOK.colours.accent,
    roughness: 0.24,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
  });

  const paper = pbr({
    color: 0xf3eee6,
    roughness: 0.86,
    metalness: 0,
  });

  const bookCover = pbr({
    color: 0x6f5f4a,
    roughness: 0.62,
    metalness: 0,
  });

  const metal = pbr({
    color: 0x8a8378,
    roughness: 0.38,
    metalness: 0.75,
  });

  const lampShade = pbr({
    color: 0xd8c7ad,
    roughness: 0.58,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: 0xffd8a8,
    emissiveIntensity: 0.08,
  });

  const bulb = pbr({
    color: 0xfff1d6,
    roughness: 0.25,
    metalness: 0,
    emissive: 0xffd8a8,
    emissiveIntensity: 1.6,
  });

  const glass = pbr({
    color: 0xf4f7f8,
    roughness: 0.045,
    metalness: 0,
    transmission: 0.92,
    thickness: 0.012,
    ior: 1.45,
    transparent: true,
    opacity: 0.42,
    clearcoat: 0.2,
    clearcoatRoughness: 0.08,
  });
  glass.depthWrite = false;

  const windowFrame = pbr({
    color: 0x4c443c,
    roughness: 0.55,
    metalness: 0.05,
  });

  const outside = pbr({
    color: 0xc8d2da,
    roughness: 1.0,
    metalness: 0,
  });

  // Toys. Procedural materials, no external assets.
  const fur = pbr({
    color: 0xffffff,
    map: repeatTexture(furTex, 2.0, 2.0),
    roughness: 0.96,
    metalness: 0,
    sheen: 0.55,
    sheenColor: 0xffffff,
    sheenRoughness: 0.82,
  });

  const toyCream = pbr({ color: 0xe8dcc8, roughness: 0.88, metalness: 0 });
  const toyPink = pbr({ color: 0xd9a9a4, roughness: 0.86, metalness: 0 });
  const toyBlack = pbr({ color: 0x141312, roughness: 0.82, metalness: 0 });
  const toyWood = pbr({ color: 0xb68a5c, roughness: 0.62, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.55 });
  const toyRed = pbr({ color: 0xb95645, roughness: 0.72, metalness: 0 });
  const toyBlue = pbr({ color: 0x6f8796, roughness: 0.72, metalness: 0 });
  const toyYellow = pbr({ color: 0xd6b15c, roughness: 0.72, metalness: 0 });
  const toyGreen = pbr({ color: 0x7f9a7a, roughness: 0.72, metalness: 0 });
  const toyOrange = pbr({ color: 0xc98a5a, roughness: 0.72, metalness: 0 });
  const toyBall = pbr({ color: 0x8fa6b8, roughness: 0.85, metalness: 0, sheen: 0.25, sheenColor: 0xffffff });

  return {
    wall,
    floor,
    ceiling,
    skirting,
    shadowGap,
    wood,
    shelfWood,
    fabric: fabricMat,
    rug,
    ceramic,
    paper,
    bookCover,
    metal,
    lampShade,
    bulb,
    glass,
    windowFrame,
    outside,
    fur,
    toyCream,
    toyPink,
    toyBlack,
    toyWood,
    toyRed,
    toyBlue,
    toyYellow,
    toyGreen,
    toyOrange,
    toyBall,
  };
}
