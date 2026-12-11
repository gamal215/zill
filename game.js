/* ظِلّ التِّنِّين — الرحلة إلى حَجَر الشمس
   لعبة أكشن ومغامرة، كل الرسم بالكود. © جمال أيمن */
(() => {
'use strict';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;

const TILE = 40;
const WT = 62, HT = 104;
const WORLD_W = WT*TILE, WORLD_H = HT*TILE;
const T = {SAND:0, PATH:1, ROCK:2, WATER:3, ASH:4, PLAZA:5, WALL:6};

const ZONES = [
  {id:'desert', name:'الصحراء الحمراء', house:'بيت السَّراب', y0:70, y1:104,
   ground:['#a0743d','#9c7039','#986c37'], path:['#c99e62','#c09659'], water:['#1d4a54','#2c6d74'],
   accent:'#3b4f86', accent2:'#9aaad2', dark:'#6d4b28', helm:'point', emblem:'eye'},
  {id:'oasis',  name:'واحة النَّخل',    house:'بيت النَّخل',  y0:46, y1:70,
   ground:['#6d6a34','#6a6732','#666330'], path:['#ab9154','#a2884c'], water:['#17505a','#2a7d80'],
   accent:'#3f6b4e', accent2:'#8fbf9a', dark:'#4a4a24', helm:'hood', emblem:'palm'},
  {id:'pass',   name:'ممرّ التِّنِّين', house:'بيت الرَّماد', y0:24, y1:46,
   ground:['#54392f','#50362c','#4c332a'], path:['#8c6550','#835e49'], water:['#2a3a3e','#3d5459'],
   accent:'#b24428', accent2:'#e08a5c', dark:'#33211a', helm:'horned', emblem:'flame'},
  {id:'throne', name:'حَجَر الشمس',     house:'بيت المِلح',   y0:0,  y1:24,
   ground:['#7d6d4e','#7a6a4b','#776748'], path:['#b79a6c','#ae9265'], water:['#2b4a52','#3f6f78'],
   accent:'#4a6b7c', accent2:'#93b3c2', dark:'#5b4d38', helm:'crest', emblem:'salt'}
];
const PIT = {id:'pit', name:'قاع التِّنِّين', house:'عرين التِّنِّين', y0:0, y1:HT,
  ground:['#2e1f19','#2a1c16','#261913'], path:['#4e2c22','#47261d'], water:['#8a2f10','#e0641c'],
  accent:'#8a2f1c', accent2:'#ff9a4a', dark:'#1a100c', helm:'horned', emblem:'flame'};
const ARENA = {x0:13, x1:27, y0:64, y1:92, cx:20};
let arenaMode = false;
const zoneAt = ty => arenaMode ? PIT : (ZONES.find(z => ty >= z.y0 && ty < z.y1) || ZONES[0]);

const clamp = (v,a,b) => v<a?a:v>b?b:v;
const lerp = (a,b,t) => a+(b-a)*t;
const dist2 = (a,b) => { const dx=a.x-b.x, dy=a.y-b.y; return dx*dx+dy*dy; };
const angDiff = (a,b) => { let d=(a-b)%(Math.PI*2); if(d>Math.PI)d-=Math.PI*2; if(d<-Math.PI)d+=Math.PI*2; return d; };
// إصلاح: الضرب كان بيطلع فوق 32 بت فالناتج بيتقّص وبيوقف عند 0.5،
// فكل حاجة معتمدة على hash2 (النخل، العشب، الشوك، الشجر الميت، الحجر، الرُكام) كانت مش بتتولّد.
function hash2(x,y){ let n = Math.imul(x,374761393) + Math.imul(y,668265263); n = Math.imul(n ^ (n>>>13), 1274126177); return ((n ^ (n>>>16)) >>> 0) / 4294967295; }
const rnd = (a,b) => a + Math.random()*(b-a);
// شمس واطية جاية من الشمال الغربي (فوق يسار): اتجاه الضوء وظلّه على الأرض
const SUN = {x:-0.62, y:-0.78};
const SHAD = {x:0.78, y:0.62};
// حقل ارتفاع بطيء للكثبان — بيدّي الرمل تضاريس بدل لون مسطح
function duneH(x, y){
  return Math.sin(x*0.0027 + Math.sin(y*0.0018)*2.1) * 0.85
       + Math.sin(y*0.0041 - x*0.0012) * 0.50
       + Math.sin((x + y)*0.0071) * 0.28;
}
function groundShadow(x, y, rx, ry, a){
  const al = a == null ? 0.26 : a;
  ctx.fillStyle = 'rgba(26,13,5,' + (al*0.55).toFixed(3) + ')';
  ctx.beginPath(); ctx.ellipse(x + SHAD.x*rx*1.15, y + 2.4, rx*1.62, ry*1.30, 0.30, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(26,13,5,' + al.toFixed(3) + ')';
  ctx.beginPath(); ctx.ellipse(x + SHAD.x*rx*0.65, y + 1.4, rx*1.24, ry, 0.30, 0, Math.PI*2); ctx.fill();
}

/* ============================ العالم ============================ */
let tiles = new Uint8Array(WT*HT);
let hfBuf = new Float32Array(0);
const tileAt = (tx,ty) => (tx<0||ty<0||tx>=WT||ty>=HT) ? T.WALL : tiles[ty*WT+tx];
const setTile = (tx,ty,v) => { if(tx>=0&&ty>=0&&tx<WT&&ty<HT) tiles[ty*WT+tx]=v; };
const pathX = ty => 31 + Math.sin(ty*0.115)*8 + Math.sin(ty*0.038)*6;

let props = [], braziers = [], banners = [];
const clearings = [];
let roadSegs = [], waterBodies = [];
let camps = [];

const isPath = (x,y) => tileAt(x,y) === T.PATH;
function nearPathTile(tx,ty,r){
  r = r||2;
  for (let y=ty-r; y<=ty+r; y++)
    for (let x=tx-r; x<=tx+r; x++)
      if (isPath(x,y)) return true;
  return false;
}
function carveLine(x0,y0,x1,y1,w){
  const n = Math.max(Math.abs(x1-x0), Math.abs(y1-y0)) * 2 + 1;
  for (let i=0;i<=n;i++){
    const t = i/n, cx = Math.round(lerp(x0,x1,t)), cy = Math.round(lerp(y0,y1,t));
    for (let dy=-w; dy<=w; dy++) for (let dx=-w; dx<=w; dx++){
      if (dx*dx+dy*dy > w*w+0.6) continue;
      if (cx+dx>2 && cx+dx<WT-3) setTile(cx+dx, cy+dy, T.PATH);
    }
  }
}
function carveClearing(cx,cy,r){
  for (let dy=-r; dy<=r; dy++) for (let dx=-r; dx<=r; dx++){
    if (dx*dx+dy*dy > r*r+0.5) continue;
    if (cx+dx>2 && cx+dx<WT-3) setTile(cx+dx, cy+dy, T.PATH);
  }
}

const BRANCHES = [
  {y0:88, x1:13, y1:86, r:4},
  {y0:74, x1:49, y1:77, r:3},
  {y0:62, x1:49, y1:60, r:4},
  {y0:38, x1:12, y1:35, r:4},
  {y0:30, x1:48, y1:32, r:3}
];

function buildRoads(){
  roadSegs = [];
  ZONES.forEach(z => {
    const pts = [];
    for (let ty=Math.min(HT-1,z.y1); ty>=z.y0; ty-=2) pts.push([pathX(ty)*TILE+20, ty*TILE+20]);
    if (pts.length > 1) roadSegs.push({pts, w:2.6*TILE, z});
  });
  BRANCHES.forEach(b => {
    roadSegs.push({pts:[[pathX(b.y0)*TILE+20, b.y0*TILE+20],[b.x1*TILE+20, b.y1*TILE+20]], w:1.5*TILE, z:zoneAt(b.y1)});
    clearings.push({tx:b.x1, ty:b.y1, r:b.r});
  });
}

function c_in(c, z){ return c.ty >= z.y0 && c.ty < z.y1; }

function buildCamp(c, zi){
  const z = ZONES[zi];
  const cx = c.tx*TILE+20, cy = c.ty*TILE+20;
  const R = (c.r||3)*TILE;
  camps.push({x:cx, y:cy, z, r:R});
  props.push({k:'standard', x:cx-4, y:cy-46, s:1.5, z:zi});
  props.push({k:'tent', x:cx-38, y:cy-14, s:1.85, z:zi});
  props.push({k:'tent', x:cx+40, y:cy-2, s:1.5, z:zi});
  for (let a=0;a<11;a++){
    const ang = a/11*Math.PI*2 + 0.3;
    const px = cx + Math.cos(ang)*(R+16), py = cy + Math.sin(ang)*(R+16)*0.85;
    props.push({k:'stake', x:px, y:py, s:rnd(0.85,1.2)});
  }
  braziers.push({x:cx+8, y:cy+26, used:0, smoke:true});
  props.push({k:'tower', x:cx+58, y:cy-34, s:1.15, z:zi});
  props.push({k:'rack',  x:cx-56, y:cy+18, s:1.0, z:zi});
  props.push({k:'crate', x:cx+20, y:cy+40, s:1.0});
  props.push({k:'crate', x:cx+33, y:cy+46, s:0.78});
  props.push({k:'pot',   x:cx-18, y:cy+40, s:1.0});
  props.push({k:'horse', x:cx-66, y:cy+46, s:1.0, z:zi});
  props.push({k:'sitting', x:cx-26, y:cy+52, s:1.0, z:zi});
}

function genArena(){
  tiles = new Uint8Array(WT*HT);
  props = []; braziers = []; banners = []; clearings.length = 0;
  roadSegs = []; waterBodies = []; camps = [];
  for (let ty=0; ty<HT; ty++)
    for (let tx=0; tx<WT; tx++){
      const inChamber = tx>=ARENA.x0 && tx<=ARENA.x1 && ty>=ARENA.y0 && ty<=ARENA.y1;
      setTile(tx,ty, inChamber ? T.ASH : T.ROCK);
    }
  // أرضية القاع: حفر حمم حوالين الساحة
  [[ARENA.x0+3,ARENA.y1-6,2,1],[ARENA.x1-3,ARENA.y1-9,2,1],
   [ARENA.x0+2,ARENA.y0+14,2,1],[ARENA.x1-2,ARENA.y0+10,2,1],
   [ARENA.cx,ARENA.y0+3,3,1]].forEach(([cx,cy,rx,ry]) => {
    for (let y=cy-ry;y<=cy+ry;y++) for (let x=cx-rx;x<=cx+rx;x++){
      const dd = ((x-cx)/rx)**2 + ((y-cy)/ry)**2;
      if (dd < 1) setTile(x,y,T.WATER);
    }
    waterBodies.push({x:cx*TILE+20, y:cy*TILE+20, rx:rx*TILE, ry:ry*TILE, lava:true});
  });
  // صخور متكسّرة حوالين الحيطة
  for (let i=0;i<16;i++){
    const tx = ARENA.x0+1 + Math.floor(hash2(i,21)*(ARENA.x1-ARENA.x0-2));
    const ty = ARENA.y0+2 + Math.floor(hash2(i,33)*(ARENA.y1-ARENA.y0-4));
    if (tileAt(tx,ty) !== T.ASH) continue;
    setTile(tx,ty,T.ROCK);
  }
  // عضم الضحايا
  for (let i=0;i<18;i++){
    const tx = ARENA.x0+1 + Math.floor(hash2(i,7)*(ARENA.x1-ARENA.x0-2));
    const ty = ARENA.y0+2 + Math.floor(hash2(i,13)*(ARENA.y1-ARENA.y0-4));
    if (tileAt(tx,ty) !== T.ASH) continue;
    props.push({k:'bones', x:tx*TILE+20, y:ty*TILE+20, s:rnd(0.9,1.6)});
  }
  // مشاعل على الحيطة
  [[ARENA.x0+1,ARENA.y1-2],[ARENA.x1-1,ARENA.y1-2],[ARENA.x0+1,ARENA.y1-14],
   [ARENA.x1-1,ARENA.y1-14],[ARENA.cx-3,ARENA.y0+2],[ARENA.cx+3,ARENA.y0+2]].forEach(([tx,ty]) => {
    if (tileAt(tx,ty) === T.ASH) braziers.push({x:tx*TILE+20, y:ty*TILE+20, used:0, smoke:true});
  });
  props.push({k:'bones', x:ARENA.cx*TILE+20, y:(ARENA.y0+10)*TILE+20, s:2.6});
}

function startArena(){
  arenaMode = true;
  genArena();
  const p = G.player;
  p.x = ARENA.cx*TILE+20; p.y = (ARENA.y1-2)*TILE;
  p.hp = Math.min(p.maxHp, p.hp + 45); p.invuln = 1.6; p.state = 'idle';
  G.cam.x = p.x; G.cam.y = p.y - 30;
  const dr = mkEnemy('dragon', ARENA.cx*TILE+20, (ARENA.y0+12)*TILE);
  G.enemies = [dr]; G.dragon = dr;
  G.total = 1; G.kills = 0; G.arena = true;
  G.parts = []; G.texts = []; G.proj = []; G.trail = []; G.combo = 0; G.comboT = 0;
  G.zone = PIT; G.shake = 12; G.flash = 0.35;
  SFX.roar();
  toast(PIT.name + '<small>' + PIT.house + '</small>');
  syncHud(true);
}

function genWorld(){
  tiles = new Uint8Array(WT*HT);
  props = []; braziers = []; banners = []; clearings.length = 0; waterBodies = [];
  for (let ty=0; ty<HT; ty++){
    const z = zoneAt(ty);
    const px = pathX(ty);
    for (let tx=0; tx<WT; tx++){
      let t = T.SAND;
      if (z.id === 'pass') t = T.ASH;
      if (z.id === 'throne') t = T.PLAZA;
      if (Math.abs(tx - px) <= 2.2) t = T.PATH;
      if (tx < 2 || tx > WT-3) t = T.ROCK;
      tiles[ty*WT+tx] = t;
    }
  }
  BRANCHES.forEach(b => {
    carveLine(pathX(b.y0), b.y0, b.x1, b.y1, 1);
    carveClearing(b.x1, b.y1, b.r);
  });
  buildRoads();
  const pools = [[18,58,7,4],[44,63,6,3],[26,52,4,3],[50,55,5,3],[16,80,4,3]];
  waterBodies = [];
  pools.forEach(([cx,cy,rx,ry]) => {
    waterBodies.push({x:cx*TILE+20, y:cy*TILE+20, rx:rx*TILE, ry:ry*TILE});
    for (let y=cy-ry; y<=cy+ry; y++)
      for (let x=cx-rx; x<=cx+rx; x++){
        const d = ((x-cx)/rx)**2 + ((y-cy)/ry)**2;
        if (d < 1 && tileAt(x,y) !== T.PATH) setTile(x,y,T.WATER);
      }
  });
  // جدران الوادي في ممرّ التِّنِّين
  for (let ty=24; ty<46; ty++){
    const px = pathX(ty);
    for (const side of [-1, 1]){
      const off = 6.2 + hash2(ty, side>0?7:3)*3.6;
      const tx = Math.round(px + side*off);
      const th = 1 + Math.round(hash2(ty, side>0?11:5)*2.6);
      for (let k=0;k<th;k++){
        const xx = tx + side*k;
        if (xx<3 || xx>WT-4) continue;
        if (nearPathTile(xx,ty,2)) continue;
        setTile(xx,ty,T.ROCK);
      }
    }
  }
  for (let ty=4; ty<HT-4; ty++){
    for (let tx=4; tx<WT-4; tx++){
      const cur = tileAt(tx,ty);
      if (cur !== T.SAND && cur !== T.ASH) continue;
      const h = hash2(tx,ty);
      const near = nearPathTile(tx,ty,2);
      const zid = zoneAt(ty).id;
      // سقف الحجر اتشال: مع إصلاح hash2 بقى بيقفل جيوب مش ممكن الوصولها،
      // فبقى الحجر حصى وزينة بس (props) مش تضاريس صلبة.
      if (near) {
        if (h > 0.93) props.push({k:'pebble', x:tx*TILE+rnd(-10,10), y:ty*TILE+rnd(-10,10), s:rnd(3,6)});
      }
      else if (h > 0.89 && zid==='desert') props.push({k:'rock', hp:2, x:tx*TILE+rnd(-8,8), y:ty*TILE+rnd(-8,8), s:rnd(10,18)});
      else if (h > 0.84 && zid==='oasis') props.push({k:'palm', x:tx*TILE+rnd(-16,16), y:ty*TILE+rnd(-14,14), s:rnd(0.85,1.25)});
      else if (h > 0.90 && zid==='pass') props.push({k:'spike', x:tx*TILE+rnd(-12,12), y:ty*TILE+rnd(-12,12), s:rnd(0.8,1.35)});
      else if (h > 0.96 && zid==='desert') props.push({k:'dead', x:tx*TILE+rnd(-12,12), y:ty*TILE+rnd(-12,12), s:rnd(0.8,1.15)});
      else if (h > 0.95 && zid==='throne') props.push({k:'column', x:tx*TILE, y:ty*TILE, s:rnd(0.9,1.25)});
      else if (h > 0.80 && zid==='oasis') props.push({k:'grass', x:tx*TILE+rnd(-12,12), y:ty*TILE+rnd(-12,12), s:rnd(0.7,1.1)});
      else if (h > 0.90 && zid==='throne') props.push({k:'rubble', x:tx*TILE+rnd(-10,10), y:ty*TILE+rnd(-10,10), s:rnd(4,9)});
    }
  }
  for (let ty=3; ty<26; ty++){
    for (let tx=6; tx<WT-6; tx++){
      if ((ty===3 || ty===25 || tx===6 || tx===WT-7) && Math.abs(tx - pathX(ty)) > 4) setTile(tx,ty,T.WALL);
    }
  }
  props.push({k:'throne', x:31*TILE+20, y:8*TILE+20, s:1.9});
  // أطلال حوش الشمس: أعمدة مكسورة وأجزاء واقعية
  for (let i=0;i<18;i++){
    const ty = 5 + Math.floor(hash2(i,17)*19);
    const tx = 4 + Math.floor(hash2(i,23)*54);
    if (nearPathTile(tx,ty,1)) continue;
    if (tileAt(tx,ty) !== T.PLAZA) continue;
    props.push({k: i%2 ? 'stump' : 'drum', x:tx*TILE+20+rnd(-8,8), y:ty*TILE+20+rnd(-6,6), s:rnd(0.9,1.35)});
  }
  // شارع الأعمدة قصاد العرش
  for (let ty=11; ty<24; ty+=3){
    const px = pathX(ty);
    for (const side of [-1,1]){
      const tx = Math.round(px + side*5.2);
      if (tx<3||tx>WT-4) continue;
      if (tileAt(tx,ty) === T.WATER || tileAt(tx,ty) === T.ROCK) continue;
      props.push({k:'column', x:tx*TILE+20, y:ty*TILE+20, s:1.55});
    }
  }
  // كثبان في الصحرا
  for (let i=0;i<30;i++){
    const ty = 70 + Math.floor(hash2(i,3)*33);
    const tx = 4 + Math.floor(hash2(i,9)*54);
    if (nearPathTile(tx,ty,3)) continue;
    props.push({k:'dune', x:tx*TILE+20, y:ty*TILE+20, s:0.75+hash2(i,5)*0.8});
  }
  // قصب على حواف البِرك
  waterBodies.forEach((w,i) => {
    for (let k=0;k<7;k++){
      const a = (k/7)*Math.PI*2 + i;
      props.push({k:'reed', x:w.x+Math.cos(a)*(w.rx+6), y:w.y+Math.sin(a)*(w.ry+4), s:rnd(0.8,1.3)});
    }
  });
  for (let ty=10; ty<HT-4; ty+=9){
    const px = Math.round(pathX(ty));
    const side = (ty % 18 < 9) ? -4 : 4;
    const tx = clamp(px + side, 3, WT-4);
    if (tileAt(tx,ty) === T.WATER) continue;
    braziers.push({x:tx*TILE+20, y:ty*TILE+20, used:0});
  }
  camps = [];
  [0,2,3].forEach(ci => { if (clearings[ci]) buildCamp(clearings[ci], ZONES.findIndex(z => c_in(clearings[ci], z))); });
  clearings.forEach((c,i) => {
    if (i===0||i===2||i===3) return;
    braziers.push({x:c.tx*TILE+20, y:c.ty*TILE+20, used:0});
    for (let k=0;k<3;k++){
      const a = (k/3)*Math.PI*2 + i;
      const tx = Math.round(c.tx + Math.cos(a)*(c.r||3)), ty = Math.round(c.ty + Math.sin(a)*(c.r||3));
      if (tileAt(tx,ty) !== T.WATER) props.push({k:'rock', x:tx*TILE+rnd(-6,6), y:ty*TILE+rnd(-6,6), s:rnd(8,14)});
    }
  });
  // حدّاد عند نقطة البداية
  const fy = HT-16;
  props.push({k:'forge', x:pathX(fy)*TILE + 124, y:fy*TILE, s:2.2});
  ZONES.forEach((z,i) => {
    const ty = z.y0 + 3;
    banners.push({x:(pathX(ty)-5)*TILE, y:ty*TILE, z:i, side:-1});
    banners.push({x:(pathX(ty)+5)*TILE, y:ty*TILE, z:i, side:1});
  });
}


/* ============================ الغنيمة ============================ */
function dropLoot(e){
  const big = e.type === 'boss' || e.type === 'dragon';
  const n = big ? 14 : (e.type === 'heavy' ? 6 : 3);
  for (let i=0;i<n;i++){
    const a = rnd(0, Math.PI*2), s = rnd(40, 130);
    G.pickups.push({x:e.x, y:e.y - e.r*0.5, vx:Math.cos(a)*s, vy:Math.sin(a)*s - 50,
                    v: big ? 3 : 1, t:0, life:30});
  }
}
function updatePickups(dt){
  const p = G.player;
  for (let i=G.pickups.length-1;i>=0;i--){
    const c = G.pickups[i];
    c.t += dt; c.life -= dt;
    const dx = p.x-c.x, dy = p.y-c.y, d = Math.hypot(dx,dy) || 1;
    if (d < 160 && !p.dead){
      const pull = 700 * (1 - d/160);
      c.vx += dx/d*pull*dt; c.vy += dy/d*pull*dt;
    }
    c.vx *= 0.93; c.vy *= 0.93;
    c.x += c.vx*dt; c.y += c.vy*dt;
    if (d < 26 && !p.dead){
      G.coins += c.v;
      SFX.coin();
      floatText(c.x, c.y-12, '+'+c.v, '#ffd97a');
      G.pickups.splice(i,1); continue;
    }
    if (c.life <= 0) G.pickups.splice(i,1);
  }
}
function drawPickups(){
  G.pickups.forEach(c => {
    if (Math.abs(c.x-G.cam.x) > W/2+40 || Math.abs(c.y-G.cam.y) > H/2+40) return;
    const bob = Math.sin(G.t*5 + c.x*0.05)*2;
    const fade = c.life < 3 ? (0.35 + 0.65*Math.abs(Math.sin(G.t*8))) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(255,210,120,0.20)';
    ctx.beginPath(); ctx.arc(c.x, c.y+bob, 11, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffd05a';
    ctx.strokeStyle = '#6b4715'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y-6+bob); ctx.lineTo(c.x+5, c.y+bob);
    ctx.lineTo(c.x, c.y+6+bob); ctx.lineTo(c.x-5, c.y+bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,235,0.8)';
    ctx.fillRect(c.x-1.2, c.y-3+bob, 2, 3);
    ctx.restore();
  });
}

/* ============================ الحدّاد ============================ */
const UPGRADES = [
  {id:'atk', name:'سيف أحدّ',  desc:'+٦ ضرر',  cost:l => 20 + l*18, max:5},
  {id:'hp',  name:'دِرع أتقل', desc:'+٢٥ حياة', cost:l => 25 + l*20, max:5},
  {id:'spd', name:'خفّة',      desc:'+٧٪ سرعة', cost:l => 18 + l*16, max:5}
];
function buyUpgrade(id){
  const u = UPGRADES.find(x => x.id === id);
  if (!u || G.state !== 'play') return;
  const lvl = G.upg[id] || 0;
  if (lvl >= u.max) return;
  const price = u.cost(lvl);
  if (G.coins < price){ SFX.ui(); floatText(G.player.x, G.player.y-40, 'مش كفاية', '#ff9a7a'); return; }
  G.coins -= price;
  G.upg[id] = lvl + 1;
  const p = G.player;
  if (id === 'hp'){ p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 25); }
  if (id === 'spd'){ p.spd = 172 * (1 + G.upg.spd*0.07); }
  SFX.buy();
  floatText(p.x, p.y-46, u.name + ' ↑', '#9fe0a0');
  syncHud(true);
}
let shopShown = false;
function updateShop(){
  const p = G.player;
  const f = props.find(pr => pr.k === 'forge');
  const near = !!f && !p.dead && Math.hypot(p.x-f.x, p.y-f.y) < 92;
  if (near !== shopShown){
    shopShown = near;
    document.getElementById('shop').classList.toggle('on', near);
    if (near) SFX.ui();
  }
  if (!near) return;
  UPGRADES.forEach(u => {
    const lvl = G.upg[u.id] || 0;
    const price = u.cost(lvl);
    const btn = document.getElementById('buy-'+u.id);
    if (!btn) return;
    const maxed = lvl >= u.max;
    btn.classList.toggle('maxed', maxed);
    btn.classList.toggle('poor', !maxed && G.coins < price);
    const lbl = btn.querySelector('.bl');
    const want = maxed ? u.name + ' · أقصى' : u.name + ' · ' + price;
    if (lbl && lbl.textContent !== want) lbl.textContent = want;
    const lv = btn.querySelector('.lv');
    const wantLv = '●'.repeat(lvl) + '○'.repeat(u.max - lvl);
    if (lv && lv.textContent !== wantLv) lv.textContent = wantLv;
  });
}

/* ============================ الكيانات ============================ */
const FOES = {
  light: {hp:42,  spd:86, dmg:9,  reach:56, windup:0.42, size:1.16,  w:'spear',  aggro:300},
  heavy: {hp:78,  spd:60, dmg:17, reach:66, windup:0.66, size:1.36, w:'axe',    aggro:300},
  archer:{hp:34,  spd:74, dmg:8,  reach:0,  windup:0.6,  size:1.1, w:'bow',    aggro:360, ranged:true},
  shield:{hp:92,  spd:66, dmg:12, reach:58, windup:0.52, size:1.22, w:'shield', aggro:300},
  dragon:{hp:960, spd:66, dmg:26, reach:150, windup:0.8,  size:3.0,  w:'great',  aggro:900},
  boss:  {hp:620, spd:74, dmg:24, reach:100, windup:0.72, size:2.0,   w:'great',  aggro:420}
};


/* ============================ الصوت ============================ */
const SFX = (() => {
  let ac = null, on = true, master = null, nbuf = null;
  function init(){
    if (ac){ if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.45; master.connect(ac.destination);
    } catch(e){ ac = null; }
  }
  function env(g, t0, a, d, v){
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  function tone(f, f2, dur, type, vol, when){
    if (!on || !ac) return;
    const t0 = ac.currentTime + (when || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(24, f2), t0 + dur);
    env(g, t0, 0.006, dur, vol == null ? 0.16 : vol);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.06);
  }
  function noise(dur, vol, lp, hp, when){
    if (!on || !ac) return;
    const t0 = ac.currentTime + (when || 0);
    if (!nbuf){
      nbuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.4), ac.sampleRate);
      const d = nbuf.getChannelData(0);
      for (let i=0;i<d.length;i++) d[i] = Math.random()*2 - 1;
    }
    const s = ac.createBufferSource(); s.buffer = nbuf;
    const g = ac.createGain(); env(g, t0, 0.004, dur, vol == null ? 0.2 : vol);
    const lo = ac.createBiquadFilter(); lo.type = 'lowpass'; lo.frequency.value = lp || 1800;
    const hi = ac.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = hp || 100;
    s.connect(hi); hi.connect(lo); lo.connect(g); g.connect(master);
    s.start(t0); s.stop(t0 + dur + 0.06);
  }
  return {
    init,
    isOn(){ return on; },
    toggle(){ on = !on; if (on) init(); return on; },
    swing(){ noise(0.12, 0.16, 2600, 800); },
    hit(){ noise(0.08, 0.26, 3400, 500); tone(190, 96, 0.09, 'square', 0.10); },
    block(){ tone(900, 1500, 0.07, 'square', 0.10); noise(0.06, 0.16, 5200, 1800); },
    heavy(){ noise(0.17, 0.30, 2000, 180); tone(120, 52, 0.2, 'sawtooth', 0.14); },
    die(){ tone(320, 70, 0.3, 'sawtooth', 0.12); noise(0.22, 0.16, 1100, 140); },
    coin(){ tone(1180, 1580, 0.06, 'square', 0.08); tone(1580, 2100, 0.08, 'square', 0.06, 0.055); },
    hurt(){ tone(240, 110, 0.18, 'square', 0.14); noise(0.12, 0.14, 900, 200); },
    roar(){ tone(96, 40, 0.85, 'sawtooth', 0.20); tone(150, 62, 0.6, 'square', 0.10, 0.05); noise(0.75, 0.14, 700, 70); },
    fire(){ noise(0.65, 0.18, 1300, 180); tone(180, 60, 0.5, 'sawtooth', 0.08); },
    buy(){ tone(520, 800, 0.09, 'triangle', 0.12); tone(800, 1080, 0.11, 'triangle', 0.09, 0.08); },
    win(){ [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.26, 'triangle', 0.13, i * 0.12)); },
    ui(){ tone(700, 900, 0.05, 'triangle', 0.10); }
  };
})();

