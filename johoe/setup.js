/* 관리자 설정: 근무표를 가져오는 곳. 기본은 북서울 Report 연동이고, 직접 등록은 Report 없이 쓸 때를 위해 만들어 둔 것이다(사용자 지시 2026-12-25).
   사진·엑셀·붙여넣기로 등록하며, 근무표와 사고일은 이 기기(localStorage의 s1-meet-own)에만 저장한다. 이름이 들어 있으므로 어디에도 올리지 않는다.
   own = {src:'report'|'own', m:{'2027-01':[[차량,이름,'A B D …'],…]}, safe:{car:'날짜',safe:'날짜'}} — m은 Report의 DUTY와 같은 모양 */
const MeetSetup=(()=>{
'use strict';
const KEY='s1-meet-own',CODES=[['A','주간'],['B','야간'],['AJ','조석회'],['U','유동'],['D','휴무'],['/','휴가'],['G','교육'],['J','경조'],['K','공가'],['P','예비군']];
const own=()=>{let o;try{o=JSON.parse(localStorage.getItem(KEY))}catch{}return{src:'report',m:{},safe:{car:'',safe:''},...o}};
const keep=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));return true}catch{return false}};
const days=ym=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5),0)).getUTCDate(),ymT=ym=>`${ym.slice(0,4)}년 ${+ym.slice(5)}월`;

