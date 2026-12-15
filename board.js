/* ظِلّ التِّنِّين — عرش الرمل
   لعبة استراتيجية خفيفة، كل الرسم بالكود. © جمال أيمن ٢٠٢٦ */
(() => {
'use strict';

/* ============================ البيانات ============================ */

const HOUSES = {
  sarab:{id:'sarab',name:'بيت السَّراب',short:'السَّراب',color:'#2C3F6B',light:'#9AAAD2',
    trait:'تجارة',traitDesc:'+٢ ذهب كل دور من التجارة',emblem:'eye'},
  ramad:{id:'ramad',name:'بيت الرَّماد',short:'الرَّماد',color:'#B23A1E',light:'#E58A6B',
    trait:'حرب',traitDesc:'هجومك أقوى بـ٢٥٪',emblem:'flame'},
  nakhl:{id:'nakhl',name:'بيت النَّخل',short:'النَّخل',color:'#2F5D46',light:'#84AE93',
    trait:'حشد',traitDesc:'التجنيد ٢ ذهب مقابل ٤ حامية',emblem:'palm'},
  milh:{id:'milh',name:'بيت المِلح',short:'المِلح',color:'#41647A',light:'#8FB4C7',
    trait:'سياسة',traitDesc:'حلفاؤك يدفعون أكثر، والخيانة تكلّفك شرفًا أقل',emblem:'wave'}
};
const HOUSE_IDS = ['sarab','ramad','nakhl','milh'];

const PROVINCES = [
  {name:'الصحراء الحمراء',icon:'dunes',  income:1,def:0,  c:0,r:0,start:'sarab'},
  {name:'بركان الرَّماد', icon:'volcano',income:3,def:0,  c:1,r:0,start:'ramad',dragonSite:true},
  {name:'قِلاع الجُرف',   icon:'cliffs', income:2,def:.3, c:2,r:0,start:'ramad'},
  {name:'واحة النَّخل',   icon:'palm',   income:2,def:0,  c:0,r:1,start:'sarab'},
  {name:'حَجَر الشمس',    icon:'throne', income:3,def:.35,c:1,r:1,start:null,throne:true,garrison:8},
  {name:'ميناء المِلح',   icon:'ship',   income:3,def:0,  c:2,r:1,start:'milh'},
  {name:'ممرّ التِّنِّين', icon:'pass',   income:1,def:.3, c:0,r:2,start:'nakhl'},
  {name:'سُهول القمح',    icon:'wheat',  income:2,def:0,  c:1,r:2,start:'nakhl'},
  {name:'البحيرة السوداء',icon:'lake',   income:2,def:0,  c:2,r:2,start:'milh'}
];
const ADJ = [[1,3],[0,2,4],[1,5],[0,4,6],[1,3,5,7],[2,4,8],[3,7],[6,4,8],[7,5]];

const CAP = 24;              // أقصى حامية في الإقليم
const LEVY_CAP = 8;          // الحامية المجانية بتوقف عند كده
const THRONE_CAP = 10;       // العرش مش قلعة: بياخد ١٠ حامية بالكتير
const DRAGON_COST = 16;      // ذهب لفقس البيضة
const DRAGON_CD = 4;         // أدوار بين نار وأخرى
const THRONE_HOLD = 3;       // أدوار على العرش للفوز

/* ============================ أدوات ============================ */
const $ = s => document.querySelector(s);
const clamp = (v,a,b) => v<a?a:v>b?b:v;
const ri = n => Math.floor(Math.random()*n);
const pick = a => a[ri(a.length)];
const inList = (h,list) => list.indexOf(h) >= 0;
function shuffled(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=ri(i+1);[b[i],b[j]]=[b[j],b[i]];}return b;}

/* ============================ الصوت ============================ */
let AC = null, muted = false;
function ac(){
  if (muted) return null;
  if (!AC) { try { AC = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){ return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq,dur,type,vol,slideTo){
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type||'sine'; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime+dur);
  g.gain.value = vol||0.05;
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime+dur);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime+dur+0.02);
}
const SFX = {
  tap(){ tone(420,0.06,'triangle',0.035); },
  coin(){ tone(760,0.09,'triangle',0.04); setTimeout(()=>tone(980,0.1,'triangle',0.03),60); },
  win(){ tone(220,0.22,'sawtooth',0.04,120); setTimeout(()=>tone(160,0.3,'square',0.03,80),110); },
  lose(){ tone(180,0.3,'sine',0.05,90); },
  dragon(){ tone(90,0.5,'sawtooth',0.05,48); setTimeout(()=>tone(300,0.35,'square',0.02,140),90); },
  hatch(){ tone(140,0.4,'sine',0.05,260); setTimeout(()=>tone(520,0.25,'triangle',0.03),220); }
};

/* ============================ الحالة ============================ */
let S = null;
let frameT = 0;

function newGame(playerId){
  S = {
    player: playerId,
    turn: 1,
    moves: 2,
    busy: false,
    over: false,
    winner: null,
    sel: null,
    target: null,
    gold:{}, honour:{}, dragon:{}, alive:{}, streak:{}, fireCd:{},
    alliances:[],
    provs: PROVINCES.map((p,i) => ({
      i, name:p.name, icon:p.icon, income:p.income, def:p.def, c:p.c, r:p.r,
      throne:!!p.throne, dragonSite:!!p.dragonSite,
      owner: p.start || null,
      troops: p.start ? 4 : (p.garrison || 8)
    })),
    anim:{ fire:null, flash:null, shake:0 },
    eventsFired: 0,
    lastEventTurn: -9,
    log: []
  };
  HOUSE_IDS.forEach((h,i) => {
    S.gold[h]   = h === playerId ? 7 : 6;
    S.honour[h] = 5;
    S.dragon[h] = false;
    S.alive[h]  = true;
    S.streak[h] = 0;
    S.fireCd[h] = 0;
  });
  // تحالفات بداية: لا شيء، الجميع أعداء
  log('اخترت ' + HOUSES[playerId].name + ' — العرش في حَجَر الشمس، محمي بـ٨ حامية.', 'good');
  log('تملك دورين كل جولة. اضغط على إقليم من إقاليمك.', '');
  beginTurnFor(playerId, true);
}

/* ============================ منطق مساعد ============================ */
const house = h => HOUSES[h];
const provsOf = h => S.provs.filter(p => p.owner === h);
const owned = (h,n) => provsOf(h).length >= n;
const alliesOf = h => S.alliances.filter(a => inList(h,a)).map(a => a[0]===h?a[1]:a[0]);
const areAllied = (a,b) => S.alliances.some(p => (p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a));
function addAlliance(a,b){
  if (areAllied(a,b)) return;
  S.alliances.push([a,b]);
}
function dropAlliance(a,b){
  S.alliances = S.alliances.filter(p => !((p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a)));
}
function recruitCost(h){ return h === 'nakhl' ? 2 : 3; }
function capOf(p){ return p.throne ? THRONE_CAP : CAP; }
function attackMul(h){
  let m = 1;
  if (h === 'ramad') m *= 1.25;
  if (S.dragon[h]) m *= 1.30;
  return m;
}
function defenceMul(p){
  return 1 + (p.def || 0);
}
// البيوت كلها بتتحد ضد صاحب العرش
function coalitionMul(to){ return (to.throne && to.owner) ? 1.25 + 0.12*(S.streak[to.owner]||0) : 1; }
function attackPower(h, from, to){
  return Math.max(1, Math.round(from.troops * 0.6)) * attackMul(h) * coalitionMul(to);
}
const atkPower = (h,p) => Math.round(p.troops * 0.7) * attackMul(h);
const defPower = p => p.troops * defenceMul(p);
const DICE = () => 0.75 + Math.random()*0.5;
function odds(A, D, n){
  n = n || 220;
  if (D <= 0) return 1;
  let w = 0;
  for (let i=0;i<n;i++) if (A*DICE() > D*DICE()) w++;
  return w/n;
}

function log(msg, cls){
  S.log.push({msg, cls:cls||''});
  if (S.log.length > 40) S.log.shift();
  const el = $('#log');
  if (!el) return;
  const d = document.createElement('div');
  d.textContent = msg;
  if (cls) d.className = cls;
  el.prepend(d);
  while (el.children.length > 3) el.lastChild.remove();
}

function setHint(t){ const h = $('#hint'); if (h) h.textContent = t; }

/* ============================ الدور ============================ */
function beginTurnFor(h, first){
  if (S.over) return;
  const mine = provsOf(h);
  if (!mine.length){ eliminate(h); return; }

  // دخل الذهب
  let inc = 0;
  mine.forEach(p => { inc += p.income; });
  if (h === 'sarab') inc += 2;
  const al = alliesOf(h);
  al.forEach(() => { inc += h === 'milh' ? 2 : 1; });
  const throneNow = S.provs.find(p => p.throne);
  if (throneNow.owner && throneNow.owner !== h && S.streak[throneNow.owner] >= 1) inc += 2;
  S.gold[h] += inc;

  // حامية جديدة
  mine.forEach(p => { if (p.troops < LEVY_CAP) p.troops += 1; });

  // عدّاد العرش
  const throne = S.provs.find(p => p.throne);
  if (throne.owner === h) S.streak[h] += 1; else S.streak[h] = 0;
  if (S.streak[h] >= THRONE_HOLD){ S.endReason = 'throne'; gameOver(h); return; }

  if (S.fireCd[h] > 0) S.fireCd[h] -= 1;

  if (h === S.player){
    S.moves = 2;
    S.sel = null; S.target = null;
    if (!first) log('دور ' + S.turn + ': +' + inc + ' ذهب، +١ حامية لكل إقليم.', 'good');
    if (throne.owner === h) log('أنت على العرش — ' + S.streak[h] + '/' + THRONE_HOLD + ' أدوار. اثبت!', 'dragon');
    else if (throne.owner) log(HOUSES[throne.owner].short + ' على العرش: ' + S.streak[throne.owner] + '/' + THRONE_HOLD, 'bad');
    syncAll();
    if (!first && Math.random() < 0.42) maybeEvent();
  }
}

