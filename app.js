'use strict';
{
// Everything stays on this device. The board is locked with a key made from the password
// (PBKDF2, then AES-GCM). Neither the password nor the key is ever stored or sent.
const KEY='bingo-beach-2027',ROUNDS=600000,AWAY=60000,$=i=>document.getElementById(i),B=document.body,enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let key=null,salt=null,mode='',pending=null,queue=Promise.resolve(),hidAt=0;
async function makeKey(pw,s){const k=await crypto.subtle.importKey('raw',enc.encode(pw.normalize('NFKC')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:s,iterations:ROUNDS},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(k,s,d){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(d)));return JSON.stringify({app:KEY,v:1,salt:b64(s),iv:b64(iv),data:b64(ct)})}
const unseal=async(k,b)=>JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(b.iv)},k,un(b.data))));
function parse(s){try{const b=JSON.parse(s);return b.app===KEY&&b.v===1&&un(b.salt).length===16&&un(b.iv).length===12&&un(b.data).length?b:null}catch{return null}}
const stored=()=>localStorage.getItem(KEY);

// ---- the board, drawn over the beach video (frame is 1 wide, y up)
const W=1080,H=2340,GX=.402,GW=.201,GT=.465,CH=.196,X=x=>(x+.5)*W,Y=y=>H/2-y*W,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cell=Array.from({length:16},(_,i)=>({t:'',done:null,p:0,a:1,x:X(-GX+i%4*GW),y:Y(GT-(i>>2)*CH),w:GW*W,h:CH*W})),title={t:'',a:1,x:X(-.41),y:Y(.533)-60,w:.82*W,h:120},items=[...cell,title];
const lines=[[0,5,10,15],[3,6,9,12]];for(let r=0;r<4;r++)lines.push([0,1,2,3].map(c=>r*4+c),[0,1,2,3].map(c=>c*4+r));
const full=()=>cell.every(s=>s.t&&s.done),won=()=>lines.map((l,k)=>l.every(i=>cell[i].t&&cell[i].done)?k:-1).filter(k=>k>=0);
const cv=$('cv'),c=cv.getContext('2d'),fx=$('fx').getContext('2d');
const rnd=s=>()=>(s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296);
function fit(s){const T=s===title,mw=s.w*(T?.98:.87),mh=s.h*(T?1:.82);let z=T?81:44,ls;for(;;z--){c.font=z+'px Carve';ls=[''];for(const w of s.t.toUpperCase().trim().split(/\s+/)){const n=ls.length-1,j=(ls[n]+' '+w).trim();if(c.measureText(j).width>mw&&ls[n]&&!T)ls.push(w);else ls[n]=j}
  if(z<14||(ls.every(l=>c.measureText(l).width<=mw)&&ls.length*z*1.12<=mh))return[ls,z]}}
function carve(s){if(!s.t.trim())return;const[ls,z]=fit(s);c.save();c.globalAlpha=s.a;c.textAlign='center';c.textBaseline='middle';c.font=z+'px Carve';
  ls.forEach((l,k)=>{const x=s.x+s.w/2,y=s.y+s.h/2+(k-(ls.length-1)/2)*z*1.12+z*.04,d=(q,f)=>{c.fillStyle=f;c.fillText(l,x+q,y+q)};
    c.shadowColor='rgba(70,38,16,.55)';c.shadowBlur=7;d(0,'rgba(60,34,18,.35)');c.shadowBlur=0;d(2.1,'rgba(255,236,205,.42)');d(0,'rgba(58,34,20,.86)');d(-.9,'rgba(22,11,5,.42)')});c.restore()}
function paint(s,i){if(!s.p)return;const cx=s.x+s.w/2,cy=s.y+s.h/2,h=s.h*.41;[[-1,-.94,.98,.98],[1,-1,-.95,.95]].forEach((q,k)=>{const f=Math.min(1,Math.max(0,s.p*2-k));if(!f)return;
  const r=rnd(i*97+k*31+5),x0=cx+q[0]*h,y0=cy+q[1]*h,dx=(q[2]-q[0])*h,dy=(q[3]-q[1])*h,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L;
  for(let b=0;b<46;b++){const v=b/45*2-1,e=.97+r()*.07,st=(r()-.5)*.05,dry=.4+r()*.75,ph=r()*6,al=.34+r()*.3;let o=null;
    for(let t=st;t<=Math.min(f,e);t+=.022){const w=15.5*(1-.16*t)*(1+.05*Math.sin(t*5+ph)),bow=Math.sin(t*3.1+k)*3,x=x0+dx*t+nx*(v*w+bow),y=y0+dy*t+ny*(v*w+bow);
      if(o){const thin=t>dry?Math.max(0,1-(t-dry)*2.4):1;if(r()<.25+.78*thin){c.strokeStyle=`rgba(${132+b%5*4},${40+b%3*4},28,${al*(.45+.55*thin)})`;c.lineWidth=1.5;c.beginPath();c.moveTo(o[0],o[1]);c.lineTo(x,y);c.stroke()}else r()}o=[x,y]}}})}
