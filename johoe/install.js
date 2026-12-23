/* 앱 설치 안내 (휴대폰 · PC). 처음 열면 큰 설치 화면을 보여 주고, 건너뛰면 그 뒤로는 위쪽 '앱 설치' 버튼만 남긴다. 일일보고(daily/app.js)와 같은 흐름 */
{
const $ = i => document.getElementById(i), ua = navigator.userAgent, name = '조·석회';
const get = k => { try { return localStorage.getItem(k); } catch { return ''; } }, put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), pc = !ios && !/Android|Mobile/i.test(ua), kakao = /KAKAOTALK/i.test(ua);
const where = pc ? '바탕화면이나 시작 메뉴' : '홈 화면', text = t => { $('instT').textContent = t; };
const show = on => { $('inst').hidden = !on; document.documentElement.style.overflow = on ? 'hidden' : ''; if (on) $('instB').focus({ preventScroll: true }); };
let ask = null;
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) { put('s1-johoe-app', '1'); navigator.storage?.persist?.(); }
else {
  const steps = ios ? ['사파리에서 이 화면을 엽니다', '공유 버튼을 누릅니다', '홈 화면에 추가를 누릅니다']
    : /SamsungBrowser/i.test(ua) ? ['아래쪽 메뉴(≡)를 누릅니다', '현재 페이지 추가를 누릅니다', '홈 화면을 고르고 추가를 누릅니다']
    : /Edg\//.test(ua) ? ['오른쪽 위 메뉴(…)를 누릅니다', '앱을 누릅니다', '이 사이트를 앱으로 설치를 누릅니다']
    : pc && /Chrome\//.test(ua) && !/Whale/.test(ua) ? ['주소창 오른쪽 끝의 설치 아이콘을 누릅니다', '설치를 누릅니다', '아이콘이 없으면 메뉴(⋮)에서 전송, 저장, 공유를 열어 설치합니다']
    : pc ? ['크롬이나 엣지에서 이 주소를 엽니다', '앱 설치 버튼을 누릅니다']
    : ['오른쪽 위 메뉴(⋮)를 누릅니다', '홈 화면에 추가를 누릅니다', '설치를 누릅니다'];
  $('steps').replaceChildren(...steps.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  text(pc ? '버튼 한 번이면 PC에 설치됩니다. 다음부터는 바탕화면에서 바로 여세요.' : '버튼 한 번이면 설치됩니다. 다음부터는 홈 화면에서 바로 여세요.');
  const out = () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); };
  const install = async () => {
    if (kakao) return out();
    /* 설치 준비 신호가 조금 늦게 오는 기기가 있어 잠깐 기다린다 */
    for (let i = 0; i < 12 && !ask; i++) await new Promise(r => setTimeout(r, 100));
    if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice; return; }
    show(true); text('이 순서대로 누르면 설치됩니다.'); $('steps').hidden = false; $('instB').hidden = true;
  };
  /* 이미 설치한 기기에서는 이 신호가 오지 않는다. 신호가 오면 앱을 지운 것이므로 설치 버튼을 다시 보여 준다 */
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; put('s1-johoe-app', ''); $('instGo').hidden = false; });
  addEventListener('appinstalled', () => { put('s1-johoe-app', '1'); $('instGo').hidden = true; show(true); text(`설치했습니다. 이제 ${where}의 '${name}' 아이콘으로 여세요.`); $('instB').hidden = $('steps').hidden = true; $('instX').textContent = '닫기'; });
  $('instB').onclick = install;
  $('instGo').onclick = install;
  $('instX').onclick = () => { put('s1-johoe-skip', '1'); show(false); };
  $('instGo').hidden = !!get('s1-johoe-app');
  /* 카톡 안에서는 설치할 수 없어 기본 브라우저로 넘긴다. 저절로 안 넘어가면 버튼으로 넘긴다 */
  if (kakao) { text('카톡 안에서는 설치할 수 없습니다. 아래 버튼을 누르면 설치 화면이 열립니다.'); $('instB').textContent = '설치 화면 열기'; show(true); addEventListener('load', () => setTimeout(out, 300)); }
  else if (!get('s1-johoe-app') && !get('s1-johoe-skip')) show(true);
}
}
