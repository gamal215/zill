/* ظِلّ — جزء من لعبة ظِلّ التِّنِّين. © جمال أيمن ٢٠٢٦ */
'use strict';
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

function drawShrine(s){
  const t = G.t;
  // شعاع النور فوق المقام
  const h = 268, w = 38 + Math.sin(t*1.8 + s.x*0.01)*3;
  const c1 = s.found ? '255,214,128' : '168,214,255';
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // هالة واسعة
  let g = ctx.createLinearGradient(s.x, s.y-4, s.x, s.y-h);
  g.addColorStop(0, 'rgba('+c1+',0.30)');
  g.addColorStop(0.5, 'rgba('+c1+',0.12)');
  g.addColorStop(1, 'rgba('+c1+',0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(s.x-w*0.62, s.y-4); ctx.lineTo(s.x+w*0.62, s.y-4);
  ctx.lineTo(s.x+w*1.05, s.y-h); ctx.lineTo(s.x-w*1.05, s.y-h);
  ctx.closePath(); ctx.fill();
  // قلب الشعاع
  g = ctx.createLinearGradient(s.x, s.y-4, s.x, s.y-h*0.82);
  g.addColorStop(0, 'rgba('+c1+',0.55)');
  g.addColorStop(0.45, 'rgba('+c1+',0.20)');
  g.addColorStop(1, 'rgba('+c1+',0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(s.x-w*0.20, s.y-4); ctx.lineTo(s.x+w*0.20, s.y-4);
  ctx.lineTo(s.x+w*0.34, s.y-h*0.82); ctx.lineTo(s.x-w*0.34, s.y-h*0.82);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // دايرة على الأرض
  ctx.save();
  const pr = 30 + Math.sin(t*2.2)*3;
  ctx.strokeStyle = s.found ? 'rgba(255,214,128,0.55)' : 'rgba(168,214,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(s.x, s.y+2, pr, pr*0.42, 0, 0, Math.PI*2); ctx.stroke();
  ctx.restore();
  // القاعدة والعمود
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,9,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y+6, 37, 14, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#7d7365';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 33, 13, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#9a9080';
  ctx.beginPath(); ctx.ellipse(s.x, s.y-5, 28, 11, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#b3a992';
  ctx.fillRect(s.x-8, s.y-50, 16, 46);
  ctx.fillStyle = '#cfc4ac';
  ctx.fillRect(s.x-13, s.y-56, 26, 8);
  ctx.fillStyle = 'rgba(11,7,4,0.35)';
  ctx.fillRect(s.x-8, s.y-24, 16, 2);
  // الجوهرة
  const gl = 0.6 + Math.sin(t*3)*0.4;
  ctx.fillStyle = s.found ? 'rgba(255,217,122,'+(0.75+gl*0.25)+')' : 'rgba(178,214,240,'+(0.7+gl*0.3)+')';
  ctx.beginPath(); ctx.arc(s.x, s.y-66, 9, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = 'rgba(11,7,4,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

function goldDiamond(x, y, r, col){
  ctx.save();
  ctx.translate(x, y); ctx.rotate(Math.PI/4);
  ctx.fillStyle = col || '#ffd97a';
  ctx.strokeStyle = 'rgba(11,7,4,0.65)'; ctx.lineWidth = 1.5;
  ctx.fillRect(-r, -r, r*2, r*2); ctx.strokeRect(-r, -r, r*2, r*2);
  ctx.restore();
}

function drawObjective(){
  if (!G.player || G.state !== 'play') return;
  const p = G.player;
  const cur = ZONES.indexOf(G.zone);
  let target = null, label = '';
  // بعد ما يقع حامي العرش: وجّه اللاعب للسلّم بدل ما يدوّر عليه
  if (G.arenaReady && !G.arena){
    target = {x: 31*TILE+20, y: 5*TILE+20};
    label = 'انزل السلّم اللي تحت العرش';
  }
  const o = (target ? null : (cur >= 0 && OBJ.length)) ? OBJ.find(x => x.zone === cur && !x.done && x.kind !== 'boss') : null;
  if (o){
    label = (o.kind === 'champ') ? o.title : (o.title + ' · ' + arNum(o.got) + '/' + arNum(o.need));
    if (o.kind === 'champ'){
      const ch = G.enemies.find(e => e.champ === cur && !e.dead);
      if (ch) target = ch;
    } else if (o.kind === 'light'){
      let best = null, bd = 1e9;
      braziers.forEach(b => {
        if (!b.obj || b.lit) return;
        const d = Math.hypot(b.x-p.x, b.y-p.y);
        if (d < bd){ bd = d; best = b; }
      });
      if (best) target = best;
    } else {
      let best = null, bd = 1e9;
      G.enemies.forEach(e => {
        if (e.dead) return;
        const d = Math.hypot(e.x-p.x, e.y-p.y);
        if (d < bd){ bd = d; best = e; }
      });
      if (best) target = best;
    }
  }
  if (!target && cur >= 0){
    const sh = shrines.find(x => x.zone === cur && !x.found);
    if (sh){ target = sh; label = 'روح للمقام'; }
  }
  if (!target){
    const ahead = Math.max(3, Math.floor(p.y/TILE) - 11);
    target = {x: pathX(ahead)*TILE+20, y: ahead*TILE+20};
    label = (cur >= ZONES.length-1) ? 'اقتل حامي العرش' : 'كمّل للبيت اللي جاي';
  }
  const sx = target.x - G.cam.x + W/2, sy = target.y - G.cam.y + H/2;
  const mx = Math.min(W-30, Math.max(30, sx));
  const my = Math.min(H-170, Math.max(104, sy));
  const off = (mx !== sx || my !== sy);
  const pulse = 1 + Math.sin(G.t*4)*0.12;
  ctx.save();
  ctx.globalAlpha = off ? 0.8 : 0.95;
  goldDiamond(mx, my - (off ? 0 : 46), 6.5*pulse, off ? 'rgba(255,217,122,0.85)' : '#ffd97a');
  ctx.restore();
  // سطر الهدف
  ctx.save();
  ctx.font = '600 13px system-ui, "Segoe UI", Tahoma, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width;
  const bw = tw + 46, bh = 30, bx = W/2 - bw/2, by = H - 236;
  ctx.fillStyle = 'rgba(11,7,4,0.62)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 15); else ctx.rect(bx, by, bw, bh);
  ctx.fill();
  ctx.strokeStyle = 'rgba(224,164,75,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  goldDiamond(bx + 18, by + bh/2, 5, '#ffd97a');
  ctx.fillStyle = '#f0dcb4';
  ctx.fillText(label, W/2 + 8, by + bh/2 + 0.5);
  ctx.restore();
}

function drawWorldEntities(){
  const list = [];
  const inView = (x,y,pad) => Math.abs(x-G.cam.x) < W/2+(pad||90) && Math.abs(y-G.cam.y) < H/2+(pad||90);
  const wide = (x,y) => inView(x,y,260);
  props.forEach(p => { if (inView(p.x,p.y)) list.push({y:p.y, f:()=>drawProp(p)}); });
  banners.forEach(b => { if (inView(b.x,b.y)) list.push({y:b.y, f:()=>drawBanner(b)}); });
  braziers.forEach(b => { if (inView(b.x,b.y)) list.push({y:b.y, f:()=>drawBrazier(b)}); });
  shrines.forEach(s2 => { if (inView(s2.x,s2.y)) list.push({y:s2.y, f:()=>drawShrine(s2)}); });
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
        colour: e.champ ? '#5d3f8f' : (e.type==='boss' ? '#3a3542' : e.z.accent),
        accent: e.champ ? '#ffd97a' : (e.type==='boss' ? '#c9a25e' : e.z.accent2),
        helm: (e.champ || e.type==='boss') ? 'crest' : e.z.helm,
        emblem: e.champ ? 'flame' : (e.type==='boss' ? 'salt' : e.z.emblem),
        plume: !!e.guard || !!e.champ,
        plumeCol: e.champ ? '#ffd97a' : undefined,
        size: e.champ ? spec.size*1.42 : spec.size,
        slashCol:'rgba(255,150,110,0.9)'
      });
      // تاج دهبي فوق راس حامي المعسكر
      if (e.champ && !e.dead){
        const cy2 = e.y - e.r*2.9;
        ctx.save();
        ctx.fillStyle = '#ffd97a';
        ctx.strokeStyle = '#1b1208'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(e.x-9, cy2+4); ctx.lineTo(e.x-9, cy2-4);
        ctx.lineTo(e.x-4.5, cy2+0.5); ctx.lineTo(e.x, cy2-6);
        ctx.lineTo(e.x+4.5, cy2+0.5); ctx.lineTo(e.x+9, cy2-4);
        ctx.lineTo(e.x+9, cy2+4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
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
  pushLifeDraw(list, inView, wide);
  pushWarDraw(list, inView, wide);
  const p = G.player;
  if (p){
    list.push({y:p.y, f:()=>{
      const swing = p.state === 'attack' ? clamp(p.st/0.3, 0, 1) : 0;
      // حلقة ذهبية تحت رجلين البطل: علامة ثابتة بتفرّقه عن الجند
      if (!p.dead){
        const rr = 15.5 + Math.sin(G.t*2.6)*0.9;
        ctx.save();
        ctx.fillStyle = 'rgba(255,206,120,0.16)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y+3, rr, rr*0.40, 0, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,226,160,0.85)';
        ctx.lineWidth = 2.6;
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
      // سهم دهبي فوق راس البطل: علامة «إنت هنا» تبان من غير تقريب
      if (!p.dead){
        const bob = Math.sin(G.t*3.4)*2.2;
        const hy = p.y - 62 + bob;
        ctx.save();
        ctx.fillStyle = 'rgba(255,214,140,0.22)';
        ctx.beginPath(); ctx.arc(p.x, hy+6, 15, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#ffd97a';
        ctx.strokeStyle = '#1b1208'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, hy + 11);
        ctx.lineTo(p.x - 8.5, hy - 3);
        ctx.lineTo(p.x - 3.4, hy - 3);
        ctx.lineTo(p.x - 3.4, hy - 9);
        ctx.lineTo(p.x + 3.4, hy - 9);
        ctx.lineTo(p.x + 3.4, hy - 3);
        ctx.lineTo(p.x + 8.5, hy - 3);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }});
  }
  list.sort((a,b)=>a.y-b.y);
  list.forEach(o => o.f());
  // اسم حامي المعسكر فوق راسه
  G.enemies.forEach(e => {
    if (!e.champ || e.dead || !inView(e.x,e.y)) return;
    const nm = e.name || '';
    ctx.save();
    ctx.font = '700 11px system-ui, "Segoe UI", Tahoma, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(nm).width + 16;
    const bx = e.x - w/2, by = e.y - e.r*2 - 30;
    ctx.fillStyle = 'rgba(11,7,4,0.72)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, w, 18, 9); else ctx.rect(bx, by, w, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,164,75,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.fillText(nm, e.x, by + 9.5);
    ctx.restore();
    // دايرة دهبية تحت رجله
    ctx.save();
    ctx.strokeStyle = 'rgba(255,200,110,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.r*1.25, e.r*0.5, 0, 0, Math.PI*2); ctx.stroke();
    ctx.restore();
  });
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
    ctx.strokeStyle = pr.col || '#e8dcc0'; ctx.lineWidth = pr.from === 'p' ? 3 : 2.2; ctx.lineCap = 'round';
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
    const r = 150 + Math.sin(G.t*6 + b.x)*7;
    const g = ctx.createRadialGradient(sx, sy-16, 0, sx, sy-16, r);
    g.addColorStop(0,'rgba(255,236,196,0.62)');
    g.addColorStop(0.16,'rgba(255,182,88,0.30)');
    g.addColorStop(0.48,'rgba(255,130,44,0.12)');
    g.addColorStop(1,'rgba(255,100,20,0)');
    g.addColorStop(1,'rgba(255,90,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx-r, sy-r, r*2, r*2);
  });
  ctx.restore();
  // ضوء رئيسي من فوق الشمال، وظل بارد تحت اليمين
  const keyG = ctx.createLinearGradient(0, 0, W*0.9, H);
  keyG.addColorStop(0,    'rgba(255,206,148,0.36)');
  keyG.addColorStop(0.42, 'rgba(255,170,100,0.10)');
  keyG.addColorStop(1,    'rgba(16,9,18,0.70)');
  ctx.fillStyle = keyG;
  ctx.fillRect(0,0,W,H);
  // وهج الشمس من فوق يسار
  const sg = ctx.createRadialGradient(W*0.08, -H*0.05, 0, W*0.08, -H*0.05, Math.max(W,H)*0.9);
  sg.addColorStop(0,'rgba(255,220,164,0.44)');
  sg.addColorStop(0.5,'rgba(255,172,92,0.12)');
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
  // عمق: ظل ناعم على الحواف
  const vg = ctx.createRadialGradient(W*0.5, H*0.52, Math.min(W,H)*0.34, W*0.5, H*0.52, Math.max(W,H)*0.82);
  vg.addColorStop(0,'rgba(20,10,14,0)');
  vg.addColorStop(1,'rgba(16,8,12,0.58)');
  ctx.fillStyle = vg; ctx.fillRect(0,0,W,H);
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
  drawWarShots();
  drawProjectiles();
  drawTrail();
  drawParticles();
  drawTexts();
  ctx.restore();
  drawLighting();
  drawAtmosphere();
  drawObjective();
}

/* ============================================================
   حرب الفصائل — معسكرك وجنودك وتحصينه، وبيوت بتتحارب وتتصالح
   ============================================================ */

const WAR = {
  camp:null, houses:[], allies:[], units:[], shots:[], walls:[], gates:[], towers:[],
  spawnT:2.5, skirmishT:30, log:[], kills:0, lost:0, panelOpen:false, lastMsg:0
};

const US = {
  spear:  {hp:54,  spd:80, dmg:9,  reach:46, windup:0.36, size:1.14, w:'spear',  name:'جندي', aggro:250},
  shield: {hp:96,  spd:66, dmg:11, reach:46, windup:0.46, size:1.24, w:'shield', name:'حارس', aggro:240},
  bow:    {hp:38,  spd:74, dmg:7,  reach:0,  windup:0.55, size:1.08, w:'bow',    name:'رامي', aggro:270, ranged:true, range:235},
  captain:{hp:170, spd:78, dmg:16, reach:54, windup:0.4,  size:1.42, w:'sword',  name:'قائد', aggro:280}
};

/* كل بيت: نوع جنده، وكل قد إيه بيطلع سرية، وفين معسكره */
const HOUSE_DEF = [
  {zi:0, mix:['spear','bow','shield','spear'], every:20, campTy:86, rival:1},
  {zi:1, mix:['spear','shield','bow','spear'], every:17, campTy:60, rival:0},
  {zi:2, mix:['shield','spear','bow','captain'], every:16, campTy:35, rival:3},
  {zi:3, mix:['captain','shield','bow','spear'], every:15, campTy:14, rival:2}
];

const REL_NAME = {war:'حرب', truce:'هدنة', ally:'تحالف'};

/* ---------- أدوات صغيرة ---------- */
const warDist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
function houseOf(id){ return WAR.houses.find(h => h.id === id) || null; }
function houseRel(id){ const h = houseOf(id); return h ? h.rel : 'war'; }
function rivals(a,b){
  if (a === 'zill') return houseRel(b) === 'war';
  if (b === 'zill') return houseRel(a) === 'war';
  const ha = houseOf(a), hb = houseOf(b);
  return !!(ha && hb && ha.rival === b && hb.alive && ha.alive && ha.rel !== 'ally');
}
let wtoastT = 0;
function warLog(msg, tone, big){
  WAR.log.push({t:G.t, msg, tone:tone||''});
  if (WAR.log.length > 14) WAR.log.shift();
  if (big){ toast(msg); SFX.ui(); return; }
  const el = document.getElementById('wtoast');
  if (!el){ toast(msg); return; }
  el.textContent = msg;
  el.className = 'on ' + (tone || '');
  clearTimeout(wtoastT);
  wtoastT = setTimeout(() => { el.className = ''; }, 2800);
  SFX.ui();
}

/* ---------- بناء المعسكر ---------- */
function addWall(tx,ty,hpMax){
  if (tileAt(tx,ty) === T.WALL) return;
  setTile(tx,ty,T.WALL);
  WAR.walls.push({tx,ty,x:tx*TILE+20,y:ty*TILE+20,hp:hpMax,maxHp:hpMax,tilt:hash2(tx,ty)*0.5-0.25});
}
function clearWallTile(tx,ty){ setTile(tx,ty,T.PATH); }

function isGateTile(tx,ty){
  for (let i=0;i<WAR.gates.length;i++){
    const g = WAR.gates[i];
    if (ty === g.ty && tx >= g.tx0 && tx <= g.tx1) return true;
  }
  return false;
}

function buildWarWorld(){
  WAR.allies = []; WAR.units = []; WAR.shots = []; WAR.walls = []; WAR.gates = []; WAR.towers = [];
  WAR.houses = []; WAR.log = []; WAR.spawnT = 2.5; WAR.kills = 0; WAR.lost = 0; WAR.skirmishT = 34;
  WAR.panelOpen = false;

  const cy = 96, cx = Math.round(pathX(cy));
  const x0 = cx-4, x1 = cx+4, y0 = cy-3, y1 = cy+3;
  for (let ty=y0-1; ty<=y1+1; ty++)
    for (let tx=x0-1; tx<=x1+1; tx++)
      if (tx>2 && tx<WT-3) setTile(tx,ty,T.PATH);

  const camp = {
    x:cx*TILE+20, y:cy*TILE+20, sx:cx*TILE+20, sy:(cy+1)*TILE+20,
    x0,x1,y0,y1,cx,cy,
    hp:340, maxHp:340, fallen:false,
    upg:{wall:0,tower:0,barracks:0}
  };
  WAR.camp = camp;

  const wallHp = 150;
  for (let tx=x0; tx<=x1; tx++){ addWall(tx,y0,wallHp); addWall(tx,y1,wallHp); }
  for (let ty=y0+1; ty<y1; ty++){ addWall(x0,ty,wallHp); addWall(x1,ty,wallHp); }
  // بوابتين على الطريق: شمال وجنوب
  [y0,y1].forEach(ty => {
    for (let tx=cx-2; tx<=cx+2; tx++){ clearWallTile(tx,ty); }
    WAR.gates.push({ty, tx0:cx-2, tx1:cx+2, x:cx*TILE+20, y:ty*TILE+20, hp:420, maxHp:420});
  });
  // بوابات المعسكر لازم تفضل مفتوحة: تتشال من لستة السور خالص
  WAR.walls = WAR.walls.filter(w => !isGateTile(w.tx, w.ty));

  // برجين في الركنين الشماليين
  WAR.towers.push({x:(x0+1)*TILE+20, y:(y0+1)*TILE+20, cd:0, extra:false});
  WAR.towers.push({x:(x1-1)*TILE+20, y:(y0+1)*TILE+20, cd:0, extra:false});

  // بنايات المعسكر
  props = props.filter(p => p.k !== 'forge');
  props.push({k:'forge', x:(cx+2)*TILE+20, y:(cy-1)*TILE+20, s:1.2});
  camp.tents = [
    {x:(cx-3)*TILE+20, y:(cy+1)*TILE+18, s:1.6},
    {x:(cx+3)*TILE+20, y:(cy+1)*TILE+6,  s:1.35},
  ];
  props.push({k:'rack', x:(cx-2)*TILE+20, y:(cy+2)*TILE+16, s:1.0, z:0});
  props.push({k:'crate', x:(cx+1)*TILE+20, y:(cy+2)*TILE+20, s:1.0});
  props.push({k:'crate', x:(cx+1)*TILE+50, y:(cy+2)*TILE+26, s:0.8});
  props.push({k:'pot', x:(cx-3)*TILE+40, y:(cy+2)*TILE+24, s:1.0});
  braziers.push({x:(cx-1)*TILE+20, y:(cy+2)*TILE+6, used:0, smoke:true});
  braziers.push({x:(cx+2)*TILE+30, y:(cy+1)*TILE+34, used:0, smoke:true});

  // معسكرات البيوت
  HOUSE_DEF.forEach((d,i) => {
    const z = ZONES[d.zi];
    const ty = d.campTy;
    const known = camps[i];
    const hx = known ? known.x : pathX(ty)*TILE+20;
    const hy = known ? known.y : ty*TILE+20;
    WAR.houses.push({
      id:'h'+d.zi, zi:d.zi, name:z.house, short:z.name, tag:z.house.replace('بيت ',''), z,
      colour:z.accent, accent:z.accent2, helm:z.helm, emblem:z.emblem,
      mix:d.mix, every:d.every, rival:'h'+HOUSE_DEF[i].rival,
      rel:'war', relT:0, alive:true, spawnT:6 + i*4,
      camp:{x:hx, y:hy, hp:430, maxHp:430, ty},
      str:0
    });
  });
}

function resetWar(){
  if (!WAR.camp) return;
  WAR.allies = []; WAR.units = []; WAR.shots = [];
  WAR.spawnT = 0.6; WAR.kills = 0; WAR.lost = 0; WAR.skirmishT = 34; WAR.panelOpen = false;
  WAR.camp.hp = WAR.camp.maxHp; WAR.camp.fallen = false;
  WAR.camp.upg = {wall:0, tower:0, barracks:0};
  WAR.walls.forEach(w => { w.hp = w.maxHp; if (!isGateTile(w.tx,w.ty)) setTile(w.tx,w.ty,T.WALL); });
  WAR.gates.forEach(g => { g.hp = g.maxHp; });
  WAR.houses.forEach(h => {
    h.rel = 'war'; h.relT = 0; h.alive = true; h.spawnT = 8 + Math.random()*6;
    h.camp.hp = h.camp.maxHp;
  });
  const t = WAR.towers[2]; if (t && WAR.towers.length > 2) WAR.towers.pop();
  const panel = document.getElementById('warPanel');
  if (panel) panel.classList.add('hidden');
  spawnAlly(); spawnAlly();
}

/* ---------- الوحدات ---------- */
function mkUnit(team, type, x, y, opt){
  const spec = US[type];
  const u = {
    team, type, x, y, r:11.5*(spec.size||1),
    hp:spec.hp, maxHp:spec.hp, spd:spec.spd, dmg:spec.dmg,
    face:Math.PI/2, state:'idle', st:0, atkCd:rnd(0.2,0.9),
    vx:0, vy:0, kvx:0, kvy:0, knock:0, hitFlash:0, step:rnd(0,6),
    dead:false, dieT:0, moving:false, target:null, aggro:spec.aggro,
    wp:[], pi:0, life:null, born:G.t
  };
  if (opt) Object.assign(u, opt);
  return u;
}

function spawnAlly(){
  const c = WAR.camp;
  if (!c || c.fallen) return;
  const types = ['spear','spear','bow','shield','spear','bow','shield','spear','shield'];
  const t = types[WAR.allies.length % types.length];
  const u = mkUnit('zill', t, c.x + rnd(-46,46), c.y + rnd(30,66));
  u.x = clamp(u.x, (c.x0+1)*TILE+20, (c.x1-1)*TILE+20);
  u.y = clamp(u.y, (c.y0+1)*TILE+20, (c.y1-1)*TILE+20);
  WAR.allies.push(u);
  spark(u.x, u.y-10, 8, '#ffd27a', 90, 0.4);
  ring(u.x, u.y, 70, 'rgba(255,220,150,0.5)');
}

/* سرية من بيت: بتطلع من معسكرهم وتمشي على الطريق */
function spawnWarband(h, opts){
  const o = opts || {};
  const fromTy = o.fromTy != null ? o.fromTy : Math.round(h.camp.y/TILE);
  const toTy = o.toTy != null ? o.toTy : (WAR.camp ? WAR.camp.cy : 96);
  const n = o.n || (3 + (Math.random() < 0.4 ? 1 : 0) + (h.zi >= 2 ? 1 : 0));
  const startX = o.x != null ? o.x : h.camp.x;
  const startY = o.y != null ? o.y : h.camp.y + 30;

  const waypoints = [];
  const step = fromTy < toTy ? 5 : -5;
  for (let ty=fromTy; step > 0 ? ty<=toTy : ty>=toTy; ty+=step){
    waypoints.push([pathX(ty)*TILE+20, ty*TILE+20]);
  }
  const endTy = o.goalTy != null ? o.goalTy : toTy;
  waypoints.push([pathX(endTy)*TILE+20, endTy*TILE+20]);
  if (o.goal) waypoints.push([o.goal.x, o.goal.y]);

  for (let i=0;i<n;i++){
    const type = i === 0 ? (h.mix.indexOf('captain') >= 0 ? 'captain' : h.mix[0]) : h.mix[i % h.mix.length];
    const u = mkUnit(h.id, type, startX + rnd(-24,24), startY + rnd(-16,26));
    u.wp = waypoints.slice();
    u.pi = 0;
    u.leader = i === 0;
    u.life = o.life || null;
    u.face = step > 0 ? Math.PI/2 : -Math.PI/2;
    u.atkCd = rnd(0.3,1.2);
    if (o.home) { u.home = o.home; u.life = o.life || 70; }
    WAR.units.push(u);
  }
  if (!o.quiet && h.rel === 'war' && o.toTy == null)
    warLog(h.name + ' بعتوا سرية على معسكرك', 'bad');
}

/* معركة بين بيتين قدام عين اللاعب */
function startSkirmish(){
  const pairs = WAR.houses.filter(h => h.alive);
  if (pairs.length < 2) return;
  const p = G.player;
  const a = pairs[Math.floor(Math.random()*pairs.length)];
  let b = pairs.find(h => h.id === a.rival && h.alive);
  if (!b) b = pairs.find(h => h.id !== a.id);
  if (!b) return;
  const side = Math.random() < 0.5 ? -1 : 1;
  const ax = p.x + side*330, ay = p.y - rnd(60,220);
  const bx = p.x - side*330, by = p.y + rnd(20,160);
  if (solidAt(ax,ay) || solidAt(bx,by)) return;
  spawnWarband(a, {x:ax, y:ay, fromTy:Math.round(ay/TILE), toTy:Math.round(ay/TILE),
                   goalTy:Math.round(ay/TILE), goal:{x:bx,y:by}, n:3, quiet:true, life:80});
  spawnWarband(b, {x:bx, y:by, fromTy:Math.round(by/TILE), toTy:Math.round(by/TILE),
                   goalTy:Math.round(by/TILE), goal:{x:ax,y:ay}, n:3, quiet:true, life:80});
  warLog(a.name + ' و' + b.name + ' بيتخانقوا قريب منك', 'info');
}

function hurtUnit(u, dmg, fx, fy){
  if (u.dead) return;
  u.hp -= dmg;
  u.hitFlash = 0.15;
  const a = Math.atan2(u.y-fy, u.x-fx);
  u.knock = 0.16; u.kvx = Math.cos(a); u.kvy = Math.sin(a);
  u.state = 'stagger'; u.st = 0.15;
  spark(u.x, u.y-u.r, 6, u.team === 'zill' ? '#ffe0a0' : '#ff9a6a', 150, 0.35);
  if (u.hp <= 0){
    u.hp = 0; u.dead = true; u.dieT = 0;
    u.dieRot = (Math.random() < 0.5 ? -1 : 1)*rnd(1.1,1.6);
    u.dieDir = a;
    dust(u.x, u.y, 6);
    spark(u.x, u.y-u.r, 10, '#e06a3a', 190, 0.5);
    if (u.team === 'zill'){ WAR.lost++; }
    else {
      WAR.kills++;
      G.coins += 2;
      LIFE.villages.forEach(v => {
        if (v.thanked) return;
        if (Math.hypot(u.x-v.x, u.y-v.y) < 280){
          v.thanked = true; G.coins += 20;
          floatText(v.x, v.y-40, '+٢٠ ◈', '#9fe0a0');
          warLog('أهل ' + v.name + ' شكروك على الحماية · ٢٠ ◈', 'good');
        }
      });
      floatText(u.x, u.y-28, '+٢', '#ffd97a');
      G.fire = Math.min(1, G.fire + 1/9);
    }
    SFX.die();
  }
}

function damageGate(g, dmg, x, y){
  g.hp -= dmg;
  spark(x||g.x, y||g.y-16, 6, '#c9a06a', 140, 0.35);
  if (g.hp <= 0){
    g.hp = 0;
    G.shake = Math.max(G.shake, 8);
    spark(g.x, g.y-16, 26, '#8a5a2c', 240, 0.8);
    warLog('البوابة اتكسرت', 'bad');
  }
}

function damageHouseCamp(h, dmg){
  if (!h.alive) return;
  h.camp.hp -= dmg;
  spark(h.camp.x + rnd(-40,40), h.camp.y + rnd(-20,20), 5, '#ffb35c', 140, 0.4);
  if (h.camp.hp <= 0){
    h.camp.hp = 0; h.alive = false; h.rel = 'war'; h.relT = 0;
    G.coins += 45;
    G.shake = Math.max(G.shake, 14);
    ring(h.camp.x, h.camp.y, 320, 'rgba(255,180,90,0.8)');
    spark(h.camp.x, h.camp.y-20, 40, '#ff9a4a', 300, 1.0);
    warLog('معسكر ' + h.name + ' وقع — ٤٥ ◈', 'good', true);
    WAR.units.forEach(u => { if (u.team === h.id) u.life = 0.1; });
    syncWarHud(true);
  }
}

/* ---------- الأهداف ---------- */
function structureTarget(u){
  if (u.team === 'zill'){
    for (let i=0;i<WAR.houses.length;i++){
      const h = WAR.houses[i];
      if (!h.alive || h.rel !== 'war') continue;
      const d = warDist(u, h.camp);
      if (d < 86) return {x:h.camp.x, y:h.camp.y, struct:true, hit:(dm) => damageHouseCamp(h, dm)};
    }
    return null;
  }
  const h = houseOf(u.team);
  if (!h || h.rel !== 'war' || !WAR.camp || WAR.camp.fallen) return null;
  const c = WAR.camp;
  for (let i=0;i<WAR.gates.length;i++){
    const g = WAR.gates[i];
    if (g.hp > 0 && warDist(u, g) < 66)
      return {x:g.x, y:g.y, struct:true, hit:(dm) => damageGate(g, dm, u.x, u.y)};
  }
  let bw = null, bd = 1e9;
  for (let i=0;i<WAR.walls.length;i++){
    const w = WAR.walls[i];
    if (w.hp <= 0) continue;
    const d = warDist(u, w);
    if (d < 54 && d < bd){ bd = d; bw = w; }
  }
  if (bw) return {x:bw.x, y:bw.y, struct:true, hit:(dm) => {
    bw.hp -= dm;
    spark(bw.x, bw.y-14, 5, '#8a5a2c', 130, 0.35);
    if (bw.hp <= 0){ bw.hp = 0; setTile(bw.tx,bw.ty,T.PATH); spark(bw.x,bw.y-10,20,'#6b4a2c',200,0.7); G.shake = Math.max(G.shake,5); }
  }};
  if (warDist(u, c) < 74) return {x:c.x, y:c.y, struct:true, hit:(dm) => hurtCamp(dm)};
  return null;
}

function hurtCamp(dmg){
  const c = WAR.camp;
  if (c.fallen) return;
  c.hp -= dmg;
  G.shake = Math.max(G.shake, 4);
  if (c.hp <= 0){
    c.hp = 0; c.fallen = true;
    WAR.allies.forEach(a => { a.life = 0.1; });
    warLog('المعسكر وقع — لازم تصلّحه', 'bad', true);
    G.shake = 18; G.flash = 0.35;
    syncWarHud(true);
  }
}

function pickTarget(u){
  const p = G.player;
  let best = null, bd = 1e9;
  const consider = (o) => {
    if (!o || o.dead) return;
    const d = warDist(u, o);
    if (d < bd){ bd = d; best = o; }
  };
  if (u.team === 'zill'){
    for (let i=0;i<WAR.units.length;i++){
      const v = WAR.units[i];
      if (!v.dead && rivals('zill', v.team)) consider(v);
    }
    for (let i=0;i<G.enemies.length;i++){
      const e = G.enemies[i];
      if (e.dead) continue;
      if (warDist(u, e) < 340) consider(e);
    }
  } else {
    if (!p.dead && houseRel(u.team) === 'war') consider(p);
    for (let i=0;i<WAR.allies.length;i++){ const a = WAR.allies[i]; if (!a.dead) consider(a); }
    for (let i=0;i<WAR.units.length;i++){
      const v = WAR.units[i];
      if (!v.dead && v.team !== u.team && rivals(u.team, v.team)) consider(v);
    }
  }
  if (best && bd <= (u.aggro || 250)) return best;
  return null;
}

/* ---------- الحركة ---------- */
function gateBlocked(u, nx, ny){
  if (u.team === 'zill') return false;
  const h = houseOf(u.team);
  if (!h || h.rel !== 'war') return false;
  for (let i=0;i<WAR.gates.length;i++){
    const g = WAR.gates[i];
    if (g.hp <= 0) continue;
    const gy = g.ty*TILE + 20;
    const tx = Math.floor(nx/TILE);
    if (tx >= g.tx0 && tx <= g.tx1){
      if ((u.y < gy && ny >= gy - 6) || (u.y > gy && ny <= gy + 6)) return true;
    }
  }
  return false;
}

function moveUnit(u, dx, dy){
  if (!dx && !dy) return;
  const nx = u.x + dx;
  if (!solidAt(nx + Math.sign(dx)*u.r, u.y) && !solidAt(nx, u.y - u.r*0.4) && !solidAt(nx, u.y + u.r*0.4) && !gateBlocked(u, nx, u.y)) u.x = nx;
  const ny = u.y + dy;
  if (!solidAt(u.x, ny + Math.sign(dy)*u.r) && !solidAt(u.x - u.r*0.5, ny) && !solidAt(u.x + u.r*0.5, ny) && !gateBlocked(u, u.x, ny)) u.y = ny;
  u.x = clamp(u.x, TILE, WORLD_W-TILE);
  u.y = clamp(u.y, TILE, WORLD_H-TILE);
}

function march(u, dt){
  const spec = US[u.type];
  if (u.wp && u.wp.length){
    const wp = u.wp[u.pi];
    if (!wp){ u.wp = []; return; }
    const dx = wp[0]-u.x, dy = wp[1]-u.y, d = Math.hypot(dx,dy);
    if (d < 26){ u.pi++; if (u.pi >= u.wp.length) u.wp = []; }
    else {
      moveUnit(u, dx/d*spec.spd*dt, dy/d*spec.spd*dt);
      u.face = Math.atan2(dy,dx);
      u.moving = true; u.step += dt*7;
    }
    return;
  }
  u.moving = false; u.step += dt*2.2;
}

function followPlayer(a, dt){
  const p = G.player;
  const i = WAR.allies.indexOf(a);
  const n = WAR.allies.length || 1;
  const off = (i - (n-1)/2);
  const ang = p.face + Math.PI + off*0.42;
  const R = 52 + Math.abs(off)*13;
  const gx = p.x + Math.cos(ang)*R, gy = p.y + Math.sin(ang)*R*0.82;
  const dx = gx-a.x, dy = gy-a.y, d = Math.hypot(dx,dy);
  if (d > 15){
    const sp = Math.min(a.spd*1.15, d*4.5);
    moveUnit(a, dx/d*sp*dt, dy/d*sp*dt);
    a.face = Math.atan2(dy,dx);
    a.moving = true; a.step += dt*9;
  } else {
    a.moving = false; a.step += dt*2.4;
    a.face = lerp(a.face, p.face, 0.1);
  }
}

function strike(u, tgt){
  const spec = US[u.type];
  if (!tgt) return;
  if (tgt.struct){
    if (warDist(u, tgt) < (spec.ranged ? spec.range : spec.reach + 26)){
      tgt.hit(spec.dmg);
      if (!spec.ranged) G.shake = Math.max(G.shake, 2);
    }
    return;
  }
  if (spec.ranged){
    WAR.shots.push({x:u.x, y:u.y-14, vx:Math.cos(u.face)*430, vy:Math.sin(u.face)*430,
                    dmg:spec.dmg, team:u.team, life:1.3});
    return;
  }
  const d = warDist(u, tgt);
  if (d > spec.reach + 22) return;
  if (tgt === G.player) hurtPlayer(spec.dmg, u.x, u.y);
  else if (tgt.team) hurtUnit(tgt, spec.dmg, u.x, u.y);
  else damageEnemy(tgt, spec.dmg, u.x, u.y, false);
  spark(u.x + Math.cos(u.face)*26, u.y - 10 + Math.sin(u.face)*26, 4, 'rgba(255,200,140,0.85)', 120, 0.3);
}

function updateUnit(u, dt){
  if (u.dead){ u.dieT += dt; return; }
  if (u.hitFlash > 0) u.hitFlash -= dt;
  if (u.life != null){
    u.life -= dt;
    if (u.life <= 0){ u.dead = true; u.dieT = 0; u.dieRot = rnd(-1.4,1.4); u.dieDir = u.face; return; }
  }
  if (u.knock > 0){ u.knock -= dt; moveUnit(u, u.kvx*190*dt, u.kvy*190*dt); }
  if (u.state === 'stagger'){ u.st -= dt; if (u.st <= 0) u.state = 'idle'; return; }
  const spec = US[u.type];

  let tgt = pickTarget(u);
  const st = structureTarget(u);
  if (st && (!tgt || warDist(u, st) < warDist(u, tgt))) tgt = st;
  u.target = tgt;

  if (tgt){
    const dx = tgt.x-u.x, dy = tgt.y-u.y, d = Math.hypot(dx,dy) || 1;
    u.face = Math.atan2(dy,dx);
    const want = spec.ranged ? spec.range*0.8 : spec.reach*0.78;
    if (d > want){
      moveUnit(u, dx/d*spec.spd*dt, dy/d*spec.spd*dt);
      u.moving = true; u.step += dt*8;
    } else {
      u.moving = false; u.step += dt*2.6;
      if (spec.ranged && d < spec.range*0.5) moveUnit(u, -dx/d*spec.spd*0.45*dt, -dy/d*spec.spd*0.45*dt);
      if (u.atkCd <= 0 && u.state === 'idle'){ u.state = 'windup'; u.st = 0; }
    }
  } else if (u.team === 'zill'){
    followPlayer(u, dt);
  } else {
    march(u, dt);
  }

  if (u.state === 'windup'){
    u.st += dt;
    if (u.st >= spec.windup){
      u.state = 'strike'; u.st = 0;
      u.atkCd = spec.ranged ? rnd(1.4,2.0) : rnd(0.85,1.25);
      strike(u, tgt);
    }
  } else if (u.state === 'strike'){
    u.st += dt;
    if (u.st > 0.2){ u.state = 'idle'; u.st = 0; }
  }
  if (u.atkCd > 0) u.atkCd -= dt;
}

/* ---------- تحديث الحرب ---------- */
function updateWar(dt){
  if (!WAR.camp || G.state !== 'play' || G.paused || arenaMode) return;
  const p = G.player;
  if (!p) return;
  const c = WAR.camp;

  // جنودك بيطلعوا لوحدهم
  const cap = 3 + c.upg.barracks*2;
  const every = Math.max(2.2, 5.4 - c.upg.barracks*0.9);
  if (!c.fallen && WAR.allies.length < cap){
    WAR.spawnT -= dt;
    if (WAR.spawnT <= 0){ WAR.spawnT = every; spawnAlly(); }
  }

  // الأبراج بترمي
  WAR.towers.forEach(t => {
    t.cd -= dt;
    if (t.cd > 0) return;
    const dmg = 12 + c.upg.tower*6;
    const range = 300 + c.upg.tower*30;
    let best = null, bd = range;
    WAR.units.forEach(u => {
      if (u.dead) return;
      if (!rivals('zill', u.team)) return;
      const d = warDist(t, u);
      if (d < bd){ bd = d; best = u; }
    });
    if (!best) return;
    t.cd = 1.5;
    const a = Math.atan2(best.y-t.y, best.x-t.x);
    WAR.shots.push({x:t.x, y:t.y-56, vx:Math.cos(a)*470, vy:Math.sin(a)*470, dmg, team:'zill', life:1.4, tower:true});
    SFX.block();
  });

  // البيوت: سرايا، وعلاقات
  WAR.houses.forEach(h => {
    if (!h.alive) return;
    if (h.relT > 0){
      h.relT -= dt;
      if (h.relT <= 0){
        h.relT = 0; h.rel = 'war';
        warLog('خلصت ' + (h.rel === 'ally' ? 'التحالف' : 'الهدنة') + ' مع ' + h.name, 'bad');
        syncWarHud(true);
      }
    }
    h.str = WAR.units.filter(u => !u.dead && u.team === h.id).length;
    if (h.rel === 'war'){
      h.spawnT -= dt;
      if (h.spawnT <= 0 && h.str < 5){
        h.spawnT = h.every + rnd(-2,3);
        const r = Math.random();
        if (r < 0.55 && WAR.camp && !WAR.camp.fallen){
          spawnWarband(h);
        } else {
          const foe = houseOf(h.rival);
          if (foe && foe.alive && foe.rel !== 'ally'){
            spawnWarband(h, {goal:{x:foe.camp.x, y:foe.camp.y}, goalTy:foe.camp.ty, n:3, quiet:true});
          } else if (WAR.camp) spawnWarband(h);
        }
      }
    }
  });

  // معركة عابرة قدام اللاعب
  WAR.skirmishT -= dt;
  if (WAR.skirmishT <= 0){ WAR.skirmishT = rnd(34,52); startSkirmish(); }

  for (let i=0;i<WAR.allies.length;i++) updateUnit(WAR.allies[i], dt);
  for (let i=0;i<WAR.units.length;i++) updateUnit(WAR.units[i], dt);

  // سهم الوحدات
  WAR.shots = WAR.shots.filter(s => {
    s.x += s.vx*dt; s.y += s.vy*dt; s.life -= dt;
    if (s.life <= 0) return false;
    if (solidAt(s.x, s.y)) return false;
    if (s.team === 'zill'){
      for (let i=0;i<WAR.units.length;i++){
        const u = WAR.units[i];
        if (u.dead || !rivals('zill', u.team)) continue;
        if (warDist(s, u) < u.r + 7){ hurtUnit(u, s.dmg, s.x - s.vx*0.04, s.y - s.vy*0.04); return false; }
      }
      for (let i=0;i<G.enemies.length;i++){
        const e = G.enemies[i];
        if (e.dead) continue;
        if (warDist(s, e) < e.r + 7){ damageEnemy(e, s.dmg, s.x, s.y, false); return false; }
      }
    } else {
      if (!G.player.dead && warDist(s, G.player) < G.player.r + 7){
        hurtPlayer(s.dmg, s.x - s.vx*0.04, s.y - s.vy*0.04); return false;
      }
      for (let i=0;i<WAR.allies.length;i++){
        const a = WAR.allies[i];
        if (a.dead) continue;
        if (warDist(s, a) < a.r + 7){ hurtUnit(a, s.dmg, s.x - s.vx*0.04, s.y - s.vy*0.04); return false; }
      }
      for (let i=0;i<WAR.units.length;i++){
        const u = WAR.units[i];
        if (u.dead || u.team === s.team) continue;
        if (!rivals(s.team, u.team)) continue;
        if (warDist(s, u) < u.r + 7){ hurtUnit(u, s.dmg, s.x, s.y); return false; }
      }
    }
    return true;
  });

  WAR.allies = WAR.allies.filter(a => !(a.dead && a.dieT > 2.6));
  WAR.units = WAR.units.filter(u => !(u.dead && u.dieT > 2.6));
}

/* ---------- رسم المعسكر ---------- */
function drawWallSeg(w){
  const x = w.x, y = w.y;
  const hp = w.hp / w.maxHp;
  const dead = w.hp <= 0;
  ctx.save();
  ctx.fillStyle = 'rgba(24,12,4,0.30)';
  ctx.beginPath(); ctx.ellipse(x + SHAD.x*12, y + 2.5, 27, 7.5, 0.16, 0, Math.PI*2); ctx.fill();
  if (dead){
    ctx.fillStyle = 'rgba(60,40,24,0.55)';
    ctx.beginPath(); ctx.ellipse(x, y, 18, 5, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore();
    return;
  }
  const posts = hp < 0.45 ? 3 : 4;
  for (let i=0;i<posts;i++){
    const px = x - 15 + i*10.2;
    const hh = 26 + hash2(w.tx*7+i, w.ty*13)*8 - (hp < 0.7 ? (1-hp)*8 : 0);
    const lean = w.tilt*(i-1.5);
    ctx.fillStyle = i % 2 ? '#5a3d24' : '#68492c';
    ctx.beginPath();
    ctx.moveTo(px-4.4, y);
    ctx.lineTo(px-4.4+lean, y-hh);
    ctx.lineTo(px+lean, y-hh-4.5);
    ctx.lineTo(px+4.4+lean, y-hh);
    ctx.lineTo(px+4.4, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,226,170,0.16)';
    ctx.fillRect(px-4.2+lean, y-hh+1, 1.7, hh-2);
    ctx.strokeStyle = 'rgba(20,12,6,0.55)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(px+4.4, y); ctx.lineTo(px+4.4+lean, y-hh); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(52,34,18,0.85)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(x-17, y-17); ctx.lineTo(x+17, y-15); ctx.stroke();
  if (hp < 0.7){
    ctx.strokeStyle = 'rgba(20,10,4,0.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x-4, y-20); ctx.lineTo(x-1, y-9); ctx.lineTo(x+3, y-14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGate(g){
  const x = g.x, y = g.y;
  const broken = g.hp <= 0;
  ctx.save();
  ctx.fillStyle = 'rgba(24,12,4,0.32)';
  ctx.beginPath(); ctx.ellipse(x + SHAD.x*10, y + 3, 56, 11, 0.1, 0, Math.PI*2); ctx.fill();
  [-44, 44].forEach((off, i) => {
    const px = x + off;
    ctx.fillStyle = '#5f4126';
    ctx.beginPath();
    ctx.moveTo(px-8, y); ctx.lineTo(px-7, y-52); ctx.lineTo(px, y-58); ctx.lineTo(px+7, y-52); ctx.lineTo(px+8, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,226,170,0.18)';
    ctx.fillRect(px-6.4, y-50, 2.6, 48);
    ctx.strokeStyle = 'rgba(18,10,5,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  });
  if (!broken){
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(x-52, y-56, 104, 8);
    ctx.strokeStyle = 'rgba(18,10,5,0.65)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(x-52, y-56, 104, 8);
    const sway = Math.sin(G.t*1.6)*2.5;
    ctx.fillStyle = '#b8391c';
    ctx.beginPath();
    ctx.moveTo(x-9, y-50);
    ctx.quadraticCurveTo(x+4, y-48+sway, x+11, y-38+sway);
    ctx.lineTo(x+11, y-20+sway);
    ctx.quadraticCurveTo(x+2, y-26+sway, x-9, y-26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1.6; ctx.stroke();
    drawEmblem(x+1, y-38+sway*0.7, 5.2, 'flame', '#ffcf6b');
    if (g.hp < g.maxHp){
      const w = 92, f = g.hp/g.maxHp;
      ctx.fillStyle = 'rgba(10,6,4,0.7)'; ctx.fillRect(x-w/2, y-72, w, 5);
      ctx.fillStyle = f > 0.4 ? '#e0a44b' : '#c2452a'; ctx.fillRect(x-w/2, y-72, w*f, 5);
    }
  } else {
    ctx.strokeStyle = '#4a3120'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x-40, y-4); ctx.lineTo(x-10, y-34);
    ctx.moveTo(x+38, y-2); ctx.lineTo(x+12, y-26);
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,24,12,0.5)';
    ctx.beginPath(); ctx.ellipse(x, y-6, 46, 12, 0, 0, Math.PI*2); ctx.fill();
  }
  ctx.restore();
      }
