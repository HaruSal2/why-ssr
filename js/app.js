// 화면. 뽑기·만들기·도감과 창. 서버 일은 api.js, 그림 일은 card.js 에 맡깁니다.
import {api, live, MSG} from './api.js?v=2c2be438';
import {CONTACT} from './config.js?v=2c2be438';
import {CARDS} from './samples.js?v=2c2be438';
import {COL, G, strokes, put, mk, el, shot} from './card.js?v=2c2be438';

const $ = i => document.getElementById(i), all = (q, r = document) => [...r.querySelectorAll(q)];
const pick = a => a[Math.random() * a.length | 0];
const store = {get:k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set:(k, v) => { try { localStorage.setItem(k, v); } catch {} }};
const SITE = location.origin + location.pathname.replace(/index\.html$/, '');
const TOPIC = ['새해 첫 지각을 한 토끼','월급날의 표정','겨울잠을 방해받은 곰','0시 정각에 잠든 나','세뱃돈을 숨기는 다람쥐','퇴근하는 용','연하장을 먹은 염소','전기장판의 요정','떡국에서 나온 것','정체를 들킨 붕어빵','2027년의 나','하늘을 나는 냉장고','사과하는 상어','최종 보스의 휴일','원고를 먹은 고양이','굿즈에 깔린 사람','버스를 놓친 마법사','코타츠와 한 몸이 된 것','알람을 이긴 자','새해 다짐 3일 차'];

let V = 'pull', T = null, Q = {}, nick = store.get('why-ssr-nick');

/* ───── 알림·창 ───── */
let tt; const dlg = $('show'), info = $('info');
function toast(m){ const t = $('toast'); (dlg.open ? dlg : document.body).append(t); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3200); }
const busy = async (b, f) => { if (b?.ariaBusy == 'true') return; if (b) b.ariaBusy = 'true'; try { return await f(); } catch (e) { fail(e); } finally { if (b) b.ariaBusy = 'false'; } };
function fail(e){ if (!e.code) console.error(e); if (['closed','banned'].includes(e.code)) down(e); else toast(e.code ? e.message : MSG.net); }
function down(e){ $('down').hidden = false; $('down').firstElementChild.textContent = e.message; }
function render(r){ if (r) { if ('t' in r) T = r.t; if ('w1' in r) Q = r; }
 $('tk').textContent = T == null ? '뽑기권 …' : `뽑기권 ${T}장`;
 $('one').textContent = T === 0 ? '뽑기권 받기' : '1장 뽑기'; const n = T == null ? 10 : Math.min(10, T);
 $('ten').textContent = (n > 1 ? n : 10) + '연차'; $('ten').disabled = n < 2;
 if ('done' in Q) { $('stat').textContent = live ? `지금까지 완성된 카드 ${Q.done.toLocaleString()}장` : '서버 연결 전이라 혼자 노는 맛보기예요. 카드는 전부 견본이에요.'; $('q-name').textContent = `기다리는 그림 ${Q.w1.toLocaleString()}장`; $('q-skill').textContent = `기다리는 카드 ${Q.w2.toLocaleString()}장`; } }
async function join(){ try { render(await api.join()); $('down').hidden = true; return true; } catch (e) { down(e); return false; } }

/* ───── 저장·공유 ───── */
const tweet = l => l.length == 1 ? `[${l[0].g}] ${l[0].n}\n스킬: ${l[0].k}\n${l[0].e}\n#이게왜SSR\n${link(l[0])}`
 : `${l.length}연차 결과\n${G.slice().reverse().map(g => [g, l.filter(c => c.g == g).length]).filter(a => a[1]).map(a => a.join(' ')).join(', ')}\n#이게왜SSR\n${SITE}`;
const link = c => live && typeof c.id == 'number' ? `${SITE}#c-${c.id}` : SITE;
const btn = (textContent, onclick, className = '') => el('button', {textContent, onclick, className});
const shareBtns = l => [btn(l.length > 1 ? '결과 이미지 저장' : '이미지 저장', e => busy(e.currentTarget, () => saveImg(l))),
 el('a', {className:'btn', textContent:'트위터에 올리기', target:'_blank', rel:'noopener', href:'https://twitter.com/intent/tweet?text=' + encodeURIComponent(tweet(l))})];