const G = {
  state:'title',
  t:0, freeze:0, shake:0, flash:0,
  kills:0, fire:0, total:0, fireWasReady:false, slowmo:0, shakeDir:0, trail:[], combo:0, comboT:0, punch:0,
  zone:null,
  cam:{x:0,y:0}, camTarget:{x:0,y:0},
  player:null, enemies:[], proj:[], parts:[], texts:[], pickups:[],
  coins:0, upg:{atk:0, hp:0, spd:0}, nearForge:false,
  hitStop:0
};

function makePlayer(){
  return {
    x: pathX(HT-6)*TILE+20, y:(HT-6)*TILE, r:12,
    hp:120, maxHp:120, face:-Math.PI/2, spd:172, vx:0, vy:0,
    state:'idle', st:0, atkCd:0, invuln:0, step:0, moving:false, hitFlash:0, dead:false, hitDone:false
  };
}

function mkEnemy(type, x, y, extra){
  const spec = FOES[type];
  const e = {
    type, x, y, r:12*(spec.size||1),
    hp:spec.hp, maxHp:spec.hp,
    face:Math.PI/2, state:'idle', st:0, atkCd:rnd(0.4,1.6),
    vx:0, vy:0, kvx:0, kvy:0, knock:0, hitFlash:0, step:rnd(0,6),
    z:zoneAt(Math.floor(y/TILE)), home:{x,y}, dead:false, dieT:0, deadAt:0
  };
  if (extra) Object.assign(e, extra);
  return e;
}

function spawnEnemies(){
  G.enemies = [];
  const add = (type, ty, off) => {
    const tx = clamp(Math.round(pathX(ty) + off), 4, WT-5);
    G.enemies.push(mkEnemy(type, tx*TILE+20, ty*TILE+20));
  };
  const addAt = (type, tx, ty) => G.enemies.push(mkEnemy(type, tx*TILE+20, ty*TILE+20));

  [[95,-3],[92,3],[88,-4],[84,4],[80,-2]].forEach(([ty,o]) => add('light', ty, o));
  [[68,-3],[65,4],[62,-4],[59,3],[56,-3],[53,4]].forEach(([ty,o]) => add(ty%2?'light':'archer', ty, o));
  [[43,-4],[40,4],[37,-3],[34,3],[31,-4],[28,3]].forEach(([ty,o],i) => add(i%3===2?'heavy':(i%3===1?'shield':'light'), ty, o));
  [[45,0],[26,0]].forEach(([ty,o]) => add('archer', ty, o));
  [[20,-4],[18,4],[16,-3]].forEach(([ty,o]) => add('heavy', ty, o));
  add('boss', 10, 0);
  [[90,-3],[86,3],[82,-4],[78,3],[72,-3],[70,4],[50,-3],[47,3],[42,-3],[33,3],[24,-3],[22,3]].forEach(([ty,o],i) => add(i%4===3?'archer':(i%5===2?'shield':'light'), ty, o));
  addAt('light', 14, 87); addAt('shield', 11, 84);
  addAt('archer', 50, 78); addAt('light', 47, 76);
  addAt('heavy', 50, 61); addAt('archer', 47, 59);
  addAt('shield', 13, 36); addAt('heavy', 11, 33);
  addAt('light', 49, 33); addAt('archer', 46, 31);

  // حراس البيت في معسكراته: بيلفّوا حوالين النار
  camps.forEach(c => {
    const loop = [[c.x-38, c.y-4],[c.x+30, c.y+2],[c.x+34, c.y+44],[c.x-34, c.y+38]];
    for (let i=0;i<2;i++){
      const g = mkEnemy(i ? 'shield' : 'light', loop[i][0], loop[i][1], {
        guard:true, patrol:loop, pi:(i+1)%loop.length, wait:rnd(0,1.4), z:c.z
      });
      g.home = {x:c.x, y:c.y};
      G.enemies.push(g);
    }
  });

  // دوريات ماشية على الطريق
  [[86,72,'light'],[64,52,'heavy'],[40,28,'light']].forEach(([a,b,type]) => {
    const pts = [];
    for (let ty=a; ty>=b; ty-=4) pts.push([pathX(ty)*TILE+20, ty*TILE+20]);
    for (let ty=b; ty<=a; ty+=4) pts.push([pathX(ty)*TILE+20, ty*TILE+20]);
    G.enemies.push(mkEnemy(type, pts[0][0], pts[0][1], {
      patrol:pts, pi:1, wait:0, patrolSpeed:0.62, patrolWait:0.4
    }));
  });

  G.total = G.enemies.length;
  G.kills = 0;
}

/* ============================ الأثر ============================ */
function spark(x,y,n,col,spd,life){
  for (let i=0;i<n;i++){
    const a = Math.random()*Math.PI*2, s = rnd(spd*0.3, spd);
    G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,life:life||0.5,max:life||0.5,r:rnd(1.2,3.2),col:col||'#ffcf6b',g:220});
  }
}
function dust(x,y,n){
  for (let i=0;i<n;i++){
    const a = Math.random()*Math.PI*2;
    G.parts.push({x,y,vx:Math.cos(a)*rnd(10,50),vy:Math.sin(a)*rnd(6,30)-10,life:0.6,max:0.6,r:rnd(2,5),col:'rgba(190,160,120,0.45)',g:-10});
  }
}
function ring(x,y,grow,col){
  G.parts.push({x,y,vx:0,vy:0,life:0.24,max:0.24,r:6,grow:grow||240,col:col||'rgba(255,240,200,0.9)',g:0,isRing:true});
}
function sparkDir(x,y,n,col,spd,life,dir,spread){
  for (let i=0;i<n;i++){
    const a = dir + rnd(-(spread||0.7), (spread||0.7));
    const s = rnd(spd*0.35, spd);
    G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-20,life:life||0.4,max:life||0.4,r:rnd(1.2,3),col:col||'#ffcf6b',g:180});
  }
}
function floatText(x,y,txt,col){ G.texts.push({x,y,txt,col:col||'#ffe0a0',life:0.8,max:0.8}); }

function damageEnemy(e, dmg, fromX, fromY, heavy){
  e.hp -= dmg;
  e.hitFlash = 0.14;
  const a = Math.atan2(e.y-fromY, e.x-fromX);
  e.knock = heavy ? 0.34 : 0.22;
  e.kvx = Math.cos(a); e.kvy = Math.sin(a);
  floatText(e.x, e.y-e.r*2.4, Math.round(dmg)+'', heavy?'#ffd070':'#fff0c0');
  spark(e.x, e.y-e.r, heavy?14:8, '#ffb35c', heavy?260:180, 0.45);
  if (e.hp <= 0){
    e.hp = 0; e.dead = true; e.dieT = 0;
    e.dieRot = (Math.random() < 0.5 ? -1 : 1) * rnd(1.1, 1.6);
    e.dieDir = Math.atan2(e.y-fromY, e.x-fromX);
    G.kills++;
    G.fire = Math.min(1, G.fire + 1/6);
    spark(e.x, e.y-e.r, 18, '#e06a3a', 240, 0.7);
    dust(e.x, e.y, 10);
    ring(e.x, e.y-e.r*0.8, heavy ? 300 : 220, '#ffe6b0');
    G.slowmo = e.type === 'boss' ? 0.5 : 0.16;
    G.hitStop = e.type === 'boss' ? 0.2 : (heavy ? 0.13 : 0.09);
    G.shake = e.type === 'boss' ? 20 : 13;
    G.shakeDir = e.dieDir;
    dropLoot(e);
    SFX.die();
    if (e.type === 'dragon'){
      G.shake = 30; G.slowmo = 1.1; G.flash = 0.6;
      toast('التِّنِّين وقع');
      win();
    }
    if (e.type === 'boss'){
      toast('سقط حامي العرش<small>السلّم اللي تحت العرش اتفتح</small>');
      G.arenaReady = true;
      props.push({k:'stairs', x:31*TILE+20, y:5*TILE+20, s:1.4});
    }
  } else {
    e.state = 'stagger'; e.st = heavy ? 0.34 : 0.2;
  }
  G.hitStop = heavy ? 0.085 : 0.05;
  G.shake = Math.max(G.shake, heavy ? 9 : 5);
}

