// Emberfall Vale: world size, landmarks, quests and tuning in one place.
export const WORLD = { w: 5200, h: 3800 };
export const TILE = 64;

// Five shrines ring the vale; lighting all five wakes the guardian.
export const SHRINES = [
  { id: 'meadow', name: 'Meadow Shrine', x: 1150, y: 2750, hue: '#ffd166' },
  { id: 'pine', name: 'Pinewood Shrine', x: 950, y: 950, hue: '#7bd88a' },
  { id: 'lake', name: 'Mirror Lake Shrine', x: 2750, y: 1620, hue: '#6ec6ff' },
  { id: 'ruin', name: 'Sunken Ruin Shrine', x: 4250, y: 2750, hue: '#ff9e6e' },
  { id: 'peak', name: 'Starpeak Shrine', x: 4300, y: 800, hue: '#c9a7ff' },
];

export const VILLAGE = { name: 'Lantern Village', x: 2100, y: 2650 };
export const LAKE = { x: 2900, y: 1050, rx: 720, ry: 430 };
export const PEAK = { x: 4450, y: 650, r: 780 };
export const RUINS = { x: 4250, y: 2850, r: 620 };
export const FOREST = { x: 1050, y: 1050, r: 950 };

// The lantern road: village -> shrines -> village, drawn on terrain and map.
export const ROAD = [
  [2100, 2650], [1600, 2700], [1150, 2750], [1000, 1900], [950, 950],
  [1750, 800], [2750, 1620], [3600, 900], [4300, 800], [4400, 1800],
  [4250, 2750], [3300, 2950], [2100, 2650],
];

export const NPCS = [
  { name: 'Elder Mira', x: 2040, y: 2580, color: '#e8b4d8',
    lines: ['The vale went dark when the five shrines slept.', 'Light them all, lantern keeper, and mind the guardian.', 'Your horse, Cinder, waits by the stable. Press F to ride.'] },
  { name: 'Bram the Smith', x: 2220, y: 2720, color: '#f2c078',
    lines: ['Slimes melt easy. Wolves circle. Golems shrug off the first hit.', 'Aim with the mouse, swing with click or J. Space dashes.'] },
  { name: 'Pip', x: 1960, y: 2760, color: '#9fe8c9',
    lines: ['I hid twelve star shards around the vale!', 'The minimap glints when one is near. M opens the big map.'] },
];

export const QUESTS = [
  'Speak with Elder Mira in Lantern Village',
  'Light the five shrines of the vale',
  'Face the Guardian of Emberfall',
  'The vale is lit again — free roam',
];

export const PLAYER = {
  speed: 255, sprint: 1.55, rideSpeed: 470, radius: 20,
  maxHp: 10, maxStamina: 100, attackRange: 96, attackArc: 1.9,
};

export const ENEMY_TYPES = {
  slime: { hp: 3, speed: 78, dmg: 1, r: 24, xp: 1, color: '#69d97c' },
  wolf: { hp: 5, speed: 168, dmg: 1, r: 22, xp: 2, color: '#8d99b8' },
  golem: { hp: 14, speed: 62, dmg: 2, r: 38, xp: 5, color: '#b08968' },
  guardian: { hp: 46, speed: 118, dmg: 2, r: 54, xp: 25, color: '#5a4a8a' },
};
