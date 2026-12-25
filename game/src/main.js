// Emberfall Vale: game state, movement, combat, quests and the main loop.
import { WORLD, VILLAGE, PLAYER, ENEMY_TYPES } from './config.js';
import { buildWorld, isWater } from './world.js';
import { initInput, keys, mouse, down, hit, endFrame } from './input.js';
import { initAudio, sfx, updateMusic } from './audio.js';
import { drawWorld, drawHud, drawBigMap, drawTitle, drawEnd, nightAmount } from './render.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const status = document.getElementById('status');
const view = { w: innerWidth, h: innerHeight };
function resize() {
  view.w = innerWidth; view.h = innerHeight;
  canvas.width = view.w; canvas.height = view.h;
}
addEventListener('resize', resize); resize();

const world = buildWorld();
const state = {
  world, mode: 'title', time: 0, dayT: 0.30, quest: 0,
  coins: 0, shards: 0, level: 1, xp: 0, xpNext: 6,
  cam: { x: VILLAGE.x, y: VILLAGE.y - 120 },
  objective: null, dialogue: null, toast: '', toastT: 0,
  nearNpc: null, nearHorse: false, nearShrine: null, guardianSpawned: false,
  player: {
    x: VILLAGE.x - 60, y: VILLAGE.y + 90, vx: 0, vy: 0, angle: -Math.PI / 2,
    hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, stamina: 100, walk: 0,
    moving: false, riding: false, swing: 0, swingCd: 0, dashCd: 0, dashT: 0, hurt: 0,
  },
};
const player = state.player;
initInput(canvas, initAudio);

function toast(text) { state.toast = text; state.toastT = 3.4; status.textContent = text; }
function burst(x, y, color, n = 16, speed = 170) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      r: 2.5 + Math.random() * 4, color, life: 0.7, maxLife: 0.7,
    });
  }
}
function floater(x, y, text, color = '#ffe9a8') {
  world.floaters.push({ x, y, text, color, life: 1.5 });
}

function currentObjective() {
  if (state.quest === 0) return world.npcs[0];
  if (state.quest === 1) {
    const unlit = world.shrines.filter(s => !s.lit);
    unlit.sort((a, b) => dist(player, a) - dist(player, b));
    return unlit[0] || null;
  }
  if (state.quest === 2) return world.enemies.find(e => e.type === 'guardian' && !e.dead) || null;
  return null;
}

function collide(p, radius) {
  p.x = clamp(p.x, 70, WORLD.w - 70);
  p.y = clamp(p.y, 70, WORLD.h - 70);
  if (isWater(p.x, p.y)) { p.x = p.prevX; p.y = p.prevY; }
  for (const c of world.colliders) {
    const dx = p.x - c.x, dy = p.y - c.y;
    const d = Math.hypot(dx, dy), min = radius + c.r;
    if (d > 0.01 && d < min) { p.x = c.x + dx / d * min; p.y = c.y + dy / d * min; }
  }
}

function gainXp(n) {
  state.xp += n;
  while (state.xp >= state.xpNext) {
    state.xp -= state.xpNext; state.level++; state.xpNext = Math.round(state.xpNext * 1.6);
    player.maxHp += 2; player.hp = player.maxHp;
    toast(`Level ${state.level}! Max health up.`);
    burst(player.x, player.y - 30, '#ffe27a', 34, 230); sfx.shard();
  }
}

function damageEnemy(e, dmg, angle) {
  e.hp -= dmg; e.hurt = 0.18; e.state = 'chase';
  e.vx += Math.cos(angle) * 260; e.vy += Math.sin(angle) * 260;
  burst(e.x, e.y - 14, '#ffd166', 9, 150);
  floater(e.x, e.y - 58, `-${dmg}`, '#ffd166');
  sfx.hit();
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.respawn = e.type === 'guardian' ? Infinity : 45;
    burst(e.x, e.y - 16, ENEMY_TYPES[e.type].color, 30, 240);
    gainXp(ENEMY_TYPES[e.type].xp);
    const roll = Math.random();
    world.drops.push({
      kind: roll < 0.45 ? 'coin' : roll < 0.72 ? 'heart' : 'gem',
      x: e.x, y: e.y + 10, t: Math.random() * 7,
    });
    if (e.type === 'guardian') {
      state.quest = 3; state.mode = 'won'; sfx.win();
      world.shrines.forEach(s => burst(s.x, s.y - 60, s.hue, 26, 260));
    }
  }
}