function eliminate(h){
  if (!S.alive[h]) return;
  S.alive[h] = false;
  S.streak[h] = 0;
  S.alliances = S.alliances.filter(p => !inList(h,p));
  log('سقط ' + HOUSES[h].name + ' — مفيش إقاليم.', h === S.player ? 'bad' : 'good');
  if (h === S.player){ S.endReason = 'elim'; gameOver(S.provs.find(p=>p.owner && p.owner!==h)?.owner || 'milh'); }
}

function gameOver(winner){
  if (S.over) return;
  S.over = true;
  S.winner = winner;
  S.busy = true;
  if (winner === S.player) SFX.win(); else SFX.lose();
  syncAll();
  showEnd(winner);
}

/* ============================ القتال ============================ */
function resolveAttack(from, to){
  const h = from.owner;
  const send = Math.max(1, Math.round(from.troops * 0.7));
  const A = send * attackMul(h) * coalitionMul(to);
  const D = defPower(to);
  const win = A*DICE() > D*DICE();
  let atkLoss, defLoss;
  if (win){
    atkLoss = clamp(Math.ceil(send * (0.2 + 0.3 * Math.min(1, D / Math.max(1,A)))), 1, Math.max(1, send-1));
    defLoss = to.troops;
    from.troops = Math.max(1, from.troops - send);
    to.owner = h;
    to.troops = Math.min(capOf(to), Math.max(1, send - atkLoss));
  } else {
    atkLoss = Math.max(1, Math.ceil(send * 0.55));
    defLoss = Math.max(0, Math.ceil(to.troops * 0.3));
    to.troops = Math.max(1, to.troops - defLoss);
    from.troops = Math.max(1, from.troops - atkLoss);
  }
  if (win && to.throne){
    S.streak = {sarab:0,ramad:0,nakhl:0,milh:0};
    to.troops = Math.min(capOf(to), to.troops + 1);
  }
  return {win, atkLoss, defLoss, send, from, to, house:h, A:Math.round(A), D:Math.round(D)};
}

function captureCheck(houseId){
  if (houseId && !provsOf(houseId).length) eliminate(houseId);
}

function doAttack(fromIdx, toIdx, quiet){
  const from = S.provs[fromIdx], to = S.provs[toIdx];
  const prevOwner = to.owner;
  const res = resolveAttack(from, to);
  if (prevOwner) captureCheck(prevOwner);
  const atkName = HOUSES[res.house].short;
  if (res.win){
    log(atkName + ' خد ' + to.name + ' من ' + (prevOwner ? HOUSES[prevOwner].short : 'الحامية') +
        ' (خسر ' + res.atkLoss + ' من ' + res.send + ')', res.house === S.player ? 'good' : 'bad');
    S.anim.flash = {i:to.i, t:frameT, color:'#ffdca0'};
    S.anim.shake = 0.5;
    SFX.win();
  } else {
    log(atkName + ' هجم على ' + to.name + ' واتصدّ (' + res.atkLoss + ' خسارة، الحامية ' + to.troops + ')',
        res.house === S.player ? 'bad' : 'good');
    S.anim.flash = {i:to.i, t:frameT, color:'#ff8a5c'};
    SFX.lose();
  }
  if (S.provs.find(p=>p.throne).owner === S.player && res.win){
    log('خدت العرش! اثبت عليه ' + THRONE_HOLD + ' أدوار.', 'dragon');
  }
  syncAll();
  return res;
}

/* ============================ أفعال اللاعب ============================ */
function canRecruit(p){
  if (!p || p.owner !== S.player) return false;
  return S.gold[S.player] >= recruitCost(S.player) && p.troops < capOf(p) && !S.busy && !S.over;
}
function doRecruit(){
  const p = S.provs[S.sel];
  if (!canRecruit(p)) return;
  S.gold[S.player] -= recruitCost(S.player);
  p.troops = Math.min(capOf(p), p.troops + 4);
  SFX.coin();
  log('جنّدت ٤ حامية في ' + p.name + ' (بقى ' + p.troops + ').', 'good');
  S.anim.flash = {i:p.i, t:frameT, color:'#a8e6b0'};
  syncAll();
}
function canHatch(){
  const mine = provsOf(S.player);
  return !S.dragon[S.player] && mine.some(p => p.dragonSite) && S.gold[S.player] >= DRAGON_COST && S.moves > 0 && !S.busy;
}
function doHatch(){
  if (!canHatch()) return;
  S.gold[S.player] -= DRAGON_COST;
  S.dragon[S.player] = true;
  S.moves--;
  SFX.hatch();
  log('فقس التنين! هجومك بقى أقوى، ومعاك نار التنين.', 'dragon');
  const site = provsOf(S.player).find(p => p.dragonSite);
  S.anim.fire = {i:site.i, t:frameT, kind:'hatch'};
  afterAction();
}
function canFire(){
  return S.dragon[S.player] && S.fireCd[S.player] === 0 && S.moves > 0 && !S.busy;
}
function doFire(targetIdx){
  if (!canFire()) return;
  const p = S.provs[targetIdx];
  if (!p || p.owner === S.player) return;
  const killed = Math.max(1, Math.ceil(p.troops * 0.6));
  p.troops = Math.max(1, p.troops - killed);
  S.fireCd[S.player] = DRAGON_CD;
  S.moves--;
  SFX.dragon();
  log('نار التنين على ' + p.name + ': ' + killed + ' حامية اتحرقت. فاضل ' + p.troops + '.', 'dragon');
  S.anim.fire = {i:p.i, t:frameT, kind:'fire'};
  S.anim.shake = 0.8;
  afterAction();
}
function afterAction(){
  S.sel = null; S.target = null;
  if (S.moves <= 0){ setTimeout(()=>{ if (!S.over && !S.busy) endTurn(); }, 520); }
  else syncAll();
  syncAll();
}

/* ============================ السياسة ============================ */
function allianceChance(from, to){
  const power = h => provsOf(h).reduce((s,p)=>s+p.troops,0);
  const strong = power(from) > power(to);
  let c = 0.22 + S.honour[from] * 0.06 + (from === 'milh' ? 0.22 : 0);
  if (strong) c += 0.18;
  if (S.dragon[from]) c += 0.12;
  const throne = S.provs.find(p=>p.throne);
  if (throne.owner && throne.owner !== to) c += 0.15;   // خايفين من صاحب العرش
  c -= S.honour[from] < 3 ? 0.25 : 0;
  return clamp(c, 0.08, 0.92);
}
function playerOfferAlliance(target){
  if (S.moves <= 0 || S.busy || !S.alive[target]) return;
  if (areAllied(S.player,target)) { toast('إنتوا حلفاء أصلًا'); return; }
  if (alliesOf(S.player).length >= 1){ toast('عندك حليف واحد بس'); closeSheet(); return; }
  const ch = allianceChance(S.player, target);
  S.moves--;
  if (Math.random() < ch){
    addAlliance(S.player, target);
    log(HOUSES[target].short + ' وافقوا على التحالف معاك.', 'good');
    SFX.coin();
  } else {
    log(HOUSES[target].short + ' رفضوا التحالف. جرب لما تكون أقوى.', 'bad');
    SFX.tap();
  }
  closeSheet();
  afterAction();
}
function betray(h, victim){
  dropAlliance(h, victim);
  const loss = h === 'milh' ? 1 : 3;
  S.honour[h] = Math.max(0, S.honour[h] - loss);
}

