// All drawing: terrain, sorted sprites, day/night light, HUD and maps.
import { WORLD, VILLAGE, LAKE, ROAD, QUESTS, ENEMY_TYPES } from './config.js';
import { clamp } from './random.js';

const TAU = Math.PI * 2;
let overlay = null;

function shadow(g, x, y, rx) {
  g.fillStyle = 'rgba(10,25,15,0.30)';
  g.beginPath(); g.ellipse(x, y, rx, rx * 0.36, 0, 0, TAU); g.fill();
}

function drawTree(g, t, time) {
  const sway = Math.sin(time * 1.1 + t.sway) * 3 * t.s;
  shadow(g, t.x, t.y + 6, 34 * t.s);
  g.fillStyle = '#6b4a2f';
  g.fillRect(t.x - 5 * t.s, t.y - 26 * t.s, 10 * t.s, 32 * t.s);
  if (t.pine) {
    const greens = ['#1f4d33', '#27603f', '#2f7350'];
    for (let i = 0; i < 3; i++) {
      const w = (58 - i * 13) * t.s, y = t.y - (24 + i * 34) * t.s;
      g.fillStyle = greens[i];
      g.beginPath();
      g.moveTo(t.x - w / 2 + sway * i * 0.4, y);
      g.lineTo(t.x + sway * (i + 1) * 0.5, y - 52 * t.s);
      g.lineTo(t.x + w / 2 + sway * i * 0.4, y);
      g.closePath(); g.fill();
    }
  } else {
    const cols = t.hue < 0.18 ? ['#d98a4b', '#e8a75c', '#f2c078'] : ['#3e7d3a', '#4f9a48', '#67b95a'];
    [[0, -62, 40], [-30, -42, 30], [30, -42, 30], [0, -34, 34]].forEach(([dx, dy, r], i) => {
      g.fillStyle = cols[i % 3];
      g.beginPath(); g.arc(t.x + dx * t.s + sway, t.y + dy * t.s, r * t.s, 0, TAU); g.fill();
    });
    g.fillStyle = 'rgba(255,255,220,0.20)';
    g.beginPath(); g.arc(t.x - 12 * t.s + sway, t.y - 74 * t.s, 17 * t.s, 0, TAU); g.fill();
  }
}

function drawHouse(g, h, night) {
  const w = h.w, wallH = 64;
  shadow(g, h.x, h.y + 44, w * 0.62);
  g.fillStyle = '#f3e5c8'; g.fillRect(h.x - w / 2, h.y - wallH + 34, w, wallH);
  g.fillStyle = 'rgba(160,120,80,0.35)';
  for (let i = 1; i < 4; i++) g.fillRect(h.x - w / 2 + i * w / 4, h.y - wallH + 34, 3, wallH);
  g.fillStyle = h.roof;
  g.beginPath();
  g.moveTo(h.x - w / 2 - 16, h.y - wallH + 38);
  g.lineTo(h.x, h.y - wallH - 52);
  g.lineTo(h.x + w / 2 + 16, h.y - wallH + 38);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath();
  g.moveTo(h.x, h.y - wallH - 52); g.lineTo(h.x + w / 2 + 16, h.y - wallH + 38);
  g.lineTo(h.x + 12, h.y - wallH + 38); g.closePath(); g.fill();
  if (h.chimney) { g.fillStyle = '#9a8d80'; g.fillRect(h.x + w * 0.26, h.y - wallH - 44, 18, 40); }
  g.fillStyle = '#7a5230';
  g.fillRect(h.x - 15, h.y - 8, 30, 42);
  g.beginPath(); g.arc(h.x, h.y - 8, 15, Math.PI, 0); g.fill();
  g.fillStyle = night > 0.25 ? '#ffd97a' : '#bfe3f2';
  g.fillRect(h.x - w / 2 + 16, h.y - 22, 24, 26);
  g.fillRect(h.x + w / 2 - 40, h.y - 22, 24, 26);
  g.strokeStyle = '#7a5230'; g.lineWidth = 3;
  g.strokeRect(h.x - w / 2 + 16, h.y - 22, 24, 26);
  g.strokeRect(h.x + w / 2 - 40, h.y - 22, 24, 26);
}