// squares are painted one at a time, so typing in one never repaints the other fifteen
function drawOne(s){c.save();c.beginPath();c.rect(s.x,s.y,s.w,s.h);c.clip();c.clearRect(s.x,s.y,s.w,s.h);if(key){carve(s);if(s.p){paint(s,cell.indexOf(s));const a=s.a;s.a=a*.5*s.p;carve(s);s.a=a}}c.restore()}
function draw(){c.clearRect(0,0,W,H);if(key)items.forEach(drawOne)}
function anim(o,k,to,ms){if(still){o[k]=to;drawOne(o);return}const a=o[k],t0=performance.now(),id=o['n'+k]=(o['n'+k]||0)+1;(function f(n){if(o['n'+k]!==id)return;const u=Math.min(1,Math.max(0,(n-t0)/ms));o[k]=a+(to-a)*(k==='p'?u:1-(1-u)**2);drawOne(o);if(u<1)requestAnimationFrame(f)})(t0)}

// ---- gold coins: drop on the wood, bounce, come to rest on the sand and stay there
const img=new Image;img.src='coins.png';img.onload=()=>drawCoins();let coins=[],run=0;
function makeCoins(k,live){const r=rnd(k*733+11),t0=performance.now();for(let n=0;n<10;n++){let x,y;
    if(n<5){x=-.44+r()*.88;y=.655+r()*.19}else do{x=-.45+r()*.62;y=-.435-r()*.33}while(.6*x-.8*y>.36);
    const s=cell[lines[k][n%4]],a=r()*6.28;coins.push({k,x:X(x),y:Y(y),hx:s.x+s.w*(.25+.5*r()),hy:s.y+s.h*(.25+.5*r()),face:r()<.5?0:12,rot:a,turn:2+Math.floor(r()*3),t0:live?t0+n*85+r()*60:-1e9,snd:0})}}
function drawCoins(now=performance.now()){fx.clearRect(0,0,W,H);let busy=false;if(!key)return;for(const q of coins){let t=(now-q.t0)/1000,x=q.x,y=q.y,z=0,f=q.face,rot=q.rot;if(t<0){busy=true;continue}
    if(t<1.75){busy=true;const A=.42,Bb=1.02,C=1.35;if(t<A){const u=t/A;x=q.hx;y=q.hy;z=1.7*(1-u*u)}else{if(!q.snd){q.snd=1;clink()}const u=Math.min(1,(t-A)/(C-A)),e=1-(1-u)**1.7;x=q.hx+(q.x-q.hx)*e;y=q.hy+(q.y-q.hy)*e;if(t<Bb){const v=(t-A)/(Bb-A);z=.75*4*v*(1-v)}else if(t<C){const v=(t-Bb)/(C-Bb);z=.16*4*v*(1-v)}}
      const g=Math.max(0,1-t/C);f=(((q.face+Math.round(g*24*q.turn))%24)+24)%24;rot=q.rot+g*3}
    const s=65*(1+z*.55),o=5+z*85;fx.save();fx.fillStyle=`rgba(45,26,12,${.42/(1+z*2.2)})`;fx.filter='none';fx.beginPath();fx.ellipse(x+o,y+o*1.05,27*(1+z*.35),27*(1+z*.35)*(f%12>3&&f%12<9?.45:1),rot,0,7);fx.fill();
    fx.translate(x,y);fx.rotate(rot);if(img.complete&&img.naturalWidth)fx.drawImage(img,f%12*144,(f>>3>2?1:f>=12?1:0)*144,144,144,-s/2,-s/2,s,s);fx.restore()}
  cancelAnimationFrame(run);if(busy)run=requestAnimationFrame(drawCoins)}
