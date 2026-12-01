import * as THREE from "three";

// Deterministic local procedural textures. No downloaded HDRIs or image files.
function makeCanvas(size) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function rand(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finish(canvas, { colorSpace = THREE.SRGBColorSpace, repeat = [1, 1], anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function repeatTexture(tex, x, y) {
  const t = tex.clone();
  t.repeat.set(x, y);
  t.needsUpdate = true;
  return t;
}

export function makePlasterTexture(seed = 11) {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const rng = rand(seed);
  ctx.fillStyle = "#d9d1c7";
  ctx.fillRect(0, 0, size, size);

  // Fine speckle and low-frequency wall character. No flat pale area.
  for (let i = 0; i < 9000; i++) {
    const v = 188 + Math.floor(rng() * 42);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 9},${0.08 + rng() * 0.12})`;
    ctx.fillRect(rng() * size, rng() * size, 1, 1);
  }
  for (let i = 0; i < 80; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 8 + rng() * 24;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.035)");
    g.addColorStop(1, "rgba(0,0,0,0.025)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finish(c, { repeat: [1, 1] });
}

export function makeWoodTexture(seed = 23, base = "#8b5a3c", dark = "#4b2f20", light = "#a8754f") {
  const size = 512;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const rng = rand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Board variation plus grain. Per-board offset is applied by material clones where needed.
  const boardH = 96;
  for (let y = 0; y < size; y += boardH) {
    ctx.fillStyle = rng() > 0.5 ? light : dark;
    ctx.globalAlpha = 0.08 + rng() * 0.08;
    ctx.fillRect(0, y, size, boardH - 2);
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 220; i++) {
    const y0 = rng() * size;
    const amp = 4 + rng() * 10;
    const phase = rng() * Math.PI * 2;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 4) {
      const y = y0 + Math.sin(x / 34 + phase) * amp + Math.sin(x / 11 + phase * 1.7) * 1.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rng() > 0.45 ? dark : light;
    ctx.globalAlpha = 0.10 + rng() * 0.14;
    ctx.lineWidth = 0.7 + rng() * 1.2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Fine pores.
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(rng() * size, rng() * size, 1, 1);
  }
  return finish(c, { repeat: [1, 1] });
}

export function makeFabricTexture(seed = 37, base = "#7b8b86") {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const rng = rand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(rng() * size, rng() * size, 1, 1);
  }
  // Simple weave at close range. Very low contrast.
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = "#ffffff";
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finish(c, { repeat: [1, 1] });
}

export function makeFurTexture(seed = 71, base = "#8c6848") {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const rng = rand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Short fibers and slight color variation. Actual hairs are added separately as instanced geometry.
  for (let i = 0; i < 7000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 2 + rng() * 6;
    const ang = rng() * Math.PI * 2;
    ctx.strokeStyle = rng() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.10)";
    ctx.lineWidth = 0.6 + rng() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
    ctx.fillRect(rng() * size, rng() * size, 1, 1);
  }
  return finish(c, { repeat: [1, 1] });
}

export function makeRugTexture(seed = 53, base = "#8a9a96") {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const rng = rand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 7000; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(rng() * size, rng() * size, 1, 1);
  }
  return finish(c, { repeat: [1, 1] });
}