function drawShrine(g, s, time) {
  shadow(g, s.x, s.y + 30, 76);
  g.fillStyle = '#8d99ae';
  g.beginPath(); g.ellipse(s.x, s.y + 26, 82, 26, 0, 0, TAU); g.fill();
  g.fillStyle = '#aeb9cc';
  g.beginPath(); g.ellipse(s.x, s.y + 18, 66, 21, 0, 0, TAU); g.fill();
  for (const dx of [-46, 46]) {
    g.fillStyle = '#7d8aa0'; g.fillRect(s.x + dx - 11, s.y - 96, 22, 118);
    g.fillStyle = '#98a6bc'; g.fillRect(s.x + dx - 15, s.y - 108, 30, 16);
    g.fillStyle = s.lit ? s.hue : '#5d6a80';
    g.beginPath(); g.arc(s.x + dx, s.y - 66, 6, 0, TAU); g.fill();
  }
  g.fillStyle = '#7d8aa0'; g.fillRect(s.x - 66, s.y - 126, 132, 22);
  g.fillStyle = '#98a6bc'; g.fillRect(s.x - 66, s.y - 126, 132, 7);
  // Brazier and flame.
  g.fillStyle = '#4a4a58';
  g.beginPath(); g.moveTo(s.x - 26, s.y - 6); g.lineTo(s.x + 26, s.y - 6);
  g.lineTo(s.x + 14, s.y + 22); g.lineTo(s.x - 14, s.y + 22); g.closePath(); g.fill();
  if (s.lit) {
    const f = 1 + Math.sin(time * 9 + s.pulse) * 0.16;
    const gr = g.createRadialGradient(s.x, s.y - 26, 2, s.x, s.y - 26, 54 * f);
    gr.addColorStop(0, '#fff6d8'); gr.addColorStop(0.35, s.hue); gr.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(s.x, s.y - 30, 30 * f, 46 * f, 0, 0, TAU); g.fill();
  } else {
    g.fillStyle = 'rgba(200,215,235,0.5)';
    g.beginPath(); g.arc(s.x, s.y - 22, 9 + Math.sin(time * 2 + s.pulse) * 2, 0, TAU); g.fill();
  }
  label(g, s.name, s.x, s.y - 148, s.lit ? '#ffe9a8' : 'rgba(255,255,255,0.85)');
}

function label(g, text, x, y, color = '#fff', size = 17) {
  g.font = `700 ${size}px Georgia, serif`;
  g.textAlign = 'center';
  g.lineWidth = 4; g.strokeStyle = 'rgba(12,20,16,0.75)';
  g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
}

function drawPerson(g, x, y, color, angle, walk, opts = {}) {
  const bob = Math.abs(Math.sin(walk)) * 4;
  shadow(g, x, y + 22, 22);
  // Cloak body.
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - 17, y + 22 - bob);
  g.quadraticCurveTo(x - 20, y - 16 - bob, x, y - 24 - bob);
  g.quadraticCurveTo(x + 20, y - 16 - bob, x + 17, y + 22 - bob);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.beginPath(); g.ellipse(x, y + 14 - bob, 15, 9, 0, 0, TAU); g.fill();
  // Head and hood.
  g.fillStyle = '#f2c9a0';
  g.beginPath(); g.arc(x, y - 32 - bob, 13, 0, TAU); g.fill();
  g.fillStyle = opts.hood || color;
  g.beginPath(); g.arc(x, y - 36 - bob, 15, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.beginPath();
  g.moveTo(x - 15, y - 34 - bob); g.lineTo(x, y - 58 - bob); g.lineTo(x + 15, y - 34 - bob);
  g.closePath(); g.fill();
  // Eyes toward facing.
  const ex = Math.cos(angle) * 4, ey = Math.sin(angle) * 2.5;
  g.fillStyle = '#26303a';
  g.beginPath(); g.arc(x - 5 + ex, y - 31 - bob + ey, 2, 0, TAU); g.fill();
  g.beginPath(); g.arc(x + 5 + ex, y - 31 - bob + ey, 2, 0, TAU); g.fill();
  if (opts.scarf) {
    g.fillStyle = opts.scarf;
    g.fillRect(x - 13, y - 22 - bob, 26, 8);
    const sway = Math.sin(walk * 0.7) * 5;
    g.beginPath();
    g.moveTo(x - Math.cos(angle) * 10, y - 18 - bob);
    g.lineTo(x - Math.cos(angle) * 34 + sway, y + 2 - bob);
    g.lineTo(x - Math.cos(angle) * 12, y - 6 - bob);
    g.closePath(); g.fill();
  }
}

function drawHorse(g, h, time, moving) {
  const a = h.angle, bob = moving ? Math.abs(Math.sin(time * 11)) * 5 : Math.sin(time * 1.6) * 1.5;
  g.save(); g.translate(h.x, h.y - bob); g.rotate(a);
  shadow(g, 0, 26 + bob, 46);
  g.strokeStyle = '#5d3d24'; g.lineWidth = 8; g.lineCap = 'round';
  const legSwing = moving ? Math.sin(time * 11) * 16 : 0;
  for (const [lx, ly, ph] of [[26, 14, 0], [26, -12, 1], [-28, 14, 1], [-28, -12, 0]]) {
    g.beginPath(); g.moveTo(lx, 8);
    g.lineTo(lx + (ph ? legSwing : -legSwing), 34); g.stroke();
    void ly;
  }
  g.fillStyle = '#8a5a34';
  g.beginPath(); g.ellipse(0, 0, 46, 24, 0, 0, TAU); g.fill();
  g.fillStyle = '#a06a3e';
  g.beginPath(); g.ellipse(-4, -6, 38, 17, 0, 0, TAU); g.fill();
  // Neck and head.
  g.fillStyle = '#8a5a34';
  g.beginPath();
  g.moveTo(30, -14); g.lineTo(62, -38); g.lineTo(78, -26); g.lineTo(48, 4); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(72, -30, 20, 11, 0.5, 0, TAU); g.fill();
  g.fillStyle = '#3d2817';
  g.beginPath(); g.moveTo(28, -18); g.quadraticCurveTo(48, -46, 60, -44);
  g.quadraticCurveTo(44, -24, 38, -6); g.closePath(); g.fill(); // mane
  g.beginPath(); g.moveTo(-44, -8); g.quadraticCurveTo(-70, 6, -62, 30);
  g.quadraticCurveTo(-50, 12, -40, 6); g.closePath(); g.fill(); // tail
  g.fillStyle = '#26303a';
  g.beginPath(); g.arc(66, -34, 3, 0, TAU); g.fill();
  // Saddle blanket.
  g.fillStyle = '#b5523c'; g.fillRect(-18, -22, 38, 30);
  g.fillStyle = '#ffd166'; g.fillRect(-18, -22, 38, 6); g.fillRect(-18, 2, 38, 6);
  g.restore();
}

