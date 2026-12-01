import * as THREE from "three";

export function collides(pos, radius, height, colliders) {
  for (const c of colliders) {
    const b = c.box;
    if (pos.y + height < b.min.y || pos.y > b.max.y) continue;
    const cx = THREE.MathUtils.clamp(pos.x, b.min.x, b.max.x);
    const cz = THREE.MathUtils.clamp(pos.z, b.min.z, b.max.z);
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  return false;
}

export function moveWithCollisions(pos, delta, radius, height, colliders) {
  const next = pos.clone().add(delta);
  if (!collides(next, radius, height, colliders)) return next;

  const onlyX = pos.clone().add(new THREE.Vector3(delta.x, 0, 0));
  if (!collides(onlyX, radius, height, colliders)) return onlyX;

  const onlyZ = pos.clone().add(new THREE.Vector3(0, 0, delta.z));
  if (!collides(onlyZ, radius, height, colliders)) return onlyZ;

  return pos.clone();
}

export class Player {
  constructor(camera) {
    this.camera = camera;
    this.position = new THREE.Vector3(0, 0, -12);
    this.velocity = new THREE.Vector3();
    this.radius = 0.32;
    this.height = 1.72;
    this.eyeHeight = 1.58;
    this.speed = 3.1;
    this.sprintSpeed = 5.2;
    this.acceleration = 18;
    this.friction = 12;
    this.yaw = Math.PI;
    this.pitch = 0;
    this.health = 100;
    this.stamina = 100;
    this.flashlightOn = true;
    this.flashlightBattery = 100;
    this.flashlightDrain = 0.55;
    this.hiding = false;
    this.inventory = [];
    this.notes = [];
    this.bob = 0;
    this.isMoving = false;
    this.footstepTimer = 0;
    this.mouseSensitivity = 0.0022;
    this.noise = 0;
    this.camera.rotation.order = "YXZ";
    this.applyCamera();
  }

  look(dx, dy) {
    this.yaw -= dx * this.mouseSensitivity;
    this.pitch -= dy * this.mouseSensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
    this.applyCamera();
  }

  applyCamera() {
    const bobY = Math.sin(this.bob) * 0.018 * (this.isMoving ? 1 : 0.15);
    this.camera.position.set(this.position.x, this.position.y + this.eyeHeight + bobY, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  update(dt, keys, colliders, audio) {
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const crouch = keys.has("ControlLeft") || keys.has("KeyC");
    const wantsMove =
      keys.has("KeyW") || keys.has("KeyS") || keys.has("KeyA") || keys.has("KeyD") ||
      keys.has("ArrowUp") || keys.has("ArrowDown") || keys.has("ArrowLeft") || keys.has("ArrowRight");

    const canSprint = sprint && !this.hiding && this.stamina > 1 && !crouch;
    const speed = this.hiding ? 0.8 : crouch ? 1.35 : canSprint ? this.sprintSpeed : this.speed;
    const targetNoise = this.hiding ? 0 : crouch ? 0.25 : canSprint && wantsMove ? 1 : wantsMove ? 0.55 : 0;
    this.noise = THREE.MathUtils.lerp(this.noise, targetNoise, Math.min(1, dt * 5));

    if (canSprint && wantsMove) this.stamina = Math.max(0, this.stamina - dt * 18);
    else this.stamina = Math.min(100, this.stamina + dt * 12);

    if (this.flashlightOn && this.flashlightBattery > 0) {
      this.flashlightBattery = Math.max(0, this.flashlightBattery - dt * this.flashlightDrain);
    }

    // Three.js cameras look down -Z. W moves into the view, S moves back.
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = new THREE.Vector3();
    if (keys.has("KeyW") || keys.has("ArrowUp")) wish.add(forward);
    if (keys.has("KeyS") || keys.has("ArrowDown")) wish.sub(forward);
    if (keys.has("KeyA") || keys.has("ArrowLeft")) wish.sub(right);
    if (keys.has("KeyD") || keys.has("ArrowRight")) wish.add(right);
    if (this.hiding) wish.set(0, 0, 0);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);

    const accel = this.acceleration * dt;
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, wish.x, Math.min(1, accel));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, wish.z, Math.min(1, accel));
    const friction = Math.max(0, 1 - this.friction * dt);
    if (wish.lengthSq() === 0) {
      this.velocity.x *= friction;
      this.velocity.z *= friction;
    }

    const delta = new THREE.Vector3(this.velocity.x * dt, 0, this.velocity.z * dt);
    this.position.copy(moveWithCollisions(this.position, delta, this.radius, this.height, colliders));
    this.position.y = 0;

    this.isMoving = wish.lengthSq() > 0.001 && !this.hiding;
    this.bob += dt * (canSprint ? 11 : 8) * (this.isMoving ? 1 : 0);

    this.footstepTimer -= dt;
    if (this.isMoving && this.footstepTimer <= 0 && audio) {
      audio.playFootstep(canSprint ? 0.9 : crouch ? 0.35 : 0.55);
      this.footstepTimer = canSprint ? 0.28 : crouch ? 0.52 : 0.42;
    }

    this.applyCamera();
    return this;
  }

  toggleFlashlight() {
    if (this.flashlightBattery <= 0 && !this.flashlightOn) return false;
    this.flashlightOn = !this.flashlightOn;
    return this.flashlightOn;
  }

  setHidden(hidden) {
    this.hiding = !!hidden;
    if (this.hiding) {
      this.velocity.set(0, 0, 0);
      this.noise = 0;
    }
    return this.hiding;
  }

  damage(amount, audio) {
    this.health = Math.max(0, this.health - amount);
    if (audio) audio.playJumpscare(0.25);
    return this.health;
  }
}