function hurtPlayer(dmg, fromX, fromY){
  const p = G.player;
  if (p.invuln > 0 || p.dead) return;
  p.hp -= dmg;
  p.invuln = 0.7;
  p.hitFlash = 0.2;
  G.combo = 0; G.comboT = 0;
  const a = Math.atan2(p.y-fromY, p.x-fromX);
  p.vx += Math.cos(a)*230; p.vy += Math.sin(a)*230;
  G.shake = Math.max(G.shake, 8);
  G.hitStop = 0.06;
  G.flash = 0.25;
  spark(p.x, p.y-p.r, 10, '#c2452a', 200, 0.5);
  floatText(p.x, p.y-p.r*2.4, dmg+'', '#ff8f6a');
  SFX.hurt();
  if (p.hp <= 0){ p.hp = 0; p.dead = true; setTimeout(die, 650); }
}

let toastT = 0;
function toast(msg){
  const b = document.getElementById('banner');
  if (!b) return;
  b.innerHTML = msg;
  b.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(()=>{ b.style.opacity = 0; }, 2400);
}

/* ============================ التحديث ============================ */
function update(dt){
  if (G.state !== 'play') return;
  if (G.slowmo > 0){ G.slowmo -= dt; dt *= 0.42; }
  if (G.hitStop > 0){ G.hitStop -= dt; dt *= 0.12; }
  G.t += dt;
  const p = G.player;

  braziers.forEach(b => {
    if (b.smoke){
      b.smT = (b.smT == null ? 0 : b.smT) - dt;
      if (b.smT <= 0){
        b.smT = 0.16;
        G.parts.push({x:b.x+rnd(-4,4), y:b.y-26, vx:rnd(-7,7), vy:-24, life:1.8, max:1.8, r:rnd(3,6.5), col:'rgba(150,140,125,0.20)', g:-8});
      }
    }
    if (b.used > 0) b.used -= dt;
    if (dist2(p, b) < 44*44 && b.used <= 0 && p.hp < p.maxHp && !p.dead){
      p.hp = Math.min(p.maxHp, p.hp + 35);
      b.used = 25;
      spark(b.x, b.y-14, 12, '#ffd08a', 120, 0.7);
      floatText(p.x, p.y-30, '+35', '#9fe0a0');
    }
  });

  updatePlayer(dt);
  updateEnemies(dt);
  updatePickups(dt);
  updateShop();
  updateProjectiles(dt);
  updateParts(dt);

  G.camTarget.x = p.x; G.camTarget.y = p.y - 30;
  G.cam.x = lerp(G.cam.x, G.camTarget.x, 1 - Math.pow(0.0015, dt));
  G.cam.y = lerp(G.cam.y, G.camTarget.y, 1 - Math.pow(0.0015, dt));
  if (arenaMode){
    G.cam.x = clamp(G.cam.x, ARENA.x0*TILE+W/2, ARENA.x1*TILE+TILE-W/2);
    G.cam.y = clamp(G.cam.y, ARENA.y0*TILE+H/2, ARENA.y1*TILE+TILE-H/2);
  } else {
    G.cam.x = clamp(G.cam.x, W/2, WORLD_W-W/2);
    G.cam.y = clamp(G.cam.y, H/2, WORLD_H-H/2);
  }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt*26);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt*2);

  if (G.arenaReady && !G.arena){
    const sx = 31*TILE+20, sy = 5*TILE+20;
    if (Math.hypot(p.x-sx, p.y-sy) < 48){ startArena(); return; }
  }
  const z = zoneAt(Math.floor(p.y/TILE));
  if (!G.zone || G.zone.id !== z.id){
    G.zone = z;
    const zi = ZONES.indexOf(z);
    if (zi > (G.cp || 0)) G.cp = zi;
    toast(z.name + '<small>' + z.house + '</small>');
  }
  syncHud();
}

function solidAt(x,y){
  const tx = Math.floor(x/TILE), ty = Math.floor(y/TILE);
  const t = tileAt(tx,ty);
  return t === T.ROCK || t === T.WATER || t === T.WALL;
}
function moveEntity(e, dx, dy){
  const nx = e.x + dx;
  if (!solidAt(nx + Math.sign(dx)*e.r, e.y) && !solidAt(nx, e.y - e.r*0.4) && !solidAt(nx, e.y + e.r*0.4)) e.x = nx;
  const ny = e.y + dy;
  if (!solidAt(e.x, ny + Math.sign(dy)*e.r) && !solidAt(e.x - e.r*0.5, ny) && !solidAt(e.x + e.r*0.5, ny)) e.y = ny;
  e.x = clamp(e.x, TILE, WORLD_W-TILE);
  e.y = clamp(e.y, TILE, WORLD_H-TILE);
}

function updatePlayer(dt){
  const p = G.player;
  if (p.dead) return;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.hitFlash > 0) p.hitFlash -= dt;
  if (p.atkCd > 0) p.atkCd -= dt;

  const ix = input.x, iy = input.y;
  const mag = Math.hypot(ix,iy);
  p.moving = mag > 0.15;

  if (p.state === 'attack'){
    p.st += dt;
    const k = clamp(p.st/0.3, 0, 1);
    const ang = p.face + lerp(-1.15, 1.15, k);
    G.trail.push({x:p.x + Math.cos(ang)*36, y:p.y - 11 + Math.sin(ang)*36, life:0.16, max:0.16});
    if (!p.hitDone && p.st > 0.085){ p.hitDone = true; doPlayerHit(); }
    if (p.st > 0.3){ p.state = 'idle'; p.st = 0; }
  }

  const speed = p.spd * (p.state === 'attack' ? 0.35 : 1);
  if (p.moving){
    const nx = ix/Math.max(1,mag), ny = iy/Math.max(1,mag);
    if (p.state !== 'attack') p.face = Math.atan2(ny,nx);
    moveEntity(p, nx*speed*dt, ny*speed*dt);
    p.step += dt*11;
  } else {
    p.step += dt*3;
  }
  if (Math.abs(p.vx)+Math.abs(p.vy) > 4){
    moveEntity(p, p.vx*dt, p.vy*dt);
    p.vx *= Math.pow(0.001, dt); p.vy *= Math.pow(0.001, dt);
  }
}

function doPlayerHit(){
  const p = G.player;
  let hitAny = false;
  G.enemies.forEach(e => {
    if (e.dead) return;
    const d = Math.hypot(e.x-p.x, e.y-p.y);
    if (d > 74 + e.r) return;
    const a = Math.atan2(e.y-p.y, e.x-p.x);
    if (Math.abs(angDiff(a, p.face)) > 1.15) return;
    let dmg = Math.round((rnd(19,26) + (G.upg.atk||0)*6) * (1 + Math.min(G.combo,6)*0.06));
    const blocked = e.type === 'shield' && e.state !== 'stagger' && e.state !== 'recover'
                    && Math.abs(angDiff(Math.atan2(p.y-e.y, p.x-e.x), e.face)) < 1.05;
    if (blocked){
      dmg = Math.round(dmg*0.35);
      sparkDir(e.x - Math.cos(p.face)*8, e.y - e.r*0.9, 12, '#dfe8ff', 320, 0.35, p.face + Math.PI, 0.9);
      ring(e.x, e.y-e.r*0.9, 120, 'rgba(210,225,255,0.9)');
      floatText(e.x, e.y-e.r*2.2, 'درع', '#cfe0ff');
      G.hitStop = 0.06; G.shake = Math.max(G.shake, 6);
      SFX.block();
    } else {
      sparkDir(e.x - Math.cos(p.face)*6, e.y - e.r*0.9, 10, '#ffe0a0', 300, 0.4, p.face, 0.6);
      ring(e.x, e.y-e.r*0.9, 150, 'rgba(255,240,205,0.85)');
      G.combo++; G.comboT = 2.2;
      if (G.combo % 5 === 0) SFX.heavy(); else SFX.hit();
    }
    damageEnemy(e, dmg, p.x, p.y, false);
    hitAny = true;
  });
  // الصخور في الصحرا بتتكسر بالسيف
  for (let i=props.length-1; i>=0; i--){
    const pr = props[i];
    if (pr.k !== 'rock' || pr.hp == null) continue;
    const d = Math.hypot(pr.x-p.x, pr.y-p.y);
    if (d > 70 + pr.s) continue;
    if (Math.abs(angDiff(Math.atan2(pr.y-p.y, pr.x-p.x), p.face)) > 1.15) continue;
    pr.hp--; hitAny = true;
    G.shake = Math.max(G.shake, 3);
    sparkDir(pr.x, pr.y - pr.s*0.6, 9, '#c9a06a', 280, 0.4, p.face, 0.7);
    if (pr.hp <= 0){
      props.splice(i,1);
      for (let k=0;k<9;k++){
        const a = rnd(-Math.PI, 0), sp = rnd(50,150);
        G.parts.push({x:pr.x, y:pr.y-pr.s*0.6, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp,
                      life:rnd(0.5,0.9), max:0.9, r:rnd(2,5),
                      col: k%2 ? 'rgba(122,88,54,0.95)' : 'rgba(74,52,33,0.95)', g:420});
      }
      ring(pr.x, pr.y-pr.s*0.5, 90, 'rgba(200,170,120,0.7)');
      floatText(pr.x, pr.y-pr.s*1.2, 'انكسرت', '#ffd97a');
      SFX.heavy();
      const n = Math.random() < 0.35 ? 2 : 1;
      for (let k=0;k<n;k++){
        const a = rnd(0, Math.PI*2), sp = rnd(35,95);
        G.pickups.push({x:pr.x, y:pr.y-pr.s*0.5, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp-45, v:1, t:0, life:30});
      }
    } else {
      SFX.block();
    }
  }
  if (hitAny){ G.hitStop = 0.05; G.shake = Math.max(G.shake, 4.5); }
  else spark(p.x + Math.cos(p.face)*40, p.y + Math.sin(p.face)*40, 3, 'rgba(240,220,180,0.5)', 60, 0.25);
}

function updateEnemies(dt){
  const p = G.player;
  G.enemies.forEach(e => {
    if (e.dead){ e.dieT += dt; return; }
    if (e.type === 'dragon'){ updateDragon(e, dt, p); return; }
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.knock > 0){ e.knock -= dt; moveEntity(e, e.kvx*260*dt, e.kvy*260*dt); }

    const d = Math.hypot(p.x-e.x, p.y-e.y);
    const spec = FOES[e.type];
    const ang = Math.atan2(p.y-e.y, p.x-e.x);

    if (e.type === 'boss' && !e.enraged && e.hp < e.maxHp*0.42){
      e.enraged = true; e.spdBoost = 1.28;
      spark(e.x, e.y-30, 26, '#ff8a3c', 260, 0.8);
      toast('حامي العرش غضب');
      G.shake = Math.max(G.shake, 12);
    }
    if (e.state === 'stagger'){ e.st -= dt; if (e.st <= 0) e.state = 'idle'; return; }
    if (p.dead){ e.state = 'idle'; return; }

    if (e.state === 'idle'){
      if (!p.dead && d < spec.aggro){ e.state = 'chase'; }
      else if (e.patrol && e.patrol.length > 1){
        if (e.wait > 0){ e.wait -= dt; e.step += dt*1.5; }
        else {
          const wp = e.patrol[e.pi % e.patrol.length];
          const dx = wp[0]-e.x, dy = wp[1]-e.y, dd = Math.hypot(dx,dy);
          if (dd < 14){
            e.wait = e.patrolWait != null ? e.patrolWait : rnd(1.2,2.6);
            e.pi = (e.pi+1) % e.patrol.length;
          } else {
            const sp = spec.spd * (e.patrolSpeed || 0.5);
            moveEntity(e, dx/dd*sp*dt, dy/dd*sp*dt);
            e.face = Math.atan2(dy,dx);
            e.step += dt*7;
          }
        }
      }
      else {
        e.st += dt;
        const t = Math.sin(e.st*0.7 + e.home.x);
        if (Math.abs(e.x - e.home.x) > 60 || Math.abs(e.y - e.home.y) > 60)
          moveEntity(e, Math.sign(e.home.x-e.x)*20*dt, Math.sign(e.home.y-e.y)*20*dt);
        else moveEntity(e, Math.cos(t)*12*dt, Math.sin(t)*12*dt);
      }
    } else if (e.state === 'chase'){
      if (e.patrol && d > spec.aggro*1.9){ e.state = 'idle'; e.wait = 0; }
      e.face = ang;
      if (spec.ranged){
        if (d < 150) moveEntity(e, -Math.cos(ang)*spec.spd*0.8*dt, -Math.sin(ang)*spec.spd*0.8*dt);
        else if (d > 230) moveEntity(e, Math.cos(ang)*spec.spd*dt, Math.sin(ang)*spec.spd*dt);
        if (e.atkCd <= 0 && d < 300){ e.state='windup'; e.st=0; }
      } else {
        const spd = spec.spd * (e.spdBoost || 1);
        if (d > spec.reach*0.72) moveEntity(e, Math.cos(ang)*spd*dt, Math.sin(ang)*spd*dt);
        else if (e.atkCd <= 0){ e.state='windup'; e.st=0; }
      }
      e.step += dt*8;
    } else if (e.state === 'windup'){
      e.st += dt;
      e.face = ang;
      if (e.st >= spec.windup * (e.enraged ? 0.78 : 1)){
        e.state = 'strike'; e.st = 0;
        if (spec.ranged){
          G.proj.push({x:e.x, y:e.y-10, vx:Math.cos(ang)*330, vy:Math.sin(ang)*330, dmg:spec.dmg, life:2.2, from:'e'});
        } else if (d < spec.reach + 14){
          if (Math.abs(angDiff(ang, e.face)) < 1.0) hurtPlayer(spec.dmg, e.x, e.y);
        }
        if (!spec.ranged){
          spark(e.x + Math.cos(e.face)*spec.reach*0.7, e.y + Math.sin(e.face)*spec.reach*0.7, 5, 'rgba(255,190,120,0.8)', 120, 0.3);
          G.shake = Math.max(G.shake, 2.5);
        }
      }
    } else if (e.state === 'strike'){
      e.st += dt;
      if (e.st > 0.22){ e.state = 'recover'; e.st = 0; e.atkCd = spec.ranged ? rnd(1.4,2.2) : rnd(0.9,1.5); }
    } else if (e.state === 'recover'){
      e.st += dt;
      if (e.st > 0.35) e.state = 'chase';
    }
    if (e.atkCd > 0) e.atkCd -= dt;
  });
}

function updateDragon(e, dt, p){
  if (e.hitFlash > 0) e.hitFlash -= dt;
  if (e.knock > 0){ e.knock -= dt; moveEntity(e, e.kvx*120*dt, e.kvy*120*dt); }
  e.flap = (e.flap || 0) + dt*(e.phase2 ? 5.5 : 3);
  if (e.staggerT > 0){ e.staggerT -= dt; e.state = 'stagger'; }
  const d = Math.hypot(p.x-e.x, p.y-e.y);
  const ang = Math.atan2(p.y-e.y, p.x-e.x);
  if (e.state === 'stagger'){ e.st -= dt; if (e.st <= 0){ e.state = 'chase'; e.staggerT = 0; } return; }
  if (p.dead) return;
  if (!e.phase2 && e.hp < e.maxHp*0.55){
    e.phase2 = true; e.state = 'chase'; e.atkT = 0.8;
    G.shake = 18; G.flash = 0.25;
    toast('التِّنِّين غضب');
    spark(e.x, e.y-70, 30, '#ff7a2a', 320, 1.0);
  }
  const spd = 64 * (e.phase2 ? 1.5 : 1);
  if (e.atkT == null) e.atkT = 1.6;
  e.atkT -= dt;

  if (e.state === 'idle' || e.state === 'chase'){
    e.state = 'chase';
    e.face = ang;
    if (e.atkT <= 0 && d < 470){
      e.state = 'windup'; e.st = 0;
      e.atkKind = d < 165 ? 'bite' : (e.phase2 && Math.random() < 0.45 ? 'volley' : 'breath');
    } else if (d > 118){
      moveEntity(e, Math.cos(ang)*spd*dt, Math.sin(ang)*spd*dt);
      e.step += dt*5;
    }
  } else if (e.state === 'windup'){
    e.st += dt;
    e.face = lerp(e.face, ang, dt*2.2);
    const dur = e.atkKind === 'breath' ? 0.85 : (e.atkKind === 'volley' ? 0.6 : 0.5);
    if (e.st >= dur){
      e.state = e.atkKind === 'breath' ? 'breath' : (e.atkKind === 'volley' ? 'volley' : 'bite');
      e.st = 0; e.hitDone = false; e.breathT = 0;
      if (e.atkKind === 'breath') G.shake = Math.max(G.shake, 12);
    }
  } else if (e.state === 'bite'){
    e.st += dt;
    if (!e.hitDone && e.st > 0.14){
      e.hitDone = true;
      if (Math.hypot(p.x-e.x,p.y-e.y) < 175) hurtPlayer(26, e.x, e.y);
      sparkDir(e.x+Math.cos(e.face)*100, e.y+Math.sin(e.face)*100, 16, '#ffb060', 320, 0.5, e.face, 0.8);
      G.shake = Math.max(G.shake, 12);
      ring(e.x+Math.cos(e.face)*90, e.y+Math.sin(e.face)*90, 200, 'rgba(255,200,140,0.9)');
    }
    if (e.st > 0.55){ e.state = 'recover'; e.st = 0; }
  } else if (e.state === 'breath'){
    e.st += dt;
    e.face = lerp(e.face, ang, dt*2.4);
    e.breathT -= dt;
    if (e.breathT <= 0){
      e.breathT = 0.14;
      const mx = e.x + Math.cos(e.face)*86, my = e.y - 78 + Math.sin(e.face)*30;
      for (let i=0;i<3;i++){
        const a = e.face + rnd(-0.4,0.4);
        G.parts.push({x:mx, y:my, vx:Math.cos(a)*rnd(240,460), vy:Math.sin(a)*rnd(240,460), life:0.55, max:0.55, r:rnd(4,10), col: i ? 'rgba(255,150,50,0.75)' : 'rgba(255,90,30,0.7)', g:-20});
      }
      const pa = Math.atan2(p.y-e.y, p.x-e.x);
      if (d < 280 && Math.abs(angDiff(pa, e.face)) < 0.42) hurtPlayer(8, e.x, e.y);
    }
    if (e.st > 1.7){ e.state = 'recover'; e.st = 0; }
  } else if (e.state === 'volley'){
    e.st += dt;
    if (!e.hitDone && e.st > 0.18){
      e.hitDone = true;
      for (let i=-1;i<=1;i++){
        const a = ang + i*0.2;
        G.proj.push({x:e.x+Math.cos(a)*60, y:e.y-46+Math.sin(a)*60, vx:Math.cos(a)*300, vy:Math.sin(a)*300, dmg:13, life:2.6, from:'e', big:true});
      }
      G.shake = Math.max(G.shake, 9);
    }
    if (e.st > 0.7){ e.state = 'recover'; e.st = 0; }
  } else if (e.state === 'recover'){
    e.st += dt;
    if (e.st > 0.65){ e.state = 'chase'; e.atkT = e.phase2 ? rnd(1.2,2.0) : rnd(2.0,3.2); }
  }
}