function drawEnemy(g, e, time) {
  const t = ENEMY_TYPES[e.type];
  const flash = e.hurt > 0;
  shadow(g, e.x, e.y + t.r * 0.8, t.r);
  g.save(); g.translate(e.x, e.y);
  if (e.type === 'slime') {
    const sq = 1 + Math.sin(time * 7 + e.t) * 0.14;
    g.fillStyle = flash ? '#ffffff' : t.color;
    g.beginPath(); g.ellipse(0, 4, t.r * sq, t.r * 0.82 / sq, 0, Math.PI, 0); g.fill();
    g.fillRect(-t.r * sq, 2, t.r * 2 * sq, 8);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath(); g.ellipse(-9, -12, 8, 5, -0.5, 0, TAU); g.fill();
    g.fillStyle = '#173d22';
    g.beginPath(); g.arc(-8, -4, 3.4, 0, TAU); g.fill();
    g.beginPath(); g.arc(8, -4, 3.4, 0, TAU); g.fill();
  } else if (e.type === 'wolf') {
    const a = Math.atan2(e.vy, e.vx) || 0;
    g.rotate(a);
    g.fillStyle = flash ? '#fff' : t.color;
    g.beginPath(); g.ellipse(0, 0, 34, 17, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(34, -3, 17, 11, 0.2, 0, TAU); g.fill();
    g.fillStyle = flash ? '#fff' : '#6d7a99';
    for (const dx of [22, 30]) { g.beginPath(); g.moveTo(dx, -12); g.lineTo(dx + 5, -24); g.lineTo(dx + 10, -11); g.closePath(); g.fill(); }
    g.strokeStyle = flash ? '#fff' : '#6d7a99'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-32, 0); g.quadraticCurveTo(-52, -8, -56, 8); g.stroke();
    g.fillStyle = '#e84a4a'; g.beginPath(); g.arc(40, -6, 3, 0, TAU); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(44, 4); g.lineTo(48, 12); g.lineTo(52, 4); g.closePath(); g.fill();
  } else {
    const s = e.type === 'guardian' ? 1.45 : 1;
    g.scale(s, s);
    const rock = flash ? '#ffffff' : t.color;
    g.fillStyle = rock;
    g.beginPath();
    g.moveTo(-30, 30); g.lineTo(-36, -18); g.lineTo(-14, -44); g.lineTo(18, -48);
    g.lineTo(36, -16); g.lineTo(30, 30); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath(); g.moveTo(6, -46); g.lineTo(36, -16); g.lineTo(30, 30); g.lineTo(4, 30); g.closePath(); g.fill();
    // Arms.
    g.fillStyle = rock;
    const swing = Math.sin(time * 3 + e.t) * 7;
    g.beginPath(); g.ellipse(-42, 2 + swing, 13, 26, 0.3, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(42, 2 - swing, 13, 26, -0.3, 0, TAU); g.fill();
    // Glowing core and eyes.
    const core = e.type === 'guardian' ? '#c9a7ff' : '#ffb35c';
    const gr = g.createRadialGradient(0, -8, 1, 0, -8, 22);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, core); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, -8, 22, 0, TAU); g.fill();
    g.fillStyle = core;
    g.beginPath(); g.arc(-10, -34, 4, 0, TAU); g.fill();
    g.beginPath(); g.arc(10, -34, 4, 0, TAU); g.fill();
    if (e.type === 'guardian') {
      g.strokeStyle = '#c9a7ff'; g.lineWidth = 4;
      g.beginPath(); g.arc(0, -52, 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    }
  }
  g.restore();
  if (e.hp < e.maxHp) {
    const w = t.r * 2;
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(e.x - w / 2, e.y - t.r - 26, w, 7);
    g.fillStyle = e.type === 'guardian' ? '#c9a7ff' : '#ff6b6b';
    g.fillRect(e.x - w / 2 + 1, e.y - t.r - 25, (w - 2) * clamp(e.hp / e.maxHp, 0, 1), 5);
  }
}

export function nightAmount(dayT) {
  // dayT 0..1, 0.30 = noon, 0.80 = midnight.
  const sun = Math.cos((dayT - 0.30) * TAU);
  return clamp((0.25 - sun) * 1.15, 0, 0.82);
}

