/* 카톡방에 올라가는 조·석회 보고 이미지. 목표는 '글보다 보기 편하다'(사용자 지시): 확대하지 않아도 결과와 이름이 읽히게 짧고 크게 그린다.
   조회는 해 뜨는 아침, 석회는 달 뜬 밤의 도봉산 풍경이고 그날 비·눈이 풍경에도 나온다. 점검은 모두 정상이면 한 줄, 빨강은 이상이 있을 때만.
   d = {branch, title:'석회 보고', night, date:'12월 24일', dow:'목요일', wx, temp, area, safe:[[이름,일수]], state:'ok'|'bad'|'wait', big, small,
        cars:[{no,name,tag,done}], checks:[{t,ok:true|false|null,memo}], risk:{t,why}, info:[[이름,값]], news:[], notices:[]} */
const MeetBoard=(()=>{
'use strict';
const W=1080,M=36,X=M+40,XR=W-M-40,HERO=580,F="Pret,system-ui,'Noto Sans KR',sans-serif",INK='#0f1827',SUB='#56617a',MUTE='#8791a6',WARN='#a04f12',RED='#d92d20',BLUE='#0033a0',LINE='#dbe2ef',CARD='#fbfcff';
const fonts=()=>Promise.race([Promise.all([S1LOGO.decode(),...[500,700,800].map(w=>document.fonts.load(`${w} 40px Pret`,'가1'))]),new Promise(r=>setTimeout(r,4000))]).catch(()=>{});
const kind=t=>({wet:/비|뇌우|소나기/.test(t),snow:/눈/.test(t),fog:/안개/.test(t),cloud:/흐림|구름/.test(t)});
function draw(d){const c=document.createElement('canvas');c.width=W;c.height=10;const h=paint(c.getContext('2d'),d,10);c.height=h;paint(c.getContext('2d'),d,h);return c}
function paint(g,d,H){
 const font=(z,w)=>{g.font=`${w} ${z}px ${F}`;g.letterSpacing=(w>=700&&z>=40?-z*.03:-z*.01).toFixed(1)+'px'};
 const box=(x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const line=(x,y,w,h,r,c,lw=2)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.roundRect(x+lw/2,y+lw/2,w-lw,h-lw,r-1);g.stroke()};
 const grad=(x0,y0,x1,y1,S)=>{const q=g.createLinearGradient(x0,y0,x1,y1);S.forEach(([o,c])=>q.addColorStop(o,c));return q};
 const glow=(x,y,r,S)=>{const q=g.createRadialGradient(x,y,0,x,y,r);S.forEach(([o,c])=>q.addColorStop(o,c));g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
 const card=(y,h)=>{g.save();g.shadowColor='#0033a026';g.shadowBlur=36;g.shadowOffsetY=12;box(M,y,W-2*M,h,32,CARD);g.restore();line(M,y,W-2*M,h,32,LINE)};
 const put=(t,x,y,z,w,f,al='left')=>{font(z,w);g.fillStyle=f;g.textAlign=al;g.fillText(t,x,y);return g.measureText(t).width};
 const wide=(t,z,w)=>{font(z,w);return g.measureText(t).width};
 const wrap=(t,z,w,max)=>{font(z,w);const L=[];let s='';for(const word of t.split(/\s+/)){const n=s?s+' '+word:word;if(g.measureText(n).width<=max){s=n;continue}if(s)L.push(s);s='';for(const ch of word){if(g.measureText(s+ch).width>max){L.push(s);s=''}s+=ch}}L.push(s);return L};
 const tick=(cx,cy,r,c)=>{g.strokeStyle=c;g.lineWidth=r*.22;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(cx-r*.42,cy+r*.03);g.lineTo(cx-r*.11,cy+r*.33);g.lineTo(cx+r*.44,cy-r*.3);g.stroke()};
 const bang=(cx,cy,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(cx-r*.12,cy-r*.52,r*.24,r*.62,r*.1);g.fill();g.beginPath();g.arc(cx,cy+r*.4,r*.15,0,7);g.fill()};
 const badge=(cx,cy,r,a,b,mark,sign=tick)=>{g.fillStyle=grad(cx-r,cy-r,cx+r,cy+r,[[0,a],[1,b]]);g.beginPath();for(let k=0;k<=96;k++){const t=k/96*2*Math.PI,R=r+r*.07*Math.cos(t*12);g.lineTo(cx+R*Math.cos(t),cy+R*Math.sin(t))}g.fill();sign(cx,cy,r,mark)};
 /* 매번 같은 자리에 찍히는 난수 (다시 그려도 별과 눈이 움직이지 않게) */
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const k=kind(d.wx||''),N=d.night;

 g.textBaseline='alphabetic';g.fillStyle='#e9eef8';g.fillRect(0,0,W,H);

 /* ===== 풍경: 하늘, 해·달, 도봉산, 날씨 ===== */
 g.save();g.beginPath();g.rect(0,0,W,HERO);g.clip();
 const dim=k.wet||k.snow||k.fog||/흐림/.test(d.wx||'');
 g.fillStyle=N?grad(0,0,0,HERO,[[0,'#020c2e'],[.45,'#06205f'],[.8,'#0d3fae'],[1,'#1a55cf']]):dim?grad(0,0,0,HERO,[[0,'#1f4c9c'],[.5,'#5b84c4'],[.8,'#b4c8e6'],[1,'#d5dff0']]):grad(0,0,0,HERO,[[0,'#0a3fb4'],[.42,'#3b7de8'],[.68,'#9cc4f8'],[.84,'#ffd9a6'],[1,'#ffb978']]);g.fillRect(0,0,W,HERO);
 if(N){
  for(let i=0;i<(dim?26:90);i++){const x=rnd()*W,y=rnd()*400,r=.8+rnd()*1.9;g.fillStyle=`rgba(255,255,255,${(.3+rnd()*.6).toFixed(2)})`;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  glow(890,214,220,[[0,'#8fb4ff66'],[.4,'#6f9bff26'],[1,'#6f9bff00']]);
  if(!dim){/* 초승달: 바깥 원의 오른쪽 위를 안쪽 원으로 파낸 모양 */
   const mx=890,my=214,R=52,ox=24,oy=-16,q=44,D=Math.hypot(ox,oy),a=Math.atan2(oy,ox),A=Math.acos((D*D+R*R-q*q)/(2*D*R)),B=Math.acos((D*D+q*q-R*R)/(2*D*q));
   g.fillStyle='#fff3cf';g.beginPath();g.arc(mx,my,R,a+A,a-A+2*Math.PI);g.arc(mx+ox,my+oy,q,a+Math.PI+B,a+Math.PI-B,true);g.fill()}
 }else if(!dim){glow(850,360,400,[[0,'#fff6d8'],[.16,'#ffe7a8cc'],[.5,'#ffd48a40'],[1,'#ffd48a00']]);g.fillStyle='#fffaf0';g.beginPath();g.arc(850,350,62,0,7);g.fill()}
 if(k.cloud||k.wet||k.snow){const cl=(x,y,s,c)=>{g.fillStyle=c;g.beginPath();for(const [a,b,r] of [[-70,10,44],[-20,-18,60],[45,-4,50],[95,16,34]])g.moveTo(x+a*s+r*s,y+b*s),g.arc(x+a*s,y+b*s,r*s,0,2*Math.PI);g.roundRect(x-114*s,y+6*s,243*s,48*s,24*s);g.fill()},c=N?'#9db7ee38':'#ffffff8c';cl(735,188,.72,c);cl(985,262,.9,c)}
 const ridge=(P,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,HERO);P.forEach(([x,y])=>g.lineTo(x,y-80));g.lineTo(W,HERO);g.fill()};
 ridge([[0,452],[90,430],[190,446],[300,402],[380,424],[470,372],[520,392],[585,330],[615,346],[650,300],[682,318],[706,284],[738,330],[775,316],[830,376],[900,360],[980,410],[W,392]],N?'#0a2a78':dim?'#5f82bb':'#2f6fd8');
 ridge([[0,506],[120,470],[230,492],[360,448],[480,480],[610,428],[720,470],[850,440],[960,478],[W,450]],grad(0,350,0,HERO,N?[[0,'#061b55'],[1,'#03123c']]:[[0,'#0a45b8'],[1,'#002c8c']]));
 if(N){for(let i=0;i<70;i++){const x=rnd()*W,y=HERO-46+rnd()*46;g.fillStyle=rnd()>.4?'#ffd77a99':'#9fc0ff80';g.fillRect(x,y,3+rnd()*3,3+rnd()*4)}}
 const soft=x=>x<620?.3:1; /* 글자가 있는 왼쪽은 비·눈을 옅게 */
 if(k.wet){g.strokeStyle='#ffffff59';g.lineWidth=3;g.lineCap='round';for(let i=0;i<90;i++){const x=rnd()*W,y=rnd()*HERO,l=18+rnd()*20;g.globalAlpha=soft(x);g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.3,y+l);g.stroke()}g.globalAlpha=1}
 if(k.snow)for(let i=0;i<120;i++){g.fillStyle=`rgba(255,255,255,${(.45+rnd()*.5).toFixed(2)})`;const x=rnd()*W;g.globalAlpha=soft(x);g.beginPath();g.arc(x,rnd()*HERO,2+rnd()*5,0,7);g.fill();g.globalAlpha=1}
 if(k.fog)for(const y of[250,330,410]){g.fillStyle=grad(0,y-50,0,y+50,[[0,'#ffffff00'],[.5,'#ffffff59'],[1,'#ffffff00']]);g.fillRect(0,y-50,W,100)}
 /* 글자가 놓이는 왼쪽을 살짝 눌러 읽기 쉽게 */
 g.fillStyle=grad(0,0,760,0,N?[[0,'#020c2e80'],[1,'#020c2e00']]:[[0,'#0033a08c'],[1,'#0033a000']]);g.fillRect(0,0,W,HERO);
 g.restore();

 g.save();g.beginPath();g.roundRect(X,48,136,89,10);g.clip();g.drawImage(S1LOGO,X,48,136,89);g.restore();
 put(d.title,X+158,92,46,800,'#fff');put(d.branch,X+158,132,30,500,'#e3ecff');
 const pill=(t,xr,y)=>{const w=wide(t,38,700)+52;box(xr-w,y,w,68,34,N?'#ffffff24':'#ffffffe6');put(t,xr-w/2,y+47,38,700,N?'#fff':BLUE,'center')};
 if(d.wx)pill(`${d.area} ${d.wx}${d.temp==null?'':` ${d.temp}℃`}`,XR,58);
 const dw=put(d.date,X-3,262,92,800,'#fff');put(d.dow,X+16+dw,262,44,700,'#e3ecff');
 /* 무사고 일수: 일일업무보고와 같은 은은한 그라데이션 태그 */
 {let px=X;for(const [n,v] of d.safe||[]){const t=v.toLocaleString('en-US')+'일',a=wide(n,30,500),b=wide(t,38,800),w=a+b+64;box(px,288,w,60,30,grad(px,288,px+w,348,[[0,'#fff'],[.45,'#eef3fe'],[1,'#c3d5f9']]));put(n,px+26,329,30,500,SUB);put(t,px+a+38,332,38,800,BLUE);px+=w+14}}
 const hot=d.state==='bad';
 if(d.state==='wait'){g.strokeStyle='#ffffffb3';g.lineWidth=6;g.setLineDash([14,12]);g.beginPath();g.arc(X+52,442,46,0,7);g.stroke();g.setLineDash([])}
 else badge(X+52,442,52,hot?'#ff6b5e':'#46cf8b',hot?'#c2261b':'#138a4d','#fff',hot?bang:tick);
 put(d.big,X+130,442,68,800,'#fff');put(d.small,X+132,494,38,700,hot?'#ffd9d5':N?'#ffe28a':'#fff0c2');

 let y=HERO-48;
 /* 근무자 */
 {const rh=104,cw=(XR-X-44)/2,n=Math.ceil(d.cars.length/2),h=28+n*rh;card(y,h);g.fillStyle=LINE;g.fillRect(W/2-1,y+32,2,h-64);
  d.cars.forEach((c,i)=>{const x=X+(i%2)*(cw+44),yy=y+14+(i>>1)*rh;if(i>1){g.fillStyle=LINE;g.fillRect(x,yy-1,cw,2)}
   box(x,yy+24,116,56,28,grad(x,yy,x+116,yy+80,[[0,BLUE],[1,'#2a62d9']]));put(c.no,x+58,yy+66,38,800,'#fff','center');
   const nw=put(c.name||'미정',x+134,yy+70,54,800,c.name?INK:MUTE);if(c.tag){const tx=x+144+nw,w=wide(c.tag,26,700)+26;box(tx,yy+31,w,42,21,'#faf0e6');line(tx,yy+31,w,42,21,'#ecd3ba');put(c.tag,tx+w/2,yy+61,26,700,WARN,'center')}
   if(c.done)badge(x+cw-24,yy+52,23,'#34b978','#147a47','#fff');else{g.strokeStyle='#c3ccdd';g.lineWidth=4;g.beginPath();g.arc(x+cw-24,yy+52,20,0,7);g.stroke()}});y+=h+20}

 /* 이상 내용: 있을 때만 */
 {const bad=d.checks.filter(c=>c.ok===false);if(bad.length){const L=bad.flatMap(c=>wrap(`${c.t}${c.memo?' : '+c.memo:''}`,42,700,XR-X-70)),h=40+L.length*58;box(M,y,W-2*M,h,32,'#fff1ef');line(M,y,W-2*M,h,32,RED,4);badge(X+24,y+h/2,26,'#ff6b5e','#c2261b','#fff',bang);L.forEach((t,i)=>put(t,X+70,y+60+i*58,42,700,INK));y+=h+20}}

 /* 오늘의 위험예지 */
 if(d.risk.t){const L=wrap(d.risk.t,46,800,XR-X),h=100+L.length*58;box(M,y,W-2*M,h,32,grad(M,y,W-M,y+h,[[0,'#00287f'],[.55,BLUE],[1,'#2f6be6']]));
  put('오늘의 위험예지',X,y+54,32,700,'#ffe04a');if(d.risk.why)put(d.risk.why,XR,y+54,30,500,'#d5e2ff','right');L.forEach((t,i)=>put(t,X,y+114+i*58,46,800,'#fff'));y+=h+20}

 /* 점검, 주관, 공지 */
 {const kw=Math.max(...d.info.map(i=>wide(i[0],34,500)))+30,R=d.info.map(i=>[i[0],wrap(i[1],38,700,XR-X-kw)]);
  const good=d.checks.filter(c=>c.ok).length,all=good===d.checks.length,ck=d.checks.filter(c=>c.ok!==false).map(c=>c.t).join(' · '),CL=wrap(ck,28,500,XR-X-58);
  const NW=d.news.flatMap(t=>wrap(t,38,700,XR-X-104).map((s,i)=>[s,!i])),OL=d.notices.flatMap(t=>wrap(t,34,500,XR-X-28).map((s,i)=>[s,!i])),nh=NW.length*56+OL.length*48,h=88+CL.length*42+20+R.reduce((a,r)=>a+r[1].length*48+8,0)+(nh?nh+22:0)+8;
  card(y,h);let yy=y+58;
  if(good)badge(X+20,yy-12,20,'#34b978','#147a47','#fff');put(good?`점검 ${good}개 ${all?'모두 정상':'정상'}`:'점검 확인 전',X+(good?58:0),yy,38,700,good?'#147a47':MUTE);yy+=46;
  for(const t of CL){put(t,X+(good?58:0),yy,28,500,SUB);yy+=42}yy+=24;
  for(const [n,L] of R){put(n,X,yy,34,500,SUB);for(const t of L){put(t,X+kw,yy,38,700,INK);yy+=48}yy+=8}
  if(nh){g.fillStyle=LINE;g.fillRect(X,yy-30,XR-X,2);yy+=30;
   for(const [t,f] of NW){if(f){box(X,yy-33,86,44,12,RED);put('NEW',X+43,yy-1,28,800,'#fff','center')}put(t,X+104,yy,38,700,INK);yy+=56}
   for(const [t,f] of OL){if(f)box(X+2,yy-16,9,9,5,BLUE);put(t,X+28,yy,34,500,INK);yy+=48}}
  y+=h+20}
 return Math.ceil(y+12)}
return{draw,fonts,kind}})();
