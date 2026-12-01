import * as THREE from "three";
import { makeFabricTexture, makeRugTexture, makeWoodTexture, repeatTexture } from "../textures.js";

export const mansionPalette = {
  air: 0x10191c,
  wall: "#58635d",
  oak: "#4b3329",
  oxblood: "#552e2d",
  brass: 0xb09a6e,
  paper: 0xc9b992,
};

function makeWallpaper() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = mansionPalette.wall;
  ctx.fillRect(0, 0, 256, 256);
  for (const x of [1, 127, 129, 255]) {
    ctx.fillStyle = "rgba(25, 33, 28, .28)";
    ctx.fillRect(x, 0, 1, 256);
  }
  // A repeat of faded botanical stencils, with a finer pinstripe at the joins.
  ctx.strokeStyle = "rgba(168, 160, 119, .28)";
  ctx.fillStyle = "rgba(146, 149, 114, .3)";
  ctx.lineWidth = 2;
  for (const [x, y] of [[64, 64], [64, 192], [192, 64], [192, 192]]) {
    ctx.beginPath();
    ctx.moveTo(x, y - 35);
    ctx.quadraticCurveTo(x + 8, y, x, y + 36);
    ctx.stroke();
    for (const side of [-1, 1]) {
      for (const offset of [-12, 10]) {
        ctx.beginPath();
        ctx.ellipse(x + side * 11, y + offset, 5, 13, -side * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  let seed = 217;
  for (let i = 0; i < 4600; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    ctx.fillStyle = i % 3 === 0 ? "rgba(214,196,147,.10)" : "rgba(13,19,14,.14)";
    ctx.fillRect(seed & 255, (seed >>> 16) & 255, 1 + (i % 3), 1);
  }
  // Old water damage follows gravity and breaks up the surviving wallpaper.
  for (const [x, y, w, h] of [[31, 40, 16, 72], [196, 162, 26, 73], [106, 83, 8, 44], [239, 89, 7, 35]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const stain = ctx.createRadialGradient(0, -0.23, 0, 0, 0, 1);
    stain.addColorStop(0, "rgba(35, 29, 20, .48)");
    stain.addColorStop(.45, "rgba(55, 46, 28, .24)");
    stain.addColorStop(1, "rgba(55, 46, 28, 0)");
    ctx.fillStyle = stain;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.fillStyle = "rgba(168, 147, 109, .37)";
  ctx.beginPath();
  ctx.moveTo(199, 164);
  for (const [x, y] of [[219, 155], [211, 183], [217, 196], [207, 211], [200, 203], [200, 182], [194, 174]]) ctx.lineTo(x, y);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export function createMansionMaterials(width, depth) {
  const surface = (params) => new THREE.MeshStandardMaterial({ roughness: 0.86, ...params });
  const oak = makeWoodTexture(23, mansionPalette.oak, "#241c19", "#886551");
  const walnut = makeWoodTexture(31, "#3a2820", "#211917", "#634637");
  const boards = makeWoodTexture(47, "#644c37", "#2d2119", "#a08260");
  const boardCtx = boards.image.getContext("2d");
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    const join = (row * 163 + 79) % 512;
    boardCtx.fillStyle = row % 3 === 0 ? "#ad8d6119" : "#160f1210";
    boardCtx.fillRect(0, y, 512, 64);
    boardCtx.fillStyle = "#302319d0";
    boardCtx.fillRect(0, y, 512, 2);
    boardCtx.fillRect(join, y, 2, 64);
    boardCtx.fillStyle = "#c4a67b42";
    boardCtx.fillRect(0, y + 2, 512, 1);
    boardCtx.fillStyle = "#1b1210b0";
    for (const x of [join - 7, join + 8]) {
      boardCtx.fillRect(x, y + 9, 2, 2);
      boardCtx.fillRect(x, y + 55, 2, 2);
    }
  }
  const floorMap = repeatTexture(boards, depth / 3.4, width / 1.65);
  floorMap.rotation = Math.PI / 2;
  const runnerMap = makeRugTexture(57, "#563431");
  const runner = runnerMap.image.getContext("2d");
  runner.strokeStyle = "#ac806066";
  for (const inset of [7, 12, 21]) {
    runner.lineWidth = inset === 12 ? 2 : 1;
    runner.strokeRect(inset, inset / 6, 256 - inset * 2, 256 - inset / 3);
  }
  for (let y = 10; y < 256; y += 11) {
    runner.beginPath();
    runner.moveTo(128, y - 2.6);
    runner.lineTo(153, y);
    runner.lineTo(128, y + 2.6);
    runner.lineTo(103, y);
    runner.closePath();
    runner.stroke();
  }
  return {
    wall: surface({ map: makeWallpaper() }),
    floor: surface({ map: floorMap, roughness: 0.8 }),
    ceiling: surface({ color: 0x858179 }),
    shelfWood: surface({ map: walnut, roughness: 0.72 }),
    wood: surface({ map: oak, roughness: 0.68 }),
    fabric: surface({ map: makeFabricTexture(37, mansionPalette.oxblood) }),
    rug: surface({ map: makeRugTexture(53, mansionPalette.oxblood) }),
    runner: surface({ map: runnerMap }),
    shadowGap: surface({ color: 0x24272a }),
    paper: surface({ color: mansionPalette.paper }),
    metal: surface({ color: mansionPalette.brass, metalness: 0.55, roughness: 0.48 }),
  };
}