export function drawWorld(g, state, view) {
  const { world, player, cam, time } = state;
  const night = nightAmount(state.dayT);
  g.save();
  g.translate(-cam.x + view.w / 2, -cam.y + view.h / 2);

  const vx = cam.x - view.w / 2 - 160, vy = cam.y - view.h / 2 - 200;
  const vw = view.w + 320, vh = view.h + 400;
  g.drawImage(world.terrain, vx, vy, vw, vh, vx, vy, vw, vh);

  // Animated lake shimmer.
  g.strokeStyle = 'rgba(255,255,255,0.30)'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = LAKE.x + Math.sin(i * 37.7) * LAKE.rx * 0.8;
    const y = LAKE.y + Math.cos(i * 53.3) * LAKE.ry * 0.75 + Math.sin(time * 1.4 + i) * 4;
    if (x < vx || x > vx + vw || y < vy || y > vy + vh) continue;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 44, y); g.stroke();
  }
  // Grass tufts.
  g.strokeStyle = 'rgba(38,84,40,0.8)'; g.lineWidth = 2.4;
  for (const t of world.grass) {
    if (t.x < vx || t.x > vx + vw || t.y < vy || t.y > vy + vh) continue;
    const sway = Math.sin(time * 2 + t.sway) * 3;
    g.beginPath();
    g.moveTo(t.x, t.y); g.lineTo(t.x - 5 * t.s + sway, t.y - 14 * t.s);
    g.moveTo(t.x, t.y); g.lineTo(t.x + sway, t.y - 18 * t.s);
    g.moveTo(t.x, t.y); g.lineTo(t.x + 5 * t.s + sway, t.y - 13 * t.s);
    g.stroke();
  }
  // Star shards.
  for (const s of world.shards) {
    if (s.taken) continue;
    const y = s.y + Math.sin(time * 2.4 + s.bob) * 7;
    const gr = g.createRadialGradient(s.x, y, 1, s.x, y, 44);
    gr.addColorStop(0, 'rgba(255,246,200,0.95)'); gr.addColorStop(1, 'rgba(255,210,80,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(s.x, y, 44, 0, TAU); g.fill();
    g.fillStyle = '#ffe27a';
    g.save(); g.translate(s.x, y); g.rotate(time * 1.8 + s.bob);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 7 : 19, a = i * Math.PI / 4;
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill(); g.restore();
  }
  // Drops.
  for (const d of world.drops) {
    const y = d.y + Math.sin(time * 4 + d.t) * 4;
    if (d.kind === 'coin') {
      g.fillStyle = '#ffd94d'; g.beginPath(); g.ellipse(d.x, y, 10, 12, 0, 0, TAU); g.fill();
      g.strokeStyle = '#c9971c'; g.lineWidth = 3; g.stroke();
      label(g, '$', d.x, y + 6, '#8a6410', 15);
    } else if (d.kind === 'heart') {
      g.fillStyle = '#ff5c7a';
      g.beginPath();
      g.moveTo(d.x, y + 12);
      g.bezierCurveTo(d.x - 18, y - 2, d.x - 10, y - 16, d.x, y - 6);
      g.bezierCurveTo(d.x + 10, y - 16, d.x + 18, y - 2, d.x, y + 12);
      g.fill();
    } else {
      g.fillStyle = '#7be0d4';
      g.beginPath(); g.moveTo(d.x, y - 14); g.lineTo(d.x + 11, y); g.lineTo(d.x, y + 14); g.lineTo(d.x - 11, y);
      g.closePath(); g.fill();
    }
  }

  // Y-sorted sprites.
  const sprites = [];
  const add = (y, fn) => sprites.push({ y, fn });
  for (const t of world.trees) if (t.x > vx && t.x < vx + vw && t.y > vy && t.y < vy + vh) add(t.y, () => drawTree(g, t, time));
  for (const r of world.rocks) if (r.x > vx && r.x < vx + vw && r.y > vy && r.y < vy + vh) add(r.y, () => {
    shadow(g, r.x, r.y + 12 * r.s, 30 * r.s);
    g.fillStyle = '#8d99ae';
    g.beginPath();
    g.moveTo(r.x - 30 * r.s, r.y + 14 * r.s); g.lineTo(r.x - 18 * r.s, r.y - 20 * r.s);
    g.lineTo(r.x + 8 * r.s, r.y - 30 * r.s); g.lineTo(r.x + 30 * r.s, r.y + 12 * r.s);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.beginPath(); g.moveTo(r.x - 18 * r.s, r.y - 20 * r.s); g.lineTo(r.x + 8 * r.s, r.y - 30 * r.s);
    g.lineTo(r.x + 4 * r.s, r.y); g.lineTo(r.x - 12 * r.s, r.y); g.closePath(); g.fill();
  });
  for (const h of world.houses) add(h.y + 40, () => drawHouse(g, h, night));
  for (const p of world.pillars) add(p.y, () => {
    shadow(g, p.x, p.y + 16, 34);
    g.fillStyle = '#b8a888'; g.fillRect(p.x - 17, p.y - p.h, 34, p.h + 14);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(p.x + 4, p.y - p.h, 13, p.h + 14);
    g.fillStyle = '#cbbd9c'; g.fillRect(p.x - 23, p.y - p.h - 14, 46, 16);
    g.strokeStyle = 'rgba(90,75,55,0.6)'; g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(p.x - 17, p.y - p.h + i * p.h / 4); g.lineTo(p.x + 17, p.y - p.h + i * p.h / 4); g.stroke(); }
  });
  for (const l of world.lanterns) if (l.x > vx && l.x < vx + vw && l.y > vy && l.y < vy + vh) add(l.y, () => {
    g.fillStyle = '#4a3826';
    g.fillRect(l.x - 3, l.y - 52, 6, 56);
    const flick = 0.85 + Math.sin(time * 11 + l.x) * 0.15;
    const gr = g.createRadialGradient(l.x, l.y - 60, 1, l.x, l.y - 60, 40 * flick);
    gr.addColorStop(0, 'rgba(255,240,190,0.95)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(l.x, l.y - 60, 40 * flick, 0, TAU); g.fill();
    g.fillStyle = '#ffd97a'; g.fillRect(l.x - 8, l.y - 70, 16, 20);
    g.strokeStyle = '#4a3826'; g.lineWidth = 3; g.strokeRect(l.x - 8, l.y - 70, 16, 20);
  });
  for (const s of world.shrines) add(s.y + 26, () => drawShrine(g, s, time));
  for (const n of world.npcs) add(n.y + 22, () => {
    drawPerson(g, n.x, n.y, n.color, Math.PI / 2, n.t);
    label(g, n.name, n.x, n.y - 74, '#fff', 16);
    if (state.nearNpc === n) label(g, 'E — talk', n.x, n.y - 96, '#ffe9a8', 17);
  });
  if (!player.riding) add(world.horse.y + 26, () => {
    drawHorse(g, world.horse, time, false);
    label(g, 'Cinder', world.horse.x, world.horse.y - 74, '#fff', 16);
    if (state.nearHorse) label(g, 'F — ride', world.horse.x, world.horse.y - 96, '#ffe9a8', 17);
  });
  for (const e of world.enemies) if (!e.dead && e.x > vx && e.x < vx + vw && e.y > vy && e.y < vy + vh)
    add(e.y + ENEMY_TYPES[e.type].r, () => drawEnemy(g, e, time));

  add(player.y + 24, () => {
    if (player.riding) {
      drawHorse(g, { x: player.x, y: player.y + 16, angle: player.angle }, time, player.moving);
      drawPerson(g, player.x, player.y - 34, '#2e6f8e', player.angle, 0, { hood: '#2e6f8e', scarf: '#ffd166' });
    } else {
      if (player.hurt > 0 && Math.floor(time * 18) % 2) g.globalAlpha = 0.45;
      drawPerson(g, player.x, player.y, '#2e6f8e', player.angle, player.walk, { hood: '#245a75', scarf: '#ffd166' });
      g.globalAlpha = 1;
    }
    // Lantern in hand.
    const lx = player.x + Math.cos(player.angle + 0.7) * 30;
    const ly = player.y - 6 + Math.sin(player.angle + 0.7) * 18;
    const gr = g.createRadialGradient(lx, ly, 1, lx, ly, 58);
    gr.addColorStop(0, 'rgba(255,242,200,0.95)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(lx, ly, 58, 0, TAU); g.fill();
    g.fillStyle = '#ffd97a'; g.fillRect(lx - 7, ly - 9, 14, 18);
    g.strokeStyle = '#5a4326'; g.lineWidth = 3; g.strokeRect(lx - 7, ly - 9, 14, 18);
    // Sword swing arc.
    if (player.swing > 0) {
      const p = 1 - player.swing / 0.22;
      const a0 = player.angle - 1.0 + p * 2.0;
      g.strokeStyle = 'rgba(220,245,255,0.9)'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.arc(player.x, player.y - 8, 78, a0 - 0.7, a0); g.stroke();
      g.strokeStyle = '#dfe9f5'; g.lineWidth = 5;
      g.beginPath();
      g.moveTo(player.x + Math.cos(a0) * 26, player.y - 8 + Math.sin(a0) * 26);
      g.lineTo(player.x + Math.cos(a0) * 92, player.y - 8 + Math.sin(a0) * 92);
      g.stroke();
    }
  });

  sprites.sort((a, b) => a.y - b.y).forEach(s => s.fn());

  // Particles and floating text.
  for (const p of world.particles) {
    g.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    g.fillStyle = p.color;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  for (const f of world.floaters) label(g, f.text, f.x, f.y, f.color, 19);

  // Quest route: dotted golden path to the current objective.
  if (state.objective && state.mode === 'play') {
    const o = state.objective;
    g.strokeStyle = 'rgba(255,217,102,0.75)'; g.lineWidth = 5; g.lineCap = 'round';
    g.setLineDash([2, 26]); g.lineDashOffset = -time * 60;
    g.beginPath(); g.moveTo(player.x, player.y); g.lineTo(o.x, o.y); g.stroke();
    g.setLineDash([]);
    const bobY = o.y - 130 + Math.sin(time * 3) * 8;
    g.fillStyle = '#ffd94d';
    g.beginPath(); g.moveTo(o.x, bobY + 26); g.lineTo(o.x - 15, bobY); g.lineTo(o.x + 15, bobY);
    g.closePath(); g.fill();
    g.strokeStyle = '#8a6410'; g.lineWidth = 3; g.stroke();
  }
  g.restore();

  // Dusk / night wash with lantern light cut out.
  if (night > 0.03) {
    if (!overlay) overlay = document.createElement('canvas');
    overlay.width = view.w; overlay.height = view.h;
    const og = overlay.getContext('2d');
    const dusk = state.dayT > 0.42 && state.dayT < 0.68;
    og.fillStyle = dusk ? `rgba(70,40,90,${night * 0.55})` : `rgba(8,14,44,${night})`;
    og.fillRect(0, 0, view.w, view.h);
    og.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r, a = 1) => {
      const sx = x - cam.x + view.w / 2, sy = y - cam.y + view.h / 2;
      if (sx < -r || sy < -r || sx > view.w + r || sy > view.h + r) return;
      const gr = og.createRadialGradient(sx, sy, 4, sx, sy, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      og.fillStyle = gr; og.beginPath(); og.arc(sx, sy, r, 0, TAU); og.fill();
    };
    cut(player.x, player.y, 300);
    for (const s of world.shrines) if (s.lit) cut(s.x, s.y - 30, 340);
    for (const l of world.lanterns) cut(l.x, l.y - 60, 130, 0.85);
    for (const h of world.houses) cut(h.x, h.y - 10, 170, 0.7);
    g.drawImage(overlay, 0, 0);
    // Fireflies at night.
    if (night > 0.4) {
      g.fillStyle = 'rgba(255,240,160,0.9)';
      for (let i = 0; i < 42; i++) {
        const x = (Math.sin(i * 91.7 + time * 0.24) * 0.5 + 0.5) * view.w;
        const y = (Math.cos(i * 57.3 + time * 0.31) * 0.5 + 0.5) * view.h;
        g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 2 + i * 2.4));
        g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
  }
  // Vignette.
  const vg = g.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,10,18,0.38)');
  g.fillStyle = vg; g.fillRect(0, 0, view.w, view.h);
}

function panel(g, x, y, w, h, alpha = 0.62) {
  g.fillStyle = `rgba(10,18,26,${alpha})`;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,217,102,0.45)'; g.lineWidth = 2; g.stroke();
}

