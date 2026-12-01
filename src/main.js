import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";

import { createMansionMaterials, mansionPalette } from "./game/palette.js";
import { buildMegaMansion } from "./game/mansion.js";
import { Player } from "./game/player.js";
import { Monster } from "./game/monster.js";
import { HorrorAudio } from "./game/audio.js";
import { createMansionSmoke } from "./game/atmosphere.js";

const canvas = document.querySelector("#scene");
const hud = document.querySelector("#hud");
const gameStatus = document.querySelector("#gameStatus");
const meters = ["health", "stamina", "battery"].map((name) => ({
  meter: document.querySelector(`#${name}Meter`),
  readout: document.querySelector(`#${name}Value`),
}));
const objectiveEl = document.querySelector("#objective");
const promptEl = document.querySelector("#prompt");
const messageEl = document.querySelector("#message");
const startScreen = document.querySelector("#startScreen");
const startBtn = document.querySelector("#startBtn");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
const renderScales = [1, 0.85, 0.7, 0.55];
let renderScaleIndex = 0;

function resizeRenderer() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25) * renderScales[renderScaleIndex];
  renderer.setDrawingBufferSize(window.innerWidth, window.innerHeight, pixelRatio);
}

resizeRenderer();
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.82;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(mansionPalette.air);
scene.fog = new THREE.FogExp2(mansionPalette.air, 0.036);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.04, 160);
const mirrorLayer = 1;
camera.layers.enable(mirrorLayer);
scene.add(camera);

// Generated environment, no external HDRI. Realistic PBR reflections.
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.075;
pmrem.dispose();

const mansionSize = { width: 56, depth: 48, height: 3.65 };
const M = createMansionMaterials(mansionSize.width, mansionSize.depth);
const mansion = buildMegaMansion(scene, M, mansionSize);
const updateSmoke = createMansionSmoke(mansion.group);

// Low ambient, no flat world fill. Flickering practicals below.
scene.add(new THREE.HemisphereLight(0x91a6ae, 0x47312c, 0.24));

const player = new Player(camera);
player.position.set(0, 0, -12);
player.health = 100;
player.stamina = 100;
player.flashlightBattery = 100;
player.applyCamera();
camera.position.set(2.2, 1.72, -6.4);
camera.lookAt(6.5, 3.05, 15);
hud.classList.add("hidden");

const audio = new HorrorAudio();
let muted = false;

// Flashlight. Real spotlight, soft shadows, flicker at low battery.
const flashlight = new THREE.SpotLight(0xffe9c7, 78, 24, Math.PI / 5.4, 0.52, 1.45);
flashlight.name = "flashlight";
flashlight.position.copy(camera.position).add(new THREE.Vector3(0.08, -0.04, 0));
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(512, 512);
flashlight.shadow.camera.near = 0.05;
flashlight.shadow.camera.far = 24;
flashlight.shadow.bias = -0.0004;
flashlight.shadow.normalBias = 0.025;
flashlight.shadow.autoUpdate = false;
flashlight.visible = false;
let nextShadowUpdate = 0;
const flashlightTarget = new THREE.Object3D();
flashlightTarget.name = "flashlightTarget";
scene.add(flashlightTarget);
flashlight.target = flashlightTarget;
scene.add(flashlight);
let flashlightBrightness = 1.0;

// Mirrors. Reflector objects, no fake mirror material. First-person horror reflections.
function addMirror(name, x, y, z, w, h, rotationY = 0, rotationX = 0) {
  const mirror = new Reflector(new THREE.PlaneGeometry(w, h), {
    clipBias: 0.003,
    textureWidth: 256,
    textureHeight: 256,
    multisample: 0,
    color: 0x8a8a8a,
  });
  mirror.name = name;
  mirror.position.set(x, y, z);
  mirror.rotation.set(rotationX, rotationY, 0);
  // Reflector cameras use the default layer, so a reflection cannot trigger another reflection.
  mirror.layers.set(mirrorLayer);
  mirror.userData.mirror = true;
  scene.add(mirror);
  return mirror;
}
addMirror("hallMirror", 4.75, 1.55, 0, 1.35, 2.35, -Math.PI / 2, 0);
addMirror("libraryMirror", -9.25, 1.55, -4, 1.25, 2.2, Math.PI / 2, 0);
addMirror("diningMirror", 9.25, 1.55, -4, 1.25, 2.2, -Math.PI / 2, 0);
addMirror("studyMirror", 4.75, 1.55, 12, 1.15, 2.0, -Math.PI / 2, 0);
addMirror("ballroomMirror", -9.25, 1.55, 9, 1.4, 2.3, Math.PI / 2, 0);
addMirror("kitchenMirror", 9.25, 1.75, 9, 0.9, 0.65, -Math.PI / 2, 0);
addMirror("cellarMirror", -9.25, 1.45, -13, 1.0, 1.8, Math.PI / 2, 0);
addMirror("exitMirror", 27.95, 1.55, 15.1, 1.0, 1.8, -Math.PI / 2, 0);