function syncCoins(fresh=[]){const w=won();coins=coins.filter(q=>w.includes(q.k)&&!fresh.includes(q.k));const have=new Set(coins.map(q=>q.k));w.forEach(k=>{if(!have.has(k))makeCoins(k,fresh.includes(k)&&!still)});drawCoins();B.classList.toggle('sunset',!!key&&full())}

// ---- sound, all made on the phone
let ac=null,sea=null,muted=false;try{muted=localStorage.getItem(KEY+'-mute')==='1'}catch{}
function audio(){if(muted||ac&&ac.state==='running')return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{if(!ac){try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{}ac=new AC;const n=ac.sampleRate*5,b=ac.createBuffer(2,n,ac.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;for(let i=0;i<4000;i++)d[i]=d[i]*Math.sqrt(i/4000)+d[n-4000+i]*Math.sqrt(1-i/4000)}
    const src=ac.createBufferSource();src.buffer=b;src.loop=true;src.loopEnd=(n-4000)/ac.sampleRate;const band=(t,f,q)=>{const e=ac.createBiquadFilter();e.type=t;e.frequency.value=f;e.Q.value=q;const g=ac.createGain();g.gain.value=0;src.connect(e).connect(g).connect(ac.destination);return g};sea=[band('lowpass',420,.3),band('bandpass',1100,.4),band('highpass',3800,.3)];src.start()}ac.resume()}catch{}}
const bump=(t,m,w)=>Math.exp(-(((t-m)/w)**2));
setInterval(()=>{if(!ac||!sea)return;const t=$('sea').currentTime%7.8,on=muted||document.hidden?0:1,r=bump(t,.9,.6)*.6+bump(t,3,.9),d=bump(t,2.1,.8)*.4+bump(t,5.4,1.3);[.12+.45*r+.14*d,.05+.42*r+.13*d,.014+.10*r+.10*d].forEach((g,i)=>sea[i].gain.setTargetAtTime(g*on,ac.currentTime,.15))},120);
function tone(f,at,len,vol){if(!ac||muted)return;const t=ac.currentTime+at;[[1,1],[2.01,.35],[3.9,.12]].forEach(([m,v])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len/m**.5);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.05)})}
const chime=big=>(big?[523,659,784,1047,1319,1568]:[659,784,988,1319]).forEach((f,i)=>tone(f,i*.13,1.9,.11)),clink=()=>tone(3300+Math.random()*1500,0,.09,.018);
const muteUI=()=>{$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted)};muteUI();
$('mute').onclick=e=>{e.stopPropagation();muted=!muted;try{localStorage.setItem(KEY+'-mute',muted?'1':'0')}catch{}muteUI();if(!muted)audio()};
addEventListener('click',()=>{audio();if(!still&&$('sea').paused)$('sea').play().catch(()=>{})});

