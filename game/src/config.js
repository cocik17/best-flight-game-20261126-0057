// config.js — every tuning constant for Kestrel Ridge Run, in one place.
export const CONFIG = {
  seed: 7,
  worldSize: 4000,          // terrain spans -2000..2000 in x and z (metres)
  terrainSegments: 128,
  baseHeight: 40,           // valley floor height (metres)
  maxSpeed: 68,             // m/s at full throttle
  cruiseSpeed: 46,
  stallSpeed: 22,
  takeoffSpeed: 30,
  fuelMax: 100,
  fuelBurn: 0.55,           // fuel % per second at full throttle
  damageMax: 100,
  gravity: 9.81,
  // Runway: flat strip along Z at x = 0, heading north/south.
  runway: { x: 0, z: 800, length: 620, width: 44, height: 40, headingDeg: 0 },
  // Village pad (supply drop target) near the lake.
  pad: { x: 220, z: -1380, radius: 26 },
  lake: { x: 0, z: -1520, radius: 260, y: 39.5 },
  // The five rings, in order. y is centre height above sea level.
  rings: [
    { x: 320,  y: 190, z: 350,  radius: 26 },
    { x: -380, y: 230, z: -250, radius: 26 },
    { x: 300,  y: 210, z: -850, radius: 26 },
    { x: -260, y: 180, z: -1250, radius: 26 },
    { x: 180,  y: 170, z: 150,  radius: 26 },
  ],
  ringScore: 100,
  dropScore: 250,
  landingScoreMax: 300,
  // Drop window: low and slow over the pad.
  dropMaxHeight: 95,        // metres above pad
  dropMaxSpeed: 52,
  dropRadius: 34,
  // Landing window.
  landingMaxVs: 4.5,        // |vertical speed| m/s for a good touchdown
  landingMaxRoll: 0.22,     // radians
  landingMaxSpeed: 42,
  clearance: 2.2,           // metres above terrain before it counts as a hit
  colours: {
    skyTop: 0x2f7fd0, skyBottom: 0xcfe9f7, sun: 0xffe9b0,
    grass: 0x4f9e57, grassDry: 0x8fae5a, rock: 0x8d8a86, sand: 0xc9b489,
    water: 0x2f8fc4, river: 0x3a9bd6, runway: 0x3a3d42, runwayMark: 0xf2f2ea,
    pad: 0xff7a1a, ring: 0xffc21a, ringNext: 0x2affd5,
    planeCream: 0xf3e3c2, planeTeal: 0x0f7d7a, planeDark: 0x2c2f36,
    treeTrunk: 0x6b4a2f, treeLeaf: 0x2e7d46,
  },
};
export const DT = 1 / 60;
