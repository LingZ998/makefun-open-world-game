// Builds the vale once: painted terrain, landmarks, flora, foes and loot.
import { WORLD, SHRINES, VILLAGE, LAKE, PEAK, RUINS, FOREST, ROAD, NPCS, ENEMY_TYPES } from './config.js';
import { makeRng, makeNoise, range, pick } from './random.js';

const inLake = (x, y, pad = 0) =>
  ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((y - LAKE.y) / (LAKE.ry + pad)) ** 2 < 1;
const near = (x, y, p, r) => Math.hypot(x - p.x, y - p.y) < r;
export const isWater = (x, y) => inLake(x, y, -30);

function paintTerrain(rng, noise) {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const g = c.getContext('2d');

  // Base meadow with large soft biome washes.
  const base = g.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  base.addColorStop(0, '#4e7d46'); base.addColorStop(0.5, '#5d8f4c'); base.addColorStop(1, '#6f9a52');
  g.fillStyle = base; g.fillRect(0, 0, WORLD.w, WORLD.h);
  const wash = (x, y, r, color, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
  };
  wash(FOREST.x, FOREST.y, FOREST.r * 1.25, '#2f5d3a', 0.85);       // pinewood
  wash(RUINS.x, RUINS.y, RUINS.r * 1.5, '#c2a15e', 0.9);             // dry ruins
  wash(PEAK.x, PEAK.y, PEAK.r * 1.35, '#8d99ae', 0.95);              // rocky peak
  wash(PEAK.x, PEAK.y - 120, PEAK.r * 0.8, '#eef4fb', 0.95);         // snow cap
  wash(VILLAGE.x, VILLAGE.y, 620, '#7fae56', 0.7);                   // village green
  wash(1500, 3300, 900, '#86b45c', 0.55);                            // south meadow

  // Mottled ground texture from noise.
  for (let i = 0; i < 9000; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    const n = noise(x / 260, y / 260);
    g.fillStyle = n > 0.55 ? 'rgba(255,255,210,0.05)' : 'rgba(10,40,20,0.07)';
    g.beginPath(); g.ellipse(x, y, range(rng, 24, 90), range(rng, 12, 42), rng() * 3, 0, 7); g.fill();
  }
  // Flower drifts in the meadows.
  const petals = ['#ffd6e8', '#fff3b0', '#cdb4ff', '#ffffff'];
  for (let i = 0; i < 2600; i++) {
    const x = range(rng, 200, WORLD.w - 200), y = range(rng, 1400, WORLD.h - 160);
    if (inLake(x, y, 60) || near(x, y, RUINS, 560) || near(x, y, PEAK, 700)) continue;
    g.fillStyle = pick(rng, petals); g.globalAlpha = range(rng, 0.5, 1);
    g.beginPath(); g.arc(x, y, range(rng, 2, 4.2), 0, 7); g.fill();
  }
  g.globalAlpha = 1;

  // Mirror Lake with sandy shore and sparkle.
  g.fillStyle = '#d9c48f';
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx + 46, LAKE.ry + 40, 0, 0, 7); g.fill();
  const water = g.createRadialGradient(LAKE.x - 200, LAKE.y - 120, 60, LAKE.x, LAKE.y, LAKE.rx);
  water.addColorStop(0, '#8fd8f2'); water.addColorStop(0.55, '#3f9fd0'); water.addColorStop(1, '#1f6fa8');
  g.fillStyle = water;
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.85;
    const x = LAKE.x + Math.cos(a) * LAKE.rx * r, y = LAKE.y + Math.sin(a) * LAKE.ry * r;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + range(rng, 26, 80), y); g.stroke();
  }
  // River running south from the lake to the meadow.
  g.strokeStyle = '#3f9fd0'; g.lineCap = 'round';
  for (const [w, col] of [[86, '#d9c48f'], [64, '#3798c9'], [30, '#6fc3e8']]) {
    g.lineWidth = w; g.strokeStyle = col; g.beginPath();
    g.moveTo(LAKE.x - 420, LAKE.y + 330);
    g.bezierCurveTo(2250, 1900, 2650, 2400, 2400, 3050);
    g.bezierCurveTo(2280, 3400, 2350, 3650, 2300, WORLD.h);
    g.stroke();
  }

  // The lantern road linking every landmark.
  const roadPath = () => {
    g.beginPath(); g.moveTo(ROAD[0][0], ROAD[0][1]);
    for (let i = 1; i < ROAD.length - 1; i++) {
      const [x, y] = ROAD[i], [nx, ny] = ROAD[i + 1];
      g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    g.lineTo(ROAD[ROAD.length - 1][0], ROAD[ROAD.length - 1][1]);
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(90,64,40,0.55)'; g.lineWidth = 74; roadPath(); g.stroke();
  g.strokeStyle = '#c9a86a'; g.lineWidth = 58; roadPath(); g.stroke();
  g.strokeStyle = 'rgba(255,240,200,0.35)'; g.lineWidth = 8;
  g.setLineDash([4, 46]); roadPath(); g.stroke(); g.setLineDash([]);

  // Village plaza and farm plots.
  g.fillStyle = '#d6bd8a';
  g.beginPath(); g.ellipse(VILLAGE.x, VILLAGE.y, 330, 250, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(120,90,50,0.5)'; g.lineWidth = 4;
  g.beginPath(); g.ellipse(VILLAGE.x, VILLAGE.y, 330, 250, 0, 0, 7); g.stroke();
  for (let i = 0; i < 5; i++) {
    const x = 1450 + i * 150, y = 3150;
    g.fillStyle = i % 2 ? '#a8c256' : '#d9b84a';
    g.fillRect(x, y, 132, 210);
    g.strokeStyle = 'rgba(90,70,30,0.45)';
    for (let r = 0; r < 7; r++) { g.beginPath(); g.moveTo(x + 8, y + 18 + r * 28); g.lineTo(x + 124, y + 18 + r * 28); g.stroke(); }
  }
  // Ruin flagstones and peak scree.
  for (let i = 0; i < 240; i++) {
    const a = rng() * 7, r = Math.sqrt(rng()) * RUINS.r;
    g.fillStyle = `rgba(120,105,85,${range(rng, 0.25, 0.6)})`;
    g.fillRect(RUINS.x + Math.cos(a) * r, RUINS.y + Math.sin(a) * r * 0.8, range(rng, 26, 70), range(rng, 16, 40));
  }
  for (let i = 0; i < 320; i++) {
    const a = rng() * 7, r = Math.sqrt(rng()) * PEAK.r;
    g.fillStyle = `rgba(70,80,100,${range(rng, 0.2, 0.5)})`;
    g.beginPath(); g.arc(PEAK.x + Math.cos(a) * r, PEAK.y + Math.sin(a) * r * 0.85, range(rng, 5, 20), 0, 7); g.fill();
  }
  // World rim: dark pine wall so the vale feels bounded.
  const rim = g.createLinearGradient(0, 0, 0, WORLD.h);
  rim.addColorStop(0, 'rgba(8,26,18,0.85)'); rim.addColorStop(0.06, 'rgba(8,26,18,0)');
  rim.addColorStop(0.94, 'rgba(8,26,18,0)'); rim.addColorStop(1, 'rgba(8,26,18,0.85)');
  g.fillStyle = rim; g.fillRect(0, 0, WORLD.w, WORLD.h);
  return c;
}

export function buildWorld() {
  const rng = makeRng(20261225);
  const noise = makeNoise(777);
  const terrain = paintTerrain(rng, noise);
  const trees = [], rocks = [], houses = [], colliders = [], grass = [];

  const roadPts = [];
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [x1, y1] = ROAD[i], [x2, y2] = ROAD[i + 1];
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 90);
    for (let k = 0; k <= steps; k++) roadPts.push([x1 + (x2 - x1) * k / steps, y1 + (y2 - y1) * k / steps]);
  }
  const clearOf = (x, y) =>
    !inLake(x, y, 70) && !near(x, y, VILLAGE, 400) &&
    SHRINES.every(s => !near(x, y, s, 210)) &&
    roadPts.every(([rx, ry]) => Math.hypot(x - rx, y - ry) > 105);

  for (let i = 0; i < 1150; i++) {
    const inForest = rng() < 0.55;
    const x = inForest ? FOREST.x + (rng() - 0.5) * 1900 : rng() * WORLD.w;
    const y = inForest ? FOREST.y + (rng() - 0.5) * 1700 : rng() * WORLD.h;
    if (x < 90 || y < 90 || x > WORLD.w - 90 || y > WORLD.h - 90 || !clearOf(x, y)) continue;
    if (near(x, y, PEAK, 520) || near(x, y, RUINS, 480)) continue;
    const pine = near(x, y, FOREST, 1050) || rng() < 0.3;
    trees.push({ x, y, s: range(rng, 0.8, 1.5), pine, sway: rng() * 7, hue: rng() });
    colliders.push({ x, y: y + 8, r: 15 });
  }
  for (let i = 0; i < 260; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    if (!clearOf(x, y)) continue;
    rocks.push({ x, y, s: range(rng, 0.5, 1.6), rot: rng() * 7 });
    colliders.push({ x, y, r: 20 });
  }
  for (let i = 0; i < 900; i++) {
    grass.push({ x: rng() * WORLD.w, y: rng() * WORLD.h, s: range(rng, 0.7, 1.4), sway: rng() * 7 });
  }

  // Village houses around the plaza, plus a stable for Cinder the horse.
  const roofs = ['#b5523c', '#8a5a9e', '#3e7cb1', '#c97b3f', '#7a9e43', '#a03d5c'];
  const spots = [[-300, -190], [-90, -250], [150, -230], [320, -110], [-340, 60], [350, 90], [-210, 210], [90, 240]];
  spots.forEach(([dx, dy], i) => {
    const h = { x: VILLAGE.x + dx, y: VILLAGE.y + dy, w: range(rng, 120, 165), roof: roofs[i % roofs.length], chimney: rng() < 0.7 };
    houses.push(h); colliders.push({ x: h.x, y: h.y + 26, r: h.w * 0.42 });
  });
  // Ruin pillars and a broken arch.
  const pillars = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const p = { x: RUINS.x + Math.cos(a) * 330, y: RUINS.y + Math.sin(a) * 260, h: range(rng, 70, 190), broken: rng() < 0.4 };
    pillars.push(p); colliders.push({ x: p.x, y: p.y, r: 26 });
  }
  // Lantern posts along the road.
  const lanterns = [];
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [x1, y1] = ROAD[i], [x2, y2] = ROAD[i + 1];
    const steps = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 430);
    for (let s = 1; s <= steps; s++) {
      lanterns.push({ x: x1 + (x2 - x1) * s / (steps + 1) + 46, y: y1 + (y2 - y1) * s / (steps + 1) - 30 });
    }
  }

  const shrines = SHRINES.map(s => ({ ...s, lit: false, pulse: rng() * 7 }));
  shrines.forEach(s => colliders.push({ x: s.x, y: s.y, r: 44 }));

  // Twelve star shards tucked at scenic spots.
  const shardSpots = [[700, 2100], [1500, 1500], [2300, 700], [3400, 1600], [4750, 1500],
    [3800, 3400], [2900, 3350], [900, 3350], [480, 700], [2050, 1950], [3950, 500], [1600, 3050]];
  const shards = shardSpots.map(([x, y], i) => ({ id: i, x, y, taken: false, bob: rng() * 7 }));

  const enemies = [];
  const spawn = (type, x, y) => enemies.push({
    type, x, y, homeX: x, homeY: y, hp: ENEMY_TYPES[type].hp, maxHp: ENEMY_TYPES[type].hp,
    vx: 0, vy: 0, state: 'idle', t: rng() * 7, hurt: 0, dead: false, respawn: 0,
  });
  for (let i = 0; i < 16; i++) spawn('slime', range(rng, 500, 4800), range(rng, 1700, 3500));
  for (let i = 0; i < 10; i++) spawn('wolf', FOREST.x + (rng() - 0.5) * 1500, FOREST.y + (rng() - 0.5) * 1300);
  for (let i = 0; i < 5; i++) spawn('golem', RUINS.x + (rng() - 0.5) * 900, RUINS.y + (rng() - 0.5) * 700);
  for (let i = 0; i < 4; i++) spawn('wolf', PEAK.x + (rng() - 0.5) * 1100, PEAK.y + (rng() - 0.5) * 800);
  enemies.forEach(e => { if (inLake(e.x, e.y, 40)) { e.x -= 900; e.homeX = e.x; } });

  return {
    terrain, trees, rocks, houses, pillars, lanterns, grass, colliders,
    shrines, shards, enemies,
    npcs: NPCS.map(n => ({ ...n, t: rng() * 7, line: 0 })),
    horse: { name: 'Cinder', x: VILLAGE.x + 430, y: VILLAGE.y + 210, angle: -0.6, t: 0 },
    drops: [], particles: [], floaters: [],
  };
}