/* ===== 읽기 ===== */
/* 회사 근무표의 I(연차)는 Report와 같은 '/'로 맞춘다. 모르는 글자는 비워 두고 사람에게 알린다 */
const code=v=>{const t=String(v??'').trim().toUpperCase().replace(/\*$/,'');return t==='I'?'/':t==='K2'?'P':CODES.some(c=>c[0]===t)?t:null};
const NOT=/^(성명|이름|차량|사번|구분|코드|주간|야간|휴무|합계|비고|근무|근무시간|조석회|유동|교육|휴가|공가)$/;
const isName=t=>/^[가-힣]{2,4}$/.test(t)&&!NOT.test(t);
const carOf=t=>/파트장/.test(t)?'CS파트장':/OJT|동승/i.test(t)?'OJT':/^0*\d{1,3}\s*호?$/.test(t)?t.replace(/\D/g,'').replace(/^0+/,'').padStart(3,'0')+'호':'';
function monthOf(text){const a=/(20\d\d)\s*[年년.\-/]\s*(\d{1,2})(?!\d)/.exec(text)||/['’‘](\d\d)\s*[年년]\s*(\d{1,2})\s*[月월]/.exec(text);if(!a||+a[2]<1||+a[2]>12)return'';return`${a[1].padStart(4,'20')}-${a[2].padStart(2,'0')}`}
/* 표 한 장(칸의 2차원 배열)에서 한 달 근무표를 찾는다. 날짜 줄이 있으면 그 칸을, 없으면 이름 뒤에 이어지는 근무 코드를 쓴다 */
function parseGrid(grid,pick=''){
 const G=grid.map(r=>Array.from(r,v=>String(v??'').replace(/\s+/g,' ').trim())),ym=monthOf(G.slice(0,12).flat().join(' '))||pick;
 if(!ym)return null;
 const N=days(ym);let head=-1,col=[];
 G.forEach((r,i)=>{const c=[];r.forEach((t,j)=>{if(t.replace(/일$/,'')===String(c.length+1))c.push(j)});if(c.length>col.length&&c.length>=28){head=i;col=c}});
 const rows=[],skip=[],warn=[];let car='';
 G.forEach((r,i)=>{if(i===head)return;
  let at=-1,cs;
  if(head>=0){if(i<head)return;const left=r.slice(0,col[0]);at=left.findIndex(t=>isName(t.replace(/ /g,'')));left.forEach((t,j)=>{if(j!==at&&(at<0||j<at)&&carOf(t))car=carOf(t)});cs=col.map(j=>r[j]??'')}
  else{const f=r.flatMap(t=>t.split(' ')).filter(Boolean);at=f.findIndex(isName);const c=f.slice(0,Math.max(0,at)).map(carOf).find(Boolean);if(c)car=c;cs=f.slice(at+1);while(cs.length&&code(cs[0])===null)cs.shift();cs=cs.slice(0,cs.findIndex(t=>code(t)===null)+1||undefined).filter(t=>code(t)!==null);r=f}
  if(at<0||cs.filter(t=>code(t)!==null).length<15)return;
  const n=r[at].replace(/ /g,'');
  if(!car){skip.push(`${n}(차량 없음)`);return}
  if(car==='OJT'){skip.push(`${n}(동승)`);return}
  if(rows.some(x=>x[1]===n)){skip.push(`${n}(두 번 나옴)`);return}
  if(cs.length!==N)warn.push(`${n}: ${cs.length}일치만 읽힘 (${N}일이어야 함)`);
  const L=Array.from({length:N},(_,k)=>code(cs[k])),miss=L.flatMap((c,k)=>c===null?[k+1]:[]);
  if(cs.length===N&&miss.length)warn.push(`${n}: ${miss.join(', ')}일 근무를 못 읽음`);
  rows.push([car,n,L.map(c=>c??'-').join(' ')])});
 if(!rows.length)return null;
 if(!rows.some(r=>r[0]==='CS파트장'))warn.push('파트장 줄이 없습니다. 보고할 때 주관자를 직접 적어야 합니다');
 if(skip.length)warn.push(`넣지 않은 사람: ${skip.join(', ')}`);
 rows.sort((a,b)=>(b[0]==='CS파트장')-(a[0]==='CS파트장'));
 return{ym,rows,warn}}
const parseText=(t,pick)=>parseGrid(t.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.includes('\t')?l.split('\t'):l.split(/[ ,]+/)),pick);
function parseBook(X,buf,pick){const wb=X.read(buf,{type:'array'}),out={};
 for(const s of wb.SheetNames){const g=X.utils.sheet_to_json(wb.Sheets[s],{header:1,raw:false,defval:''}),m=/(\d{1,2})\s*월/.exec(s),guess=m&&+m[1]>=1&&+m[1]<=12&&pick?`${pick.slice(0,4)}-${m[1].padStart(2,'0')}`:pick,r=parseGrid(g,guess);if(r&&(!out[r.ym]||r.rows.length>out[r.ym].rows.length))out[r.ym]=r}
 return Object.values(out).sort((a,b)=>a.ym<b.ym?-1:1)}
let lib;const xlsx=()=>lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/xlsx.full.min.js';s.onload=()=>ok(window.XLSX);s.onerror=()=>{lib=null;no(Error('lib'))};document.head.append(s)});

/* ===== 화면 ===== */
const $=i=>document.getElementById(i),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const count=(rows,d)=>{const c=rows.filter(r=>/호$/.test(r[0])).map(r=>r[2].split(' ')[d-1]);return[c.filter(x=>x==='A').length,c.filter(x=>x==='B').length]};
let H,found=[],cur=null;
/* 칸을 누르면 고칠 수 있는 표. doubt는 사람이 확인해야 할 칸 */
function table(f,F){const{ym,rows}=f,N=days(ym),w=k=>new Date(`${ym}-${String(k).padStart(2,'0')}T00:00:00Z`).getUTCDay(),t=el('table');
 t.append(el('tr',{},el('th',{textContent:'이름'}),...Array.from({length:N},(_,k)=>el('th',{textContent:k+1,className:w(k+1)%6?'':'we'}))));
 rows.forEach((r,i)=>{const cls=(d,c)=>[c==='-'?'x':c==='B'?'b':/^(A|AJ|U)$/.test(c)?'':'r',f.doubt?.[i]?.has(d)?'q':'',cur?.F===F&&cur.i===i&&cur.d===d?'cur':''].join(' '),on=(d,c)=>({className:cls(d,c),onclick:()=>edit(F,i,d)});
  t.append(el('tr',{},el('th',{textContent:`${r[1]||'이름?'} ${r[0].replace('CS','')||'차량?'}`,...on(-1,'A')}),...r[2].split(' ').map((c,d)=>el('td',{textContent:c==='-'?'?':c,...on(d,c)}))))});
 return el('div',{className:'tb',tabIndex:0,ariaLabel:ymT(ym)+' 근무표'},t)}
const say=(t,bad)=>{$('admMsg').textContent=t;$('admMsg').className=bad?'warn':'hint'};
const left=()=>found.flatMap((f,F)=>(f.doubt||[]).flatMap((q,i)=>[...q].sort((a,b)=>a-b).map(d=>[F,i,d]))),
 holes=()=>found.flatMap((f,F)=>f.rows.flatMap((r,i)=>[...(r[0]&&r[1]?[]:[[F,i,-1]]),...r[2].split(' ').flatMap((c,d)=>c==='-'?[[F,i,d]]:[])]));
function preview(L){found=L;cur=null;paint();if(L.length){const q=left();if(q.length){edit(...q[0]);say(`노란 칸 ${q.length}개만 확인해 주세요. 사진과 비교해 맞는 근무를 누르면 다음 칸으로 넘어갑니다.`)}else say('아래 표가 맞는지 보고 등록을 누르세요. 틀린 칸은 누르면 고칠 수 있습니다.');$('admPv').scrollIntoView({block:'nearest'});$('admMsg').scrollIntoView({block:'start'})}}
function paint(){const x=[...$('admPv').querySelectorAll('.tb')].map(t=>t.scrollLeft);
 $('admPv').replaceChildren(...found.flatMap((r,F)=>{
  const odd=Array.from({length:days(r.ym)},(_,k)=>[k+1,...count(r.rows,k+1)]).filter(x=>x[1]!==H.conf().cars.length||x[2]<H.conf().nightMin||x[2]>H.conf().cars.length).map(x=>`${x[0]}일(주간 ${x[1]}, 야간 ${x[2]})`),W=[...r.warn,...(odd.length?[`인원이 평소와 다른 날: ${odd.slice(0,3).join(', ')}${odd.length>3?` 외 ${odd.length-3}일`:''}`]:[])];
  return[el('h3',{textContent:`${ymT(r.ym)} · ${r.rows.length}명`}),...(r.note?[el('p',{className:'hint',textContent:r.note})]:[]),...(W.length?[el('ul',{className:'warn'},...W.map(textContent=>el('li',{textContent})))]:[]),table(r,F)]}));
 $('admPv').querySelectorAll('.tb').forEach((t,i)=>t.scrollLeft=x[i]||0);
 $('admAct').hidden=!found.length;const n=left().length;$('admOk').textContent=n?`${n}개 남음`:'이대로 등록';delete $('admOk').dataset.sure;panel()}
/* 고치는 창: 사진에서 오린 자리를 보여 주고, 고르면 다음 확인할 칸으로 넘어간다 */
function edit(F,i,d){cur={F,i,d};paint();const c=$('admPv').querySelector('.cur'),t=c?.closest('.tb');if(t&&d>=0)t.scrollLeft=c.offsetLeft-t.clientWidth/2}
function next(){const{F,i,d}=cur;found[F].doubt?.[i]?.delete(d);const L=left(),k=L.find(q=>q[0]>F||q[0]===F&&(q[1]>i||q[1]===i&&q[2]>d))||L[0];if(k)edit(...k);else{cur=null;paint();say('모두 확인했습니다. 표를 한 번 보고 등록을 누르세요.')}}
function panel(){const B=$('admEd');B.hidden=!cur;if(!cur)return;const{F,i,d}=cur,f=found[F],r=f.rows[i],n=left().length,pic=f.view?.(i,d),x=el('button',{type:'button',textContent:'닫기',onclick:()=>{cur=null;paint()}});
 if(pic)pic.setAttribute('aria-label','사진에서 이 칸');
 const top=el('div',{className:'eh'},el('b',{textContent:d<0?'이름과 차량':`${r[1]||'이름 모름'} ${d+1}일`}),el('span',{className:'hint',textContent:n?`확인할 칸 ${n}개`:''}),x);
 if(d<0){const a=el('input',{value:r[1],ariaLabel:'이름',placeholder:'이름'}),b=el('input',{value:r[0].replace('CS',''),ariaLabel:'차량',placeholder:'예: 026, 파트장'}),m=el('p',{className:'hint'});
  B.replaceChildren(top,...(pic?[pic]:[]),el('div',{className:'row'},a,b,el('button',{type:'button',className:'go',textContent:'확인',onclick:()=>{const c=carOf(b.value.trim()),v=a.value.trim();if(!v||!c||c==='OJT'||f.rows.some((q,k)=>k!==i&&q[1]===v)){m.textContent=!v?'이름을 적어 주세요.':!c||c==='OJT'?'차량을 026처럼 숫자로, 파트장은 파트장으로 적어 주세요.':'같은 이름이 이미 있습니다.';return}r[1]=v;r[0]=c;next()}})),m);return}
 const v=r[2].split(' ')[d];B.replaceChildren(top,...(pic?[pic]:[]),el('div',{className:'cs'},...CODES.map(([c,t])=>el('button',{type:'button',className:c===v?'on':'',ariaPressed:c===v,onclick:()=>{const L=r[2].split(' ');L[d]=c;r[2]=L.join(' ');next()}},el('b',{textContent:c}),t))))}
/* 사진: 이 기기 안에서만 읽는다(scan.js, ocr/) */
let scan;const scanner=()=>scan??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='scan.js?v=20261226a';s.onload=()=>ok(MeetScan);s.onerror=()=>{scan=null;no(Error('lib'))};document.head.append(s)});
async function photo(f){const o=own(),names=[...new Set(Object.values(o.m).flat().map(r=>r[1]))],r=await(await scanner()).file(f,{pick:$('admM').value,names,step:v=>{$('admBar').hidden=v>=1;$('admBar').value=v}});
 if(!r||!r.rows)return null;
 const ix=r.rows.flatMap((x,i)=>x[0]==='OJT'?[]:[i]),ot=r.rows.filter(x=>x[0]==='OJT').map(x=>x[1]),P=(a,t)=>{const k=a.filter(x=>x!==null);return k.length?`${t} ${k.length}${t==='날짜별 인원'?'일':'명'} 중 ${k.filter(Boolean).length}${t==='날짜별 인원'?'일':'명'}`:''},c=[P(r.pass.row,'사람별 근무시간'),P(r.pass.col,'날짜별 인원')].filter(Boolean);
 return{ym:r.ym,rows:ix.map(i=>[r.rows[i][0],r.rows[i][1],r.rows[i][2].join(' ')]),doubt:ix.map(i=>new Set(r.doubt[i])),view:(i,d)=>r.view(ix[i],d),note:c.length?`사진 속 합계와 맞춰 본 결과: ${c.join(', ')}이 맞습니다.`:'사진에 합계가 없어 맞춰 보지 못했습니다. 표를 잘 확인해 주세요.',warn:[...r.warn,...(ot.length?[`넣지 않은 사람: ${ot.join(', ')}(동승)`]:[])]}}
