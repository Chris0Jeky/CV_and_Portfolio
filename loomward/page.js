// The made-up folder, counted: 8,191 files. A group (g) exists only here; cam says how many of the 420 pictures of 2019 a folder holds, counted from the first, so 360 to 419 are in Camera 2019 alone.
const P=[
{n:'Camera 2019',mb:1118,cam:420},
{n:'Camera 2019 - Copy',mb:804,cam:300},
{n:'Old laptop (do not delete)',mb:1840,cam:360,g:[[1,760,'The 2017 mail archive','mail-archive-2017.pst'],[306,127,'306 old papers','Letters, work, uni, and the tax papers of 2019 and 2023']]},
{n:'Wedding J+P',mb:2304,g:[[91,2304,'82 wedding pictures and 9 clips','Photos / wedding J+P']]},
{n:'iPhone old',mb:705,g:[[350,705,'350 phone pictures','Photos / iPhone old']]},
{n:'Lisbon, Gran, unsorted',mb:1376,g:[[395,1376,'395 pictures of Lisbon, Gran’s 80th and more','Six folders, none of them copied']]},
{n:'Band',mb:2848,g:[[60,2848,'Six songs: 36 takes and 24 mixes','Projects / band']]},
{n:'Bakery site',mb:143,g:[[4763,143,'The bakery site: 4,763 files','You wrote 83 of them. The rest came with its tool']]},
{n:'Downloads',mb:2729,g:[[678,2729,'678 downloads: papers, chat pictures, installers','The tax papers of 2018 and 2022 are in here']]},
{n:'Documents',mb:312,g:[[238,312,'238 documents: your CV, thesis and scans','Documents']]},
{n:'Desktop old',mb:67,g:[[142,67,'140 screenshots, a CV and the signed lease','Desktop old']]},
{n:'New folder, sort this!!',mb:185,g:[[87,185,'87 things you meant to sort','Three folders']]}];
const CAM=1118/420,N=P.length,out=new Set(),stick=new Set(),stickCam=new Set(); // stickCam: which of the 420 pictures are on the stick
const $=i=>document.getElementById(i),fmt=n=>n.toLocaleString('en-GB'),gb=m=>m>=1000?(m/1024).toFixed(1)+' GB':Math.max(1,Math.round(m))+' MB';
const still=matchMedia('(prefers-reduced-motion: reduce)');
const holds=()=>Math.max(0,...P.map((p,i)=>p.cam&&!out.has(i)?p.cam:0)); // pictures 0..holds-1 are still in some folder

const stage=$('stage'),cv=$('c'),cx=cv.getContext('2d'),btn=[];let W,H,cells=[],rects=[],u=7,floorY;
P.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='p';const s=document.createElement('span');s.textContent=p.n;b.append(s);
 const f=(p.cam||0)+(p.g||[]).reduce((a,g)=>a+g[0],0);p.files=f;b.setAttribute('aria-label',`${p.n}, ${fmt(f)} files, ${gb(p.mb)}`);
 b.onclick=()=>{out.has(i)?out.delete(i):out.add(i);change()};stage.insertBefore(b,$('fl'));btn.push(b)});

// Squarified treemap; small folders are drawn larger than their share so that a finger can reach them.
function squarify(items,x,y,w,h){const res=[];let rest=[...items].sort((a,b)=>b.v-a.v),sum=rest.reduce((a,b)=>a+b.v,0);const k=w*h/sum;
 while(rest.length){const side=Math.min(w,h);let row=[],best=1e9;for(const it of rest){const t=[...row,it],a=t.reduce((s,q)=>s+q.v*k,0),d=a/side,r=Math.max(...t.map(q=>{const l=q.v*k/d;return Math.max(l/d,d/l)}));if(r>best)break;best=r;row=t}
  const a=row.reduce((s,q)=>s+q.v*k,0),d=a/side;let o=0;for(const q of row){const l=q.v*k/d;res[q.i]=w>=h?[x,y+o,d,l]:[x+o,y,l,d];o+=l}
  if(w>=h){x+=d;w-=d}else{y+=d;h-=d}rest=rest.slice(row.length)}return res}
const hash=n=>{n=Math.imul(n^n>>>15,2246822519);n=Math.imul(n^n>>>13,3266489917);return((n^n>>>16)>>>0)/4294967296};