/* ============================ الأحداث ============================ */
const EVENTS = [
  {id:'sellswords', title:'قائـد مـأجـور', text:'فارس بلا بيت عنده ٣ حامية وعايز يخدم. عايز ٤ ذهب.',
   choices:[
     {label:'ادفع ٤ ذهب', ok:s=>s.gold[s.player]>=4, apply:s=>{ s.gold[s.player]-=4; frontProv(s).troops=Math.min(CAP, frontProv(s).troops+3); return 'المرتزقة انضموا لأقرب إقليم ليك (+٣ حامية).'; }},
     {label:'ارفض', apply:()=>'الفارس مشي لبيت تاني.'}
   ]},
  {id:'governor', title:'حـاكـم بـيـفـكـر يـخـون', text:'حاكم إقليم ليك بيساوم على ولائه.',
   choices:[
     {label:'ادفع ٣ ذهب لترضيه', ok:s=>s.gold[s.player]>=3, apply:s=>{ s.gold[s.player]-=3; s.honour[s.player]=Math.min(10,s.honour[s.player]+1); return 'رضي، وشرفك زاد.'; }},
     {label:'سيبها', apply:s=>{ const p=frontProv(s); p.troops=Math.max(1,p.troops-2); return 'خد ٢ حامية ومشي: ' + p.name + ' بقيت أضعف.'; }}
   ]},
  {id:'caravan', title:'قـافـلـة تـجـار', text:'قافلة عبرت الصحراء وعرضت عليك بضاعتها.',
   choices:[
     {label:'خد الذهب (+٥)', apply:s=>{ s.gold[s.player]+=5; return '+٥ ذهب للخزنة.'; }},
     {label:'خد الرجال (+٣ حامية)', apply:s=>{ frontProv(s).troops=Math.min(CAP,frontProv(s).troops+3); return 'التجار سابوا ٣ حراس معاك.'; }}
   ]},
  {id:'plague', title:'وبـاء فـي الـمـيـنـاء', text:'مرض بيمشي في الإقاليم الساحلية.',
   choices:[
     {label:'ادفع ٣ ذهب للدواء', ok:s=>s.gold[s.player]>=3, apply:s=>{ s.gold[s.player]-=3; return 'اتحاصر الوباء.'; }},
     {label:'مفيش فلوس', apply:s=>{ const p=richestProv(s); p.troops=Math.max(1,p.troops-3); return 'خسرت ٣ حامية في ' + p.name + '.'; }}
   ]},
  {id:'poet', title:'شـاعـر الـبـلاط', text:'شاعر كتب فيك قصيدة هتتنقل بين البيوت.',
   choices:[
     {label:'اكرمه', apply:s=>{ s.honour[s.player]=Math.min(10,s.honour[s.player]+2); return '+٢ شرف. البيوت بتحترم كلمتك.'; }},
     {label:'اطرده', apply:s=>{ s.gold[s.player]+=2; return 'خدت هداياه (+٢ ذهب) بس سمعتك اتأثرت.'; }}
   ]},
  {id:'spy', title:'جـاسـوس فـي الـقـصـر', text:'جاسوس بيبيع أسرار أقوى بيت.',
   choices:[
     {label:'اشتري الأسرار (٢ ذهب)', ok:s=>s.gold[s.player]>=2, apply:s=>{ s.gold[s.player]-=2; const t=strongestFoe(s); if(t) t.troops=Math.max(1,t.troops-2); return 'عرفت خططه: خسر ٢ حامية في ' + (t?t.name:'حدوده') + '.'; }},
     {label:'بلاش', apply:()=>'الجاسوس مشي.'}
   ]},
  {id:'oath', title:'قـسـم الـولاء', text:'قادة جيشك عايزين يقسموا لك يمين الولاء قدام الناس.',
   choices:[
     {label:'خذ اليمين', apply:s=>{ s.honour[s.player]=Math.min(10,s.honour[s.player]+1); return '+١ شرف.'; }},
     {label:'استنى', apply:s=>{ s.gold[s.player]+=3; return 'وفّرت مصاريف الحفل (+٣ ذهب).'; }}
   ]},
  {id:'dragonEgg', title:'صـوت مـن الـبـركان', text:'صوت جوه بركان الرماد... حاجة بتتنفس.',
   choices:[
     {label:'ابعت رجالة تشوف', apply:s=>{ const p=s.provs.find(x=>x.dragonSite); if(p && p.owner===s.player){ s.gold[s.player]+=4; return 'لقوا كنز مدفون جانب البيضة (+٤ ذهب).'; } return 'مفيش حاجة، البركان بعيد عنك.'; }},
     {label:'سيبها', apply:()=>'البركان سكت.'}
   ]}
];
function frontProv(s){
  const mine = s.provs.filter(p=>p.owner===s.player);
  const foes = new Set();
  mine.forEach(p => ADJ[p.i].forEach(j => { if (s.provs[j].owner !== s.player) foes.add(j); }));
  const frontier = mine.filter(p => ADJ[p.i].some(j => s.provs[j].owner !== s.player));
  const list = frontier.length ? frontier : mine;
  return list.sort((a,b)=>a.troops-b.troops)[0];
}
function richestProv(s){
  return s.provs.filter(p=>p.owner===s.player).sort((a,b)=>b.income-a.income)[0];
}
function strongestFoe(s){
  return s.provs.filter(p=>p.owner && p.owner!==s.player).sort((a,b)=>b.troops-a.troops)[0];
}
function maybeEvent(){
  if (S.over || S.busy) return;
  if (S.turn - S.lastEventTurn < 3) return;
  S.lastEventTurn = S.turn;
  const ev = pick(EVENTS.filter(e => e.id !== 'dragonEgg' || provsOf(S.player).some(p=>p.dragonSite)));
  S.busy = true;
  showEvent(ev);
}

/* ============================ الذكاء الصناعي ============================ */
const AGGRO = {sarab:0.52, ramad:0.44, nakhl:0.48, milh:0.56};

function bestAttack(h){
  const threshold = AGGRO[h] || 0.5;
  const counts = {};
  HOUSE_IDS.forEach(x => counts[x] = provsOf(x).length);
  const lead = Math.max.apply(null, HOUSE_IDS.map(x=>counts[x]));
  let best = null;
  provsOf(h).forEach(from => {
    if (from.troops < 5) return;
    ADJ[from.i].forEach(j => {
      const to = S.provs[j];
      if (to.owner === h) return;
      const allied = to.owner ? areAllied(h, to.owner) : false;
      const A = Math.round(from.troops * 0.7) * attackMul(h) * coalitionMul(to);
      const D = defPower(to);
      const urgent = !!(to.throne && to.owner && S.streak[to.owner] >= 1);
      const p = odds(A, D, 70);
      if (p < (urgent ? 0.3 : threshold)) return;
      const left = from.troops - Math.round(from.troops * 0.7);
      const exposed = ADJ[from.i].some(k => k !== to.i && S.provs[k].owner !== h);
      if (left < 2 || (exposed && left < 3)) return;
      if (allied){
        const bp = h === 'ramad' ? 0.55 : 0.18;
        if (Math.random() > bp) return;
      }
      let score = p;
      if (to.throne) score += 0.55;
      if (urgent) score += 1.0;
      if (to.owner === S.player && S.turn <= 3) score -= 0.35;
      if (to.owner && counts[to.owner] >= lead) score += 0.2;
      if (!best || score > best.score) best = {from, to, score, betray:allied};
    });
  });
  return best;
}

function pickFront(h){
  const mine = provsOf(h).filter(p => p.troops < capOf(p));
  if (!mine.length) return null;
  const frontier = mine.filter(p => ADJ[p.i].some(j => S.provs[j].owner !== h));
  const list = frontier.length ? frontier : mine;
  list.sort((a,b)=>a.troops-b.troops);
  return list[0];
}

function aiDiplomacy(h){
  if (alliesOf(h).length >= 1) return;
  const others = HOUSE_IDS.filter(x => x !== h && S.alive[x] && !areAllied(h,x));
  if (!others.length) return;
  const power = x => provsOf(x).reduce((s,p)=>s+p.troops,0);
  const leader = HOUSE_IDS.filter(x=>S.alive[x]).sort((a,b)=>power(b)-power(a))[0];
  const partner = others.filter(x=>x!==leader).sort((a,b)=>power(a)-power(b))[0];
  if (!partner) return;
  if (partner === S.player){
    if (S.busy && !S.aiPhase) return;
    if (Math.random() < 0.55) showAllianceOffer(h);
    return;
  }
  if (Math.random() < allianceChance(h, partner)){
    addAlliance(h, partner);
    log(HOUSES[h].short + ' و' + HOUSES[partner].short + ' اتحالفوا ضد ' + HOUSES[leader].short + '.', 'bad');
  }
}

function aiTurn(h){
  for (let m=0; m<2; m++){
    if (S.over || !S.alive[h]) return;
    const mine = provsOf(h);
    if (!mine.length) return;

    // ١) فقس التنين
    const site = mine.find(p => p.dragonSite);
    if (!S.dragon[h] && site && S.gold[h] >= DRAGON_COST){
      S.gold[h] -= DRAGON_COST;
      S.dragon[h] = true;
      log(HOUSES[h].short + ' فقسوا تنين في ' + site.name + '!', 'dragon');
      S.anim.fire = {i:site.i, t:frameT, kind:'hatch'};
      continue;
    }
    // ٢) نار التنين
    if (S.dragon[h] && S.fireCd[h] === 0 && Math.random() < 0.65){
      const t = S.provs.filter(p => p.owner && p.owner !== h && !areAllied(h,p.owner))
                         .sort((a,b)=>b.troops-a.troops)[0];
      if (t && t.troops >= 4){
        const killed = Math.max(1, Math.ceil(t.troops*0.6));
        t.troops = Math.max(1, t.troops - killed);
        S.fireCd[h] = DRAGON_CD;
        log('نار ' + HOUSES[h].short + ' على ' + t.name + ': −' + killed + ' حامية.', 'dragon');
        S.anim.fire = {i:t.i, t:frameT, kind:'fire'};
        continue;
      }
    }
    // ٣) هجوم
    const plan = bestAttack(h);
    if (plan && (plan.score > 0.5 || Math.random() < 0.15)){
      if (plan.betray){
        betray(h, plan.to.owner);
        log(HOUSES[h].short + ' غدروا بحليفهم ' + HOUSES[plan.to.owner].short + '!', 'bad');
      }
      doAttack(plan.from.i, plan.to.i, true);
      if (S.over) return;
      continue;
    }
    // ٤) سياسة
    if (Math.random() < 0.5) aiDiplomacy(h);
  }
  aiSpend(h);
}

