/* 일일 업무보고 앱 설치 화면 (daily/ 작성용 · daily-view/ 직원용 공용) */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), ua = navigator.userAgent, name = document.body.dataset.name, here = location.pathname;
  const has = k => { try { return localStorage.getItem(k + here); } catch { return ''; } }, put = k => { try { localStorage.setItem(k + here, '1'); } catch {} };
  /* 앱이 켜진 채로 시작 링크를 누르면 주소 뒷부분만 바뀌므로 다시 연다 */
  addEventListener('hashchange', () => location.reload());
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) { put('s1-app:'); navigator.storage?.persist?.(); return; }
  if (window.skipInst) return;
  const kakao = /KAKAOTALK/i.test(ua), out = () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); };
  const text = t => { $('instT').textContent = t; };
  /* 카톡 카드에서 넘어왔는데(?app=1) 앱이 켜지지 않고 브라우저로 열린 경우: 이미 설치한 폰이면 설치 화면 없이 바로 보고를 보여 준다 */
  const card = !kakao && new URLSearchParams(location.search).has('app');
  if (card && has('s1-app:')) return;
  let ask = null;
  $('inst').hidden = false;
  /* 카톡 카드로 온 폰은 설치부터 하게 한다(사용자 지시). 설치가 안 되는 폰에만 건너뛰는 단추를 보여 준다 */
  const skip = () => { if (card) { $('instX').textContent = '설치가 안 되면 이번만 그냥 보기'; $('instX').hidden = false; } };
  if (card) { $('instX').hidden = true; text(/iPhone|iPad|iPod/i.test(ua) ? '홈 화면에 앱을 넣어 두면 주소창 없이 볼 수 있습니다. 아래 버튼을 누르면 순서가 나옵니다.' : '보고는 앱에서 봅니다. 아래 버튼을 한 번만 누르면 설치되고, 다음부터는 카톡 카드를 누르면 바로 열립니다.'); }
  $('instX').onclick = () => { $('inst').hidden = true; };
  addEventListener('appinstalled', () => { put('s1-app:'); text(`설치했습니다. 이제 홈 화면의 '${name}' 아이콘${card ? '이나 카톡 카드로' : '으로'} 여세요.`); $('instB').hidden = $('steps').hidden = $('instX').hidden = true; });
  /* 카톡 안에서는 설치할 수 없어 기본 브라우저로 넘긴다. 저절로 안 넘어가면 버튼으로 넘긴다 */
  if (kakao) { text('카톡 안에서는 설치할 수 없습니다. 아래 버튼을 누르면 설치 화면이 열립니다.'); $('instB').textContent = '설치 화면 열기'; $('instB').onclick = out; if (document.readyState === 'complete') out(); else addEventListener('load', () => setTimeout(out, 50)); return; }
  if (has('s1-app:')) text(`이미 설치한 휴대폰입니다. 홈 화면의 '${name}' 아이콘으로 여세요. 지웠다면 다시 설치할 수 있습니다.`);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  const steps = /iPhone|iPad|iPod/i.test(ua) ? ['사파리에서 이 화면을 엽니다', '아래쪽 공유 버튼을 누릅니다', '홈 화면에 추가를 누릅니다']
    : /SamsungBrowser/i.test(ua) ? ['아래쪽 메뉴(≡)를 누릅니다', '현재 페이지 추가를 누릅니다', '홈 화면을 고르고 추가를 누릅니다']
    : ['오른쪽 위 메뉴(⋮)를 누릅니다', '홈 화면에 추가를 누릅니다', '설치를 누릅니다'];
  $('steps').replaceChildren(...steps.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  $('instB').onclick = async () => {
    /* 설치 준비 신호가 조금 늦게 오는 폰이 있어 잠깐 기다린다 */
    for (let i = 0; i < 12 && !ask; i++) await new Promise(r => setTimeout(r, 100));
    if (ask) { const a = ask; ask = null; a.prompt(); if ((await a.userChoice)?.outcome !== 'accepted') { text('설치를 누르셔야 보고를 볼 수 있습니다. 다시 한 번 눌러 주세요.'); } return; }
    text('이 순서대로 누르면 설치됩니다.'); skip(); $('steps').hidden = false; $('instB').hidden = true;
  };
})();