async function saveImg(list){ const blob = await shot(list), name = list.length > 1 ? `why-ssr-${list.length}.png` : 'why-ssr.png', url = URL.createObjectURL(blob);
 const down = () => el('a', {download:name, href:url}).click();
 if (!matchMedia('(pointer:coarse)').matches) { down(); setTimeout(() => URL.revokeObjectURL(url), 2e4); return; }
 // 휴대폰: 트위터 앱 안 브라우저는 내려받기가 막혀 있어 그림을 직접 보여 줌
 const file = new File([blob], name, {type:'image/png'}), can = navigator.canShare?.({files:[file]});
 $('sh').textContent = '길게 눌러 저장하세요'; $('sp').hidden = true; const d = $('deal'); d.className = 'deal wide'; d.replaceChildren(el('img', {src:url, alt:'카드 이미지'}));
 $('sb').replaceChildren(...(can ? [btn('사진 보내기', () => navigator.share({files:[file]}).catch(() => {}))] : []), btn('파일로 받기', down), btn('닫기', () => dlg.close())); dlg.scrollTop = 0; }

/* ───── 큰 화면: 뽑기 결과·카드 보기 ───── */
function view(h, p, cards, {extra = [], flip = false, share = true, report = true} = {}){
 $('sh').textContent = h; $('sp').textContent = p; $('sp').hidden = !p; const d = $('deal'); d.className = 'deal' + (cards.length == 1 ? ' solo' : ''); d.replaceChildren();
 const bar = () => $('sb').replaceChildren(...(share ? shareBtns(cards) : []), ...extra, btn('닫기', () => dlg.close()),
  ...(report && cards.length == 1 && !cards[0].seed ? [reportBtn(cards[0])] : []));
 if (!flip) { d.append(mk(cards[0], 700)); bar(); }
 else { let left = cards.length;
  const fs = cards.map(c => { const front = el('div', {className:'front'}, mk(c, cards.length == 1 ? 700 : 560)), b = el('button', {className:'flip ' + c.g, ariaLabel:'뒤집기'}, el('div', {}, el('div', {className:'back', textContent:'왜?'}), front));
   b.onclick = () => { if (b.classList.contains('on')) { if (!left && cards.length > 1) view(c.n, '', [c], {extra:[btn('결과로 돌아가기', () => { view(h, '', cards, {extra, flip}); all('.flip', d).forEach(f => f.click()); })]}); return; }
    b.classList.add('on'); b.ariaLabel = c.g + ' ' + c.n; if (!--left) { $('sh').textContent = cards.some(c => c.g == 'SSR') ? '이게 왜 SSR?' : cards.length > 1 ? '이 중에 납득되는 게 있나요?' : '이건 납득돼요'; $('sp').textContent = '카드를 누르면 크게 보여요.'; $('sp').hidden = cards.length == 1; bar(); } }; return b; });
  d.append(...fs); $('sb').replaceChildren(btn(cards.length > 1 ? '모두 뒤집기' : '뒤집기', () => fs.forEach((f, i) => setTimeout(() => f.classList.contains('on') || f.click(), i * 110)))); }
 if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
const reportBtn = c => btn('이 카드 신고', e => { const b = e.currentTarget; if (b.dataset.sure) busy(b, async () => { await api.report(c.id); b.replaceWith(el('span', {textContent:'신고했어요'})); }); else { b.dataset.sure = 1; b.textContent = '정말 신고할까요? 한 번 더 누르세요'; } }, 'low');
dlg.onclose = () => { document.body.append($('toast')); if (location.hash) history.replaceState(null, '', SITE); if (V == 'dex') dex(); };

/* ───── 뽑기 ───── */
const pull = (b, n) => busy(b, async () => { if (T == null && !await join()) return; if (T === 0) { dlg.close(); return go('work'); } n = Math.min(n, T);
 const r = await api.pull(n); render(r);
 view(n > 1 ? n + '장이 도착했어요' : '한 장이 도착했어요', '카드를 눌러 뒤집으세요.', r.cards, {flip:true, extra:[btn(T ? '한 장 더 뽑기' : '뽑기권 받으러 가기', e => { if (T) pull(e.currentTarget, 1); else { dlg.close(); go('work'); } })]}); });
$('one').onclick = e => pull(e.currentTarget, 1); $('ten').onclick = e => pull(e.currentTarget, 10);

/* ───── 만들기 ───── */
let J = null, col = 0, pw = 24, tick; const FI = ['n','k','e','f'], pad = $('pad'), px = pad.getContext('2d');
const redraw = () => { px.fillStyle = '#fff'; px.fillRect(0, 0, 900, 900); strokes(px, J?.s || [], 0, 0, 900); };
const say = m => { const p = $(J?.kind == 'draw' ? 'errd' : 'err'); p.textContent = m || ''; p.hidden = !m; };
const start = (b, kind, skip) => busy(b, async () => { let base = null;
 if (kind != 'draw') { if (T == null && !await join()) return; base = await api.take(kind, skip); if (!base) { quit(kind == 'name' ? '지금은 이름을 기다리는 그림이 없어요. 하나 그려 주면 누군가 이름을 붙여요.' : '지금은 스킬을 기다리는 카드가 없어요. 이름 붙이기나 그리기를 먼저 해 주세요.'); join(); return; } }
 J = {kind, base, end:Date.now() + 6e4, s:[], topic:pick(TOPIC)}; FI.forEach(i => $('i-' + i).value = ''); open(); });
function open(){ $('pick').hidden = true; $('job').hidden = false; const d = J.kind == 'draw'; $('jd').hidden = !d; $('jw').hidden = d; say();
 $('jt').textContent = {draw:'그림만 그려 주세요', name:'이 그림에 이름을 붙여 주세요', skill:'스킬과 운세로 완성해 주세요'}[J.kind];
 if (d) { $('topic').textContent = J.topic; redraw(); } else { put($('seen'), J.base); $('fn').hidden = J.kind != 'name'; $('fs').hidden = J.kind != 'skill'; $('gr').textContent = J.base.g; $('report').hidden = !!J.base.seed; }
 $('jt').focus({preventScroll:true}); scrollTo(0, 0); clearInterval(tick); tick = setInterval(beat, 200); beat(); }
function beat(){ if (!J) return clearInterval(tick); const r = Math.max(0, J.end - Date.now()), [i, b] = $('clock').children; i.style.transform = `scaleX(${r / 6e4})`; b.textContent = Math.ceil(r / 1e3) + '초'; if (!r) { clearInterval(tick); submit(true); } }
function quit(m){ J = null; clearInterval(tick); $('pick').hidden = false; $('job').hidden = true; if (m) toast(m); }
async function submit(late){ const j = J; if (!j || j.sending) return; const v = Object.fromEntries(FI.map(i => [i, $('i-' + i).value.trim()]));
 const need = {draw:[], name:['n'], skill:['k','e','f']}[j.kind], blank = j.kind == 'draw' ? !j.s.length && '빈 종이는 카드가 될 수 없어요.' : need.some(i => !v[i]) && (j.kind == 'name' ? '이름을 적어 주세요.' : '세 칸을 모두 채워 주세요.');
 if (blank) return late ? quit('시간이 다 됐어요. ' + blank) : say(blank);
 j.sending = true; j.cur = null; say(); const b = $(j.kind == 'draw' ? 'okd' : 'okw'); b.ariaBusy = 'true'; let r;
 try { r = j.kind == 'draw' ? await api.draw(j.s, nick) : j.kind == 'name' ? await api.name(j.base.id, v.n, nick) : await api.skill(j.base.id, v.k, v.e, v.f, nick); }
 catch (e) { if (!e.code) console.error(e); if (J != j) return; if (e.code == 'late') return quit(MSG.late); if (late && j.kind != 'draw' && e.code != 'net') return quit('시간이 다 됐어요. ' + e.message); say(e.message + (e.code == 'net' ? ' 적은 건 그대로 있으니 다시 눌러 주세요.' : '')); if (e.code == 'closed' || e.code == 'banned') down(e); return; }
 finally { j.sending = false; b.ariaBusy = 'false'; }
 if (J == j) quit(); render(r); const c = r.card, done = j.kind == 'skill';
 view(done ? '셋이서 완성했어요' : '다음 사람에게 넘겼어요', '뽑기권 1장을 받았어요. ' + {draw:'누가 이름을 붙이면 도감에서 볼 수 있어요.', name:'누가 스킬을 쓰면 완성돼요. 도감에서 확인하세요.', skill:'이제 누군가가 이 카드를 뽑아요.'}[j.kind], [c], {share:done, report:false, extra:[btn('뽑으러 가기', () => { dlg.close(); go('pull'); }), btn('하나 더 만들기', () => { dlg.close(); go('work'); })]}); }
$('jobs').onclick = e => { const b = e.target.closest('[data-j]'); if (b) start(b, b.dataset.j); };
$('form').onsubmit = e => { e.preventDefault(); submit(); }; $('okd').onclick = () => submit();
$('skip').onclick = e => start(e.currentTarget, J.kind, J.base.id);
$('report').onclick = e => busy(e.currentTarget, async () => { const {kind, base} = J; await api.report(base.id); toast('신고했어요. 다른 카드를 가져올게요.'); await start(null, kind, base.id); });
all('[data-quit]').forEach(b => b.onclick = () => quit());
$('reroll').onclick = () => { let t; do t = pick(TOPIC); while (t == J.topic); $('topic').textContent = J.topic = t; };
$('undo').onclick = () => { J.s.pop(); redraw(); }; $('clear').onclick = () => { J.s = []; redraw(); };
$('nick').value = nick; $('nick').oninput = e => { nick = e.target.value.trim(); store.set('why-ssr-nick', nick); };

/* 그림판 */
const CN = ['검정','빨강','주황','노랑','초록','파랑','보라','분홍','갈색','회색','하늘','지우개'];
const press = (box, b) => [...box.children].forEach(x => x.ariaPressed = String(x == b));
COL.forEach((c, i) => $('sw').append(el('button', {ariaLabel:CN[i], title:CN[i], ariaPressed:String(!i), style:`background:${c}` + (i == 11 ? ';color:#1d1552;font-size:13px' : ''), textContent:i == 11 ? '지움' : '', onclick(){ col = i; press($('sw'), this); }})));
[['가늘게',12],['보통',24],['굵게',60],['왕붓',140]].forEach(([t, w]) => $('pen').append(el('button', {textContent:t, ariaPressed:String(w == pw), onclick(){ pw = w; press($('pen'), this); }})));
const at = e => { const r = pad.getBoundingClientRect(), b = 5, k = (v, o, s) => Math.max(0, Math.min(500, Math.round((v - o - b) / (s - 2 * b) * 500))); return [k(e.clientX, r.left, r.width), k(e.clientY, r.top, r.height)]; };
// 거의 직선인 점을 덜어 내서 용량을 줄임
function thin(p, eps = 1.1){ const keep = new Set([0, p.length / 2 - 1]), go = (a, b) => { let m = 0, k = 0; const [x, y, u, v] = [p[a*2], p[a*2+1], p[b*2], p[b*2+1]], L = Math.hypot(u - x, v - y) || 1;
  for (let i = a + 1; i < b; i++) { const d = x == u && y == v ? Math.hypot(p[i*2] - x, p[i*2+1] - y) : Math.abs((v - y) * p[i*2] - (u - x) * p[i*2+1] + u * y - v * x) / L; if (d > m) { m = d; k = i; } }
  if (m > eps) { keep.add(k); go(a, k); go(k, b); } }; go(0, p.length / 2 - 1); return [...keep].sort((a, b) => a - b).flatMap(i => [p[i*2], p[i*2+1]]); }
pad.onpointerdown = e => { if (!J || J.sending || J.cur != null || e.button) return; e.preventDefault(); if (J.s.length >= 400) return say('선이 너무 많아요. 되돌리거나 넘겨 주세요.'); try { pad.setPointerCapture(e.pointerId); } catch {} J.cur = e.pointerId; J.s.push([col, pw, ...at(e)]); redraw(); };
pad.onpointermove = e => { if (!J || J.cur == null || e.pointerId != J.cur) return; const p = J.s.at(-1); for (const q of (e.getCoalescedEvents?.() || []).concat(e)) { const [a, b] = at(q); if (Math.hypot(a - p.at(-2), b - p.at(-1)) > 2.5) p.push(a, b); } redraw(); };
pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => { if (!J || J.cur == null || e.pointerId != J.cur) return; J.cur = null; const [c, w, ...p] = J.s.at(-1); if (p.length > 4) J.s[J.s.length - 1] = [c, w, ...thin(p)]; redraw(); };

/* ───── 도감 ───── */
const ST = {1:'이름 기다리는 중', 2:'스킬 기다리는 중'};
function cell(c, mine){ const b = el('button', {className:'cell', onclick:() => view(c.n || '이름을 기다리는 그림', '', [c], {share:!!c.k, report:!mine})}, mk(c, 420));
 if (c.x > 1) b.append(el('span', {textContent:'×' + c.x})); if (mine) b.append(el('i', {textContent:ST[c.st] || (c.p ? `${c.p}명이 뽑았어요` : '완성')})); return b; }
async function list(what, grid, more, mine, from){ const r = await api[what](from); if (!from) grid.replaceChildren(); grid.append(...r.cards.map(c => cell(c, mine))); more.hidden = from + r.cards.length >= r.total || !r.cards.length; more.onclick = () => busy(more, () => list(what, grid, more, mine, grid.children.length)); return r.total; }
const dex = () => busy($('dex'), async () => { if (T == null && !await join()) return; const [a, b] = await Promise.all([list('dex', $('dg'), $('dgm'), false, 0), list('mine', $('mg'), $('mgm'), true, 0)]);
 $('dh').textContent = `도감 ${a}장`; $('dg0').hidden = !!a; $('me0').hidden = $('mew').hidden = !!b; });

/* ───── 이동 ───── */
function go(v){ if (V == 'work' && v != 'work' && J) quit('만들던 카드는 버렸어요.'); V = v; for (const i of ['pull','work','dex']) $(i).hidden = i != v;
 all('nav [data-v]').forEach(b => b.dataset.v == v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); render(); if (v == 'dex') dex(); if (v == 'work' && !J && T != null) join(); scrollTo(0, 0); }
all('[data-v]').forEach(b => b.addEventListener('click', () => go(b.dataset.v)));
all('[data-info]').forEach(b => b.onclick = () => info.showModal()); all('[data-close]').forEach(b => b.onclick = () => info.close());
if (CONTACT) { $('contact').textContent = '문의와 삭제 요청: ' + CONTACT; $('contact').hidden = false; }
$('down').lastElementChild.onclick = e => busy(e.currentTarget, join);
async function shared(){ const id = +location.hash.match(/^#c-(\d+)$/)?.[1]; if (!id) return; try { const c = await api.card(id); if (c) view(c.g == 'SSR' ? '이게 왜 SSR?' : '누가 뽑은 카드예요', '', [c], {extra:[btn('나도 뽑기', () => { dlg.close(); go('pull'); })]}); else toast('없어졌거나 숨겨진 카드예요.'); } catch (e) { fail(e); } }
addEventListener('hashchange', shared);

const by = id => CARDS.find(c => c.id == id), oct = by('octopus');
[by('ghost'), by('sheep'), by('potato')].forEach((c, i) => put($('fan').children[i], c));
[{s:oct.s}, {s:oct.s, g:oct.g, n:oct.n}, oct].forEach((c, i) => put(all('canvas', $('steps'))[i], {...c, seed:false, by:null}));
[by('stick'), by('onigiri'), by('slime')].forEach((c, i) => strokes(all('canvas', $('jobs'))[i].getContext('2d'), c.s, 0, 0, 300));
go('pull'); join().then(shared);
