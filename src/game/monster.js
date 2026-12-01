import * as THREE from "three";
import { moveWithCollisions } from "./player.js";

export function buildMonster(group, M, cryptVariant = false) {
  const g = new THREE.Group();
  g.name = "monster";
  const black = M.shadowGap;
  const coat = new THREE.MeshStandardMaterial({ color: cryptVariant ? 0x333132 : 0x392823, roughness: 0.94 });
  const skin = new THREE.MeshStandardMaterial({ color: cryptVariant ? 0xa4a18b : 0x847360, roughness: 0.86 });
  const eyes = new THREE.MeshBasicMaterial({ color: cryptVariant ? 0x63584b : 0x945441 });

  function part(name, geo, mat, pos, scale = [1, 1, 1], rotation = [0, 0, 0], parent = g) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rotation);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  part("Collapsed coat", new THREE.CylinderGeometry(0.35, 0.23, 0.76, 9), coat, [0, 1.08, 0], [1, 1, 0.55], [0.15, 0, 0]);
  part("Collar", new THREE.CapsuleGeometry(0.12, 0.21, 3, 8), black, [0, 1.51, 0.08], [1.2, 1, 0.9], [0.32, 0, 0]);
  const head = new THREE.Group();
  head.position.set(0, 1.77, 0.16);
  head.rotation.z = cryptVariant ? -0.28 : 0.16;
  g.add(head);
  part("Sunken face", new THREE.SphereGeometry(0.19, 13, 10), skin, [0, 0, 0], [0.83, 1.47, 0.85], [0.2, 0, 0], head);
  part("Open mouth", new THREE.SphereGeometry(0.085, 9, 7), black, [0.012, -0.095, 0.133], [0.48, 1.43, 0.46], [0, 0, -0.13], head);
  const limbs = [];
  for (const side of [-1, 1]) {
    part("Eye socket", new THREE.SphereGeometry(0.048, 9, 6), black, [side * 0.065, 0.065, 0.145], [1.12, 0.72, 0.49], [0, 0, side * 0.21], head);
    part("Clouded pupil", new THREE.SphereGeometry(0.012, 7, 5), eyes, [side * 0.06, 0.06, 0.167], [0.7, 1, 0.55], [0, 0, 0], head);
    const arm = new THREE.Group();
    arm.position.set(side * 0.32, 1.37, 0.01);
    arm.rotation.z = side * 0.18;
    g.add(arm);
    part("Torn sleeve", new THREE.CapsuleGeometry(0.082, 0.47, 4, 8), coat, [side * 0.05, -0.25, 0.03], [1, 1, 1], [0.2, 0, side * 0.09], arm);
    part("Reaching hand", new THREE.CapsuleGeometry(0.051, 0.22, 4, 7), skin, [side * 0.096, -0.62, 0.17], [0.8, 1.22, 1], [-0.24, 0, side * 0.14], arm);
    const leg = new THREE.Group();
    leg.position.set(side * 0.15, 0.77, 0);
    g.add(leg);
    part("Leg", new THREE.CapsuleGeometry(0.088, 0.58, 4, 8), black, [0, -0.36, 0], [1, 1, 1], [0, 0, side * 0.13], leg);
    limbs.push({ arm, leg, side });
  }
  g.userData.limbs = limbs;
  group.add(g);
  return g;
}

export class Monster {
  constructor(group, M, colliders, opts = {}) {
    this.group = buildMonster(group, M, opts.cryptVariant);
    this.colliders = colliders;
    this.position = this.group.position;
    this.spawn = new THREE.Vector3(opts.x || 0, 0, opts.z || 0);
    this.position.copy(this.spawn);
    this.portals = opts.portals || [];
    this.gait = 0;
    this.radius = 0.45;
    this.height = 2.05;
    this.speed = opts.speed || 1.35;
    this.chaseSpeed = opts.chaseSpeed || 2.25;
    this.attackRange = opts.attackRange || 0.95;
    this.hearing = opts.hearing || 6.5;
    this.sight = opts.sight || 11.0;
    this.sightAngle = opts.sightAngle || Math.PI * 0.62;
    this.attackCooldown = 0;
    this.wanderTarget = new THREE.Vector3();
    this.wanderTimer = 0;
    this.state = "wander";
    this.sightRay = new THREE.Ray();
    this.sightHit = new THREE.Vector3();
    this.origin = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.audio = opts.audio || null;
    this.lastGrowl = 0;
    this.setWanderTarget();
  }