// Flickering lights. Real practicals with animated intensity. No decorative particles.
for (const light of mansion.lights) {
  light.userData.baseIntensity = light.intensity;
  light.userData.flickerPhase = Math.random() * Math.PI * 2;
  light.userData.flickerSpeed = 4 + Math.random() * 9;
  light.userData.flickerAmount = light.name.toLowerCase().includes("cellar") ? 0.45 : 0.18;
  light.userData.flicker = true;
}

function updateFlickeringLights(t) {
  for (const light of mansion.lights) {
    if (!light.userData.flicker) continue;
    const base = light.userData.baseIntensity ?? light.intensity;
    const phase = light.userData.flickerPhase || 0;
    const speed = light.userData.flickerSpeed || 7;
    const amount = light.userData.flickerAmount || 0.2;
    const slow = Math.sin(t * speed + phase);
    const fast = Math.sin(t * speed * 2.7 + phase * 1.3);
    const dropout = Math.sin(t * speed * 0.45 + phase) < -0.82 ? -0.65 : 0;
    const flicker = 1 + amount * slow + amount * 0.45 * fast + dropout;
    light.intensity = Math.max(0.02, base * flicker);
    const bulb = light.userData.bulb;
    if (bulb) bulb.material.color.copy(light.color).multiplyScalar(Math.max(0.06, flicker));
  }
}

// Hard mode monster. Bigger stage, faster, better hearing/sight.
const monster = new Monster(scene, M, mansion.colliders, {
  x: 12,
  z: 5,
  speed: 1.65,
  chaseSpeed: 2.85,
  attackRange: 1.08,
  hearing: 8.8,
  sight: 14,
  sightAngle: Math.PI * 0.68,
  portals: mansion.portals,
  audio,
});
const cryptMonster = new Monster(scene, M, mansion.colliders, {
  x: -24,
  z: -13,
  speed: 1.15,
  chaseSpeed: 2.35,
  hearing: 6.5,
  sight: 12,
  cryptVariant: true,
  portals: mansion.portals,
  audio,
});
cryptMonster.group.scale.set(0.91, 0.91, 1.06);
const monsters = [monster, cryptMonster];

// Advanced controls.
const keys = new Set();
let started = false;
let paused = false;
let won = false;
let dead = false;
let messageTimer = 0;
let promptText = "";

const raycaster = new THREE.Raycaster();
raycaster.far = 2.45;
const camPos = new THREE.Vector3();
const camDir = new THREE.Vector3();
const flashlightOffset = new THREE.Vector3(0.08, -0.04, 0);
const playerPos = new THREE.Vector3();
const interactableHits = [];

function setMessage(text, seconds = 3) {
  messageEl.textContent = text;
  messageTimer = seconds;
}

async function startGame() {
  if (started) return;
  started = true;
  paused = false;
  player.applyCamera();
  startScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  lockMouse();
  await audio.start();
  audio.resume();
  audio.setMuted(muted);
}

function lockMouse() {
  canvas.requestPointerLock?.()?.catch(() => {
    // The HUD prompts for a click when the browser declines pointer lock.
  });
}

startBtn.addEventListener("click", startGame);
canvas.addEventListener("click", () => {
  if (started && !paused && !won && !dead && document.pointerLockElement !== canvas) lockMouse();
  if (started && document.pointerLockElement === canvas) audio.resume();
});

window.addEventListener("keydown", (event) => {
  keys.add(event.code);
  if (!started || event.repeat) return;

  if (event.code === "KeyF" || event.code === "KeyL") {
    const on = player.toggleFlashlight();
    audio.playClick();
    setMessage(on ? "Flashlight on." : "Flashlight off.", 1.2);
  }
  if (event.code === "KeyE") interact();
  if (event.code === "KeyP") paused = !paused;
  if (event.code === "KeyR") restart();
  if (event.code === "KeyM") {
    muted = !muted;
    audio.setMuted(muted);
  }
  if (event.code === "BracketLeft" || event.code === "BracketRight") {
    const change = event.code === "BracketLeft" ? -0.1 : 0.1;
    flashlightBrightness = THREE.MathUtils.clamp(flashlightBrightness + change, 0.25, 2);
    setMessage(`Flashlight strength ${Math.round(flashlightBrightness * 100)}%`, 1.2);
  }
  if (["Equal", "NumpadAdd", "Minus", "NumpadSubtract"].includes(event.code)) {
    const change = event.code === "Equal" || event.code === "NumpadAdd" ? 0.00015 : -0.00015;
    player.mouseSensitivity = THREE.MathUtils.clamp(player.mouseSensitivity + change, 0.0005, 0.01);
    setMessage(`Mouse sensitivity ${player.mouseSensitivity.toFixed(4)}`, 1.2);
  }
  if (event.code === "Escape") {
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  }
});

