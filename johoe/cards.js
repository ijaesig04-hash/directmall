/* 조·석회 보고와 함께 보내는 두 번째 이미지: 그날 주차와 요일의 예방 카드(사용자 지시 2026-12-30: 캘린더 사진을 약간 다듬어 매일 총 2장).
   사용자가 준 캘린더 24장의 구성을 보고 이미지와 같은 양식으로 다시 그린다. 원본 사진은 저장소와 서버에 올리지 않는다(사용자: 외부 공개 안 됨).
   현장 사진이 든 카드는 카드 24장(고해상도로 새로 그린 그림, 길이 24개 x 4바이트 + webp 24장)을 묶어 잠근 파일 cards.dat(AES-GCM, iv 12바이트+암호문)로만 둔다. 시작 링크(#k=열쇠)를 한 번 누른 기기에서만 풀려 그 기기(IndexedDB s1-johoe)에 보관되고, 그 밖의 기기에는 아래 글 카드가 나온다. 열쇠와 시작 링크는 저장소에 넣지 않는다. 카드를 바꾸면 같은 열쇠로 다시 잠그고 PACK을 올린다.
   공개 주소라 사내 통계, 당사 사례, 현장 사진, 상담 전화번호, 사내 창구 이름은 뺐다. 순서는 risk.js의 plan과 같다(4주 x 월~금, 토·일).
   카드 = {h:[검은 제목, 파란 제목], must:필수 표시, b:[[종류, 내용…]], e:[결론 줄]}
   종류: num 번호 줄, x 금지 줄, warn 조심할 것, box 확인 줄, qa [상황, 대응], grid [큰 글자, 설명], law [기준, 처분, 설명], stat [큰 글자, 설명…], txt 가운데 글, sub 작은 제목 */