function layout(){const r=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
 u=W<600?6:9;const m=W<600?10:32;floorY=H-30;rects=squarify(P.map((p,i)=>({i,v:p.mb**(W<600?.24:.34)})),m,W<600?4:36,W-2*m,H*(W<600?.68:.7)-(W<600?0:20));
 cells=[];rects.forEach(([x,y,w,h],i)=>{const g=W<600?3:5;x+=g/2;y+=g/2;w-=g;h-=g;Object.assign(btn[i].style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  const cols=Math.floor(w/u),rows=Math.floor(h/u),n=cols*rows,p=P[i],parts=[];
  if(p.cam)parts.push(['cam',p.cam]);(p.g||[]).forEach((q,j)=>parts.push([j,q[0]===1?p.files*.12:q[0]]));
  const tot=parts.reduce((a,q)=>a+q[1],0);let at=0,pi=0,acc=0;
  for(let k=0;k<n;k++){const t=(k+.5)/n*tot;while(t>acc+parts[pi][1]&&pi<parts.length-1){acc+=parts[pi][1];pi++}
   const kind=parts[pi][0];cells.push({p:i,kind,f:kind==='cam'?Math.floor(t-acc):0,hx:x+(k%cols)*u+(w-cols*u)/2,hy:y+Math.floor(k/cols)*u+(h-rows*u)/2,odd:(k%cols+Math.floor(k/cols))%2,r:hash(cells.length+1),st:'home'})}});
 for(const c of cells){c.x=c.tx=c.hx;c.y=c.ty=c.hy;c.t=1}settle(true)}

const saved=c=>c.kind==='cam'?stickCam.has(c.f):stick.has(c.p+':'+c.kind);
function settle(now){const have=holds(),colN=Math.max(1,Math.floor((W-16)/u)),heap=new Array(colN).fill(0),homes={};
 cells.forEach(c=>{if(c.kind==='cam'&&!out.has(c.p))(homes[c.p]??=[]).push(c)});
 const best=Object.keys(homes).sort((a,b)=>P[b].cam-P[a].cam)[0],sx=W-(W<600?70:120),sy=H-(W<600?64:86);let sn=0;
 for(const c of cells){let st='home',tx=c.hx,ty=c.hy;
  if(out.has(c.p)){if(c.kind==='cam'&&c.f<have){st='safe';const l=homes[best],q=l[Math.min(l.length-1,Math.floor(c.f/P[best].cam*l.length))];tx=q.hx;ty=q.hy}
   else if(saved(c)){st='stick';tx=sx+(sn%10)*4;ty=sy-Math.floor(sn/10)%12*3;sn++}
   else{st='lost';let k=Math.floor(c.hx/u+(c.r-.5)*26);k=Math.max(0,Math.min(colN-1,k));let b=k;for(let j=Math.max(0,k-9);j<Math.min(colN,k+10);j++)if(heap[j]<heap[b])b=j;tx=8+b*u;ty=floorY-(heap[b]+1)*(u*.62);heap[b]++}}
  if(st!==c.st||Math.abs(tx-c.tx)>1||Math.abs(ty-c.ty)>1){c.sx=c.x;c.sy=c.y;c.tx=tx;c.ty=ty;c.was=c.st;c.st=st;c.t=now||still.matches?1:0;c.wait=(st==='lost'?.55*c.r+.25*(1-(c.hy/H)):.35*c.r);if(c.t){c.x=tx;c.y=ty}}}
 $('fl').style.opacity=cells.some(c=>c.st==='lost')?0:1;kick()}

let raf=0,last=0,glow=0;function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
function frame(now){const dt=Math.min(.04,(now-last)/1000);last=now;let live=false;
 for(const c of cells){if(c.t>=1)continue;live=true;if(c.wait>0){c.wait-=dt;continue}
  c.t=Math.min(1,c.t+dt/(c.st==='lost'?.75:.8));const t=c.t,e=c.st==='lost'?t*t:1-(1-t)**3;
  c.x=c.sx+(c.tx-c.sx)*e+(c.st==='lost'?Math.sin(t*9+c.r*6)*5*(1-t):0);c.y=c.sy+(c.ty-c.sy)*e-(c.st==='lost'?0:Math.sin(Math.PI*t)*50*(.4+c.r));
  if(t===1){c.x=c.tx;c.y=c.ty;if(c.st==='safe')glow=1}}
 if(glow>0){glow=Math.max(0,glow-dt*.7);live=true}
 draw();raf=live?requestAnimationFrame(frame):0}
function draw(){cx.clearRect(0,0,W,H);const h=u*.56;
 cx.fillStyle='#24221f';rects.forEach(([x,y,w,hh])=>{for(let k=x+u/2+1;k<x+w-3;k+=u)cx.fillRect(k,y+3,1,hh-6)}); // the warp shows where cloth is pulled out
 const best=holds();
 for(const pass of [0,1])for(const c of cells){const moving=c.t<1&&!(c.wait>0),top=moving||c.st==='lost'||c.st==='stick';if(+top!==pass)continue;
  if(c.st==='safe'&&c.t>=1)continue;
  let col=TINT[c.p%4][c.odd];if(c.st==='lost')col=c.t<1&&c.wait>0?'#a87a69':c.odd?'#e08a72':'#b9674f';
  else if(c.st==='safe'||c.st==='stick')col=c.odd?'#f0d48c':'#d4af57';
  else if(glow>0&&c.kind==='cam'&&!out.has(c.p)&&P[c.p].cam===best)col=c.odd?'#f0d48c':'#d4af57';
  else if(c.kind==='cam'&&out.size&&anyCamOut())col=c.odd?'#c9a95f':'#9d8449';
  cx.fillStyle=col;if(c.st==='stick'&&c.t>=1)cx.fillRect(c.x,c.y,3.4,2.2);else cx.fillRect(c.x,c.y+(c.odd?1:0),u-1.4,h)}
 if(stick.size||stickCam.size){const x=W-(W<600?76:126),y=H-(W<600?104:126);cx.strokeStyle='#e2bf6a';cx.lineWidth=1.5;cx.strokeRect(x,y,52,46);cx.strokeRect(x+13,y-13,26,13)}}
const TINT=[['#6f6a5e','#918b7c'],['#666a6c','#888d8f'],['#736657','#978875'],['#636b62','#858f83']];
const anyCamOut=()=>P.some((p,i)=>p.cam&&out.has(i));

function lost(){const r=[],have=holds();let safe=0;
 for(const i of out){const p=P[i];(p.g||[]).forEach((g,j)=>r.push({k:i+':'+j,n:g[0],mb:g[1],t:g[2],d:g[3],kept:stick.has(i+':'+j)}))}
 if(anyCamOut()){const top=Math.max(...P.map((p,i)=>out.has(i)&&p.cam||0));
  safe=Math.min(have,top); // each picture once, however many of the folders held it
  for(const kept of [false,true]){const ids=[];for(let f=have;f<top;f++)if(stickCam.has(f)===kept)ids.push(f);if(!ids.length)continue;
   const n=ids.length;r.push({k:kept?'cam-kept':'cam',n,mb:n*CAM,t:n===420?'All 420 pictures of 2019':n+' pictures of 2019',d:(ids[0]>=360?'Only in '+P[0].n+': ':'')+(ids[n-1]-ids[0]===n-1?'':'Among ')+`IMG_${4000+ids[0]}.JPG to IMG_${4000+ids[n-1]}.JPG`,kept,ids})}}
 return{r:r.sort((a,b)=>a.mb-b.mb),safe}}
function change(){settle();say()}
function say(){btn.forEach((b,i)=>b.setAttribute('aria-pressed',out.has(i)));
 const {r,safe}=lost(),gone=r.filter(q=>!q.kept),n=gone.reduce((a,q)=>a+q.n,0),h=$('h'),kept=r.filter(q=>q.kept),all=out.size===N;h.replaceChildren();
 const add=(t,tag)=>{if(tag){const e=document.createElement(tag);e.textContent=t;h.append(e)}else h.append(t)};
 const one=out.size===1?P[[...out][0]].n:null,lead=all?'If this drive died tonight, you would lose ':one?`Without ${one}, you would lose `:'Without these, you would lose ';
 if(!out.size)add('Pull a folder out and see what you would really lose.');else{add(lead);n?add(gone.length===1?gone[0].t.replace(/^(All|The|Six|Things)/,m=>m.toLowerCase()):fmt(n)+' files for good','em'):add('nothing','b');add('.')}
 const extra=[];if(safe)extra.push(`${fmt(safe)} of ${one?'its':'the'} pictures are also somewhere else.`);
 $('s').textContent=!out.size?'Press Camera 2019 - Copy. Then press Camera 2019 as well, and look again.':!n&&!kept.length?extra.join(' ')+' You could let this one go.':n&&!kept.length?extra.join(' ')||'There is no other copy of any of it.':`${gb(kept.reduce((a,q)=>a+q.mb,0))} on your stick ${n?'would save':'saves'} ${fmt(kept.reduce((a,q)=>a+q.n,0))} ${kept.reduce((a,q)=>a+q.n,0)===1?'file':'files'}.`;
 $('fl').textContent=out.size?'Nothing falls: it all exists somewhere else.':'What only exists once falls down here.';
 $('back').disabled=!out.size;$('all').disabled=all;
 const l=$('list'),hadFocus=l.contains(document.activeElement)?document.activeElement.dataset.k:null;
 l.replaceChildren(...r.map(q=>{const li=document.createElement('li'),a=document.createElement('strong'),d=document.createElement('span'),b=document.createElement('button');li.className=q.kept?'ok':'';a.textContent=q.t;d.textContent=q.kept?`Safe: a copy is on your stick, ${gb(q.mb)}`:`${gb(q.mb)}. ${q.d}`;
  b.type='button';b.className='b';b.dataset.k=q.k;b.textContent=q.kept?'Take off':'Keep a copy';b.setAttribute('aria-label',`${b.textContent}: ${q.t}`);
  b.onclick=()=>{if(q.ids)q.ids.forEach(f=>q.kept?stickCam.delete(f):stickCam.add(f));else q.kept?stick.delete(q.k):stick.add(q.k);change()};li.append(a,d,b);return li}));
 if(hadFocus)(l.querySelector(`[data-k="${hadFocus}"]`)||l.querySelector('[data-k^="cam"]'))?.focus()}
$('all').onclick=()=>{P.forEach((_,i)=>out.add(i));change();$('back').focus()}; // the pressed button is switched off, so focus moves on
$('back').onclick=()=>{out.clear();stick.clear();stickCam.clear();change();$('all').focus()};
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(Math.abs(stage.clientWidth-W)>1||Math.abs(stage.clientHeight-H)>1)layout()},120)});
layout();say();
