/* 직원용 앱의 설치 단추. 보고를 가리지 않게 맨 아래에 작게 두고, 이미 설치했으면 띄우지 않는다 */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), ua = navigator.userAgent, ios = /iPhone|iPad|iPod/i.test(ua), K = 's1-app:' + location.pathname;
  /* 그래도 다른 화면(북서울 Report 등)이 들어와 있으면 보고 화면으로 되돌린다 */
  let tries = 0; const f = $('app'), check = () => { let p = ''; try { p = f.contentWindow.location.pathname; } catch {} if (p && !/\/daily-view(\.html)?$/.test(p) && tries++ < 2) f.contentWindow.location.replace('/report/daily-view.html?t=' + Date.now()); };
  f.addEventListener('load', check);
  const mark = v => { try { v ? localStorage.setItem(K, '1') : localStorage.removeItem(K); } catch {} };
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) { mark(true); navigator.storage?.persist?.(); return; }
  let had = '', ask = null; try { had = localStorage.getItem(K); } catch {}
  $('bar').hidden = !!had;
  /* 이 신호는 설치되지 않은 폰에만 온다: 지웠다가 다시 들어온 폰이면 단추를 다시 보여 준다 */
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; mark(false); $('bar').hidden = false; });
  addEventListener('appinstalled', () => { mark(true); $('steps').hidden = $('barB').hidden = true; $('barT').textContent = '설치했습니다. 홈 화면의 일일보고 아이콘으로 여세요.'; setTimeout(() => { $('bar').hidden = true; }, 8000); });
  const steps = ios ? ['사파리에서 이 화면을 엽니다', '아래쪽 공유 버튼을 누릅니다', '홈 화면에 추가를 누릅니다']
    : /SamsungBrowser/i.test(ua) ? ['아래쪽 메뉴(≡)를 누릅니다', '현재 페이지 추가를 누릅니다', '홈 화면을 고르고 추가를 누릅니다']
    : ['오른쪽 위 메뉴(⋮)를 누릅니다', '홈 화면에 추가를 누릅니다', '설치를 누릅니다'];
  $('steps').replaceChildren(...steps.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  $('barB').onclick = async () => {
    /* 카톡 안에서는 설치할 수 없어 기본 브라우저로 넘긴다 */
    if (/KAKAOTALK/i.test(ua)) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); return; }
    if (!$('steps').hidden) { $('bar').hidden = true; return; }
    /* 설치 준비 신호가 조금 늦게 오는 폰이 있어 잠깐 기다린다 */
    for (let i = 0; i < 12 && !ask && !ios; i++) await new Promise(r => setTimeout(r, 100));
    if (ask) { const a = ask; ask = null; a.prompt(); return; }
    $('steps').hidden = false; $('barT').textContent = '이 순서대로 누르면 설치됩니다'; $('barB').textContent = '닫기';
  };
})();