function attack() {
  if (player.swingCd > 0 || player.riding) return;
  player.swing = 0.22; player.swingCd = 0.34; sfx.swing();
  for (const e of world.enemies) {
    if (e.dead) continue;
    const d = dist(player, e);
    if (d > PLAYER.attackRange + ENEMY_TYPES[e.type].r) continue;
    let da = Math.atan2(e.y - player.y, e.x - player.x) - player.angle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) < PLAYER.attackArc / 2 + 0.35) {
      damageEnemy(e, e.type === 'golem' && Math.random() < 0.35 ? 1 : 2, player.angle);
    }
  }
}

function talk(npc) {
  sfx.talk();
  state.dialogue = { name: npc.name, text: npc.lines[npc.line % npc.lines.length], npc };
  npc.line++;
  if (npc.name === 'Elder Mira' && state.quest === 0) {
    state.quest = 1;
    setTimeout(() => toast('Quest: light the five shrines — follow the golden route'), 60);
  }
}

function lightShrine(s) {
  s.lit = true; sfx.shrine();
  burst(s.x, s.y - 60, s.hue, 46, 300);
  floater(s.x, s.y - 150, `${s.name} lit!`, s.hue);
  gainXp(4);
  const lit = world.shrines.filter(x => x.lit).length;
  if (lit === 5 && !state.guardianSpawned) {
    state.guardianSpawned = true; state.quest = 2;
    const peak = world.shrines[4];
    world.enemies.push({
      type: 'guardian', x: peak.x + 260, y: peak.y + 240, homeX: peak.x + 260, homeY: peak.y + 240,
      hp: ENEMY_TYPES.guardian.hp, maxHp: ENEMY_TYPES.guardian.hp,
      vx: 0, vy: 0, state: 'chase', t: 0, hurt: 0, dead: false, respawn: Infinity,
    });
    toast('All shrines lit — the Guardian wakes at Starpeak!');
    sfx.roar();
  } else {
    toast(`${s.name} lit (${lit}/5)`);
  }
}