const MeetCard=(()=>{
'use strict';
const K=[[
{h:['술자리 전에','귀가 방법부터 정합니다'],b:[['stat','13건','하룻밤 음주운전 단속 (전북, 2026.12.2)','면허취소 6 · 정지 6 · 측정거부 1'],['txt','“설마 괜찮겠지” 하는 마음은','누구에게나 생길 수 있습니다'],['num','대리운전, 택시를 미리 정하기','술자리에는 차를 두고 가기']],e:['술자리를 시작하기 전에','귀가 방법부터 정합니다']},
{h:['음주 전','귀가 방법을 정해 두세요'],b:[['sub','음주운전으로 이어지는 순간'],['warn','귀가 수단을 정하지 않은 술자리','길어진 술자리로 흐려진 판단'],['sub','올바른 대응'],['num','시작 전에 대리·택시 정하기','마시면 운전하지 않기']],e:['마시면 운전하지 않고','정해 둔 방법으로 귀가합니다']},
{h:['음주 후에는 어떤 경우에도','운전하지 않습니다'],b:[['qa',['전날 과음 후 아침 출근','숙취가 남아 있으면 대체수단 이용'],['대리운전이 잡히지 않을 때','차는 두고 대체수단 이용'],['이륜차·자전거·킥보드 등','음주 후 이용 금지'],['가까운 거리일 때','거리와 관계없이 운행 금지']]],e:['음주 후에는 운전하지 않고','대체수단을 이용합니다']},
{h:['혈중알코올농도별','음주운전 처벌기준'],b:[['law',['0.03% 이상','0.08% 미만','면허 정지','1년 이하 징역 또는 500만원 이하 벌금'],['0.08% 이상','0.2% 미만','면허 취소','1~2년 징역 또는 500만~1천만원 벌금'],['0.2% 이상','','면허 취소','2~5년 징역 또는 1천만~2천만원 벌금']],['txt','음주측정 거부도 처벌됩니다']],e:['술을 마시면','운전하지 않습니다']},
{h:['음주·숙취운전 예방','4대 수칙'],b:[['num','귀가 방법을 먼저 정합니다','대리운전이 안 잡히면 대체수단을 이용합니다','근무 전일에는 음주를 자제합니다','근무 전 음주체크는 정확히, 특이사항은 즉시 보고']],e:['숙취가 의심되면 임의 판단 없이','관리자에게 즉시 보고합니다']},
{h:['음주운전은','절대 금지입니다'],b:[['stat','12월 981건','2024년 음주운전 사고, 연중 최다 (도로교통공단)'],['box','귀가 방법을 정했나요?','차를 두고 가나요?','전날 마신 술이 다 깼나요?']],e:['술자리 전에 귀가 방법부터 정하고','음주 후에는 운전하지 않습니다']}
],[
{h:['졸음이 느껴지면','운행을 멈추세요'],b:[['sub','졸음운전의 주요 원인'],['warn','졸음 상태에서 운행 지속','휴식과 수면 부족','실내 환기 부족'],['txt','잠깐 졸아도 추돌로 이어집니다']],e:['안전한 곳에 즉시 정차해','환기·스트레칭으로 졸음을 깹니다']},
{h:['졸음운전 예방','4대 수칙'],b:[['grid',['30분','마다 환기'],['21~23℃','적정 실내온도'],['6시간','이상 충분한 수면'],['정차','안전한 곳에서 충분히 휴식']]],e:['졸음이 느껴지면 즉시 정차해','환기·스트레칭으로 졸음을 깹니다']},
{h:['빙판길에서는','차량 제어가 어렵습니다'],b:[['sub','사고로 이어지는 순서'],['num','경사지 결빙구간 진입','미끄러짐','주차 차량 추돌']],e:['빙판길은 가능하면 우회하고','불가피하면 저단·저속으로 운행합니다']},
{h:['빙판길 제동거리는','마른 노면의 약 7배'],b:[['bar',['마른 노면','1배',1],['빙판길','약 7배',7],'제동거리 비교 · 한국교통안전공단 실험'],['qa',['우회','결빙구간 우회 운행'],['저단·저속','급출발·급가속·급제동 금지'],['안전거리','앞차와 충분한 안전거리 확보']]],e:['빙판길은 우회를 먼저','불가피하면 저단·저속으로']},
{h:['동절기 운행','5대 수칙'],b:[['num','출발 전 1분 점검 (타이어·와이퍼·워셔액)','결빙구간은 가능하면 우회합니다','저단·저속으로 부드럽게 운행합니다','앞차와 충분한 안전거리를 확보합니다','30분마다 환기, 졸음이 오면 정차 후 휴식']],e:['출발 전 1분','차량과 내 몸 상태부터 확인합니다']},
{h:['동절기 운행','핵심 수칙'],b:[['sub','졸음 · 따뜻한 차 안'],['num','30분마다 환기','안전한 곳에 즉시 정차','스트레칭 후 충분히 휴식'],['sub','빙판길 · 얼어붙은 노면'],['num','결빙구간 우회 운행','급출발·급가속·급제동 금지','충분한 안전거리 확보']],e:['출발 전 1분','차량과 내 몸 상태부터 점검합니다']}
],[
{h:['안전작업 기준을 벗어난 작업은','하지 않습니다'],must:1,b:[['x','사다리 발판 높이 1m 이상 작업','일자형 사다리 사용','담장·지붕·천장 작업','고객 물건 사용 (지게차·의자 등)','고객설비 임의 작동'],['txt','고객이 요청해도 정중히 안내합니다']],e:['고객이 요청해도 위험 환경 작업은','하지 않고 정중히 안내합니다']},
{h:['지붕 위 이동은','추락으로 이어집니다'],must:1,b:[['sub','하지 않는 작업'],['x','지붕 위 이동과 작업','담장 위 작업','천장 안 작업'],['sub','올바른 대응'],['num','안전이 확보되지 않으면 작업 중지','고객에게 정중히 안내']],e:['고객이 요청해도 안전이 확보되지','않은 곳에서는 작업하지 않습니다']},
{h:['보호구는 보유보다','착용이 중요합니다'],must:1,b:[['sub','베임 사고가 잦은 작업'],['warn','커터칼 사용 중 손가락 베임','자동문 덮개 작업 중 손가락 베임'],['sub','베임 위험 작업 전'],['num','작업 전 위험예지','베임방지장갑 착용','끌칼은 가방에 넣어 이동']],e:['날카로운 부품·공구는','베임방지장갑부터 착용합니다']},
{h:['동절기 이동 중','넘어짐 사고 예방'],b:[['sub','넘어지기 쉬운 곳'],['warn','인도의 작은 단차','로비 매트 끝','바닥 적치물'],['sub','이렇게 이동합니다'],['num','발밑을 확인하고 이동','손은 주머니에서 빼고 이동','적치물은 안전한 이동공간 확보 요청']],e:['발밑을 확인하고','손은 주머니에서 빼고 이동합니다']},
{h:['전동공구 사용 전','안전수칙 확인'],must:1,b:[['txt','회전하는 비트에 장갑이 말리면','손을 크게 다칠 수 있습니다'],['num','양손으로 잡고, 진행방향에 손 두지 않기','공구별 안전기준에 맞는 보호구 착용','비트 교체 시 전원 차단'],['txt','추운 날은 손 감각이 둔해져 더욱 조심합니다']],e:['회전공구는 양손으로 잡고','진행방향에 손을 두지 않습니다']},
{h:['작업 전 확인해야 할','3가지'],b:[['box','안전작업이 가능한 장소인가요?','작업에 필요한 보호구를 착용했나요?','이동경로와 손의 위치는 안전한가요?']],e:['작업 전 1분','3가지를 확인하고 시작합니다']}
],[
{h:['우리의 모습이 고객에게는','회사의 이미지입니다'],must:1,b:[['qa',['차량','안전운전 및 교통법규 준수'],['근무복','단정한 복장과 올바른 근무태도 유지'],['근무시간','업무와 무관한 행동 하지 않기']]],e:['근무시간에는 업무에 집중하고','특이사항은 즉시 보고합니다']},
{h:['경미한 사고와 특이사항도','즉시 보고합니다'],must:1,b:[['qa',['“별로 안 아프니 괜찮겠지”','안전사고는 발생 즉시 보고'],['“이 정도는 내가 처리해야지”','경미한 차량사고도 발생 즉시 보고'],['“찾아보고 나서 보고해야지”','분실은 인지 즉시 보고'],['“잠깐은 괜찮겠지”','임의 조치 금지']]],e:['모든 사건·사고는','발생·인지 즉시 보고합니다']},
{h:['도박·금전 고민은','상담으로 도움받으세요'],b:[['stat','약 95.9조 원','2025년 불법도박 시장 추정','합법 사행산업의 약 3.7배'],['num','불법도박 유도 문자·사이트 접속 금지','근무시간에는 게임·사이트 이용하지 않기','금전·도박 고민은 혼자 두지 말고 상담 활용']],e:['불법도박은 시작하지 않고','고민은 상담으로 풀어 갑니다']},
{h:['고객의 현금·물품','임의 취급 금지'],must:1,b:[['x','임의 수취','임의 보관','임의 이동'],['txt','모든 업무는 기준대로 처리하고, 부득이하면','즉시 관리자 또는 관제에 보고합니다']],e:['고객의 물건은','임의로 처리하지 않습니다']},
{h:['영상기기 비밀번호는','고객이 직접 설정·관리합니다'],must:1,b:[['stat','80건 유출','병·의원 CCTV 영상 (2026년 10월 국정감사 보도)'],['x','비밀번호 조회·확인·대리 설정','비밀번호를 적어 두거나 전달'],['num','방문 시에는 초기화까지만 지원']],e:['비밀번호는 고객이 직접','설정·관리하도록 안내합니다']},
{h:['근무 중 기본수칙','자가점검'],b:[['box','업무에 집중하고 기본수칙을 지켰나요?','사건·사고는 인지 즉시 보고했나요?','고객 물품과 개인정보를 기준대로 다뤘나요?']],e:['기준대로 처리하고, 부득이하면','즉시 보고하고 지시에 따릅니다']}
]];
/* 카톡에서 줄어도 글자가 또렷하도록 1.5배로 그린다 */
const Z=1.5,W=1080,M=36,X=80,XR=1000,CW=XR-X,F="Pret,system-ui,'Noto Sans KR',sans-serif",INK='#0f1827',SUB='#56617a',BLUE='#0033a0',LINE='#dbe2ef',CARD='#fbfcff',BG='#ebeff8';
/* p = {week, day}(RISK.planAt), d = {date:'12월 30일', dow:'수요일', branch, tag} */
function draw(p,d,img){if(img)return photo(p,d,img);
 const k=K[p.week][p.day],c=document.createElement('canvas'),g=c.getContext('2d');c.width=W;c.height=10;const h=paint(g,k,p,d,10,0,0),n=flex(k);
 const grow=Math.max(0,Math.min(110,(OH-h)/n)),sp=Math.max(0,OH-h-grow*n)/k.b.filter(b=>b[0]!=='sub').length;c.width=W*Z;c.height=OH*Z;g.scale(Z,Z);paint(g,k,p,d,OH,grow,sp);return c}
/* 바탕과 머리줄 */
function frame(g,p,d,H,must,box,line,put){
 g.textBaseline='alphabetic';g.fillStyle=BG;g.fillRect(0,0,W,H);
 g.save();g.shadowColor='#0033a01f';g.shadowBlur=36;g.shadowOffsetY=12;box(M,36,W-2*M,H-72,30,'#fff');g.restore();line(M,36,W-2*M,H-72,30,LINE);
 g.save();g.beginPath();g.roundRect(X,74,122,80,10);g.clip();g.drawImage(S1LOGO,X,74,122,80);g.restore();
 put(`${p.week+1}주차 ${d.tag}`,X+144,108,36,800,INK);put(`${d.date} ${d.dow} · ${d.branch}`,X+144,146,28,500,SUB);
 if(must){box(XR-92,82,92,48,24,'#e4ebfa');put('필수',XR-46,116,28,700,BLUE,'center')}
 g.fillStyle=LINE;g.fillRect(X,184,CW,2)}
/* 내용이 적은 카드는 칸을 조금 키워 빈 곳이 남지 않게 한다 */
const flex=k=>k.b.reduce((a,[t,...v])=>a+(t==='grid'?2:t==='txt'||t==='sub'?0:t==='stat'||t==='bar'?1:v.length),0);
function tools(g){
 const font=(z,w)=>{g.font=`${w} ${z}px ${F}`;g.letterSpacing=(w>=700&&z>=40?-z*.03:-z*.01).toFixed(1)+'px'};
 const box=(x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const line=(x,y,w,h,r,c,lw=2)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.roundRect(x+1,y+1,w-2,h-2,r-1);g.stroke()};
 const put=(t,x,y,z,w,f,al='left',max=0)=>{font(z,w);while(max&&z>26&&g.measureText(t).width>max)font(--z,w);g.fillStyle=f;g.textAlign=al;g.fillText(t,x,y);return g.measureText(t).width};
 return{box,line,put}}
function paint(g,k,p,d,H,grow,sp){
 const{box,line,put}=tools(g);
 const grad=(y,h,a,b)=>{const q=g.createLinearGradient(X,y,XR,y+h);q.addColorStop(0,a);q.addColorStop(1,b);return q};
 const row=(y,h)=>{box(X,y,CW,h,20,'#fff');line(X,y,CW,h,20,LINE)};
 frame(g,p,d,H,k.must,box,line,put);
 put(k.h[0],X-2,262,54,800,INK,'left',CW);put(k.h[1],X-2,332,54,800,BLUE,'left',CW);
 let y=374;
 for(const[t,...v]of k.b){
  if(t==='sub'){box(X,y+8,5,32,2,BLUE);put(v[0],X+20,y+35,32,700,BLUE);y+=58}
  else if(t==='txt'){y+=10;v.forEach(s=>{put(s,W/2,y+36,34,700,SUB,'center',CW);y+=48});y+=22}
  else if(t==='stat'){const h=176+(v.length-1)*44+grow;box(X,y,CW,h,24,grad(y,h,'#eef3fe','#c9d9f8'));line(X,y,CW,h,24,'#c6d4f0');const o=y+grow/2;put(v[0],W/2,o+116,84,800,BLUE,'center');v.slice(1).forEach((s,i)=>put(s,W/2,o+176+i*44,31,i?500:700,i?SUB:INK,'center',CW-60));y+=h+20}
  else if(t==='bar'){const h=300+grow;row(y,h);const o=y+grow/2,L=v.filter(Array.isArray);put(v[2],XR-28,o+50,26,500,SUB,'right');L.forEach(([n,s,x],i)=>{const by=o+(i?166:26);put(n,X+30,by+32,32,700,i?BLUE:INK);const w=(CW-60)/7*x;box(X+30,by+50,w,56,14,i?grad(by,56,BLUE,'#1a4fc0'):'#b9c3d6');i?put(s,X+30+w/2,by+90,34,800,'#fff','center'):put(s,X+30+w+18,by+90,32,700,INK)});y+=h+20}
  else if(t==='grid'){const w=(CW-20)/2,h=230+grow;v.forEach(([a,b],i)=>{const x=X+(i%2)*(w+20),gy=y+(i>>1)*(h+20),on=i===3;box(x,gy,w,h,24,on?grad(gy,h,BLUE,'#1a4fc0'):'#fff');if(!on)line(x,gy,w,h,24,LINE);put(a,x+w/2,gy+h/2-4,62,800,on?'#fff':BLUE,'center');put(b,x+w/2,gy+h/2+58,33,700,on?'#fff':INK,'center',w-40)});y+=2*(h+20)}
  else if(t==='law'){v.forEach(([a,b,s,x],i)=>{const h=172+grow,on=i===2,m=y+h/2;box(X,y,CW,h,20,on?grad(y,h,BLUE,'#1a4fc0'):'#fff');if(!on)line(X,y,CW,h,20,LINE);const f=on?'#fff':BLUE;b?(put(a,X+150,m-10,40,800,f,'center'),put(b,X+150,m+42,40,800,f,'center')):put(a,X+150,m+15,40,800,f,'center');put(s,X+300,m-10,40,800,on?'#fff':INK);put(x,X+300,m+40,31,500,on?'#fff':SUB,'left',CW-330);y+=h+16})}
  else if(t==='qa'){v.forEach(([a,b],i)=>{const h=166+grow,o=y+grow/2;row(y,h);box(X+26,o+24,46,46,23,BLUE);put(i+1+'',X+49,o+58,28,800,'#fff','center');put(a,X+90,o+61,36,700,INK,'left',CW-120);box(X+26,o+86,CW-52,60,30,'#e4ebfa');put(b,W/2,o+127,33,700,BLUE,'center',CW-100);y+=h+14})}
  else v.forEach((s,i)=>{const h=88+grow,m=y+h/2,cx=X+50;row(y,h);
   if(t==='num'){box(cx-24,m-24,48,48,24,BLUE);put(i+1+'',cx,m+10,29,800,'#fff','center')}
   else if(t==='box')line(cx-22,m-22,44,44,10,BLUE,5);
   else if(t==='warn'){box(cx-24,m-24,48,48,24,'#faf0e6');put('!',cx,m+11,32,800,'#a04f12','center')}
   else{g.strokeStyle='#a04f12';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(cx-13,m-13);g.lineTo(cx+13,m+13);g.moveTo(cx+13,m-13);g.lineTo(cx-13,m+13);g.stroke()}
   put(s,X+98,m+13,36,700,INK,'left',CW-124);y+=h+14});
  if(t!=='sub'&&t!=='txt')y+=10;if(t!=='sub')y+=sp}
 y+=8;const eh=64+k.e.length*54;box(X,y,CW,eh,30,grad(y,eh,BLUE,'#1a4fc0'));k.e.forEach((s,i)=>put(s,W/2,y+72+i*54,41,700,'#fff','center',CW-60));
 return y+eh+44+36}
/* 기기에 넣어 둔 사진 카드에 같은 머리줄을 붙인다. 크기는 늘 보고 이미지(board.js)와 똑같은 OH */
const OH=1836;
function photo(p,d,img){const c=document.createElement('canvas'),g=c.getContext('2d'),w=996,H=OH,room=H-232,s=Math.min(1,room*img.width/img.height/w),iw=w*s,h=iw*img.height/img.width,{box,line,put}=tools(g);c.width=W*Z;c.height=H*Z;g.scale(Z,Z);
 frame(g,p,d,H,K[p.week][p.day].must,box,line,put);g.imageSmoothingQuality='high';g.beginPath();g.roundRect(M+2,38,W-2*M-4,H-76,28);g.clip();g.drawImage(img,(W-iw)/2,192+(room-h)/2,iw,h);return c}
/* 기기 안 보관 */
const db=f=>new Promise((ok,no)=>{const r=indexedDB.open('s1-johoe',1);r.onupgradeneeded=()=>r.result.createObjectStore('cards');r.onerror=()=>no(r.error);r.onsuccess=()=>{const t=r.result.transaction('cards','readwrite'),q=f(t.objectStore('cards'));t.oncomplete=()=>{r.result.close();ok(q&&q.result)};t.onerror=t.onabort=()=>{r.result.close();no(t.error)}}});
/* 현장 사진이 있는 카드(주차*6+요일). 이 카드는 사진 없이 내보내지 않는다(사용자 지시 2026-12-31) */
const PH=[6,8,13,14,15,16],hasPhoto=p=>PH.includes(p.week*6+p.day);
let MEM=null,job=null;
const pic=async b=>{try{return await createImageBitmap(b)}catch{const i=new Image();i.src=URL.createObjectURL(b);await i.decode();return i}};
const stored=async i=>{if(MEM)return MEM[i];try{return await db(s=>s.get(i))}catch{return null}};
/* 열쇠가 있는 기기에서는 최신 묶음을 다 받을 때까지 기다렸다가 준다. 받지 못하면 먼저 받아 둔 것을 쓴다 */
async function get(p){if(!hasKey())return null;await open();const b=await stored(p.week*6+p.day);try{return b?await pic(b):null}catch{return null}}
/* 푼 묶음을 한 장씩 나눠 넣는다 */
async function load(b){const v=new DataView(b);let at=96;const B=[];for(let i=0;i<24;i++){const n=v.getUint32(i*4,true);B.push(new Blob([b.slice(at,at+n)],{type:'image/webp'}));at+=n}if(at!==b.byteLength)throw Error('card');
 MEM=B;try{await db(s=>{B.forEach((x,i)=>s.put(x,i))});try{localStorage.setItem(LP,PACK)}catch{}}catch{}try{await navigator.storage?.persist?.()}catch{}}
const PACK='3',LK='s1-johoe-key',LP='s1-johoe-pack',ls=k=>{try{return localStorage.getItem(k)||''}catch{return''}};
const hasKey=()=>!!ls(LK);
/* 시작 링크의 열쇠를 이 기기에 저장하고 주소에서 지운다. 카톡 안에서는 기본 브라우저로 넘어가야 하므로 지우지 않는다 */
function takeKey(){const m=/[#&]k=([\w-]{43})(?:&|$)/.exec(location.hash);if(!m)return false;try{localStorage.setItem(LK,m[1]);localStorage.removeItem(LP)}catch{}MEM=null;if(!/KAKAOTALK/i.test(navigator.userAgent))history.replaceState(null,'',location.pathname+location.search);return true}
/* 새로 받아 풀었으면 true. 기기에 저장하지 못해도 켜져 있는 동안은 쓴다 */
const open=()=>job||=(async()=>{const k=ls(LK);if(!k||MEM||ls(LP)===PACK&&await stored(0))return false;
 try{const r=await fetch('cards.dat?v='+PACK);if(!r.ok)return false;const b=new Uint8Array(await r.arrayBuffer()),raw=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  await load(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},key,b.subarray(12)));return true}catch{return false}})().finally(()=>job=null);
return{draw,K,get,open,takeKey,hasKey,hasPhoto}})();
