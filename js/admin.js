// 관리 화면: 신고된 카드 보기, 숨기기·되살리기, 사람 막기, 문 닫기
import {rpc, live} from './api.js?v=2c2be438';
import {mk, el} from './card.js?v=2c2be438';
const $ = i => document.getElementById(i); let key = '', what = 'reported', from = 0, isOpen = true, tt; try { key = sessionStorage.getItem('why-ssr-admin') || ''; } catch {}
const toast = m => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3000); };
const call = (f, a) => rpc('admin_' + f, {p_key:key, ...a}), safe = f => async e => { e?.preventDefault?.(); try { await f(e); } catch (x) { toast(x.message); } };
const twice = (t, f) => { const b = el('button', {textContent:t}); b.onclick = safe(async () => { if (b.dataset.y) { await f(); } else { b.dataset.y = 1; b.textContent = '한 번 더 누르면 ' + t; } }); return b; };
async function load(more){ if (!more) { from = 0; $('list').replaceChildren(); } const r = await call('list', {p_what:what, p_from:from}); from += r.cards.length; $('more').hidden = r.cards.length < 30;
 $('login').hidden = true; $('room').hidden = false; isOpen = r.open; $('open').textContent = isOpen ? '사이트 잠깐 닫기' : '사이트 다시 열기'; const c = r.counts;
 $('sum').textContent = `완성 ${c.done}장, 이름 대기 ${c.w1}장, 스킬 대기 ${c.w2}장, 신고 ${c.reported}장, 숨김 ${c.hidden}장, 들어온 브라우저 ${r.players}개`;
 [...$('tabs').children].forEach(b => b.dataset.w && (b.ariaPressed = String(b.dataset.w == what)));
 $('list').append(...r.cards.map(c => { const a = el('article', {}, mk(c, 420), el('small', {textContent:`${c.id}번, 신고 ${c.r}번, ${new Date(c.at).toLocaleString('ko')}`}), twice(c.hidden ? '되살리기' : '숨기기', async () => { await call('hide', {p_id:c.id, p_hidden:!c.hidden}); a.remove(); toast('바꿨어요'); }));
  if (!c.seed) ['그린','이름 붙인','스킬 쓴'].forEach((t, i) => c.st > i && a.append(twice(t + ' 사람 막기', async () => { const n = await call('ban', {p_id:c.id, p_part:i + 1}); toast(`막았어요. 카드 ${n}장도 숨겼어요`); await load(); }))); return a; })); }
$('login').onsubmit = safe(async () => { key = $('key').value.trim(); await load(); try { sessionStorage.setItem('why-ssr-admin', key); } catch {} });
$('tabs').onclick = safe(async e => { const w = e.target.dataset.w; if (w) { what = w; await load(); } });
let sure; $('open').onclick = safe(async e => { e.stopPropagation(); if (!sure) { sure = setTimeout(() => sure = 0, 4000); return toast('한 번 더 누르면 바뀌어요'); } sure = 0; await call('open', {p_open:!isOpen}); await load(); });
$('word').onsubmit = safe(async () => { await call('word', {p_word:$('w').value}); $('w').value = ''; toast('추가했어요. 앞으로 올라오는 글부터 막아요'); }); $('more').onclick = safe(() => load(true));
if (!live) toast('서버가 아직 연결되지 않았어요'); else if (key) load().catch(() => {});