window.addEventListener("keyup", (event) => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());

document.addEventListener("mousemove", (event) => {
  if (!started || paused || won || dead) return;
  if (document.pointerLockElement !== canvas) return;
  player.look(event.movementX || 0, event.movementY || 0);
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  resizeRenderer();
});

function findInteractable() {
  camera.getWorldPosition(camPos);
  camera.getWorldDirection(camDir);
  raycaster.set(camPos, camDir);
  interactableHits.length = 0;
  for (const object of mansion.interactables) {
    if (object.visible) raycaster.intersectObject(object, true, interactableHits);
  }
  return interactableHits[0] || null;
}

function interactableRoot(object) {
  let cur = object;
  while (cur) {
    if (cur.userData && cur.userData.interactableRoot) return cur.userData.interactableRoot;
    if (cur.userData && cur.userData.interactable) return cur;
    cur = cur.parent;
  }
  return object;
}

function interact() {
  if (!started || paused || won || dead) return;
  const hit = findInteractable();
  if (!hit) return;
  const obj = interactableRoot(hit.object);
  const type = obj.userData.type || obj.name;

  if (type === "key") {
    if (!player.inventory.includes("key")) player.inventory.push("key");
    obj.visible = false;
    audio.playClick();
    setMessage("You found the exit key.", 4);
  } else if (type === "note") {
    player.notes.push("I left the east door key on the kitchen counter. Keep quiet near the family vault.");
    audio.playClick();
    setMessage(player.notes.at(-1), 7);
  } else if (type === "hidingSpot") {
    player.setHidden(!player.hiding);
    audio.playDoor();
    setMessage(player.hiding ? "Hiding. It cannot see you." : "You leave hiding.", 2);
  } else if (type === "exitDoor") {
    if (player.inventory.includes("key")) {
      won = true;
      paused = true;
      audio.playDoor();
      setMessage("You unlocked the east exit. You got out of the house.", 999);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    } else {
      audio.playClick();
      setMessage("Locked. You need the exit key.", 2);
    }
  }
}

function updatePrompt() {
  const hit = started && !paused && !won && !dead ? findInteractable() : null;
  if (!hit) {
    promptEl.classList.add("hidden");
    return;
  }
  const obj = interactableRoot(hit.object);
  const type = obj.userData.type || obj.name;
  let text = "E interact";
  if (type === "key") text = "E take key";
  if (type === "note") text = "E read note";
  if (type === "hidingSpot") text = player.hiding ? "E stop hiding" : "E hide";
  if (type === "exitDoor") text = player.inventory.includes("key") ? "E unlock exit" : "E locked exit";
  if (promptEl.textContent !== text) promptEl.textContent = text;
  promptEl.classList.remove("hidden");
}

function updateHud() {
  const values = [player.health, player.stamina, player.flashlightBattery];
  for (const [index, { meter, readout }] of meters.entries()) {
    const value = Math.round(values[index]);
    if (meter.value === value) continue;
    meter.value = value;
    readout.textContent = value;
  }
  const batteryOff = String(!player.flashlightOn || player.flashlightBattery <= 0);
  if (meters[2].meter.dataset.off !== batteryOff) meters[2].meter.dataset.off = batteryOff;
  const status = dead || won ? "" : paused
    ? "Paused · P to resume"
    : [
      player.inventory.includes("key") && "Exit key",
      player.hiding && "Hiding",
      document.pointerLockElement !== canvas && "Click to look",
    ].filter(Boolean).join(" · ");
  const objective = won
    ? "You escaped. Press R to play again."
    : dead
      ? "You died. Press R to restart."
      : player.inventory.includes("key") ? "Unlock the east door." : "Find the exit key and reach the east door.";
  if (gameStatus.textContent !== status) gameStatus.textContent = status;
  if (objectiveEl.textContent !== objective) objectiveEl.textContent = objective;
}