export function drawHud(g, state, view) {
  const { player, world } = state;
  // Quest tracker.
  panel(g, 18, 18, 380, 96);
  g.textAlign = 'left';
  g.fillStyle = '#ffd94d'; g.font = '700 15px Georgia, serif';
  g.fillText('✦ QUEST', 36, 46);
  g.fillStyle = '#fff'; g.font = '700 20px Georgia, serif';
  wrapText(g, QUESTS[state.quest], 36, 74, 348, 24);
  const lit = world.shrines.filter(s => s.lit).length;
  g.font = '600 16px Georgia, serif'; g.fillStyle = '#cfe8ff';
  g.fillText(`Shrines ${lit}/5    Star shards ${state.shards}/12    Coins ${state.coins}`, 36, 104);

  // Compass.
  const cx = view.w / 2;
  panel(g, cx - 190, 16, 380, 40, 0.5);
  g.textAlign = 'center'; g.font = '700 17px Georgia, serif';
  const dirs = [['W', -Math.PI], ['NW', -2.36], ['N', -Math.PI / 2], ['NE', -0.79], ['E', 0], ['SE', 0.79], ['S', Math.PI / 2], ['SW', 2.36]];
  let objD = null;
  if (state.objective) {
    objD = Math.atan2(state.objective.y - player.y, state.objective.x - player.x) - player.angle;
    while (objD > Math.PI) objD -= TAU; while (objD < -Math.PI) objD += TAU;
  }
  for (const [name, a] of dirs) {
    let d = a - player.angle;
    if (objD !== null && Math.abs(d - objD) < 0.42) continue;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    if (Math.abs(d) > 1.15) continue;
    g.fillStyle = name.length === 1 ? '#ffd94d' : 'rgba(255,255,255,0.75)';
    g.fillText(name, cx + d * 150, 43);
  }
  if (state.objective) {
    let d = Math.atan2(state.objective.y - player.y, state.objective.x - player.x) - player.angle;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    const distM = Math.round(Math.hypot(state.objective.x - player.x, state.objective.y - player.y) / 10);
    g.fillStyle = '#ffd94d';
    g.fillText(`◆ ${distM}m`, cx + clamp(d, -1.15, 1.15) * 150, 43);
  }

  drawMinimap(g, state, view);

  // Hearts, stamina, level.
  const bx = 22, by = view.h - 86;
  panel(g, bx - 8, by - 34, 330, 104, 0.55);
  for (let i = 0; i < player.maxHp / 2; i++) {
    const x = bx + 18 + i * 36, y = by - 8;
    const fill = clamp(player.hp - i * 2, 0, 2) / 2;
    g.fillStyle = 'rgba(255,255,255,0.22)';
    heartPath(g, x, y, 15); g.fill();
    if (fill > 0) {
      g.save(); g.beginPath(); g.rect(x - 16, y - 16, 32 * fill, 34); g.clip();
      g.fillStyle = '#ff5c7a'; heartPath(g, x, y, 15); g.fill(); g.restore();
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.roundRect(bx, by + 18, 240, 13, 7); g.fill();
  g.fillStyle = player.stamina > 25 ? '#7be0a3' : '#ffb35c';
  g.beginPath(); g.roundRect(bx, by + 18, 240 * clamp(player.stamina / 100, 0, 1), 13, 7); g.fill();
  g.fillStyle = '#fff'; g.font = '700 16px Georgia, serif'; g.textAlign = 'left';
  g.fillText(`Lv ${state.level}  ${player.riding ? '🐴 riding Cinder' : 'WASD move · Shift sprint'}`, bx, by + 56);

  // Controls hint.
  g.textAlign = 'right'; g.font = '600 15px Georgia, serif';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillText('Click/J attack · Space dash · E talk/light · F horse · M map', view.w - 20, view.h - 18);

  // Boss bar.
  const boss = world.enemies.find(e => e.type === 'guardian' && !e.dead && e.state === 'chase');
  if (boss) {
    const w = Math.min(620, view.w - 200), x = (view.w - w) / 2, y = view.h - 74;
    label(g, 'GUARDIAN OF EMBERFALL', view.w / 2, y - 12, '#e6d9ff', 19);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.roundRect(x, y, w, 16, 8); g.fill();
    g.fillStyle = '#9a7bff'; g.beginPath();
    g.roundRect(x + 2, y + 2, (w - 4) * clamp(boss.hp / boss.maxHp, 0, 1), 12, 6); g.fill();
  }

  if (state.toast && state.toastT > 0) {
    g.globalAlpha = clamp(state.toastT, 0, 1);
    panel(g, view.w / 2 - 320, 126, 640, 54, 0.72);
    label(g, state.toast, view.w / 2, 161, '#ffe9a8', 22);
    g.globalAlpha = 1;
  }
  if (state.dialogue) drawDialogue(g, state, view);
}

function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.85);
  g.bezierCurveTo(x - s * 1.25, y - s * 0.15, x - s * 0.7, y - s * 1.1, x, y - s * 0.42);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.25, y - s * 0.15, x, y + s * 0.85);
  g.closePath();
}

