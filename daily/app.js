/* 일일 업무보고 앱 설치 안내 (daily/ 작성용 · daily-view/ 직원용 공용) */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), ua = navigator.userAgent;
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  /* 카톡 안에서는 설치할 수 없어 크롬 같은 기본 브라우저로 넘긴다 */
  if (/KAKAOTALK/i.test(ua)) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href.split('#')[0]); }
  let ask = null;
  $('inst').hidden = false;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { $('instT').textContent = `설치했습니다. 홈 화면의 ${document.body.dataset.name} 아이콘으로 여세요.`; $('instB').hidden = true; });
  const steps = /iPhone|iPad|iPod/i.test(ua) ? ['사파리에서 이 화면을 엽니다', '아래쪽 공유 버튼을 누릅니다', '홈 화면에 추가를 누릅니다']
    : /SamsungBrowser/i.test(ua) ? ['아래쪽 메뉴(≡)를 누릅니다', '현재 페이지 추가를 누릅니다', '홈 화면을 고르고 추가를 누릅니다']
    : ['크롬 오른쪽 위 메뉴(⋮)를 누릅니다', '홈 화면에 추가 또는 앱 설치를 누릅니다', '설치를 누릅니다'];
  $('steps').replaceChildren(...steps.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  $('instB').onclick = async () => { if (!ask) return $('how').showModal(); const a = ask; ask = null; a.prompt(); await a.userChoice; };
  $('howX').onclick = () => $('how').close();
})();