function show(){const o=own(),L=Object.keys(o.m).sort(),mine=o.src==='own',R=Object.keys(H.report()).sort();
 for(const b of document.querySelectorAll('[data-src]')){const on=b.dataset.src===o.src;b.className=on?'on':'';b.ariaPressed=on}
 $('admS').textContent=mine?'이 기기에 등록한 근무표와 사고일로 보고합니다. Report는 읽지 않습니다.':`서비스 Report의 근무표와 사고일로 보고합니다.${R.length?` ${ymT(R.at(-1))}까지 있습니다.`:''}`;
 $('admL').replaceChildren(...(L.length?L.map(ym=>el('div',{className:'mrow'},el('b',{textContent:ymT(ym)}),el('span',{className:'hint',textContent:`${o.m[ym].length}명`}),el('button',{type:'button',textContent:'지우기',onclick:e=>{const b=e.currentTarget;if(b.dataset.sure){const n=own();delete n.m[ym];if(!Object.keys(n.m).length)n.src='report';keep(n);H.changed();show()}else{b.dataset.sure=1;b.textContent='한 번 더 누르면 지움';b.className='bad'}}}))):[el('p',{className:'hint',textContent:'등록한 근무표가 없습니다.'})]));
 $('admE').hidden=!L.length;MeetSite.show();$('admCar').value=o.safe.car;$('admSafe').value=o.safe.safe;day()}