function wrapText(g, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (g.measureText(line + w).width > maxW && line) { g.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  g.fillText(line.trim(), x, yy);
}

function drawDialogue(g, state, view) {
  const d = state.dialogue;
  const w = Math.min(760, view.w - 80), x = (view.w - w) / 2, y = view.h - 196;
  panel(g, x, y, w, 118, 0.82);
  g.textAlign = 'left';
  g.fillStyle = '#ffd94d'; g.font = '700 19px Georgia, serif';
  g.fillText(d.name, x + 26, y + 36);
  g.fillStyle = '#fff'; g.font = '500 21px Georgia, serif';
  wrapText(g, d.text, x + 26, y + 70, w - 52, 27);
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '600 15px Georgia, serif';
  g.textAlign = 'right'; g.fillText('E / click ▸', x + w - 22, y + 102);
}

function mapDots(g, state, mx, my, mw, mh, big) {
  const { world, player } = state;
  const px = x => mx + x / WORLD.w * mw, py = y => my + y / WORLD.h * mh;
  // Lantern road.
  g.strokeStyle = 'rgba(255,217,102,0.85)'; g.lineWidth = big ? 4 : 2.5;
  g.setLineDash([7, 6]); g.beginPath();
  ROAD.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](px(x), py(y)));
  g.stroke(); g.setLineDash([]);
  for (const s of world.shrines) {
    g.fillStyle = s.lit ? s.hue : 'rgba(255,255,255,0.55)';
    g.beginPath(); g.arc(px(s.x), py(s.y), big ? 10 : 6, 0, TAU); g.fill();
    g.strokeStyle = '#20303a'; g.lineWidth = 2; g.stroke();
    if (big) label(g, s.name, px(s.x), py(s.y) - 18, s.lit ? '#ffe9a8' : '#fff', 17);
  }
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(px(VILLAGE.x), py(VILLAGE.y), big ? 9 : 5.5, 0, TAU); g.fill();
  if (big) label(g, VILLAGE.name, px(VILLAGE.x), py(VILLAGE.y) - 18, '#fff', 18);
  if (big) {
    label(g, 'Mirror Lake', px(LAKE.x), py(LAKE.y), '#dff4ff', 18);
    label(g, 'Pinewood', px(1050), py(620), '#dff4d8', 18);
    label(g, 'Starpeak', px(4450), py(420), '#fff', 18);
    label(g, 'Sunken Ruins', px(4250), py(3220), '#ffe2c4', 18);
    for (const s of world.shards) if (!s.taken) {
      g.fillStyle = '#ffe27a';
      g.beginPath(); g.arc(px(s.x), py(s.y), 4.5, 0, TAU); g.fill();
    }
  }
  if (state.objective) {
    g.fillStyle = '#ffd94d';
    const x = px(state.objective.x), y = py(state.objective.y);
    g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + 10, y); g.lineTo(x, y + 13); g.lineTo(x - 10, y);
    g.closePath(); g.fill(); g.strokeStyle = '#8a6410'; g.stroke();
  }
  // Player arrow.
  g.save(); g.translate(px(player.x), py(player.y)); g.rotate(player.angle);
  g.fillStyle = '#fff'; g.strokeStyle = '#20303a'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, -8); g.lineTo(-4, 0); g.lineTo(-8, 8);
  g.closePath(); g.fill(); g.stroke(); g.restore();
}