function updatePlayer(dt) {
  let mx = (down('d', 'arrowright') ? 1 : 0) - (down('a', 'arrowleft') ? 1 : 0);
  let my = (down('s', 'arrowdown') ? 1 : 0) - (down('w', 'arrowup') ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  player.moving = mx !== 0 || my !== 0;

  // Aim at the mouse; movement turns the horse.
  const mouseWorld = {
    x: state.cam.x + mouse.x - view.w / 2,
    y: state.cam.y + mouse.y - view.h / 2,
  };
  if (player.riding) {
    if (player.moving) {
      const target = Math.atan2(my, mx);
      let da = target - player.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      player.angle += clamp(da, -3.4 * dt, 3.4 * dt);
    }
  } else if (mouse.x || mouse.y) {
    player.angle = Math.atan2(mouseWorld.y - player.y, mouseWorld.x - player.x);
  }

  const sprinting = down('shift') && player.moving && player.stamina > 1 && !player.riding;
  if (sprinting) player.stamina = Math.max(0, player.stamina - 30 * dt);
  else player.stamina = Math.min(100, player.stamina + 20 * dt);

  if (hit(' ') && player.dashCd <= 0 && !player.riding && player.stamina >= 22) {
    player.dashT = 0.16; player.dashCd = 0.75; player.stamina -= 22; sfx.dash();
    burst(player.x, player.y, 'rgba(190,230,255,0.9)', 10, 110);
  }
  player.dashCd -= dt; player.dashT -= dt;
  player.swingCd -= dt; player.swing = Math.max(0, player.swing - dt);
  player.hurt = Math.max(0, player.hurt - dt);

  let speed = player.riding ? PLAYER.rideSpeed : PLAYER.speed * (sprinting ? PLAYER.sprint : 1);
  if (player.dashT > 0) speed = 880;
  const dirx = player.dashT > 0 ? Math.cos(player.angle) : mx;
  const diry = player.dashT > 0 ? Math.sin(player.angle) : my;
  player.prevX = player.x; player.prevY = player.y;
  if (player.moving || player.dashT > 0) {
    player.x += dirx * speed * dt;
    player.y += diry * speed * dt;
    player.walk += dt * (player.riding ? 4 : sprinting ? 13 : 10);
    if (player.riding && Math.random() < dt * 14) {
      world.particles.push({
        x: player.x - Math.cos(player.angle) * 40, y: player.y + 26,
        vx: -dirx * 40, vy: -30, r: 5, color: 'rgba(210,190,150,0.8)', life: 0.55, maxLife: 0.55,
      });
    }
  }
  collide(player, player.riding ? 30 : PLAYER.radius);
  if (player.riding) { world.horse.x = player.x; world.horse.y = player.y + 16; world.horse.angle = player.angle; }

  if (mouse.clicked || hit('j')) {
    if (state.dialogue) { state.dialogue = null; }
    else attack();
  }

  // Interactions.
  state.nearNpc = world.npcs.find(n => dist(player, n) < 92) || null;
  state.nearHorse = !player.riding && dist(player, world.horse) < 105;
  state.nearShrine = world.shrines.find(s => !s.lit && dist(player, s) < 130) || null;
  if (hit('e')) {
    if (state.dialogue) state.dialogue = null;
    else if (state.nearShrine) lightShrine(state.nearShrine);
    else if (state.nearNpc) talk(state.nearNpc);
  }
  if (state.nearShrine && !state.dialogue) {
    state.toast = `E — light the ${state.nearShrine.name}`;
    state.toastT = Math.max(state.toastT, 0.2);
  }
  if (hit('f')) {
    if (player.riding) {
      player.riding = false;
      world.horse.x = player.x + 56; world.horse.y = player.y + 20;
      toast('You dismount. Cinder waits nearby.');
    } else if (state.nearHorse) {
      player.riding = true; sfx.ride();
      toast('Riding Cinder — the vale is yours to cross!');
    }
  }

  // Pickups.
  for (const s of world.shards) {
    if (!s.taken && dist(player, s) < 52) {
      s.taken = true; state.shards++; sfx.shard();
      burst(s.x, s.y, '#ffe27a', 26, 210);
      floater(s.x, s.y - 44, `Star shard ${state.shards}/12`, '#ffe27a');
      if (state.shards === 12) { gainXp(10); toast('All twelve star shards found!'); }
    }
  }
  world.drops = world.drops.filter(d => {
    if (dist(player, d) > 54) return true;
    if (d.kind === 'coin') { state.coins += 3; floater(d.x, d.y - 30, '+3 coins', '#ffd94d'); sfx.coin(); }
    if (d.kind === 'gem') { state.coins += 10; floater(d.x, d.y - 30, '+10 coins', '#7be0d4'); sfx.coin(); }
    if (d.kind === 'heart') {
      player.hp = Math.min(player.maxHp, player.hp + 2);
      floater(d.x, d.y - 30, '+1 heart', '#ff8fab'); sfx.coin();
    }
    return false;
  });
}

function updateEnemies(dt) {
  for (const e of world.enemies) {
    if (e.dead) {
      e.respawn -= dt;
      if (e.respawn <= 0) {
        e.dead = false; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY; e.state = 'idle';
      }
      continue;
    }
    e.t += dt; e.hurt = Math.max(0, e.hurt - dt);
    const t = ENEMY_TYPES[e.type];
    const d = dist(player, e);
    const aggro = e.type === 'guardian' ? 1500 : 430;
    if (d < aggro && state.mode === 'play') e.state = 'chase';
    else if (d > aggro * 1.7) e.state = 'idle';

    let vx = e.vx, vy = e.vy;
    e.vx *= Math.pow(0.0018, dt); e.vy *= Math.pow(0.0018, dt); // knockback decay
    if (e.state === 'chase') {
      const a = Math.atan2(player.y - e.y, player.x - e.x);
      const lunge = e.type === 'wolf' && d < 210 && Math.sin(e.t * 1.7) > 0.86 ? 2.1 : 1;
      const hop = e.type === 'slime' ? (Math.sin(e.t * 7) > 0.2 ? 1.5 : 0.15) : 1;
      vx += Math.cos(a) * t.speed * lunge * hop;
      vy += Math.sin(a) * t.speed * lunge * hop;
      if (e.type === 'guardian' && Math.random() < dt * 0.5) {
        burst(e.x, e.y - 40, '#c9a7ff', 12, 190);
      }
    } else {
      const wander = Math.sin(e.t * 0.6 + e.homeX) * 0.8;
      vx += Math.cos(wander + e.homeY) * t.speed * 0.22;
      vy += Math.sin(wander + e.homeY) * t.speed * 0.22;
      vx += (e.homeX - e.x) * 0.12; vy += (e.homeY - e.y) * 0.12;
    }
    e.prevX = e.x; e.prevY = e.y;
    e.x += vx * dt; e.y += vy * dt;
    e.vx = vx - (e.state === 'chase' ? Math.cos(Math.atan2(player.y - e.y, player.x - e.x)) * t.speed : 0);
    e.vy = vy - (e.state === 'chase' ? Math.sin(Math.atan2(player.y - e.y, player.x - e.x)) * t.speed : 0);
    if (Math.abs(e.vx) > 300) e.vx = Math.sign(e.vx) * 300;
    if (Math.abs(e.vy) > 300) e.vy = Math.sign(e.vy) * 300;
    collide(e, t.r * 0.8);

    // Touch damage with brief mercy invulnerability.
    if (d < t.r + PLAYER.radius + 6 && player.hurt <= 0 && state.mode === 'play' && !player.riding) {
      player.hp -= t.dmg; player.hurt = 0.85; sfx.hurt();
      burst(player.x, player.y - 20, '#ff8fab', 14, 180);
      const a = Math.atan2(player.y - e.y, player.x - e.x);
      player.x += Math.cos(a) * 56; player.y += Math.sin(a) * 56;
      if (player.hp <= 0) { state.mode = 'dead'; }
    }
  }
}

function update(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 240) % 1; // a full day every four minutes
  state.toastT = Math.max(0, state.toastT - dt);
  for (const n of world.npcs) n.t += dt * 2.2;
  world.particles = world.particles.filter(p => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    return p.life > 0;
  });
  world.floaters = world.floaters.filter(f => { f.life -= dt; f.y -= 42 * dt; return f.life > 0; });

  if (state.mode === 'title') {
    // Slow pan over the village behind the title.
    state.cam.x = VILLAGE.x + Math.sin(state.time * 0.07) * 420;
    state.cam.y = VILLAGE.y - 260 + Math.cos(state.time * 0.05) * 160;
    if (hit('enter') || mouse.clicked) { state.mode = 'play'; toast('Speak with Elder Mira — follow the golden route'); }
    return;
  }
  if (hit('p') || hit('escape')) {
    if (state.mode === 'map') state.mode = 'play';
    else if (state.mode === 'play') state.mode = 'pause';
    else if (state.mode === 'pause') state.mode = 'play';
  }
  if (hit('m')) state.mode = state.mode === 'map' ? 'play' : 'map';
  if (state.mode === 'dead' && hit('enter')) {
    player.hp = player.maxHp; player.x = VILLAGE.x; player.y = VILLAGE.y + 120;
    player.riding = false; state.mode = 'play';
    toast('You wake in Lantern Village, lantern relit.');
  }
  if (state.mode === 'won' && hit('enter')) state.mode = 'play';
  if (state.mode !== 'play') return;

  updatePlayer(dt);
  updateEnemies(dt);
  state.objective = currentObjective();
  updateMusic(dt, nightAmount(state.dayT) > 0.4);

  // Camera follows with lookahead toward the mouse.
  const lookX = clamp((mouse.x - view.w / 2) * 0.16, -130, 130);
  const lookY = clamp((mouse.y - view.h / 2) * 0.16, -95, 95);
  state.cam.x += (player.x + lookX - state.cam.x) * Math.min(1, dt * 4.2);
  state.cam.y += (player.y + lookY - state.cam.y) * Math.min(1, dt * 4.2);
  state.cam.x = clamp(state.cam.x, view.w / 2 - 60, WORLD.w - view.w / 2 + 60);
  state.cam.y = clamp(state.cam.y, view.h / 2 - 60, WORLD.h - view.h / 2 + 60);
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  update(dt);
  drawWorld(g, state, view);
  if (state.mode !== 'title') drawHud(g, state, view);
  if (state.mode === 'title') drawTitle(g, state, view);
  if (state.mode === 'map') drawBigMap(g, state, view);
  if (state.mode === 'pause') {
    g.fillStyle = 'rgba(6,12,20,0.55)'; g.fillRect(0, 0, view.w, view.h);
    g.font = '700 44px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#ffe9a8';
    g.fillText('Paused — P to resume', view.w / 2, view.h / 2);
  }
  if (state.mode === 'dead') drawEnd(g, state, view, false);
  if (state.mode === 'won') drawEnd(g, state, view, true);
  endFrame();
  requestAnimationFrame(frame);
}

