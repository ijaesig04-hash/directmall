/* 관리자 설정: 지사 이름, 차량 번호, 야간 대수, 선임 순서, 날씨 지역(사용자 지시 2026-12-26).
   처음 값은 config.json(북서울)이고, 바꾼 것만 이 기기(localStorage의 s1-meet-site)에 둔다. 아무것도 안 바꾸면 config.json 그대로다.
   site = {branch, cars, nightOffCars, nightMin, seniors, weather:{name,lat,lon}} */
const MeetSite=(()=>{
'use strict';
const KEY='s1-meet-site',$=i=>document.getElementById(i),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
/* 시·군·구청 언저리 좌표. 날씨 예보용이라 몇 km 차이는 상관없다. 없는 곳은 '현재 위치로' */
const AREA={
서울:'강남구 37.517 127.047,강동구 37.530 127.124,강북구 37.640 127.026,강서구 37.551 126.850,관악구 37.478 126.951,광진구 37.538 127.082,구로구 37.495 126.888,금천구 37.457 126.895,노원구 37.654 127.056,도봉구 37.6688 127.0471,동대문구 37.574 127.040,동작구 37.512 126.940,마포구 37.566 126.902,서대문구 37.579 126.937,서초구 37.484 127.033,성동구 37.563 127.037,성북구 37.589 127.017,송파구 37.515 127.106,양천구 37.517 126.867,영등포구 37.526 126.896,용산구 37.532 126.990,은평구 37.603 126.929,종로구 37.573 126.979,중구 37.564 126.998,중랑구 37.606 127.093',
경기:'가평군 37.831 127.510,고양시 37.658 126.832,과천시 37.429 126.988,광명시 37.479 126.865,광주시 37.429 127.255,구리시 37.594 127.130,군포시 37.362 126.935,김포시 37.615 126.716,남양주시 37.636 127.217,동두천시 37.904 127.060,부천시 37.503 126.766,성남시 37.420 127.127,수원시 37.263 127.029,시흥시 37.380 126.803,안산시 37.322 126.831,안성시 37.008 127.280,안양시 37.394 126.957,양주시 37.785 127.046,양평군 37.492 127.488,여주시 37.298 127.637,연천군 38.096 127.075,오산시 37.150 127.077,용인시 37.241 127.178,의왕시 37.345 126.968,의정부시 37.738 127.034,이천시 37.272 127.435,파주시 37.760 126.780,평택시 36.992 127.113,포천시 37.895 127.200,하남시 37.539 127.215,화성시 37.200 126.831',
인천:'인천 시내 37.456 126.705,강화군 37.747 126.488,부평구 37.507 126.722,서구 37.545 126.676,연수구 37.410 126.678',
강원:'강릉시 37.752 128.876,동해시 37.525 129.114,삼척시 37.450 129.165,속초시 38.207 128.592,원주시 37.342 127.920,춘천시 37.881 127.730,태백시 37.164 128.986',
대전·세종·충청:'대전 36.350 127.385,세종 36.480 127.289,청주시 36.642 127.489,충주시 36.991 127.926,제천시 37.133 128.191,천안시 36.815 127.114,아산시 36.790 127.002,공주시 36.447 127.119,논산시 36.187 127.099,당진시 36.890 126.646,보령시 36.333 126.613,서산시 36.785 126.450',
광주·전라:'광주 35.160 126.852,전주시 35.824 127.148,군산시 35.968 126.737,익산시 35.948 126.958,정읍시 35.570 126.856,남원시 35.416 127.390,김제시 35.803 126.881,목포시 34.812 126.392,여수시 34.760 127.662,순천시 34.951 127.487,나주시 35.016 126.711,광양시 34.941 127.696',
대구·경북:'대구 35.871 128.602,포항시 36.019 129.343,경주시 35.856 129.225,구미시 36.120 128.344,김천시 36.140 128.114,안동시 36.568 128.730,영주시 36.806 128.624,영천시 35.973 128.939,상주시 36.411 128.159,문경시 36.586 128.187,경산시 35.825 128.741',
부산·울산·경남:'부산 35.180 129.075,울산 35.539 129.311,창원시 35.228 128.681,진주시 35.180 128.108,김해시 35.229 128.889,양산시 35.335 129.037,거제시 34.880 128.621,통영시 34.854 128.433,사천시 35.004 128.064,밀양시 35.504 128.747',
제주:'제주시 33.500 126.531,서귀포시 33.254 126.560'};
const list=k=>AREA[k].split(',').map(t=>{const m=/^(.+) ([\d.]+) ([\d.]+)$/.exec(t);return{name:m[1],lat:+m[2],lon:+m[3]}});
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
/* 처음 값에 이 기기에서 바꾼 것을 덮는다. 지사가 다르면 북서울 사람 이름(선임·신입)은 쓰지 않는다 */
function merge(base,s=load()){if(!base)return base;const C={...base,...s,home:base.branch};C.other=C.branch!==base.branch;
 if(C.other){C.seniors=s.seniors||[];C.newbies=[]}
 C.nightOffCars=C.nightOffCars.filter(c=>C.cars.includes(c));C.nightMin=Math.max(1,Math.min(C.cars.length,s.nightMin??(s.cars?C.cars.length-1:base.nightMin??C.cars.length-1)));return C}
let H,geo='';
function set(p){const s={...load(),...p};try{localStorage.setItem(KEY,JSON.stringify(s))}catch{$('siMsg').textContent='이 기기에 저장하지 못했습니다.';return}H.changed(!!p.weather);show()}
const cars=t=>[...new Set((t.match(/\d+/g)||[]).filter(x=>x.length<=3).map(x=>x.padStart(3,'0')))];
const same=(a,b)=>[...a].sort().join()===[...b].sort().join();
function show(){const C=H.conf(),R=H.rows(),RC=[...new Set(R.filter(r=>/호$/.test(r[0])).map(r=>r[0].replace('호','')))].sort(),N=[...new Set([...R.filter(r=>/호$/.test(r[0])).map(r=>r[1]),...C.seniors])];
 $('siS').textContent=`${C.branch}지사 · 차량 ${C.cars.length}대 · ${C.weather.name} 날씨`;
 $('siW').hidden=!(C.other&&!H.own());
 if(document.activeElement!==$('siB'))$('siB').value=C.branch;if(document.activeElement!==$('siC'))$('siC').value=C.cars.join(', ');
 $('siCf').hidden=!RC.length||same(RC,C.cars);$('siCf').textContent=`근무표에 있는 차량으로: ${RC.join(', ')}`;$('siCf').onclick=()=>set({cars:RC,nightOffCars:C.nightOffCars.filter(c=>RC.includes(c))});
 $('siN').replaceChildren(...C.cars.map(c=>{const on=C.nightOffCars.includes(c);return el('button',{type:'button',className:on?'on':'',ariaPressed:on,textContent:on?`${C.nightOffCars.indexOf(c)+1} ${c}호`:c+'호',onclick:()=>set({nightOffCars:on?C.nightOffCars.filter(x=>x!==c):[...C.nightOffCars,c]})})}));
 $('siM').replaceChildren(...C.cars.map((_,i)=>el('option',{value:i+1,textContent:`${i+1}대`,selected:i+1===C.nightMin})));
 $('siP').replaceChildren(...[...N].sort((a,b)=>(C.seniors.indexOf(a)+1||99)-(C.seniors.indexOf(b)+1||99)).map(n=>{const k=C.seniors.indexOf(n);return el('button',{type:'button',className:k<0?'':'on',ariaPressed:k>=0,textContent:k<0?n:`${k+1} ${n}`,onclick:()=>set({seniors:k<0?[...C.seniors,n]:C.seniors.filter(x=>x!==n)})})}));
 const miss=N.filter(n=>!C.seniors.includes(n));$('siPh').textContent=!N.length?'근무표를 등록하면 이름이 나옵니다.':miss.length?`선임부터 차례로 이름을 누르세요. ${miss.length}명 남았습니다.`:'번호 순서대로 심야 릴레이콜 주관자를 고릅니다. 바꾸려면 처음부터 다시 고르기를 누르세요.';
 const W=C.weather,g=Object.keys(AREA).find(k=>list(k).some(a=>a.name===W.name&&Math.hypot(a.lat-W.lat,a.lon-W.lon)<.15));
 geo=g||geo||'서울';$('siG').value=geo;$('siA').replaceChildren(...(g?[]:[el('option',{value:'',textContent:W.name,selected:true})]),...list(geo).map(a=>el('option',{value:a.name,textContent:a.name,selected:a.name===W.name})));
 $('siR').hidden=!Object.keys(load()).length}
function init(h){H=h;$('siG').replaceChildren(...Object.keys(AREA).map(k=>el('option',{value:k,textContent:k})));
 $('siB').onchange=e=>{const v=e.target.value.replace(/\s/g,'').replace(/^에스원/,'').replace(/지사$/,'');e.target.blur();if(v)set({branch:v});else show()};
 $('siC').onchange=e=>{const v=cars(e.target.value);e.target.blur();if(v.length)set({cars:v});else show()};
 $('siM').onchange=e=>set({nightMin:+e.target.value});
 $('siPx').onclick=()=>set({seniors:[]});
 $('siG').onchange=e=>{geo=e.target.value;$('siA').replaceChildren(el('option',{value:'',textContent:'지역 고르기',selected:true}),...list(geo).map(a=>el('option',{value:a.name,textContent:a.name})))};
 $('siA').onchange=e=>{const a=list(geo).find(a=>a.name===e.target.value);if(a)set({weather:a})};
 $('siL').onclick=()=>{const m=$('siMsg');m.textContent='위치를 찾는 중입니다.';if(!navigator.geolocation)return m.textContent='이 기기에서는 위치를 쓸 수 없습니다. 지역을 골라 주세요.';
  navigator.geolocation.getCurrentPosition(p=>{const lat=+p.coords.latitude.toFixed(2),lon=+p.coords.longitude.toFixed(2),d=a=>Math.hypot((a.lat-lat)*111,(a.lon-lon)*88),n=Object.keys(AREA).flatMap(list).sort((a,b)=>d(a)-d(b))[0],near=d(n)<12;set({weather:{name:near?n.name:'우리 지역',lat,lon}});m.textContent=near?`${n.name} 날씨로 바꿨습니다.`:'지금 있는 곳의 날씨로 바꿨습니다.'},()=>{m.textContent='위치를 읽지 못했습니다. 위치 권한을 허용하거나 지역을 골라 주세요.'},{timeout:15000,maximumAge:6e5})};
 $('siR').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 되돌림';return}delete b.dataset.sure;b.textContent='처음 값으로 되돌리기';localStorage.removeItem(KEY);H.changed(true);show()};
 show()}
return{init,merge,show}})();