function drawMinimap(g, state, view) {
  const mw = 238, mh = 174, mx = view.w - mw - 18, my = 18;
  panel(g, mx - 6, my - 6, mw + 12, mh + 12, 0.6);
  g.save();
  g.beginPath(); g.roundRect(mx, my, mw, mh, 10); g.clip();
  g.drawImage(state.world.terrain, mx, my, mw, mh);
  mapDots(g, state, mx, my, mw, mh, false);
  g.restore();
  label(g, 'EMBERFALL VALE', mx + mw / 2, my + mh + 26, 'rgba(255,255,255,0.9)', 14);
}

export function drawBigMap(g, state, view) {
  g.fillStyle = 'rgba(6,12,20,0.78)'; g.fillRect(0, 0, view.w, view.h);
  const mw = Math.min(view.w - 120, (view.h - 150) * WORLD.w / WORLD.h);
  const mh = mw * WORLD.h / WORLD.w;
  const mx = (view.w - mw) / 2, my = (view.h - mh) / 2 + 22;
  panel(g, mx - 14, my - 58, mw + 28, mh + 86, 0.9);
  label(g, '✦  MAP OF EMBERFALL VALE  ✦', view.w / 2, my - 24, '#ffd94d', 27);
  g.save();
  g.beginPath(); g.roundRect(mx, my, mw, mh, 12); g.clip();
  g.drawImage(state.world.terrain, mx, my, mw, mh);
  mapDots(g, state, mx, my, mw, mh, true);
  g.restore();
  label(g, '◆ objective   ● shrine   ✦ star shard   — lantern road        M / Esc — close',
    view.w / 2, my + mh + 34, 'rgba(255,255,255,0.9)', 17);
}

