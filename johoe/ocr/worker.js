/* 근무표 캡처 사진을 이 기기 안에서만 읽는다(사진은 어디에도 보내지 않는다). ../scan.js가 부른다.
   PP-OCRv5 글자 찾기(det)·한글 읽기(rec) 모델을 onnxruntime-web으로 돌린다. 출처와 사용 조건은 README.md */
'use strict';
importScripts('ort.wasm.min.js');
/* 처음 한 번만 받고 폰에 보관한다. 이름이 bs-report-v7로 시작해야 같은 주소를 쓰는 Report의 sw.js가 지우지 않는다. 모델을 바꾸면 끝 번호를 올린다 */
const STORE = 'bs-report-v7-johoe-ocr-1';
let ready = null;
async function file(name) {
  const c = await caches.open(STORE).catch(() => null), key = new URL(name, location.href).href;
  let r = c && await c.match(key);
  if (!r) { r = await fetch(key); if (!r.ok) throw Error('model ' + r.status); if (c) await c.put(key, r.clone()).catch(() => {}); }
  return r.arrayBuffer();
}
async function load() {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = new URL('./', location.href).href;
  const [wasm, det, rec, dict] = await Promise.all(['ort-wasm-simd-threaded.wasm', 'det.onnx', 'rec.onnx', 'dict.txt'].map(file));
  ort.env.wasm.wasmBinary = wasm;
  const words = [...new TextDecoder().decode(dict).replace(/\n$/, '').split('\n').map(x => x.replace(/\r$/, '')), ' ']; // 첫 줄은 빈칸(글자 없음), 마지막은 띄어쓰기
  const open = m => ort.InferenceSession.create(new Uint8Array(m), { executionProviders: ['wasm'] });
  return { det: await open(det), rec: await open(rec), words };
}
const canvas = (w, h) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return [c, g]; };
/* 모델 입력: 채널 순서 BGR */
function tensor(g, w, h, mean, std) {
  const p = g.getImageData(0, 0, w, h).data, n = w * h, t = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) t[k * n + i] = (p[i * 4 + 2 - k] / 255 - mean[k]) / std[k];
  return new ort.Tensor('float32', t, [1, 3, h, w]);
}
/* 글자 줄 찾기: 확률 지도에서 이어진 덩어리를 묶고, 기운 만큼 돌린 네모로 만든다 */
function boxes(p, w, h) {
  const seen = new Uint8Array(w * h), out = [], q = new Int32Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || p[s] < .3) continue;
    let a = 0, b = 0, sum = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    q[b++] = s; seen[s] = 1;
    while (a < b) {
      const i = q[a++], x = i % w, y = (i / w) | 0; sum += p[i]; sx += x; sy += y; sxx += x * x; sxy += x * y;
      for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, y > 0], [i + w, y < h - 1]]) if (ok && !seen[j] && p[j] >= .3) { seen[j] = 1; q[b++] = j; }
    }
    if (b < 12 || sum / b < .5) continue;
    const cx = sx / b, cy = sy / b, vx = sxx / b - cx * cx, k = vx > 30 ? (sxy / b - cx * cy) / vx : 0, r = Math.abs(k) < .5 ? Math.atan(k) : 0, co = Math.cos(r), si = Math.sin(r);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let i = 0; i < b; i++) { const x = q[i] % w - cx, y = ((q[i] / w) | 0) - cy, u = x * co + y * si, v = y * co - x * si; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    const bw = u1 - u0 + 1, bh = v1 - v0 + 1, d = bw * bh * 1.6 / (2 * (bw + bh)); if (bh < 3) continue;
    const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
    out.push({ x: cx + mu * co - mv * si, y: cy + mu * si + mv * co, w: bw + 2 * d, h: bh + 2 * d, r });
  }
  return out;
}
const model = () => ready ||= load().catch(e => { ready = null; throw e; });
let pic = null, found = [];
/* 1) 사진을 받아 글자가 있는 자리만 찾는다. 좌표는 모두 사진 기준 */
async function open(bmp, scale) {
  const M = await model(), w = Math.max(32, Math.round(bmp.width * scale / 32) * 32), h = Math.max(32, Math.round(bmp.height * scale / 32) * 32);
  const [, g] = canvas(w, h); g.drawImage(bmp, 0, 0, w, h);
  const o = await M.det.run({ [M.det.inputNames[0]]: tensor(g, w, h, [.406, .456, .485], [.225, .224, .229]) }), fx = bmp.width / w, fy = bmp.height / h;
  pic?.close(); pic = bmp;
  return found = boxes(o[M.det.outputNames[0]].data, w, h).map(b => ({ x: b.x * fx, y: b.y * fy, w: b.w * fx, h: b.h * fy, r: b.r }));
}
/* 2) 고른 자리의 글자를 읽는다 */
async function text(ids) {
  const M = await model(), out = [];
  for (const id of ids) {
    const b = found[id], W = Math.max(48, Math.min(960, Math.ceil(48 * b.w / b.h / 8) * 8)), [, c] = canvas(W, 48);
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, 48); c.scale(W / b.w, 48 / b.h); c.translate(b.w / 2, b.h / 2); c.rotate(-b.r); c.translate(-b.x, -b.y); c.drawImage(pic, 0, 0);
    const z = (await M.rec.run({ [M.rec.inputNames[0]]: tensor(c, W, 48, [.5, .5, .5], [.5, .5, .5]) }))[M.rec.outputNames[0]], [, T, C] = z.dims, d = z.data;
    let t = '', last = 0, sc = 0, n = 0;
    for (let i = 0; i < T; i++) { let m = 0, v = -1; for (let j = 0; j < C; j++) if (d[i * C + j] > v) { v = d[i * C + j]; m = j; } if (m && m !== last) { t += M.words[m] || ''; sc += v; n++; } last = m; }
    out.push([t.trim(), n ? sc / n : 0]);
  }
  return out;
}
/* 칸에 칠한 색(노랑·빨강·파랑)을 지우고 글자만 검게 남긴다: 가장 넓은 색을 바탕으로 보고 거기서 먼 만큼 검게 */
function plain(c, W, H, w, h) {
  const im = c.getImageData(0, 0, W, H), p = im.data, n = new Map(), x0 = Math.ceil((W - w) / 2), y0 = Math.ceil((H - h) / 2), x1 = Math.floor(W - x0), y1 = Math.floor(H - y0);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4, k = (p[i] >> 4) << 8 | (p[i + 1] >> 4) << 4 | p[i + 2] >> 4, v = n.get(k) || [0, 0, 0, 0]; v[0]++; v[1] += p[i]; v[2] += p[i + 1]; v[3] += p[i + 2]; n.set(k, v); }
  let b = [0]; for (const v of n.values()) if (v[0] > b[0]) b = v; const bg = [b[1] / b[0], b[2] / b[0], b[3] / b[0]], d = new Float32Array(W * H), s = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * W + x; d[i] = Math.abs(p[i * 4] - bg[0]) + Math.abs(p[i * 4 + 1] - bg[1]) + Math.abs(p[i * 4 + 2] - bg[2]); if (Math.abs(x - W / 2) < w * .34 && Math.abs(y - H / 2) < h * .38) s.push(d[i]); }
  s.sort((a, b) => a - b); const hi = Math.max(60, s[Math.floor(s.length * .97)] || 0), lo = hi * .22;
  for (let i = 0; i < W * H; i++) p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 255 - 235 * Math.max(0, Math.min(1, (d[i] - lo) / (hi - lo)));
  c.putImageData(im, 0, 0);
}
/* 3) 칸 하나하나를 읽는다. 그 칸에 나올 수 있는 글자(keys)만 놓고 고르므로 줄 전체를 읽는 것보다 정확하다.
   list: [x, y, 너비, 높이, 기울기] → 칸마다 keys 차례대로 확률 */
