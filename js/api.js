// 서버 창구. 화면(app.js)은 여기 있는 함수만 부릅니다.
// config.js 가 비어 있으면 서버 없이 혼자 도는 demo.js 를 씁니다.
import {SUPABASE_URL as URL_, SUPABASE_KEY as KEY} from './config.js?v=f9483f27';
import {demo} from './demo.js?v=f9483f27';

export const MSG = {
 closed:'지금은 잠깐 문을 닫았어요. 조금 뒤에 다시 와 주세요.', banned:'이용이 막힌 브라우저예요.', too_fast:'너무 빨라요. 1분만 쉬었다가 다시 해 주세요.',
 no_ticket:'뽑기권이 모자라요.', no_cards:'아직 뽑을 카드가 없어요.', late:'시간이 지나서 다른 사람에게 넘어갔어요.',
 empty:'빈칸을 채워 주세요.', too_long:'글이 너무 길어요.', link:'링크는 넣을 수 없어요.', contact:'연락처나 계정은 넣을 수 없어요.', bad_word:'쓸 수 없는 말이 들어 있어요. 다르게 적어 주세요.',
 big_drawing:'그림이 너무 복잡해요. 조금만 지워 주세요.', bad_drawing:'그림을 읽지 못했어요. 다시 그려 주세요.', no_admin:'관리자 열쇠가 맞지 않아요.', net:'연결하지 못했어요. 사람이 몰렸을 수 있어요.'};
export class ApiError extends Error { constructor(code){ super(MSG[code] || MSG.net); this.code = MSG[code] ? code : 'net'; } }

export async function rpc(fn, args){
 let r, body;
 try { r = await fetch(`${URL_}/rest/v1/rpc/ssr_${fn}`, {method:'POST', headers:{apikey:KEY, 'content-type':'application/json'}, body:JSON.stringify(args), signal:AbortSignal.timeout(15000)}); body = await r.text(); }
 catch { throw new ApiError('net'); }
 let j = null; try { j = body ? JSON.parse(body) : null; } catch { throw new ApiError('net'); }
 if (!r.ok) { if (!MSG[j?.message]) console.error('서버 오류', r.status, j); throw new ApiError(j?.message); }
 return j;
}

// 이 브라우저를 알아보는 무작위 번호. 저장이 막힌 브라우저에서는 창을 닫을 때까지만 유지
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
let p_token; try { p_token = localStorage.getItem('why-ssr-token'); } catch {}
if (!p_token) { p_token = uuid(); try { localStorage.setItem('why-ssr-token', p_token); } catch {} }
const joined = f => async (...a) => { try { return await f(...a); } catch (e) { if (e.code !== 'net' || api.ready) throw e; await api.join(); return f(...a); } };

export const live = !!(URL_ && KEY);
export const api = live ? {
 ready:false,
 join: async () => { const r = await rpc('join', {p_token}); api.ready = true; return r; },          // {t 뽑기권, done, w1, w2}
 take: joined((p_kind, p_skip = null) => rpc('take', {p_token, p_kind, p_skip})),                    // 카드 또는 null
 draw: joined((p_strokes, p_nick) => rpc('draw', {p_token, p_strokes, p_nick})),                     // {t, card}
 name: (p_id, p_name, p_nick) => rpc('name', {p_token, p_id, p_name, p_nick}),
 skill: (p_id, p_skill, p_effect, p_fortune, p_nick) => rpc('skill', {p_token, p_id, p_skill, p_effect, p_fortune, p_nick}),
 pull: joined(p_n => rpc('pull', {p_token, p_n})),                                                   // {t, cards}
 dex: joined((p_from = 0) => rpc('dex', {p_token, p_from})), mine: joined((p_from = 0) => rpc('mine', {p_token, p_from})),  // {total, cards}
 card: p_id => rpc('card', {p_id}), report: joined(p_id => rpc('report', {p_token, p_id})),
} : demo(c => new ApiError(c));