export function drawTitle(g, state, view) {
  const grad = g.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(8,16,34,0.25)');
  grad.addColorStop(0.62, 'rgba(8,16,34,0.05)');
  grad.addColorStop(1, 'rgba(8,16,34,0.72)');
  g.fillStyle = grad; g.fillRect(0, 0, view.w, view.h);
  const pulse = 0.75 + Math.sin(state.time * 2.2) * 0.25;
  label(g, '✦  E M B E R F A L L   V A L E  ✦', view.w / 2, view.h * 0.20, '#ffe9a8', 58);
  label(g, 'Light the five shrines. Wake what sleeps beneath the peak.', view.w / 2, view.h * 0.20 + 46, '#fff', 24);
  panel(g, view.w / 2 - 330, view.h * 0.66, 660, 168, 0.68);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '600 20px Georgia, serif';
  g.fillText('WASD / arrows — move        Mouse — aim, click / J — swing', view.w / 2, view.h * 0.66 + 42);
  g.fillText('Shift — sprint      Space — dash      E — talk / light shrine', view.w / 2, view.h * 0.66 + 76);
  g.fillText('F — ride Cinder the horse        M — map        P — pause', view.w / 2, view.h * 0.66 + 110);
  g.globalAlpha = pulse;
  label(g, '▶  Press Enter or click to begin', view.w / 2, view.h * 0.66 + 148, '#ffd94d', 24);
  g.globalAlpha = 1;
}

export function drawEnd(g, state, view, won) {
  g.fillStyle = won ? 'rgba(20,26,10,0.55)' : 'rgba(26,8,14,0.62)';
  g.fillRect(0, 0, view.w, view.h);
  label(g, won ? '✦ THE VALE IS LIT AGAIN ✦' : 'THE LANTERN GOES OUT…',
    view.w / 2, view.h * 0.36, won ? '#ffe9a8' : '#ffb3c1', 48);
  label(g, `Shrines lit ${state.world.shrines.filter(s => s.lit).length}/5 · Star shards ${state.shards}/12 · Coins ${state.coins} · Level ${state.level}`,
    view.w / 2, view.h * 0.36 + 52, '#fff', 24);
  label(g, won ? 'Press Enter to keep roaming the vale' : 'Press Enter to wake in Lantern Village',
    view.w / 2, view.h * 0.36 + 104, '#ffd94d', 23);
}
