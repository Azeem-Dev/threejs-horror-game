import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function makeSmokeTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);

  function makeNoise(cells, seed) {
    const lattice = new Float32Array(cells * cells);
    let state = seed;
    for (let i = 0; i < lattice.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      lattice[i] = state / 4294967295;
    }
    return (u, v) => {
      const x = u * cells;
      const y = v * cells;
      const i = Math.floor(x);
      const j = Math.floor(y);
      const sx = THREE.MathUtils.smoothstep(x - i, 0, 1);
      const sy = THREE.MathUtils.smoothstep(y - j, 0, 1);
      const value = (col, row) => lattice[(row % cells) * cells + (col % cells)];
      const a = THREE.MathUtils.lerp(value(i, j), value(i + 1, j), sx);
      const b = THREE.MathUtils.lerp(value(i, j + 1), value(i + 1, j + 1), sx);
      return THREE.MathUtils.lerp(a, b, sy);
    };
  }

  const billows = makeNoise(5, 247);
  const strands = makeNoise(13, 886);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      data[index] = Math.round(billows(x / size, y / size) * 255);
      data[index + 1] = Math.round(strands(x / size, y / size) * 255);
      data[index + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createMansionSmoke(parent) {
  const noiseMap = makeSmokeTexture();
  const time = { value: 0 };
  const layers = [0.09, 0.19, 0.33, 0.51, 0.72].map((height) =>
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, height, 0),
  );
  const geometry = mergeGeometries(layers);
  for (const layer of layers) layer.dispose();

  function bank(name, x, z, width, depth, opacity, tint) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        uTime: time,
        uNoise: { value: noiseMap },
        uOpacity: { value: opacity },
        uTint: { value: new THREE.Color(tint) },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vHeight;
        void main() {
          vUv = uv;
          vHeight = position.y;
          vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uTint;
        uniform sampler2D uNoise;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vHeight;
        void main() {
          vec2 centered = 2.0 * vUv - 1.0;
          float edge = 1.0 - smoothstep(0.45, 1.0, length(centered));
          vec2 drift = vec2(uTime * 0.023, -uTime * 0.009);
          vec2 flow = vUv * vec2(1.24, 0.72) + vec2(vHeight * 0.16, vHeight * 0.19);
          float billow = texture2D(uNoise, flow + drift).r;
          float wisp = texture2D(uNoise, flow * 1.25 - drift * 0.67).g;
          float density = smoothstep(0.41, 0.75, billow * 0.76 + wisp * 0.24);
          vec3 toEye = cameraPosition - vWorld;
          float distanceToEye = length(toEye);
          float angle = abs(toEye.y) / max(distanceToEye, 0.01);
          float nearFade = smoothstep(0.6, 2.8, distanceToEye);
          float grazingFade = smoothstep(0.017, 0.096, angle);
          float heightFalloff = 1.0 - vHeight * 0.95;
          gl_FragColor = vec4(uTint, uOpacity * density * edge * nearFade * grazingFade * heightFalloff);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, 0, z);
    mesh.scale.set(width, 1, depth);
    parent.add(mesh);
  }

  bank("Hall floor smoke", 0.25, 12.3, 14, 17, 0.24, 0x8c9c9b);
  bank("Cellar floor smoke", -15.2, -13, 9, 9, 0.23, 0x8d9fac);

  return (elapsed) => { time.value = elapsed; };
}
