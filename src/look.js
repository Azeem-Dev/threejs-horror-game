// One look module. Keep every exposure and colour role in one place.
export const LOOK = {
  exposure: 1.02,
  background: 0xd8dde2,
  fog: null, // no milky room-wide veil

  toneMapping: "ACESFilmic",
  outputColorSpace: "SRGB",

  // Colour roles from 01-art-direction.
  colours: {
    ground: 0x8b5a3c, // wood floor and table
    wall: 0xd9d1c7, // low-chroma plaster, not beige wash
    hero: 0x7b8b86, // muted fabric
    accent: 0xf2eee7, // ceramic highlight, small area
    windowLight: 0xfff2d9,
    shadowGap: 0x141312,
    ceiling: 0xe3ded6,
    rug: 0x8a9a96,
  },

  // Bounce fill is small. No flat world ambient.
  hemiSky: 0xd8e7f3,
  hemiGround: 0x8a7a68,
  hemiIntensity: 0.32,

  lampColor: 0xffd7a8,
  lampIntensity: 7.5,
  lampDistance: 8.0,
  lampDecay: 2.0,

  shadows: {
    enabled: true,
    type: "PCFSoftShadowMap",
    windowMapSize: 2048,
    lampMapSize: 1024,
    bias: -0.0005,
    normalBias: 0.02,
  },

  // No sound in a quiet room build.
  sound: null,
};
