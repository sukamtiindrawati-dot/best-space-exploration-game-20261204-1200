// Garden of Europa — world layout and tuning.
// One screen of ocean: ice ceiling above, seabed below, borehole in the ice,
// six hydrothermal vents on the floor. Four samples win the dive.

export const W = 1280;
export const H = 800;
export const ICE_Y = 92;          // underside of the ice ceiling
export const FLOOR_Y = 716;       // seabed surface
export const SAMPLES_TO_WIN = 4;
export const DRILL_SECONDS = 1.9;
export const DRILL_RANGE = 104;   // px from a vent chimney to drill it
export const VENT_WARM_RANGE = 128;

export const BOREHOLE = { x: 640, y: ICE_Y, r: 54 };

export const START = { x: 640, y: 205 };

// Each vent hides one kind of life. Names are invented for this dive.
export const VENTS = [
  { x: 168, y: FLOOR_Y, name: 'Ember Garden', life: 'glass anemones that ring like bells', hue: '#ffb35c' },
  { x: 392, y: FLOOR_Y, name: 'Sister Chimney', life: 'white crabs farming orange moss', hue: '#ff8a5c' },
  { x: 588, y: FLOOR_Y, name: 'Low Lantern', life: 'shrimp with lamps along their backs', hue: '#ffd166' },
  { x: 806, y: FLOOR_Y, name: 'Quiet Forge', life: 'tube worms swaying in warm current', hue: '#ff9e6d' },
  { x: 1012, y: FLOOR_Y, name: 'Widow’s Breath', life: 'pale eels nesting in mineral wool', hue: '#ffb35c' },
  { x: 1176, y: FLOOR_Y, name: 'Far Orchard', life: 'coral fans that open when you hum', hue: '#ff7d54' },
];

// Ice cracks: jagged hazards hanging / drifting in mid-water. Touching one
// scrapes the hull and shoves the sub. Segments are [x1,y1,x2,y2] chains.
export const CRACKS = [
  { pts: [[250, 150], [300, 235], [272, 330], [330, 420]], drift: 0.7 },
  { pts: [[905, 140], [862, 250], [918, 345], [878, 455]], drift: -0.6 },
  { pts: [[492, 415], [552, 468], [516, 540]], drift: 0.45 },
  { pts: [[1085, 300], [1035, 385], [1092, 470]], drift: -0.5 },
];

export const TUNING = {
  thrust: 520,          // px/s^2 from keys
  clickSpeed: 300,      // px/s toward a clicked waypoint
  maxSpeed: 320,
  drag: 0.55,           // velocity kept per second-ish (exp damping)
  warmthDrain: 0.85,    // per second in cold water
  oxygenDrain: 0.45,    // per second, always
  ventWarmth: 6.5,      // per second near a vent (the twist's gift)
  ventHull: 1.1,        // per second near a vent (the twist's price)
  crackHull: 7,         // per second inside a crack
  drillWarmth: 1.1,     // extra warmth while drilling
};