// ---- saving
const data=()=>({title:title.t,cells:cell.map(s=>({t:s.t,done:s.done}))});
// The app can be open twice on one phone (the browser tab it was installed from, plus the app). So a window never writes
// unless something changed in it, always looks at what is stored first, and merges instead of overwriting.
let ses=null;                                                              // {base: last agreed board, seen: the stored text it came from}
const J=JSON.stringify,nGoals=d=>(d?.cells||[]).filter(x=>x.t).length,nDone=d=>(d?.cells||[]).filter(x=>x.t&&x.done).length;
const excl=f=>navigator.locks?.request?navigator.locks.request(KEY,f):f();
// second home for the data, in case the browser loses the first one
const db=()=>new Promise((ok,no)=>{const q=indexedDB.open(KEY,1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const idb=async(mode,f)=>{try{const d=await db();return await new Promise((ok,no)=>{const t=d.transaction('kv',mode),q=f(t.objectStore('kv'));t.oncomplete=()=>{d.close();ok(q?.result)};t.onerror=t.onabort=()=>{d.close();no(t.error)}})}catch{return undefined}};
const mirror=(k,v)=>idb('readwrite',o=>v===null?o.delete(k):o.put(v,k));
const CP=KEY+'-copies',copies=()=>{try{const a=JSON.parse(localStorage.getItem(CP));return Array.isArray(a)?a.filter(x=>parse(x.box)):[]}catch{return[]}};
const setCopies=a=>{const t=J(a.slice(-8));try{localStorage.setItem(CP,t)}catch{}mirror('copies',t)};
function keep(box,d){if(!box||!nGoals(d))return;const a=copies(),l=a[a.length-1],sig=J(d.cells.map(x=>[x.t.length,!!x.done]));if(l&&l.box===box||l&&l.sig===sig)return;a.push({at:new Date().toISOString(),n:nGoals(d),d:nDone(d),sig,box});setCopies(a)}
function put(str){localStorage.setItem(KEY,str);mirror('board',str)}
// three-way merge: our changes win, theirs fill in the rest, and a goal that vanished in another window is never accepted
function merge(b,o,t){const pick=(x,y,z)=>J(y)!==J(x)?y:(x?.t&&!z?.t)?y:z;return{title:o.title!==b.title?o.title:(t.title||o.title),cells:o.cells.map((y,i)=>pick(b.cells[i],y,t.cells?.[i]??y))}}
function adopt(d){if(J(d)===J(data()))return;title.t=edit&&sel===16?title.t:d.title;cell.forEach((s,i)=>{if(edit&&sel===i)return;const v=d.cells[i];s.t=v.t;s.done=v.done;s.np=(s.np||0)+1;s.p=v.done?1:0;s.a=1});labels();setupUI();draw();syncCoins()}
function save(){const k=key,s=salt,d=data(),S=ses;if(!k||!S)return Promise.resolve(false);
  const p=queue.then(()=>excl(async()=>{if(J(d)===J(S.base))return;const cur=stored();let out=d;
    if(cur&&cur!==S.seen){const b=parse(cur);if(b){let t;try{t=norm(await unseal(k,b))}catch{throw'moved'}out=merge(S.base,d,t);keep(cur,t)}}
    if(nGoals(out)<nGoals(S.base)-1||nGoals(out)===16&&nGoals(S.base)<16&&nGoals(S.base)>0)keep(cur||S.seen,S.base);
    const str=await seal(k,s,out);put(str);S.seen=str;S.base=out;if(out!==d&&key===k&&ses===S)adopt(merge(d,data(),out))}));
  queue=p.catch(()=>{});return p.then(()=>true,e=>{if(key===k)e==='moved'?relock():toast("Couldn't save");return false})}
// another window saved something: take it in, or ask for the password again if it was changed there
function refresh(){const k=key,S=ses;if(!k||!S||stored()===S.seen)return;const p=queue.then(()=>excl(async()=>{const cur=stored();if(!cur||cur===S.seen||key!==k)return;const b=parse(cur);if(!b)return;let t;try{t=norm(await unseal(k,b))}catch{relock();return}
    if(key!==k)return;const o=merge(S.base,data(),t);S.base=t;S.seen=cur;adopt(o)}));queue=p.catch(()=>{});return p.then(()=>{if(key===k)return save()},()=>{})}
function relock(){if(!key)return;ses=null;lock()}
addEventListener('storage',e=>{if(e.key===KEY)refresh()});
const norm=d=>({title:String(d?.title??'').slice(0,28),cells:Array.from({length:16},(_,i)=>{const v=d?.cells?.[i],t=String(v?.t??'').slice(0,44);return{t,done:t&&v?.done&&!isNaN(new Date(v.done))?v.done:null}})});
function load(d){title.t=String(d?.title??'').slice(0,28);cell.forEach((s,i)=>{const v=d?.cells?.[i];s.t=String(v?.t??'').slice(0,44);s.done=s.t&&v?.done&&!isNaN(new Date(v.done))?v.done:null;s.p=s.done?1:0;s.a=1});coins=[]}
let tt;function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,3200)}

// ---- tapping and editing
let edit=false,sel=0,before='',askI=-1,sc=1;
const hit=items.map((s,i)=>{const b=document.createElement('button');b.type='button';if(s===title)b.id='ttl';b.style.left=s.x/W*100+'%';b.style.top=s.y/H*100+'%';b.style.width=s.w/W*100+'%';b.style.height=s.h/H*100+'%';b.onclick=()=>tap(i);$('hits').append(b);return b});
const nm=i=>i===16?'Title':'Square '+(i+1),panels=['pill','ed','ask','menu','pl','era','hello','shuf','lostp','ver'],show=id=>panels.forEach(k=>$(k).hidden=k!==id);
const labels=()=>items.forEach((s,i)=>{hit[i].setAttribute('aria-label',nm(i)+': '+(s.t||'empty')+(s.done?', done':''));hit[i].className=(edit&&i===sel?'sel':'')+(s.t?'':' none')});
const filled=()=>cell.filter(s=>s.t.trim()).length,fresh=()=>!cell.some(s=>s.done);
function tap(i){if(!key)return;if(edit)return pick(i);const s=cell[i];if(!s)return;if(!s.t){if(fresh()&&filled()<16)setup=true;start(i);return}
  if(s.done){askI=i;$('aq').textContent=`You finished “${s.t}” on ${new Date(s.done).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})}. Remove the X?`;show('ask');$('kp').focus({preventScroll:true});return}
  show('pill');const old=won();s.done=new Date().toISOString();anim(s,'p',1,520);labels();setupUI();save();const lit=won().filter(k=>!old.includes(k));$('say').textContent=s.t+' done';
  if(lit.length)setTimeout(()=>{if(!key||!s.done)return;const f=full();syncCoins(lit.filter(k=>won().includes(k)));chime(f);toast(f?'Full card! All 16 done':'Bingo!')},still?0:560);else syncCoins()}
function pick(i){if(sel!==i||!edit)commit();sel=i;before=items[i].t;$('lb').textContent=nm(i);const x=$('tx');x.maxLength=i===16?28:44;x.value=before;x.placeholder=i===16?'Name your board':'Write a goal';count();labels();setupUI();focusBox(x);try{x.setSelectionRange(before.length,before.length)}catch{}}
const count=()=>$('ct').textContent=$('tx').value.length+' / '+$('tx').maxLength;
function commit(){let ch=false;items.forEach(s=>{const t=s.t.trim().replace(/\s+/g,' ');if(t!==s.t)s.t=t;if(!t&&s.done){s.done=null;s.p=0;ch=true}});if(ch)syncCoins()}
// first time: each finished goal leads straight to the next empty square, then offers a shuffle
let setup=false;
function setupUI(){$('pill').textContent=filled()<16&&fresh()?'Add your goals':'Edit goals';$('nx').hidden=setup;$('cx').textContent=setup?'Finish later':'Undo';$('ok').textContent=setup?(filled()>=15&&!cell[sel]?.t||filled()===16?'Finish':'Next'):'Done';$('tx').enterKeyHint=setup?'next':'done';if(setup)$('lb').textContent='Goal '+(sel+1)+' of 16'}
function guide(){const i=cell.findIndex(s=>!s.t);if(i<0)return offer();setup=true;start(i);setupUI()}
function onward(){if(!$('tx').value.trim()){$('tx').focus({preventScroll:true});return}for(let k=1;k<16;k++){const j=(sel+k)%16;if(!cell[j].t.trim()){save();pick(j);return}}setup=false;stop();offer()}
function offer(){if(filled()===16&&fresh()){$('sm').textContent='All 16 are in. Shuffle them so your lines are a surprise?';$('sok').textContent='Keep this order';$('sgo').textContent='Shuffle';show('shuf')}else show('pill');setupUI()}
function shuffle(){if(!fresh())return;const at=cell.filter(s=>s.t),old=at.map(s=>s.t);if(at.length<2)return;let t;do{t=[...old];for(let i=t.length-1;i>0;i--){const a=new Uint32Array(1);crypto.getRandomValues(a);const j=a[0]%(i+1);[t[i],t[j]]=[t[j],t[i]]}}while(t.every((x,i)=>x===old[i])&&new Set(old).size>1);
  at.forEach((s,i)=>{s.t=t[i];s.a=0;s.na=(s.na||0)+1;if(still)s.a=1;else{const id=s.na;setTimeout(()=>{if(key&&s.na===id){anim(s,'a',1,420);if(i%3===0)clink()}},40+(i%4+(i>>2))*70)}});draw();labels();save()}
function start(i){edit=true;sel=i;B.classList.add('edit');show('ed');pick(i)}
function stop(){edit=setup=false;B.classList.remove('edit');clearTimeout(st);$('tx').blur();show('pill');commit();draw();labels();lift();syncCoins();save();setupUI()}
$('pill').onclick=()=>filled()<16&&fresh()?guide():start(0);
$('one').onclick=guide;$('many').onclick=()=>$('paste').onclick();$('later').onclick=()=>show('pill');$('sok').onclick=()=>show('pill');
$('sgo').onclick=()=>{shuffle();$('sm').textContent='How does this look?';$('sgo').textContent='Shuffle again';$('sok').textContent='Looks good'};
$('shuffle').onclick=()=>{offer();if($('shuf').hidden){show('shuf');$('sok').textContent='Done'}$('sgo').onclick()};
let st;$('tx').oninput=()=>{const s=items[sel];s.t=$('tx').value.replace(/\n/g,' ');s.a=1;drawOne(s);count();if(setup)setupUI();clearTimeout(st);st=setTimeout(save,500)};
$('tx').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();setup?onward():stop()}if(e.key==='Escape')stop()};$('ed').onsubmit=e=>{e.preventDefault();setup?onward():stop()};
$('pv').onclick=()=>pick(setup?(sel+15)%16:(sel+16)%17);$('nx').onclick=()=>pick((sel+1)%17);$('cx').onclick=()=>{if(setup)return stop();items[sel].t=before;$('tx').value=before;count();draw();labels();save()};
$('kp').onclick=()=>show('pill');$('rm').onclick=()=>{const s=cell[askI];s.done=null;anim(s,'p',0,260);labels();setupUI();show('pill');syncCoins();save()};
// Keyboard. The bubble moves above the keyboard before the box is focused, so iOS has no reason to scroll the page itself.
// The beach keeps its full height while the keyboard is up, so nothing resizes or jumps.
const vv=window.visualViewport,touch=matchMedia('(pointer:coarse)').matches,typing=()=>/^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName||'');
let VH=innerHeight,VW=innerWidth,guess=0,gt,lt,kbH=0;try{kbH=+localStorage.getItem(KEY+'-kb')||0}catch{}
function kbNow(){const k=vv?Math.round(innerHeight-vv.height-vv.offsetTop):0;return vv&&vv.scale<1.05&&k>60?k:0}
function kbUp(){return vv?VH-vv.height>90:false}
function lift(){const real=kbNow(),shrunk=VH-innerHeight>90;if(shrunk)guess=0;const k=shrunk?real:Math.max(real,guess),vis=VH-(shrunk?VH-innerHeight:0)-k;
  $('dock').style.transform=k?`translateY(${10-k}px)`:'';$('gate').style.height=vv&&kbUp()?Math.round(vv.height)+'px':'';$('gate').style.top=vv&&kbUp()?Math.round(vv.offsetTop)+'px':'';
  let dy=0;if(edit){const s=items[sel],bot=(VH-H*sc)/2+(s.y+s.h)*sc,lim=vis-$('ed').offsetHeight-26,next=sel<12?s.h*sc:0,top=(VH-H*sc)/2+s.y*sc;if(bot+next>lim)dy=Math.round(Math.min(0,Math.max(lim-bot-next,Math.min(lim-bot,70-top))))}$('stage').style.transform=dy?`translateY(${dy}px)`:''}
