/* 조·석회 보고 알림 서버 (Supabase Edge Function 'johoe-alarm', 프로젝트 s1-daily-report).
   근무일 오전 7시 조회, 오후 6시 석회에 파트장 휴대폰으로 웹 푸시를 보낸다. 시각은 DB의 cron 작업(johoe-alarm-*)이 정한다.
   근무표는 보낼 때마다 북서울 Report에서 읽기만 하므로 근무가 바뀌거나 달이 넘어가도 다시 등록할 필요가 없다.
   열쇠(푸시 서명 키, cron 암호)는 처음 실행될 때 만들어 DB(johoe_conf)에만 둔다. 이 파일과 저장소에는 넣지 않는다. */
import webpush from 'npm:web-push@3.6.7';

const SITE = 'https://ijaesig04-hash.github.io', DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CORS = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'content-type': 'application/json' } });
async function db(path: string, method = 'GET', body?: unknown, prefer = '') {
  const r = await fetch(DB + path, { method, headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json', prefer }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw Error(`db ${r.status}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const conf = async (k: string) => (await db(`johoe_conf?k=eq.${k}&select=v`))[0]?.v;
async function vapid() {
  let v = await conf('vapid');
  if (!v) { await db('johoe_conf', 'POST', { k: 'vapid', v: webpush.generateVAPIDKeys() }, 'resolution=ignore-duplicates'); v = await conf('vapid'); }
  return v as { publicKey: string; privateKey: string };
}
/* 푸시 회사 주소만 받는다 (아무 주소로나 요청을 보내게 하는 일을 막는다) */
const pushHost = (u: string) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(x.hostname); } catch { return false; } };

const kst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
type Duty = Record<string, string[][]>;
function parse(t: string): Duty | null {
  const i = t.indexOf('/*DUTY_START*/'), j = t.indexOf('/*DUTY_END*/', i); if (i < 0 || j < 0) return null;
  const m: Duty = {};
  for (const x of t.slice(i, j).matchAll(/"(\d{4}-\d\d)":(\[\[[\s\S]*?\]\])/g)) try { m[x[1]] = JSON.parse(x[2]).filter((r: string[]) => /파트장/.test(r[0])); } catch { return null; }
  return Object.keys(m).length ? m : null;
}
/* Report 화면은 10MB라 근무표 둘레만 받고, 자리가 옮겨졌을 때만 통째로 받는다. 다 실패하면 마지막으로 읽은 근무표를 쓴다 */
async function duty(): Promise<Duty> {
  let at = 6297361; try { at = (await (await fetch(`${SITE}/directmall/johoe/config.json?t=${Date.now()}`)).json()).roster.at; } catch { /* 기본 자리 */ }
  for (const h of [{ Range: `bytes=${Math.max(0, at - 45e4)}-${at + 8e5}`, 'accept-encoding': 'identity' }, {}]) try {
    const r = await fetch(`${SITE}/report/?t=${Date.now()}`, { headers: h as HeadersInit }); if (!r.ok) continue;
    const m = parse(await r.text()); if (!m) continue;
    await db('johoe_conf', 'POST', { k: 'duty', v: m }, 'resolution=merge-duplicates'); return m;
  } catch { /* 다음 방법 */ }
  return (await conf('duty')) || {};
}
const leaders = (m: Duty) => [...new Set(Object.keys(m).sort().slice(-2).flatMap(k => m[k].map(r => r[1])))];
/* 알림 받을 사람: 조석회(AJ) 근무자. AJ가 없는 날은 주간(A) 근무자. 그 달 근무표가 아직 없으면 평일에 모두에게 */
function targets(m: Duty, day: string) {
  const L = m[day.slice(0, 7)]; if (!L) return /[06]/.test(String(new Date(day).getUTCDay())) ? [] : leaders(m);
  const c = L.map(r => [r[1], (r[2].split(' ')[+day.slice(8) - 1] || '').replace('*', '')]), aj = c.filter(x => x[1] === 'AJ');
  return (aj.length ? aj : c.filter(x => x[1] === 'A')).map(x => x[0]);
}
type Row = { endpoint: string; sub: webpush.PushSubscription; who: string; last: string | null };
async function send(row: Row, title: string, body: string, tag: string) {
  const v = await vapid();
  try {
    await webpush.sendNotification(row.sub, JSON.stringify({ title, body, tag }), { vapidDetails: { subject: SITE, ...v }, TTL: 7200, urgency: 'high' }); return true;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode; console.error('push', code ?? String(e));
    if (code === 404 || code === 410) await db(`johoe_push?endpoint=eq.${encodeURIComponent(row.endpoint)}`, 'DELETE');
    return false;
  }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  try {
    if (req.method === 'GET') { const m = await conf('duty') || await duty(); return json({ key: (await vapid()).publicKey, who: leaders(m) }); }
    const b = await req.json();

    /* 정해진 시각에 DB가 부른다. 5분 뒤 한 번 더 부르며, 이미 보낸 휴대폰(last)은 건너뛴다 */
    if (b.run) {
      const s = await conf('cron'); if (!s || req.headers.get('x-cron') !== s) return json({ error: 'no' }, 403);
      const day = kst(), m = await duty(), who = targets(m, day), mark = `${day}-${b.run}`, nm = b.run === 'A' ? '조회' : '석회';
      if (b.dry) return json({ day, who, months: Object.keys(m).length, days: b.days?.map((d: string) => [d, targets(m, d)]) });
      const rows: Row[] = await db('johoe_push?select=*'); let n = 0;
      for (const r of rows) if (who.includes(r.who) && r.last !== mark && await send(r, `${nm} 보고 올릴 시간입니다`, '카톡방 교대 사진을 확인하고, 여기를 눌러 바로 보내세요.', mark)) { n++; await db(`johoe_push?endpoint=eq.${encodeURIComponent(r.endpoint)}`, 'PATCH', { last: mark }); }
      return json({ sent: n });
    }

    const ep = b.sub?.endpoint; if (typeof ep !== 'string' || ep.length > 1000 || !pushHost(ep)) return json({ error: 'sub' }, 400);
    const q = `johoe_push?endpoint=eq.${encodeURIComponent(ep)}`;
    if (b.off) { await db(q, 'DELETE'); return json({ ok: true }); }
    const had: Row | undefined = (await db(q + '&select=*'))[0];

    /* 보고 기록: 알림을 켠 휴대폰만 남기고 볼 수 있다. 두 파트장이 같은 보고를 두 번 올리지 않게 한다 */
    if (b.report) {
      if (!had || !/^\d{4}-\d\d-\d\d-[AB]$/.test(b.report)) return json({ error: 'no' }, 403);
      if (b.done) await db('johoe_done', 'POST', { report: b.report, who: had.who }, 'resolution=ignore-duplicates');
      return json({ done: (await db(`johoe_done?report=eq.${b.report}&select=who,at`))[0] || null });
    }

    const { p256dh, auth } = b.sub.keys || {}; if (![p256dh, auth].every(x => typeof x === 'string' && x.length < 200)) return json({ error: 'keys' }, 400);
    const m = await conf('duty') || await duty(); if (!leaders(m).includes(b.who)) return json({ error: 'who' }, 400);
    if (!had && (await db('johoe_push?select=endpoint')).length >= 12) return json({ error: 'full' }, 409);
    const row = { endpoint: ep, sub: { endpoint: ep, keys: { p256dh, auth } }, who: b.who, last: had?.last ?? null };
    await db('johoe_push', 'POST', row, 'resolution=merge-duplicates');
    const ok = b.hello ? await send(row, '알림이 켜졌습니다', `${b.who} 파트장님 근무일 오전 7시, 오후 6시에 알려 드립니다.`, 'hello') : true;
    return json({ ok });
  } catch (e) { console.error(String(e)); return json({ error: 'server' }, 500); }
});
