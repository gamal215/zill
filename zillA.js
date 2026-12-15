/* ظِلّ — جزء من لعبة ظِلّ التِّنِّين. © جمال أيمن ٢٠٢٦ */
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

let props = [], braziers = [], banners = [], shrines = [], OBJ = [];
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
  props = []; braziers = []; banners = []; shrines = []; OBJ = []; clearings.length = 0;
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
  props = []; braziers = []; banners = []; shrines = []; OBJ = []; clearings.length = 0; waterBodies = [];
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
  buildWarWorld();
  buildLifeWorld();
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
  saveRun();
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
  hitStop:0, paused:false
};

function makePlayer(){
  return {
    x: WAR.camp ? WAR.camp.sx : pathX(HT-6)*TILE+20,
    y: WAR.camp ? WAR.camp.sy : (HT-6)*TILE, r:12,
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
  const campSafe = (e) => {
    const c = WAR.camp;
    if (!c) return e;
    const tx = Math.floor(e.x/TILE), ty = Math.floor(e.y/TILE);
    if (tx >= c.x0-1 && tx <= c.x1+1 && ty >= c.y0-2 && ty <= c.y1+1){
      e.y = (c.y0-5)*TILE + 20;
      e.home = {x:e.x, y:e.y};
    }
    return e;
  };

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

  // حامي كل معسكر: أقوى من الجند، وقتله هو هدف المنطقة
  [[1, 60, 5, 'heavy', 'حامي بيت النَّخل', 2.8],
   [2, 33, -5, 'shield', 'حامي بيت الرَّماد', 3.2]].forEach(cfg => {
    const zi = cfg[0], ty = cfg[1], off = cfg[2], type = cfg[3], nm = cfg[4], mult = cfg[5];
    const tx = clamp(Math.round(pathX(ty) + off), 4, WT-5);
    const spec = FOES[type];
    const hp = Math.round(spec.hp * mult);
    const ch = mkEnemy(type, tx*TILE+20, ty*TILE+20, {
      champ: zi, name: nm, scale: 1.35,
      hp: hp, maxHp: hp, dmg: Math.round(spec.dmg * 1.35),
      home: {x: tx*TILE+20, y: ty*TILE+20}
    });
    ch.r = 12 * (spec.size || 1) * 1.35;
    G.enemies.push(ch);
  });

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

  G.enemies.forEach(campSafe);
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
    if (G.zone && typeof OBJ !== 'undefined' && OBJ.length){
      const zi = ZONES.indexOf(G.zone);
      const o = OBJ.find(x => x.zone === zi && x.kind === 'kill' && !x.done);
      if (o){ o.got++; checkObjective(zi); }
    }
    if (e.champ && typeof OBJ !== 'undefined' && OBJ.length){
      const o = OBJ.find(x => x.zone === e.champ);
      if (o && !o.done){ o.got = o.need; checkObjective(e.champ); }
    }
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
  toastT = setTimeout(()=>{ b.style.opacity = 0; }, 1600);
}

/* ============================ التحديث ============================ */
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const arNum = n => String(Math.round(n) || 0).replace(/\d/g, d => AR_D[+d]);

function buildObjectives(){
  OBJ = [
    {zone:0, kind:'light', need:3,  got:0, title:'ولّع الشعلات',            reward:25, done:false},
    {zone:1, kind:'champ', need:1,  got:0, title:'اقتل حامي بيت النَّخل',   reward:35, done:false},
    {zone:2, kind:'champ', need:1,  got:0, title:'اقتل حامي بيت الرَّماد',  reward:45, done:false},
    {zone:3, kind:'boss',  need:1,  got:0, title:'اقتل حامي العرش',          reward:0,  done:false}
  ];
  // ٣ شعلات على الطريق نفسه عشان اللاعب يلاقيها وهو ماشي
  [95, 85, 76].forEach(ty => {
    const tx = clamp(Math.round(pathX(ty)), 3, WT-4);
    for (let r=-1;r<=1;r++) setTile(tx, clamp(ty+r,1,HT-2), T.PATH);
    braziers.push({x:tx*TILE+20, y:ty*TILE+20, used:0, obj:true, lit:false});
  });
}

function checkObjective(zi){
  const o = OBJ.find(x => x.zone === zi);
  if (!o || o.done || o.got < o.need) return;
  o.done = true;
  G.coins += o.reward || 0;
  if (G.player) G.player.hp = G.player.maxHp;
  toast('الهدف خلص: ' + o.title + (o.reward ? ' <small>+' + arNum(o.reward) + ' دهب</small>' : ''));
  if (G.player) floatText(G.player.x, G.player.y-46, '+' + arNum(o.reward||0) + ' ◈', '#ffd97a');
  if (typeof SFX !== 'undefined' && SFX.buy) SFX.buy();
  saveRun();
}

function buildShrines(){
  shrines = [];
  ZONES.forEach((z,i) => {
    const ty = clamp(Math.round((z.y0 + z.y1)/2), 4, HT-5);
    let tx = clamp(Math.round(pathX(ty)), 4, WT-5);
    for (let r=-1;r<=2;r++) for (let c=-1;c<=1;c++) setTile(clamp(tx+c,1,WT-2), clamp(ty+r,1,HT-2), T.PATH);
    shrines.push({x:tx*TILE+20, y:ty*TILE+20, ty, tx, zone:i, found:false, cd:0});
  });
}

function update(dt){
  if (G.state !== 'play' || G.paused) return;
  if (G.slowmo > 0){ G.slowmo -= dt; dt *= 0.42; }
  if (G.hitStop > 0){ G.hitStop -= dt; dt *= 0.12; }
  G.t += dt;
  const p = G.player;

  if (!OBJ.length) buildObjectives();
  if (!shrines.length) buildShrines();
  shrines.forEach(sh => {
    if (sh.cd > 0) sh.cd -= dt;
    if (p.dead) return;
    if (dist2(p, sh) < 58*58){
      if (!sh.found){
        sh.found = true; G.shrineTy = sh.ty; G.shrineZone = sh.zone;
        p.hp = p.maxHp; saveRun();
        toast('مقام ' + (ZONES[sh.zone] ? ZONES[sh.zone].name : '') + '<small>هترجع هنا لو وقعت</small>');
        if (typeof SFX !== 'undefined' && SFX.ui) SFX.ui();
      } else if (p.hp < p.maxHp && sh.cd <= 0){
        p.hp = Math.min(p.maxHp, p.hp + 22); sh.cd = 0.7;
      }
    }
  });
  braziers.forEach(b => {
    if (b.smoke){
      b.smT = (b.smT == null ? 0 : b.smT) - dt;
      if (b.smT <= 0){
        b.smT = 0.16;
        G.parts.push({x:b.x+rnd(-4,4), y:b.y-26, vx:rnd(-7,7), vy:-24, life:1.8, max:1.8, r:rnd(3,6.5), col:'rgba(150,140,125,0.20)', g:-8});
      }
    }
    if (b.used > 0) b.used -= dt;
    if (b.obj && !b.lit && !p.dead && dist2(p, b) < 48*48){
      b.lit = true; b.used = 1.2;
      const o = OBJ.find(x => x.zone === 0);
      if (o && !o.done){
        o.got++;
        spark(b.x, b.y-30, 18, '#ffc06a', 240, 0.8);
        toast('شعلة اتولّعت <small>' + arNum(o.got) + ' من ' + arNum(o.need) + '</small>');
        checkObjective(0);
      }
    }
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
    if (zi > (G.cp || 0)){ G.cp = zi; saveRun(); }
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

  const ik = 1 - Math.exp(-dt/0.055);
  p.ix = (p.ix || 0) + (input.x - (p.ix || 0))*ik;
  p.iy = (p.iy || 0) + (input.y - (p.iy || 0))*ik;
  const ix = Math.abs(p.ix) < 0.02 ? 0 : p.ix;
  const iy = Math.abs(p.iy) < 0.02 ? 0 : p.iy;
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
  // سيف البطل على جند البيوت ومعسكراتهم
  WAR.units.forEach(u => {
    if (u.dead) return;
    const d = Math.hypot(u.x-p.x, u.y-p.y);
    if (d > 74 + u.r) return;
    if (Math.abs(angDiff(Math.atan2(u.y-p.y, u.x-p.x), p.face)) > 1.15) return;
    let dmg = Math.round((rnd(19,26) + (G.upg.atk||0)*6) * (1 + Math.min(G.combo,6)*0.06));
    hurtUnit(u, dmg, p.x, p.y);
    G.combo++; G.comboT = 2.2;
    hitAny = true;
  });
  LIFE.dragons.forEach(d => {
    if (d.dead) return;
    const by = d.y - d.alt*34;
    const dd = Math.hypot(d.x-p.x, by-p.y);
    if (dd > 86) return;
    if (Math.abs(angDiff(Math.atan2(by-p.y, d.x-p.x), p.face)) > 1.25) return;
    if (hurtDragon(d, 26 + (G.upg.atk||0)*5, p.x, p.y)) hitAny = true;
  });
  WAR.houses.forEach(h => {
    if (!h.alive) return;
    const d = Math.hypot(h.camp.x-p.x, h.camp.y-p.y);
    if (d > 92) return;
    if (Math.abs(angDiff(Math.atan2(h.camp.y-p.y, h.camp.x-p.x), p.face)) > 1.3) return;
    damageHouseCamp(h, 24 + (G.upg.atk||0)*4);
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
    if (pr.from === 'p'){
      for (let i=0;i<G.enemies.length;i++){
        const e = G.enemies[i];
        if (e.dead) continue;
        if (Math.hypot(e.x-pr.x, e.y-pr.y) < e.r + 9){
          damageEnemy(e, pr.dmg, pr.x - pr.vx*0.05, pr.y - pr.vy*0.05, true);
          return false;
        }
      }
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
let dprCap = 2;   // تقل تلقائيًا لو الجهاز بطيء
function resize(){
  const r = cv.getBoundingClientRect();
  DPR = Math.min(dprCap, window.devicePixelRatio || 1);
  W = Math.max(1, Math.round(r.width));
  H = Math.max(1, Math.round(r.height));
  cv.width = Math.round(W*DPR); cv.height = Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
   }