function restart() {
  won = false;
  dead = false;
  paused = false;
  player.health = 100;
  player.stamina = 100;
  player.flashlightBattery = 100;
  player.flashlightOn = true;
  player.inventory = [];
  player.notes = [];
  player.hiding = false;
  player.position.set(0, 0, -12);
  player.velocity.set(0, 0, 0);
  player.yaw = Math.PI;
  player.pitch = 0;
  player.applyCamera();
  for (const enemy of monsters) enemy.reset();
  audio.setThreat(false);
  mansion.key.visible = true;
  mansion.exitDoor.userData.locked = true;
  setMessage("Restarted. Hard mode.", 2);
}

// Main loop.
const clock = new THREE.Clock();
let elapsed = 0;
let nextHudUpdate = 0;
let frameSampleTime = 0;
let frameSamples = 0;
let fastWindows = 0;

function adjustRenderScale(frameTime) {
  if (document.hidden || frameTime > 0.25) {
    frameSampleTime = 0;
    frameSamples = 0;
    fastWindows = 0;
    return;
  }
  frameSampleTime += frameTime;
  frameSamples++;
  if (frameSampleTime < 1.5) return;

  const averageFrameTime = frameSampleTime / frameSamples;
  frameSampleTime = 0;
  frameSamples = 0;
  fastWindows = averageFrameTime < 0.018 ? fastWindows + 1 : 0;
  if (averageFrameTime > 0.023 && renderScaleIndex < renderScales.length - 1) {
    renderScaleIndex++;
  } else if (fastWindows >= 4 && renderScaleIndex > 0) {
    renderScaleIndex--;
  } else {
    return;
  }
  fastWindows = 0;
  resizeRenderer();
}

function animate() {
  const frameTime = clock.getDelta();
  adjustRenderScale(frameTime);
  const dt = Math.min(frameTime, 0.05);
  elapsed += dt;

  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) messageEl.textContent = "";
  }

  updateFlickeringLights(elapsed);
  updateSmoke(elapsed);

  if (started && !paused && !won && !dead) {
    player.update(dt, keys, mansion.colliders, audio);
    playerPos.copy(player.position).setY(0.9);
    let threatened = false;
    for (const enemy of monsters) {
      const state = enemy.update(dt, player, playerPos, audio);
      threatened ||= state === "chase" || state === "attack";
    }
    audio.setThreat(threatened);
    for (const spider of mansion.spiders || []) spider.update(dt, elapsed);
    if (player.health <= 0) {
      dead = true;
      paused = true;
      audio.setThreat(false);
      audio.playJumpscare(0.8);
      setMessage("You died. Press R to restart.", 999);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    }
  }

  camera.getWorldPosition(camPos);
  camera.getWorldDirection(camDir);
  flashlightTarget.position.copy(camPos).addScaledVector(camDir, 12);
  flashlight.position.lerp(camPos.add(flashlightOffset), 1 - Math.pow(0.55, dt * 60));
  const baseFlash = started && player.flashlightOn && player.flashlightBattery > 0 ? 78 * flashlightBrightness : 0;
  const lowBatteryFlicker = player.flashlightBattery < 15 && player.flashlightOn
    ? 0.75 + Math.sin(elapsed * 31) * 0.18 + Math.sin(elapsed * 17) * 0.07
    : 1;
  flashlight.intensity = baseFlash * lowBatteryFlicker;
  const wasLit = flashlight.visible;
  flashlight.visible = flashlight.intensity > 0.01;
  if (flashlight.visible && (!wasLit || elapsed >= nextShadowUpdate)) {
    flashlight.shadow.needsUpdate = true;
    // Advance from the scheduled time so 60 Hz displays get one update every other frame.
    const interval = 1 / 30;
    nextShadowUpdate = Math.max(nextShadowUpdate + interval, elapsed + interval / 2);
  }

  if (elapsed >= nextHudUpdate) {
    updatePrompt();
    updateHud();
    nextHudUpdate = elapsed + 0.05;
  }
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

window.__ready = true;
window.__error = null;
window.__game = {
  scene,
  camera,
  renderer,
  player,
  monster,
  monsters,
  mansion,
  flashlight,
  audio,
  keys,
  startGame,
  restart,
  setPaused: (v) => { paused = !!v; },
  setMuted: (v) => { muted = !!v; audio.setMuted(muted); },
  interact,
  get state() { return { started, paused, won, dead, muted }; },
  setFlashlightBrightness: (v) => { flashlightBrightness = THREE.MathUtils.clamp(v, 0.25, 2); },
};
window.__api = window.__game;
