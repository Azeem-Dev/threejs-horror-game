// One layout module in metres.
// Axes: +X along the window wall, +Y up, +Z into the room.
// Window wall is z = 0. Outside is z < 0. Back wall is z = room.d.

export const LAY = {
  room: { w: 5.0, d: 4.0, h: 3.0 },
  wallT: 0.12,
  floorT: 0.08,
  ceilT: 0.08,
  win: {
    wall: "z0",
    x: -0.85, // window centre on the window wall
    width: 1.55,
    height: 1.35,
    sill: 0.86,
    depth: 0.12,
    frame: 0.065,
  },
  furniture: {
    rug: { w: 2.25, d: 1.55, t: 0.018, x: 0.15, z: 2.25, y: 0.009 },
    table: { w: 0.92, d: 0.56, h: 0.055, leg: 0.05, top: 0.55, x: -1.25, z: 1.75, y: 0 },
    chair: { w: 0.82, d: 0.82, h: 0.43, seat: 0.43, back: 0.82, x: 0.72, z: 2.45, rotY: -0.45, y: 0 },
    shelf: { w: 1.15, d: 0.28, h: 0.045, x: 1.55, z: 3.72, y: 1.65 },
    lamp: { x: 0.0, z: 2.25, ceilingGap: 0.42, shadeR: 0.22, shadeH: 0.18, cord: 0.42 },
  },
  sun: {
    // Soft daylight from the window. No harsh noon. No outside model.
    azimuthDeg: 145,
    elevationDeg: 32,
    color: 0xfff2d9,
    intensity: 1.85,
  },
};

export const CAMS = {
  S01: {
    name: "S01",
    pos: [2.75, 1.62, 3.45],
    target: [-0.25, 1.02, 1.65],
    fov: 45,
  },
  closeWindow: {
    name: "closeWindow",
    pos: [-0.85, 1.25, 1.35],
    target: [-0.85, 1.12, 0.0],
    fov: 42,
  },
  fromWindow: {
    name: "fromWindow",
    pos: [-0.85, 1.25, 0.85],
    target: [0.25, 1.05, 2.35],
    fov: 50,
  },
  top: {
    name: "top",
    pos: [0, 5.8, 2.0],
    target: [0, 0.35, 2.0],
    fov: 42,
  },
};

// Kept for compatibility with the 03-threejs-film bake harness. This live quiet room does not bake.
export function BAKE_CFG() {
  const { w, d, h } = LAY.room;
  const { x, width, height, sill, depth } = LAY.win;
  return {
    portal: { x, y: sill, z: 0, w: width, h: height, depth },
    room: { min: [-w / 2, 0, 0], max: [w / 2, h, d] },
    sky: { type: "quiet-day", color: [0.78, 0.82, 0.86], sun: LAY.sun },
    maxDepth: 3,
    sun: LAY.sun,
  };
}