function aiSpend(h){
  let guard = 0;
  while (S.gold[h] >= recruitCost(h) && guard++ < 8){
    const throneP = provsOf(h).find(p => p.throne && p.troops < capOf(p));
    const t = throneP || pickFront(h);
    if (!t) break;
    S.gold[h] -= recruitCost(h);
    t.troops = Math.min(capOf(t), t.troops + 4);
  }
}

/* ============================ إدارة الجولة ============================ */
function endTurn(){
  if (S.over || S.busy) return;
  closeSheet(); closeModal();
  S.sel = null; S.target = null;
  S.moves = 0;
  syncAll();
  runAiPhase();
}

function runAiPhase(){
  S.busy = true;
  S.aiPhase = true;
  syncAll();
  const order = HOUSE_IDS.filter(h => h !== S.player);
  let k = 0;
  const step = () => {
    if (S.over){ S.busy = false; S.aiPhase = false; return; }
    while (k < order.length && !S.alive[order[k]]) k++;
    if (k >= order.length){ S.aiPhase = false; finishRound(); return; }
    const h = order[k++];
    beginTurnFor(h);
    if (S.over){ S.aiPhase = false; return; }
    aiTurn(h);
    syncAll();
    setTimeout(step, 620);
  };
  setTimeout(step, 380);
}

function finishRound(){
  if (S.over) return;
  S.turn++;
  S.busy = false;
  beginTurnFor(S.player);
  syncAll();
}

/* ============================ الرسم ============================ */
const cv = $('#cv');
const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
let MAP = {x:0,y:0,w:0,h:0};
let NODES = [];
let CELLS = [];
let GRAIN = null;

const JIT = [
  [0,0],        [0.022,0.018], [-0.02,0.024],  [0,0],
  [0.018,-0.018],[-0.026,0.02], [0.024,-0.022],[-0.016,-0.014],
  [-0.018,0.02],[0.026,-0.018], [-0.022,0.022],[0.018,-0.02],
  [0,0],        [-0.018,0],     [0.018,0.01],   [0,0]
];

function buildNodes(){
  NODES = [];
  for (let r=0; r<4; r++){
    const row = [];
    for (let c=0; c<4; c++){
      const j = JIT[r*4+c];
      row.push({
        x: MAP.x + (c/3)*MAP.w + j[0]*MAP.w,
        y: MAP.y + (r/3)*MAP.h + j[1]*MAP.h
      });
    }
    NODES.push(row);
  }
  CELLS = PROVINCES.map((p, idx) => {
    const a = NODES[p.r][p.c], b = NODES[p.r][p.c+1], d = NODES[p.r+1][p.c+1], e = NODES[p.r+1][p.c];
    const pts = [a,b,d,e];
    const cx = (a.x+b.x+d.x+e.x)/4, cy = (a.y+b.y+d.y+e.y)/4;
    return {pts, cx, cy, i:idx};
  });
}

function layout(){
  const rect = cv.getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(1, Math.round(rect.width));
  H = Math.max(1, Math.round(rect.height));
  cv.width = Math.round(W*DPR);
  cv.height = Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const pad = 6, hint = 20;
  const availW = W - pad*2, availH = H - pad*2 - hint;
  const mw = Math.max(120, availW);
  const mh = Math.max(120, Math.min(availH, mw*1.48));
  MAP = {x:(W-mw)/2, y: pad + Math.max(0,(availH-mh)/2), w:mw, h:mh};
  buildNodes();
  makeGrain();
}

function makeGrain(){
  if (GRAIN) return;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  for (let i=0;i<2600;i++){
    const a = Math.random()*0.5;
    g.fillStyle = 'rgba(' + (Math.random()<0.5?'0,0,0,':'255,255,255,') + a.toFixed(2) + ')';
    g.fillRect(Math.random()*96, Math.random()*96, 1, 1);
  }
  GRAIN = ctx.createPattern(c, 'repeat');
}

function poly(pts){
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i=1;i<pts.length;i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

function roundRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}

function fitText(text, maxW, size, weight){
  let s = size;
  do {
    ctx.font = (weight||'700') + ' ' + s + 'px "Noto Kufi Arabic","Cairo",Tahoma,sans-serif';
    if (ctx.measureText(text).width <= maxW) break;
    s -= 0.5;
  } while (s > 7);
  return s;
}