function day(){const d=$('admD').value,o=own(),L=o.m[d.slice(0,7)],k=+d.slice(8);
 if(!L){$('admDl').replaceChildren(el('p',{className:'hint',textContent:'이 달은 등록한 근무표가 없습니다.'}));return}
 const c=count(L,k);$('admDl').replaceChildren(el('p',{className:'hint',textContent:`주간 ${c[0]}명 · 야간 ${c[1]}명`}),...L.map((r,i)=>{const v=r[2].split(' ')[k-1];
  return el('label',{className:'mrow'},el('b',{textContent:r[1]}),el('span',{className:'hint',textContent:r[0].replace('CS','')}),el('select',{onchange:e=>{const n=own(),x=n.m[d.slice(0,7)][i],a=x[2].split(' ');a[k-1]=e.target.value;x[2]=a.join(' ');keep(n);H.changed(d);day()}},...(v==='-'?[el('option',{value:'-',textContent:'확인 필요',selected:true})]:[]),...CODES.map(([a,b])=>el('option',{value:a,textContent:`${b} (${a})`,selected:a===v}))))}))}
const read=async(f,why,wait='읽는 중입니다.')=>{found=[];cur=null;paint();say(wait);try{const L=[].concat(await f()||[]);L.length?preview(L):say(why,true)}catch{say(why,true)}};
function init(h){H=h;
 $('admGo').onclick=()=>{const t=h.today();$('admM').value=t.slice(0,7);$('admD').value=t;$('admT').value='';found=[];cur=null;paint();say('');show();$('adm').showModal();$('adm').scrollTop=0};
 $('admX').onclick=()=>$('adm').close();
 for(const b of document.querySelectorAll('[data-src]'))b.onclick=()=>{const o=own();if(b.dataset.src==='own'&&!Object.keys(o.m).length){$('admS').textContent='먼저 아래에서 근무표를 등록해 주세요. 지금은 서비스 Report로 보고합니다.';return}o.src=b.dataset.src;keep(o);h.changed();show()};
 $('admF').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)read(async()=>/\.(csv|txt)$/i.test(f.name)?parseText(await f.text(),$('admM').value):parseBook(await xlsx(),await f.arrayBuffer(),$('admM').value),'근무표를 찾지 못했습니다. 날짜(1, 2, 3…) 줄과 이름, 차량, 근무 코드(A, B, D)가 있는 파일인지 확인해 주세요.')};
 $('admPh').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('admPh').disabled=true;await read(()=>photo(f),'사진에서 근무표를 찾지 못했습니다. 이름과 날짜(1, 2, 3…) 줄이 모두 보이게 다시 캡처해 주세요.','사진을 읽는 중입니다. 1~2분 걸리며, 처음 한 번은 읽는 도구를 받느라 더 걸립니다. 화면을 켜 두세요.');$('admPh').disabled=false;$('admBar').hidden=true};
 $('admR').onclick=()=>read(async()=>parseText($('admT').value,$('admM').value),'읽지 못했습니다. 엑셀에서 차량부터 마지막 날짜까지 함께 복사해 붙여넣어 주세요.');
 $('admC').onclick=()=>read(async()=>Object.entries(h.report()).filter(([ym])=>ym>=h.today().slice(0,7)).map(([ym,m])=>({ym,rows:m.map(r=>[r[0],r[1],r[2].split(' ').map(c=>code(c)??'-').join(' ')]),warn:[]})),'Report 근무표를 아직 읽지 못했습니다. 인터넷 연결을 확인해 주세요.');
 $('admOk').onclick=e=>{const b=e.currentTarget,z=holes(),n=left();if(z.length){edit(...z[0]);return say(`못 읽은 칸이 ${z.length}개 있습니다. 채워야 등록할 수 있습니다.`,true)}
  if(n.length&&!b.dataset.sure){b.dataset.sure=1;b.textContent='확인 안 하고 등록';return say(`확인할 칸이 ${n.length}개 남았습니다. 노란 칸을 눌러 확인하거나, 한 번 더 누르면 그대로 등록합니다.`,true)}
  const o=own();for(const r of found)o.m[r.ym]=r.rows;o.m=Object.fromEntries(Object.entries(o.m).sort().slice(-6));const t=found.map(r=>ymT(r.ym)).join(', ');if(!keep(o))return say('이 기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.',true);preview([]);$('admT').value='';h.changed();show();say(`${t} 근무표를 등록했습니다.${own().src==='own'?'':' 지금은 그대로 서비스 Report로 보고합니다.'}`)};
 $('admNo').onclick=()=>{preview([]);say('')};
 $('admD').onchange=day;
 for(const[i,k]of[['admCar','car'],['admSafe','safe']])$(i).onchange=e=>{const o=own();o.safe={...o.safe,[k]:e.target.value};keep(o);h.changed()}}
return{init,own,parseGrid,parseText,parseBook}})();