function size(){if(innerWidth===VW&&innerHeight<VH&&(typing()||kbUp()))return lift();VW=innerWidth;VH=innerHeight;sc=Math.max(Math.min(VW,VH*.56)/W,Math.min(VH/H,VW/W));$('view').style.height=VH+'px';$('stage').style.width=W*sc+'px';$('stage').style.height=H*sc+'px';lift()}
function kbChange(){const k=Math.max(kbNow(),VH-innerHeight);if(typing()&&k>120&&k!==kbH){kbH=k;try{localStorage.setItem(KEY+'-kb',k)}catch{}}clearTimeout(lt);
  if(!kbUp()&&typing())lt=setTimeout(lift,160);else requestAnimationFrame(lift)}            // ignore the blip while focus moves between boxes
function focusBox(x){if(document.activeElement!==x){if(touch&&!kbUp()){guess=kbH||Math.round(VH*.41);clearTimeout(gt);gt=setTimeout(()=>{guess=0;lift()},900);lift()}x.focus({preventScroll:true})}else lift()}
const settle=()=>setTimeout(()=>{if(typing())return;guess=0;scrollTo(0,0);document.documentElement.scrollTop=B.scrollTop=0;size()},60); // iOS can leave the page shifted, which makes taps miss
addEventListener('resize',size);vv?.addEventListener('resize',kbChange);vv?.addEventListener('scroll',()=>requestAnimationFrame(lift));addEventListener('focusout',()=>{settle();setTimeout(settle,350)});
// tapping a button or another square must not close the keyboard first
addEventListener('mousedown',e=>{if(typing()&&e.target.closest?.('button'))e.preventDefault()});

