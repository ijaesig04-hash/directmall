/* 근무표 캡처 사진 → 날짜별 근무. 사진은 이 기기 안에서만 읽고 어디에도 보내지 않는다. 글자 읽기는 ocr/worker.js, 여기는 표 해석.
   MeetScan.file(사진, {pick:'2027-01', names:[아는 이름], step:알림}) → {ym, rows:[[차량,이름,[근무…]]], doubt:[[확인할 날짜(0부터), 이름이나 차량이면 -1]…], pass:{row,col}, warn, view(줄,칸)} */
const MeetScan=(()=>{
'use strict';
let worker=null,no=0;const wait=new Map();
function stop(err){worker?.terminate();worker=null;for(const w of wait.values())w.bad(err);wait.clear()}
function ask(msg,move=[],at){
 if(!worker){worker=new Worker('ocr/worker.js?v=1');
  worker.onmessage=e=>{const d=e.data,w=wait.get(d.id);if(!w)return;if(d.at)return w.at?.(d.at);wait.delete(d.id);clearTimeout(w.t);d.err?w.bad(Error(d.err)):w.ok(d.ok)};
  worker.onerror=e=>{e.preventDefault?.();stop(Error('worker'))}}
 const id=++no;return new Promise((ok,bad)=>{wait.set(id,{ok,bad,at,t:setTimeout(()=>stop(Error('timeout')),240000)});worker.postMessage({id,...msg},move)})}
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]??0,days=ym=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5),0)).getUTCDate();
/* 최소제곱: X·c = y */
function fit(X,y){const n=X[0].length,A=Array.from({length:n},(_,i)=>[...Array.from({length:n},(_,j)=>X.reduce((s,r)=>s+r[i]*r[j],i===j?1e-9:0)),X.reduce((s,r,k)=>s+r[i]*y[k],0)]);
 for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(A[k][i])>Math.abs(A[p][i]))p=k;[A[i],A[p]]=[A[p],A[i]];for(let k=0;k<n;k++)if(k!==i){const f=A[k][i]/A[i][i];for(let j=i;j<=n;j++)A[k][j]-=f*A[i][j]}}
 return A.map((r,i)=>r[n]/r[i])}
