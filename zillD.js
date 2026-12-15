/* ظِلّ — جزء من لعبة ظِلّ التِّنِّين. © جمال أيمن */
'use strict';
function drawWarTower(t){
  const s = 1.2, x = t.x, y = t.y;
  const red = '#b8391c', gold = '#ffcf6b';
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y+2, 27*s, 8*s, 0, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 4.2*s; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x-18*s, y); ctx.lineTo(x-10*s, y-58*s);
  ctx.moveTo(x+18*s, y); ctx.lineTo(x+10*s, y-58*s);
  ctx.stroke();
  ctx.lineWidth = 2.6*s;
  ctx.beginPath();
  ctx.moveTo(x-15*s, y-30*s); ctx.lineTo(x+15*s, y-24*s);
  ctx.moveTo(x+15*s, y-34*s); ctx.lineTo(x-15*s, y-40*s);
  ctx.stroke();
  ctx.fillStyle = '#6b4f30';
  ctx.fillRect(x-23*s, y-66*s, 46*s, 9*s);
  ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.strokeRect(x-23*s, y-66*s, 46*s, 9*s);
  ctx.fillStyle = gold;
  ctx.beginPath(); ctx.arc(x+1*s, y-73*s, 4.2*s, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = red;
  ctx.fillRect(x-3.6*s, y-70*s, 7.4*s, 8*s);
  ctx.beginPath();
  ctx.moveTo(x-27*s, y-80*s); ctx.lineTo(x, y-96*s); ctx.lineTo(x+27*s, y-80*s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.stroke();
  drawEmblem(x, y-84*s, 4.6*s, 'flame', gold);
  ctx.restore();
}

function drawCampTent(t){
  const s = t.s, x = t.x, y = t.y;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y+2, 34*s, 9*s, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#8a3a22';
  ctx.beginPath();
  ctx.moveTo(x-34*s, y); ctx.lineTo(x-10*s, y-42*s); ctx.lineTo(x+12*s, y-44*s); ctx.lineTo(x+34*s, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,220,160,0.16)';
  ctx.beginPath();
  ctx.moveTo(x-34*s, y); ctx.lineTo(x-10*s, y-42*s); ctx.lineTo(x-4*s, y-42*s); ctx.lineTo(x-13*s, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a1608';
  ctx.beginPath();
  ctx.moveTo(x-8*s, y); ctx.lineTo(x-2*s, y-30*s); ctx.lineTo(x+8*s, y-30*s); ctx.lineTo(x+10*s, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a3020'; ctx.lineWidth = 2.4*s;
  ctx.beginPath(); ctx.moveTo(x+1*s, y-44*s); ctx.lineTo(x+1*s, y-58*s); ctx.stroke();
  ctx.fillStyle = '#ffcf6b';
  ctx.beginPath(); ctx.moveTo(x+1*s, y-58*s); ctx.lineTo(x+12*s, y-55*s); ctx.lineTo(x+1*s, y-51*s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawCampStandard(){
  const c = WAR.camp;
  if (!c) return;
  const x = c.x, y = c.y + 4;
  const f = c.hp / c.maxHp;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y+3, 20, 6, 0, 0, Math.PI*2); ctx.fill();
  const drop = c.fallen ? 62 : 0;
  ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + drop*0.9, y-104 + drop*0.5); ctx.stroke();
  ctx.fillStyle = '#ffcf6b';
  ctx.beginPath(); ctx.arc(x + drop*0.9, y-106 + drop*0.5, 4.6, 0, Math.PI*2); ctx.fill();
  if (!c.fallen){
    const sway = Math.sin(G.t*1.7)*3.4;
    ctx.fillStyle = '#b8391c';
    ctx.beginPath();
    ctx.moveTo(x+2, y-100);
    ctx.quadraticCurveTo(x+26, y-97+sway, x+40, y-80+sway);
    ctx.lineTo(x+40, y-46+sway);
    ctx.quadraticCurveTo(x+24, y-56+sway, x+2, y-58);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2.2; ctx.stroke();
    drawEmblem(x+21, y-72+sway*0.7, 8.4, 'flame', '#ffcf6b');
  }
  // شرائط الجيش
  if (f < 0.999){
    const w = 74;
    ctx.fillStyle = 'rgba(10,6,4,0.72)'; ctx.fillRect(x-w/2, y-124, w, 6);
    ctx.fillStyle = f > 0.35 ? '#e0a44b' : '#c2452a'; ctx.fillRect(x-w/2, y-124, w*f, 6);
    ctx.strokeStyle = 'rgba(240,220,180,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x-w/2, y-124, w, 6);
  }
  ctx.restore();
}

function drawHouseCamp(h){
  if (!h.alive) return;
  const x = h.camp.x, y = h.camp.y;
  const f = h.camp.hp / h.camp.maxHp;
  ctx.save();
  const w = 84;
  ctx.fillStyle = 'rgba(10,6,4,0.72)';
  ctx.fillRect(x-w/2, y-96, w, 6);
  ctx.fillStyle = h.colour;
  ctx.fillRect(x-w/2, y-96, w*f, 6);
  ctx.strokeStyle = 'rgba(240,220,180,0.4)'; ctx.lineWidth = 1;
  ctx.strokeRect(x-w/2, y-96, w, 6);
  if (f < 0.999 || warDist(G.player, h.camp) < 520){
    ctx.fillStyle = h.accent;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(h.name, x, y-102);
  }
  ctx.restore();
}

function drawWarUnit(u){
  const isAlly = u.team === 'zill';
  const h = isAlly ? null : houseOf(u.team);
  const spec = US[u.type];
  if (u.dead){
    const k = Math.min(1, u.dieT/0.3);
    ctx.save();
    ctx.globalAlpha = u.dieT > 1.8 ? Math.max(0, 1-(u.dieT-1.8)/0.8) : 1;
    ctx.translate(u.x, u.y);
    ctx.rotate(u.dieRot * k);
    ctx.fillStyle = isAlly ? '#d9c9a4' : h.colour;
    ctx.beginPath(); ctx.ellipse(0, -5, 11, 6, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    return;
  }
  const swing = u.state === 'strike' ? 0.8 : (u.state === 'windup' ? 0.35 : 0);
  drawFighter(u.x, u.y, {
    face:u.face, step:u.step, moving:u.moving, swing,
    ink:'#140d07',
    weapon:spec.w, size:spec.size, flash:u.hitFlash > 0,
    colour: isAlly ? '#e8d8b0' : h.colour,
    accent: isAlly ? '#ffcf6b' : h.accent,
    helm: isAlly ? 'point' : h.helm,
    emblem: isAlly ? 'flame' : h.emblem,
    cape: isAlly ? 'rgba(150,40,24,0.85)' : null,
    plume: u.type === 'captain',
    plumeCol: isAlly ? '#ffcf6b' : h.accent,
    slashCol: isAlly ? 'rgba(255,240,200,0.85)' : 'rgba(255,150,110,0.85)'
  });
  // راية القائد
  if (u.type === 'captain' || u.leader){
    const bx = u.x + 13, by = u.y - 34;
    ctx.save();
    ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(bx, u.y-6); ctx.lineTo(bx, by-22); ctx.stroke();
    const sway = Math.sin(G.t*2 + u.x*0.02)*2;
    ctx.fillStyle = isAlly ? '#b8391c' : h.colour;
    ctx.beginPath();
    ctx.moveTo(bx, by-22);
    ctx.quadraticCurveTo(bx+10, by-20+sway, bx+16, by-12+sway);
    ctx.lineTo(bx+16, by-2+sway);
    ctx.quadraticCurveTo(bx+8, by-6+sway, bx, by-8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
  }
  if (u.hp < u.maxHp*0.94){
    const w = 15*spec.size;
    ctx.fillStyle = 'rgba(10,6,4,0.55)';
    ctx.fillRect(u.x-w/2, u.y-u.r*2.9, w, 2.4);
    ctx.fillStyle = isAlly ? '#9fd48a' : '#e07a4a';
    ctx.fillRect(u.x-w/2, u.y-u.r*2.9, w*(u.hp/u.maxHp), 2.4);
  }
  if (u.state === 'windup' && !spec.ranged){
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.4*Math.min(1, u.st/spec.windup);
    ctx.strokeStyle = isAlly ? '#ffd88a' : '#ff6a44';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(u.x, u.y-10, spec.reach*0.9, u.face-0.6, u.face+0.6);
    ctx.stroke();
    ctx.restore();
  }
}

function pushWarDraw(list, inView, wide){
  const c = WAR.camp;
  if (!c) return;
  WAR.walls.forEach(w => { if (inView(w.x, w.y)) list.push({y:w.y, f:()=>drawWallSeg(w)}); });
  WAR.gates.forEach(g => { if (inView(g.x, g.y)) list.push({y:g.y, f:()=>drawGate(g)}); });
  WAR.towers.forEach(t => { if (inView(t.x, t.y)) list.push({y:t.y, f:()=>drawWarTower(t)}); });
  (c.tents || []).forEach(t => { if (inView(t.x, t.y)) list.push({y:t.y, f:()=>drawCampTent(t)}); });
  if (inView(c.x, c.y)) list.push({y:c.y, f:drawCampStandard});
  WAR.houses.forEach(h => { if (h.alive && inView(h.camp.x, h.camp.y)) list.push({y:h.camp.y, f:()=>drawHouseCamp(h)}); });
  WAR.allies.forEach(u => { if (wide(u.x,u.y)) list.push({y:u.y, f:()=>drawWarUnit(u)}); });
  WAR.units.forEach(u => { if (wide(u.x,u.y)) list.push({y:u.y, f:()=>drawWarUnit(u)}); });
}

function drawWarShots(){
  if (!WAR.shots.length) return;
  ctx.save();
  WAR.shots.forEach(s => {
    const a = Math.atan2(s.vy, s.vx);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(a);
    ctx.strokeStyle = s.team === 'zill' ? 'rgba(255,214,140,0.85)' : 'rgba(230,140,90,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-7,0); ctx.lineTo(5,0); ctx.stroke();
    ctx.fillStyle = s.team === 'zill' ? '#ffe6b8' : '#e8a276';
    ctx.beginPath(); ctx.moveTo(7,0); ctx.lineTo(3,-1.6); ctx.lineTo(3,1.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

/* ---------- واجهة الحرب ---------- */
const WAR_UPG = [
  {id:'wall',     name:'سُور أتقل',   desc:'+٩٠ صحة لكل قطعة', cost:l => 30 + l*15, max:3},
  {id:'tower',    name:'برج زيادة',   desc:'برج تالت وضرر أعلى', cost:l => 35 + l*20, max:3},
  {id:'barracks', name:'ثكنة أوسع',   desc:'+٢ جندي وتوليد أسرع', cost:l => 40 + l*20, max:3}
];

function warDomBuilt(){
  const strip = document.getElementById('houseStrip');
  if (!strip) return false;
  return strip.children.length === WAR.houses.length && strip.dataset.who === WAR.houses.map(h=>h.id).join('');
}

function buildWarDom(){
  const strip = document.getElementById('houseStrip');
  if (!strip) return;
  strip.innerHTML = '';
  WAR.houses.forEach(h => {
    const b = document.createElement('button');
    b.className = 'hchip';
    b.style.setProperty('--hc', h.colour);
    b.dataset.h = h.id;
    b.innerHTML = '<i></i><span>' + (h.tag || h.short) + '</span>';
    b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); openWarPanel(h.id); });
    strip.appendChild(b);
  });
  strip.dataset.who = WAR.houses.map(h=>h.id).join('');
}

function syncWarHud(force){
  const c = WAR.camp;
  if (!c) return;
  if (!warDomBuilt()) buildWarDom();
  const f = Math.max(0, c.hp/c.maxHp);
  const fill = document.getElementById('campFill');
  if (fill) fill.style.width = (f*100).toFixed(1)+'%';
  const cn = document.getElementById('campNum');
  if (cn) cn.textContent = Math.round(c.hp);
  const an = document.getElementById('allyN');
  if (an) an.textContent = WAR.allies.length + '/' + (3 + c.upg.barracks*2);
  const strip = document.getElementById('houseStrip');
  if (strip){
    Array.from(strip.children).forEach(b => {
      const h = houseOf(b.dataset.h);
      if (!h) return;
      b.className = 'hchip ' + (h.alive ? h.rel : 'dead');
      b.style.setProperty('--hc', h.colour);
      const g = h.alive ? (h.rel === 'war' ? 'حرب' : (h.rel === 'truce' ? 'هدنة' : 'حلف')) : 'وقع';
      const sp = b.querySelector('i');
      if (sp && sp.textContent !== g) sp.textContent = g;
    });
  }
  if (WAR.panelOpen) renderWarPanel();
}

function relLine(h){
  if (!h.alive) return '<span class="rel dead">معسكرهم وقع</span>';
  if (h.rel === 'truce') return '<span class="rel truce">هدنة · ' + Math.ceil(h.relT) + 'ث</span>';
  if (h.rel === 'ally') return '<span class="rel ally">تحالف · ' + Math.ceil(h.relT) + 'ث</span>';
  return '<span class="rel war">حرب · ' + h.str + ' جندي في الأرض</span>';
}

function renderWarPanel(){
  const c = WAR.camp;
  if (!c) return;
  const campBox = document.getElementById('warCamp');
  if (campBox){
    const f = Math.max(0, c.hp/c.maxHp);
    let html = '<div class="wrow top"><span>المعسكر</span><b>' + Math.round(c.hp) + '/' + c.maxHp + '</b></div>';
    html += '<div class="wbar"><i style="width:' + (f*100).toFixed(1) + '%;background:' + (f > 0.35 ? '#e0a44b' : '#c2452a') + '"></i></div>';
    html += '<div class="wsub">جندك: ' + WAR.allies.length + ' / ' + (3 + c.upg.barracks*2) + ' · بيطلعوا لوحدهم</div>';
    if (c.fallen){
      html += '<button class="wbtn fix" data-fix="1">صلّح المعسكر · ٤٠ ◈</button>';
    }
    WAR_UPG.forEach(u => {
      const lvl = c.upg[u.id] || 0;
      const maxed = lvl >= u.max;
      const price = u.cost(lvl);
      const poor = !maxed && G.coins < price;
      html += '<button class="wbtn up' + (maxed ? ' maxed' : '') + (poor ? ' poor' : '') + '" data-up="' + u.id + '">' +
        '<span class="n">' + u.name + '</span>' +
        '<span class="c">' + (maxed ? 'أقصى' : (poor ? 'مش كفاية' : price + ' ◈')) + '</span>' +
        '<span class="lv">' + '●'.repeat(lvl) + '○'.repeat(u.max - lvl) + '</span></button>';
    });
    campBox.innerHTML = html;
  }
  const list = document.getElementById('warHouses');
  if (list){
    let html = '';
    WAR.houses.forEach(h => {
      const canPayTruce = G.coins >= 25;
      const canPayAlly = G.coins >= 60;
      let acts = '';
      if (h.alive && h.rel === 'war'){
        acts = '<button class="wbtn s' + (canPayTruce ? '' : ' poor') + '" data-truce="' + h.id + '">هدنة · ' + (canPayTruce ? '٢٥ ◈' : 'مش كفاية') + '</button>' +
               '<button class="wbtn s' + (canPayAlly ? '' : ' poor') + '" data-ally="' + h.id + '">تحالف · ' + (canPayAlly ? '٦٠ ◈' : 'مش كفاية') + '</button>';
      } else if (h.alive && h.rel === 'truce'){
        acts = '<button class="wbtn s' + (canPayAlly ? '' : ' poor') + '" data-ally="' + h.id + '">تحالف · ' + (canPayAlly ? '٦٠ ◈' : 'مش كفاية') + '</button>';
      } else if (h.alive && h.rel === 'ally'){
        acts = '<span class="wsub">بيحاربوا معاك</span>';
      } else {
        acts = '<span class="wsub">اتكسروا</span>';
      }
      html += '<div class="hrow" style="--hc:' + h.colour + '">' +
        '<div class="hhead"><span class="hname">' + h.name + '</span>' + relLine(h) + '</div>' +
        '<div class="hacts">' + acts + '</div></div>';
    });
    list.innerHTML = html;
  }
}

function openWarPanel(focus){
  WAR.panelOpen = true;
  G.paused = true;
  const panel = document.getElementById('warPanel');
  if (!panel) return;
  renderWarPanel();
  panel.classList.remove('hidden');
  SFX.ui();
}

function closeWarPanel(){
  WAR.panelOpen = false;
  G.paused = false;
  const panel = document.getElementById('warPanel');
  if (panel) panel.classList.add('hidden');
}

function fortify(id){
  const c = WAR.camp;
  const u = WAR_UPG.find(x => x.id === id);
  if (!c || !u) return;
  const lvl = c.upg[id] || 0;
  if (lvl >= u.max) return;
  const price = u.cost(lvl);
  if (G.coins < price){ SFX.ui(); return; }
  G.coins -= price;
  c.upg[id] = lvl + 1;
  if (id === 'wall'){
    const add = 90;
    WAR.walls.forEach(w => {
      w.maxHp += add;
      w.hp = Math.min(w.maxHp, w.hp + add);
      if (w.hp > 0 && !isGateTile(w.tx, w.ty)) setTile(w.tx, w.ty, T.WALL);
    });
    WAR.gates.forEach(g => { g.maxHp += 120; g.hp = Math.min(g.maxHp, g.hp + 120); });
  }
  if (id === 'tower' && WAR.towers.length < 3){
    WAR.towers.push({x:c.x, y:(c.y0+1)*TILE+20, cd:0});
  }
  if (id === 'barracks'){ WAR.spawnT = 0.5; }
  SFX.buy();
  saveRun();
  floatText(G.player.x, G.player.y-46, u.name + ' ↑', '#9fe0a0');
  syncWarHud(true);
}

function repairCamp(){
  const c = WAR.camp;
  if (!c || !c.fallen) return;
  if (G.coins < 40){ SFX.ui(); return; }
  G.coins -= 40;
  c.fallen = false;
  c.hp = c.maxHp * 0.6;
  WAR.spawnT = 1.5;
  SFX.buy();
  saveRun();
  warLog('المعسكر اترمّم', 'good');
  syncWarHud(true);
}

function makeTruce(h){
  if (!h || !h.alive || h.rel !== 'war') return;
  if (G.coins < 25){ SFX.ui(); return; }
  G.coins -= 25;
  h.rel = 'truce'; h.relT = 50;
  WAR.units.forEach(u => { if (u.team === h.id) u.life = Math.min(u.life == null ? 4 : u.life, 4); });
  warLog('هدنة مع ' + h.name + ' · ٥٠ ثانية', 'good');
  syncWarHud(true);
}

function makeAlliance(h){
  if (!h || !h.alive || h.rel === 'ally') return;
  if (G.coins < 60){ SFX.ui(); return; }
  G.coins -= 60;
  h.rel = 'ally'; h.relT = 95; h.spawnT = 2;
  WAR.units.forEach(u => { if (u.team === h.id && rivals(h.id, 'zill')) u.life = 0.1; });
  const foe = houseOf(h.rival);
  if (foe) spawnWarband(h, {goal:{x:foe.camp.x, y:foe.camp.y}, goalTy:foe.camp.ty, n:3, quiet:true});
  warLog('تحالف مع ' + h.name + ' · بيبعتوا جند', 'good');
  syncWarHud(true);
}


/* ============================================================
   عالم حيّ: تنانين، رعاة وقطعان، قرى وناس، وشخصيات بأسماء
   ============================================================ */

const LIFE = { herds:[], villages:[], dragons:[], people:[] };

function freeSpotNear(tx, ty, r){
  for (let k=0; k<26; k++){
    const a = k*2.4, rr = r*(0.4 + (k%5)*0.3);
    const x = (tx + Math.cos(a)*rr)*TILE + 20;
    const y = (ty + Math.sin(a)*rr)*TILE + 20;
    const t = tileAt(Math.floor(x/TILE), Math.floor(y/TILE));
    if (t === T.SAND || t === T.PATH || t === T.ASH || t === T.PLAZA) return {x,y};
  }
  return {x: tx*TILE+20, y: ty*TILE+20};
}

function mkSheep(x, y){
  return {x, y, face: rnd(0,Math.PI*2), step: rnd(0,6), t: rnd(0,3), flee:0, dead:false, wob: rnd(0,6)};
}

function buildLifeWorld(){
  LIFE.herds = []; LIFE.villages = []; LIFE.dragons = []; LIFE.people = [];

  // قطعان الرعاة
  const herdSpots = [[0, 76, -13], [0, 89, 12], [1, 57, -15], [2, 41, 11]];
  herdSpots.forEach(([zi, ty, off], hi) => {
    const z = ZONES[zi];
    const tx = clamp(Math.round(pathX(ty) + off), 4, WT-5);
    const spot = freeSpotNear(tx, ty, 3);
    const sheep = [];
    for (let i=0;i<7;i++){
      const a = i/7*Math.PI*2;
      sheep.push(mkSheep(spot.x + Math.cos(a)*rnd(18,58), spot.y + Math.sin(a)*rnd(14,44)));
    }
    LIFE.herds.push({
      x:spot.x, y:spot.y, z, sheep,
      shepherd:{x:spot.x+26, y:spot.y+18, face:Math.PI, step:0, moving:false},
      name: ['سالم','مَبروك','حَسّان','داوود'][hi % 4] + ' الراعي',
      flee:0
    });
  });

  // قرى صغيرة
  const villageSpots = [[0, 79, 13, 'قرية الرَّمل'], [1, 51, -14, 'قرية النَّخل'], [2, 32, 12, 'قرية الحَجَر']];
  villageSpots.forEach(([zi, ty, off, name]) => {
    const z = ZONES[zi];
    const tx = clamp(Math.round(pathX(ty) + off), 4, WT-5);
    const spot = freeSpotNear(tx, ty, 3);
    const people = [];
    for (let i=0;i<5;i++){
      const a = i/5*Math.PI*2 + 0.6;
      people.push({
        x: spot.x + Math.cos(a)*rnd(24,64), y: spot.y + Math.sin(a)*rnd(18,48),
        hx: spot.x, hy: spot.y, face: rnd(0,6.28), step: rnd(0,6),
        moving:false, robe: i%2 ? '#8a6a44' : '#6d5a3e', flee:0, t: rnd(0,3)
      });
    }
    const huts = [];
    for (let k=0;k<4;k++){
      const a = (k/4)*Math.PI*2 + 0.9;
      const hx = spot.x + Math.cos(a)*rnd(78,104), hy = spot.y + Math.sin(a)*rnd(52,74);
      if (solidAt(hx, hy)) continue;
      huts.push({x:hx, y:hy, s:rnd(0.92,1.14), rot:rnd(-0.06,0.06)});
    }
    LIFE.villages.push({
      x:spot.x, y:spot.y, z, name, people, huts, thanked:false,
      elder:{ x: spot.x - 26, y: spot.y + 26, face: 0, step: 0,
              name: ['الشيخ مبروك','الحاجّة زينب','الشيخ عِوَض'][LIFE.villages.length % 3] }
    });
  });

  // تنانين بتحوم فوق الأرض
  [[2, 30, 'تنّين الممرّ'], [0, 70, 'تنّين الرمل']].forEach(([zi, ty, name], di) => {
    const z = ZONES[zi];
    const cx = pathX(ty)*TILE + 20, cy = ty*TILE + 20;
    LIFE.dragons.push({
      name, z, cx, cy, x:cx + 220, y:cy + 120, ang: di*2.1, r:300 + di*90,
      alt:1, flap:rnd(0,6), hp:280, maxHp:280, state:'soar', st:0,
      fireCd:6 + di*4, hitFlash:0, dead:false, dieT:0, face:0, dead2:false
    });
  });

  // شخصيات في معسكرك
  LIFE.people.push({x: WAR.camp.x + 124, y: WAR.camp.y + 6, face: -0.6, step: 0, moving:false,
                    name:'حدّاد المعسكر', role:'smith', col:'#6b4a2c', accent:'#e0a44b'});
  LIFE.people.push({x: WAR.camp.x - 70, y: WAR.camp.y + 78, face: 0.8, step: 0, moving:false,
                    name:'قائد الحرس', role:'captain', col:'#8a2f1c', accent:'#ffcf6b'});
}

/* ---------- تحديث العالم الحيّ ---------- */
function lifeHostileNear(x, y, r){
  const p = G.player;
  for (let i=0;i<WAR.units.length;i++){
    const u = WAR.units[i];
    if (!u.dead && Math.hypot(u.x-x, u.y-y) < r) return u;
  }
  for (let i=0;i<G.enemies.length;i++){
    const e = G.enemies[i];
    if (!e.dead && Math.hypot(e.x-x, e.y-y) < r) return e;
  }
  return null;
}

function updateLife(dt){
  if (G.state !== 'play' || G.paused) return;
  const p = G.player;

  // قطعان
  LIFE.herds.forEach(h => {
    const danger = lifeHostileNear(h.x, h.y, 210) || (p && !p.dead && Math.hypot(p.x-h.x, p.y-h.y) < 60);
    h.flee = danger ? 1.2 : Math.max(0, h.flee - dt);
    const scared = h.flee > 0;
    h.sheep.forEach(s => {
      if (s.dead) return;
      s.t -= dt;
      if (scared){
        const a = Math.atan2(s.y - (danger ? danger.y : p.y), s.x - (danger ? danger.x : p.x)) + rnd(-0.3,0.3);
        const sp = 74;
        const nx = s.x + Math.cos(a)*sp*dt, ny = s.y + Math.sin(a)*sp*dt;
        if (!solidAt(nx, ny)){ s.x = nx; s.y = ny; }
        s.face = a; s.step += dt*13;
        s.wob += dt*6;
      } else if (s.t <= 0){
        s.t = rnd(1.2, 3.4);
        s.tx = h.x + rnd(-62,62); s.ty = h.y + rnd(-46,46);
      } else if (s.tx != null){
        const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx,dy);
        if (d > 6){
          const sp = 17;
          const nx = s.x + dx/d*sp*dt, ny = s.y + dy/d*sp*dt;
          if (!solidAt(nx, ny)){ s.x = nx; s.y = ny; s.step += dt*6; s.face = Math.atan2(dy,dx); }
        }
      }
      s.wob += dt*1.6;
    });
    // الراعي بيلفّ حوالين القطيع
    const sh = h.shepherd;
    const gx = h.x + Math.cos(G.t*0.22 + h.x*0.001)*70, gy = h.y + Math.sin(G.t*0.19)*48;
    const dx = gx-sh.x, dy = gy-sh.y, d = Math.hypot(dx,dy);
    sh.moving = d > 10;
    if (sh.moving){
      const sp = scared ? 84 : 26;
      const nx = sh.x + dx/d*sp*dt, ny = sh.y + dy/d*sp*dt;
      if (!solidAt(nx,ny)){ sh.x = nx; sh.y = ny; }
      sh.face = Math.atan2(dy,dx); sh.step += dt*(scared?11:5);
    } else sh.step += dt*1.6;
  });

  // قرى
  LIFE.villages.forEach(v => {
    const danger = lifeHostileNear(v.x, v.y, 190);
    v.people.forEach(q => {
      q.t -= dt;
      if (danger){
        const a = Math.atan2(q.y - danger.y, q.x - danger.x) + rnd(-0.2,0.2);
        const nx = q.x + Math.cos(a)*92*dt, ny = q.y + Math.sin(a)*92*dt;
        if (!solidAt(nx,ny)){ q.x = nx; q.y = ny; }
        q.face = a; q.step += dt*12; q.moving = true;
        q.flee = 2;
      } else if (q.flee > 0){
        q.flee -= dt;
        const dx = q.hx-q.x, dy = q.hy-q.y, d = Math.hypot(dx,dy)||1;
        if (d > 8){
          const nx = q.x + dx/d*54*dt, ny = q.y + dy/d*54*dt;
          if (!solidAt(nx,ny)){ q.x = nx; q.y = ny; }
          q.face = Math.atan2(dy,dx); q.step += dt*9; q.moving = true;
        } else q.moving = false;
      } else {
        if (q.t <= 0){ q.t = rnd(2,5); q.tx = v.x + rnd(-58,58); q.ty = v.y + rnd(-44,44); }
        if (q.tx != null){
          const dx = q.tx-q.x, dy = q.ty-q.y, d = Math.hypot(dx,dy);
          if (d > 8){
            const nx = q.x + dx/d*22*dt, ny = q.y + dy/d*22*dt;
            if (!solidAt(nx,ny)){ q.x = nx; q.y = ny; q.face = Math.atan2(dy,dx); q.step += dt*6; q.moving = true; }
          } else { q.moving = false; q.step += dt*1.5; }
        }
      }
    });
    if (danger && !v.alarm){ v.alarm = 3; warLog('الناس في ' + v.name + ' بتهرب من القتال', 'info'); }
    if (v.alarm > 0) v.alarm -= dt;
  });

  // تنانين
  LIFE.dragons.forEach(d => {
    if (d.dead){ d.dieT += dt; return; }
    if (d.hitFlash > 0) d.hitFlash -= dt;
    d.flap += dt*(d.state === 'dive' ? 9 : 3.4);
    const pd = p && !p.dead ? Math.hypot(p.x-d.x, p.y-d.y) : 9999;
    d.fireCd -= dt;
    if (d.state === 'soar'){
      d.ang += dt*0.34;
      const tx = d.cx + Math.cos(d.ang)*d.r, ty = d.cy + Math.sin(d.ang)*d.r*0.72;
      d.x = lerp(d.x, tx, 1-Math.pow(0.02, dt));
      d.y = lerp(d.y, ty, 1-Math.pow(0.02, dt));
      d.face = Math.atan2(ty-d.y, tx-d.x) || 0;
      d.alt = lerp(d.alt, 1, dt*1.5);
      if (pd < 620 && d.fireCd <= 0){ d.state = 'dive'; d.st = 0; SFX.roar(); }
    } else if (d.state === 'dive'){
      d.st += dt;
      const a = Math.atan2(p.y-d.y, p.x-d.x);
      d.face = a;
      d.x += Math.cos(a)*230*dt; d.y += Math.sin(a)*230*dt;
      d.alt = lerp(d.alt, 0.12, dt*3);
      if (d.st > 0.9){ d.state = 'breathe'; d.st = 0; }
    } else if (d.state === 'breathe'){
      d.st += dt;
      d.alt = lerp(d.alt, 0.1, dt*4);
      if (Math.random() < 0.7){
        const a = d.face + rnd(-0.28, 0.28);
        G.parts.push({x:d.x+Math.cos(a)*30, y:d.y-8+Math.sin(a)*30,
                      vx:Math.cos(a)*rnd(160,300), vy:Math.sin(a)*rnd(160,300),
                      life:0.5, max:0.5, r:rnd(3,8), col: Math.random()<0.5?'rgba(255,170,60,0.85)':'rgba(226,80,30,0.8)', g:-30});
      }
      if (pd < 190 && Math.abs(angDiff(Math.atan2(p.y-d.y, p.x-d.x), d.face)) < 0.9) hurtPlayer(15, d.x, d.y);
      if (d.st > 1.5){ d.state = 'climb'; d.st = 0; d.fireCd = rnd(6,9); }
    } else if (d.state === 'climb'){
      d.st += dt;
      d.alt = lerp(d.alt, 1, dt*2.2);
      d.y -= 40*dt;
      if (d.st > 1.6) d.state = 'soar';
    }
    d.x = clamp(d.x, 3*TILE, WORLD_W-3*TILE);
    d.y = clamp(d.y, 3*TILE, WORLD_H-3*TILE);
  });
}

function hurtDragon(d, dmg, fx, fy){
  if (d.dead || d.alt > 0.75) return false;
  d.hp -= dmg;
  d.hitFlash = 0.16;
  spark(d.x, d.y - d.alt*34 - 10, 10, '#ffb35c', 200, 0.5);
  if (d.hp <= 0){
    d.hp = 0; d.dead = true; d.dieT = 0;
    G.coins += 40;
    G.shake = 24; G.flash = 0.3; G.slowmo = 0.6;
    spark(d.x, d.y - 20, 50, '#ff9a4a', 320, 1.1);
    ring(d.x, d.y, 340, 'rgba(255,190,120,0.9)');
    warLog('قتلت ' + d.name + ' — ٤٠ ◈', 'good', true);
    SFX.roar();
  } else {
    d.state = 'climb'; d.st = 0; d.fireCd = Math.max(d.fireCd, 3);
  }
  return true;
}

/* ---------- رسم ---------- */
function drawSheep(s){
  const x = s.x, y = s.y;
  const bob = Math.sin(s.wob)*0.7;
  ctx.save();
  ctx.fillStyle = 'rgba(24,12,4,0.26)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 1, 9, 3.4, 0, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x-4, y-3); ctx.lineTo(x-4, y); ctx.moveTo(x+3, y-3); ctx.lineTo(x+3, y);
  ctx.stroke();
  ctx.fillStyle = '#efe6d2';
  ctx.beginPath(); ctx.ellipse(x, y-7+bob, 8, 5.6, 0, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#d9cdb4';
  ctx.beginPath(); ctx.ellipse(x-2, y-9+bob, 4.4, 3, -0.3, 0, Math.PI*2); ctx.fill();
  const hx = x + Math.cos(s.face)*7, hy = y - 8 + Math.sin(s.face)*2.4 + bob;
  ctx.fillStyle = '#4a3a2a';
  ctx.beginPath(); ctx.ellipse(hx, hy, 3.2, 2.6, s.face, 0, Math.PI*2); ctx.fill();
  ctx.restore();
}

function drawDragonSky(d){
  const alt = d.alt;
  const bx = d.x, by = d.y - alt*40;
  const s = 1.15 + alt*0.45;
  ctx.save();
  // ظل على الأرض — بيقول إنه طاير فوقها
  const sh = 1 - alt*0.35;
  ctx.fillStyle = 'rgba(18,9,3,' + (0.10 + sh*0.26).toFixed(2) + ')';
  ctx.beginPath();
  ctx.ellipse(d.x + SHAD.x*16*sh, d.y + 4, 62*s*sh, 18*s*sh, 0.1, 0, Math.PI*2);
  ctx.fill();
  if (d.dead){
    ctx.globalAlpha = Math.max(0, 1 - d.dieT/3);
    ctx.translate(bx, by); ctx.rotate(d.face + d.dieT*0.9);
    ctx.fillStyle = '#2a1a12';
    ctx.beginPath(); ctx.ellipse(0, 0, 34*s, 10*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore(); return;
  }
  ctx.translate(bx, by);
  ctx.rotate(d.face);
  ctx.scale(s, s);
  const flap = Math.sin(d.flap);
  const ink = d.hitFlash > 0 ? '#ffffff' : '#150d09';
  const skin = d.hitFlash > 0 ? '#fff8ea' : '#3b2216';
  const skin2 = d.hitFlash > 0 ? '#ffffff' : '#5a3322';
  const memb = d.hitFlash > 0 ? '#ffffff' : 'rgba(122,66,42,0.95)';
  const memb2 = d.hitFlash > 0 ? '#ffffff' : 'rgba(84,44,28,0.95)';
  const rim = d.hitFlash > 0 ? '#ffffff' : '#ffbe74';

  // الأجنحة: غشاء بين صوابع واضحة
  [-1, 1].forEach(side => {
    const spread = 52 + flap*side*9;
    const tipX = -6 - flap*3;
    ctx.save();
    ctx.translate(6, side*4);
    ctx.beginPath();
    ctx.moveTo(2, side*2);
    ctx.quadraticCurveTo(10, side*spread*0.52, tipX, side*spread);
    ctx.lineTo(-14, side*spread*0.66);
    ctx.quadraticCurveTo(-9, side*spread*0.56, -12, side*spread*0.44);
    ctx.lineTo(-20, side*spread*0.30);
    ctx.quadraticCurveTo(-14, side*spread*0.20, -18, side*spread*0.10);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? memb2 : memb;
    ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.7; ctx.stroke();
    // صوابع الغشاء
    ctx.strokeStyle = 'rgba(255,196,140,0.42)'; ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(2, side*2); ctx.lineTo(tipX, side*spread);
    ctx.moveTo(2, side*2); ctx.lineTo(-14, side*spread*0.66);
    ctx.moveTo(2, side*2); ctx.lineTo(-20, side*spread*0.30);
    ctx.stroke();
    // حرف الجناح مولّع
    ctx.strokeStyle = rim; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(2, side*2); ctx.quadraticCurveTo(10, side*spread*0.52, tipX, side*spread); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  });

  // الجسم — أطول من إنه عالي
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(-8, 0, 22, 8, 0, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.9; ctx.stroke();
  // قشور على الضهر
  ctx.fillStyle = skin2;
  ctx.beginPath(); ctx.ellipse(-8, 0, 13, 4.6, 0, 0, Math.PI*2); ctx.fill();

  // الذيل الطويل
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-26, -5.4);
  ctx.quadraticCurveTo(-44, -4, -60, 2.5);
  ctx.quadraticCurveTo(-44, 4.2, -26, 5.4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.7; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-58, 2.5); ctx.lineTo(-70, -2); ctx.lineTo(-63, 7.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // رجلين بمخالب
  ctx.strokeStyle = skin; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -7); ctx.lineTo(-7, -15);
  ctx.moveTo(-2, 7); ctx.lineTo(-7, 15);
  ctx.stroke();
  ctx.strokeStyle = '#e8d8b0'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-7,-15); ctx.lineTo(-11,-17); ctx.moveTo(-7,-15); ctx.lineTo(-9,-19);
  ctx.moveTo(-7,15); ctx.lineTo(-11,17); ctx.moveTo(-7,15); ctx.lineTo(-9,19);
  ctx.stroke();

  // الرقبة الطويلة والراس
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(6, -7);
  ctx.quadraticCurveTo(20, -10, 29, -6);
  ctx.lineTo(33, -4.5);
  ctx.lineTo(33, 4.5);
  ctx.lineTo(29, 6);
  ctx.quadraticCurveTo(20, 10, 6, 7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  // الخطم والفك
  ctx.beginPath();
  ctx.moveTo(31, -5.4);
  ctx.lineTo(48, -2.2);
  ctx.lineTo(50, 0);
  ctx.lineTo(48, 2.2);
  ctx.lineTo(31, 5.4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,10,4,0.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(34, 1.4); ctx.lineTo(47, 1.6); ctx.stroke();
  // قرون لورا
  ctx.strokeStyle = '#e8d8b0'; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(31, -5); ctx.quadraticCurveTo(26, -15, 14, -18);
  ctx.moveTo(31, 5); ctx.quadraticCurveTo(26, 15, 14, 18);
  ctx.stroke();
  // عين
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath(); ctx.arc(34, -3.2, 2.3, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(34, 3.2, 2.3, 0, Math.PI*2); ctx.fill();
  // لمعة على الضهر
  ctx.strokeStyle = rim; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-20, -6.5); ctx.quadraticCurveTo(-4, -9.5, 10, -5.5); ctx.stroke();
  ctx.globalAlpha = 1;

  if (d.state === 'breathe'){
    const g = ctx.createRadialGradient(48, 0, 1, 48, 0, 26);
    g.addColorStop(0, 'rgba(255,244,190,0.95)');
    g.addColorStop(0.45, 'rgba(255,150,60,0.6)');
    g.addColorStop(1, 'rgba(226,80,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(48, 0, 26, 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();

  if (d.hp < d.maxHp){
    const w = 62*s;
    ctx.fillStyle = 'rgba(10,6,4,0.6)';
    ctx.fillRect(bx - w/2, by - 40*s, w, 3.6);
    ctx.fillStyle = '#e07a4a';
    ctx.fillRect(bx - w/2, by - 40*s, w*(d.hp/d.maxHp), 3.6);
  }
}

function drawHut(t){
  const s = t.s, x = t.x, y = t.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t.rot);
  ctx.fillStyle = 'rgba(24,12,4,0.28)';
  ctx.beginPath(); ctx.ellipse(SHAD.x*10, 2, 34*s, 10*s, 0.12, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#a8865c';
  ctx.beginPath();
  ctx.moveTo(-26*s, 0); ctx.lineTo(-26*s, -26*s);
  ctx.lineTo(22*s, -30*s); ctx.lineTo(22*s, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(60,36,18,0.30)';
  ctx.beginPath();
  ctx.moveTo(6*s, 0); ctx.lineTo(6*s, -28.5*s); ctx.lineTo(22*s, -30*s); ctx.lineTo(22*s, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4a2a';
  ctx.beginPath();
  ctx.moveTo(-31*s, -26*s); ctx.lineTo(-2*s, -44*s); ctx.lineTo(27*s, -32*s); ctx.lineTo(-2*s, -30*s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,150,0.16)';
  ctx.beginPath();
  ctx.moveTo(-31*s, -26*s); ctx.lineTo(-2*s, -44*s); ctx.lineTo(2*s, -42*s); ctx.lineTo(-26*s, -25*s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a1608';
  ctx.beginPath();
  ctx.moveTo(-12*s, 0); ctx.lineTo(-12*s, -16*s);
  ctx.quadraticCurveTo(-6*s, -21*s, 0, -16*s);
  ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241608';
  ctx.fillRect(9*s, -22*s, 8*s, 7*s);
  ctx.strokeStyle = '#e8d8b0'; ctx.lineWidth = 1;
  ctx.strokeRect(9*s, -22*s, 8*s, 7*s);
  ctx.restore();
}

function drawNamedPerson(o, opt){
  drawFighter(o.x, o.y, opt);
  if (opt.label){
    ctx.save();
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,6,4,0.62)';
    const w = ctx.measureText(opt.label).width + 10;
    ctx.fillRect(o.x - w/2, o.y - 42, w, 13);
    ctx.fillStyle = '#f0dcb4';
    ctx.fillText(opt.label, o.x, o.y - 32);
    ctx.restore();
  }
}

function pushLifeDraw(list, inView, wide){
  const p = G.player;
  LIFE.herds.forEach(h => {
    if (!inView(h.x, h.y, 160)) return;
    h.sheep.forEach(s => list.push({y:s.y, f:()=>drawSheep(s)}));
    list.push({y:h.shepherd.y, f:()=>drawNamedPerson(h.shepherd, {
      face:h.shepherd.face, step:h.shepherd.step, moving:h.shepherd.moving,
      colour:'#7a5a3a', accent:'#c9a06a', ink:'#1a1208', weapon:'spear', size:1.02,
      helm:'hood', label: (p && Math.hypot(p.x-h.x,p.y-h.y) < 430) ? h.name : null
    })});
  });
  LIFE.villages.forEach(v => {
    if (!inView(v.x, v.y, 200)) return;
    (v.huts || []).forEach(t => { if (inView(t.x, t.y, 120)) list.push({y:t.y, f:()=>drawHut(t)}); });
    v.people.forEach(q => list.push({y:q.y, f:()=>drawFighter(q.x, q.y, {
      face:q.face, step:q.step, moving:q.moving, colour:q.robe, accent:'#b9a077',
      ink:'#1a1208', weapon:'spear', size:1.0, helm:'hood'
    })}));
    list.push({y:v.elder.y, f:()=>drawNamedPerson(v.elder, {
      face:v.elder.face, step:G.t*1.4, colour:'#5f4a30', accent:'#c9a06a', ink:'#1a1208',
      weapon:'spear', size:1.0, helm:'hood',
      label: (p && Math.hypot(p.x-v.x,p.y-v.y) < 420) ? v.elder.name : null
    })});
  });
  LIFE.people.forEach(o => {
    if (!inView(o.x, o.y)) return;
    list.push({y:o.y, f:()=>drawNamedPerson(o, {
      face:o.face, step:G.t*1.5, colour:o.col, accent:o.accent, ink:'#1a1208',
      weapon: o.role === 'smith' ? 'axe' : 'sword', size:1.05, helm:'point',
      label: (p && Math.hypot(p.x-o.x,p.y-o.y) < 300) ? o.name : null
    })});
  });
  LIFE.dragons.forEach(d => {
    if (!inView(d.x, d.y, 220)) return;
    list.push({y:d.y + 40, f:()=>drawDragonSky(d)});
  });
}

/* ============================ الواجهة ============================ */
const hudCache = {hp:-1, kills:'', zone:'', prog:-1, ready:null, cd:-1, comboOn:false, bossOn:false};
let hudAcc = 0;
function syncHud(force){
  const p = G.player;
  if (!p) return;
  hudAcc += 1;
  if (!force && hudAcc % 6) return;   // ~10 تحديث/ثانية بدل 60
  const hpPct = Math.round(Math.max(0,p.hp/p.maxHp)*100);
  if (hpPct !== hudCache.hp){
    hudCache.hp = hpPct;
    document.getElementById('hpFill').style.width = hpPct+'%';
    document.getElementById('hpNum').textContent = Math.max(0, Math.round(p.hp));
  }
  const co = document.getElementById('coins');
  if (co && G.coins !== hudCache.coins){ hudCache.coins = G.coins; co.textContent = G.coins; }
  const sc = document.getElementById('shopCoins');
  if (sc && sc.textContent !== String(G.coins)) sc.textContent = G.coins;
  const killed = G.kills;
  const ks = killed + ' من ' + G.total + ' سقطوا';
  if (ks !== hudCache.kills){ hudCache.kills = ks; document.getElementById('kills').textContent = ks; }
  if (G.zone && G.zone.name !== hudCache.zone){
    hudCache.zone = G.zone.name;
    document.getElementById('zone').textContent = G.zone.name;
  }
  const prog = Math.round(clamp(1 - p.y/WORLD_H,0,1)*100);
  if (prog !== hudCache.prog){ hudCache.prog = prog; document.getElementById('progFill').style.height = prog+'%'; }
  const cb = document.getElementById('combo');
  if (cb){
    const on = G.combo > 1;
    if (on !== hudCache.comboOn){ hudCache.comboOn = on; cb.classList.toggle('on', on); }
    if (on && cb.textContent !== '×'+G.combo) cb.textContent = '×'+G.combo;
  }
  const bb = document.getElementById('bossbar');
  if (bb){
    const on = !!(G.arena && G.dragon && !G.dragon.dead);
    if (on !== hudCache.bossOn){ hudCache.bossOn = on; bb.classList.toggle('on', on); }
    if (on) document.getElementById('bossfill').style.width = Math.max(0, G.dragon.hp/G.dragon.maxHp*100)+'%';
  }
  syncWarHud(false);
  const ready = G.fire >= 1;
  if (ready !== hudCache.ready){
    hudCache.ready = ready;
    const fb = document.getElementById('fire');
    fb.classList.toggle('ready', ready);
    fb.classList.toggle('cooling', !ready);
  }
  const ring = document.getElementById('fireRing');
  if (ring){
    const C = 2*Math.PI*27;
    ring.style.strokeDasharray = C.toFixed(1);
    ring.style.strokeDashoffset = (C*(1-clamp(G.fire,0,1))).toFixed(1);
  }
  if (!ready){
    const cd = Math.ceil((1-G.fire)*6);
    if (cd !== hudCache.cd){ hudCache.cd = cd; document.getElementById('fireCd').textContent = cd; }
  }
}

/* ============================ التحكم ============================ */
const input = {x:0, y:0};
const keys = {};
let stickId = null;
const stickOrigin = {x:0,y:0};

function setupInput(){
  const zone = document.getElementById('stickZone');
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');

  const setStick = (dx,dy) => {
    const r = 44, m = Math.hypot(dx,dy), k = m > r ? r/m : 1;
    const kx = dx*k, ky = dy*k;
    knob.style.transform = 'translate('+kx+'px,'+ky+'px)';
    input.x = kx/r; input.y = ky/r;
  };
  const start = (e) => {
    const t = e.changedTouches ? e.changedTouches[0] : e;
    stickId = t.identifier != null ? t.identifier : 'mouse';
    stickOrigin.x = t.clientX; stickOrigin.y = t.clientY;
    stick.style.left = (t.clientX - 52)+'px';
    stick.style.top = (t.clientY - 52)+'px';
    stick.style.opacity = 1;
    setStick(0,0);
  };
  const move = (e) => {
    if (stickId === null) return;
    const list = e.changedTouches ? Array.from(e.changedTouches) : [e];
    const t = list.find(x => (x.identifier != null ? x.identifier : 'mouse') === stickId) || list[0];
    setStick(t.clientX - stickOrigin.x, t.clientY - stickOrigin.y);
  };
  const end = () => {
    stickId = null; input.x = 0; input.y = 0;
    stick.style.opacity = 0;
    knob.style.transform = 'translate(0,0)';
  };
  zone.addEventListener('touchstart', e => { e.preventDefault(); start(e); }, {passive:false});
  zone.addEventListener('touchmove', e => { e.preventDefault(); move(e); }, {passive:false});
  zone.addEventListener('touchend', e => { e.preventDefault(); end(); }, {passive:false});
  zone.addEventListener('touchcancel', end);
  zone.addEventListener('mousedown', e => { e.preventDefault(); start(e); });
  window.addEventListener('mousemove', e => { if (stickId==='mouse') move(e); });
  window.addEventListener('mouseup', () => { if (stickId==='mouse') end(); });

  const atk = document.getElementById('atk');
  const fireBtn = document.getElementById('fire');
  const doAttack = (e) => { e.preventDefault(); attack(); };
  atk.addEventListener('touchstart', doAttack, {passive:false});
  atk.addEventListener('mousedown', doAttack);
  const spearBtn = document.getElementById('spear');
  const doSpear = (e) => { e.preventDefault(); throwSpear(); };
  if (spearBtn){ spearBtn.addEventListener('touchstart', doSpear, {passive:false}); spearBtn.addEventListener('mousedown', doSpear); }
  const doFire = (e) => { e.preventDefault(); dragonFire(); };
  fireBtn.addEventListener('touchstart', doFire, {passive:false});
  fireBtn.addEventListener('mousedown', doFire);

  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' || e.key.toLowerCase() === 'j'){ e.preventDefault(); attack(); }
    if (e.key.toLowerCase() === 'k'){ e.preventDefault(); dragonFire(); }
    if (e.key.toLowerCase() === 'l'){ e.preventDefault(); throwSpear(); }
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('resize', resize);
}

function readKeys(){
  if (stickId !== null) return;
  let x = 0, y = 0;
  if (keys['arrowleft'] || keys['a']) x -= 1;
  if (keys['arrowright'] || keys['d']) x += 1;
  if (keys['arrowup'] || keys['w']) y -= 1;
  if (keys['arrowdown'] || keys['s']) y += 1;
  if (x || y){ const m = Math.hypot(x,y); input.x = x/m; input.y = y/m; }
  else { input.x = 0; input.y = 0; }
}

function attack(){
  const p = G.player;
  if (!p || G.state !== 'play' || p.dead || p.state === 'attack' || p.atkCd > 0) return;
  p.state = 'attack'; p.st = 0; p.hitDone = false; p.atkCd = 0.33;
  if (navigator.vibrate) { try { navigator.vibrate(8); } catch(e){} }
  p.vx += Math.cos(p.face)*95; p.vy += Math.sin(p.face)*95;
  G.punch = 0.6;
  SFX.swing();
}

let spearCd = 0;
function throwSpear(){
  const p = G.player;
  if (!p || G.state !== 'play' || p.dead || spearCd > 0) return;
  spearCd = 3;
  const a = p.face;
  G.proj.push({x:p.x+Math.cos(a)*20, y:p.y+Math.sin(a)*20-10, vx:Math.cos(a)*640, vy:Math.sin(a)*640,
               dmg:34, life:1.15, from:'p', col:'#ffe1a0'});
  if (typeof SFX !== 'undefined' && SFX.ui) SFX.ui();
  floatText(p.x + Math.cos(a)*26, p.y + Math.sin(a)*26 - 24, 'رمح', '#ffe1a0');
}

function dragonFire(){
  const p = G.player;
  if (!p || G.state !== 'play' || p.dead || G.fire < 1) return;
  G.fire = 0;
  G.shake = 16; G.flash = 0.3;
  spark(p.x + Math.cos(p.face)*60, p.y + Math.sin(p.face)*60, 40, '#ffb04a', 340, 0.9);
  for (let i=0;i<26;i++){
    const a = p.face + rnd(-0.9,0.9), r = rnd(30,150);
    G.parts.push({x:p.x+Math.cos(a)*r, y:p.y+Math.sin(a)*r, vx:Math.cos(a)*60, vy:Math.sin(a)*60-40, life:0.8, max:0.8, r:rnd(4,11), col: i%2?'rgba(255,170,60,0.8)':'rgba(226,80,30,0.75)', g:-40});
  }
  G.enemies.forEach(e => {
    if (e.dead) return;
    const d = Math.hypot(e.x-p.x, e.y-p.y);
    if (d > 165 + e.r) return;
    if (Math.abs(angDiff(Math.atan2(e.y-p.y, e.x-p.x), p.face)) > 1.2) return;
    damageEnemy(e, 55, p.x, p.y, true);
  });
  WAR.units.forEach(u => {
    if (u.dead) return;
    const d = Math.hypot(u.x-p.x, u.y-p.y);
    if (d > 165 + u.r) return;
    if (Math.abs(angDiff(Math.atan2(u.y-p.y, u.x-p.x), p.face)) > 1.2) return;
    hurtUnit(u, 55, p.x, p.y);
  });
  LIFE.dragons.forEach(d => {
    if (d.dead) return;
    const by = d.y - d.alt*34;
    if (Math.hypot(d.x-p.x, by-p.y) > 200) return;
    if (Math.abs(angDiff(Math.atan2(by-p.y, d.x-p.x), p.face)) > 1.2) return;
    hurtDragon(d, 90, p.x, p.y);
  });
  SFX.fire();
  toast('نار التنين');
}

/* ============================ الحفظ ============================ */
const SAVE_KEY = 'zill.save.v1';
function saveRun(){
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: G.coins|0, upg: G.upg, cp: G.cp|0, kills: G.kills|0, t: Math.round(G.t||0),
      sy: (G.shrineTy == null ? -1 : G.shrineTy|0)
    }));
  } catch(e){}
}
function loadSave(){
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s.cp === 'number') return s;
  } catch(e){}
  return null;
}
function clearSave(){ try { localStorage.removeItem(SAVE_KEY); } catch(e){} }

function applyUpgrades(){
  const p = G.player;
  p.maxHp = 120 + (G.upg.hp||0)*25;
  p.hp = p.maxHp;
  p.spd = 172 * (1 + (G.upg.spd||0)*0.07);
}

function placeAtRegion(cp){
  const z = ZONES[cp];
  if (!z) return;
  const ty = Math.min(HT-7, z.y1 - 3);
  G.player.x = pathX(ty)*TILE+20; G.player.y = ty*TILE;
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  G.zone = null;
  // نبعد الجند اللي واقفين على نقطة الرجوع
  G.enemies.forEach(e => {
    if (e.dead) return;
    const dx = e.x-G.player.x, dy = e.y-G.player.y, d = Math.hypot(dx,dy)||1;
    if (d >= 130) return;
    const nx = G.player.x + dx/d*175, ny = G.player.y + dy/d*175;
    if (solidAt(nx,ny)) return;
    e.x = nx; e.y = ny; e.home.x = nx; e.home.y = ny; e.aggro = 0;
  });
  G.player.invuln = 2.5;
}

/* ============================ الحالة ============================ */
function startGame(){
  arenaMode = false;              // كان بيفضل شغال بعد موتة في قاع التنين
  G.arena = false; G.arenaReady = false; G.dragon = null; G.cp = 0;
  genWorld();
  G.player = makePlayer();
  resetWar();
  spawnEnemies();
  G.paused = false;
  G.state = 'play'; G.fire = 0; G.kills = 0; G.zone = null;
  G.coins = 0; G.pickups = []; G.upg = {atk:0, hp:0, spd:0}; shopShown = false; G.shrineTy = null; G.shrineZone = null;
  document.getElementById('shop').classList.remove('on');
  G.parts = []; G.texts = []; G.proj = []; G.shake = 0; G.flash = 0; G.t = 0;
  clearSave();
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  document.getElementById('title').classList.add('hidden');
  document.getElementById('dead').classList.add('hidden');
  document.getElementById('win').classList.add('hidden');
  ['hud','btns','stickZone','snd'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  });
  syncHud(true);
}

function placeAtShrine(ty){
  const t = Math.max(4, Math.min(HT-6, ty|0));
  G.player.x = pathX(t)*TILE+20; G.player.y = t*TILE+20;
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  G.zone = null;
  G.enemies.forEach(e => {
    if (e.dead) return;
    const dx = e.x-G.player.x, dy = e.y-G.player.y, d = Math.hypot(dx,dy)||1;
    if (d >= 150) return;
    const nx = G.player.x + dx/d*200, ny = G.player.y + dy/d*200;
    if (solidAt(nx,ny)) return;
    e.x = nx; e.y = ny; e.home.x = nx; e.home.y = ny; e.aggro = 0;
  });
  G.player.invuln = 2.5;
}

function retryRun(){
  const coins = G.coins, upg = Object.assign({}, G.upg), cp = G.cp || 0;
  const sy = (G.shrineTy == null ? -1 : G.shrineTy|0);
  startGame();
  G.coins = coins; G.upg = upg;
  applyUpgrades();
  if (sy >= 0){
    G.shrineTy = sy;
    placeAtShrine(sy);
    syncHud(true);
    floatText(G.player.x, G.player.y-40, 'من المقام', '#ffd97a');
  } else if (cp > 0){
    placeAtRegion(cp);
    syncHud(true);
    floatText(G.player.x, G.player.y-40, ZONES[cp].name, '#ffd97a');
  }
  saveRun();
}

function resumeRun(){
  const s = loadSave();
  startGame();
  if (!s) return;
  G.coins = s.coins|0;
  G.upg = Object.assign({atk:0,hp:0,spd:0}, s.upg||{});
  G.cp = s.cp|0;
  G.shrineTy = (typeof s.sy === 'number' && s.sy >= 0) ? s.sy : null;
  applyUpgrades();
  if (G.shrineTy != null){
    placeAtShrine(G.shrineTy);
    floatText(G.player.x, G.player.y-40, 'من المقام', '#ffd97a');
  } else if (G.cp > 0){
    placeAtRegion(G.cp);
    floatText(G.player.x, G.player.y-40, ZONES[G.cp].name, '#ffd97a');
  }
  syncHud(true);
  saveRun();
}

function die(){
  G.state = 'dead';
  if (WAR.panelOpen) closeWarPanel();
  const killed = G.total - G.enemies.filter(e=>!e.dead).length;
  const back = ZONES[G.cp || 0];
  const where = G.zone ? G.zone.name : 'الطريق';
  document.getElementById('deadTxt').textContent =
    'وصلت إلى ' + where + ' وسقطت. ' + arNum(killed) + ' من جند البيوت سقطوا قبلك.'
    + (G.shrineTy != null ? ' هترجع من المقام اللي وصلته، بدهبك وتطويرك.'
       : (G.cp > 0 ? ' هترجع من أول ' + back.name + ' بدهبك وتطويرك.' : ' الطريق لسه طويل، والبيوت مش هتستنى.'));
  document.getElementById('dead').classList.remove('hidden');
  saveRun();
}

function win(){
  G.state = 'win';
  clearSave();
  SFX.win();
  setTimeout(() => {
    document.getElementById('winTxt').textContent = G.arena
      ? 'قتلت التِّنِّين في ' + arNum(Math.max(1, Math.round(G.t/60))) + ' دقيقة، والقاع بقى ليك.'
      : 'وقعت ' + arNum(G.kills) + ' من جند البيوت، وحامي العرش وقع بعد ' + arNum(Math.max(1, Math.round(G.t/60))) + ' دقيقة.';
    document.getElementById('win').classList.remove('hidden');
  }, 900);
}

let last = 0, fAvg = 16, fSlow = 0;
function loop(ts){
  const raw = ts - last;
  const dt = Math.min(0.05, raw/1000 || 0.016);
  last = ts;
  readKeys();
  if (spearCd > 0){
    spearCd = Math.max(0, spearCd - dt);
    const el = document.getElementById('spearCd');
    if (el){
      const v = spearCd > 0 ? arNum(Math.ceil(spearCd)) : '';
      if (el.textContent !== v) el.textContent = v;
      const b = document.getElementById('spear');
      if (b) b.classList.toggle('cooling', spearCd > 0);
    }
  }
  update(dt);
  updateWar(dt);
  updateLife(dt);
  render();
  // لو اللعب بقى تقيل على الجهاز، نقلل دقة الرسم بدل ما الحركة تتلخبط
  if (G.state === 'play' && raw > 0 && raw < 200){
    fAvg = fAvg*0.9 + raw*0.1;
    if (fAvg > 27){
      if (++fSlow > 80){
        const next = dprCap > 1.5 ? 1.5 : 1;
        if (next < dprCap){ dprCap = next; resize(); }
        fSlow = 0; fAvg = 16;
      }
    } else fSlow = 0;
  }
  requestAnimationFrame(loop);
}

function init(){
  resize();
  setupInput();
  genWorld();
  G.player = makePlayer();
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  render();
  document.getElementById('startBtn').addEventListener('click', startGame);
  document.getElementById('retryBtn').addEventListener('click', retryRun);
  document.getElementById('freshBtn').addEventListener('click', startGame);
  const rb = document.getElementById('resumeBtn');
  if (rb){
    const sv = loadSave();
    if (sv && (sv.cp > 0 || sv.coins > 0)){
      const where = document.getElementById('resumeWhere');
      if (where) where.textContent = ZONES[sv.cp||0].name;
      rb.classList.remove('hidden');
      rb.addEventListener('click', resumeRun);
    }
  }
  document.getElementById('againBtn').addEventListener('click', startGame);
  document.getElementById('boardBtn').addEventListener('click', () => { location.href = 'board.html'; });
  ['atk','hp','spd'].forEach(id => {
    const b = document.getElementById('buy-'+id);
    if (!b) return;
    const go = ev => { ev.preventDefault(); ev.stopPropagation(); buyUpgrade(id); };
    b.addEventListener('touchstart', go, {passive:false});
    b.addEventListener('click', go);
  });
  const wp = document.getElementById('warPanel');
  if (wp){
    wp.addEventListener('click', ev => {
      const up = ev.target.closest('[data-up]');
      if (up){ fortify(up.dataset.up); return; }
      if (ev.target.closest('[data-fix]')){ repairCamp(); return; }
      const tr = ev.target.closest('[data-truce]');
      if (tr){ makeTruce(houseOf(tr.dataset.truce)); return; }
      const al = ev.target.closest('[data-ally]');
      if (al){ makeAlliance(houseOf(al.dataset.ally)); return; }
    });
    const wc = document.getElementById('warClose');
    if (wc) wc.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); closeWarPanel(); });
  }
  const campBtn = document.getElementById('campBtn');
  if (campBtn) campBtn.addEventListener('click', ev => {
    ev.preventDefault(); ev.stopPropagation();
    if (WAR.panelOpen) closeWarPanel(); else openWarPanel();
  });

  const sndBtn = document.getElementById('snd');
  if (sndBtn){
    sndBtn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const on = SFX.toggle();
      sndBtn.classList.toggle('off', !on);
      sndBtn.textContent = on ? '♪' : '×';
      if (on) SFX.ui();
    });
  }
  document.getElementById('startBtn').addEventListener('click', () => SFX.init());
  ['hud','btns','stickZone','snd'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  requestAnimationFrame(loop);
}

window.__zl = { G, WAR, LIFE, startGame, attack, dragonFire, FOES, ZONES, tileAt, TILE, pathX, openWarPanel, closeWarPanel, fortify, makeTruce, makeAlliance, spawnWarband, spawnAlly };

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