// ---- password, backup, restore
function gate(m){mode=m;B.classList.add('locked');show('pill');$('install').hidden=true;$('pw_').hidden=false;const mk=m==='new'||m==='change';
  $('pwhelp').textContent={new:"Pick a password for your board. It can't be reset, so keep it somewhere safe.",change:'Pick a new password. Older backups still open with the old one.',open:'',restore:'Enter the password this backup was saved with. It will replace the board on this phone.'}[m];
  $('pwl').textContent=mk?'New password':'Password';$('pw').autocomplete=mk?'new-password':'current-password';$('pw2r').hidden=!mk;$('pwgo').textContent={new:'Create my board',change:'Change password',open:'Unlock',restore:'Restore'}[m];
  $('restore0').hidden=!(m==='new'||m==='open');$('forgot').hidden=m!=='open';$('undo').hidden=!(m==='restore'||m==='change');$('had').hidden=m!=='new';$('hadt').hidden=true;$('pw').value=$('pw2').value=$('pwm').textContent=''}
const begin=()=>gate(parse(stored())?'open':'new');
// one copy a day, plus one before anything that removes goals
function keepToday(str){const a=copies(),l=a[a.length-1];if(!l||l.at.slice(0,10)!==new Date().toISOString().slice(0,10))keep(str,data())}
function keepOld(str){const d=key?ses?.base:null;if(d)return keep(str,d);const a=copies();if(!a.some(x=>x.box===str)){a.push({at:new Date().toISOString(),n:0,d:0,sig:'',box:str});setCopies(a)}}
const when=x=>new Date(x.at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}),what=x=>x.n?x.n+(x.n===1?' goal, ':' goals, ')+x.d+' done':'an earlier board';
async function bring(x){const b=parse(x.box);if(b64(salt)===b.salt){try{const d=norm(await unseal(key,b));await queue;keep(stored(),ses.base);title.t=d.title;cell.forEach((s,i)=>{s.t=d.cells[i].t;s.done=d.cells[i].done;s.p=s.done?1:0;s.a=1});show('pill');labels();setupUI();draw();syncCoins();await save();toast('Board brought back');return}catch{}}gate('restore');pending=b}
function enter(){B.classList.remove('locked');setup=false;show(mode==='new'&&!filled()?'hello':'pill');labels();setupUI();draw();syncCoins();size();
  const c=copies().filter(x=>x.n).pop();if(!filled()&&c){$('lm').textContent=`This board is empty, but a copy from ${when(c)} with ${what(c)} is saved on this phone. Bring it back?`;$('lyes').onclick=()=>bring(c);show('lostp')}refresh()}