const NOT=/^(성명|이름|차량|사번|구분|코드|주간|야간|휴무|합계|비고|근무|시간|근무시간|조석회|유동|교육|교육출장|휴가|공가|경조|경조휴가|북서울지사|연차|평일|인원|준비)$/;
const HO=t=>{const m=/^\D?(\d{2,3})\s*(호|\D)?$/.exec(t.replace(/[Oo〇]/g,'0').replace(/[lI|]/g,'1'));return m?m[1].padStart(3,'0')+'호':/파트장|CS/i.test(t)?'CS파트장':/OJT/i.test(t)?'OJT':''};
/* 이미 등록한 달의 이름과 한 글자 받침 정도만 다르면 그 이름으로 본다 */
function snap(t,names){const N=x=>x.normalize('NFD'),d=(a,b)=>{let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
 if(names.includes(t))return t;const r=names.map(n=>[d(N(t),N(n)),n]).sort((a,b)=>a[0]-b[0]);return r.length&&r[0][0]<=1&&(r.length<2||r[1][0]>1)?r[0][1]:t}

async function read(bmp,{pick='',names=[],step=()=>{}}){
 const W=bmp.width,H=bmp.height,long=Math.max(W,H),keep=await createImageBitmap(bmp);
 step(.05);const B=await ask({bmp,scale:Math.min(2,1600/long)},[bmp]);step(.2);
 const text=async f=>{const ids=B.flatMap((b,i)=>b.t===undefined&&f(b)?[i]:[]);if(ids.length)(await ask({ids})).forEach(([t,s],k)=>{B[ids[k]].t=t;B[ids[k]].s=s})};
 const right=Math.max(...B.map(b=>b.x+b.w/2)),left=Math.min(...B.map(b=>b.x-b.w/2));
 /* 이름 칸: 왼쪽에서 한글 이름이 세로로 가장 많이 늘어선 자리 */
 await text(b=>b.x<left+(right-left)*.3);step(.35);
 const cand=B.filter(b=>b.t&&/^[가-힣]{2,4}$/.test(b.t.replace(/\s/g,''))&&!NOT.test(b.t.replace(/\s/g,'')));
 let P=[];for(const c of cand)for(const e of cand){if(e.y<=c.y+c.h*3)continue;const k=(e.x-c.x)/(e.y-c.y);if(Math.abs(k)>.2)continue;const q=cand.filter(b=>Math.abs(b.x-c.x-k*(b.y-c.y))<c.h*.8);if(q.length>P.length)P=q}
 if(P.length<3)return null;
 P.sort((a,b)=>a.y-b.y);const gap=P.slice(1).map((b,i)=>b.y-P[i].y),pitch=med(gap.filter(g=>g>P[0].h*.5));
 /* 위 코드표나 아래 합계의 글자가 섞이면 떨어진 것부터 뺀다 */
 while(P.length>3&&P[1].y-P[0].y>pitch*2.6)P.shift();while(P.length>3&&P.at(-1).y-P.at(-2).y>pitch*2.6)P.pop();
 const R=[];P.forEach((b,i)=>{if(i){const n=Math.round((b.y-P[i-1].y)/pitch);for(let k=1;k<n;k++)R.push({x:P[i-1].x+(b.x-P[i-1].x)*k/n,y:P[i-1].y+(b.y-P[i-1].y)*k/n,h:b.h,n:'',s:0})}R.push({x:b.x,y:b.y,h:b.h,n:b.t.replace(/\s/g,''),s:b.s})});
 /* 날짜 줄: 1, 2, 3…이 같은 간격으로 놓인 줄 */
 let top=R[0];const nx=top.x;await text(b=>b.y<top.y-pitch*.4+Math.abs(b.x-nx)*.06);step(.5);
 const D=B.filter(b=>b.t&&/^\d{1,2}$/.test(b.t)&&+b.t>=1&&+b.t<=31&&b.x>nx&&b.y<top.y+Math.abs(b.x-nx)*.1).map(b=>({x:b.x,y:b.y,d:+b.t,h:b.h}));
 let best=[],line;for(const a of D)for(const c of D){if(c.d-a.d<5||c.x<=a.x)continue;const g=(c.x-a.x)/(c.d-a.d),k=(c.y-a.y)/(c.x-a.x);if(Math.abs(k)>.2||g<a.h*.6)continue;
  const q=D.filter(b=>Math.abs(b.x-a.x-(b.d-a.d)*g)<g*.35&&Math.abs(b.y-a.y-k*(b.x-a.x))<a.h*.8);if(q.length>best.length){best=q;line=k}}
 if(best.length<8)return null;
 const f1=fit(best.map(b=>[1,b.d,b.d*b.d]),best.map(b=>b.x)),fy=fit(best.map(b=>[1,b.d]),best.map(b=>b.y)),hx=d=>f1[0]+f1[1]*d+f1[2]*d*d,hy=d=>fy[0]+fy[1]*d,cw=(hx(28)-hx(1))/27;
 /* 월: 제목을 읽고, 요일 줄과 맞는지 본다 */
 /* 한자 年 月 日은 읽히지 않으므로 "2027 1 근무표", "'27101~'27131" 같은 모양으로 찾는다. 같은 줄에서 떨어진 글자는 이어 붙인다 */
 const seen={},add=(y,m,w)=>{if(m>=1&&m<=12&&y>2020&&y<2100){const k=`${y}-${String(m).padStart(2,'0')}`;seen[k]=(seen[k]||0)+w}},T0=B.filter(b=>b.t&&b.y<hy(1)+pitch*3);
 for(const b of T0){const t=[b,...T0.filter(c=>c.x>b.x&&Math.abs(c.y-b.y-line*(c.x-b.x))<b.h*.4&&c.x-b.x<cw*8).sort((p,q)=>p.x-q.x)].map(c=>c.t).join(' ');
  for(const m of t.matchAll(/(20\d\d)[^\d]{0,6}(\d{1,2})(?!\d)/g))add(+m[1],+m[2],2);
  for(const m of b.t.matchAll(/(?:^|\D)(\d\d)\D{0,3}?(\d{1,2})\D{0,3}?01(?!\d)/g))add(2000+ +m[1],+m[2],2)}
 const wk=B.filter(b=>b.t&&/^[일월화수목금토]$/.test(b.t)).map(b=>[Math.round((b.x-f1[0])/f1[1]),'일월화수목금토'.indexOf(b.t),b]).filter(([d,,b])=>d>=1&&d<=31&&Math.abs(b.x-hx(d))<cw*.35&&b.y>hy(d)&&b.y<hy(d)+pitch*2.5);
 const agree=ym=>wk.filter(([d,w])=>new Date(`${ym}-01T00:00:00Z`).getUTCDay()===((w-d+1)%7+7)%7).length,ok=ym=>wk.length<5||agree(ym)>=wk.length*.7;
 const L=Object.keys(seen).sort((a,b)=>(ok(b)-ok(a))*100+seen[b]-seen[a]);let ym=L[0]||pick;const warn=[];
 if(!ym)return{month:true};if(!L.length)warn.push('사진에서 월을 못 읽어 위에서 고른 월로 읽었습니다. 월이 맞는지 확인해 주세요');
 if(!ok(ym))warn.push('사진의 요일이 이 월의 달력과 맞지 않습니다. 월을 확인해 주세요');
 const N=days(ym);
 /* 맨 위 사람의 이름을 못 읽었으면 요일 줄과의 간격으로 빈 줄을 채운다 */
 const wy=wk.length>7?med(wk.map(([,,b])=>b.y-line*(b.x-nx))):0;
 if(wy)for(let k=Math.min(3,Math.round((top.y-wy)/pitch)-1);k>0;k--)R.unshift(top={x:nx,y:top.y-pitch,h:top.h,n:'',s:0});
 /* 칸 자리: 찍힌 글자들에 맞춰 기울기와 휘어짐을 바로잡는다 */
 const ny=i=>R[i].y,pos=(X,Y)=>(r,d)=>{const u=ny(r)-top.y,v=hx(d)-nx;return[hx(d)+X[0]+X[1]*u+X[2]*u*d,ny(r)+Y[0]*v+Y[1]*v*u+Y[2]*v*v]};
 const k0=(P.at(-1).x-P[0].x)/(P.at(-1).y-P[0].y||1);let at=pos([(top.y-hy(1))*k0,k0,0],[line,0,0]);
 /* 비스듬한 사진은 오른쪽으로 갈수록 어긋나므로 왼쪽부터 조금씩 넓혀 맞춘다 */
 for(const lim of[6,11,16,21,26,N,N,N]){const S=[],far=lim>20;for(let r=0;r<R.length;r++)for(let d=1;d<=lim;d++){const[x,y]=at(r,d);let m=null,q=1;for(const b of B){if(b.w>cw*1.1||b.h>pitch*1.3)continue;const e=Math.hypot((b.x-x)/cw,(b.y-y)/pitch);if(e<.42&&e<q){q=e;m=b}}if(m)S.push([r,d,m.x,m.y])}
  if(S.length<20)continue;const U=S.map(s=>ny(s[0])-top.y),V=S.map(s=>hx(s[1])-nx);
  at=pos(fit(S.map((s,i)=>[1,U[i],U[i]*s[1]]),S.map(s=>s[2]-hx(s[1]))),fit(S.map((s,i)=>[V[i],V[i]*U[i],far?V[i]*V[i]:0]),S.map(s=>s[3]-ny(s[0]))))}
 const tilt=Math.atan2(at(0,N)[1]-at(0,1)[1],at(0,N)[0]-at(0,1)[0]),cell=(r,d,a=.8,b=.8)=>{const[x,y]=at(r,d);return[x,y,cw*a,pitch*b,tilt]};
 const K='ABDJGUKP/iIl|10OoQ8',list=R.flatMap((_,r)=>Array.from({length:N},(_,d)=>cell(r,d+1)));
 /* 칸에는 숫자가 없으므로 0·O는 D, 8은 B로 본다 */
 const pickCode=v=>{const g0=k=>v[K.indexOf(k)],g=k=>k==='D'?Math.max(g0('D'),.9*Math.max(...[...'0OoQ'].map(g0))):k==='B'?Math.max(g0('B'),.9*g0('8')):g0(k),sl=Math.max(...[...'/iIl|1'].map(g)),c=[...'ABDJGUKP'].map(k=>[k,g(k)]).concat([['/',sl]]).sort((a,b)=>b[1]-a[1]);
  if(g('A')>.3&&g('J')>.06)return['AJ',g('J')>.3?1-Math.max(g('B'),g('D')):.5];return[c[0][1]<.05?'-':c[0][0],c[0][1]-c[1][1]]};
 const raw=await ask({list,keys:K},[],v=>step(.5+v*.3));
 /* 흐리게 읽힌 칸만 바탕색을 지우고 자르는 크기를 바꿔 다시 읽는다. 서로 다르게 읽히면 자신 없는 칸으로 남는다 */
 for(const[i,[a,b,flat]]of[[.72,.76,true],[.6,.68,true],[.95,.9,false]].entries()){const ids=raw.flatMap((v,j)=>pickCode(v)[1]<.9?[j]:[]);if(!ids.length)break;
  const v=await ask({list:ids.map(j=>cell(j/N|0,j%N+1,a,b)),keys:K,flat});ids.forEach((j,k)=>raw[j]=raw[j].map((p,q)=>Math.max(p,v[k][q])));step(.84+i*.04)}
 const got=R.map((_,r)=>raw.slice(r*N,(r+1)*N).map(pickCode));
 /* 차량: 차량 칸의 가로줄로 묶음을 나눈다. 묶음마다 차량 글자가 하나씩이어야 믿는다.
    줄로 안 되면 합친 칸의 글자는 그 묶음의 가운데에 있다. 묶음 가운데가 글자 자리와 가장 잘 맞게 나눈다 */
 let CB=B.filter(b=>b.t&&b.x<nx-b.h&&b.y>top.y-pitch*.6&&b.y<R.at(-1).y+pitch*.6&&HO(b.t));if(CB.some(b=>/호/.test(b.t)))CB=CB.filter(b=>/호/.test(b.t)||!/호$/.test(HO(b.t)));/* 엑셀 왼쪽 줄 번호는 뺀다 */
 const cars=CB.map(b=>({y:b.y-line*(b.x-nx),c:HO(b.t)})).sort((a,b)=>a.y-b.y);
 const lines=()=>{if(!CB.length)return null;const cx=med(CB.map(b=>b.x)),w=med(CB.map(b=>b.w)),x0=Math.max(0,Math.round(cx-w)),x1=Math.min(W,Math.round(cx+w)),y0=Math.max(0,Math.floor(ny(0)-pitch)),h=Math.min(H-y0,Math.ceil(ny(R.length-1)-ny(0)+pitch*2));
  const c=new OffscreenCanvas(x1-x0,h),g=c.getContext('2d');g.drawImage(keep,-x0,-y0);const p=g.getImageData(0,0,x1-x0,h).data,lum=(x,y)=>{const i=((y|0)*(x1-x0)+x)*4;return y<0||y>=h?255:(p[i]+p[i+1]+p[i+2])/3};
  const v=R.slice(1).map((_,i)=>{const mid=(ny(i)+ny(i+1))/2-y0;let best=0;for(let q=-pitch*.35;q<=pitch*.35;q++){let s=0,k=0;for(let x=0;x<x1-x0;x++){const a=x+x0-cx;if(Math.abs(a)<w*.6)continue;s+=255-lum(x,mid+q+line*(x+x0-nx));k++}best=Math.max(best,s/k)}return best});
  const lo=med(v),hi=Math.max(...v);if(hi-lo<40)return null;const cut=v.map(x=>x>(lo+hi)/2),out=[];let s=0;for(let i=1;i<=R.length;i++)if(i===R.length||cut[i-1]){const q=cars.filter(c=>c.y>ny(s)-pitch*.5&&c.y<ny(i-1)+pitch*.5);if(q.some(c=>c.c!==q[0].c))return null;out.push([s,i,q[0]?.c||'']);s=i}return out};
 const n=R.length,m=cars.length,cost=Array.from({length:m+1},()=>Array(n+1).fill(Infinity)),from=cost.map(r=>r.map(()=>0));cost[0][0]=0;
 for(let j=1;j<=m;j++)for(let e=1;e<=n;e++)for(let s=0;s<e;s++){const c=cost[j-1][s]+Math.abs((ny(s)+ny(e-1))/2-cars[j-1].y)/pitch;if(c<cost[j][e]){cost[j][e]=c;from[j][e]=s}}
 const car=Array(n).fill(''),G=lines();if(G)G.forEach(([s,e,c])=>{for(let i=s;i<e;i++)car[i]=c});else if(m&&cost[m][n]<m*.3){let e=n;for(let j=m;j;j--){const s=from[j][e];for(let i=s;i<e;i++)car[i]=cars[j-1].c;e=s}}else for(const c of cars){const i=R.reduce((p,_,k)=>Math.abs(ny(k)-c.y)<Math.abs(ny(p)-c.y)?k:p,0);car[i]=c.c}
 /* 검산: 오른쪽 근무시간(A 10, B·AJ 11, G·U 8)과 아래쪽 날짜별 주간·야간 인원이 표에 있으면 읽은 결과와 맞춰 본다 */
 const HR={A:10,B:11,AJ:11,G:8,U:8};await text(b=>b.x>at(0,N)[0]+cw*.6&&b.y>top.y-pitch&&b.y<R.at(-1).y+line*(b.x-nx)+pitch);
 const HR0=c=>HR[c]||0,hours=[],pass={row:R.map((_,r)=>{const y=at(r,N)[1],q=B.filter(b=>b.t&&/^\d{2,3}$/.test(b.t)&&b.x>at(r,N)[0]+cw*.6&&Math.abs(b.y-y-line*(b.x-at(r,N)[0]))<pitch*.4&&+b.t>=60).sort((a,b)=>b.x-a.x)[0];hours[r]=q?+q.t-got[r].reduce((s,c)=>s+HR0(c[0]),0):null;return q?hours[r]===0:null}),col:Array(N).fill(null)};
 const sum=[['주',"A"],['야',"B"]].map(([k,c])=>{const b=B.filter(b=>b.t&&b.t.replace(/\s/g,'').startsWith(k)&&!/미운영/.test(b.t)&&b.x<=nx+cw&&b.y>R.at(-1).y+pitch*.5&&b.y<R.at(-1).y+pitch*4).sort((a,b)=>a.y-b.y)[0];return b&&[c,b.y-line*(b.x-nx)]});
 if(sum.every(Boolean)){const DG='0123456789',L2=sum.flatMap(([,y])=>Array.from({length:N},(_,d)=>{const[x0,y0]=at(n-1,d+1);return[x0+(y-ny(n-1))*k0,y0+y-ny(n-1),cw*.8,pitch*.9,tilt]})),v=await ask({list:L2,keys:DG});
  const num=q=>{const i=q.indexOf(Math.max(...q));return q[i]>.5?i:null};
  for(let d=0;d<N;d++){const w=sum.map(([c],i)=>{const t=num(v[i*N+d]);return t===null?null:t===R.filter((_,r)=>!/^CS|OJT/.test(car[r])&&got[r][d][0]===c).length});pass.col[d]=w.includes(false)?false:w.includes(null)?null:true}}
 /* 절반 넘게 안 맞으면 합계를 내는 방식이 다른 표이므로 검산에 쓰지 않는다 */
 for(const k of['row','col']){const a=pass[k].filter(x=>x!==null);if(a.filter(x=>x===false).length>a.length/2)pass[k]=pass[k].map(()=>null)}
 /* 확인할 칸: 글자가 흐린 칸, 사람 합계와 날짜 합계가 둘 다 안 맞는 칸, 한쪽만 있을 때는 그중 자신 없는 칸 */
 const doubt=got.map((L,r)=>L.flatMap(([c,s],d)=>{const a=pass.row[r],b=pass.col[d];return c==='-'||(a&&b!==false||b&&a!==false?s<.15:s<.8)||(a===false&&b===false)||((a===false||b===false)&&s<.85)?[d]:[]}));
 /* 근무시간이 한 칸 차이로 어긋나면 그 차이를 메우는 칸을 짚는다(예: A로 읽었지만 AJ) */
 pass.row.forEach((x,r)=>{if(x!==false)return;const q=got[r].map(([c],d)=>{const v=raw[r*N+d];return[d,...[...'ABDJG'].map(k=>{const t=k==='J'?'AJ':k;return t!==c&&HR0(t)-HR0(c)===hours[r]?[v[K.indexOf(k)],t]:[0,'']}).sort((a,b)=>b[0]-a[0])[0]]}).sort((a,b)=>b[1]-a[1])[0];if(q[1]<=.01)return;if(!doubt[r].includes(q[0]))doubt[r].push(q[0]);if(q[1]>.02&&q[2])got[r][q[0]][0]=q[2]});
 step(1);
 const view=(r,d)=>{const c=document.createElement('canvas'),z=2;c.width=300*z;c.height=66*z;const g=c.getContext('2d'),[x,y]=d<0?[R[r].x,R[r].y]:at(r,d+1),k=66/(pitch*2.4);g.scale(z,z);g.fillStyle='#fff';g.fillRect(0,0,300,66);g.imageSmoothingQuality='high';g.translate(150,33);g.scale(k,k);g.rotate(-tilt);g.drawImage(keep,-x,-y);g.strokeStyle='#d92d20';g.lineWidth=2/k;if(d>=0)g.strokeRect(-cw/2,-pitch/2,cw,pitch);return c};
 return{raw,ym,rows:R.map((b,r)=>[car[r],b.n?snap(b.n,names):'',got[r].map(c=>c[0])]),doubt:doubt.map((L,r)=>!car[r]||!R[r].n||R[r].s<.9?[-1,...L]:L),pass,warn,view}}

async function file(f,o={}){let bmp=await createImageBitmap(f,{imageOrientation:'from-image'});const k=3600/Math.max(bmp.width,bmp.height);
 if(k<1){const s=await createImageBitmap(bmp,{resizeWidth:Math.round(bmp.width*k),resizeHeight:Math.round(bmp.height*k),resizeQuality:'high'});bmp.close();bmp=s}
 try{return await read(bmp,o)}finally{stop(Error('done'))}}
return{file}})();