// Screenshot scenes (?shot=1..4): the game's own code posed for its dossier.
function poseShot(n) {
  state.mode = 'play'; state.quest = 1;
  const put = (x, y, angle, dayT) => {
    player.x = x; player.y = y; player.angle = angle; state.dayT = dayT;
    state.cam.x = x; state.cam.y = y - 40;
    mouse.x = view.w * 0.72; mouse.y = view.h * 0.36;
  };
  if (n === 1) { // Cover: village, road, meadow shrine route in morning light.
    put(VILLAGE.x - 40, VILLAGE.y + 150, -0.9, 0.30);
    world.shrines[0].lit = true;
    state.coins = 24; state.shards = 3; state.level = 2;
    state.objective = world.shrines[1];
    toast('Meadow Shrine lit (1/5) — next: Pinewood Shrine');
  } else if (n === 2) { // Pinewood combat at dusk.
    put(1060, 1160, -0.85, 0.52);
    player.swing = 0.16;
    const foes = world.enemies.filter(e => e.type === 'wolf').slice(0, 3);
    foes.forEach((e, i) => {
      e.x = e.homeX = player.x + 170 + i * 105; e.y = e.homeY = player.y - 110 + i * 105;
      e.state = 'idle'; e.hp = e.maxHp - i;
    });
    const slime = world.enemies.find(e => e.type === 'slime');
    slime.x = slime.homeX = player.x - 190; slime.y = slime.homeY = player.y + 110; slime.state = 'idle';
    player.hurt = 999;
    world.shrines[0].lit = true; world.shrines[1].lit = false;
    state.coins = 41; state.shards = 5; state.level = 3;
    state.objective = world.shrines[1];
    toast('Wolves of the Pinewood!');
  } else if (n === 3) { // Riding Cinder along Mirror Lake at sunset.
    put(2250, 1560, -0.35, 0.585);
    player.riding = true;
    world.horse.x = player.x; world.horse.y = player.y + 16; world.horse.angle = player.angle;
    world.shrines[0].lit = true; world.shrines[1].lit = true;
    state.coins = 68; state.shards = 8; state.level = 4;
    state.objective = world.shrines[2];
    toast('Mirror Lake Shrine ahead — ride, Cinder!');
  } else if (n === 4) { // The big map, mid-quest.
    put(VILLAGE.x, VILLAGE.y + 100, -Math.PI / 2, 0.30);
    state.mode = 'map';
    world.shrines[0].lit = true; world.shrines[1].lit = true; world.shrines[2].lit = true;
    state.shards = 8; state.coins = 68; state.level = 4;
    state.objective = world.shrines[3];
  }
  state.toastT = 9;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) poseShot(Number(shot));
requestAnimationFrame(frame);
void keys;