$('lno').onclick=()=>show(filled()?'pill':'hello');$('vx').onclick=()=>show('pill');
$('versions').onclick=()=>{const l=$('vl');l.replaceChildren(...copies().reverse().map(x=>{const b=document.createElement('button');b.className='b soft';b.type='button';b.textContent=when(x)+' · '+what(x);b.onclick=()=>bring(x);return b}));show('ver')};
$('had').onclick=()=>$('hadt').hidden=!$('hadt').hidden;
$('pw_').onsubmit=async e=>{e.preventDefault();if($('pwgo').disabled)return;const pw=$('pw').value,m=mode,say=t=>$('pwm').textContent=t;
  if(m==='new'||m==='change'){if(pw.length<6)return say('Use at least 6 characters.');if(pw!==$('pw2').value)return say("Those two don't match.")}else if(!pw)return say('Type your password.');
  $('pwgo').disabled=true;say('One moment…');
  try{if(m==='new'&&parse(stored())){gate('open');$('pwm').textContent='There is already a board on this phone. Unlock it with its password.';return}
    if(m==='new'||m==='change'){const d=m==='new'?norm({title:'2027 Bingo Board'}):data(),ok=key,cp=m==='change'?copies():[],s=crypto.getRandomValues(new Uint8Array(16)),k=await makeKey(pw,s);await queue;
      const redo=[];for(const x of cp){try{redo.push({...x,box:await seal(k,s,await unseal(ok,parse(x.box)))})}catch{redo.push(x)}}
      const str=await seal(k,s,d);put(str);if(redo.length)setCopies(redo);load(d);key=k;salt=s;ses={base:data(),seen:str};if(m==='change')toast('Password changed')}
    else{const str=m==='restore'?J(pending):stored(),box=parse(str),s=un(box.salt),k=await makeKey(pw,s);let d;try{d=await unseal(k,box)}catch{say("That password doesn't match.");$('pw').select();return}
      if(m==='restore'){await queue;const old=stored();if(old&&old!==str&&parse(old))keepOld(old);put(str);pending=null;toast('Board restored')}load(d);key=k;salt=s;ses={base:data(),seen:str};keepToday(str)}
    try{navigator.storage?.persist?.()}catch{}
    $('pw').value=$('pw2').value='';$('pw').blur();$('pw2').blur();say('');enter()
  }catch{say("Couldn't save on this device. Check that Private Browsing is off.")}finally{$('pwgo').disabled=false}};