async function cells(list, keys, id, flat) {
  const M = await model(), ix = [...keys].map(k => M.words.indexOf(k)), out = [], N = 16, H = 48, W = 64, one = 3 * H * W;
  for (let a = 0; a < list.length; a += N) {
    const part = list.slice(a, a + N), t = new Float32Array(part.length * one);
    part.forEach(([x, y, w, h, r], n) => { const [, c] = canvas(W, H), k = Math.min(W / w, H / h); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.translate(W / 2, H / 2); c.scale(k, k); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip(); c.rotate(-r); c.translate(-x, -y); c.drawImage(pic, 0, 0); if (flat) plain(c, W, H, w * k, h * k); t.set(tensor(c, W, H, [.5, .5, .5], [.5, .5, .5]).data, n * one); });
    const z = (await M.rec.run({ [M.rec.inputNames[0]]: new ort.Tensor('float32', t, [part.length, 3, H, W]) }))[M.rec.outputNames[0]], [, T, C] = z.dims, d = z.data;
    part.forEach((_, n) => out.push(ix.map(j => { let v = 0; for (let i = 0; i < T; i++) v = Math.max(v, d[(n * T + i) * C + j]); return v; })));
    postMessage({ id, at: Math.min(1, (a + N) / list.length) });
  }
  return out;
}
onmessage = async e => {
  const { id, bmp, scale, ids, list, keys, flat } = e.data;
  try { postMessage({ id, ok: bmp ? await open(bmp, scale) : ids ? await text(ids) : await cells(list, keys, id, flat) }); } catch (x) { postMessage({ id, err: String(x && x.message || x) }); }
};
