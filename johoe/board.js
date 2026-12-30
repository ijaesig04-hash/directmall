/* 카톡방에 올라가는 조·석회 보고 이미지. 사용자가 고른 최종안(2026-12-25): 일일 업무보고와 같은 밝고 심플한 카드 양식에 무사고 일수, 오늘의 위험예지, 다음 근무, NEW 공지만 더한다.
   풍경 그림과 큰 글자는 쓰지 않는다(사용자 지시). 빨강은 이상과 NEW에만.
   d = {title, branch, date:'12월 24일', dow:'목요일', area, wx, temp, safe:[[이름,일수]], state:'ok'|'bad'|'wait', shift:'야간', head:'야간 서비스 4대',
        cars:[{no,name,tag,done}], checks:[{t,ok:true|false|null,memo}], risk:{t,why,tag:'안전사고 예방',ex:[{tag:'사고 사례',t}]}, info:[[이름,값]], news:[], notices:[]} */
const MeetBoard=(()=>{
'use strict';
const M=36,X=M+44,F="Pret,system-ui,'Noto Sans KR',sans-serif",INK='#0f1827',SUB='#56617a',MUTE='#8791a6',OK='#1a7348',WARN='#a04f12',RED='#d92d20',BLUE='#0033a0',LINE='#dbe2ef',CARD='#fbfcff',BG='#ebeff8';
const fonts=()=>Promise.race([Promise.all([S1LOGO.decode(),...[500,700,800].map(w=>document.fonts.load(`${w} 40px Pret`,'가1'))]),new Promise(r=>setTimeout(r,4000))]).catch(()=>{});
const kind=t=>({wet:/비|뇌우|소나기/.test(t),snow:/눈/.test(t),fog:/안개/.test(t)});
/* 예방 카드(cards.js)와 가로세로가 늘 똑같다(사용자 지시 2026-12-31): 1080 x 1836, z = 그리는 배율, 보낼 때는 1.5배.
   내용이 길면 글자를 찌그러뜨리지 않고 배치할 폭(W)을 넓혀 전체를 고르게 줄이고, 짧으면 카드 사이 간격(gap)을 늘린다 */
const OW=1080,OH=1836;let W=OW,XR=W-M-44,gap=24;
function draw(d,z=1){const c=document.createElement('canvas'),g=c.getContext('2d');c.width=OW;c.height=10;gap=24;let h;
 for(W=OW;;W+=6){XR=W-M-44;h=paint(g,d,10);if(h<=W*OH/OW||W>2400)break}
 const H=W*OH/OW;gap=34;const n=(paint(g,d,10)-h)/10;gap=24+Math.max(0,H-h)/n;
 c.width=OW*z;c.height=OH*z;g.scale(OW*z/W,OW*z/W);paint(g,d,H);return c}
function paint(g,d,H){
 const font=(z,w)=>{g.font=`${w} ${z}px ${F}`;g.letterSpacing=(w>=700&&z>=40?-z*.03:-z*.01).toFixed(1)+'px'};
 const box=(x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const line=(x,y,w,h,r,c)=>{g.strokeStyle=c;g.lineWidth=2;g.beginPath();g.roundRect(x+1,y+1,w-2,h-2,r-1);g.stroke()};
 const card=(y,h,f=CARD)=>{g.save();g.shadowColor='#0033a01f';g.shadowBlur=36;g.shadowOffsetY=12;box(M,y,W-2*M,h,30,f);g.restore();line(M,y,W-2*M,h,30,LINE)};
 const put=(t,x,y,z,w,f,al='left')=>{font(z,w);g.fillStyle=f;g.textAlign=al;g.fillText(t,x,y);return g.measureText(t).width};
 const wide=(t,z,w)=>{font(z,w);return g.measureText(t).width};
 const wrap=(t,z,w,max)=>{font(z,w);const L=[];let s='';for(const word of t.split(/\s+/)){const n=s?s+' '+word:word;if(g.measureText(n).width<=max){s=n;continue}if(s)L.push(s);s='';for(const ch of word){if(g.measureText(s+ch).width>max){L.push(s);s=''}s+=ch}}L.push(s);return L};
 const head=(t,y)=>{box(X,y-27,5,34,2,BLUE);put(t,X+20,y,32,700,BLUE)};
 const tick=(cx,cy,r,c='#fff',lw=r*.22)=>{g.strokeStyle=c;g.lineWidth=lw;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(cx-r*.42,cy+r*.03);g.lineTo(cx-r*.11,cy+r*.33);g.lineTo(cx+r*.44,cy-r*.3);g.stroke()};
 /* 톱니 모양 확인 배지 (일일 업무보고의 '아주 좋아요' 배지와 같은 모양) */
 const badge=(cx,cy,r,a,b,mark)=>{const q=g.createLinearGradient(cx-r,cy-r,cx+r,cy+r);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.beginPath();for(let k=0;k<=96;k++){const t=k/96*2*Math.PI,R=r+r*.07*Math.cos(t*12);g.lineTo(cx+R*Math.cos(t),cy+R*Math.sin(t))}g.fill();tick(cx,cy,r,mark)};
 const sky=(cx,cy,t)=>{const wet=/비|뇌우|소나기/.test(t),snow=/눈/.test(t),fog=/안개/.test(t),cloud=wet||snow||fog||/흐림|구름/.test(t);
  if(!cloud||/구름/.test(t)){const sx=cloud?cx+9:cx,sy=cloud?cy-8:cy,r=cloud?9:12;g.fillStyle=g.strokeStyle='#f5a524';g.beginPath();g.arc(sx,sy,r,0,7);g.fill();g.lineWidth=3.5;g.lineCap='round';for(let k=0;k<8;k++){const a=k*Math.PI/4;g.beginPath();g.moveTo(sx+(r+5)*Math.cos(a),sy+(r+5)*Math.sin(a));g.lineTo(sx+(r+9)*Math.cos(a),sy+(r+9)*Math.sin(a));g.stroke()}}
  if(cloud){const y=wet||snow||fog?cy-5:cy+3;g.fillStyle='#7f93bd';g.beginPath();g.arc(cx-9,y+3,8,0,7);g.arc(cx+1,y-4,11,0,7);g.arc(cx+11,y+3,8,0,7);g.fill();g.fillRect(cx-9,y+2,20,9);
   g.strokeStyle=g.fillStyle='#3f74d8';g.lineWidth=3.5;g.lineCap='round';for(const k of[-9,1,11]){g.beginPath();if(snow){g.arc(cx+k,cy+17,3,0,7);g.fill()}else if(wet){g.moveTo(cx+k+2,cy+12);g.lineTo(cx+k-2,cy+20);g.stroke()}}
   if(fog){g.strokeStyle='#7f93bd';g.beginPath();g.moveTo(cx-15,cy+15);g.lineTo(cx+17,cy+15);g.stroke()}}};
 g.textBaseline='alphabetic';g.fillStyle=BG;g.fillRect(0,0,W,H);

 /* 제목 카드 */
 const hg=g.createRadialGradient(W-M,36,10,W-M,36,760);hg.addColorStop(0,'#d6e2f8');hg.addColorStop(1,CARD);card(36,d.safe.length?356:280,hg);
 g.save();g.beginPath();g.roundRect(X,74,136,89,10);g.clip();g.drawImage(S1LOGO,X,74,136,89);g.restore();
 put(d.title,X+158,113,38,800,INK);put(d.branch,X+158,152,28,500,SUB);
 const dw=put(d.date,X-2,250,70,800,INK);put(d.dow,X+14+dw,250,34,500,SUB);
 if(d.wx){const t=d.wx+(d.temp==null?'':` ${d.temp}℃`),a=put(t,XR,130,34,700,INK,'right'),w=put(d.area,XR-a-12,130,30,500,SUB,'right');sky(XR-a-w-54,119,d.wx)}
 let px=X;for(const [n,v] of d.safe){const t=v.toLocaleString('en-US')+'일',a=wide(n,28,500),w=wide(t,34,800),pw=a+w+66,q=g.createLinearGradient(px,290,px+pw,354);q.addColorStop(0,'#fff');q.addColorStop(.45,'#eef3fe');q.addColorStop(1,'#c3d5f9');
  box(px,290,pw,64,32,q);line(px,290,pw,64,32,'#c6d4f0');put(n,px+28,332,28,500,SUB);put(t,px+a+38,334,34,800,BLUE);px+=pw+14}
 let y=(d.safe.length?392:316)+gap;

 /* 결론 한 줄 */
 if(d.state==='bad'){const bad=d.checks.filter(c=>c.ok===false),L=bad.map(c=>wrap(`${c.t}${c.memo?' : '+c.memo:''}`,36,700,XR-X)),h=112+L.reduce((a,l)=>a+l.length*52+8,0);
  box(M,y,W-2*M,h,30,'#fff1ef');g.strokeStyle=RED;g.lineWidth=4;g.beginPath();g.roundRect(M+2,y+2,W-2*M-4,h-4,28);g.stroke();put(`이상 ${bad.length}건`,X,y+68,38,800,RED);put(d.head+', 확인 필요',XR,y+68,30,500,SUB,'right');
  let yy=y+130;for(const l of L){for(const t of l){put(t,X,yy,36,700,INK);yy+=52}yy+=8}y+=h+gap}
 else{const ok=d.state==='ok',q=g.createLinearGradient(M,y,W-M,y);q.addColorStop(0,BLUE);q.addColorStop(1,'#1a4fc0');box(M,y,W-2*M,132,30,q);
  put(d.head,X,y+53,28,700,'#ffe04a');put(ok?'교대 완료, 전원 이상 없음':'확인 후 보내면 결과가 표시됩니다',X,y+101,40,700,'#fff');if(ok)badge(XR-36,y+66,36,'#fff','#e3ecff',BLUE);y+=132+gap}

 /* 근무자: 폰에서 한눈에 들어오도록 두 줄로 */
 {const rh=80,cw=(XR-X-48)/2,n=Math.ceil(d.cars.length/2),h=100+n*rh;card(y,h);head('근무자',y+62);put(`${d.cars.filter(c=>c.done).length} / ${d.cars.length}명 완료`,XR,y+62,28,500,SUB,'right');
  g.fillStyle=LINE;g.fillRect(W/2-1,y+100,2,n*rh-24);
  d.cars.forEach((c,i)=>{const x=X+(i%2)*(cw+48),yy=y+88+(i>>1)*rh,xr=x+cw;if(i>1){g.fillStyle=LINE;g.fillRect(x,yy-2,cw,2)}
   box(x,yy+15,108,48,24,'#e4ebfa');put(c.no+'호',x+54,yy+49,30,700,BLUE,'center');
   const nw=put(c.name||'미정',x+126,yy+52,38,700,c.name?INK:MUTE);if(c.tag){const w=wide(c.tag,24,700)+24,tx=x+138+nw;box(tx,yy+20,w,38,19,'#faf0e6');line(tx,yy+20,w,38,19,'#ecd3ba');put(c.tag,tx+w/2,yy+47,24,700,WARN,'center')}
   if(c.done)badge(xr-20,yy+39,19,'#34b978','#147a47','#fff');else{g.strokeStyle='#c3ccdd';g.lineWidth=4;g.beginPath();g.arc(xr-20,yy+39,17,0,7);g.stroke()}});y+=h+gap}

 /* 오늘의 위험예지: 주차별 예방 문구(사용자 지시 2026-12-30) */
 if(d.risk.t){const L=wrap(d.risk.t,38,700,XR-X),cw=c=>wide(c.tag,24,700)+32,kx=Math.max(0,...d.risk.ex.map(cw))+16,E=d.risk.ex.flatMap(c=>wrap(c.t,32,500,XR-X-kx).map((t,i)=>[i?'':c.tag,t])),h=106+L.length*50+(E.length?14+E.length*52:0),q=g.createLinearGradient(M,y,W-M,y+h);q.addColorStop(0,'#fff');q.addColorStop(.5,'#eef3fe');q.addColorStop(1,'#cfdcf8');card(y,h,q);
  head(`오늘의 ${d.shift} 위험예지`,y+60);if(d.risk.tag){const w=wide(d.risk.tag,26,700)+36;box(XR-w,y+28,w,46,23,'#faf0e6');line(XR-w,y+28,w,46,23,'#ecd3ba');put(d.risk.tag,XR-w/2,y+60,26,700,WARN,'center')}else if(d.risk.why)put(d.risk.why,XR,y+60,28,500,SUB,'right');L.forEach((t,i)=>put(t,X,y+116+i*50,38,700,INK));
  E.forEach(([k,t],i)=>{const e=y+126+L.length*50+i*52;if(k){box(X,e-31,kx-16,42,21,'#faf0e6');line(X,e-31,kx-16,42,21,'#ecd3ba');put(k,X+(kx-16)/2,e-1,24,700,WARN,'center')}put(t,X+kx,e,32,500,INK)});
  y+=h+gap}

 /* 점검 결과: 한 줄에 네 개 */
 {const n=Math.ceil(d.checks.length/4),h=104+n*58,tw=(XR-X-24)/4;card(y,h);head('점검 결과',y+62);const good=d.checks.filter(c=>c.ok).length;put(good===d.checks.length?'모두 정상':`${good} / ${d.checks.length} 정상`,XR,y+62,28,500,SUB,'right');
  d.checks.forEach((c,i)=>{const x=X+(i%4)*(tw+8),yy=y+124+(i>>2)*58,cx=x+18,cy=yy-11;
   if(c.ok)badge(cx,cy,17,'#34b978','#147a47','#fff');else{g.strokeStyle=c.ok===false?RED:'#c3ccdd';g.lineWidth=4;g.beginPath();g.arc(cx,cy,15,0,7);g.stroke();if(c.ok===false){box(cx-2.5,cy-10,5,12,2,RED);box(cx-2.5,cy+5,5,5,2,RED)}}
   put(c.t,x+46,yy,32,500,c.ok===false?RED:c.ok?INK:MUTE)});y+=h+gap}

 /* 근무 정보 */
 {const kw=Math.max(...d.info.map(i=>wide(i[0],30,500)))+34,R=d.info.map(i=>[i[0],wrap(i[1],33,700,XR-X-kw)]),h=44+R.reduce((a,r)=>a+r[1].length*44+12,0);card(y,h);let yy=y+62;for(const [k,L] of R){put(k,X,yy,30,500,SUB);for(const t of L){put(t,X+kw,yy,33,700,INK);yy+=44}yy+=12}y+=h+gap}

 /* 공지: 새 공지를 먼저, NEW를 붙여서 */
 {const L=[...d.news.map(t=>[1,wrap(t,32,700,XR-X-88)]),...d.notices.map(t=>[0,wrap(t,32,500,XR-X-28)])];
  if(L.length){const h=98+L.reduce((a,l)=>a+l[1].length*42+10,0);card(y,h);head('공지 및 교육',y+62);let yy=y+118;
   for(const [n,l] of L){if(n){box(X,yy-29,74,38,10,RED);put('NEW',X+37,yy-1,24,800,'#fff','center')}else box(X+4,yy-15,9,9,5,BLUE);for(const t of l){put(t,X+(n?88:28),yy,32,n?700:500,INK);yy+=42}yy+=10}y+=h+gap}}
 return y-gap+36}
return{draw,fonts,kind}})();