async function lock(){if(!key)return;clearTimeout(st);document.activeElement?.blur?.();commit();save();edit=setup=false;B.classList.remove('edit','sunset');key=salt=ses=null;load({});before=$('tx').value=$('ptx').value=$('aq').textContent=$('say').textContent='';$('toast').hidden=true;draw();drawCoins();labels();gate('open');await queue;if(!key&&mode==='open')begin()}
$('undo').onclick=()=>{pending=null;key?enter():begin()};$('forgot').onclick=()=>show('era');$('ern').onclick=()=>show('pill');$('ery').onclick=()=>{localStorage.removeItem(KEY);localStorage.removeItem(CP);mirror('board',null);mirror('copies',null);show('pill');begin()};
const MM=$('mm').textContent;$('more').onclick=()=>{if(edit)stop();$('mm').textContent=MM;$('versions').hidden=!copies().length;$('shuffle').hidden=!(fresh()&&filled()>1);show($('menu').hidden?'menu':'pill')};$('mclose').onclick=()=>show('pill');$('lock').onclick=lock;$('change').onclick=()=>gate('change');
$('paste').onclick=()=>{show('pl');focusBox($('ptx'))};$('pcx').onclick=()=>show('pill');
$('pl').onsubmit=e=>{e.preventDefault();const l=$('ptx').value.split('\n').map(t=>t.replace(/^\s*(\d+[.)]|[-*•])\s*/,'').trim()).filter(Boolean);cell.forEach(s=>{if(!s.t&&l.length){s.t=l.shift().slice(0,44).trim();s.a=0;anim(s,'a',1,900)}});$('ptx').value='';$('ptx').blur();labels();save();offer();if(l.length)toast(l.length+" didn't fit")};
$('backup').onclick=async()=>{await queue;const d=new Date(),n='bingo-2027-backup-'+[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')+'.txt',f=new File([stored()],n,{type:'text/plain'}),m=t=>$('mm').textContent=t;
  try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return m('Backup shared.')}const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4);m('Backup downloaded.')}catch(e){m(e.name==='AbortError'?'Backup cancelled.':"Couldn't save the backup. Try again.")}};
$('restore0').onclick=$('restore1').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;const box=f.size<2e5?parse(await f.text()):null;if(!box){$(key?'mm':'pwm').textContent="That file isn't a bingo backup.";return}gate('restore');pending=box};
document.addEventListener('visibilitychange',()=>{const h=document.hidden;document.documentElement.classList.toggle('away',h);if(h){hidAt=Date.now();if(key)save();ac?.suspend()}else{if(key&&Date.now()-hidAt>AWAY)lock();else refresh();reg?.update().catch(()=>{});if(!still)$('sea').play().catch(()=>{});if(ac&&!muted)ac.resume()}});

if(still){$('sea').removeAttribute('autoplay');$('sea').pause()}else $('sea').play().catch(()=>{});
size();document.fonts.load('40px Carve','A₹').finally(draw);
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent),app=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
const ua=navigator.userAgent,inapp=!app&&(/Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|LinkedInApp|MicroMessenger|; wv\)/.test(ua)||ios&&!/Safari\//.test(ua));
var reg=null;
(async()=>{ // if the main copy is missing, look in the second home before offering a new board
  if(!parse(stored())){const b=await Promise.race([idb('readonly',o=>o.get('board')),new Promise(r=>setTimeout(r,2500))]);if(b&&parse(b)&&!parse(stored()))try{localStorage.setItem(KEY,b)}catch{}}
  if(!localStorage.getItem(CP)){const c=await Promise.race([idb('readonly',o=>o.get('copies')),new Promise(r=>setTimeout(r,2500))]);if(c)try{localStorage.setItem(CP,c)}catch{}}
  if((inapp||ios&&!app)&&!stored()){$('inapp').hidden=!inapp;$('insaf').hidden=inapp;$('bn').textContent=ios?'Safari':'Chrome';$('install').hidden=false;$('stay').onclick=begin}else begin()})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>reg=r).catch(()=>{});
}