/* ---------- أيقونات الإقاليم ---------- */
function drawIcon(kind, x, y, s, ink, accent){
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = ink;
  const leaf = (cx, cy, ex, ey, w) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo((cx+ex)/2, (cy+ey)/2 - w, ex, ey);
    ctx.quadraticCurveTo((cx+ex)/2, (cy+ey)/2 + w, cx, cy);
    ctx.closePath();
    ctx.fill();
  };
  switch(kind){
    case 'dunes':
      ctx.beginPath();
      ctx.moveTo(-s, s*0.55);
      ctx.quadraticCurveTo(-s*0.55, -s*0.5, -s*0.05, s*0.18);
      ctx.quadraticCurveTo(s*0.45, -s*0.85, s, s*0.55);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(-s, s*0.55);
      ctx.quadraticCurveTo(-s*0.2, -s*0.05, s, s*0.4);
      ctx.lineTo(s, s*0.62); ctx.lineTo(-s, s*0.62);
      ctx.closePath(); ctx.fill();
      break;
    case 'volcano':
      ctx.beginPath();
      ctx.moveTo(-s, s*0.62);
      ctx.lineTo(-s*0.3, -s*0.32);
      ctx.lineTo(-s*0.12, -s*0.32);
      ctx.lineTo(0, -s*0.02);
      ctx.lineTo(s*0.12, -s*0.32);
      ctx.lineTo(s*0.3, -s*0.32);
      ctx.lineTo(s, s*0.62);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-s*0.2, -s*0.2);
      ctx.lineTo(0, s*0.2);
      ctx.lineTo(s*0.16, -s*0.2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = ink;
      [[-0.16,-0.52,0.13],[0.06,-0.72,0.16],[0.28,-0.95,0.11]].forEach(p => {
        ctx.beginPath(); ctx.arc(p[0]*s, p[1]*s, p[2]*s, 0, Math.PI*2); ctx.fill();
      });
      break;
    case 'cliffs':
      ctx.beginPath();
      ctx.moveTo(-s, s*0.62);
      ctx.lineTo(-s*0.72, -s*0.18);
      ctx.lineTo(-s*0.5, -s*0.02);
      ctx.lineTo(-s*0.3, -s*0.62);
      ctx.lineTo(-s*0.06, s*0.05);
      ctx.lineTo(s*0.2, -s*0.42);
      ctx.lineTo(s*0.45, s*0.1);
      ctx.lineTo(s*0.7, -s*0.15);
      ctx.lineTo(s, s*0.62);
      ctx.closePath(); ctx.fill();
      // برج
      ctx.fillStyle = accent;
      ctx.fillRect(-s*0.12, -s*0.95, s*0.24, s*0.55);
      ctx.beginPath();
      ctx.moveTo(-s*0.12, -s*0.95);
      ctx.lineTo(0, -s*1.2);
      ctx.lineTo(s*0.12, -s*0.95);
      ctx.closePath(); ctx.fill();
      break;
    case 'palm':
      ctx.beginPath();
      ctx.moveTo(-s*0.1, s*0.68);
      ctx.quadraticCurveTo(s*0.12, s*0.1, s*0.02, -s*0.18);
      ctx.lineTo(s*0.18, -s*0.16);
      ctx.quadraticCurveTo(s*0.3, s*0.12, s*0.06, s*0.68);
      ctx.closePath(); ctx.fill();
      leaf(s*0.06, -s*0.2, -s*0.95, -s*0.55, s*0.16);
      leaf(s*0.06, -s*0.2, -s*0.7, -s*1.0, s*0.15);
      leaf(s*0.06, -s*0.2, s*0.1, -s*1.1, s*0.13);
      leaf(s*0.06, -s*0.2, s*0.8, -s*0.95, s*0.15);
      leaf(s*0.06, -s*0.2, s*0.95, -s*0.45, s*0.14);
      break;
    case 'wheat':
      [-0.5, 0, 0.5].forEach((o,i) => {
        const bx = o*s*0.75, top = -s*(0.35 + (i===1?0.25:0));
        ctx.beginPath();
        ctx.moveTo(bx - s*0.05, s*0.7);
        ctx.lineTo(bx + s*0.02, top + s*0.1);
        ctx.lineTo(bx + s*0.09, top + s*0.1);
        ctx.lineTo(bx + s*0.05, s*0.7);
        ctx.closePath(); ctx.fill();
        for (let g=0; g<3; g++){
          const gy = top + g*s*0.24;
          leaf(bx + s*0.02, gy + s*0.2, bx - s*0.3, gy, s*0.11);
          leaf(bx + s*0.05, gy + s*0.2, bx + s*0.34, gy, s*0.11);
        }
        ctx.beginPath(); ctx.ellipse(bx+s*0.03, top - s*0.05, s*0.09, s*0.16, 0, 0, Math.PI*2); ctx.fill();
      });
      break;
    case 'lake':
      ctx.beginPath();
      ctx.moveTo(-s, s*0.05);
      ctx.quadraticCurveTo(-s*0.6, -s*0.55, -s*0.05, -s*0.4);
      ctx.quadraticCurveTo(s*0.5, -s*0.25, s*0.85, s*0.1);
      ctx.quadraticCurveTo(s*0.5, s*0.62, -s*0.1, s*0.55);
      ctx.quadraticCurveTo(-s*0.6, s*0.5, -s, s*0.05);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.ellipse(-s*0.3, -s*0.02, s*0.22, s*0.06, -0.2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s*0.25, s*0.2, s*0.3, s*0.06, -0.2, 0, Math.PI*2); ctx.fill();
      break;
    case 'ship':
      ctx.beginPath();
      ctx.moveTo(-s*0.85, s*0.1);
      ctx.lineTo(s*0.85, s*0.1);
      ctx.quadraticCurveTo(s*0.5, s*0.62, 0, s*0.62);
      ctx.quadraticCurveTo(-s*0.5, s*0.62, -s*0.85, s*0.1);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(-s*0.05, -s*0.95, s*0.1, s*1.05);
      ctx.beginPath();
      ctx.moveTo(s*0.1, -s*0.9);
      ctx.quadraticCurveTo(s*0.75, -s*0.35, s*0.1, s*0.02);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s*0.12, -s*0.9);
      ctx.quadraticCurveTo(-s*0.7, -s*0.3, -s*0.12, s*0.02);
      ctx.closePath(); ctx.fill();
      break;
    case 'pass':
      ctx.beginPath();
      ctx.moveTo(-s, s*0.62);
      ctx.lineTo(-s*0.42, -s*0.72);
      ctx.lineTo(-s*0.1, -s*0.05);
      ctx.lineTo(s*0.28, -s*0.62);
      ctx.lineTo(s, s*0.62);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(-s*0.22, s*0.62);
      ctx.quadraticCurveTo(-s*0.05, s*0.1, s*0.05, s*0.62);
      ctx.closePath(); ctx.fill();
      break;
    case 'throne':
      // منصة
      ctx.fillRect(-s*0.95, s*0.42, s*1.9, s*0.2);
      ctx.fillRect(-s*0.7, s*0.18, s*1.4, s*0.22);
      ctx.fillRect(-s*0.45, -s*0.02, s*0.9, s*0.2);
      // كرسي
      ctx.beginPath();
      ctx.moveTo(-s*0.3, 0);
      ctx.lineTo(-s*0.3, -s*0.55);
      ctx.lineTo(-s*0.12, -s*0.3);
      ctx.lineTo(0, -s*0.7);
      ctx.lineTo(s*0.12, -s*0.3);
      ctx.lineTo(s*0.3, -s*0.55);
      ctx.lineTo(s*0.3, 0);
      ctx.closePath(); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.arc(0,0,s*0.5,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

/* ---------- شعارات البيوت ---------- */
function emblemSVG(h, size, color){
  const c = color || '#f2e0bd';
  const svg = {
    sarab: '<path d="M2 16c5-8 18-8 24 0-6 8-19 8-24 0z" fill="none" stroke="'+c+'" stroke-width="2"/><circle cx="14" cy="16" r="4" fill="'+c+'"/>',
    ramad: '<path d="M14 2c1 6 8 8 8 15a8 8 0 0 1-16 0c0-4 3-6 4-9 1 3 3 4 4 4 1-4 0-7 0-10z" fill="'+c+'"/>',
    nakhl: '<path d="M13 27c0-8 0-14 1-18" stroke="'+c+'" stroke-width="2.4" fill="none"/><path d="M14 10C10 4 4 4 2 8c4 1 7 2 12 2zM14 10c4-6 10-6 12-2-4 1-7 2-12 2zM14 10c-1-5 2-8 5-8-1 3-2 5-5 8z" fill="'+c+'"/>',
    milh: '<path d="M2 12c3-3 6-3 9 0s6 3 9 0 6-3 9 0" stroke="'+c+'" stroke-width="2.2" fill="none"/><path d="M2 19c3-3 6-3 9 0s6 3 9 0 6-3 9 0" stroke="'+c+'" stroke-width="2.2" fill="none" opacity=".65"/>'
  }[h] || '';
  return '<svg viewBox="0 0 28 30" width="'+size+'" height="'+Math.round(size*30/28)+'" style="display:block">'+svg+'</svg>';
}

function drawBackdrop(){
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#3b2a19');
  g.addColorStop(0.45,'#241809');
  g.addColorStop(1,'#120c06');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,W,H);

  // شمس خلف الخريطة
  const sx = MAP.x + MAP.w*0.78, sy = MAP.y + MAP.h*0.16, sr = Math.max(46, MAP.w*0.3);
  const sg = ctx.createRadialGradient(sx,sy,0,sx,sy,sr*2.1);
  sg.addColorStop(0,'rgba(255,196,104,0.30)');
  sg.addColorStop(0.4,'rgba(226,140,58,0.13)');
  sg.addColorStop(1,'rgba(226,140,58,0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(sx,sy,sr*2.1,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(248,206,132,0.85)';
  ctx.beginPath(); ctx.arc(sx,sy,sr*0.44,0,Math.PI*2); ctx.fill();

  // كثبان في القاع
  ctx.fillStyle = 'rgba(12,8,4,0.55)';
  ctx.beginPath();
  ctx.moveTo(0,H);
  ctx.lineTo(0,H-MAP.h*0.10);
  ctx.quadraticCurveTo(W*0.3,H-MAP.h*0.19,W*0.55,H-MAP.h*0.10);
  ctx.quadraticCurveTo(W*0.8,H-MAP.h*0.03,W,H-MAP.h*0.12);
  ctx.lineTo(W,H);
  ctx.closePath(); ctx.fill();
}

function drawCell(p, cell){
  const own = p.owner ? HOUSES[p.owner] : null;
  const cw = MAP.w/3, ch = MAP.h/3;
  const isSel = S.sel === p.i;
  const isMine = p.owner === S.player;

  poly(cell.pts);
  ctx.fillStyle = own ? own.color : '#cbb086';
  ctx.fill();

  const lg = ctx.createLinearGradient(cell.cx - cw*0.4, cell.cy - ch*0.55, cell.cx + cw*0.4, cell.cy + ch*0.55);
  lg.addColorStop(0,'rgba(255,238,196,0.20)');
  lg.addColorStop(0.55,'rgba(255,238,196,0.02)');
  lg.addColorStop(1,'rgba(0,0,0,0.26)');
  ctx.fillStyle = lg;
  ctx.fill();

  // حواف داخلية
  ctx.save();
  ctx.clip();
  const eg = ctx.createLinearGradient(0, cell.cy-ch*0.5, 0, cell.cy+ch*0.5);
  eg.addColorStop(0,'rgba(255,246,220,0.22)');
  eg.addColorStop(0.25,'rgba(255,246,220,0)');
  eg.addColorStop(1,'rgba(0,0,0,0.22)');
  ctx.fillStyle = eg;
  ctx.fillRect(cell.cx-cw*0.6, cell.cy-ch*0.6, cw*1.2, ch*1.2);
  ctx.restore();

  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#0f0b07';
  ctx.stroke();

  // أيقونة
  const inkCol = own ? 'rgba(248,234,206,0.94)' : 'rgba(20,16,12,0.78)';
  const accCol = own ? 'rgba(20,16,12,0.45)' : 'rgba(120,80,40,0.5)';
  drawIcon(p.icon, cell.cx, cell.cy - ch*0.02, Math.min(cw*0.28, ch*0.22), inkCol, accCol);

  // اسم الإقليم
  const fs = fitText(p.name, cw*0.86, Math.min(12, cw*0.12));
  ctx.font = '700 ' + fs + 'px "Noto Kufi Arabic","Cairo",Tahoma,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillStyle = own ? 'rgba(252,240,216,0.96)' : 'rgba(20,16,12,0.92)';
  ctx.fillText(p.name, cell.cx, cell.cy + ch*0.34);

  // شارة الحامية
  const bx = cell.cx + cw*0.31, by = cell.cy - ch*0.33, br = Math.max(10, Math.min(13, cw*0.095));
  ctx.beginPath(); ctx.arc(bx,by,br,0,Math.PI*2);
  ctx.fillStyle = 'rgba(14,10,6,0.9)'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = own ? own.light : 'rgba(240,220,180,0.5)'; ctx.stroke();
  ctx.fillStyle = '#f7e7c6';
  ctx.font = '800 ' + Math.round(br*1.02) + 'px "Noto Kufi Arabic",Tahoma,sans-serif';
  ctx.fillText(String(p.troops), bx, by+0.5);

  // العرش
  if (p.throne){
    ctx.beginPath();
    ctx.arc(cell.cx, cell.cy, Math.min(cw,ch)*0.40, 0, Math.PI*2);
    ctx.strokeStyle = 'rgba(240,196,104,' + (0.5 + 0.25*Math.sin(frameT/420)) + ')';
    ctx.lineWidth = 2; ctx.setLineDash([5,5]); ctx.stroke(); ctx.setLineDash([]);
  }
  // بيضة التنين
  if (p.dragonSite && !S.dragon[p.owner]){
    ctx.fillStyle = 'rgba(255,190,90,' + (0.45+0.4*Math.sin(frameT/300)) + ')';
    ctx.beginPath();
    ctx.ellipse(cell.cx + cw*0.30, cell.cy - ch*0.30, 4, 5.4, 0.3, 0, Math.PI*2);
    ctx.fill();
  }

  if (isMine && !isSel){
    poly(cell.pts);
    ctx.strokeStyle = 'rgba(246,231,201,0.5)';
    ctx.lineWidth = 1.6; ctx.setLineDash([5,5]); ctx.stroke(); ctx.setLineDash([]);
  }
  if (isSel){
    poly(cell.pts);
    ctx.save();
    ctx.shadowColor = 'rgba(255,206,120,0.95)'; ctx.shadowBlur = 16;
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.restore();
  }
}

function drawTargets(){
  if (S.sel === null || S.busy || S.over) return;
  const targets = ADJ[S.sel].filter(j => S.provs[j].owner !== S.player);
  targets.forEach(j => {
    const cell = CELLS[j];
    poly(cell.pts);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(230,90,60,0.30)';
    ctx.lineWidth = 3;
    for (let k=-MAP.h; k<MAP.w+MAP.h; k+=11){
      ctx.beginPath(); ctx.moveTo(cell.cx - MAP.w + k, cell.cy - MAP.h);
      ctx.lineTo(cell.cx - MAP.w + k + MAP.h*2, cell.cy + MAP.h);
      ctx.stroke();
    }
    ctx.restore();
    poly(cell.pts);
    ctx.strokeStyle = 'rgba(240,120,80,' + (0.65+0.3*Math.sin(frameT/260)) + ')';
    ctx.lineWidth = 2.6; ctx.stroke();
  });
}

function drawFireMode(){
  if (!S.fireMode || S.busy) return;
  S.provs.forEach(p => {
    if (!p.owner || p.owner === S.player) return;
    const cell = CELLS[p.i];
    poly(cell.pts);
    ctx.strokeStyle = 'rgba(255,150,60,' + (0.55+0.35*Math.sin(frameT/180)) + ')';
    ctx.lineWidth = 3; ctx.setLineDash([6,4]); ctx.stroke(); ctx.setLineDash([]);
  });
}

function dragonShape(x, y, s, col, flap){
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle = col;
  // جسم
  ctx.beginPath();
  ctx.moveTo(-s*0.9, 0);
  ctx.quadraticCurveTo(-s*0.2, -s*0.35, s*0.55, -s*0.05);
  ctx.lineTo(s*1.05, s*0.12);
  ctx.quadraticCurveTo(s*0.3, s*0.3, -s*0.5, s*0.22);
  ctx.closePath(); ctx.fill();
  // جناح
  const w = s*(0.55 + 0.45*flap);
  ctx.beginPath();
  ctx.moveTo(-s*0.1, -s*0.1);
  ctx.quadraticCurveTo(-s*0.2, -w*1.5, s*0.55, -w*1.15);
  ctx.quadraticCurveTo(s*0.15, -w*0.5, s*0.35, -s*0.05);
  ctx.closePath(); ctx.fill();
  // رقبة ورأس
  ctx.beginPath();
  ctx.moveTo(s*0.75, -s*0.1);
  ctx.quadraticCurveTo(s*1.15, -s*0.55, s*1.35, -s*0.35);
  ctx.quadraticCurveTo(s*1.15, -s*0.15, s*0.95, s*0.05);
  ctx.closePath(); ctx.fill();
  // ذيل
  ctx.beginPath();
  ctx.moveTo(-s*0.85, s*0.05);
  ctx.quadraticCurveTo(-s*1.5, s*0.3, -s*1.7, -s*0.15);
  ctx.quadraticCurveTo(-s*1.35, s*0.15, -s*0.8, s*0.2);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawDragons(){
  HOUSE_IDS.forEach((h,idx) => {
    if (!S.dragon[h] || !S.alive[h]) return;
    const mine = provsOf(h);
    if (!mine.length) return;
    let cx=0, cy=0;
    mine.forEach(p => { cx += CELLS[p.i].cx; cy += CELLS[p.i].cy; });
    cx /= mine.length; cy /= mine.length;
    const t = frameT/1000;
    const r = MAP.w*0.30;
    const x = cx + Math.cos(t*0.55 + idx*1.7)*r;
    const y = cy - MAP.h*0.16 + Math.sin(t*0.8 + idx)*r*0.45;
    const s = (h === S.player ? 21 : 15);
    const flap = Math.sin(t*6 + idx);
    const mineCol = h === S.player;

    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(x + 6, y + s*1.5, s*1.5, s*0.5, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    const g = ctx.createRadialGradient(x, y, 0, x, y, s*3);
    g.addColorStop(0,'rgba(255,170,70,0.20)');
    g.addColorStop(1,'rgba(255,170,70,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x,y,s*3,0,Math.PI*2); ctx.fill();
    dragonShape(x, y, s, '#160e06', flap);
    ctx.globalAlpha = 0.5;
    dragonShape(x, y - s*0.06, s*0.92, mineCol ? '#ffcf82' : '#e8c79a', flap);
    ctx.restore();
  });
}

function flame(x, y, h, col, w){
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y-h);
  ctx.quadraticCurveTo(x+w, y-h*0.45, x, y);
  ctx.quadraticCurveTo(x-w, y-h*0.45, x, y-h);
  ctx.closePath();
  ctx.fill();
}

function drawFx(){
  const now = frameT;
  if (S.anim.flash){
    const age = (now - S.anim.flash.t)/420;
    if (age > 1) S.anim.flash = null;
    else {
      const cell = CELLS[S.anim.flash.i];
      poly(cell.pts);
      ctx.save();
      ctx.globalAlpha = (1-age)*0.5;
      ctx.fillStyle = S.anim.flash.color;
      ctx.fill();
      ctx.restore();
    }
  }
  if (S.anim.fire){
    const dur = 1000;
    const k = (now - S.anim.fire.t)/dur;
    if (k > 1) S.anim.fire = null;
    else {
      const cell = CELLS[S.anim.fire.i];
      const cw = MAP.w/3, ch = MAP.h/3;
      ctx.save();
      const gg = ctx.createRadialGradient(cell.cx, cell.cy, 0, cell.cx, cell.cy, cw*0.8);
      gg.addColorStop(0, 'rgba(255,170,60,' + (0.55*(1-k)) + ')');
      gg.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(cell.cx-cw, cell.cy-ch, cw*2, ch*2);
      for (let i=0;i<8;i++){
        const ph = k*5 + i*0.9;
        const bx = cell.cx + Math.sin(ph*1.6)*cw*0.24;
        const by = cell.cy + ch*0.30 - (k*(ch*0.9) + i*3);
        const hh = (26 + 20*Math.sin(ph*1.3)) * (1-k*0.35);
        ctx.globalAlpha = (1-k)*0.85;
        flame(bx, by, hh*1.4, i%3===0 ? '#ffd873' : (i%3===1 ? '#f08a35' : '#d8451e'), hh*0.42);
        flame(bx, by, hh, '#ffe9a8', hh*0.2);
      }
      for (let i=0;i<10;i++){
        const a = i*0.7 + k*4;
        const ex = cell.cx + Math.cos(a)*cw*0.34;
        const ey = cell.cy + ch*0.25 - k*(ch*0.8) - Math.sin(a)*10;
        ctx.globalAlpha = (1-k)*0.9;
        ctx.fillStyle = '#ffc861';
        ctx.beginPath(); ctx.arc(ex, ey, 2.2*(1-k)+0.6, 0, Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }
  }
  if (S.anim.shake > 0){
    S.anim.shake *= 0.88;
    if (S.anim.shake < 0.01) S.anim.shake = 0;
  }
}

function draw(){
  if (!S) return;
  frameT = performance.now();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.clearRect(0,0,W,H);
  const sh = S.anim.shake;
  if (sh > 0) ctx.translate((Math.random()-0.5)*sh*7, (Math.random()-0.5)*sh*7);

  drawBackdrop();

  // ظل الخريطة
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#1a120a';
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  ctx.restore();

  S.provs.forEach(p => drawCell(p, CELLS[p.i]));
  drawTargets();
  drawFireMode();
  drawDragons();
  drawFx();

  // حبيبات ورقية
  if (GRAIN){
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.fillStyle = GRAIN;
    ctx.fillRect(0,0,W,H);
    ctx.restore();
  }
  // إطار
  ctx.strokeStyle = 'rgba(20,14,8,0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(MAP.x, MAP.y, MAP.w, MAP.h);

  // تعتيم الحواف
  const vg = ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.max(W,H)*0.78);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0,0,W,H);
}

/* ============================ الواجهة ============================ */
function btn(label, cls, fn, disabled){
  const b = document.createElement('button');
  b.className = 'barbtn ' + (cls||'');
  b.textContent = label;
  b.disabled = !!disabled;
  b.addEventListener('click', () => { if (b.disabled) return; SFX.tap(); fn(); });
  return b;
}

function syncAll(){
  if (!S) return;
  const h = HOUSES[S.player];
  document.documentElement.style.setProperty('--house', h.color);
  document.documentElement.style.setProperty('--houseL', h.light);
  const banner = $('#hBanner');
  if (banner && banner.getAttribute('data-h') !== h.id){
    banner.setAttribute('data-h', h.id);
    banner.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%">' + emblemSVG(h.id, 20) + '</div>';
  }
  const nameEl = $('#hName'), subEl = $('#hSub');
  if (nameEl) nameEl.textContent = h.name;
  if (subEl) subEl.textContent = 'دور ' + S.turn + ' · حركات ' + Math.max(0,S.moves) + '/٢';
  if ($('#sGold')) $('#sGold').textContent = String(S.gold[S.player]);
  if ($('#sHon')) $('#sHon').textContent = String(S.honour[S.player]);
  const db = $('#sDragonBox');
  if (db){
    if (S.dragon[S.player]){
      db.style.display = '';
      $('#sDragon').textContent = S.fireCd[S.player] ? S.fireCd[S.player] + 'د' : 'جاهز';
    } else db.style.display = 'none';
  }
  updateThroneBar();
  renderBar();
  setHintFor();
}

function updateThroneBar(){
  const el = $('#thronebar');
  if (!el || !S) return;
  const t = S.provs.find(p => p.throne);
  if (S.over){ el.style.display = 'none'; return; }
  el.style.display = 'block';
  if (t.owner) el.textContent = 'العرش: ' + HOUSES[t.owner].short + ' · ' + S.streak[t.owner] + '/' + THRONE_HOLD;
  else el.textContent = 'العرش فاضي · حامية ' + t.troops;
}

function setHintFor(){
  if (!S) return;
  if (S.over) return setHint('خلصت — اضغط لعبة جديدة');
  if (S.busy) return setHint('البيوت بتتحرك...');
  if (S.fireMode) return setHint('اختار إقليم عدو لنار التنين');
  const sel = S.sel !== null ? S.provs[S.sel] : null;
  if (sel && sel.owner === S.player) return setHint('دوس على إقليم مجاور تهجم عليه');
  setHint('دوس على إقليم من إقاليمك');
}

function renderBar(){
  const bar = $('#bar');
  if (!bar || !S) return;
  bar.innerHTML = '';
  if (S.over){
    bar.appendChild(btn('لعبة جديدة', 'primary', showStart));
    return;
  }
  if (S.busy){
    const b = btn('البيوت بتتحرك...', 'ghost', ()=>{}, true);
    bar.appendChild(b);
    return;
  }
  if (S.fireMode){
    bar.appendChild(btn('إلغاء النار', 'ghost', () => { S.fireMode = false; syncAll(); }));
    return;
  }
  const sel = S.sel !== null ? S.provs[S.sel] : null;
  if (sel && sel.owner === S.player){
    const full = sel.troops >= capOf(sel);
    bar.appendChild(btn(full ? (sel.throne ? 'العرش واخد ١٠ بالكتير' : 'الحامية كاملة') : ('حشد +٤ · ' + recruitCost(S.player) + ' ذهب'), 'primary', doRecruit, !canRecruit(sel)));
    if (!S.dragon[S.player] && sel.dragonSite){
      bar.appendChild(btn('فقس · ' + DRAGON_COST + ' ذهب', 'primary', doHatch, !canHatch()));
    } else if (S.dragon[S.player]){
      const cd = S.fireCd[S.player];
      bar.appendChild(btn(cd ? 'نار (' + cd + ')' : 'نار التنين', 'primary',
        () => { S.fireMode = true; S.sel = null; syncAll(); }, !canFire()));
    }
    bar.appendChild(btn('رجوع', 'ghost', () => { S.sel = null; syncAll(); }));
  } else {
    bar.appendChild(btn('تحالف', 'ghost', showAllianceSheet, S.moves <= 0));
    bar.appendChild(btn('القواعد', 'ghost', showHelp));
  }
  const end = document.createElement('button');
  end.id = 'endTurn'; end.className = 'primary';
  end.textContent = 'إنهاء الدور';
  end.addEventListener('click', () => { SFX.tap(); endTurn(); });
  bar.appendChild(end);
}

/* ---------- شرائح ونوافذ ---------- */
function openSheet(html){
  $('#sheetBody').innerHTML = html;
  $('#sheet').classList.remove('hidden');
}
function closeSheet(){ $('#sheet').classList.add('hidden'); }
function openModal(html){
  $('#modalBody').innerHTML = html;
  $('#modal').classList.remove('hidden');
}
function closeModal(){ $('#modal').classList.add('hidden'); }

let toastT = 0;
function toast(msg){
  setHint(msg);
  clearTimeout(toastT);
  toastT = setTimeout(setHintFor, 1800);
}

function showAttackConfirm(fromIdx, toIdx){
  const from = S.provs[fromIdx], to = S.provs[toIdx];
  const send = Math.max(1, Math.round(from.troops * 0.7));
  const A = send * attackMul(S.player) * coalitionMul(to);
  const D = defPower(to);
  const chance = odds(A, D);
  const pct = Math.round(chance*100);
  const allied = to.owner ? areAllied(S.player, to.owner) : false;
  let oddsTxt = 'فرصة ضعيفة', cls = 'foe';
  if (chance >= 0.75){ oddsTxt = 'فوز شبه مضمون'; cls = 'win'; }
  else if (chance >= 0.55){ oddsTxt = 'فوز متوقع'; cls = 'win'; }
  else if (chance >= 0.35){ oddsTxt = 'معركة صعبة'; cls = 'foe'; }
  const ownTxt = to.owner ? HOUSES[to.owner].short : 'حامية العرش';
  openSheet(
    '<h3>هجوم على ' + to.name + '</h3>' +
    '<p class="why">' + ownTxt + ' · ' + (to.throne ? 'الإقليم ده هو العرش. ' : '') +
      (allied ? 'ده حليفك — الهجوم عليه خيانة وهيكلّفك شرف.' : 'هتبعت ' + send + ' وتسيب ' + Math.max(1, from.troops - send) + ' في ' + from.name + '.') + '</p>' +
    '<div class="vs">' +
      '<div class="side"><div class="n">' + Math.round(A) + '</div><div class="l">قوتك (' + send + ' حامية)</div></div>' +
      '<div class="x">ضد</div>' +
      '<div class="side"><div class="n">' + Math.round(D) + '</div><div class="l">دفاعهم (' + to.troops + ' حامية)</div></div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:8px" class="' + cls + '">' + oddsTxt + ' · ' + pct + '٪</div>' +
    '<div class="row">' +
      '<button class="primary" id="doAtk">اهجم</button>' +
      '<button class="ghost" id="cancelAtk">رجوع</button>' +
    '</div>'
  );
  $('#cancelAtk').onclick = () => { SFX.tap(); closeSheet(); };
  $('#doAtk').onclick = () => {
    closeSheet();
    if (allied && to.owner){
      betray(S.player, to.owner);
      log('غدرت بحليفك ' + HOUSES[to.owner].short + '. شرفك بقى ' + S.honour[S.player] + '.', 'bad');
    }
    S.moves--;
    doAttack(fromIdx, toIdx);
    afterAction();
  };
}

function showAllianceSheet(){
  if (S.busy || S.over) return;
  const rows = HOUSE_IDS.filter(h => h !== S.player).map(h => {
    const alive = S.alive[h];
    const allied = areAllied(S.player, h);
    const provs = provsOf(h).length;
    return '<div style="display:flex;align-items:center;gap:8px;margin:8px 0">' +
      '<span style="width:14px;height:14px;border-radius:3px;background:' + HOUSES[h].color + ';border:1px solid #0b0704"></span>' +
      '<span style="flex:1;font-size:12.5px">' + HOUSES[h].name +
        '<span style="color:#8d7355;font-size:10.5px"> · ' + (alive ? provs + ' إقليم' : 'سقط') + (allied ? ' · حليفك' : '') + '</span></span>' +
      (alive && !allied ? '<button class="ghost" data-h="' + h + '" style="padding:7px 12px;font-size:12px">تحالف</button>'
        : '<span class="tag">' + (allied ? 'حليف' : '—') + '</span>') +
      '</div>';
  }).join('');
  openSheet('<h3>السياسة</h3><p class="why">التحالف بيمنع الهجوم بينكم، وبيجيب ذهب كل دور. التكلفة: حركة واحدة. الشرف بيزوّد فرص القبول.</p>' +
    rows + '<div class="row"><button class="ghost" id="polClose">إلغاء</button></div>');
  $('#polClose').onclick = () => { SFX.tap(); closeSheet(); };
  document.querySelectorAll('#sheetBody button[data-h]').forEach(b => {
    b.onclick = () => playerOfferAlliance(b.getAttribute('data-h'));
  });
}

function showEvent(ev){
  const s = S;
  const buttons = ev.choices.map((c,i) => {
    const ok = c.ok ? c.ok(s) : true;
    return '<button class="' + (i===0?'primary':'ghost') + '" data-i="' + i + '" ' + (ok?'':'disabled') + '>' + c.label + '</button>';
  }).join('');
  openModal('<h2>' + ev.title + '</h2><p>' + ev.text + '</p><div class="row">' + buttons + '</div>');
  document.querySelectorAll('#modalBody button[data-i]').forEach(b => {
    b.onclick = () => {
      const c = ev.choices[+b.getAttribute('data-i')];
      const msg = c.apply(s) || '';
      closeModal();
      if (msg) log(msg, 'dragon');
      S.busy = false;
      syncAll();
    };
  });
}

function showAllianceOffer(from){
  openModal('<h2>عرض تحالف</h2><p>' + HOUSES[from].name + ' عايزين يتحالفوا معاك ضد اللي بيكبر في القارة.</p>' +
    '<p style="color:#8d7355;font-size:11.5px">التحالف بيمنع الهجوم بينكم ويجيب +١ ذهب كل دور.</p>' +
    '<div class="row"><button class="primary" id="alYes">اقبل</button><button class="ghost" id="alNo">ارفض</button></div>');
  $('#alYes').onclick = () => {
    addAlliance(S.player, from);
    log('اتحالفت مع ' + HOUSES[from].short + '.', 'good');
    SFX.coin();
    closeModal();
  };
  $('#alNo').onclick = () => {
    log('رفضت تحالف ' + HOUSES[from].short + '.', '');
    S.honour[S.player] = Math.max(0, S.honour[S.player] - 1);
    closeModal();
    syncAll();
  };
}

function showHelp(){
  openModal(
    '<h2>ظِلّ التِّنِّين</h2>' +
    '<p>أربعة بيوت بتتخانق على عرش الرمل. اللي يقعد على <b>حَجَر الشمس</b> ٣ أدوار ورا بعض ياخد العرش.</p>' +
    '<ul>' +
    '<li>كل دور: <b>حركتان</b> + دخل ذهب + ١ حامية لكل إقليم.</li>' +
    '<li><b>حشد</b>: ٣ ذهب مقابل ٤ حامية في إقليم.</li>' +
    '<li><b>هجوم</b>: اختار إقليمك ثم دوس على إقليم مجاور. هتسيب حامية واحدة في البيت.</li>' +
    '<li><b>تحالف</b>: بيمنع الهجوم بينكم ويجيب ذهب. الهجوم على حليف = خيانة، وشرفك يقل.</li>' +
    '<li><b>التنين</b>: اللي يملك بركان الرَّماد يقدر يفقس بيضة بـ١٠ ذهب. التنين يقوّي هجومك، وناره بتحرق حامية عدو من بعيد كل ٤ أدوار.</li>' +
    '<li>الشرف بيأثر على مين يقبل يتحالف معاك.</li>' +
    '</ul><div class="row"><button class="primary" id="helpClose">تمام</button></div>'
  );
  $('#helpClose').onclick = () => { SFX.tap(); closeModal(); };
}

function showStart(){
  const cards = HOUSE_IDS.map(h => {
    const H = HOUSES[h];
    const start = S ? '' : '';
    const names = PROVINCES.filter(p => p.start === h).map(p => p.name).join(' · ');
    return '<button class="hcard" data-h="' + h + '">' +
      '<span class="flag" style="background:' + H.color + ';display:flex;align-items:center;justify-content:center">' + emblemSVG(h, 26) + '</span>' +
      '<span class="hn">' + H.name + '</span>' +
      '<span class="ht">' + H.trait + ' — ' + H.traitDesc + '</span>' +
      '<span class="hs">' + names + '</span>' +
    '</button>';
  }).join('');
  openModal(
    '<div class="art">' +
      '<svg width="120" height="46" viewBox="0 0 120 46"><path d="M6 34c14-4 24-14 30-26 8 12 8 24-4 32z" fill="#e0a44b"/>' +
      '<path d="M52 34c10-3 17-10 21-19 6 9 6 17-3 23z" fill="#b23a1e"/>' +
      '<circle cx="96" cy="14" r="7" fill="#f2e0bd"/></svg>' +
    '</div>' +
    '<h2 style="text-align:center;font-size:22px;letter-spacing:.5px">ظِلّ التِّنِّين</h2>' +
    '<p style="text-align:center;margin-bottom:12px">عرش الرمل · أربعة بيوت · تنين واحد</p>' +
    '<p style="font-size:12px">اختار بيتك. الباقي بيتحركوا لوحدهم، بيتحالفوا ويغدروا. اللي يمسك <b>حَجَر الشمس</b> ٣ أدوار ياخد العرش.</p>' +
    '<div class="houses">' + cards + '</div>' +
    '<p style="text-align:center;font-size:10.5px;color:#8d7355;margin-top:12px">© جمال أيمن ٢٠٢٦</p>'
  );
  document.querySelectorAll('#modalBody .hcard').forEach(b => {
    b.onclick = () => {
      const h = b.getAttribute('data-h');
      SFX.hatch();
      closeModal();
      newGame(h);
      syncAll();
    };
  });
}

function showEnd(winner){
  const won = winner === S.player;
  const turns = S.turn;
  openModal(
    '<h2 class="' + (won ? 'win' : 'foe') + '">' + (won ? 'خدت العرش' : 'العرش راح') + '</h2>' +
    '<p>' + (won
      ? 'قعدت على حَجَر الشمس ' + THRONE_HOLD + ' أدوار، والبيوت التانية بتعدّل حساباتها من بعيد.'
      : HOUSES[winner].name + ' مسكوا العرش ' + THRONE_HOLD + ' أدوار. الدنيا لسه فيها فرص.') + '</p>' +
    '<p style="color:#8d7355;font-size:11.5px">' + turns + ' دور · ' + provsOf(S.player).length + ' إقليم · ' + S.honour[S.player] + ' شرف</p>' +
    '<div class="row"><button class="primary" id="again">لعبة جديدة</button></div>'
  );
  $('#again').onclick = () => { SFX.tap(); closeModal(); showStart(); };
}

/* ============================ اللمس ============================ */
function pointInPoly(x,y,pts){
  let inside = false;
  for (let i=0,j=pts.length-1;i<pts.length;j=i++){
    const xi=pts[i].x, yi=pts[i].y, xj=pts[j].x, yj=pts[j].y;
    if (((yi>y)!==(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi)+xi)) inside = !inside;
  }
  return inside;
}
function hitTest(x,y){
  for (let k=0;k<CELLS.length;k++) if (pointInPoly(x,y,CELLS[k].pts)) return CELLS[k].i;
  return -1;
}

function onTapProvince(i){
  const p = S.provs[i];
  if (S.fireMode){
    if (p.owner !== S.player){ S.fireMode = false; doFire(i); }
    else toast('ده إقليمك إنت');
    return;
  }
  if (p.owner === S.player){
    S.sel = (S.sel === i) ? null : i;
    S.target = null;
    SFX.tap();
    syncAll();
    return;
  }
  if (S.sel !== null){
    if (ADJ[S.sel].indexOf(i) >= 0){ SFX.tap(); showAttackConfirm(S.sel, i); }
    else toast('الإقليم ده مش على حدودك');
    return;
  }
  toast('اختار إقليم من إقاليمك الأول');
}

/* ============================ التشغيل ============================ */
function init(){
  layout();
  window.addEventListener('resize', layout);
  if (window.ResizeObserver) new ResizeObserver(() => layout()).observe($('#board'));
  document.addEventListener('pointerdown', () => { ac(); }, { once:true });
  cv.addEventListener('pointerdown', e => {
    if (!S || S.busy || S.over) return;
    const r = cv.getBoundingClientRect();
    const i = hitTest(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0) onTapProvince(i);
  });
  $('#helpBtn').addEventListener('click', showHelp);
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  requestAnimationFrame(function loop(){ draw(); requestAnimationFrame(loop); });
  showStart();
}

/* ============================ اختبار داخلي ============================ */
function simulate(n){
  const res = {games:0, wins:{}, turns:[], errors:[], eliminations:0};
  for (let g=0; g<n; g++){
    try{
      newGame(pick(HOUSE_IDS));
      S.sim = true;
      let guard = 0;
      while (!S.over && guard++ < 300){
        aiTurn(S.player);
        if (S.over) break;
        for (const h of HOUSE_IDS){
          if (h === S.player || !S.alive[h] || S.over) continue;
          beginTurnFor(h);
          if (!S.over) aiTurn(h);
        }
        if (S.over) break;
        S.turn++;
        S.busy = false;
        beginTurnFor(S.player);
      }
      res.games++;
      const w = S.winner || 'none';
      res.wins[w] = (res.wins[w]||0) + 1;
      res.reasons = res.reasons || {};
      const rs = S.endReason || 'none';
      res.reasons[rs] = (res.reasons[rs]||0)+1;
      res.turns.push(S.turn);
      if (!HOUSE_IDS.every(h => S.alive[h])) res.eliminations++;
    } catch(e){ res.errors.push(String((e && e.stack) || e)); }
  }
  res.avgTurns = res.turns.length ? (res.turns.reduce((a,b)=>a+b,0)/res.turns.length).toFixed(1) : 0;
  return res;
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.__zill = {
  sim: simulate,
  get state(){ return S; },
  cells: () => CELLS.map(c => ({i:c.i, cx:c.cx, cy:c.cy})),
  tap: i => onTapProvince(i),
  select: i => { if (S) { S.sel = i; syncAll(); } },
  act: (fn) => { if (fn === 'end') endTurn(); else if (fn === 'recruit') doRecruit(); else if (fn === 'hatch') doHatch(); else if (fn === 'fire') { S.fireMode = true; syncAll(); } },
  give: (g) => { if (S) { S.gold[S.player] = g; syncAll(); } },
  fire: i => doFire(i),
  hit: (x,y) => hitTest(x,y),
  dev: {
    event: () => { S.busy = false; S.lastEventTurn = -99; maybeEvent(); },
    end: (h) => gameOver(h || 'milh'),
    offer: (h) => showAllianceOffer(h || 'milh'),
    hatch: () => doHatch(),
    fire: (i) => doFire(i),
    streak: (n) => { S.streak[S.player] = n; syncAll(); }
  },
  poly0: () => CELLS[0].pts
};
})();