  setWanderTarget() {
    const x = this.spawn.x < 0 && Math.random() < 0.5 ? -17 : (Math.random() - 0.5) * 13;
    const z = x === -17 ? -13 : Math.random() * 24 - 11;
    this.wanderTarget.set(x, 0, z);
    this.wanderTimer = 4 + Math.random() * 5;
  }

  canSeePlayer(playerPos, colliders, hiding) {
    if (hiding) return false;
    const toPlayer = playerPos.clone().sub(this.position);
    const dist = toPlayer.length();
    if (dist > this.sight) return false;
    const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(this.group.quaternion);
    const angle = facing.angleTo(toPlayer.clone().normalize());
    if (angle > this.sightAngle) return false;
    return this.hasLineOfSight(playerPos, colliders);
  }

  hasLineOfSight(playerPos, colliders) {
    this.origin.copy(this.position).setY(1.1);
    this.direction.copy(playerPos).setY(1.1).sub(this.origin);
    const dist = this.direction.length();
    this.sightRay.set(this.origin, this.direction.normalize());
    for (const c of colliders) {
      if (!c.object.userData.blocksSight) continue;
      const hit = this.sightRay.intersectBox(c.box, this.sightHit);
      if (hit && hit.distanceTo(this.origin) < dist - 0.2) return false;
    }
    return true;
  }

  moveToward(target, speed, dt) {
    const roomSide = (x) => Math.abs(x) > 9.45 ? Math.sign(x) : 0;
    const bay = (z) => z < -8 ? -13 : z < 2 ? -4 : 8;
    const ownSide = roomSide(this.position.x);
    const targetSide = roomSide(target.x);
    let waypoint = target;
    if (ownSide !== targetSide || (ownSide && bay(this.position.z) !== bay(target.z))) {
      const side = ownSide || targetSide;
      const center = bay(ownSide ? this.position.z : target.z);
      const portal = this.portals.find(({ x, z }) => Math.sign(x) === side && z === center);
      if (portal) {
        const alignX = portal.x + side * (ownSide ? 0.65 : -0.65);
        const crossX = portal.x + side * (ownSide ? -0.75 : 0.75);
        waypoint = new THREE.Vector3(Math.abs(this.position.z - portal.z) > 0.32 ? alignX : crossX, 0, portal.z);
      }
    }
    const dir = waypoint.clone().sub(this.position);
    dir.y = 0;
    const dist = dir.length();
    if (dist < 0.05) return;
    dir.normalize();
    const delta = dir.multiplyScalar(Math.min(speed * dt, dist));
    const next = moveWithCollisions(this.position, delta, this.radius, this.height, this.colliders);
    this.gait += next.distanceTo(this.position) * 9;
    this.position.copy(next);
    this.position.y = 0;
    this.group.rotation.y = Math.atan2(dir.x, dir.z);
    for (const { arm, leg, side } of this.group.userData.limbs) {
      leg.rotation.x = Math.sin(this.gait) * side * 0.38;
      arm.rotation.x = -leg.rotation.x * 0.62 - (this.state === "attack" ? 0.85 : 0.09);
    }
  }

  reset() {
    this.position.copy(this.spawn);
    this.state = "wander";
    this.attackCooldown = 0;
    this.setWanderTarget();
  }

  update(dt, player, playerPos, audio) {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) this.setWanderTarget();

    const dist = Math.hypot(this.position.x - playerPos.x, this.position.z - playerPos.z);
    const hiding = player && player.hiding;
    const playerNoise = player ? player.noise : 0;
    const hearingRange = this.hearing * (0.35 + playerNoise * 1.25);
    const sees = this.canSeePlayer(playerPos, this.colliders, hiding);

    if (hiding) this.state = "wander";
    else if (dist < this.attackRange && this.hasLineOfSight(playerPos, this.colliders)) this.state = "attack";
    else if (sees || dist < hearingRange) this.state = "chase";
    else this.state = "wander";

    if (this.state === "attack") {
      if (this.attackCooldown <= 0) {
        this.attackCooldown = 1.05;
        if (player && !player.hiding) player.damage(12, audio);
        if (audio) audio.playScream(0.55);
      }
      // Keep pressure.
      this.moveToward(playerPos, this.chaseSpeed * 0.25, dt);
    } else if (this.state === "chase") {
      this.moveToward(playerPos, this.chaseSpeed, dt);
      if (audio && performance.now() - this.lastGrowl > 900) {
        this.lastGrowl = performance.now();
        audio.playMonster(0.22);
      }
    } else {
      this.moveToward(this.wanderTarget, this.speed, dt);
    }

    return this.state;
  }
}