function updateProjectiles(dt){
  const p = G.player;
  G.proj = G.proj.filter(pr => {
    pr.x += pr.vx*dt; pr.y += pr.vy*dt; pr.life -= dt;
    if (solidAt(pr.x, pr.y)) return false;
    if (pr.from === 'e' && dist2(pr, p) < (p.r+6)*(p.r+6)){
      hurtPlayer(pr.dmg, pr.x - pr.vx*0.05, pr.y - pr.vy*0.05);
      return false;
    }
    return pr.life > 0;
  });
}

function updateParts(dt){
  G.parts = G.parts.filter(q => {
    q.life -= dt;
    q.x += q.vx*dt; q.y += q.vy*dt;
    q.vy += (q.g||0)*dt;
    q.vx *= Math.pow(0.2, dt);
    return q.life > 0;
  });
  G.texts = G.texts.filter(t => { t.life -= dt; t.y -= 26*dt; return t.life > 0; });
  G.trail = G.trail.filter(t => { t.life -= dt; return t.life > 0; });
  if (G.comboT > 0){ G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  if (G.punch > 0) G.punch = Math.max(0, G.punch - dt*6);
}

/* ============================ الرسم ============================ */
function resize(){
  const r = cv.getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(1, Math.round(r.width));
  H = Math.max(1, Math.round(r.height));
  cv.width = Math.round(W*DPR); cv.height = Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
}

function drawTerrain(){
  const x0 = Math.floor((G.cam.x - W/2)/TILE)-1, x1 = Math.ceil((G.cam.x + W/2)/TILE)+1;
  const y0 = Math.floor((G.cam.y - H/2)/TILE)-1, y1 = Math.ceil((G.cam.y + H/2)/TILE)+1;
  // حقل ارتفاع الكثبان: مرة واحدة للشبكة الظاهرة
  const gw = x1-x0+3, gh = y1-y0+3;
  if (hfBuf.length < gw*gh) hfBuf = new Float32Array(gw*gh);
  const hf = hfBuf;
  for (let j=0;j<gh;j++){
    const wy = (y0+j-1)*TILE;
    for (let i=0;i<gw;i++) hf[j*gw+i] = duneH((x0+i-1)*TILE, wy);
  }
  const hAt = (tx,ty) => {
    const i = tx-x0+1, j = ty-y0+1;
    if (i < 0 || j < 0 || i >= gw || j >= gh) return 0;
    return hf[j*gw+i];
  };
  // بقع لون ناعمة بتكسر تكرار البلاط + حدّ الكثيب
  const bx0 = Math.floor(x0/3)-1, bx1 = Math.ceil(x1/3)+1;
  const by0 = Math.floor(y0/3)-1, by1 = Math.ceil(y1/3)+1;
  for (let py=by0; py<=by1; py++){
    for (let px2=bx0; px2<=bx1; px2++){
      const hh = hash2(px2*7 + 3, py*13 + 5);
      if (hh < 0.42) continue;
      const cx = (px2*3 + 1.5)*TILE, cy = (py*3 + 1.5)*TILE;
      const r = TILE*2.8;
      const dark = hh > 0.68;
      const hue = hash2(px2*31 + 9, py*17 + 3);
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      if (dark){
        gr.addColorStop(0, hue > 0.55 ? 'rgba(52,26,12,0.15)' : 'rgba(0,0,0,0.13)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        gr.addColorStop(0, hue > 0.5 ? 'rgba(255,226,168,0.13)' : 'rgba(226,170,110,0.11)');
        gr.addColorStop(1, 'rgba(255,238,200,0)');
      }
      ctx.fillStyle = gr;
      ctx.fillRect(cx-r, cy-r, r*2, r*2);
      if (dark) continue;
      // خط الشمس على حدّ الكثيب، وخط ظل تحته
      ctx.strokeStyle = 'rgba(255,234,186,'+(0.05 + 0.05*hh).toFixed(3)+')';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(cx, cy, r*0.50, Math.PI*1.02, Math.PI*1.72); ctx.stroke();
      ctx.strokeStyle = 'rgba(48,26,9,'+(0.06 + 0.05*hh).toFixed(3)+')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx + 7, cy + 8, r*0.54, Math.PI*0.12, Math.PI*0.78); ctx.stroke();
    }
  }
  for (let ty=y0; ty<=y1; ty++){
    const z = zoneAt(ty);
    for (let tx=x0; tx<=x1; tx++){
      const t = tileAt(tx,ty);
      const h = hash2(tx,ty);
      const px = tx*TILE, py = ty*TILE;
      let col;
      if (t === T.ROCK) col = z.dark;
      else if (t === T.WALL) col = '#5a4a37';
      else col = z.ground[h < 0.34 ? 0 : (h < 0.68 ? 1 : 2)];
      ctx.fillStyle = col;
      ctx.fillRect(px, py, TILE+1, TILE+1);

      if (t === T.SAND || t === T.ASH){
        if (h > 0.86){
          ctx.fillStyle = 'rgba(0,0,0,0.14)';
          ctx.beginPath(); ctx.arc(px+10+h*20, py+12+h*16, 2.2, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(px+26-h*10, py+28-h*12, 1.6, 0, Math.PI*2); ctx.fill();
        }
        if (h > 0.62){
          // حصى صغير
          ctx.fillStyle = t===T.ASH ? 'rgba(90,70,55,0.55)' : 'rgba(120,90,55,0.45)';
          const s1 = 1.6 + h*1.8;
          ctx.beginPath(); ctx.ellipse(px+8+h*22, py+9+h*14, s1, s1*0.7, 0, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(px+24-h*9, py+26-h*8, s1*0.7, s1*0.5, 0, 0, Math.PI*2); ctx.fill();
        }
        if ((tx & 1) === 0 && (ty & 1) === 0 && h > 0.34){
          // خطوط الريح: حدّ مضيء فوقه ظل، فبيبان محفور في الرمل
          const oy = py + 6 + hash2(ty,tx)*30;
          const bend = (hash2(tx+11,ty+7)-0.5)*18;
          const len = 44 + hash2(tx+3,ty+5)*38;
          ctx.strokeStyle = t===T.ASH ? 'rgba(0,0,0,0.20)' : 'rgba(58,33,11,0.16)';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(px+2, oy+2.6);
          ctx.quadraticCurveTo(px+len*0.5, oy+bend+2.6, px+len, oy+3.4);
          ctx.stroke();
          ctx.strokeStyle = t===T.ASH ? 'rgba(255,214,170,0.11)' : 'rgba(255,242,204,0.26)';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(px+2, oy);
          ctx.quadraticCurveTo(px+len*0.5, oy+bend, px+len, oy+0.8);
          ctx.stroke();
        }
      }
      if ((t === T.SAND || t === T.ASH) && h > 0.90){
        // شجيرات ناشفة وحصى — حشو بصري على الرمل، من غير تصادم
        const gx = px + 8 + hash2(tx+17,ty+3)*24;
        const gy = py + 10 + hash2(tx+5,ty+19)*22;
        const sc = 0.7 + hash2(tx+23,ty+11)*0.7;
        ctx.fillStyle = 'rgba(28,14,4,0.20)';
        ctx.beginPath(); ctx.ellipse(gx + 3*sc, gy + 1.5, 7*sc, 2.4*sc, 0.25, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = t===T.ASH ? 'rgba(120,96,70,0.55)' : 'rgba(140,110,58,0.60)';
        ctx.lineWidth = 1.5*sc;
        ctx.lineCap = 'round';
        for (let b=0;b<4;b++){
          const a = -1.9 + b*0.42 + hash2(tx+b,ty)*0.2;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + Math.cos(a)*4*sc, gy + Math.sin(a)*6*sc,
                               gx + Math.cos(a)*7*sc, gy + Math.sin(a)*9*sc);
          ctx.stroke();
        }
        ctx.fillStyle = t===T.ASH ? 'rgba(96,76,58,0.55)' : 'rgba(126,96,58,0.55)';
        ctx.beginPath(); ctx.ellipse(gx - 9*sc, gy + 2, 3.2*sc, 2.2*sc, 0.4, 0, Math.PI*2); ctx.fill();
      }
      if (t === T.PLAZA){
        // بلاط حَجَر الشمس: لحام أعوجّ بدل شبكة مسطرة
        const jx = (h*2-1)*5.5, jy = (hash2(ty,tx+31)*2-1)*5.5;
        ctx.strokeStyle = 'rgba(52,41,26,0.40)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (hash2(tx*3+7, ty*5+11) > 0.22){
          ctx.moveTo(px-1, py+TILE-1+jy);
          ctx.quadraticCurveTo(px+TILE*0.5, py+TILE-1+jx, px+TILE+1, py+TILE-1+jy*0.7);
        }
        if (hash2(tx*5+13, ty*7+3) > 0.22){
          ctx.moveTo(px+TILE-1+jx, py-1);
          ctx.quadraticCurveTo(px+TILE-1+jy, py+TILE*0.5, px+TILE-1+jx*0.7, py+TILE+1);
        }
        ctx.stroke();
        if (h > 0.74){
          ctx.strokeStyle = 'rgba(36,27,16,0.42)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px+6+h*10, py+3);
          ctx.lineTo(px+12+h*8, py+14+h*7);
          ctx.lineTo(px+8+h*11, py+TILE-4);
          ctx.stroke();
        }
      }
      if (t === T.ROCK || t === T.WALL){
        const solid = v => v === T.ROCK || v === T.WALL;
        const up = solid(tileAt(tx,ty-1)), dn = solid(tileAt(tx,ty+1));
        const lf = solid(tileAt(tx-1,ty)), rt = solid(tileAt(tx+1,ty));
        if (!dn){ ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(px-1, py+TILE-8, TILE+2, 8); }
        if (!up){ ctx.fillStyle = 'rgba(255,238,205,0.13)'; ctx.fillRect(px-1, py, TILE+2, 5); }
        if (!lf){ ctx.fillStyle = 'rgba(255,238,205,0.07)'; ctx.fillRect(px, py, 4, TILE); }
        if (!rt){ ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.fillRect(px+TILE-5, py, 5, TILE); }
        if (h > 0.78 && !up && !dn){
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(px+8+h*14, py+9, 5, TILE-18);
        }
      }
    }
  }
  // تظليل الكثبان: تدرّجات ناعمة على شبكة خشنة، من غير حدود بلاط
  for (let ty=y0; ty<=y1; ty+=2){
    for (let tx=x0; tx<=x1; tx+=2){
      const sxv = hAt(tx+2,ty) - hAt(tx-2,ty);
      const syv = hAt(tx,ty+2) - hAt(tx,ty-2);
      const lit = sxv*SUN.x + syv*SUN.y;   // إيجابي = مايل ناحية الشمس
      const cx = (tx+1)*TILE, cy = (ty+1)*TILE, r = TILE*3.2;
      if (Math.abs(lit) > 0.05){
        const a = Math.min(0.30, Math.abs(lit)*0.85);
        const col = lit > 0 ? '255,244,212' : '40,19,6';
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba('+col+','+a.toFixed(3)+')');
        g.addColorStop(1, 'rgba('+col+',0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx-r, cy-r, r*2, r*2);
      }
      // حدّ الكثيب: قمة عالية = خط ضوء، وبعده ظل
      const hc = hAt(tx,ty);
      if (hc > 0.62 && hc > hAt(tx-2,ty) && hc > hAt(tx+2,ty) && hc > hAt(tx,ty-2) && hc > hAt(tx,ty+2)){
        ctx.strokeStyle = 'rgba(255,246,214,0.13)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - TILE*1.6, cy - TILE*0.9);
        ctx.quadraticCurveTo(cx, cy - TILE*1.35, cx + TILE*1.6, cy - TILE*0.7);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(38,18,6,0.13)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(cx - TILE*1.5, cy + TILE*0.55);
        ctx.quadraticCurveTo(cx, cy + TILE*0.95, cx + TILE*1.5, cy + TILE*0.75);
        ctx.stroke();
      }
    }
  }
  drawWater();
  drawRoads();
}

function drawWater(){
  waterBodies.forEach(w => {
    if (Math.abs(w.x-G.cam.x) > W/2+w.rx+80 || Math.abs(w.y-G.cam.y) > H/2+w.ry+80) return;
    ctx.save();
    const hot = !!w.lava;
    ctx.fillStyle = hot ? '#241310' : 'rgba(120,90,50,0.35)';
    ctx.beginPath(); ctx.ellipse(w.x, w.y+4, w.rx+9, w.ry+8, 0, 0, Math.PI*2); ctx.fill();
    const g1 = ctx.createRadialGradient(w.x-w.rx*0.2, w.y-w.ry*0.3, 4, w.x, w.y, Math.max(w.rx,w.ry));
    if (hot){
      g1.addColorStop(0,'#ffc062'); g1.addColorStop(0.45,'#e0641c'); g1.addColorStop(0.8,'#8f2408'); g1.addColorStop(1,'#4a1204');
    } else {
      g1.addColorStop(0,'#2f7d84'); g1.addColorStop(0.55,'#1d5b64'); g1.addColorStop(1,'#123c46');
    }
    ctx.fillStyle = g1;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, Math.PI*2); ctx.fill();
    if (hot){
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gl = ctx.createRadialGradient(w.x, w.y, 6, w.x, w.y, Math.max(w.rx,w.ry)*1.5);
      gl.addColorStop(0,'rgba(255,140,50,'+(0.24+0.07*Math.sin(G.t*1.7))+')');
      gl.addColorStop(1,'rgba(255,80,20,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx*1.5, w.ry*1.5, 0, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = hot ? 'rgba(255,200,140,0.35)' : 'rgba(180,240,235,0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx-2, w.ry-2, 0, 0, Math.PI*2); ctx.stroke();
    if (!hot){
      // رغوة الشط
      ctx.strokeStyle = 'rgba(230,252,248,'+(0.20+0.10*Math.sin(G.t*1.6))+')';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx+2, w.ry+2, 0, 0, Math.PI*2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.6;
      for (let k=0;k<3;k++){
        const a0 = G.t*0.5 + k*2.1;
        ctx.beginPath();
        ctx.ellipse(w.x + Math.cos(a0)*w.rx*0.35, w.y + Math.sin(a0)*w.ry*0.35,
                    w.rx*0.22, w.ry*0.10, 0, 0, Math.PI*2);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = hot ? 'rgba(255,230,180,0.22)' : 'rgba(200,250,250,0.22)';
    ctx.lineWidth = 2;
    for (let i=0;i<3;i++){
      const yy = w.y + (i-1)*w.ry*0.42;
      const ph = G.t*1.4 + i*1.7;
      ctx.beginPath();
      ctx.ellipse(w.x + Math.sin(ph)*w.rx*0.12, yy, w.rx*(0.42-i*0.06), w.ry*0.10, 0, 0, Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function drawRoads(){
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  roadSegs.forEach(seg => {
    const z = seg.z;
    const p2 = new Path2D();
    seg.pts.forEach((p,i) => i ? p2.lineTo(p[0],p[1]) : p2.moveTo(p[0],p[1]));
    // كتف رملي مضيء حوالين الطريق، بعدها حدّ غامق ناعم
    ctx.strokeStyle = 'rgba(255,240,200,0.11)';
    ctx.lineWidth = seg.w + 20;
    ctx.stroke(p2);
    ctx.strokeStyle = 'rgba(52,34,16,0.24)';
    ctx.lineWidth = seg.w + 9;
    ctx.stroke(p2);
    ctx.strokeStyle = z.path[0];
    ctx.lineWidth = seg.w;
    ctx.stroke(p2);
    ctx.strokeStyle = z.path[1];
    ctx.lineWidth = seg.w*0.42;
    ctx.globalAlpha = 0.55;
    ctx.stroke(p2);
    ctx.globalAlpha = 1;
    // آثار عجل وعربات على الطريق
    ctx.strokeStyle = 'rgba(74,46,20,0.13)';
    ctx.lineWidth = 2.4;
    ctx.stroke(p2);
    ctx.strokeStyle = 'rgba(255,246,214,0.10)';
    ctx.lineWidth = 1.2;
    ctx.stroke(p2);
  });
  clearings.forEach(c => {
    const z = zoneAt(c.ty);
    const cx = c.tx*TILE+20, cy = c.ty*TILE+20, R = (c.r||3)*TILE+10;
    ctx.fillStyle = z.path[0];
    for (let i=0;i<5;i++){
      const a = i*1.83 + c.tx*0.7;
      const ox = Math.cos(a)*R*0.26, oy = Math.sin(a)*R*0.2;
      ctx.beginPath(); ctx.arc(cx+ox, cy+oy, R*(0.62+0.13*Math.sin(a*2.1+c.ty)), 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(60,40,20,0.16)';
    for (let i=0;i<14;i++){
      const a = i*2.4 + c.tx, rr = R*(0.2+0.65*hash2(c.tx+i, c.ty+i));
      ctx.beginPath();
      ctx.ellipse(cx+Math.cos(a)*rr, cy+Math.sin(a)*rr*0.8, 3+hash2(i,c.tx)*5, 2+hash2(c.ty,i)*3, a, 0, Math.PI*2);
      ctx.fill();
    }
  });
  ctx.restore();
}

/* ---------- الشخصيات ---------- */
function drawFighter(x, y, o){
  const s = o.size || 1;
  const face = o.face || 0;
  const step = o.step || 0;
  const moving = !!o.moving;
  const swing = o.swing || 0;
  const bob = moving ? Math.abs(Math.sin(step))*1.6*s : Math.sin(step*0.7)*0.8*s;
  const legSwing = moving ? Math.sin(step)*5.5*s : Math.sin(step*0.6)*1.2*s;
  const dx = Math.cos(face)*1.7*s;
  const ink = o.flash ? 'rgba(255,255,255,0.85)' : (o.ink || '#140c06');
  const body = o.flash ? '#fff8ec' : (o.colour || '#c9a06a');
  const accent = o.flash ? '#ffffff' : (o.accent || '#e0a44b');
  const y0 = y - bob;

  ctx.save();
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // ظل ممتد في اتجاه الشمس — بيدّي عمق تحت الرجلين
  ctx.fillStyle = 'rgba(24,12,4,0.18)';
  ctx.beginPath(); ctx.ellipse(x + SHAD.x*15*s, y + 3.6*s, 17*s, 5.4*s, 0.32, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(24,12,4,0.36)';
  ctx.beginPath(); ctx.ellipse(x + SHAD.x*4*s, y + 2, 11.4*s, 4.1*s, 0.32, 0, Math.PI*2); ctx.fill();

  if (o.cape){
    ctx.fillStyle = o.cape;
    ctx.beginPath();
    ctx.moveTo(x - 7*s, y0 - 13*s);
    ctx.quadraticCurveTo(x - 14*s - legSwing*0.4, y0 - 4*s, x - 8*s - legSwing*0.6, y0 + 1*s);
    ctx.lineTo(x + 6*s - legSwing*0.6, y0 + 1*s);
    ctx.quadraticCurveTo(x + 8*s, y0 - 6*s, x + 6*s, y0 - 13*s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.8*s; ctx.stroke();
  }

  ctx.strokeStyle = ink; ctx.lineWidth = 4.8*s;
  ctx.beginPath();
  ctx.moveTo(x - 2.6*s, y0 - 11*s); ctx.lineTo(x - 2.6*s - legSwing, y0);
  ctx.moveTo(x + 2.6*s, y0 - 11*s); ctx.lineTo(x + 2.6*s + legSwing, y0);
  ctx.stroke();
  ctx.strokeStyle = o.flash ? '#fff' : '#4a3626';
  ctx.lineWidth = 2.4*s;
  ctx.beginPath();
  ctx.moveTo(x - 2.6*s, y0 - 11*s); ctx.lineTo(x - 2.6*s - legSwing*0.9, y0 - 1.5*s);
  ctx.moveTo(x + 2.6*s, y0 - 11*s); ctx.lineTo(x + 2.6*s + legSwing*0.9, y0 - 1.5*s);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 7*s + dx, y0 - 12.5*s);
  ctx.lineTo(x + 7*s + dx, y0 - 12.5*s);
  ctx.lineTo(x + 8.4*s + dx*1.7, y0 - 1.5*s);
  ctx.quadraticCurveTo(x + dx*1.7, y0 + 2.6*s, x - 8.4*s + dx*1.7, y0 - 1.5*s);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2.2*s; ctx.stroke();
  if (!o.flash){
    // نور جانبي على الكتف الشمال وظل على اليمين
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 7*s + dx, y0 - 12.5*s);
    ctx.lineTo(x + 7*s + dx, y0 - 12.5*s);
    ctx.lineTo(x + 8.4*s + dx*1.7, y0 - 1.5*s);
    ctx.quadraticCurveTo(x + dx*1.7, y0 + 2.6*s, x - 8.4*s + dx*1.7, y0 - 1.5*s);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,240,200,0.17)';
    ctx.beginPath();
    ctx.moveTo(x - 10*s + dx, y0 - 14*s);
    ctx.lineTo(x - 2.2*s + dx, y0 - 14*s);
    ctx.lineTo(x - 1.2*s + dx, y0 + 4*s);
    ctx.lineTo(x - 11*s + dx, y0 + 4*s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(34,16,5,0.15)';
    ctx.beginPath();
    ctx.moveTo(x + 3.2*s + dx, y0 - 14*s);
    ctx.lineTo(x + 10*s + dx, y0 - 14*s);
    ctx.lineTo(x + 11*s + dx, y0 + 4*s);
    ctx.lineTo(x + 2*s + dx, y0 + 4*s);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 7*s + dx, y0 - 12.5*s);
  ctx.lineTo(x + 7*s + dx, y0 - 12.5*s);
  ctx.lineTo(x + 8.4*s + dx*1.7, y0 - 1.5*s);
  ctx.quadraticCurveTo(x + dx*1.7, y0 + 2.6*s, x - 8.4*s + dx*1.7, y0 - 1.5*s);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(x - 10*s + dx, y0 - 3.4*s);
  ctx.lineTo(x + 10*s + dx, y0 - 11.4*s);
  ctx.lineTo(x + 10*s + dx, y0 - 8.2*s);
  ctx.lineTo(x - 10*s + dx, y0 - 0.2*s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(x + dx*1.4, y0 - 12.2*s, 7.4*s, 2.6*s, 0, 0, Math.PI*2);
  ctx.fill();

  const headX = x + dx*1.9, headY = y0 - 19.4*s;
  ctx.fillStyle = o.flash ? '#fff' : (o.skin || '#5c3d26');
  ctx.beginPath(); ctx.arc(headX, headY, 4.9*s, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.9*s; ctx.stroke();
  if (!o.flash){
    // ضوء على نص الوش الشمال
    ctx.fillStyle = 'rgba(255,236,196,0.22)';
    ctx.beginPath();
    ctx.arc(headX - 1.5*s, headY - 0.6*s, 4.2*s, Math.PI*0.82, Math.PI*1.68);
    ctx.fill();
  }
  const helm = o.helm || 'wrap';
  ctx.fillStyle = accent;
  ctx.strokeStyle = ink; ctx.lineWidth = 1.7*s;
  if (helm === 'point'){
    ctx.beginPath();
    ctx.moveTo(headX-6.4*s, headY-1.2*s);
    ctx.lineTo(headX-2.6*s, headY-9.6*s);
    ctx.lineTo(headX+1.2*s, headY-14.2*s);
    ctx.lineTo(headX+3.8*s, headY-9.0*s);
    ctx.lineTo(headX+6.4*s, headY-1.2*s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!o.flash){
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,246,214,0.30)';
      ctx.beginPath();
      ctx.moveTo(headX-7*s, headY-16*s); ctx.lineTo(headX+0.4*s, headY-16*s);
      ctx.lineTo(headX+0.4*s, headY+2*s); ctx.lineTo(headX-7*s, headY+2*s);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else if (helm === 'hood'){
    ctx.beginPath();
    ctx.moveTo(headX-7*s, headY+1.8*s);
    ctx.quadraticCurveTo(headX-7.6*s, headY-9.4*s, headX, headY-10*s);
    ctx.quadraticCurveTo(headX+7.6*s, headY-9.4*s, headX+7*s, headY+1.8*s);
    ctx.quadraticCurveTo(headX+3*s, headY-2.2*s, headX-3*s, headY-2.2*s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (helm === 'horned'){
    ctx.beginPath();
    ctx.ellipse(headX, headY-2.9*s, 5.9*s, 2.9*s, 0, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.2*s;
    ctx.beginPath();
    ctx.moveTo(headX-5.2*s, headY-3.8*s);
    ctx.quadraticCurveTo(headX-10.4*s, headY-8*s, headX-8.6*s, headY-13*s);
    ctx.moveTo(headX+5.2*s, headY-3.8*s);
    ctx.quadraticCurveTo(headX+10.4*s, headY-8*s, headX+8.6*s, headY-13*s);
    ctx.stroke();
  } else if (helm === 'crest'){
    ctx.beginPath();
    ctx.ellipse(headX, headY-2.9*s, 5.9*s, 2.9*s, 0, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(headX-1.6*s, headY-4.4*s);
    ctx.quadraticCurveTo(headX+0.6*s, headY-13.4*s, headX+6.4*s, headY-9.8*s);
    ctx.quadraticCurveTo(headX+3*s, headY-6*s, headX+2.6*s, headY-4*s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(headX, headY - 2.9*s, 5.9*s, 2.9*s, 0, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
  }
  if (o.plume){
    ctx.fillStyle = o.plumeCol || '#f2e6c0';
    ctx.beginPath();
    ctx.moveTo(headX+0.4*s, headY-7.4*s);
    ctx.quadraticCurveTo(headX-3.4*s, headY-12.4*s, headX+0.6*s, headY-15*s);
    ctx.quadraticCurveTo(headX+3.4*s, headY-11.4*s, headX+2.2*s, headY-7.4*s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.2*s; ctx.stroke();
  }
  if (!o.flash){
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath();
    ctx.arc(headX + Math.cos(face)*2.6*s, headY + 0.6*s + Math.sin(face)*1.4*s, 1.25*s, 0, Math.PI*2);
    ctx.fill();
  }

  const armA = face + (swing !== 0 ? lerp(-1.45, 1.35, swing) : 1.15);
  const hx = x + Math.cos(armA)*8.5*s, hy = y0 - 11.5*s + Math.sin(armA)*7*s;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(armA);
  const w = o.weapon || 'sword';
  const metal = o.flash ? '#fff' : (o.metal || '#dcd6c4');
  if (w === 'spear'){
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 2.6*s;
    ctx.beginPath(); ctx.moveTo(-9*s,0); ctx.lineTo(23*s,0); ctx.stroke();
    ctx.fillStyle = metal;
    ctx.beginPath(); ctx.moveTo(26*s,0); ctx.lineTo(17*s,-3.4*s); ctx.lineTo(17*s,3.4*s); ctx.closePath(); ctx.fill();
  } else if (w === 'axe'){
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 2.8*s;
    ctx.beginPath(); ctx.moveTo(-5*s,0); ctx.lineTo(15*s,0); ctx.stroke();
    ctx.fillStyle = metal;
    ctx.beginPath(); ctx.moveTo(15*s,-8*s); ctx.lineTo(22*s,-1*s); ctx.lineTo(22*s,4*s); ctx.lineTo(15*s,7*s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.6*s; ctx.stroke();
  } else if (w === 'great'){
    ctx.strokeStyle = '#5a3f26'; ctx.lineWidth = 3.4*s;
    ctx.beginPath(); ctx.moveTo(-6*s,0); ctx.lineTo(6*s,0); ctx.stroke();
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(6*s,-4.4*s); ctx.lineTo(30*s,-5.4*s); ctx.lineTo(36*s,0); ctx.lineTo(30*s,5.4*s); ctx.lineTo(6*s,4.4*s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.8*s; ctx.stroke();
  } else if (w === 'bow'){
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 2.4*s;
    ctx.beginPath(); ctx.arc(0,0,9.5*s,-1.15,1.15); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,230,200,0.65)'; ctx.lineWidth = 1*s;
    ctx.beginPath();
    ctx.moveTo(9.5*s*Math.cos(-1.15), 9.5*s*Math.sin(-1.15));
    ctx.lineTo(9.5*s*Math.cos(1.15), 9.5*s*Math.sin(1.15));
    ctx.stroke();
  } else if (w === 'shield'){
    ctx.fillStyle = o.flash ? '#fff' : '#6d5a44';
    ctx.beginPath(); ctx.ellipse(3*s,0,4.6*s,8.5*s,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.8*s; ctx.stroke();
    if (o.emblem) drawEmblem(3*s, 0, 3.4*s, o.emblem, o.flash ? '#fff' : '#e8dcc0');
    ctx.strokeStyle = metal; ctx.lineWidth = 2.2*s;
    ctx.beginPath(); ctx.moveTo(7*s,0); ctx.lineTo(21*s,-2*s); ctx.stroke();
  } else {
    ctx.strokeStyle = '#5a3f26'; ctx.lineWidth = 2.6*s;
    ctx.beginPath(); ctx.moveTo(-4*s,0); ctx.lineTo(4*s,0); ctx.stroke();
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(4*s,-2.6*s);
    ctx.quadraticCurveTo(14*s,-5.8*s, 21*s,-1.6*s);
    ctx.quadraticCurveTo(14*s,-1*s, 4*s,2.6*s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.5*s; ctx.stroke();
  }
  ctx.restore();

  if (swing > 0 && swing < 1){
    const R1 = 36*s, R2 = 27*s;
    const head = face - 1.15 + swing*2.3;
    const tail = head - 0.95;
    ctx.save();
    ctx.globalAlpha = (1 - Math.abs(swing-0.5)*2)*0.6;
    ctx.beginPath();
    ctx.arc(x, y0 - 11*s, R1, tail, head);
    ctx.arc(x, y0 - 11*s, R2, head, tail, true);
    ctx.closePath();
    ctx.fillStyle = o.slashCol || 'rgba(255,240,200,0.85)';
    ctx.fill();
    ctx.globalAlpha *= 0.55;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8*s;
    ctx.beginPath(); ctx.arc(x, y0 - 11*s, R1, tail, head); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawEmblem(cx, cy, r, kind, col){
  ctx.fillStyle = col;
  if (kind === 'eye'){
    ctx.beginPath(); ctx.ellipse(cx, cy, r*1.25, r*0.72, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1a1208';
    ctx.beginPath(); ctx.arc(cx, cy, r*0.4, 0, Math.PI*2); ctx.fill();
  } else if (kind === 'palm'){
    ctx.fillRect(cx-r*0.22, cy-r*0.3, r*0.44, r*1.5);
    for (let i=-1;i<=1;i++){
      ctx.beginPath();
      ctx.moveTo(cx, cy-r*0.4);
      ctx.quadraticCurveTo(cx+i*r*1.2, cy-r*1.6, cx+i*r*1.7, cy-r*0.4);
      ctx.quadraticCurveTo(cx+i*r*0.7, cy-r*0.7, cx, cy-r*0.4);
      ctx.fill();
    }
  } else if (kind === 'flame'){
    ctx.beginPath();
    ctx.moveTo(cx, cy-r*1.6);
    ctx.quadraticCurveTo(cx+r*1.2, cy-r*0.1, cx, cy+r*1.2);
    ctx.quadraticCurveTo(cx-r*1.2, cy-r*0.1, cx, cy-r*1.6);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy-r*1.5); ctx.lineTo(cx+r*1.15, cy); ctx.lineTo(cx, cy+r*1.5); ctx.lineTo(cx-r*1.15, cy);
    ctx.closePath(); ctx.fill();
  }
}

function drawCorpse(e){
  const s = FOES[e.type].size * 1.1;
  const k = Math.min(1, e.dieT/0.26);
  const fade = e.dieT > 3.6 ? Math.max(0, 1-(e.dieT-3.6)/1.0) : 1;
  const tilt = (e.dieRot > 0 ? 0.14 : -0.14);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(34,14,8,'+(0.36*k)+')';
  ctx.beginPath(); ctx.ellipse(e.x, e.y+1, 26*s, 8*s, tilt, 0, Math.PI*2); ctx.fill();
  ctx.translate(e.x, e.y - 2*s);
  ctx.rotate(tilt);
  ctx.scale(s*(0.85+0.15*k), s);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(9,-1); ctx.lineTo(23,-5); ctx.moveTo(9,1); ctx.lineTo(22,4); ctx.stroke();
  ctx.fillStyle = e.type === 'boss' ? '#3a3542' : e.z.accent;
  ctx.beginPath(); ctx.ellipse(0,-1,15,6.5,0,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#140c06'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-3,-2); ctx.lineTo(-13,-8); ctx.stroke();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath(); ctx.arc(-17,-3,5.4,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = e.z.accent2;
  ctx.beginPath(); ctx.ellipse(-17,-5,5.6,2.6,0,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#140c06'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(10,8); ctx.lineTo(28,11); ctx.stroke();
  ctx.restore();
}

function drawDragon(e){
  const flash = e.hitFlash > 0;
  const flying = !!e.phase2;
  const flap = Math.sin(e.flap || 0);
  const dir = Math.cos(e.face) >= 0 ? 1 : -1;
  const yOff = flying ? -46 + flap*6 : 0;
  const ink = '#150c08';
  const body = flash ? '#fff6e8' : '#4a2f24';
  const body2 = flash ? '#ffe9d0' : '#664032';
  const mem  = flash ? '#ffd9b8' : '#7d2a16';
  const mem2 = flash ? '#ffffff' : '#b8431c';
  const bone = flash ? '#ffffff' : '#e2d6b8';
  const breathing = (e.state === 'breath') || (e.state === 'windup' && e.atkKind === 'breath');
  const mouthX = e.x + dir*112, mouthY = e.y + yOff - 84;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(e.x, e.y+6, 72, 20, 0, 0, Math.PI*2); ctx.fill();
  ctx.translate(e.x, e.y + yOff);
  ctx.scale(dir, 1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const wu = 40 + flap*24;
  ctx.fillStyle = mem;
  ctx.strokeStyle = ink; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-2,-58);
  ctx.quadraticCurveTo(-42,-124-wu, -106,-94-wu*0.6);
  ctx.quadraticCurveTo(-72,-70, -18,-44);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,10,6,0.45)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-8,-56); ctx.lineTo(-98,-90-wu*0.6);
  ctx.moveTo(-10,-50); ctx.lineTo(-78,-68-wu*0.4);
  ctx.stroke();

  ctx.strokeStyle = body; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.moveTo(-30,-42); ctx.quadraticCurveTo(-76,-34, -100,-54 + flap*4); ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-98,-52+flap*4); ctx.lineTo(-120,-62+flap*4); ctx.stroke();
  ctx.fillStyle = mem2;
  ctx.beginPath();
  ctx.moveTo(-118,-64+flap*4); ctx.lineTo(-140,-82+flap*4); ctx.lineTo(-128,-50+flap*4); ctx.lineTo(-112,-54+flap*4);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = body; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(16,-34); ctx.lineTo(24,-4); ctx.moveTo(-18,-34); ctx.lineTo(-26,-4); ctx.stroke();
  ctx.strokeStyle = bone; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(24,-4); ctx.lineTo(37,0); ctx.moveTo(24,-4); ctx.lineTo(34,-9);
  ctx.moveTo(-26,-4); ctx.lineTo(-13,0); ctx.moveTo(-26,-4); ctx.lineTo(-16,-9);
  ctx.stroke();

  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(-4,-46, 42, 27, -0.08, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = body2;
  ctx.beginPath(); ctx.ellipse(-8,-58, 30, 12, -0.14, 0, Math.PI*2); ctx.fill();

  ctx.fillStyle = mem2;
  for (let i=0;i<4;i++){
    const bx = -34 + i*14, by = -68 + i*3;
    ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(bx+6,by-15); ctx.lineTo(bx+12,by); ctx.closePath(); ctx.fill();
  }

  ctx.strokeStyle = body; ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(16,-58); ctx.quadraticCurveTo(46,-94, 72,-100); ctx.stroke();
  ctx.strokeStyle = body2; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(22,-64); ctx.quadraticCurveTo(46,-96, 70,-102); ctx.stroke();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(58,-110);
  ctx.quadraticCurveTo(98,-110, 122,-96);
  ctx.lineTo(114,-76);
  ctx.quadraticCurveTo(86,-70, 62,-80);
  ctx.closePath();
  ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke();

  const jaw = breathing ? 1 : 0;
  ctx.save();
  ctx.translate(96,-79); ctx.rotate(jaw*0.45);
  ctx.fillStyle = body2;
  ctx.beginPath(); ctx.moveTo(-14,0); ctx.lineTo(18,2); ctx.lineTo(12,10); ctx.lineTo(-14,8); ctx.closePath();
  ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.restore();

  ctx.fillStyle = bone;
  ctx.beginPath(); ctx.moveTo(70,-106); ctx.lineTo(44,-132); ctx.lineTo(78,-114); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(92,-108); ctx.lineTo(74,-140); ctx.lineTo(102,-114); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(72,-79); ctx.lineTo(112,-76); ctx.stroke();
  ctx.fillStyle = '#ffcf6b';
  ctx.beginPath(); ctx.ellipse(92,-98, 5.4, 3.6, -0.2, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#2a0a04';
  ctx.beginPath(); ctx.ellipse(93,-98, 1.8, 2.6, 0, 0, Math.PI*2); ctx.fill();

  ctx.fillStyle = mem2;
  ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-8,-50);
  ctx.quadraticCurveTo(-2,-116-flap*14, 46,-100-flap*8);
  ctx.quadraticCurveTo(28,-70, 4,-42);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.restore();

  if (e.state === 'windup' && e.atkKind === 'breath'){
    const k = clamp(e.st/0.85, 0, 1);
    ctx.save();
    ctx.globalAlpha = 0.12 + 0.20*k;
    ctx.fillStyle = '#ff5a2a';
    ctx.beginPath();
    ctx.moveTo(e.x, mouthY);
    ctx.arc(e.x, mouthY, 280, e.face-0.42, e.face+0.42);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (e.state === 'breath'){
    ctx.save();
    const len = 300;
    // القمع الخارجي
    const g1 = ctx.createRadialGradient(mouthX, mouthY, 6, mouthX, mouthY, len);
    g1.addColorStop(0,'rgba(255,246,205,0.92)');
    g1.addColorStop(0.18,'rgba(255,196,80,0.78)');
    g1.addColorStop(0.5,'rgba(240,96,26,0.5)');
    g1.addColorStop(1,'rgba(120,20,5,0)');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.moveTo(mouthX, mouthY);
    const wob = Math.sin(G.t*16)*0.03;
    ctx.arc(mouthX, mouthY, len, e.face-0.42+wob, e.face+0.42+wob);
    ctx.closePath(); ctx.fill();
    // القلب السخن
    const g2 = ctx.createRadialGradient(mouthX, mouthY, 4, mouthX, mouthY, len*0.55);
    g2.addColorStop(0,'rgba(255,255,230,0.95)');
    g2.addColorStop(0.5,'rgba(255,214,110,0.6)');
    g2.addColorStop(1,'rgba(255,120,30,0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(mouthX, mouthY);
    ctx.arc(mouthX, mouthY, len*0.55, e.face-0.24, e.face+0.24);
    ctx.closePath(); ctx.fill();
    // كتل لهب متحركة
    ctx.globalCompositeOperation = 'lighter';
    for (let i=0;i<9;i++){
      const ph = (G.t*2.6 + i*0.37) % 1;
      const d = 24 + ph*len*0.95;
      const off = Math.sin(G.t*9 + i*2.1) * (10 + ph*46);
      const bx = mouthX + Math.cos(e.face)*d - Math.sin(e.face)*off;
      const by = mouthY + Math.sin(e.face)*d + Math.cos(e.face)*off;
      const rr = (8 + ph*22) * (1 - ph*0.35);
      const fg = ctx.createRadialGradient(bx,by,1,bx,by,rr);
      fg.addColorStop(0,'rgba(255,225,140,'+(0.55*(1-ph*0.7))+')');
      fg.addColorStop(1,'rgba(220,70,10,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(bx,by,rr,0,Math.PI*2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // دخان على الطرف
    for (let i=0;i<3;i++){
      const ph = ((G.t*0.9 + i*0.33) % 1);
      const d = len*0.75 + ph*70;
      const bx = mouthX + Math.cos(e.face)*d, by = mouthY + Math.sin(e.face)*d;
      ctx.fillStyle = 'rgba(60,34,26,'+(0.18*(1-ph))+')';
      ctx.beginPath(); ctx.arc(bx + Math.sin(G.t+i)*10, by - ph*26, 16+ph*26, 0, Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawProp(pr){
  ctx.save();
  if (pr.k === 'palm'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pr.x+4*s, pr.y+1, 14*s, 4*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 5*s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.quadraticCurveTo(pr.x+3*s, pr.y-22*s, pr.x+8*s, pr.y-42*s); ctx.stroke();
    const topX = pr.x+8*s, topY = pr.y-42*s;
    for (let i=0;i<6;i++){
      const a = -Math.PI/2 + (i-2.5)*0.5;
      const L = (i===0||i===5) ? 18 : 26;
      ctx.fillStyle = i%2 ? '#2f4a24' : '#3b5c2b';
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX+Math.cos(a)*L*0.6*s, topY+Math.sin(a)*L*0.6*s-8*s,
                           topX+Math.cos(a)*L*s, topY+Math.sin(a)*L*s*0.8+6*s);
      ctx.quadraticCurveTo(topX+Math.cos(a)*L*0.45*s, topY+Math.sin(a)*L*0.45*s+3*s, topX, topY);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a2c';
    ctx.beginPath(); ctx.arc(topX, topY+2*s, 3*s, 0, Math.PI*2); ctx.fill();
  } else if (pr.k === 'rock'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(pr.x+2, pr.y+1, s*1.05, s*0.35, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#4a3421';
    ctx.beginPath();
    ctx.moveTo(pr.x-s, pr.y);
    ctx.lineTo(pr.x-s*0.62, pr.y-s*0.92);
    ctx.lineTo(pr.x+s*0.08, pr.y-s*1.18);
    ctx.lineTo(pr.x+s*0.8, pr.y-s*0.52);
    ctx.lineTo(pr.x+s, pr.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7d5b39';
    ctx.beginPath();
    ctx.moveTo(pr.x-s*0.62, pr.y-s*0.92);
    ctx.lineTo(pr.x+s*0.08, pr.y-s*1.18);
    ctx.lineTo(pr.x+s*0.36, pr.y-s*0.66);
    ctx.lineTo(pr.x-s*0.4, pr.y-s*0.5);
    ctx.closePath(); ctx.fill();
    if (pr.hp === 1){
      // شقوق بعد أول ضربة
      ctx.strokeStyle = 'rgba(24,16,9,0.85)'; ctx.lineWidth = Math.max(2.5, s*0.16);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pr.x-s*0.55, pr.y-s*0.58);
      ctx.lineTo(pr.x-s*0.12, pr.y-s*0.8);
      ctx.lineTo(pr.x+s*0.25, pr.y-s*0.4);
      ctx.moveTo(pr.x-s*0.12, pr.y-s*0.8);
      ctx.lineTo(pr.x-s*0.05, pr.y-s*0.12);
      ctx.moveTo(pr.x+s*0.25, pr.y-s*0.4);
      ctx.lineTo(pr.x+s*0.5, pr.y-s*0.16);
      ctx.stroke();
    }
    if (pr.hp != null && G.player){
      const dp = Math.hypot(pr.x-G.player.x, pr.y-G.player.y);
      if (dp < 155){
        // لمعة صغيرة بتقول إن الصخرة بتتكسر
        const gl = 0.30 + 0.38*Math.abs(Math.sin(G.t*3.4 + pr.x*0.07));
        ctx.fillStyle = 'rgba(255,228,150,'+gl.toFixed(3)+')';
        ctx.beginPath(); ctx.arc(pr.x+pr.s*0.42, pr.y-pr.s*0.92, 2.4, 0, Math.PI*2); ctx.fill();
      }
    }
  } else if (pr.k === 'pebble' || pr.k === 'rubble'){
    const s = pr.s;
    ctx.fillStyle = pr.k === 'rubble' ? '#8a7a5e' : '#6a5236';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y, s, s*0.65, 0.4, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,210,0.18)';
    ctx.beginPath(); ctx.ellipse(pr.x-s*0.2, pr.y-s*0.2, s*0.45, s*0.28, 0.4, 0, Math.PI*2); ctx.fill();
  } else if (pr.k === 'grass'){
    const s = pr.s;
    ctx.strokeStyle = '#5d7a35'; ctx.lineWidth = 2.2*s; ctx.lineCap = 'round';
    for (let i=-2;i<=2;i++){
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y);
      ctx.quadraticCurveTo(pr.x+i*4*s, pr.y-8*s, pr.x+i*7*s, pr.y-15*s);
      ctx.stroke();
    }
  } else if (pr.k === 'spike'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+1, 14*s, 4*s, 0, 0, Math.PI*2); ctx.fill();
    for (let i=-1;i<=1;i++){
      const hgt = (i === 0 ? 34 : 21) * s;
      ctx.fillStyle = '#1d1512';
      ctx.beginPath();
      ctx.moveTo(pr.x+i*10*s, pr.y);
      ctx.lineTo(pr.x+i*10*s+4*s, pr.y-hgt);
      ctx.lineTo(pr.x+i*10*s+9*s, pr.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(190,70,40,0.35)';
      ctx.beginPath();
      ctx.moveTo(pr.x+i*10*s+4*s, pr.y-hgt);
      ctx.lineTo(pr.x+i*10*s+9*s, pr.y);
      ctx.lineTo(pr.x+i*10*s+6*s, pr.y);
      ctx.closePath(); ctx.fill();
    }
  } else if (pr.k === 'dead'){
    const s = pr.s;
    ctx.strokeStyle = '#33241a'; ctx.lineWidth = 3.4*s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x-2*s, pr.y-22*s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pr.x-2*s, pr.y-15*s); ctx.lineTo(pr.x-11*s, pr.y-24*s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pr.x-2*s, pr.y-18*s); ctx.lineTo(pr.x+8*s, pr.y-26*s); ctx.stroke();
  } else if (pr.k === 'column'){
    const s = pr.s, hw = 6.5*s, hh = 34*s;
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(pr.x+2, pr.y+1, hw*1.8, 4*s, 0, 0, Math.PI*2); ctx.fill();
    // قاعدة بدرجتين
    ctx.fillStyle = '#6f6148';
    ctx.fillRect(pr.x-hw*1.5, pr.y-5*s, hw*3, 5*s);
    ctx.fillStyle = '#9a8a68';
    ctx.fillRect(pr.x-hw*1.2, pr.y-8.5*s, hw*2.4, 4*s);
    // بدن العمود: لمعة شمال وظل يمين
    ctx.fillStyle = '#8b7a5c';
    ctx.fillRect(pr.x-hw, pr.y-hh, hw*2, hh-8*s);
    ctx.fillStyle = '#a6956f';
    ctx.fillRect(pr.x-hw, pr.y-hh, hw*0.9, hh-8*s);
    ctx.fillStyle = '#655840';
    ctx.fillRect(pr.x+hw*0.25, pr.y-hh, hw*0.75, hh-8*s);
    // خدد رأسية
    ctx.strokeStyle = 'rgba(58,48,32,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pr.x-hw*0.25, pr.y-hh+4*s); ctx.lineTo(pr.x-hw*0.25, pr.y-9*s);
    ctx.moveTo(pr.x+hw*0.45, pr.y-hh+4*s); ctx.lineTo(pr.x+hw*0.45, pr.y-9*s);
    ctx.stroke();
    // تاج: رقبة + بلاطة
    ctx.fillStyle = '#9c8b66';
    ctx.fillRect(pr.x-hw*1.15, pr.y-hh-2*s, hw*2.3, 3.5*s);
    ctx.fillStyle = '#b3a17a';
    ctx.fillRect(pr.x-hw*1.45, pr.y-hh-7*s, hw*2.9, 5.4*s);
    ctx.fillStyle = '#c9a25e';
    ctx.fillRect(pr.x-hw*1.45, pr.y-hh-7*s, hw*2.9, 1.4*s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(pr.x-hw*1.45, pr.y-hh-1.8*s, hw*2.9, 1.8*s);
  } else if (pr.k === 'stump'){
    // عمود مكسور
    const s = pr.s, hw = 6.5*s, hh = (13 + hash2(pr.x|0, pr.y|0)*9)*s;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pr.x+2, pr.y+1, hw*1.7, 3.6*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#6f6148';
    ctx.fillRect(pr.x-hw*1.4, pr.y-4.5*s, hw*2.8, 4.5*s);
    ctx.fillStyle = '#8b7a5c';
    ctx.beginPath();
    ctx.moveTo(pr.x-hw, pr.y-4*s);
    ctx.lineTo(pr.x-hw, pr.y-hh);
    ctx.lineTo(pr.x-hw*0.2, pr.y-hh-4*s);
    ctx.lineTo(pr.x+hw*0.5, pr.y-hh+1*s);
    ctx.lineTo(pr.x+hw, pr.y-hh-3*s);
    ctx.lineTo(pr.x+hw, pr.y-4*s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a6956f';
    ctx.fillRect(pr.x-hw, pr.y-hh, hw*0.8, hh-4*s);
    ctx.fillStyle = '#655840';
    ctx.fillRect(pr.x+hw*0.35, pr.y-hh, hw*0.65, hh-4*s);
  } else if (pr.k === 'drum'){
    // جزء عمود واقع على الأرض
    const s = pr.s, r = 7*s, len = 20*s;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath(); ctx.ellipse(pr.x+3, pr.y+2, len*0.6, r*0.55, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#8b7a5c';
    ctx.beginPath();
    ctx.moveTo(pr.x-len*0.5, pr.y);
    ctx.lineTo(pr.x-len*0.42, pr.y-r*0.85);
    ctx.lineTo(pr.x+len*0.5, pr.y-r*0.6);
    ctx.lineTo(pr.x+len*0.5, pr.y+r*0.1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a6956f';
    ctx.beginPath(); ctx.ellipse(pr.x-len*0.46, pr.y-r*0.45, r*0.35, r*0.6, 0.2, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(58,48,32,0.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(pr.x-len*0.1, pr.y-r*0.78); ctx.lineTo(pr.x-len*0.1, pr.y-r*0.05); ctx.stroke();
  } else if (pr.k === 'throne'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(224,164,75,'+(0.16+0.08*Math.sin(G.t*1.6))+')';
    ctx.beginPath(); ctx.arc(pr.x, pr.y-26*s, 46*s, 0, Math.PI*2); ctx.fill();
    // دِكّة بثلاث درجات
    for (let k=3;k>=1;k--){
      const w = 54*s + k*15*s, y = pr.y + 6*s + k*7*s;
      ctx.fillStyle = k===1 ? '#8d7a58' : (k===2 ? '#7d6b4c' : '#6d5c41');
      ctx.fillRect(pr.x-w, y, w*2, 8*s);
      ctx.fillStyle = 'rgba(255,240,205,0.10)';
      ctx.fillRect(pr.x-w, y, w*2, 2*s);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(pr.x-w, y+8*s, w*2, 3*s);
    }
    ctx.fillStyle = '#241a12';
    ctx.beginPath();
    ctx.moveTo(pr.x-34*s, pr.y+10*s);
    ctx.lineTo(pr.x-34*s, pr.y-40*s);
    ctx.lineTo(pr.x-18*s, pr.y-18*s);
    ctx.lineTo(pr.x, pr.y-62*s);
    ctx.lineTo(pr.x+18*s, pr.y-18*s);
    ctx.lineTo(pr.x+34*s, pr.y-40*s);
    ctx.lineTo(pr.x+34*s, pr.y+10*s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e0a44b'; ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(224,164,75,0.5)';
    ctx.beginPath(); ctx.arc(pr.x, pr.y-30*s, 7*s, 0, Math.PI*2); ctx.fill();
  } else if (pr.k === 'tent'){
    const s = pr.s, z = ZONES[pr.z];
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+2, 30*s, 8*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = z.accent;
    ctx.beginPath();
    ctx.moveTo(pr.x-28*s, pr.y);
    ctx.lineTo(pr.x, pr.y-38*s);
    ctx.lineTo(pr.x+28*s, pr.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y-38*s);
    ctx.lineTo(pr.x+28*s, pr.y);
    ctx.lineTo(pr.x+4*s, pr.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#160e07';
    ctx.beginPath();
    ctx.moveTo(pr.x-7*s, pr.y);
    ctx.lineTo(pr.x, pr.y-17*s);
    ctx.lineTo(pr.x+7*s, pr.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = z.accent2; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pr.x-28*s, pr.y); ctx.lineTo(pr.x, pr.y-38*s); ctx.lineTo(pr.x+28*s, pr.y); ctx.stroke();
    ctx.fillStyle = z.accent2;
    drawEmblem(pr.x, pr.y-24*s, 4.5*s, z.emblem, z.accent2);
  } else if (pr.k === 'dune'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(96,62,26,0.10)';
    ctx.beginPath(); ctx.ellipse(pr.x+10*s, pr.y+6*s, 130*s, 30*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,226,170,0.16)';
    ctx.beginPath(); ctx.ellipse(pr.x-14*s, pr.y-6*s, 104*s, 20*s, -0.05, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(96,62,26,0.22)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pr.x-116*s, pr.y+6*s);
    ctx.quadraticCurveTo(pr.x-16*s, pr.y-26*s, pr.x+112*s, pr.y-2*s);
    ctx.stroke();
  } else if (pr.k === 'reed'){
    const s = pr.s;
    ctx.strokeStyle = '#6b7a3a'; ctx.lineWidth = 2*s; ctx.lineCap = 'round';
    for (let i=-2;i<=2;i++){
      ctx.beginPath();
      ctx.moveTo(pr.x+i*3*s, pr.y);
      ctx.quadraticCurveTo(pr.x+i*6*s, pr.y-12*s, pr.x+i*10*s+Math.sin(G.t*1.2+i)*2, pr.y-22*s);
      ctx.stroke();
    }
  } else if (pr.k === 'stake'){
    const s = pr.s;
    ctx.fillStyle = '#4a3620';
    ctx.beginPath();
    ctx.moveTo(pr.x-4*s, pr.y);
    ctx.lineTo(pr.x-3*s, pr.y-26*s);
    ctx.lineTo(pr.x, pr.y-32*s);
    ctx.lineTo(pr.x+3*s, pr.y-26*s);
    ctx.lineTo(pr.x+4*s, pr.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,200,0.12)';
    ctx.fillRect(pr.x-2.6*s, pr.y-24*s, 2*s, 22*s);
    ctx.strokeStyle = 'rgba(30,20,12,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pr.x-4*s, pr.y-18*s); ctx.lineTo(pr.x+4*s, pr.y-14*s); ctx.stroke();
  } else if (pr.k === 'standard'){
    const s = pr.s, z = ZONES[pr.z];
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+2, 12*s, 4*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 4*s;
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x, pr.y-76*s); ctx.stroke();
    ctx.fillStyle = z.accent2;
    ctx.beginPath(); ctx.arc(pr.x, pr.y-78*s, 3.6*s, 0, Math.PI*2); ctx.fill();
    const sway = Math.sin(G.t*1.5 + pr.x*0.01)*3*s;
    ctx.fillStyle = z.accent;
    ctx.beginPath();
    ctx.moveTo(pr.x+1*s, pr.y-72*s);
    ctx.quadraticCurveTo(pr.x+22*s, pr.y-70*s+sway, pr.x+30*s, pr.y-56*s+sway);
    ctx.lineTo(pr.x+30*s, pr.y-30*s+sway);
    ctx.quadraticCurveTo(pr.x+20*s, pr.y-38*s+sway, pr.x+1*s, pr.y-40*s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.stroke();
    drawEmblem(pr.x+16*s, pr.y-52*s+sway*0.7, 6.4*s, z.emblem, z.accent2);
  } else if (pr.k === 'tower'){
    const s = pr.s, z = ZONES[pr.z];
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+2, 27*s, 8*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 4.2*s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x-18*s, pr.y); ctx.lineTo(pr.x-10*s, pr.y-58*s);
    ctx.moveTo(pr.x+18*s, pr.y); ctx.lineTo(pr.x+10*s, pr.y-58*s);
    ctx.stroke();
    ctx.lineWidth = 2.6*s;
    ctx.beginPath();
    ctx.moveTo(pr.x-15*s, pr.y-30*s); ctx.lineTo(pr.x+15*s, pr.y-24*s);
    ctx.moveTo(pr.x+15*s, pr.y-34*s); ctx.lineTo(pr.x-15*s, pr.y-40*s);
    ctx.stroke();
    ctx.fillStyle = '#6b4f30';
    ctx.fillRect(pr.x-23*s, pr.y-66*s, 46*s, 9*s);
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.strokeRect(pr.x-23*s, pr.y-66*s, 46*s, 9*s);
    ctx.fillStyle = z.accent2;
    ctx.beginPath(); ctx.arc(pr.x+1*s, pr.y-73*s, 4.2*s, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = z.accent;
    ctx.fillRect(pr.x-3.6*s, pr.y-70*s, 7.4*s, 8*s);
    ctx.fillStyle = z.accent;
    ctx.beginPath();
    ctx.moveTo(pr.x-27*s, pr.y-80*s); ctx.lineTo(pr.x, pr.y-96*s); ctx.lineTo(pr.x+27*s, pr.y-80*s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = z.accent2;
    drawEmblem(pr.x, pr.y-84*s, 4.6*s, z.emblem, z.accent2);
  } else if (pr.k === 'rack'){
    const s = pr.s;
    ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 3.4*s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x-16*s, pr.y); ctx.lineTo(pr.x-16*s, pr.y-30*s);
    ctx.moveTo(pr.x+16*s, pr.y); ctx.lineTo(pr.x+16*s, pr.y-30*s);
    ctx.moveTo(pr.x-18*s, pr.y-22*s); ctx.lineTo(pr.x+18*s, pr.y-22*s);
    ctx.stroke();
    ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 2.4*s;
    for (let i=-1;i<=1;i++){
      ctx.beginPath();
      ctx.moveTo(pr.x+i*10*s, pr.y-2*s); ctx.lineTo(pr.x+i*10*s+3*s, pr.y-32*s);
      ctx.stroke();
    }
    ctx.fillStyle = '#6b4f30';
    ctx.fillRect(pr.x-6*s, pr.y-30*s, 12*s, 6*s);
  } else if (pr.k === 'crate'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+1, 15*s, 5*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(pr.x-12*s, pr.y-24*s, 24*s, 24*s);
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2; ctx.strokeRect(pr.x-12*s, pr.y-24*s, 24*s, 24*s);
    ctx.strokeStyle = '#5a3f22'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pr.x-12*s, pr.y-24*s); ctx.lineTo(pr.x+12*s, pr.y);
    ctx.moveTo(pr.x+12*s, pr.y-24*s); ctx.lineTo(pr.x-12*s, pr.y);
    ctx.stroke();
  } else if (pr.k === 'pot'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+1, 13*s, 4.5*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#3a3a40';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y-10*s, 12*s, 10*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#5a5a62';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y-19*s, 12*s, 3.4*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(220,210,190,0.35)'; ctx.lineWidth = 2;
    for (let i=-1;i<=1;i+=2){
      ctx.beginPath();
      ctx.moveTo(pr.x+i*4*s, pr.y-22*s);
      ctx.quadraticCurveTo(pr.x+i*9*s+Math.sin(G.t*1.6+i)*3, pr.y-30*s, pr.x+i*5*s, pr.y-38*s);
      ctx.stroke();
    }
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pr.x-12*s, pr.y); ctx.lineTo(pr.x-6*s, pr.y-6*s);
    ctx.moveTo(pr.x+12*s, pr.y); ctx.lineTo(pr.x+6*s, pr.y-6*s); ctx.stroke();
  } else if (pr.k === 'horse'){
    const s = pr.s, z = ZONES[pr.z];
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+1, 22*s, 6*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3.4*s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x-12*s, pr.y-12*s); ctx.lineTo(pr.x-13*s, pr.y);
    ctx.moveTo(pr.x-6*s, pr.y-12*s); ctx.lineTo(pr.x-6*s, pr.y);
    ctx.moveTo(pr.x+10*s, pr.y-12*s); ctx.lineTo(pr.x+11*s, pr.y);
    ctx.moveTo(pr.x+16*s, pr.y-12*s); ctx.lineTo(pr.x+18*s, pr.y);
    ctx.stroke();
    ctx.fillStyle = '#5a4230';
    ctx.beginPath(); ctx.ellipse(pr.x+2*s, pr.y-18*s, 18*s, 9*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pr.x-14*s, pr.y-22*s);
    ctx.quadraticCurveTo(pr.x-20*s, pr.y-30*s, pr.x-18*s, pr.y-34*s);
    ctx.lineTo(pr.x-12*s, pr.y-33*s);
    ctx.quadraticCurveTo(pr.x-13*s, pr.y-28*s, pr.x-10*s, pr.y-24*s);
    ctx.closePath(); ctx.fillStyle = '#5a4230'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 2.6*s;
    ctx.beginPath(); ctx.moveTo(pr.x+19*s, pr.y-22*s); ctx.quadraticCurveTo(pr.x+26*s, pr.y-16*s, pr.x+24*s, pr.y-8*s); ctx.stroke();
    ctx.fillStyle = z.accent;
    ctx.fillRect(pr.x-2*s, pr.y-26*s, 12*s, 5*s);
  } else if (pr.k === 'bones'){
    const s = pr.s;
    ctx.strokeStyle = '#c9bda0'; ctx.lineWidth = 2.6*s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x-9*s, pr.y-2*s); ctx.lineTo(pr.x+7*s, pr.y+2*s);
    ctx.moveTo(pr.x-6*s, pr.y+2*s); ctx.lineTo(pr.x+9*s, pr.y-2*s);
    ctx.stroke();
    ctx.fillStyle = '#d8ccae';
    ctx.beginPath(); ctx.arc(pr.x-11*s, pr.y-4*s, 3.4*s, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#20140e';
    ctx.beginPath(); ctx.arc(pr.x-12*s, pr.y-4.6*s, 1.1*s, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(pr.x-10*s, pr.y-4.6*s, 1.1*s, 0, Math.PI*2); ctx.fill();
  } else if (pr.k === 'stairs'){
    const s = pr.s;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y, 34*s, 20*s, 0, 0, Math.PI*2); ctx.fill();
    for (let i=0;i<4;i++){
      const w = (32 - i*6)*s;
      ctx.fillStyle = ['#6b5a42','#5a4a36','#483a2a','#2a2018'][i];
      ctx.fillRect(pr.x-w/2, pr.y - 4*s + i*7*s, w, 7*s);
      ctx.strokeStyle = 'rgba(20,12,8,0.7)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(pr.x-w/2, pr.y - 4*s + i*7*s, w, 7*s);
    }
    ctx.strokeStyle = 'rgba(255,150,70,'+(0.3+0.18*Math.sin(G.t*2.4))+')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y, 34*s, 20*s, 0, 0, Math.PI*2); ctx.stroke();
  } else if (pr.k === 'forge'){
    const s = pr.s, x = pr.x, y = pr.y;
    const glow = 0.5 + 0.35*Math.sin(G.t*4.2);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(x, y+3, 34*s, 10*s, 0, 0, Math.PI*2); ctx.fill();
    // هالة النار على الأرض
    const pool = ctx.createRadialGradient(x, y-8*s, 4, x, y-8*s, 46*s);
    pool.addColorStop(0,'rgba(255,140,50,'+(0.45*glow)+')');
    pool.addColorStop(1,'rgba(255,90,20,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(x, y-8*s, 46*s, 22*s, 0, 0, Math.PI*2); ctx.fill();
    // جسم الفرن الحجري
    ctx.fillStyle = '#4c3a29';
    ctx.beginPath();
    ctx.moveTo(x-26*s, y+2*s); ctx.lineTo(x-22*s, y-30*s);
    ctx.lineTo(x+20*s, y-30*s); ctx.lineTo(x+26*s, y+2*s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#170e08'; ctx.lineWidth = 2.4; ctx.stroke();
    // فتحة النار
    const fire = ctx.createRadialGradient(x-2*s, y-12*s, 2, x-2*s, y-12*s, 15*s);
    fire.addColorStop(0,'rgba(255,240,180,'+(0.85*glow+0.15)+')');
    fire.addColorStop(0.5,'rgba(255,140,50,'+(0.8*glow+0.1)+')');
    fire.addColorStop(1,'rgba(150,40,10,0.15)');
    ctx.fillStyle = fire;
    ctx.beginPath(); ctx.ellipse(x-2*s, y-12*s, 14*s, 9*s, 0, 0, Math.PI*2); ctx.fill();
    // جمر
    ctx.fillStyle = 'rgba(255,190,90,'+(0.6+0.3*glow)+')';
    for (let i=0;i<4;i++){
      const bx = x + (-9 + i*6)*s, by = y - (8 + (i%2)*3)*s;
      ctx.beginPath(); ctx.arc(bx, by, 2.4*s, 0, Math.PI*2); ctx.fill();
    }
    // مدخنة
    ctx.fillStyle = '#3b2c1f';
    ctx.fillRect(x+6*s, y-48*s, 12*s, 20*s);
    ctx.strokeStyle = '#170e08'; ctx.lineWidth = 2; ctx.strokeRect(x+6*s, y-48*s, 12*s, 20*s);
    // سندان
    ctx.fillStyle = '#3a3038';
    ctx.fillRect(x+22*s, y-14*s, 7*s, 14*s);
    ctx.beginPath();
    ctx.moveTo(x+14*s, y-19*s); ctx.lineTo(x+38*s, y-19*s); ctx.lineTo(x+34*s, y-13*s);
    ctx.lineTo(x+18*s, y-13*s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0e0a0c'; ctx.lineWidth = 1.8; ctx.stroke();
    // مطرقة مسنودة
    ctx.strokeStyle = '#7a5228'; ctx.lineWidth = 3.2*s;
    ctx.beginPath(); ctx.moveTo(x-20*s, y+1*s); ctx.lineTo(x-13*s, y-20*s); ctx.stroke();
    ctx.fillStyle = '#8f8f98';
    ctx.fillRect(x-19*s, y-28*s, 12*s, 7*s);
    ctx.strokeStyle = '#0e0a0c'; ctx.lineWidth = 1.6; ctx.strokeRect(x-19*s, y-28*s, 12*s, 7*s);
    // شرار ودخان
    if (Math.random() < 0.30)
      G.parts.push({x:x+rnd(-6,6), y:y-46*s, vx:rnd(-6,6), vy:-26, life:1.8, max:1.8, r:rnd(3,7), col:'rgba(150,140,125,0.20)', g:-8});
    if (Math.random() < 0.12)
      spark(x + rnd(-8,8), y-14*s, 1, '#ffb45c', 70, 0.5);
  } else if (pr.k === 'sitting'){
    const s = pr.s, z = ZONES[pr.z];
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y+1, 12*s, 4*s, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = z.accent;
    ctx.beginPath();
    ctx.moveTo(pr.x-7*s, pr.y);
    ctx.lineTo(pr.x-6*s, pr.y-14*s);
    ctx.lineTo(pr.x+6*s, pr.y-14*s);
    ctx.lineTo(pr.x+8*s, pr.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3.4*s;
    ctx.beginPath(); ctx.moveTo(pr.x-5*s, pr.y); ctx.lineTo(pr.x+9*s, pr.y-2*s); ctx.stroke();
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath(); ctx.arc(pr.x, pr.y-18*s, 4.8*s, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = z.accent2;
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y-20*s, 5*s, 2.4*s, 0, 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

function drawBrazier(b){
  ctx.save();
  groundShadow(b.x, b.y, 10, 3.6, 0.22);
  ctx.strokeStyle = '#241a12'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(b.x-7,b.y); ctx.lineTo(b.x,b.y-14); ctx.lineTo(b.x+7,b.y); ctx.stroke();
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath(); ctx.ellipse(b.x, b.y-16, 9, 4.5, 0, 0, Math.PI*2); ctx.fill();
  if (b.used <= 0){
    for (let i=0;i<3;i++){
      const ph = G.t*5 + i*2;
      const hh = 12 + Math.sin(ph)*5;
      ctx.fillStyle = i===0 ? 'rgba(255,210,120,0.95)' : (i===1 ? 'rgba(240,140,50,0.8)' : 'rgba(200,70,30,0.6)');
      ctx.beginPath();
      ctx.moveTo(b.x + Math.sin(ph*1.7)*2, b.y-18-hh);
      ctx.quadraticCurveTo(b.x+6, b.y-18-hh*0.4, b.x, b.y-16);
      ctx.quadraticCurveTo(b.x-6, b.y-18-hh*0.4, b.x + Math.sin(ph*1.7)*2, b.y-18-hh);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBanner(b){
  const z = ZONES[b.z];
  ctx.save();
  groundShadow(b.x, b.y, 7, 3, 0.18);
  ctx.strokeStyle = '#241a12'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y-52); ctx.stroke();
  const sway = Math.sin(G.t*1.6 + b.z)*3;
  ctx.fillStyle = z.accent;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y-52);
  ctx.lineTo(b.x + b.side*26, b.y-50+sway);
  ctx.lineTo(b.x + b.side*26, b.y-24+sway);
  ctx.lineTo(b.x, b.y-26);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = z.accent2;
  ctx.fillRect(b.x + b.side*10, b.y-46, b.side*3, 16);
  ctx.restore();
}

function drawWorldEntities(){
  const list = [];
  const inView = (x,y,pad) => Math.abs(x-G.cam.x) < W/2+(pad||90) && Math.abs(y-G.cam.y) < H/2+(pad||90);
  const wide = (x,y) => inView(x,y,260);
  props.forEach(p => { if (inView(p.x,p.y)) list.push({y:p.y, f:()=>drawProp(p)}); });
  banners.forEach(b => { if (inView(b.x,b.y)) list.push({y:b.y, f:()=>drawBanner(b)}); });
  braziers.forEach(b => { if (inView(b.x,b.y)) list.push({y:b.y, f:()=>drawBrazier(b)}); });
  G.enemies.forEach(e => {
    if (!wide(e.x,e.y)) return;
    if (e.dead && e.dieT > 4.6) return;
    if (e.type === 'dragon' && !e.dead){ list.push({y:e.y, f:()=>drawDragon(e)}); return; }
    list.push({y:e.y, f:()=>{
      if (e.dead){ drawCorpse(e); return; }
      const spec = FOES[e.type];
      const swing = e.state === 'strike' ? 0.8 : 0;
      const alpha = 1;
      drawFighter(e.x, e.y, {
        face:e.face, step:e.step, moving:e.state==='chase', swing,
        ink:'#140d07',
        weapon:spec.w, size:spec.size, flash:e.hitFlash>0, alpha,
        colour: e.type==='boss' ? '#3a3542' : e.z.accent,
        accent: e.type==='boss' ? '#c9a25e' : e.z.accent2,
        helm: e.type==='boss' ? 'crest' : e.z.helm,
        emblem: e.type==='boss' ? 'salt' : e.z.emblem,
        plume: !!e.guard,
        slashCol:'rgba(255,150,110,0.9)'
      });
      if (e.state === 'windup'){
        const k = e.st/spec.windup;
        ctx.save();
        ctx.globalAlpha = 0.3 + 0.45*k;
        ctx.strokeStyle = '#ff5a3c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y-10, (spec.reach||60)*0.85, e.face-0.7, e.face+0.7);
        ctx.stroke();
        ctx.restore();
      }
      if (!e.dead && e.hp < e.maxHp){
        const w = 26*spec.size;
        ctx.fillStyle = 'rgba(10,6,4,0.7)';
        ctx.fillRect(e.x-w/2, e.y-e.r*2.6, w, 3.5);
        ctx.fillStyle = e.type==='boss' ? '#e0a44b' : '#c2452a';
        ctx.fillRect(e.x-w/2, e.y-e.r*2.6, w*(e.hp/e.maxHp), 3.5);
      }
    }});
  });
  const p = G.player;
  if (p){
    list.push({y:p.y, f:()=>{
      const swing = p.state === 'attack' ? clamp(p.st/0.3, 0, 1) : 0;
      // حلقة ذهبية تحت رجلين البطل: علامة ثابتة بتفرّقه عن الجند
      if (!p.dead){
        const rr = 15.5 + Math.sin(G.t*2.6)*0.9;
        ctx.save();
        ctx.fillStyle = 'rgba(255,206,120,0.10)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y+3, rr, rr*0.40, 0, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,214,140,0.62)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(p.x, p.y+3, rr, rr*0.40, 0, 0, Math.PI*2); ctx.stroke();
        ctx.restore();
      }
      drawFighter(p.x, p.y, {
        face:p.face, step:p.step, moving:p.moving, swing,
        colour:'#f8ebcd', accent:'#ffcf6b', ink:'#1b1208', cape:'#b8391c',
        skin:'#e6b489', weapon:'sword', size:1.5, flash:p.hitFlash>0,
        plume:true, plumeCol:'#ffcf6b',
        alpha: p.dead ? 0.45 : (p.invuln > 0 && Math.floor(G.t*18)%2 ? 0.6 : 1),
        slashCol:'rgba(255,246,214,0.95)'
      });
    }});
  }
  list.sort((a,b)=>a.y-b.y);
  list.forEach(o => o.f());
}

function drawTrail(){
  if (!G.trail || !G.trail.length) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i=1;i<G.trail.length;i++){
    const a = G.trail[i-1], b = G.trail[i];
    const k = b.life/b.max;
    if (Math.abs(a.x-b.x)+Math.abs(a.y-b.y) > 60) continue;
    ctx.globalAlpha = k*0.55;
    ctx.strokeStyle = '#fff3d2';
    ctx.lineWidth = 9*k;
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
  }
  ctx.restore();
}

function drawProjectiles(){
  G.proj.forEach(pr => {
    if (pr.big){
      const g1 = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, 16);
      g1.addColorStop(0,'rgba(255,245,190,0.95)');
      g1.addColorStop(0.45,'rgba(255,140,40,0.8)');
      g1.addColorStop(1,'rgba(200,40,10,0)');
      ctx.fillStyle = g1;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 16, 0, Math.PI*2); ctx.fill();
      return;
    }
    const a = Math.atan2(pr.vy, pr.vx);
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x - Math.cos(a)*13, pr.y - Math.sin(a)*13);
    ctx.lineTo(pr.x + Math.cos(a)*4, pr.y + Math.sin(a)*4);
    ctx.stroke();
  });
}

function drawParticles(){
  G.parts.forEach(q => {
    const k = Math.max(0, q.life/q.max);
    if (q.isRing){
      ctx.globalAlpha = k*0.9;
      ctx.strokeStyle = q.col;
      ctx.lineWidth = 3*k + 1;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r + (1-k)*(q.grow||200), 0, Math.PI*2);
      ctx.stroke();
      return;
    }
    ctx.globalAlpha = k;
    ctx.fillStyle = q.col;
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r*(0.4+k*0.6), 0, Math.PI*2); ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawTexts(){
  ctx.textAlign = 'center'; ctx.direction = 'ltr';
  G.texts.forEach(t => {
    ctx.globalAlpha = Math.min(1, t.life/t.max*1.6);
    ctx.font = '800 13px "Noto Kufi Arabic",Tahoma,sans-serif';
    ctx.fillStyle = '#0b0704';
    ctx.fillText(t.txt, t.x+1, t.y+1);
    ctx.fillStyle = t.col;
    ctx.fillText(t.txt, t.x, t.y);
  });
  ctx.globalAlpha = 1;
}

function drawLighting(){
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  braziers.forEach(b => {
    if (Math.abs(b.x-G.cam.x) > W/2+120 || Math.abs(b.y-G.cam.y) > H/2+120) return;
    const sx = b.x - G.cam.x + W/2, sy = b.y - G.cam.y + H/2;
    const r = 130 + Math.sin(G.t*6 + b.x)*6;
    const g = ctx.createRadialGradient(sx, sy-16, 0, sx, sy-16, r);
    g.addColorStop(0,'rgba(255,170,70,0.28)');
    g.addColorStop(0.5,'rgba(255,120,40,0.09)');
    g.addColorStop(1,'rgba(255,90,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx-r, sy-r, r*2, r*2);
  });
  ctx.restore();
  // ضوء رئيسي من فوق الشمال، وظل بارد تحت اليمين
  const keyG = ctx.createLinearGradient(0, 0, W*0.9, H);
  keyG.addColorStop(0,    'rgba(255,198,132,0.09)');
  keyG.addColorStop(0.45, 'rgba(255,164,92,0.02)');
  keyG.addColorStop(1,    'rgba(24,12,26,0.26)');
  ctx.fillStyle = keyG;
  ctx.fillRect(0,0,W,H);
  // وهج الشمس من فوق يسار
  const sg = ctx.createRadialGradient(W*0.08, -H*0.05, 0, W*0.08, -H*0.05, Math.max(W,H)*0.9);
  sg.addColorStop(0,'rgba(255,214,150,0.10)');
  sg.addColorStop(0.5,'rgba(255,172,92,0.03)');
  sg.addColorStop(1,'rgba(255,150,70,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0,0,W,H);
  const vg = ctx.createRadialGradient(W/2,H*0.45,Math.min(W,H)*0.25,W/2,H*0.5,Math.max(W,H)*0.75);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(6,3,1,0.58)');
  ctx.fillStyle = vg;
  ctx.fillRect(0,0,W,H);
  if (G.flash > 0){
    ctx.fillStyle = 'rgba(160,30,20,'+(G.flash*0.45)+')';
    ctx.fillRect(0,0,W,H);
  }
}


/* ============================ منظر البداية ============================ */
function drawTitleScene(){
  const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0,   '#0d0704');
  sky.addColorStop(0.30,'#2a1109');
  sky.addColorStop(0.52,'#6b2a12');
  sky.addColorStop(0.68,'#c9662e');
  sky.addColorStop(0.80,'#e59a54');
  sky.addColorStop(1,   '#2a1409');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // نجوم خفيفة فوق
  for (let i=0;i<40;i++){
    const x = (hash2(i,3)*W), y = hash2(i,7)*H*0.34;
    const tw = 0.25 + 0.55*Math.abs(Math.sin(t*1.4 + i));
    ctx.fillStyle = 'rgba(255,232,200,'+(tw*0.5)+')';
    ctx.fillRect(x, y, 1.6, 1.6);
  }

  // الشمس الغايبة
  const sy = H*0.30;
  const sun = ctx.createRadialGradient(W*0.5, sy, 3, W*0.5, sy, 185);
  sun.addColorStop(0,'rgba(255,246,214,0.98)');
  sun.addColorStop(0.18,'rgba(255,196,110,0.85)');
  sun.addColorStop(0.45,'rgba(255,120,50,0.30)');
  sun.addColorStop(1,'rgba(255,80,20,0)');
  ctx.fillStyle = sun;
  ctx.beginPath(); ctx.arc(W*0.5, sy, 185, 0, Math.PI*2); ctx.fill();

  // التنين الطاير
  const dx = W*0.5 + Math.sin(t*0.30)*W*0.17;
  const dy = H*0.255 + Math.sin(t*0.62)*8;
  const flap = Math.sin(t*2.1);
  const sc = 1.45;
  ctx.save();
  ctx.translate(dx, dy);
  ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(20,9,5,0.92)';
  ctx.strokeStyle = 'rgba(255,186,110,0.55)';
  ctx.lineWidth = 2.2;
  // جناحين
  ctx.beginPath();
  ctx.moveTo(0,-4);
  ctx.quadraticCurveTo(-38,-58-flap*22, -104,-30-flap*10);
  ctx.quadraticCurveTo(-64,-2, -8,14);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2,-6);
  ctx.quadraticCurveTo(34,-62-flap*22, 96,-34-flap*10);
  ctx.quadraticCurveTo(58,-4, 8,12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // جسم
  ctx.beginPath(); ctx.ellipse(0, 8, 26, 13, 0, 0, Math.PI*2); ctx.fill();
  // رقبة وراس
  ctx.beginPath();
  ctx.moveTo(14, 2); ctx.quadraticCurveTo(40,-10, 56,-4);
  ctx.quadraticCurveTo(64,-2, 60,6); ctx.quadraticCurveTo(46,10, 30,14);
  ctx.closePath(); ctx.fill();
  // قرون
  ctx.beginPath(); ctx.moveTo(52,-4); ctx.lineTo(64,-20); ctx.lineTo(58,-3); ctx.closePath(); ctx.fill();
  // ديل
  ctx.beginPath();
  ctx.moveTo(-20,10); ctx.quadraticCurveTo(-58,26,-86,12);
  ctx.lineTo(-70,6); ctx.quadraticCurveTo(-46,16,-22,4);
  ctx.closePath(); ctx.fill();
  // عين
  ctx.fillStyle = 'rgba(255,210,120,0.95)';
  ctx.beginPath(); ctx.arc(56,-1,2.1,0,Math.PI*2); ctx.fill();
  ctx.restore();

  // كثبان
  const layers = [
    {y:H*0.405, amp:13, col:'#7d3c19', step:0.006, sp:0.10},
    {y:H*0.465, amp:18, col:'#4c2211', step:0.0085, sp:0.16},
    {y:H*0.535, amp:24, col:'#281008', step:0.011, sp:0.22}
  ];
  layers.forEach((L, li) => {
    ctx.fillStyle = L.col;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x=0; x<=W+6; x+=6){
      const y = L.y + Math.sin(x*L.step + t*L.sp + li)*L.amp + Math.sin(x*L.step*2.7 - t*L.sp*0.7)*L.amp*0.35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  });

  // أعلام على الكثيب الأوسط
  for (let i=0;i<4;i++){
    const bx = W*(0.14 + i*0.24), by = H*0.465 + Math.sin(bx*0.0085 + t*0.16)*18;
    ctx.strokeStyle = '#1a0c06'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by-34); ctx.stroke();
    const w = 16 + Math.sin(t*3 + i)*3;
    ctx.fillStyle = i%2 ? 'rgba(178,68,40,0.85)' : 'rgba(58,79,134,0.85)';
    ctx.beginPath();
    ctx.moveTo(bx, by-34);
    ctx.quadraticCurveTo(bx + w*0.6, by-30, bx + w, by-24);
    ctx.quadraticCurveTo(bx + w*0.6, by-18, bx, by-16);
    ctx.closePath(); ctx.fill();
  }

  // غبار طاير
  for (let i=0;i<46;i++){
    const sp = 0.35 + (i%6)*0.12;
    const x = ((i*151.7 + t*26*sp) % (W+60)) - 30;
    const y = H*0.18 + ((i*97.3 + Math.sin(t*0.8+i)*22 - t*14*sp) % (H*0.5));
    ctx.fillStyle = 'rgba(255,214,160,'+(0.06 + (i%4)*0.045)+')';
    ctx.beginPath(); ctx.arc(x, y, 1 + (i%3)*0.7, 0, Math.PI*2); ctx.fill();
  }

  // فينييت
  const vg = ctx.createRadialGradient(W/2, H*0.55, Math.min(W,H)*0.2, W/2, H*0.55, Math.max(W,H)*0.8);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(6,3,1,0.75)');
  ctx.fillStyle = vg; ctx.fillRect(0,0,W,H);
}

/* ============================ الجو ============================ */
const ATMOS = {
  desert:{col:'236,206,150', tint:'255,150,60', n:26, glow:0.05},
  oasis: {col:'200,232,168', tint:'110,200,150', n:30, glow:0.05},
  pass:  {col:'255,150,90',  tint:'200,60,30',  n:34, glow:0.06},
  throne:{col:'255,226,160', tint:'255,200,110', n:30, glow:0.05},
  pit:   {col:'255,140,60',  tint:'255,80,20',  n:38, glow:0.07}
};
function drawAtmosphere(){
  const id = (G.zone && G.zone.id) || 'desert';
  const A = ATMOS[id] || ATMOS.desert;
  ctx.fillStyle = 'rgba('+A.tint+','+A.glow+')';
  ctx.fillRect(0,0,W,H);
  for (let i=0;i<A.n;i++){
    const sp = 0.3 + (i%5)*0.10;
    const x = ((i*137.5 + G.t*20*sp) % (W+80)) - 40;
    const y = ((i*89.3 + Math.sin(G.t*0.7 + i)*26 - G.t*12*sp) % (H+80)) - 40;
    const r = 0.9 + (i%3)*0.8;
    ctx.fillStyle = 'rgba('+A.col+','+(0.10 + (i%4)*0.05)+')';
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  }
  // ضباب خفيف فوق
  const hz = ctx.createLinearGradient(0,0,0,H*0.35);
  hz.addColorStop(0,'rgba('+A.tint+',0.10)');
  hz.addColorStop(1,'rgba('+A.tint+',0)');
  ctx.fillStyle = hz; ctx.fillRect(0,0,W,H*0.35);
}

function render(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle = '#0b0704';
  ctx.fillRect(0,0,W,H);
  if (!G.player || G.state === 'title'){ drawTitleScene(); return; }
  const sd = G.shakeDir || 0;
  const shx = (Math.random()-0.5)*G.shake + Math.cos(sd)*G.shake*0.55;
  const shy = (Math.random()-0.5)*G.shake + Math.sin(sd)*G.shake*0.55;
  ctx.save();
  ctx.translate(Math.round(W/2 - G.cam.x + shx), Math.round(H/2 - G.cam.y + shy));
  if (G.punch > 0){
    const sc = 1 + G.punch*0.022;
    ctx.translate(W/2, H/2); ctx.scale(sc, sc); ctx.translate(-W/2, -H/2);
  }
  drawTerrain();
  drawPickups();
  drawWorldEntities();
  drawProjectiles();
  drawTrail();
  drawParticles();
  drawTexts();
  ctx.restore();
  drawLighting();
  drawAtmosphere();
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
  const ready = G.fire >= 1;
  if (ready !== hudCache.ready){
    hudCache.ready = ready;
    const fb = document.getElementById('fire');
    fb.classList.toggle('ready', ready);
    fb.classList.toggle('cooling', !ready);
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
  const doFire = (e) => { e.preventDefault(); dragonFire(); };
  fireBtn.addEventListener('touchstart', doFire, {passive:false});
  fireBtn.addEventListener('mousedown', doFire);

  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' || e.key.toLowerCase() === 'j'){ e.preventDefault(); attack(); }
    if (e.key.toLowerCase() === 'k'){ e.preventDefault(); dragonFire(); }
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
  p.vx += Math.cos(p.face)*95; p.vy += Math.sin(p.face)*95;
  G.punch = 0.6;
  SFX.swing();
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
  SFX.fire();
  toast('نار التنين');
}

/* ============================ الحالة ============================ */
function startGame(){
  arenaMode = false;              // كان بيفضل شغال بعد موتة في قاع التنين
  G.arena = false; G.arenaReady = false; G.dragon = null; G.cp = 0;
  genWorld();
  G.player = makePlayer();
  spawnEnemies();
  G.state = 'play'; G.fire = 0; G.kills = 0; G.zone = null;
  G.coins = 0; G.pickups = []; G.upg = {atk:0, hp:0, spd:0}; shopShown = false;
  document.getElementById('shop').classList.remove('on');
  G.parts = []; G.texts = []; G.proj = []; G.shake = 0; G.flash = 0; G.t = 0;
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

function retryRun(){
  const coins = G.coins, upg = Object.assign({}, G.upg), cp = G.cp || 0;
  startGame();
  if (cp > 0){
    G.coins = coins; G.upg = upg;
    const z = ZONES[cp];
    const ty = Math.min(HT-7, z.y1 - 3);
    G.player.x = pathX(ty)*TILE+20; G.player.y = ty*TILE;
    G.player.hp = G.player.maxHp;
    G.player.invuln = 2.5;          // فرصة يلم نفسه قبل ما الجند يهجموا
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
    syncHud(true);
    floatText(G.player.x, G.player.y-40, z.name, '#ffd97a');
  }
}

function die(){
  G.state = 'dead';
  const killed = G.total - G.enemies.filter(e=>!e.dead).length;
  const back = ZONES[G.cp || 0];
  document.getElementById('deadTxt').textContent =
    'وصلت لـ' + (G.zone ? G.zone.name : 'الطريق') + ' وسقطت. ' + killed + ' من جند البيوت سقطوا قبلك.'
    + (G.cp > 0 ? ' هترجع من أول ' + back.name + ' بدهبك وتطويرك.' : '');
  document.getElementById('dead').classList.remove('hidden');
}

function win(){
  G.state = 'win';
  SFX.win();
  setTimeout(() => {
    document.getElementById('winTxt').textContent = G.arena
      ? 'قتلت التِّنِّين في ' + Math.max(1, Math.round(G.t/60)) + ' دقيقة، والقاع بقى ليك.'
      : 'وقعت ' + G.kills + ' من جند البيوت، وحامي العرش وقع بعد ' + Math.max(1, Math.round(G.t/60)) + ' دقيقة.';
    document.getElementById('win').classList.remove('hidden');
  }, 900);
}

let last = 0;
function loop(ts){
  const dt = Math.min(0.05, (ts - last)/1000 || 0.016);
  last = ts;
  readKeys();
  update(dt);
  render();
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
  document.getElementById('againBtn').addEventListener('click', startGame);
  document.getElementById('boardBtn').addEventListener('click', () => { location.href = 'board.html'; });
  ['atk','hp','spd'].forEach(id => {
    const b = document.getElementById('buy-'+id);
    if (!b) return;
    const go = ev => { ev.preventDefault(); ev.stopPropagation(); buyUpgrade(id); };
    b.addEventListener('touchstart', go, {passive:false});
    b.addEventListener('click', go);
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

window.__zl = { G, startGame, attack, dragonFire, FOES, ZONES, tileAt, TILE, pathX };

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
