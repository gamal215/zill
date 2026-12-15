/* ظِلّ — جزء من لعبة ظِلّ التِّنِّين. © جمال أيمن ٢٠٢٦ */
'use strict';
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
